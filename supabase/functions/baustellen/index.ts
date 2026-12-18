// Supabase Edge Function „baustellen“ für den Führungsassistenten (Startbildschirm-Kachel)
//
// Holt Baustellen- und Sperrungsmeldungen im Umkreis der Wache und gibt eine kurze Liste zurück. Quellen:
//   • TomTom Traffic Incidents (Gratis-Tarif, nur Baustellen / Sperrungen / gesperrte Fahrstreifen) – Secret TOMTOM_KEY
//   • BayernInfo über die Mobilithek (DATEX II, amtlich) – Secrets MOBILITHEK_… (nur mit freigegebenem Abo)
// Eine Quelle reicht; ist keine eingerichtet, antwortet die Funktion mit 503 und die Kachel zeigt nur eigene Einträge.
//
// Die App ruft auf:  https://<projekt>.supabase.co/functions/v1/baustellen?lat=48.3445&lon=12.13&r=5
// (mit der anonymen Anmeldung des Tablets; „Verify JWT“ bleibt AN).
//
// Einrichtung (siehe BAUSTELLEN-ANLEITUNG.md):
//   Supabase → Edge Functions → neue Funktion „baustellen“, diesen Text einfügen, Verify JWT AN lassen.
//   Supabase → Edge Functions → Secrets:
//     TOMTOM_KEY          API-Key von developer.tomtom.com (kostenlos)
//   und/oder für BayernInfo:
//     MOBILITHEK_SUB_ID   Abo-Nummer (Subscription-ID) aus der Mobilithek; mehrere mit Komma trennen
//     und ENTWEDER  MOBILITHEK_P12 (Zertifikatsdatei .p12 als Base64-Text) + MOBILITHEK_P12_PASS (Passwort)
//     ODER          MOBILITHEK_CERT + MOBILITHEK_KEY (Zertifikat und Schlüssel als PEM-Text)
//
// Gespeichert wird nichts. Die Meldungen werden höchstens 10 Minuten im Arbeitsspeicher der Funktion gehalten.

const PULL = 'https://mobilithek.info:8443/mobilithek/api/v1.0/subscription?subscriptionID=';
const CACHE_MS = 10 * 60e3;
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};
const json = (status: number, data: unknown) => new Response(JSON.stringify(data), {
  status, headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
});

// ------------------------------------------------------------------ DATEX II lesen (v2 und v3)
// Bewusst ohne XML-Bibliothek: die Datei für ganz Bayern ist groß, Textsuche ist schnell und spart Rechenzeit.

type Rec = { typ: string; closed: boolean; tags: string[]; text: string[]; road: string[]; pts: number[][]; from?: number; to?: number };
export type Item = { src?: string; id: string; kind: string; closed: boolean; tags: string[]; road: string; text: string; from: number | null; to: number | null; km: number; lat: number; lon: number };

const T = '(?:[\\w-]+:)?';   // optionales Namensraum-Kürzel (sit:, loc:, com: …)
const tagRe = (name: string) => new RegExp(`<${T}${name}\\b[^>]*>([^<]*)</${T}${name}>`, 'g');
const all = (s: string, name: string) => [...s.matchAll(tagRe(name))].map(m => unxml(m[1].trim())).filter(Boolean);
const first = (s: string, name: string) => all(s, name)[0];
function unxml(s: string) {
  return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&amp;/g, '&');
}
function blocks(s: string, name: string) {
  const out: { attrs: string; body: string }[] = [];
  const open = new RegExp(`<${T}${name}\\b([^>]*)>`, 'g'), close = new RegExp(`</${T}${name}>`, 'g');
  let m: RegExpExecArray | null;
  while ((m = open.exec(s))) {
    if (m[1].endsWith('/')) continue;
    close.lastIndex = open.lastIndex;
    const c = close.exec(s); if (!c) break;
    out.push({ attrs: m[1], body: s.slice(open.lastIndex, c.index) });
    open.lastIndex = close.lastIndex;
  }
  return out;
}

// Was die Meldung für eine Alarmfahrt bedeutet (kurze deutsche Stichworte)
const TAGS: Record<string, string> = {
  roadClosed: 'Vollsperrung', carriagewayClosures: 'Fahrbahn gesperrt', laneClosures: 'Fahrstreifen gesperrt',
  narrowLanes: 'Verengung', singleAlternateLineTraffic: 'Einspurig/Ampel', contraflow: 'Gegenverkehr',
  closedPermanentlyForTheWinter: 'Wintersperre', useOfSpecifiedLanesOrCarriagewaysAllowed: 'Fahrstreifen umgelegt',
  intermittentShortTermClosures: 'Kurzzeitige Sperrungen', rushHourLaneInUse: '', newRoadworksLayout: 'Neue Verkehrsführung',
  laneOrCarriagewayClosed: 'Fahrstreifen gesperrt', trafficContraflow: 'Gegenverkehr', weightRestrictionInOperation: 'Gewichtsbeschränkung',
  heightRestrictionInOperation: 'Höhenbeschränkung', widthRestrictionInOperation: 'Breitenbeschränkung',
  detour: 'Umleitung', rerouting: 'Umleitung', diversion: 'Umleitung', followDiversionSigns: 'Umleitung',
};
const KIND: Record<string, string> = {
  MaintenanceWorks: 'Baustelle', ConstructionWorks: 'Baustelle', Roadworks: 'Baustelle',
  RoadOrCarriagewayOrLaneManagement: 'Sperrung', ReroutingManagement: 'Umleitung', NetworkManagement: 'Sperrung',
  GeneralNetworkManagement: 'Sperrung', SpeedManagement: 'Tempolimit', WinterDrivingManagement: 'Sperrung',
  Accident: 'Unfall', VehicleObstruction: 'Hindernis', AbnormalTraffic: 'Stau', EnvironmentalObstruction: 'Hindernis',
  InfrastructureDamageObstruction: 'Straßenschaden', PublicEvent: 'Veranstaltung', DisturbanceActivity: 'Störung',
  PoorEnvironmentConditions: 'Witterung', NonWeatherRelatedRoadConditions: 'Straßenzustand', WeatherRelatedRoadConditions: 'Straßenzustand',
  AnimalPresenceObstruction: 'Hindernis', GeneralObstruction: 'Hindernis', EquipmentOrSystemFault: 'Störung',
};

function parseRecord(attrs: string, body: string): Rec | null {
  const typ = (attrs.match(/type="(?:[\w-]+:)?(\w+)"/)?.[1]) || 'Situation';
  if (/<(?:[\w-]+:)?validityStatus>\s*suspended\s*</.test(body)) return null;
  const tags = new Set<string>();
  for (const v of [
    ...all(body, 'roadOrCarriagewayOrLaneManagementType'), ...all(body, 'roadMaintenanceType'), ...all(body, 'constructionWorkType'),
    ...all(body, 'reroutingManagementType'), ...all(body, 'generalNetworkManagementType'), ...all(body, 'networkManagementType'),
  ]) { if (TAGS[v]) tags.add(TAGS[v]); }
  const text = [...new Set([...blocks(body, 'generalPublicComment'), ...blocks(body, 'comment')].flatMap(b => all(b.body, 'value')))];
  const road = [...new Set([...all(body, 'roadNumber'), ...all(body, 'roadName').filter(r => r.length < 60)])];
  const pts: number[][] = [];
  // Punkte: <latitude>/<longitude> (v2 und v3)
  const la = [...body.matchAll(new RegExp(`<${T}latitude>([-\\d.]+)<`, 'g'))].map(m => +m[1]);
  const lo = [...body.matchAll(new RegExp(`<${T}longitude>([-\\d.]+)<`, 'g'))].map(m => +m[1]);
  for (let i = 0; i < Math.min(la.length, lo.length); i++) pts.push([la[i], lo[i]]);
  // Linien: <posList>lat lon lat lon …</posList> (v3, GML)
  for (const pl of all(body, 'posList')) { const n = pl.split(/[\s,]+/).map(Number); for (let i = 0; i + 1 < n.length; i += 2) pts.push([n[i], n[i + 1]]); }
  const t = (n: string) => { const v = first(body, n); const ms = v ? Date.parse(v) : NaN; return Number.isFinite(ms) ? ms : undefined; };
  const txt = text.join(' ').toLowerCase();
  if (/vollsperrung|voll gesperrt|straße gesperrt|strasse gesperrt/.test(txt)) tags.add('Vollsperrung');
  if (/umleitung/.test(txt)) tags.add('Umleitung');
  if (/ampel|einspurig|wechselseitig/.test(txt)) tags.add('Einspurig/Ampel');
  tags.delete('');
  const closed = tags.has('Vollsperrung') || tags.has('Fahrbahn gesperrt') || tags.has('Wintersperre');
  return { typ, closed, tags: [...tags], text, road, pts, from: t('overallStartTime'), to: t('overallEndTime') };
}

function km(a: number[], b: number[]) {
  const R = 6371, r = Math.PI / 180, dLa = (b[0] - a[0]) * r, dLo = (b[1] - a[1]) * r;
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLo / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function parseDatex(xml: string, center: number[], radius: number, now = Date.now()) {
  const stats = { situations: 0, records: 0, ohneKoordinaten: 0, version: /datex2\.eu\/schema\/3|<(?:[\w-]+:)?payload\b/.test(xml) ? 3 : 2 };
  const out: Item[] = [];
  // Situationen (v2/v3). Fällt zurück auf einzelne Records, falls keine Situationen gefunden werden.
  let sits = blocks(xml, 'situation').map(b => ({ id: b.attrs.match(/\bid="([^"]+)"/)?.[1] || '', body: b.body }));
  if (!sits.length) sits = [{ id: '', body: xml }];
  // Schnelltest: liegt überhaupt ein Punkt der Situation grob in der Nähe? (spart das genaue Lesen fast aller Meldungen)
  const dLat = (radius + 1) / 111, dLon = (radius + 1) / (111 * Math.cos(center[0] * Math.PI / 180));
  const coordRe = new RegExp(`<${T}latitude>([-\\d.]+)<[\\s\\S]*?<${T}longitude>([-\\d.]+)<|<${T}posList>([^<]*)<`, 'g');
  const nearby = (body: string) => {
    let hit = false, any = false;
    for (const m of body.matchAll(coordRe)) {
      any = true;
      const n = m[3] ? m[3].trim().split(/[\s,]+/).map(Number) : [+m[1], +m[2]];
      for (let i = 0; i + 1 < n.length; i += 2) if (Math.abs(n[i] - center[0]) <= dLat && Math.abs(n[i + 1] - center[1]) <= dLon) { hit = true; break; }
      if (hit) break;
    }
    return { hit, any };
  };
  for (const s of sits) {
    stats.situations++;
    const q = nearby(s.body);
    if (!q.hit) { if (!q.any) stats.ohneKoordinaten++; continue; }
    const recs = blocks(s.body, 'situationRecord').map(b => { stats.records++; return { id: b.attrs.match(/\bid="([^"]+)"/)?.[1] || '', r: parseRecord(b.attrs, b.body) }; });
    let best: { d: number; p: number[] } | null = null;
    const use: Rec[] = [];
    for (const { r } of recs) {
      if (!r) continue;
      if (!r.pts.length) { stats.ohneKoordinaten++; continue; }
      if (r.to && r.to < now) continue;                       // schon vorbei
      if (r.from && r.from > now + 14 * 864e5) continue;     // beginnt erst in über 2 Wochen
      let near: { d: number; p: number[] } | null = null;
      for (const p of r.pts) { const d = km(center, p); if (!near || d < near.d) near = { d, p }; }
      if (!near || near.d > radius) continue;
      use.push(r); if (!best || near.d < best.d) best = near;
    }
    if (!use.length || !best) continue;
    const kinds = use.map(r => KIND[r.typ] || 'Meldung');
    const kind = kinds.includes('Sperrung') && use.some(r => r.closed) ? 'Sperrung' : kinds.includes('Baustelle') ? 'Baustelle' : kinds[0];
    const froms = use.map(r => r.from).filter(Boolean) as number[], tos = use.map(r => r.to).filter(Boolean) as number[];
    const text = [...new Set(use.flatMap(r => r.text))].join(' ').replace(/\s+/g, ' ').trim();
    out.push({
      id: s.id || recs[0]?.id || String(out.length), kind, closed: use.some(r => r.closed),
      tags: [...new Set(use.flatMap(r => r.tags))], road: [...new Set(use.flatMap(r => r.road))].join(', '),
      text: text.length > 600 ? text.slice(0, 597) + '…' : text,
      from: froms.length ? Math.min(...froms) : null, to: tos.length ? Math.max(...tos) : null,
      km: Math.round(best.d * 10) / 10, lat: best.p[0], lon: best.p[1],
    });
  }
  // Wichtigstes zuerst: laufende Sperrungen, dann laufende Baustellen, dann geplante – jeweils nach Entfernung
  const rank = (i: Item) => (i.from && i.from > now ? 2 : 0) + (i.closed ? 0 : 1);
  out.sort((a, b) => rank(a) - rank(b) || a.km - b.km);
  return { items: out, stats };
}

// ------------------------------------------------------------------ Mobilithek abrufen

async function gunzipAll(u8: Uint8Array) {
  // Die Mobilithek liefert GZIP; manche Anbieter packen den Inhalt zusätzlich noch einmal.
  for (let i = 0; i < 3 && u8[0] === 0x1f && u8[1] === 0x8b; i++)
    u8 = new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  return new TextDecoder('utf-8').decode(u8);
}

let client: Deno.HttpClient | null = null;
async function httpClient() {
  if (client) return client;
  let cert = Deno.env.get('MOBILITHEK_CERT') || '', key = Deno.env.get('MOBILITHEK_KEY') || '';
  const p12 = (Deno.env.get('MOBILITHEK_P12') || '').replace(/-----[^-]+-----|\s+/g, '');
  if ((!cert || !key) && p12) {
    // .p12 entpacken (node-forge, nur bei Bedarf geladen)
    const forge = (await import('npm:node-forge@1.3.1')).default;
    const der = forge.util.decode64(p12);
    const p = forge.pkcs12.pkcs12FromAsn1(forge.asn1.fromDer(der), Deno.env.get('MOBILITHEK_P12_PASS') || '');
    const keyBag = (p.getBags({ bagType: forge.pki.oids.pkcs8ShroudedKeyBag })[forge.pki.oids.pkcs8ShroudedKeyBag] || [])[0]
      || (p.getBags({ bagType: forge.pki.oids.keyBag })[forge.pki.oids.keyBag] || [])[0];
    const certs = (p.getBags({ bagType: forge.pki.oids.certBag })[forge.pki.oids.certBag] || []).map((b: any) => b.cert).filter(Boolean);
    if (!keyBag?.key || !certs.length) throw new Error('p12: Zertifikat oder Schlüssel nicht gefunden (Passwort richtig?)');
    key = forge.pki.privateKeyToPem(keyBag.key);
    // Eigenes Zertifikat zuerst (passt zum Schlüssel), danach evtl. Zwischenzertifikate
    try {
      const pubPem = forge.pki.publicKeyToPem(forge.pki.setRsaPublicKey(keyBag.key.n, keyBag.key.e));
      certs.sort((a: any, b: any) => +(forge.pki.publicKeyToPem(b.publicKey) === pubPem) - +(forge.pki.publicKeyToPem(a.publicKey) === pubPem));
    } catch { /* kein RSA-Schlüssel: Reihenfolge der Datei beibehalten */ }
    cert = certs.map((c: any) => forge.pki.certificateToPem(c)).join('\n');
  }
  if (!cert || !key) throw new Error('Zertifikat fehlt (Secrets MOBILITHEK_P12 + MOBILITHEK_P12_PASS oder MOBILITHEK_CERT + MOBILITHEK_KEY)');
  client = Deno.createHttpClient({ cert, key });
  return client;
}

const last = new Map<string, { t: number; xml: string; etag?: string }>();
async function pull(sub: string) {
  const old = last.get(sub);
  if (old && Date.now() - old.t < CACHE_MS) return old.xml;
  const headers: Record<string, string> = { 'Accept-Encoding': 'gzip' };
  if (old?.etag) headers['If-None-Match'] = old.etag;
  const r = await fetch(PULL + encodeURIComponent(sub), { headers, client: await httpClient() } as RequestInit);
  if (r.status === 304 && old) { old.t = Date.now(); return old.xml; }
  if (r.status === 204) { if (old) return old.xml; throw new Error('Mobilithek: noch keine Daten im Abo (204) – in ein paar Minuten erneut versuchen'); }
  if (r.status === 403 || r.status === 404) throw new Error(`Mobilithek: Abo ${r.status === 403 ? 'nicht freigegeben' : 'nicht gefunden'} (${r.status}) – Abo-Nummer und Freigabe prüfen`);
  if (!r.ok) throw new Error(`Mobilithek antwortet mit HTTP ${r.status}`);
  const xml = await gunzipAll(new Uint8Array(await r.arrayBuffer()));
  last.set(sub, { t: Date.now(), xml, etag: r.headers.get('etag') || undefined });
  return xml;
}

// ------------------------------------------------------------------ TomTom Traffic Incidents (v5)
// Kategorien: 7 = Fahrstreifen gesperrt, 8 = Straße gesperrt, 9 = Baustelle. Staus, Unfälle usw. bewusst nicht.
const TT_KIND: Record<number, string> = { 7: 'Sperrung', 8: 'Sperrung', 9: 'Baustelle' };
const TT_TAG: Record<number, string> = { 7: 'Fahrstreifen gesperrt', 8: 'Vollsperrung', 9: '' };
const TT_MS = 30 * 60e3;   // höchstens alle 30 min bei TomTom fragen → ca. 1.450 Abrufe im Monat (Gratis: 2.500/Monat)
const ttCache = new Map<string, { t: number; items: Item[] }>();
// Gemeinsamer Zwischenspeicher in der Datenbank (Tabelle lk_bau_cache), damit auch nach einem Neustart der
// Funktion nicht öfter gefragt wird. Fehlt die Tabelle, gilt nur der Speicher der laufenden Funktion.
const env = (k: string) => (typeof Deno !== 'undefined' ? Deno.env.get(k) : '') ?? '';
const SB_URL = env('SUPABASE_URL'), SB_SRV = env('SUPABASE_SERVICE_ROLE_KEY');
async function dbCache(k: string, put?: { t: number; data: unknown }) {
  if (!SB_URL || !SB_SRV) return null;
  const headers: Record<string, string> = { apikey: SB_SRV, 'Content-Type': 'application/json' };
  if (SB_SRV.startsWith('eyJ')) headers.Authorization = 'Bearer ' + SB_SRV;
  try {
    if (put) {
      await fetch(`${SB_URL}/rest/v1/lk_bau_cache`, { method: 'POST', headers: { ...headers, Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify([{ k, ...put }]) });
      return null;
    }
    const r = await fetch(`${SB_URL}/rest/v1/lk_bau_cache?k=eq.${encodeURIComponent(k)}&select=t,data`, { headers });
    if (!r.ok) return null;
    return (await r.json())?.[0] || null;
  } catch { return null; }
}
export function mapTomTom(data: any, center: number[], radius: number): Item[] {
  const out: Item[] = [];
  for (const f of data?.incidents || []) {
    const p = f.properties || {}, g = f.geometry || {};
    const pts: number[][] = g.type === 'Point' ? [[g.coordinates[1], g.coordinates[0]]]
      : (g.coordinates || []).map((c: number[]) => [c[1], c[0]]);
    let near: { d: number; p: number[] } | null = null;
    for (const q of pts) { const d = km(center, q); if (!near || d < near.d) near = { d, p: q }; }
    if (!near || near.d > radius) continue;
    const cats = [p.iconCategory, ...(p.events || []).map((e: any) => e.iconCategory)].filter((c: number) => TT_KIND[c]);
    if (!cats.length) continue;
    const closed = cats.includes(8);
    const tags = [...new Set(cats.map((c: number) => TT_TAG[c]).filter(Boolean))] as string[];
    const desc = [...new Set((p.events || []).map((e: any) => String(e.description || '').trim()).filter(Boolean))].join(', ');
    const where = p.from && p.to && p.from !== p.to ? `${p.from} → ${p.to}` : (p.from || p.to || '');
    const t = (v?: string) => { const ms = v ? Date.parse(v) : NaN; return Number.isFinite(ms) ? ms : null; };
    out.push({
      src: 'TomTom', id: 'tt:' + p.id, kind: closed ? 'Sperrung' : TT_KIND[cats[0]], closed, tags,
      road: (p.roadNumbers || []).join(', ') || p.from || '', text: [desc, where].filter(Boolean).join(' · ').slice(0, 600),
      from: t(p.startTime), to: t(p.endTime), km: Math.round(near.d * 10) / 10, lat: near.p[0], lon: near.p[1],
    });
  }
  return out;
}
async function tomtom(key: string, center: number[], radius: number) {
  const ck = 'tt:' + center.map(v => v.toFixed(4)).join(',') + '|' + radius;
  let old = ttCache.get(ck);
  if (!old || Date.now() - old.t >= TT_MS) { const row = await dbCache(ck); if (row && (!old || row.t > old.t)) { old = { t: row.t, items: row.data }; ttCache.set(ck, old); } }
  if (old && Date.now() - old.t < TT_MS) return old.items;
  const dLat = radius / 111, dLon = radius / (111 * Math.cos(center[0] * Math.PI / 180));
  const bbox = [center[1] - dLon, center[0] - dLat, center[1] + dLon, center[0] + dLat].map(v => v.toFixed(5)).join(',');
  const fields = '{incidents{type,geometry{type,coordinates},properties{id,iconCategory,magnitudeOfDelay,events{description,code,iconCategory},startTime,endTime,from,to,roadNumbers}}}';
  const u = `https://api.tomtom.com/traffic/services/5/incidentDetails?key=${encodeURIComponent(key)}&bbox=${bbox}`
    + `&fields=${encodeURIComponent(fields)}&language=de-DE&categoryFilter=7,8,9&timeValidityFilter=present,future`;
  const r = await fetch(u);
  if (r.status === 403 || r.status === 401) throw new Error(`TomTom: Schlüssel ungültig oder nicht freigeschaltet (${r.status})`);
  if (r.status === 429) { if (old) return old.items; throw new Error('TomTom: Kontingent erreicht (429)'); }
  if (!r.ok) throw new Error(`TomTom antwortet mit HTTP ${r.status}`);
  const items = mapTomTom(await r.json(), center, radius);
  const t = Date.now();
  ttCache.set(ck, { t, items });
  await dbCache(ck, { t, data: items });
  return items;
}

if (typeof Deno !== 'undefined' && typeof Deno.serve === 'function') Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  try {
    const u = new URL(req.url);
    const lat = +(u.searchParams.get('lat') || 48.3445), lon = +(u.searchParams.get('lon') || 12.13);
    const r = Math.min(30, Math.max(1, +(u.searchParams.get('r') || 5)));
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return json(400, { error: 'lat/lon ungültig' });
    const subs = (Deno.env.get('MOBILITHEK_SUB_ID') || '').split(/[,;\s]+/).filter(Boolean);
    const ttKey = (Deno.env.get('TOMTOM_KEY') || '').trim();
    if (!subs.length && !ttKey) return json(503, { error: 'Noch nicht eingerichtet: Secret TOMTOM_KEY (oder MOBILITHEK_SUB_ID) fehlt' });
    const items: Item[] = [], stats: unknown[] = [], errors: string[] = [], src: string[] = [];
    for (const s of subs) {
      try { const res = parseDatex(await pull(s), [lat, lon], r); res.items.forEach(i => { i.src = 'BayernInfo'; }); items.push(...res.items); stats.push(res.stats); if (!src.includes('BayernInfo')) src.push('BayernInfo'); }
      catch (e) { errors.push((e as Error).message); }
    }
    if (ttKey) {
      try { const tt = await tomtom(ttKey, [lat, lon], r); items.push(...tt); src.push('TomTom'); stats.push({ tomtom: tt.length }); }
      catch (e) { errors.push((e as Error).message); }
    }
    if (!src.length && errors.length) return json(502, { error: errors.join(' · ') });
    const now = Date.now(), rank = (i: Item) => (i.from && i.from > now ? 2 : 0) + (i.closed ? 0 : 1);
    items.sort((a, b) => rank(a) - rank(b) || a.km - b.km);
    const seen = new Set<string>();
    const list = items.filter(i => !seen.has(i.id) && seen.add(i.id));
    return json(200, { t: Date.now(), r, src, items: list.slice(0, 40), total: list.length, ...(errors.length ? { warn: errors.join(' · ') } : {}), ...(u.searchParams.has('diag') ? { stats } : {}) });
  } catch (e) {
    console.error('baustellen Fehler:', (e as Error).message);
    return json(500, { error: (e as Error).message });
  }
});
