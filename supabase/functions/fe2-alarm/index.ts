// Supabase Edge Function „fe2-alarm“ für den Führungsassistenten (Lagekarte)
//
// Alamos FE2 ruft bei jedem Alarm diese Adresse auf (Baustein „URL öffnen“, GET):
//   https://<projekt>.supabase.co/functions/v1/fe2-alarm?k=<Zugangsschlüssel>&stichwort=…&strasse=…
//
// Ablauf: Zugangsschlüssel prüfen → alle übrigen Parameter SOFORT mit dem öffentlichen Schlüssel der
// Einheit verschlüsseln (ECDH P-256 + AES-GCM) → nur den verschlüsselten Text in der Datenbank ablegen.
// Entschlüsseln können nur die Stammgeräte der Einheit (privater Schlüssel liegt nur dort).
// Der Klartext wird weder gespeichert noch protokolliert.
//
// Einrichtung: Supabase → Edge Functions → neue Funktion „fe2-alarm“, diesen Text einfügen,
// „Verify JWT“ AUSschalten (FE2 kann keinen Anmelde-Kopf senden; geschützt über den Zugangsschlüssel k).
// Es werden keine weiteren Secrets gebraucht.

const SB_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SB_KEY = Deno.env.get('SUPABASE_ANON_KEY') || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
const MAX = 30000;   // Zeichen, großzügig für einen Alarmtext

const enc = new TextEncoder();
const b64 = (u8: Uint8Array) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(s); };
const reply = (status: number, text: string) => new Response(text + '\n', { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });

async function rpc(fn: string, args: Record<string, unknown>) {
  const headers: Record<string, string> = { apikey: SB_KEY, 'Content-Type': 'application/json' };
  if (SB_KEY.startsWith('eyJ')) headers.Authorization = 'Bearer ' + SB_KEY;
  const r = await fetch(`${SB_URL}/rest/v1/rpc/${fn}`, { method: 'POST', headers, body: JSON.stringify(args) });
  const t = await r.text();
  if (!r.ok) throw new Error(`${fn}: ${r.status}`);   // bewusst ohne Inhalt (keine Alarmdaten ins Protokoll)
  return t ? JSON.parse(t) : null;
}

async function seal(pubJwk: JsonWebKey, data: unknown) {
  const pub = await crypto.subtle.importKey('jwk', pubJwk, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const eph = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']) as CryptoKeyPair;
  const epk = new Uint8Array(await crypto.subtle.exportKey('raw', eph.publicKey));
  const bits = await crypto.subtle.deriveBits({ name: 'ECDH', public: pub }, eph.privateKey, 256);
  const hk = await crypto.subtle.importKey('raw', bits, 'HKDF', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: epk, info: enc.encode('lk-fe2') }, hk, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(data))));
  return { e2e: 2, epk: b64(epk), iv: b64(iv), c: b64(c) };
}

// Grobe Einordnung nur für Aufbewahrungsdauer und Weckruf (die Tablets entscheiden selbst anhand des Inhalts):
// Statusmeldungen und nachgebuchte Fahrzeuge sind häufig und kurzlebig ('fe2u'), Alarme bleiben bis zu 24 h ('fe2').
function kindOf(p: Record<string, string>) {
  const low = Object.fromEntries(Object.entries(p).map(([k, v]) => [k.toLowerCase(), String(v || '').trim()]));
  const art = (low.art || low.typ || low.type || low.event || '').toLowerCase();
  if (/status|fms|fahrzeug|nach|buch|zusatz|vehicle|unit|einheit/.test(art)) return 'fe2u';
  if (/alarm|einsatz/.test(art)) return 'fe2';
  const alarmy = ['stichwort', 'keyword', 'schlagwort', 'strasse', 'street', 'ort', 'city', 'text', 'lat'].some(k => low[k]);
  const fz = low.fahrzeug || low.fz || low.vehicle || low.unit || low.einheit;
  return fz && !alarmy ? 'fe2u' : 'fe2';
}

// Prüfmodus für den FE2-Admin (&pruefen=1): zeigt, wie die Werte hier ankommen, speichert NICHTS und
// löst keinen Alarm aus. Nur mit gültigem Zugangsschlüssel. Gezeigt wird nur, was der Aufrufer selbst geschickt hat.
const KNOWN = new Set(['art', 'stichwort', 'schlagwort', 'strasse', 'hausnr', 'plz', 'ort', 'ortsteil', 'objekt', 'lat', 'lng', 'x', 'y',
  'einsatzmittel', 'nr', 'prio', 'mitteiler', 'bemerkung', 'text', 'fahrzeug', 'fz', 'status', 'test']);
function check(p: Record<string, string>) {
  const show = (v: string) => JSON.stringify(v).slice(1, -1).replace(/\\n/g, '⏎').replace(/\\r/g, '');
  const lines = ['PRÜFMODUS – nichts gespeichert, kein Alarm ausgelöst', '', 'Angekommene Werte:'];
  for (const [k, v] of Object.entries(p)) lines.push(`  ${k} = "${show(v)}"`);
  const warn: string[] = [];
  const unknown = Object.keys(p).filter(k => !KNOWN.has(k.toLowerCase()));
  if (unknown.length) warn.push(`Unbekannte Namen: ${unknown.join(', ')} – oft ein Zeichen, das nicht kodiert wurde (& = ; +) und einen Wert zerschnitten hat. Oder ein Tippfehler im Namen.`);
  for (const [k, v] of Object.entries(p)) {
    if (/^(\{\{.*\}\}|\{.*\}|%[^%]+%|\$\{?[A-Za-z_.]+\}?|\[[^\]]+\])$/.test(v.trim())) warn.push(`${k}: Platzhalter wurde nicht ersetzt ("${v}")`);
    if (/Ã.|Â|�/.test(v)) warn.push(`${k}: Umlaute kaputt – bitte als UTF-8 kodieren (ä = %C3%A4, nicht %E4)`);
    if (/ {2,}/.test(v) && !v.includes('\n')) warn.push(`${k}: mehrere Leerzeichen hintereinander – evtl. sind Zeilenumbrüche verloren gegangen (Umbruch = %0A)`);
  }
  const art = (p.art || '').toLowerCase();
  if (/status/.test(art)) { if (!p.fahrzeug && !p.fz) warn.push('Statusmeldung ohne fahrzeug'); if (!/\d/.test(p.status || '')) warn.push('Statusmeldung ohne Status-Ziffer'); }
  else if (!p.test) {
    if (!p.stichwort) warn.push('stichwort fehlt');
    if (!p.strasse && !p.lat) warn.push('weder strasse noch lat/lng – wurde ein # nicht kodiert? Alles hinter einem rohen # kommt nie an (# = %23)');
    if (p.text && p.einsatzmittel && !p.nr) warn.push('nr (Einsatznummer) fehlt – Updates werden dann nicht dem laufenden Einsatz zugeordnet');
  }
  lines.push('', warn.length ? 'Hinweise:' : 'Keine Auffälligkeiten.', ...warn.map(w => '  - ' + w));
  return lines.join('\n');
}

Deno.serve(async (req) => {
  try {
    const url = new URL(req.url);
    const p: Record<string, string> = {};
    url.searchParams.forEach((v, k) => { p[k] = v; });
    if (req.method === 'POST') {
      const body = await req.text();
      if (body.length > MAX) return reply(413, 'Zu groß');
      if ((req.headers.get('content-type') || '').includes('json')) {
        try { for (const [k, v] of Object.entries(JSON.parse(body) || {})) p[k] = typeof v === 'string' ? v : JSON.stringify(v); } catch { /* kein JSON */ }
      } else new URLSearchParams(body).forEach((v, k) => { p[k] = v; });
    } else if (req.method !== 'GET') return reply(405, 'Nur GET oder POST');
    const k = p.k || '';
    delete p.k;
    if (k.length < 20) return reply(403, 'Zugriff verweigert');
    if (JSON.stringify(p).length > MAX) return reply(413, 'Zu groß');
    const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(k)))].map(b => b.toString(16).padStart(2, '0')).join('');
    const cfg = await rpc('lk_fe2_pub', { p_hash: hash });
    if (!cfg?.pub) return reply(403, 'Zugriff verweigert');
    const probe = p.pruefen != null; delete p.pruefen;
    if (probe) return reply(200, check(p));
    if (!Object.keys(p).length) return reply(400, 'Keine Alarmdaten übergeben');
    await rpc('lk_fe2_push', { p_hash: hash, p_data: await seal(cfg.pub, { at: Date.now(), p }), p_kind: kindOf(p) });
    return reply(200, 'OK');
  } catch (err) {
    console.error('fe2-alarm Fehler:', (err as Error).message);   // nur Fehlertext, keine Alarmdaten
    return reply(500, 'Fehler');
  }
});
