// Förderstrecken auf der Lagekarte (nur Anzeige). Geplant werden sie in der eigenen App unter foerderstrecke/.
// Austausch Ende-zu-Ende-verschlüsselt im Raum <room>:fs der Tabelle lk_items (id fs:<Strecke>), Live-Hinweis lk:<room>:fs.
// Eine Kopie liegt in e.fs, damit die Strecke auch offline und nach Einsatzende auf der Karte bleibt.
import { S, prefs, saveEinsatz, onChange } from './state.js';
import { sheet } from './util.js';
import { api, dropChannel } from './sync.js';
import * as E2E from './e2e.js';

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
export const foerderCount = () => F?.list.size || 0;
export function drawFoerder(L, layer) {
  layer.clearLayers();
  if (!S.e || F?.eid !== S.e.id || prefs.foerder === false) return;
  if (F.list.size) S.e.fs = Object.fromEntries(F.list);   // „Rückgängig“ holt sonst eine alte Kopie zurück
  for (const { data: r } of F.list.values()) {
    if (!(r.pts?.length > 1)) continue;
    const two = r.opt?.lines === 2, info = () => infoDlg(r), ln = (color, weight, o = {}) => L.polyline(r.pts, { color, weight, interactive: false, pane: 'hyd', ...o }).addTo(layer);
    ln('#fff', two ? 11 : 8, { opacity: 0.9 }); ln('#0b63ce', two ? 8 : 5); if (two) ln('#fff', 2);
    ln('#000', 26, { opacity: 0, interactive: true }).on('click', info);
    const mk = (ll, cls, t) => L.marker(ll, { pane: 'hyd', keyboard: false, icon: L.divIcon({ className: 'fs-pin', html: `<span class="${cls}">${t}</span>`, iconSize: [28, 28], iconAnchor: [14, 14] }) }).on('click', info).addTo(layer);
    mk(r.pts[r.pts.length - 1], 'e', '');
    if (r.calc) r.calc.pumps.forEach((p, i) => mk(p.ll, p.bad ? 'bad' : i ? '' : 'w', i + 1)); else mk(r.pts[0], 'w', '');
  }
}
function infoDlg(r) {
  const c = r.calc, kv = (a, b) => `<tr><td>${a}</td><td><b>${b}</b></td></tr>`;
  sheet({ title: r.name || 'Förderstrecke', body: c ? `
    ${c.ok ? '' : '<div class="hint warn-box">Der Druck reicht an mindestens einer Stelle nicht. Strecke in der Förderstrecken-App prüfen.</div>'}
    <table class="fs-tab">${kv('Länge', num(c.len) + ' m')}${kv('Wassermenge', num(r.opt.q) + ' l/min')}${kv('Leitung', r.opt.lines === 2 ? 'Doppelleitung B' : 'einfache B-Leitung')}
      ${kv('Pumpen PFPN 10-1000', num(c.pumps.length * c.perSite))}${kv('B-Schläuche', num(c.hoses))}${kv('Druck an der Einsatzstelle', bar(c.end))}</table>
    <table class="fs-tab"><tr><th>Pumpe</th><th>Meter</th><th>Eingang</th><th>Ausgang</th></tr>${c.pumps.map((p, i) => `<tr><td>${i + 1}</td><td>${num(p.m)}</td><td>${p.pin == null ? 'Entnahme' : bar(p.pin)}</td><td>${bar(p.pout)}</td></tr>`).join('')}</table>
    <div class="hint">Dazu kommt die Pumpe an der Einsatzstelle. Planungshilfe ohne Gewähr, maßgeblich sind die Manometer vor Ort. Geändert wird die Strecke in der Förderstrecken-App.</div>`
    : '<p>Für diese Strecke liegt noch keine Berechnung vor.</p>' });
}
