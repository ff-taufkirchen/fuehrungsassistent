// FE2-Alarmierung (Alamos FE2): FE2 ruft bei jedem Alarm eine Adresse auf (Baustein „URL öffnen“).
// Die Supabase-Funktion „fe2-alarm“ verschlüsselt den Alarm sofort mit dem öffentlichen Schlüssel der Einheit
// (ECDH P-256 + AES-GCM). Den privaten Schlüssel haben nur die Stammgeräte – er liegt, mit dem
// Einheitsschlüssel verschlüsselt, in lk_fe2.cfg und ist serverseitig nur für Stammgeräte abrufbar.
// Das erste Stammgerät, das einen Alarm abholt, legt den Einsatz an und startet ihn für die Einheit;
// erst danach wird der Alarm auf dem Server gelöscht. Eingerichtet wird das in der Verwaltung (Technik).
import { S, prefs, commit } from './state.js';
import { toast, esc, confirmDlg, uid } from './util.js';
import { TYPES, matchForce, funkKey, forceLabel, STATUS, personRole, personFields } from './kraefte.js';
import { FIELDS, names, EC, readCfg } from './fe2conf.js';
import { parseKoord } from './faxocr.js';

let ctx = null, cfg = null, cfgT = 0, busy = false, again = false, waiting = [];
const AUTO_MAX = 60 * 60e3;   // ältere Alarme (z. B. Tablet war aus) nicht mehr automatisch anlegen, nur anzeigen
export function initFe2(c) { ctx = c; }
const UID = () => ctx.unit().id;
const ROOM = () => UID() + ':fe2';
const enc = new TextEncoder();
const fromB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const hhmm = t => new Date(t).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

// ---------------------------------------------------------------- Meldungen aus FE2 lesen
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
// Art der Meldung: Alarm, Statusmeldung eines Fahrzeugs oder nachgebuchtes Fahrzeug
export function kindOf(p, c = cfg) {
  if (p?.test != null && Object.keys(p).length <= 2) return 'test';
  const low = Object.fromEntries(Object.entries(p || {}).map(([k, v]) => [k.toLowerCase(), clean(v)]));
  const get = f => { for (const n of names(c, f)) if (low[n]) return low[n]; return ''; };
  const art = get('art').toLowerCase(), fz = get('fz'), st = get('status');
  if (/status|fms/.test(art)) return 'status';
  if (/fahrzeug|nach|buch|zusatz|vehicle|unit|einheit/.test(art)) return 'book';
  if (/alarm|einsatz/.test(art)) return 'alarm';
  const alarmy = ['stichwort', 'schlagwort', 'strasse', 'ort', 'text', 'lat'].some(f => get(f));
  if (fz && /\d/.test(st) && !alarmy) return 'status';
  if (fz && !alarmy) return 'book';
  return 'alarm';
}
export function mapUpdate(p, c = cfg) {
  const low = Object.fromEntries(Object.entries(p || {}).map(([k, v]) => [k.toLowerCase(), clean(v)]));
  const get = f => { for (const n of names(c, f)) if (low[n]) return low[n]; return ''; };
  const fz = get('fz') || get('einsatzmittel');
  return { fz: fz.split(/\s*[;\n|]\s*|\s*,\s*/).filter(Boolean), status: (get('status').match(/\d/) || [''])[0], nr: get('nr') };
}
export const alarmTitle = r => {
  const sw = String(r.schlagwort || '').replace(/^#?[A-Z]{1,3}\d{3,5}#/, '').replace(/#/g, ' ').trim();
  return [r.stichwort, sw].filter(Boolean).join(' – ');
};
const summary = r => [alarmTitle(r) || 'Alarm', [r.strasse, r.ort].filter(Boolean).join(', ')].filter(Boolean).join(' · ');

// ---------------------------------------------------------------- Schlüssel
async function loadCfg(force = false) {
  if (!force && cfg !== undefined && cfgT && Date.now() - cfgT < 5 * 60e3) return cfg;
  try { cfg = await readCfg(ctx.sb()); cfgT = Date.now(); } catch (err) { cfg = null; cfgT = 0; return { _err: err }; }
  return cfg;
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
// Status, Testalarme und Verworfenes: abholen = löschen. Wer die Zeile löscht, bekommt sie zurück.
async function take(id) {
  const { data, error } = await ctx.sb().from('lk_items').delete().eq('unit', UID()).eq('room', ROOM()).eq('id', id).select('id');
  return !error && !!data?.length;
}
// Alarme: erst reservieren (kind 'fe2c'), nach dem Anlegen löschen. Der Server ändert die Zeile nur für ein Tablet,
// so legt genau eines an. Klappt das Anlegen nicht, wird der Alarm wieder frei; fällt das Tablet aus, nach CLAIM_MAX.
const CLAIM_MAX = 2 * 60e3;
const made = new Set(), failed = new Set();   // hier angelegt bzw. hier gescheitert (nicht erneut automatisch versuchen)
let claimT = null;
async function setKind(id, from, to, u, oldU) {
  let q = ctx.sb().from('lk_items').update({ kind: to, u }).eq('unit', UID()).eq('room', ROOM()).eq('id', id).eq('kind', from);
  if (oldU != null) q = q.eq('u', oldU);
  const { data, error } = await q.select('id');
  return !error && !!data?.length;
}
const claim = id => setKind(id, 'fe2', 'fe2c', Date.now());
const release = w => setKind(w.id, 'fe2c', 'fe2', w.at);
// Nach dem Anlegen: Alarm löschen oder, wenn es nicht geklappt hat, für alle wieder freigeben
async function settle(w, ok) {
  if (ok) { made.add(w.id); await take(w.id); }
  else { failed.add(w.id); await release(w); }
  ctx.notify();
}
// Übungen zählen nicht: Echte Statusmeldungen gehören nicht hinein und warten auf dem Server auf den echten Einsatz
const inE = () => { const a = ctx.active(); return !!(a && !a.ueb && S.e && !S.e.ueb && !S.e.closed && S.e.sync?.room === a.room); };
const norm = v => String(v || '').toLowerCase().replace(/\s+/g, ' ').trim();
// Live-Hinweis vom Server: Statusmeldungen interessieren nur Tablets, die gerade im Einsatz sind
export function onHint(p) { if (p?.s && !inE()) return; checkFe2(); }
export async function checkFe2() {
  if (!ctx?.fixed()) { if (waiting.length) { waiting = []; renderWaiting(); } return; }
  if (busy) { again = true; return; }
  busy = true;
  try {
    const sb = ctx.sb();
    const { data: rows, error } = await sb.from('lk_items').select('id,data,u,kind').eq('unit', UID()).eq('room', ROOM()).in('kind', ['fe2', 'fe2u', 'fe2c']).order('u');
    if (error) return;
    clearTimeout(claimT);
    if (!rows?.length) { if (waiting.length) { waiting = []; renderWaiting(); } return; }
    let c = await loadCfg(), fresh = false;
    if (!c?.priv) return;
    const list = [], updates = [];
    for (const r of rows) {
      if (made.has(r.id)) { await take(r.id); continue; }   // Einsatz steht schon, nur das Löschen fehlte noch
      // Von einem anderen Tablet reserviert: warten, bis es fertig ist oder die Reservierung abläuft
      const left = r.kind === 'fe2c' ? r.u + CLAIM_MAX - Date.now() : 0;
      if (left > 0) { claimT = setTimeout(checkFe2, Math.min(left, CLAIM_MAX) + 500); continue; }
      let a;
      try { a = await openAlarm(r.data, c); }
      catch {
        // Evtl. hat ein anderes Tablet gerade einen neuen Schlüssel erzeugt: einmal neu laden, erst dann als unlesbar löschen
        if (!fresh) { fresh = true; const n = await loadCfg(true); if (!n?.priv) return; c = n; }
        try { a = await openAlarm(r.data, c); } catch { await take(r.id); continue; }
      }
      if (r.kind === 'fe2c' && !await setKind(r.id, 'fe2c', 'fe2', a.at || r.u, r.u)) continue;
      const kind = kindOf(a.p, c), at = a.at || r.u;
      if (kind === 'test') {
        if (await take(r.id)) { toast(`FE2-Testalarm empfangen (${hhmm(at)}) – die Verbindung funktioniert`, 6000); ctx.notify(); }
        continue;
      }
      if (kind === 'status' || kind === 'book') {
        if (!inE()) continue;   // wartet (höchstens 30 min auf dem Server), bis ein Stammgerät im Einsatz ist
        const u = mapUpdate(a.p, c);
        // vor dem Einsatz gemeldet oder zu einem anderen Einsatz (Einsatznummer): verwerfen
        if (at < (S.e.created || 0) - 10 * 60e3 || (u.nr && S.e.alarm?.nr && norm(u.nr) !== norm(S.e.alarm.nr))) { await take(r.id); continue; }
        if (await take(r.id)) updates.push({ kind, u, at });
        continue;
      }
      const al = mapAlarm(a.p, c);
      // derselbe Alarm noch einmal (gleiche Einsatznummer, z. B. mit nachalarmierten Fahrzeugen): ergänzen statt neu anlegen
      if (inE() && al.nr && norm(al.nr) === norm(S.e.alarm?.nr)) {
        if (await take(r.id)) updates.push({ kind: 'book', u: { fz: al.einsatzmittel.split(/\s*,\s*/).filter(Boolean) }, at });
        continue;
      }
      list.push({ id: r.id, at, r: al });
    }
    if (updates.length && inE()) commit(e => { for (const x of updates) applyUpdate(e, x); });
    waiting = list;
    // Neuester Alarm wird automatisch angelegt, wenn nichts läuft und hier gerade kein Einsatz offen ist. Eine Übung hält ihn nicht auf.
    const frei = (!ctx.active() || ctx.active().ueb) && (!S.e || S.e.ueb);
    const last = list[list.length - 1];
    if (last && !failed.has(last.id) && prefs.fe2Auto !== false && frei && Date.now() - last.at < AUTO_MAX) {
      waiting = list.slice(0, -1);
      if (await claim(last.id)) {
        renderWaiting();
        let ok = false;
        try { ok = await ctx.create(last.r, last.at, true); } catch (err) { console.error('FE2-Alarm anlegen:', err); }
        await settle(last, ok);
        if (!ok) {
          waiting = list; renderWaiting();
          toast(`FE2-Alarm konnte hier nicht angelegt werden: ${summary(last.r)} – bitte auf der Startseite anlegen`, 15000);
        }
        return;
      }
    }
    renderWaiting();
    if (list.length && S.e && !S.e.ueb) toast(`Neuer FE2-Alarm: ${summary(list[list.length - 1].r)} – auf der Startseite anlegen`, 8000);
  } finally {
    busy = false;
    if (again) { again = false; setTimeout(checkFe2, 300); }
  }
}

// ---------------------------------------------------------------- Status und Nachbuchungen → Kräfteübersicht
export const FMS_NAME = { 0: 'Notruf', 1: 'Einsatzbereit über Funk', 2: 'Einsatzbereit auf Wache', 3: 'Einsatz übernommen', 4: 'Am Einsatzort',
  5: 'Sprechwunsch', 6: 'Nicht einsatzbereit', 7: 'Patient aufgenommen', 8: 'Am Transportziel', 9: 'Sonstiges' };
const FUNK_TYP = [[/^10$/, 'KdoW'], [/^11$/, 'ELW 1'], [/^12$/, 'ELW 2'], [/^14$/, 'MTW'], [/^2\d$/, 'TLF 3000'], [/^3\d$/, 'DLK 23-12'], [/^4\d$/, 'LF 20'], [/^61$/, 'RW']];
function findForce(e, name) {
  const n = norm(name), list = (e.forces || []).filter(f => !f.person);
  // Genauer Name zuerst – auch Personen aus der Alarmierung (KBM, Kater …)
  const ex = (e.forces || []).find(f => norm(f.fe2) === n || norm(f.name) === n); if (ex) return ex;
  const m = matchForce(e, name); if (m) return m;
  // FE2 nennt eigene Fahrzeuge evtl. nur mit Nummer („40/1“): eindeutig über die Funkrufnummer
  const k = funkKey(name); if (!k) return null;
  const same = list.filter(f => { const fk = funkKey(f.name); return fk && fk.nr === k.nr && (!k.place || !fk.place || fk.place === k.place); });
  return same.length === 1 ? same[0] : null;
}
function newForce(e, name, status, t) {
  const m = name.match(/(\d{1,2})\/\d{1,2}/), typ = (m && FUNK_TYP.find(([rx]) => rx.test(m[1]))?.[1]) || '';
  const d = TYPES[typ] || [0, 1, 2, 0];
  const pr = personRole(name);   // Führungskräfte (KBM, Kater …) als Person, nicht als Fahrzeug
  const f = { id: uid(), t, typ, name, org: 'fw', staerke: d.slice(0, 3), pa: d[3], status, sec: null, funk: '', auftrag: '', fe2: name, ...(pr ? personFields(pr) : {}) };
  if (status !== 'anfahrt') f.ankunft = t;
  (e.forces ||= []).push(f);
  return f;
}
export function applyUpdate(e, { kind, u, at }) {
  const t = Math.min(at || Date.now(), Date.now());
  if (kind === 'book') {
    for (const name of u.fz) {
      const f = findForce(e, name);
      if (f && f.status !== 'ab') { f.fe2 ||= name; continue; }
      if (f) { f.status = 'anfahrt'; e.log.push({ id: uid(), t, text: `${forceLabel(f)}: erneut alarmiert (FE2)` }); continue; }
      const nf = newForce(e, name, 'anfahrt', t);
      e.log.push({ id: uid(), t, text: `${forceLabel(nf)}: nachalarmiert (FE2)` });
    }
    return;
  }
  const s = +u.status; if (!(s in FMS_NAME)) return;
  for (const name of u.fz) {
    let f = findForce(e, name);
    // unbekanntes Fahrzeug meldet sich auf den Einsatz (3/4): aufnehmen; Status 1/2/6 betrifft den Einsatz nicht
    if (!f) { if (![3, 4].includes(s)) continue; f = newForce(e, name, s === 4 ? 'vorort' : 'anfahrt', t); e.log.push({ id: uid(), t, text: `${forceLabel(f)}: per Status ${s} aufgenommen (FE2)` }); }
    f.fe2 ||= name;
    const prev = f.status; let k = prev;
    if (s === 3 && prev === 'ab') k = 'anfahrt';
    if (s === 4 && (prev === 'anfahrt' || prev === 'ab')) k = 'vorort';
    // Status 1/2 = wieder frei. Vor Status 3/4 heißt das nur „noch auf der Wache“
    if ((s === 1 || s === 2) && (prev !== 'anfahrt' || f.fmsOut)) k = 'ab';
    if (s === 3 || s === 4) f.fmsOut = true;
    f.fms = { s, t };
    if (k !== prev) { f.status = k; if (k !== 'anfahrt' && k !== 'ab' && !f.ankunft) f.ankunft = t; }
    e.log.push({ id: uid(), t, text: `${forceLabel(f)}: Status ${s} – ${FMS_NAME[s]}${k !== prev && STATUS[k].name !== FMS_NAME[s] ? ' → ' + STATUS[k].name : ''}` });
    if (s === 0) toast(`NOTRUF (Status 0) von ${forceLabel(f)}!`, 20000);
    if (s === 5) toast(`Sprechwunsch: ${forceLabel(f)}`, 8000);
  }
}
// Anzeige wartender Alarme auf der Startseite (z. B. wenn schon ein Einsatz läuft)
function renderWaiting() {
  if (waiting.length) window.dispatchEvent(new Event('lk:alarm'));   // Bildschirmschoner beenden
  let box = document.getElementById('fe2Bar');
  if (!box) {
    const bar = document.getElementById('unitBar'); if (!bar) return;
    box = document.createElement('div'); box.id = 'fe2Bar'; box.className = 'fe2-bar'; bar.after(box);
    box.addEventListener('click', onWaitingClick);
  }
  const html = waiting.map(w => `<div class="fe2-alarm" data-id="${esc(w.id)}"><span class="fe2-tag">FE2-Alarm ${hhmm(w.at)}</span>
    <b>${esc(summary(w.r))}</b><span class="fe2-act"><button class="btn small primary" data-f="new">Als Einsatz anlegen</button><button class="btn small" data-f="drop">Verwerfen</button></span></div>`).join('');
  box.innerHTML = html; box.hidden = !waiting.length;
  // Läuft hier eine Übung, liegt der echte Alarm groß darüber (sichtbar nur mit body.ueb)
  let over = document.getElementById('fe2Over');
  if (!over) {
    if (!waiting.length) return;
    over = document.createElement('div'); over.id = 'fe2Over'; over.className = 'fe2-over'; document.body.append(over);
    over.addEventListener('click', onWaitingClick);
  }
  over.innerHTML = waiting.length ? `<div><h2>ECHTER ALARM</h2>${html}<p>„Als Einsatz anlegen“ beendet die Übung.</p></div>` : '';
  over.hidden = !waiting.length;
}
async function onWaitingClick(ev) {
  const b = ev.target.closest('[data-f]'); if (!b) return;
  const w = waiting.find(x => x.id === b.closest('[data-id]').dataset.id); if (!w) return;
  if (b.dataset.f === 'drop') {
    if (!await confirmDlg(`FE2-Alarm „${summary(w.r)}“ verwerfen? Er wird auf allen Tablets entfernt.`, 'Verwerfen', true)) return;
    await take(w.id); waiting = waiting.filter(x => x !== w); renderWaiting(); ctx.notify(); return;
  }
  // Anlegen: erst fragen (läuft schon ein Einsatz?), dann abholen
  let claimed = false;
  let ok = false;
  try {
    ok = await ctx.create(w.r, w.at, false, async () => { claimed = await claim(w.id); waiting = waiting.filter(x => x !== w); renderWaiting(); return claimed; });
  } catch (err) { console.error('FE2-Alarm anlegen:', err); }
  if (!claimed) return;   // abgebrochen oder schon von einem anderen Tablet übernommen
  await settle(w, ok);
  if (!ok) { toast('Einsatz konnte nicht angelegt werden – der Alarm steht wieder auf der Startseite', 8000); checkFe2(); }
}
