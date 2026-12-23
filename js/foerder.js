// Förderstrecken auf der Lagekarte und Abschnitt „Wasserförderung“. Geplant werden sie in der eigenen App unter foerderstrecke/.
// Austausch Ende-zu-Ende-verschlüsselt im Raum <room>:fs der Tabelle lk_items (fs:<Strecke>, fp:<Strecke>:<Pumpe> = Stand des Aufbaus), Live-Hinweis lk:<room>:fs.
// Eine Kopie liegt in e.fs, damit die Strecke auch offline und nach Einsatzende auf der Karte bleibt.
import { S, prefs, saveEinsatz, onChange, locked } from './state.js';
import { sheet, esc, fmtTime, toast, confirmDlg } from './util.js';
import { api, dropChannel } from './sync.js';
import * as E2E from './e2e.js';
import { editSection, renderRadio } from './kraefte.js';
import { slots, slotName, moved, progress, vehLabel, allVeh, sameVeh, crewOf, secOf, assign, unassign, SEC } from '../foerderstrecke/js/team.js';
import { slice } from '../foerderstrecke/js/calc.js';

let F = null;      // { eid, room, ch, list: Map id → { u, data }, busy }
let redraw = () => {};
export function initFoerder(fn) { redraw = fn; fn(); }
// Gleich beim Start, nicht erst mit der Lagekarte: Funkskizze und Kräfte brauchen die Strecken auch
setTimeout(() => {
  onChange(track);
  setInterval(() => { if (document.visibilityState === 'visible') load(); }, 30e3);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') load(); });
  window.addEventListener('online', load);
  track();
});
function track() {
  const e = S.e, room = (prefs.unit?.id && e?.sync?.room) || null;
  if ((F?.eid || null) === (e?.id || null) && (F?.room || null) === room) return;
  if (F?.ch) dropChannel(F.ch);
  F = e ? { eid: e.id, room, ch: null, list: new Map(Object.entries(e.fs || {})), busy: false } : null;
  load();
}
async function load() {
  const f = F; if (!f?.room || f.busy || locked() || navigator.onLine === false || !E2E.hasKey()) return;
  f.busy = true;
  try {
    const sb = await api(); if (F !== f) return;
    if (!f.ch) { f.ch = sb.channel(`lk:${f.room}:fs`, { config: { private: true, broadcast: { self: false } } }); f.ch.on('broadcast', { event: 'm' }, () => load()).subscribe(); }
    const { data: heads, error } = await sb.from('lk_items').select('id,u,deleted').eq('room', f.room + ':fs');
    if (error || F !== f) return;
    let ch = false;
    // Fehlende Zeilen NICHT entfernen: nach „für alle beenden“ ist der Raum leer, die eigene Kopie soll bleiben
    for (const h of heads) if (h.deleted && f.list.delete(h.id)) ch = true;
    const want = heads.filter(h => !h.deleted && f.list.get(h.id)?.u !== h.u).map(h => h.id);
    if (want.length) {
      const r = await sb.from('lk_items').select('id,data,u').eq('room', f.room + ':fs').in('id', want);
      if (r.error || F !== f) return;
      for (const x of (await E2E.openRows(r.data)).rows) if (x.data) { f.list.set(x.id, { u: x.u, data: x.data }); ch = true; }
    }
    if (F !== f || !ch || S.e?.id !== f.eid || locked()) return;
    S.e.fs = Object.fromEntries(f.list); saveEinsatz(S.e); redraw(); renderRadio();
  } catch { /* offline: nächster Versuch in 30 s */ } finally { f.busy = false; }
}

const num = v => Math.round(v).toLocaleString('de-DE'), bar = v => v.toFixed(1).replace('.', ',') + ' bar';
const routes = () => [...(F?.list || [])].filter(([id]) => id.startsWith('fs:')).map(([id, x]) => ({ ...x.data, id: id.slice(3) }));
const markOf = r => k => F?.list.get(`fp:${r.id}:${k}`)?.data || {};
export const foerderCount = () => routes().length;
export function drawFoerder(L, layer) {
  layer.clearLayers();
  if (!S.e || F?.eid !== S.e.id || prefs.foerder === false) return;
  if (F.list.size || S.e.fs) S.e.fs = Object.fromEntries(F.list);   // „Rückgängig“ holt sonst eine alte Kopie zurück
  for (const r of routes()) {
    if (!(r.pts?.length > 1)) continue;
    const two = r.opt?.lines === 2, info = () => infoDlg(r), ln = (color, weight, o = {}) => L.polyline(r.pts, { color, weight, interactive: false, pane: 'hyd', ...o }).addTo(layer);
    ln('#fff', two ? 11 : 8, { opacity: 0.9 }); ln('#0b63ce', two ? 8 : 5); if (two) ln('#fff', 2);
    const sl = slots(r), mark = markOf(r), st = i => { const m = sl[i] && mark(sl[i].k); return !m ? '' : m.w ? ' ok wm' : m.p && !moved(sl[i], m) ? ' ok' : ''; };
    for (const s of sl) if (s.next && mark(s.k).l) L.polyline(slice(r.pts, s.m, s.next.m), { color: '#1f9d55', weight: two ? 8 : 5, interactive: false, pane: 'hyd' }).addTo(layer);   // Leitung liegt
    ln('#000', 26, { opacity: 0, interactive: true }).on('click', info);
    const mk = (ll, cls, t) => L.marker(ll, { pane: 'hyd', keyboard: false, icon: L.divIcon({ className: 'fs-pin', html: `<span class="${cls}">${t}</span>`, iconSize: [28, 28], iconAnchor: [14, 14] }) }).on('click', info).addTo(layer);
    mk(r.pts[r.pts.length - 1], 'e' + st(sl.length - 1), '');
    if (r.calc) r.calc.pumps.forEach((p, i) => mk(p.ll, (p.bad ? 'bad' : i ? '' : 'w') + st(i), i + 1)); else mk(r.pts[0], 'w', '');
  }
}
// ---------------------------------------------------------------- Abschnitt „Wasserförderung“
// Wer im Abschnitt steht, gehört zur Strecke (f.sec, wie jede Zuordnung). An der Strecke selbst steht nur, wer welche Pumpe betreibt (r.veh).
export const waterSec = e => secOf(e?.sections);
export const isWater = s => !!secOf([s]);
export const WATER = SEC;
// Abschnitt öffnen, sonst wie jeden anderen anlegen (Name schon eingetragen)
const openWater = () => editSection(waterSec(S.e)?.id || null, null, SEC);
export function waterBox() {
  const b = document.createElement('div'), l = routes(); if (!l.length) return b;
  b.className = 'sec-units'; b.innerHTML = `<b>Förderstrecken</b>${l.map((r, i) => `<button type="button" class="btn" data-r="${i}">${esc(r.name || 'Förderstrecke')}: Pumpen und Stand</button>`).join('')}`;
  b.addEventListener('click', e => { const i = e.target.closest('[data-r]')?.dataset.r; if (i) infoDlg(l[i]); });
  return b;
}
const crew = r => crewOf(r, S.e.forces || [], S.e.sections || [], routes());
const canWrite = () => !!F?.room && !locked() && prefs.unit?.role !== 'guest';
// Strecke ändern: neuesten Stand holen, ändern, zurückschreiben
let chain = Promise.resolve();      // nacheinander, sonst überschreiben sich zwei Änderungen derselben Strecke
const patchRoute = (id, fn) => (chain = chain.then(() => writeRoute(id, fn)));
async function writeRoute(id, fn) {
  const f = F, key = 'fs:' + id;
  try {
    const sb = await api(), q = await sb.from('lk_items').select('id,data,u,deleted').eq('room', f.room + ':fs').eq('id', key);
    if (q.error) throw q.error;
    if (!q.data[0] || q.data[0].deleted) throw new Error('Strecke gibt es nicht mehr');
    const x = (await E2E.openRows(q.data)).rows[0], data = x.data, was = JSON.stringify(data.veh || {}); fn(data);
    if (JSON.stringify(data.veh || {}) === was) return true;
    const u = Math.max(Date.now(), x.u + 1); data.updated = u;
    const { error } = await sb.from('lk_items').upsert([{ unit: prefs.unit.id, room: f.room + ':fs', id: key, kind: 'fs', data: await E2E.seal(data), u, deleted: false }]);
    if (error) throw error;
    f.list.set(key, { u, data }); f.ch?.send({ type: 'broadcast', event: 'm', payload: { t: u } })?.catch?.(() => {});
    if (F === f && S.e?.id === f.eid) { S.e.fs = Object.fromEntries(f.list); saveEinsatz(S.e); redraw(); }
    return true;
  } catch (err) { console.warn('Förderstrecke', err); return false; }
}
// Strecke mitsamt Aufbaustand für alle löschen
async function removeRoute(r) {
  const f = F, ids = [...f.list.keys()].filter(k => k === 'fs:' + r.id || k.startsWith(`fp:${r.id}:`));
  try {
    const sb = await api(), now = Date.now();
    const { error } = await sb.from('lk_items').upsert(ids.map(id => ({ unit: prefs.unit.id, room: f.room + ':fs', id, kind: id.slice(0, 2), data: null, u: Math.max(now, (f.list.get(id).u || 0) + 1), deleted: true })));
    if (error) throw error;
  } catch (err) { console.warn('Förderstrecke', err); return false; }
  for (const id of ids) f.list.delete(id);
  f.ch?.send({ type: 'broadcast', event: 'm', payload: { t: Date.now() } })?.catch?.(() => {});
  if (F === f && S.e?.id === f.eid) { S.e.fs = Object.fromEntries(f.list); saveEinsatz(S.e); redraw(); renderRadio(); }
  return true;
}
// Ein aus dem Abschnitt genommenes Fahrzeug betreibt auch keine Pumpe mehr
export function dropFromRoutes(f) {
  const v = { id: f.id, name: f.name }; if (!canWrite()) return;
  for (const r of routes()) if (allVeh(r).some(x => sameVeh(x, v))) patchRoute(r.id, d => unassign(d, v));
}
function pumpDlg(r, k) {
  const l = crew(r).list, b = document.createElement('div');
  b.innerHTML = l.map((v, i) => `<label class="check"><input type="checkbox" value="${i}" ${v.ks.includes(k) ? 'checked' : ''}> <span>${esc(vehLabel(v))}${v.ks.filter(x => x !== k).length ? ` <small>auch ${v.ks.filter(x => x !== k).map(x => slotName(r, x)).join(', ')}</small>` : ''}</span></label>`).join('') || `<p>Im Abschnitt „${SEC}“ ist noch kein Fahrzeug.</p>`;
  b.insertAdjacentHTML('beforeend', '<div class="hint">Ein Fahrzeug darf mehrere Pumpen betreiben. Die Angabe ist freiwillig.</div>');
  sheet({ title: `${slotName(r, k)}: betrieben von`, body: b, buttons: [{ label: 'Abbrechen', onClick: () => { infoDlg(r); } }, { label: 'Speichern', cls: 'primary', onClick: async () => {
    const on = [...b.querySelectorAll('input:checked')].map(i => +i.value);
    if (!await patchRoute(r.id, d => l.forEach((v, i) => { if (on.includes(i)) assign(d, k, v); else if (v.ks.includes(k)) unassign(d, v, k); }))) { toast('Nicht gespeichert: keine Verbindung zum Server', 4000); return false; }
    const n = routes().find(x => x.id === r.id); if (n) infoDlg(n);
  } }] });
}
function infoDlg(r) {
  const c = r.calc, mark = markOf(r), g = c && progress(r, mark), kv = (a, b) => `<tr><td>${a}</td><td><b>${b}</b></td></tr>`;
  const l = c ? crew(r).list : [], ed = canWrite() && c;
  const s = sheet({ title: r.name || 'Förderstrecke', body: c ? `
    ${c.ok ? '' : '<div class="hint warn-box">Der Druck reicht an mindestens einer Stelle nicht. Strecke in der Förderstrecken-App prüfen.</div>'}
    <table class="fs-tab">${kv('Länge', num(c.len) + ' m')}${kv('Wassermenge', num(r.opt.q) + ' l/min')}${kv('Leitung', r.opt.lines === 2 ? 'Doppelleitung B' : 'einfache B-Leitung')}
      ${kv('Pumpen PFPN 10-1000', num(c.pumps.length * c.perSite))}${kv('B-Schläuche', num(c.hoses))}${r.opt.open ? kv('Behälter vor der Einsatzstelle', r.opt.vol ? num(r.opt.vol) + ' l' : 'ja') : ''}${kv(r.opt.open ? 'Druck am Behälter' : 'Druck an der Einsatzstelle', bar(c.end))}${kv('Aufbau', `${g.p} von ${g.n} Pumpen gesetzt, ${g.l} von ${g.sections} Leitungen liegen, ${g.w} von ${g.n} Wasser marsch`)}</table>
    <table class="fs-tab"><tr><th>Pumpe</th><th>Eingang / Ausgang</th><th>Betrieben von</th><th>Stand</th></tr>${slots(r).map(s => { const m = mark(s.k), mv = moved(s, m);
      return `<tr><td>${s.k === 'e' ? 'Einsatzstelle' : +s.k + 1}<br><small>${num(s.m)} m</small></td><td>${s.pin == null ? 'Entnahme' : bar(s.pin)}${s.pout ? ' / ' + bar(s.pout) : ''}</td><td>${((t = l.filter(v => v.ks.includes(s.k)).map(v => esc(v.name || v.typ)).join('<br>')) => (ed ? `<button class="btn small" data-p="${s.k}">${t || 'festlegen'}</button>` : t || '–'))()}</td><td>${[m.p && (mv ? 'Standort geändert' : `steht ${fmtTime(m.p)}`), m.l && `Leitung ${fmtTime(m.l)}`, m.w && `Wasser ${fmtTime(m.w)}`].filter(Boolean).join('<br>') || '–'}</td></tr>`; }).join('')}</table>
    <p><b>Fahrzeuge der Strecke:</b> ${l.map(v => esc(vehLabel(v))).join(', ') || 'noch keine'}</p>
    <div class="hint">Dazu kommt die Pumpe an der Einsatzstelle. Planungshilfe ohne Gewähr, maßgeblich sind die Manometer vor Ort. Geändert wird die Strecke in der Förderstrecken-App.</div>`
    : '<p>Für diese Strecke liegt noch keine Berechnung vor.</p>', buttons: S.view || locked() ? [] : [...(canWrite() ? [{ label: 'Löschen', cls: 'danger', onClick: async () => {
    if (!await confirmDlg(`„${r.name || 'Förderstrecke'}“ löschen? Sie verschwindet bei allen Geräten im Einsatz. Die Fahrzeuge bleiben im Abschnitt.`, 'Löschen', true)) return false;
    if (!await removeRoute(r)) { toast('Nicht gelöscht: keine Verbindung zum Server', 4000); return false; }
  } }] : []), { label: 'Fahrzeuge zuordnen', cls: 'primary', onClick: () => { openWater(); } }] });
  s.body.addEventListener('click', e => { const k = e.target.closest('[data-p]')?.dataset.p; if (k != null) { s.close(); pumpDlg(r, k); } });
}
