// Ansicht „Freie Fahrt“: aus der Karte einer leeren Strecke (Fahrzeugtablets: aus ihrer Ansicht) ohne Ziel und Beladung losfahren. Die App zählt ab dem Start und meldet, wo die nächste Pumpe stehen muss.
// Während der Fahrt bleibt der Weg auf dem Gerät. Beim Beenden steht er in der geöffneten Strecke.
import { $, esc, sheet, toast, confirmDlg, fmtTime } from '../../js/util.js';
import * as F from './free.js';
import * as Y from './lay.js';
import * as K from './kit.js';
import { heights } from './dem.js';
import { DEFAULTS } from './calc.js';
import * as cloud from './cloud.js';
import * as W from './ways.js';

const num = v => Math.round(v).toLocaleString('de-DE'), KEEP = 12 * 3600e3;
let V = null, X = null;    // V: { route: id der Strecke, zu der die Fahrt gehört, oder null, t: gefahrener Weg oder null, opt, h: Höhen, src, stop, early: Pumpe von Hand vor der Meldung, done: { p, l } am Halt gemeldet, soon, fix, acc, err, t0, tick, lock, sig }
export const initFree = ctx => { X = ctx; };
const saved = () => { const s = X.ui.free; return s && Date.now() - s.at < KEEP && s.t?.pts?.length ? s : null; };
// Unterbrochene Fahrt dieser Strecke; Fahrten ohne (noch vorhandene) Strecke lassen sich in jeder leeren Strecke fortsetzen
const here = r => { const s = saved(); return s && (!r || s.route === r.id || !cloud.get(s.route)) ? s : null; };
export const interrupted = r => saved()?.route === r.id;
export const anyOpen = () => !!here(null);
export const mapHTML = r => (here(r)?.t.pts.length > 1 ? '<button data-d="freesave">Unterbrochene Fahrt speichern</button>' : '') + `<button class="p" data-d="free">${here(r) ? 'Freie Fahrt fortsetzen' : 'Freie Fahrt starten'}</button>`;
export function saveFree(r = null) { const s = here(r); if (s) X.saved(store(s.t, { ...F.DEFAULT, ...s.opt }, r?.id || s.route)); }

export function startFree(r = null) {
  if (!navigator.geolocation) return toast('Dieses Gerät liefert keinen Standort');
  K.sound(); K.resetMap(); W.loadNet().catch(() => {});
  const o = saved(); if (o && !here(r)) { if (o.t.pts.length > 1) X.calc(store(o.t, { ...F.DEFAULT, ...o.opt }, o.route)); delete X.ui.free; }      // Fahrt einer anderen Strecke: dort sichern
  const s = here(r); V = { route: r?.id || s?.route || null, t: s ? { ...s.t, odd: null } : null, opt: { ...F.DEFAULT, ...(r?.opt.lines === 1 && r.opt.q <= 1200 && { q: r.opt.q, pout: r.opt.pout }), ...s?.opt }, h: null, src: '', stop: false, early: false, done: {}, soon: false, fix: 0, acc: null, err: '', t0: Date.now(), lock: 0 };
  document.body.dataset.screen = 'lay'; K.startGps(onFix, e => { if (V && e) { V.err = e; render(); } }); V.tick = setInterval(render, 1000); render();
}
function stop() { clearInterval(V.tick); K.hush(); K.stopGps(); V = null; }
function end() { if (!V) return; const id = V.route; stop(); delete X.ui.free; X.saveUi(); X.left(cloud.get(id)); }
// In die geöffnete, noch leere Strecke eintragen, sonst als neue Strecke. Im Einsatz gehört sie zum Einsatz, damit die Leitung sie sieht
function store(t, opt, id) {
  const w = F.toRoute(t, opt.dir), a = cloud.net.active, d = new Date(t.t0 || Date.now());
  const name = `Freie Fahrt ${d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })} ${d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })}`;
  const own = cloud.get(id), old = own && !own.way?.length && cloud.canEdit(own) ? own : null;
  const o = { name: old && !/^Förderstrecke \d+$/.test(old.name) ? old.name : name, pts: w.pts, way: w.way, opt: { ...DEFAULTS, ...old?.opt, extra: 0, q: opt.q, pout: opt.pout, lines: 1 }, fixed: w.fixed, dz: null, rec: { by: cloud.own() || '', t0: t.t0 || null, t1: Date.now(), dir: opt.dir, gaps: F.gapsOf(t) } };
  const r = old ? Object.assign(old, o) : cloud.create({ ...o, room: a?.room || null, einsatz: a?.title || null }); if (old) cloud.save(r);
  for (const [k, m] of Object.entries(w.marks)) cloud.setMark(r, k, m);
  delete X.ui.free; X.saveUi(); return r;
}
const save = () => { const { odd, ...t } = V.t; X.ui.free = { t, opt: V.opt, at: Date.now(), route: V.route }; X.saveUi(); };
const lock = () => { V.lock = Date.now() + 600; };

// GPS-Lücke: Verlauf entlang der Straßen, wenn beide Enden nah an einem Weg liegen
function along(a, b) { const p = W.net && W.snap(W.net, a, 30), q = p && W.snap(W.net, b, 30); return q ? W.path(W.net, p, q) : null; }
function onFix(p) {
  if (!V) return; const ll = [p.coords.latitude, p.coords.longitude], now = Date.now(); V.err = ''; V.acc = p.coords.accuracy;
  if (V.acc > Y.BAD) return render();
  V.fix = now;
  // Start erst mit gutem GPS, nach 10 Sekunden auch mit mäßigem
  if (!V.t) { if (V.acc > 20 && now - V.t0 < 10000) return render(); V.t = F.begin(ll, now); save(); K.tone([[880, 0, 0.15], [1175, 0.2, 0.2]]); }
  else if (F.move(V.t, ll, V.acc, now, along)) save();
  look(); check(); render();
}
// Höhen der Kupplungspunkte nachladen. Im Einsatzgebiet liegen sie auf dem Gerät, außerhalb kommen sie aus dem Netz
async function look() {
  const v = V, t = V.t, n = t.pumps.length; if (v.busy) { v.again = true; return; } v.busy = true;
  try { const r = await heights(F.couplings(t)); if (V === v && v.t === t && t.pumps.length === n) { v.h = r.h; v.src = r.src; check(); render(); } }
  finally { v.busy = false; if (v.again && V === v) { v.again = false; look(); } }
}
const goal = () => (V.t && V.src !== '' ? F.target(V.t, V.h, V.opt) : null);
function check() {
  const g = goal(); if (!g || V.stop) return;
  if (g.rest <= Y.STOP) { V.stop = true; V.early = false; V.done = {}; lock(); K.alarm(); }
  else if (g.rest <= Y.SOON && !V.soon) { V.soon = true; K.tone([[880, 0, 0.15]]); }
  else if (g.rest > Y.SOON + 30) V.soon = false;
}
function pump() { F.setPump(V.t, V.done); K.hush(); lock(); V.stop = V.soon = V.early = false; V.done = {}; V.h = null; V.src = ''; save(); look(); render(); }
function fresh() { K.hush(); lock(); Object.assign(V, { t: null, h: null, src: '', stop: false, early: false, done: {}, soon: false, t0: Date.now() - 10000 }); delete X.ui.free; X.saveUi(); render(); }

// Anwählbare Felder am Halt, „Weiter“ geht auch ohne
const tick = (k, name) => `<button class="btn tick ${V.done[k] ? 'on' : ''}" data-f="${k}" aria-pressed="${!!V.done[k]}">${name}${V.done[k] ? `<small>${fmtTime(V.done[k])} Uhr</small>` : ''}</button>`;
const nextName = () => (V.opt.dir > 0 ? `Pumpe ${V.t.pumps.length + 1}` : 'nächste Pumpe');
const optText = o => `${num(o.q)} l/min, ${o.pout} bar, ${o.dir > 0 ? 'von der Wasserentnahme aus' : 'von der Einsatzstelle aus'}`;
export function render() {
  if (!V) return; const t = V.t, g = goal(), old = Date.now() - (V.fix || V.t0), m = g ? g.rest : null;
  $('#layTitle').innerHTML = '<b>Freie Fahrt</b><small>ohne geplante Strecke</small>';
  $('#lay').className = 'free ' + (V.stop ? 'stop' : m != null && m <= Y.SOON ? 'soon' : '');
  const warn = V.err || (old > 10000 ? `Kein brauchbares GPS-Signal seit ${Math.round(old / 1000)} Sekunden${V.acc > Y.BAD ? ` (nur auf ${num(V.acc)} m genau)` : ''}. Restmeter nicht verlässlich.`
    : g?.steep ? 'Hier ist es so steil, dass schon ein Schlauch zu viel Druck kostet. Bitte anderen Weg wählen.' : t?.gap ? 'GPS war kurz weg. Die Entfernung für dieses Stück ist nur geschätzt.' : g && V.src !== 'dgm' && V.src !== 'grob' ? 'Keine Höhendaten: gerechnet wird ohne Steigung und Gefälle.' : '');
  $('#layTop').innerHTML = (V.stop ? `<div class="big" role="alert">${K.SIGN}<span>${V.opt.dir > 0 ? nextName() : 'Nächste Pumpe'} hier setzen</span><small>${m == null || V.early ? '' : m < -Y.STOP ? `${num(-m)} m zu weit` : m > 0 ? `noch ${num(m)} m` : 'erreicht'}</small></div>`
    : `<div class="big ${warn ? 'old' : ''}"><b>${m == null ? '…' : num(Y.shown(m))}<i>${m == null ? '' : ' m'}</i></b><div><span>${t ? `bis ${V.opt.dir > 0 ? nextName() : 'zur nächsten Pumpe'}` : 'Standort wird gesucht'}</span>${m == null ? '' : `<small>noch etwa ${Math.max(1, Math.ceil(m / 20))} B</small>`}</div></div>`)
    + (warn ? `<div class="note bad">${esc(warn)}</div>` : '');
  $('#layCnt').className = ''; $('#layCnt').innerHTML = `<span><small>Verlegt</small><b>${t ? F.hoses(t) : 0} B</b></span><span><small>Pumpen</small><b>${t ? t.pumps.length - (V.opt.dir > 0 ? 0 : 1) : 0}</b></span><em>${optText(V.opt)}. Antippen zum Ändern</em>`;
  const sig = JSON.stringify(['free', V.stop, V.early, V.done, !!t, K.ringing()]);
  if (sig !== V.sig || !$('#layBot [data-f]')) {              // nur bei Änderung neu, sonst geht ein Tipp beim Neuzeichnen verloren
    V.sig = sig; $('#layBot').innerHTML = V.stop ? `${tick('p', 'Pumpe gesetzt')}${tick('l', 'Leitung liegt')}<button class="btn go" data-f="pump">Weiter ${V.opt.dir > 0 ? `zu Pumpe ${t.pumps.length + 2}` : 'zur nächsten Pumpe'}</button>${V.early ? '<button class="btn quiet" data-f="back">Abbrechen</button>' : ''}${K.ringing() ? '<button class="btn quiet" data-f="hush">Ton aus</button>' : ''}`
      : `<div class="row2"><button class="btn" data-f="early" ${t ? '' : 'disabled'}>Pumpe hier setzen</button><button class="btn" data-f="new" ${t ? '' : 'disabled'}>Neu beginnen</button></div><p class="fine">Gezählt wird ab dem Start. App offen und Bildschirm an lassen, sonst kommt keine Meldung. <span id="layAttr"></span></p>`;
  }
  if (V.stop || !t) return;
  K.drawMap({ here: t.ll, dir: F.bearing(t), me: true, addBase: X.addBase, sig: 'free' + t.pts.length + '/' + t.pumps.length + '/' + V.opt.dir + '/' + t.ll, draw: l => {
    const p = [...t.pts, ...(t.m > 0 ? [t.ll] : [])]; if (p.length > 1) for (const [c, w] of [['#fff', 13], ['#0b63ce', 8]]) L.polyline(p, { color: c, weight: w, interactive: false }).addTo(l);
    t.pumps.forEach((q, i) => { const e = V.opt.dir < 0 && !i; L.marker(q.ll, { interactive: false, keyboard: false, icon: K.icon(e ? 'pe' : i ? 'pu' : 'p0', `<i>${e ? '' : V.opt.dir > 0 ? i + 1 : 'P'}</i>`) }).addTo(l); });
  } });
}
$('#layBot').addEventListener('click', async e => {
  const f = e.target.closest('[data-f]')?.dataset.f, v = V; if (!f || !V || Date.now() < V.lock) return;
  if (f === 'p' || f === 'l') { K.hush(); V.done[f] = V.done[f] ? null : Date.now(); return render(); }
  if (f === 'back') { lock(); V.stop = V.early = false; V.done = {}; check(); return render(); }
  if (f === 'hush') { K.hush(); return render(); }
  if (f === 'pump') return pump();
  if (f === 'early' && V.t) { lock(); V.stop = V.early = true; V.done = {}; return render(); }
  if (f === 'new' && await confirmDlg('Hier neu beginnen? Der bisher gefahrene Weg wird nicht gespeichert.', 'Neu beginnen') && V === v) return fresh();
});
$('#layCnt').addEventListener('click', () => {
  if (!V || Date.now() < V.lock) return; const v = V, b = (k, x, n, s) => `<button class="list ${V.opt[k] === x ? 'on' : ''}" data-k="${k}" data-x="${x}">${n}${s ? `<small>${s}</small>` : ''}</button>`;
  const s = sheet({ title: 'Freie Fahrt einstellen', body: `<h4>Du fährst</h4>${b('dir', 1, 'Von der Wasserentnahme zur Einsatzstelle')}${b('dir', -1, 'Von der Einsatzstelle zur Wasserentnahme')}<h4>Wassermenge</h4>${[600, 800, 1000].map(q => b('q', q, `${num(q)} l/min`)).join('')}<p class="fine">Gerechnet wird mit einer B-Leitung und 10 bar Ausgangsdruck nach Merkblatt 5.008. Die Meldung kommt ${F.SPARE} Schläuche vor der rechnerischen Grenze, als Reserve für GPS und Anhalteweg. Das Gelände voraus kennt die App nur geradeaus, die Restmeter ändern sich deshalb in Steigungen.</p>` });
  s.body.addEventListener('click', e => { const d = e.target.closest('[data-k]')?.dataset; if (!d) return; s.close(); if (V !== v) return; V.opt[d.k] = +d.x; if (V.stop && !V.early && goal()?.rest > Y.STOP) { V.stop = false; K.hush(); } if (V.t) { save(); check(); } render(); });
});
$('#layBack').addEventListener('click', e => {
  if (!V) return; e.stopImmediatePropagation(); const v = V; if (!V.t || F.toRoute(V.t, 1).len < 40) return end();
  const s = sheet({ title: 'Freie Fahrt beenden?', body: `<p>${num(F.toRoute(V.t, 1).len)} m, ${F.hoses(V.t)} B-Schläuche. Der Weg wird mit den gesetzten Pumpen als Strecke gespeichert.</p><button class="btn small" data-drop>Beenden ohne Speichern</button>`, buttons: [{ label: 'Weiterfahren' }, { label: 'Speichern und beenden', cls: 'primary', onClick: () => { if (V === v) { stop(); X.saved(store(v.t, v.opt, v.route)); } } }] });
  s.body.addEventListener('click', async ev => { if (ev.target.closest('[data-drop]') && await confirmDlg('Ohne Speichern beenden? Der gefahrene Weg wird gelöscht.', 'Löschen', true)) { s.close(); if (V === v) end(); } });
});
window.addEventListener('resize', () => V && render());
