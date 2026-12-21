// Förderstrecken auf der Lagekarte (nur Anzeige). Geplant werden sie in der eigenen App unter foerderstrecke/.
// Austausch Ende-zu-Ende-verschlüsselt im Raum <room>:fs der Tabelle lk_items (fs:<Strecke>, fp:<Strecke>:<Pumpe> = Stand des Aufbaus), Live-Hinweis lk:<room>:fs.
// Eine Kopie liegt in e.fs, damit die Strecke auch offline und nach Einsatzende auf der Karte bleibt.
import { S, prefs, saveEinsatz, onChange } from './state.js';
import { sheet, esc, fmtTime } from './util.js';
import { api, dropChannel } from './sync.js';
import * as E2E from './e2e.js';
import { slots, moved, progress, vehLabel, allVeh } from '../foerderstrecke/js/team.js';
import { slice } from '../foerderstrecke/js/calc.js';

let F = null;      // { eid, room, ch, list: Map id → { u, data }, busy }
let redraw = () => {};
export function initFoerder(fn) {
  redraw = fn;
  onChange(track);
  setInterval(() => { if (document.visibilityState === 'visible') load(); }, 30e3);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') load(); });
  window.addEventListener('online', load);
  track();
}
function track() {
  const e = S.e, room = (prefs.unit?.id && e?.sync?.room) || null;
  if ((F?.eid || null) === (e?.id || null) && (F?.room || null) === room) return;
  if (F?.ch) dropChannel(F.ch);
  F = e ? { eid: e.id, room, ch: null, list: new Map(Object.entries(e.fs || {})), busy: false } : null;
  load();
}
async function load() {
  const f = F; if (!f?.room || f.busy || navigator.onLine === false || !E2E.hasKey()) return;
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
    if (F !== f || !ch || S.e?.id !== f.eid) return;
    S.e.fs = Object.fromEntries(f.list); saveEinsatz(S.e); redraw();
  } catch { /* offline: nächster Versuch in 30 s */ } finally { f.busy = false; }
}

const num = v => Math.round(v).toLocaleString('de-DE'), bar = v => v.toFixed(1).replace('.', ',') + ' bar';
const routes = () => [...(F?.list || [])].filter(([id]) => id.startsWith('fs:')).map(([id, x]) => ({ ...x.data, id: id.slice(3) }));
const markOf = r => k => F?.list.get(`fp:${r.id}:${k}`)?.data || {};
export const foerderCount = () => routes().length;
export function drawFoerder(L, layer) {
  layer.clearLayers();
  if (!S.e || F?.eid !== S.e.id || prefs.foerder === false) return;
  if (F.list.size) S.e.fs = Object.fromEntries(F.list);   // „Rückgängig“ holt sonst eine alte Kopie zurück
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
function infoDlg(r) {
  const c = r.calc, mark = markOf(r), g = c && progress(r, mark), kv = (a, b) => `<tr><td>${a}</td><td><b>${b}</b></td></tr>`;
  sheet({ title: r.name || 'Förderstrecke', body: c ? `
    ${c.ok ? '' : '<div class="hint warn-box">Der Druck reicht an mindestens einer Stelle nicht. Strecke in der Förderstrecken-App prüfen.</div>'}
    <table class="fs-tab">${kv('Länge', num(c.len) + ' m')}${kv('Wassermenge', num(r.opt.q) + ' l/min')}${kv('Leitung', r.opt.lines === 2 ? 'Doppelleitung B' : 'einfache B-Leitung')}
      ${kv('Pumpen PFPN 10-1000', num(c.pumps.length * c.perSite))}${kv('B-Schläuche', num(c.hoses))}${kv('Druck an der Einsatzstelle', bar(c.end))}${kv('Aufbau', `${g.p} von ${g.n} Pumpen stehen, ${g.l} von ${g.sections} Leitungen liegen, ${g.w} von ${g.n} Wasser marsch`)}</table>
    <table class="fs-tab"><tr><th>Pumpe</th><th>Eingang / Ausgang</th><th>Fahrzeug</th><th>Stand</th></tr>${slots(r).map(s => { const m = mark(s.k), mv = moved(s, m);
      return `<tr><td>${s.k === 'e' ? 'Einsatzstelle' : +s.k + 1}<br><small>${num(s.m)} m</small></td><td>${s.pin == null ? 'Entnahme' : bar(s.pin)}${s.pout ? ' / ' + bar(s.pout) : ''}</td><td>${((r.veh || {})[s.k] || []).map(v => esc(vehLabel(v))).join('<br>') || '–'}</td><td>${[m.p && (mv ? 'Standort geändert' : `steht ${fmtTime(m.p)}`), m.l && `Leitung ${fmtTime(m.l)}`, m.w && `Wasser ${fmtTime(m.w)}`].filter(Boolean).join('<br>') || '–'}</td></tr>`; }).join('')}</table>
    ${allVeh(r).some(v => v.k === 'x') ? `<p>Material und Leitungsbau: ${r.veh.x.map(v => esc(vehLabel(v))).join(', ')}</p>` : ''}
    <div class="hint">Dazu kommt die Pumpe an der Einsatzstelle. Planungshilfe ohne Gewähr, maßgeblich sind die Manometer vor Ort. Geändert wird die Strecke in der Förderstrecken-App.</div>`
    : '<p>Für diese Strecke liegt noch keine Berechnung vor.</p>' });
}
