// FE2-Alarmierung (Alamos FE2): FE2 ruft bei jedem Alarm eine Adresse auf (Baustein „URL öffnen“).
// Die Supabase-Funktion „fe2-alarm“ verschlüsselt den Alarm sofort mit dem öffentlichen Schlüssel der Einheit
// (ECDH P-256 + AES-GCM). Den privaten Schlüssel haben nur die Stammgeräte – er liegt, mit dem
// Einheitsschlüssel verschlüsselt, in lk_fe2.cfg und ist serverseitig nur für Stammgeräte abrufbar.
// Das erste Stammgerät, das einen Alarm abholt, legt den Einsatz an und startet ihn für die Einheit;
// danach ist der Alarm auf dem Server gelöscht.
import { S, prefs, savePrefs } from './state.js';
import { toast, sheet, esc, confirmDlg } from './util.js';
import { sbError } from './sync.js';
import * as E2E from './e2e.js';
import { parseKoord } from './faxocr.js';

let ctx = null, cfg = null, cfgT = 0, busy = false, again = false, waiting = [];
const AUTO_MAX = 60 * 60e3;   // ältere Alarme (z. B. Tablet war aus) nicht mehr automatisch anlegen, nur anzeigen
export function initFe2(c) { ctx = c; }
const UID = () => ctx.unit().id;
const ROOM = () => UID() + ':fe2';
const EC = { name: 'ECDH', namedCurve: 'P-256' };
const enc = new TextEncoder();
const toB64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(s); };
const fromB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const b64url = u8 => toB64(u8).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const hhmm = t => new Date(t).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
const sha256 = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');

// ---------------------------------------------------------------- Zuordnung der FE2-Parameter
// Feld der App → mögliche Parameternamen in der Adresse (Groß-/Kleinschreibung egal). In der App änderbar.
export const FIELDS = [
  ['stichwort', 'Stichwort', 'stichwort, keyword, kw'],
  ['schlagwort', 'Schlagwort / Meldebild', 'schlagwort, keyword_description, keyword_misc, meldebild, beschreibung'],
  ['strasse', 'Straße', 'strasse, straße, street, str'],
  ['hausnr', 'Hausnummer', 'hausnr, hausnummer, house, housenumber, hnr'],
  ['plz', 'Postleitzahl', 'plz, postalcode, zip'],
  ['ort', 'Ort', 'ort, city, gemeinde, stadt'],
  ['ortsteil', 'Ortsteil', 'ortsteil, district, city_abbr'],
  ['objekt', 'Objekt', 'objekt, building, object, objektname'],
  ['lat', 'Breitengrad (Lat)', 'lat, latitude, breite'],
  ['lng', 'Längengrad (Lng)', 'lng, lon, long, longitude, laenge'],
  ['x', 'Rechtswert / Ostwert (GK/UTM)', 'x, rw, rechtswert, ostwert, east'],
  ['y', 'Hochwert / Nordwert (GK/UTM)', 'y, hw, hochwert, nordwert, north'],
  ['einsatzmittel', 'Alarmierte Einsatzmittel', 'einsatzmittel, units, fahrzeuge, vehicles'],
  ['nr', 'Einsatznummer', 'nr, einsatznummer, einsatznr, alarmnr, external_id'],
  ['prio', 'Priorität', 'prio, priority, prioritaet'],
  ['mitteiler', 'Mitteiler (freiwillig)', 'mitteiler, caller, meldender'],
  ['bemerkung', 'Bemerkung (freiwillig)', 'bemerkung, message, info, comment'],
  ['text', 'Kompletter Alarmtext (wird wie ein Fax gelesen)', 'text, alarmtext, fax, faxtext'],
];
// Vorlage für den FE2-Admin: Felder, die in die Adresse sollen
const TPL = ['stichwort', 'schlagwort', 'strasse', 'hausnr', 'plz', 'ort', 'ortsteil', 'objekt', 'lat', 'lng', 'einsatzmittel', 'nr', 'prio', 'text'];
const names = (c, f) => String(c?.map?.[f] ?? FIELDS.find(x => x[0] === f)[2]).split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
// nicht ersetzte Platzhalter (z. B. „{{street}}“, „%STREET%“, „$STREET“) gelten als leer
const clean = v => { const s = String(v ?? '').replace(/\s+/g, ' ').trim(); return /^(\{\{.*\}\}|\{.*\}|%[^%]+%|\$\{?[A-Za-z_.]+\}?|\[[^\]]+\]|null|undefined)$/i.test(s) ? '' : s; };
export function mapAlarm(p, c = cfg) {
  const low = Object.fromEntries(Object.entries(p || {}).map(([k, v]) => [k.toLowerCase(), clean(v)]));
  const get = f => { for (const n of names(c, f)) if (low[n]) return low[n]; return ''; };
  const r = {};
  for (const [f] of FIELDS) r[f] = get(f);
  const strasse = [r.strasse, r.strasse && !/\d/.test(r.strasse) ? r.hausnr : ''].filter(Boolean).join(' ');
  const ort = [[r.plz, r.ort].filter(Boolean).join(' '), r.ortsteil && r.ortsteil !== r.ort ? r.ortsteil : ''].filter(Boolean).join(' – ');
  const out = { nr: r.nr, stichwort: r.stichwort, schlagwort: r.schlagwort, strasse, ort, objekt: r.objekt, mitteiler: r.mitteiler,
    einsatzmittel: r.einsatzmittel.split(/\s*[;\n|]\s*|\s*,\s*/).filter(Boolean).join(', '), bemerkung: r.bemerkung, prio: r.prio };
  const lat = parseFloat(String(r.lat).replace(',', '.')), lng = parseFloat(String(r.lng).replace(',', '.'));
  if (isFinite(lat) && isFinite(lng) && lat > 47 && lat < 56 && lng > 5 && lng < 16) out.koord = { lat, lng, src: 'FE2' };
  else if (r.x && r.y) { out.koordText = `${r.x} ${r.y}`; out.koord = parseKoord(out.koordText); }
  else if (r.lat && r.lng) { out.koordText = `${r.lat} ${r.lng}`; out.koord = parseKoord(out.koordText); }
  if (out.koord && !out.koordText) out.koordText = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  if (r.text) out._text = r.text;
  return out;
}
export const alarmTitle = r => {
  const sw = String(r.schlagwort || '').replace(/^#?[A-Z]{1,3}\d{3,5}#/, '').replace(/#/g, ' ').trim();
  return [r.stichwort, sw].filter(Boolean).join(' – ');
};
const summary = r => [alarmTitle(r) || 'Alarm', [r.strasse, r.ort].filter(Boolean).join(', ')].filter(Boolean).join(' · ');

// ---------------------------------------------------------------- Schlüssel
async function loadCfg(force = false) {
  if (!force && cfg !== undefined && cfgT && Date.now() - cfgT < 5 * 60e3) return cfg;
  const { data, error } = await ctx.sb().rpc('lk_fe2_get', { p_unit: UID() });
  if (error) { cfg = null; cfgT = 0; return { _err: error }; }
  cfg = data ? await E2E.open(data).catch(() => null) : null; cfgT = Date.now();
  return cfg;
}
async function saveCfg(c) {
  const pub = c ? { kty: c.priv.kty, crv: c.priv.crv, x: c.priv.x, y: c.priv.y } : null;
  const { error } = await ctx.sb().rpc('lk_fe2_setup', { p_unit: UID(), p_hash: c ? await sha256(c.token) : null, p_pub: pub, p_cfg: c ? await E2E.seal(c) : null });
  if (error) throw error;
  cfg = c; cfgT = Date.now();
}
async function newCfg(old) {
  const kp = await crypto.subtle.generateKey(EC, true, ['deriveBits']);
  const priv = await crypto.subtle.exportKey('jwk', kp.privateKey);
  return { priv, token: b64url(crypto.getRandomValues(new Uint8Array(32))), map: old?.map || {}, since: Date.now() };
}
async function openAlarm(d, c) {
  if (d?.e2e !== 2) throw new Error('Format');
  const priv = await crypto.subtle.importKey('jwk', { ...c.priv, key_ops: ['deriveBits'] }, EC, false, ['deriveBits']);
  const epkRaw = fromB64(d.epk);
  const epk = await crypto.subtle.importKey('raw', epkRaw, EC, false, []);
  const bits = await crypto.subtle.deriveBits({ name: 'ECDH', public: epk }, priv, 256);
  const hk = await crypto.subtle.importKey('raw', bits, 'HKDF', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: epkRaw, info: enc.encode('lk-fe2') }, hk, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  const p = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(d.iv) }, key, fromB64(d.c));
  return JSON.parse(new TextDecoder().decode(p));
}

// ---------------------------------------------------------------- Alarme abholen
// Abholen = Löschen auf dem Server. Wer die Zeile löscht, bekommt sie zurück – so legt genau ein Tablet an.
async function claim(id) {
  const { data, error } = await ctx.sb().from('lk_items').delete().eq('unit', UID()).eq('room', ROOM()).eq('id', id).select('id');
  return !error && !!data?.length;
}
export async function checkFe2() {
  if (!ctx?.fixed()) { if (waiting.length) { waiting = []; renderWaiting(); } return; }
  if (busy) { again = true; return; }
  busy = true;
  try {
    const sb = ctx.sb();
    const { data: rows, error } = await sb.from('lk_items').select('id,data,u').eq('unit', UID()).eq('room', ROOM()).eq('kind', 'fe2').order('u');
    if (error) return;
    if (!rows?.length) { if (waiting.length) { waiting = []; renderWaiting(); } return; }
    const c = await loadCfg();
    if (!c?.priv) return;
    const list = [];
    for (const r of rows) {
      let a;
      try { a = await openAlarm(r.data, c); } catch { await claim(r.id); continue; }   // alter Schlüssel: nicht lesbar, weg damit
      if (a.p?.test != null && Object.keys(a.p).length <= 2) {
        if (await claim(r.id)) { toast(`FE2-Testalarm empfangen (${hhmm(a.at || r.u)}) – die Verbindung funktioniert`, 6000); ctx.notify(); }
        continue;
      }
      list.push({ id: r.id, at: a.at || r.u, r: mapAlarm(a.p, c) });
    }
    waiting = list;
    // Neuester Alarm wird automatisch angelegt, wenn nichts läuft und hier gerade kein Einsatz offen ist
    const last = list[list.length - 1];
    if (last && prefs.fe2Auto !== false && !ctx.active() && !S.e && Date.now() - last.at < AUTO_MAX) {
      waiting = list.slice(0, -1);
      if (await claim(last.id)) {
        ctx.notify();
        renderWaiting();
        await ctx.create(last.r, last.at, true);
        return;
      }
    }
    renderWaiting();
    if (list.length && S.e) toast(`Neuer FE2-Alarm: ${summary(list[list.length - 1].r)} – auf der Startseite anlegen`, 8000);
  } finally {
    busy = false;
    if (again) { again = false; setTimeout(checkFe2, 300); }
  }
}
// Anzeige wartender Alarme auf der Startseite (z. B. wenn schon ein Einsatz läuft)
function renderWaiting() {
  let box = document.getElementById('fe2Bar');
  if (!box) {
    const bar = document.getElementById('unitBar'); if (!bar) return;
    box = document.createElement('div'); box.id = 'fe2Bar'; box.className = 'fe2-bar'; bar.after(box);
    box.addEventListener('click', onWaitingClick);
  }
  box.innerHTML = waiting.map(w => `<div class="fe2-alarm" data-id="${esc(w.id)}"><span class="fe2-tag">FE2-Alarm ${hhmm(w.at)}</span>
    <b>${esc(summary(w.r))}</b><span class="fe2-act"><button class="btn small primary" data-f="new">Als Einsatz anlegen</button><button class="btn small" data-f="drop">Verwerfen</button></span></div>`).join('');
  box.hidden = !waiting.length;
}
async function onWaitingClick(ev) {
  const b = ev.target.closest('[data-f]'); if (!b) return;
  const w = waiting.find(x => x.id === b.closest('[data-id]').dataset.id); if (!w) return;
  if (b.dataset.f === 'drop') {
    if (!await confirmDlg(`FE2-Alarm „${summary(w.r)}“ verwerfen? Er wird auf allen Tablets entfernt.`, 'Verwerfen', true)) return;
    await claim(w.id); waiting = waiting.filter(x => x !== w); renderWaiting(); ctx.notify(); return;
  }
  // Anlegen: erst fragen (läuft schon ein Einsatz?), dann abholen
  await ctx.create(w.r, w.at, false, async () => { const ok = await claim(w.id); waiting = waiting.filter(x => x !== w); renderWaiting(); ctx.notify(); return ok; });
}

// ---------------------------------------------------------------- Einrichtung (nur Stammgeräte)
const fnUrl = () => `${prefs.sb.url.replace(/\/+$/, '')}/functions/v1/fe2-alarm`;
export const adminUrl = c => `${fnUrl()}?k=${c.token}` + TPL.map(f => `&${names(c, f)[0] || f}=[${FIELDS.find(x => x[0] === f)[1].replace(/\s*\(.*\)$/, '')}]`).join('');
export async function fe2Dlg() {
  if (!ctx?.fixed()) return toast('Die FE2-Anbindung kann nur ein Stammgerät einrichten', 4000);
  const c = await loadCfg(true);
  if (c?._err) {
    const missing = /lk_fe2|function|schema cache|does not exist/i.test(c._err.message || '');
    return toast(missing ? 'Bitte zuerst das aktuelle SQL im Supabase SQL Editor ausführen (⋯ → Supabase-Verbindung einrichten → SQL kopieren)' : sbError(c._err), 9000);
  }
  if (!c) {
    const sh = sheet({ title: 'FE2-Alarmierung', body: `<div class="hint">Alamos FE2 kann bei jedem Alarm eine Adresse aufrufen (Baustein <b>„URL öffnen“</b>). Damit landet der Alarm automatisch auf den Tablets: Das erste Stammgerät, auf dem die App offen ist, legt den Einsatz an und bucht alle Tablets ein.</div>
      <div class="hint">Der Alarm wird auf dem Server sofort verschlüsselt. Lesen können ihn nur die Stammgeräte dieser Einheit. Vorher müssen das aktuelle SQL ausgeführt und die Funktion <b>fe2-alarm</b> in Supabase angelegt sein (siehe Anleitung).</div>`,
      buttons: [{ label: 'Abbrechen' }, { label: 'Einrichten', cls: 'primary', onClick: () => { setup(); } }] });
    return sh;
  }
  const auto = prefs.fe2Auto !== false;
  const sh = sheet({ title: 'FE2-Alarmierung', wide: true, body: `<div class="hint">Eingerichtet seit ${new Date(c.since || Date.now()).toLocaleDateString('de-DE')}. Diese Adresse bekommt der FE2-Admin (Baustein „URL öffnen“). Die Teile in [eckigen Klammern] ersetzt er durch die passenden FE2-Platzhalter, nicht benötigte Teile darf er weglassen. <b>Die Adresse enthält den Zugangsschlüssel – nur an den Admin weitergeben.</b></div>
    <textarea class="input mono fe2-url" rows="6" readonly>${esc(adminUrl(c))}</textarea>
    <div class="row wrap"><button class="btn" data-a="copy">Adresse kopieren</button><button class="btn" data-a="share">Teilen…</button><button class="btn" data-a="test">Testalarm senden</button></div>
    <div class="list">
      <button class="list-btn" data-a="auto">Auf diesem Tablet Einsatz automatisch anlegen: <b>${auto ? 'an' : 'aus'}</b></button>
      <button class="list-btn" data-a="map">Zuordnung der FE2-Parameter anpassen</button>
      <button class="list-btn" data-a="renew">Neuen Zugangsschlüssel erzeugen (alte Adresse wird ungültig)</button>
      <button class="list-btn danger" data-a="off">FE2-Anbindung ausschalten</button></div>` });
  sh.body.addEventListener('click', async ev => {
    const a = ev.target.closest('[data-a]')?.dataset.a; if (!a) return;
    const url = adminUrl(c);
    if (a === 'copy') return navigator.clipboard?.writeText(url).then(() => toast('Adresse kopiert'), () => toast('Kopieren nicht möglich – bitte markieren'));
    if (a === 'share') { if (navigator.share) navigator.share({ title: 'FE2 → Führungsassistent', text: url }).catch(() => {}); else navigator.clipboard?.writeText(url).then(() => toast('Adresse kopiert')); return; }
    if (a === 'test') return sendTest(c);
    sh.close();
    if (a === 'auto') { prefs.fe2Auto = !auto; savePrefs(); toast(`Automatisch anlegen auf diesem Tablet: ${prefs.fe2Auto ? 'an' : 'aus'}`); fe2Dlg(); }
    if (a === 'map') mapDlg(c);
    if (a === 'renew' && await confirmDlg('Neuen Zugangsschlüssel erzeugen? Die bisherige Adresse in FE2 funktioniert dann nicht mehr – der Admin muss die neue Adresse eintragen.', 'Erzeugen', true)) setup(c);
    if (a === 'off' && await confirmDlg('FE2-Anbindung ausschalten? Alarme aus FE2 werden dann abgewiesen, offene Alarme gelöscht.', 'Ausschalten', true)) {
      try { await saveCfg(null); toast('FE2-Anbindung ausgeschaltet'); } catch (err) { toast(sbError(err), 6000); }
    }
  });
}
async function setup(old) {
  try {
    const c = await newCfg(old);
    await saveCfg(c);
    toast('FE2-Anbindung eingerichtet', 3000);
    fe2Dlg();
  } catch (err) {
    toast(/lk_fe2|function|schema cache/i.test(err.message || '') ? 'Bitte zuerst das aktuelle SQL im Supabase SQL Editor ausführen' : sbError(err), 9000);
  }
}
async function sendTest(c) {
  try {
    const r = await fetch(`${fnUrl()}?k=${encodeURIComponent(c.token)}&test=1`, { cache: 'no-store' });
    if (r.ok) toast('Testalarm gesendet – gleich sollte „FE2-Testalarm empfangen“ erscheinen', 5000);
    else if (r.status === 404) toast('Funktion „fe2-alarm“ nicht gefunden – bitte in Supabase anlegen (siehe Anleitung)', 8000);
    else if (r.status === 401) toast('Supabase verlangt eine Anmeldung: bei der Funktion „fe2-alarm“ „Verify JWT“ ausschalten', 9000);
    else toast(`Testalarm fehlgeschlagen (Fehler ${r.status})`, 6000);
  } catch { toast('Funktion nicht erreichbar – Internet oder Supabase prüfen', 6000); }
}
function mapDlg(c) {
  const body = document.createElement('form'); body.className = 'form'; body.onsubmit = e => e.preventDefault();
  body.innerHTML = `<div class="hint">Je Feld die Namen der Parameter in der FE2-Adresse, durch Komma getrennt (der erste Name wird in der Vorlage verwendet). Gilt für alle Stammgeräte.</div>`
    + FIELDS.map(([f, l, d]) => `<label>${esc(l)}<input class="input mono" name="${f}" value="${esc(c.map?.[f] ?? d)}" autocomplete="off" autocapitalize="off" spellcheck="false"></label>`).join('');
  sheet({ title: 'Zuordnung der FE2-Parameter', body, wide: true, buttons: [
    { label: 'Abbrechen' },
    { label: 'Standard', onClick: async () => { try { await saveCfg({ ...c, map: {} }); toast('Standard-Zuordnung'); fe2Dlg(); } catch (err) { toast(sbError(err), 6000); } } },
    { label: 'Speichern', cls: 'primary', onClick: async () => {
      const f = new FormData(body), map = {};
      for (const [k, , d] of FIELDS) { const v = String(f.get(k) || '').trim(); if (v && v !== d) map[k] = v; }
      try { await saveCfg({ ...c, map }); toast('Zuordnung gespeichert'); fe2Dlg(); } catch (err) { toast(sbError(err), 6000); }
    } }] });
}
