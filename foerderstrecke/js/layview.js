// Ansicht „Schlauch verlegen“: Navi entlang der Strecke. Restmeter bis zur nächsten Pumpe per GPS, mitdrehende Karte,
// Stopp-Meldung am Standort der Pumpe. Der eigene Standort bleibt auf dem Gerät.
import { $, esc, sheet, toast, fmtTime } from '../../js/util.js';
import * as C from './calc.js';
import * as T from './team.js';
import * as Y from './lay.js';
import * as cloud from './cloud.js';

const num = v => Math.round(v).toLocaleString('de-DE');
let V = null, X = null;    // V: { id, dir, k, m, fix, d, acc, err, stop, soon, watch, wake, tick, snd, cnt: Zähler, load: Schläuche beim Start, par: Leitungen gleichzeitig }
export function initLay(ctx) { X = ctx; }
// Fahrzeugtablet mit Verlegeauftrag: nur dessen Abschnitt, die Richtung steht damit fest
const stops = r => X.order(r)?.stops || T.slots(r);
const osig = r => { const o = X.order(r); return o ? [o.a, o.b].map(s => s.k + (s.h ? '/' + Math.round(s.m) : '')).join('>') : ''; };

export function startLay(r) {
  if (!navigator.geolocation) return toast('Dieses Gerät liefert keinen Standort');
  const sl = stops(r), o = X.order(r); if (sl.length < 2) return;
  // Vorrat: zuletzt gezählter Stand dieser Strecke (12 Stunden), sonst Beladung des eigenen oder einzigen Fahrzeugs
  const old = X.ui.lay?.id === r.id && Date.now() - X.ui.lay.t < 12 * 3600e3 ? X.ui.lay : null, vs = X.loads(r), v = vs.find(x => x.own) || (vs.length === 1 ? vs[0] : null);
  const s = sheet({ title: 'Schlauch verlegen', body: `<div class="form"><label>B-Schläuche an Bord beim Start${field('load', old ? old.load : v?.b)}
    ${vs.length ? `<div class="chips">${vs.map(x => `<button type="button" class="chip add" data-b="${x.b}">${esc(x.name)}: ${x.b} B</button>`).join('')}</div>` : ''}
    ${old?.used ? `<label>Davon schon abgeworfen${field('used', old.used)}` : ''}
    ${r.opt?.lines === 2 ? `<label class="check"><input type="checkbox" name="par" ${old?.par === 1 ? '' : 'checked'}><span>Beide Leitungen gleichzeitig verlegen</span></label>` : ''}</div>
    ${o ? `<button class="btn primary start" data-dir="${o.dir}">Starten: ${o.a.name} bis ${o.b.name}</button>` : '<h4>Richtung wählen und starten</h4><button class="list" data-dir="1">Von der Wasserentnahme zur Einsatzstelle</button><button class="list" data-dir="-1">Von der Einsatzstelle zur Wasserentnahme</button>'}
    <p class="fine">Die App nutzt dafür den Standort dieses Geräts. Er wird nicht gespeichert und nicht übertragen. Gemerkt wird nur die Zahl der Schläuche.</p>` });
  s.body.addEventListener('click', e => {
    const b = e.target.closest('[data-b]')?.dataset.b, d = e.target.closest('[data-dir]')?.dataset.dir, q = n => s.body.querySelector(`[name=${n}]`);
    if (b) q('load').value = b; if (!d) return;
    const o = { load: int(q('load')), used: int(q('used')) || 0, par: q('par')?.checked ? 2 : 1 }; sound(); s.close(); begin(r, +d, o);
  });
}
// Zahlenfeld mit großen Tasten, damit es ohne Bildschirmtastatur geht (Handschuhe)
const field = (n, v) => `</label><div class="numf"><button type="button" data-d="-10" data-f="${n}">−10</button><button type="button" data-d="-1" data-f="${n}">−1</button><input class="input" name="${n}" aria-label="Anzahl" type="number" inputmode="numeric" min="0" max="999" value="${v ?? ''}"><button type="button" data-d="1" data-f="${n}">+1</button><button type="button" data-d="10" data-f="${n}">+10</button></div>`;
document.addEventListener('click', e => { const b = e.target.closest('.numf [data-d]'); if (!b) return; const i = b.parentNode.querySelector('input'); i.value = Math.max(0, Math.min(999, (int(i) || 0) + +b.dataset.d)); });
const int = i => { const n = parseInt(i?.value, 10); return isFinite(n) ? Math.max(0, Math.min(999, n)) : null; };
function begin(r, dir, { load, used, par }) {
  end(); V = { id: r.id, dir, k: null, m: null, fix: 0, t0: Date.now(), d: null, acc: null, err: '', stop: false, soon: false, cnt: Y.counter(used), load, par, os: osig(r) };
  document.body.dataset.screen = 'lay'; watch(); V.tick = setInterval(render, 1000); render();
}
export function end() {
  if (!V) return;
  if (V.watch != null) navigator.geolocation.clearWatch(V.watch);
  clearInterval(V.tick); hush(); V.wake?.release?.().catch(() => {}); V = null;
}
function watch() {
  if (V.watch != null) navigator.geolocation.clearWatch(V.watch);
  V.watch = navigator.geolocation.watchPosition(onFix, e => { if (V) { V.err = e.code === 1 ? 'Der Zugriff auf den Standort ist nicht erlaubt. Bitte in den Einstellungen des Geräts für diese App freigeben.' : V.err; render(); } }, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
  navigator.wakeLock?.request('screen').then(w => { if (V) V.wake = w; else w.release(); }).catch(() => {});
}
// Zurück aus dem Hintergrund: GPS und Bildschirmsperre laufen dort nicht weiter
document.addEventListener('visibilitychange', () => { if (V && document.visibilityState === 'visible') watch(); });

const route = () => V && cloud.get(V.id);
function onFix(p) {
  const r = route(); if (!r) return;
  V.err = ''; V.acc = p.coords.accuracy; if (V.acc > Y.BAD) return render();
  const cum = C.cumLen(r.pts), q = Y.project(r.pts, cum, [p.coords.latitude, p.coords.longitude], V.m);
  V.ll = [p.coords.latitude, p.coords.longitude]; V.fix = Date.now(); V.d = q.d; if (q.d > Y.OFF) { V.m = null; return render(); }
  V.m = q.m; newOrder(r); const sl = stops(r);
  if (!V.done && !V.pre && sl.length && V.m > sl[0].m - 15 && V.m < sl[sl.length - 1].m + 15) Y.move(V.cnt, V.m, V.dir, stepOf(r)); check(r); render();
}
const stepOf = r => C.stepLen(r.opt?.extra || 0), used = r => Y.dropped(V.cnt, stepOf(r), V.par);
// Die Leitung hat den Auftrag während der Fahrt geändert
function newOrder(r) {
  const s = osig(r), o = X.order(r); if (s === V.os || !r.calc) return;
  V.os = s; V.cnt = Y.counter(used(r)); if (o) V.dir = o.dir;
  hush(); lock(); V.k = null; V.stop = V.done = V.soon = V.pre = false; V.sig = V.ls = null;
  toast(o ? `Neuer Auftrag: ${o.a.name} bis ${o.b.name}` : 'Auftrag aufgehoben: kein fester Abschnitt mehr', 6000); tone([[880, 0, 0.15], [1175, 0.2, 0.3]]); check(r);
}
// V.pre = Anfahrt zum Anfang des Auftrags, aus beiden Richtungen und ohne zu zählen
const toGo = s => (V.pre ? Math.abs(s.m - V.m) : Y.rest(s, V.m, V.dir));
const heads = s => (V.pre && s && V.m != null ? Math.sign(s.m - V.m) || V.dir : V.dir);      // Fahrtrichtung
function check(r) {
  const sl = stops(r); if (V.m == null || !sl.length) return;     // leer: wird gerade neu berechnet
  if (!V.done && !sl.some(s => s.k === V.k)) {
    const n = Y.nextStop(sl, V.m, V.dir), o = X.order(r); V.pre = !!o && (!n || n.k === o.a.k); V.k = V.pre ? o.a.k : n?.k ?? null; if (V.k == null) V.done = true;
  }
  const s = sl.find(x => x.k === V.k); if (!s || V.stop) return;
  const m = toGo(s);
  if (m <= Y.STOP) { V.stop = true; V.at = lock(); alarm(); }
  else if (m <= Y.SOON && !V.soon) { V.soon = true; tone([[880, 0, 0.15]]); }
}
// Die Knöpfe wechseln gerade: Ein Tipp in diesem Moment galt noch den alten
const lock = () => { V.lock = Date.now() + 600; return Date.now(); };
function next(r) {
  if (!Y.after(stops(r), V.k, V.dir)) { end(); return X.back(); }
  const sl = stops(r), n = Y.after(sl, V.k, V.dir), s = sl.find(x => x.k === V.k);
  if (s && V.pre) { V.cnt = Y.counter(used(r)); V.cnt.from = s.m; V.cnt.on = true; V.pre = false; }
  else if (s) Y.reached(V.cnt, s, Y.after(sl, V.k, -V.dir), V.dir, stepOf(r), V.par);
  hush(); lock(); V.stop = V.soon = false; V.k = n.k; check(r); render();
}

// Welche Leitung liegt mit diesem Halt? An einer Übergabe ist sie noch nicht fertig, nach einer Übergabe zählt der Abschnitt der Pumpe davor
function lineAt(r, sl, s) {
  if (s.h) return null; const k = Y.lineOf(sl, s.k, V.dir); if (!T.handover(k)) return k;
  return T.slots(r).filter(x => x.m < s.m - 1).pop()?.k ?? null;
}
// Schlauch zu Ende: Übergabestelle an die Leitung melden. An der geplanten Stelle gilt deren Standort
const spot = s => (s?.h && (V.m == null || Math.abs(V.m - s.m) <= 25) ? s.m : V.m);
function handOver(r) {
  if (spot(null) == null || V.pre) return toast('Der Standort auf der Strecke ist noch nicht bekannt');
  const m = V.m, dir = V.dir, id = V.id;
  sheet({ title: 'Schlauch zu Ende?', body: `<p>Übergabe hier bei ${num(m)} m melden. Ab dieser Stelle verlegt ein anderes Fahrzeug weiter.</p>`, buttons: [{ label: 'Abbrechen' }, { label: 'Übergabe melden', cls: 'primary', onClick: () => { if (V?.id !== id) return; X.report(r, m, dir); toast('Übergabe gemeldet', 4000); end(); X.back(); } }] });
}
export function render() {
  const r = route(); if (!V) return; if (!r) { end(); return X.home(); }
  newOrder(r); const sl = stops(r); if (!sl.length) return;      // wird gerade neu berechnet
  const s = sl.find(x => x.k === V.k), old = Date.now() - (V.fix || V.t0), m = s && V.m != null ? toGo(s) : null, can = X.canMark(r);
  $('#layTitle').innerHTML = `<b>Schlauch verlegen</b><small>${esc(r.name)}</small>`;
  const warn = V.err || (old > 10000 ? `Kein brauchbares GPS-Signal seit ${Math.round(old / 1000)} Sekunden${V.acc > Y.BAD ? ` (nur auf ${num(V.acc)} m genau)` : ''}. Restmeter nicht verlässlich.` : V.d > Y.OFF ? `Du bist ${num(V.d)} m neben der Strecke. Restmeter gibt es erst wieder auf der Strecke.` : '');
  const to0 = !!V.pre;
  const cum = C.cumLen(r.pts), tn = m != null && !V.stop ? Y.turn(r.pts, cum, V.m, heads(s)) : null, far = V.m == null && V.d > Y.OFF;
  $('#lay').className = V.stop ? 'stop' : V.done ? 'done' : m != null && m <= Y.SOON ? 'soon' : '';
  $('#layTop').innerHTML = V.done ? '<div class="big"><b>Fertig</b><span>Kein weiterer Halt in dieser Richtung</span></div>'
    : V.stop ? `<div class="big" role="alert">${SIGN}<span>Standort ${s.k === 'e' ? 'Einsatzstelle' : s.name}</span><small>${m == null ? '' : m < -Y.STOP ? `${num(-m)} m zu weit` : m > 0 ? `noch ${num(m)} m` : 'erreicht'}</small></div>`
    : `<div class="big ${warn ? 'old' : ''}"><b>${m == null ? '…' : num(Y.shown(m))}<i>${m == null ? '' : ' m'}</i></b><div><span>${s ? `${to0 ? 'Anfahrt ' : ''}bis ${s.k === 'e' ? 'Einsatzstelle' : s.name}` : far ? 'Fahre zur Strecke' : 'Standort wird gesucht'}</span>${m == null || to0 ? '' : `<small>noch etwa ${Math.max(1, Math.ceil(m / C.stepLen(r.opt?.extra || 0)))} B${r.opt?.lines === 2 ? ' je Leitung' : ''}</small>`}</div></div>
      ${tn && tn.m < m - Y.STOP ? `<div class="turn"><svg viewBox="0 0 24 24" width="38" height="38" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" ${tn.deg < 0 ? 'style="transform:scaleX(-1)"' : ''}><path d="M6 21v-8a4 4 0 0 1 4-4h9M14 4l5 5-5 5"/></svg><b>${tn.m <= 10 ? 'Jetzt' : `In ${Math.round(tn.m / 10) * 10} m`} ${Y.turnText(tn.deg)}</b></div>` : ''}`;
  if (warn) $('#layTop').insertAdjacentHTML('beforeend', `<div class="note bad">${esc(warn)}</div>`);
  drawCount(r, sl);
  // Am Halt einzeln zu melden: Pumpe an diesem Standort, Leitung des Abschnitts, der hier endet
  const lk = s ? lineAt(r, sl, s) : null, mk = s ? cloud.mark(r.id, s.k) : {}, set = mk.p && !T.moved(s, mk) ? mk.p : null, laid = lk != null && cloud.mark(r.id, lk).l || null;
  const bot = $('#layBot'), sig = JSON.stringify([V.id, s?.name, V.stop, V.done, V.k, V.dir, can, !!V.snd, set, laid, lk, V.os, !!X.isReported(r), !!V.pre, sl.map(x => x.m)]);
  if (sig !== V.sig) {                                           // nur bei Änderung neu, sonst geht ein Tipp beim Neuzeichnen verloren
    V.sig = sig; const n = s && Y.after(sl, s.k, V.dir), name = x => (x.k === 'e' ? 'zur Einsatzstelle' : x.h ? 'zur Übergabe' : `zu ${x.name}`);
    const tick = (f, k, t, on) => `<button class="btn tick ${on ? 'on' : ''}" data-m="${f}" data-mk="${k}" aria-pressed="${!!on}">${t}${on ? `<small>${fmtTime(on)} Uhr</small>` : ''}</button>`;
    const mineH = s?.h && !V.pre && !n, rep = X.isReported(r)?.h;
    bot.innerHTML = V.stop ? `${mineH && can ? `<button class="btn tick ${rep ? 'on' : ''}" data-h aria-pressed="${!!rep}">Leitung liegt bis hier, Übergabe melden${rep ? `<small>${fmtTime(rep)} Uhr</small>` : ''}</button>` : ''}${can ? `${s.h ? '' : tick('p', s.k, 'Pumpe gesetzt', set)}${lk == null ? '' : tick('l', lk, 'Leitung liegt', laid)}` : ''}<button class="btn go" data-n>${n ? `Weiter ${name(n)}` : 'Fertig'}</button>${V.snd ? '<button class="btn quiet" data-q>Ton aus</button>' : ''}`
      : `<div class="row2">${s ? `<button class="btn" data-stops>Halt: ${s.name}</button>` : ''}${V.os ? '' : '<button class="btn" data-turn>Richtung wechseln</button>'}${can && cloud.own() && s && !V.pre ? '<button class="btn" data-zu>Schlauch zu Ende</button>' : ''}</div><p class="fine">App offen und Bildschirm an lassen, sonst kommt keine Stopp-Meldung. <span id="layAttr"></span></p>`;
  }
  drawMap(r, sl, cum);
}
// Stoppschild wie Zeichen 206 der StVO
const oct = (r, w) => `<path d="${[...Array(8)].map((_, i) => { const a = (22.5 + 45 * i) * Math.PI / 180; return `${i ? 'L' : 'M'}${(100 + r * Math.cos(a)).toFixed(1)} ${(100 + r * Math.sin(a)).toFixed(1)}`; }).join('')}Z" fill="${w}"/>`;
const SIGN = `<svg class="sign" viewBox="0 0 200 200" aria-label="STOP">${oct(106, '#fff')}${oct(99, '#c8102e')}<text x="100" y="124" text-anchor="middle" textLength="158" lengthAdjust="spacingAndGlyphs" font-size="68" font-weight="800" fill="#fff">STOP</text></svg>`;

// ---------------------------------------------------------------- Schlauchzähler
const place = s => (s.k === 'e' ? 'zur Einsatzstelle' : s.name);
function drawCount(r, sl) {
  const n = used(r), left = V.load == null ? null : V.load - n, box = $('#layCnt'), u = X.ui.lay;
  if (!u || u.id !== r.id || u.used !== n || u.load !== V.load || u.par !== V.par) { X.ui.lay = { id: r.id, load: V.load, used: n, par: V.par, t: Date.now() }; X.saveUi(); }
  const k = V.stop ? Y.after(sl, V.k, V.dir)?.k : V.k, at = V.stop ? sl.find(x => x.k === V.k)?.m : V.m == null ? null : Math.max(sl[0].m, Math.min(sl[sl.length - 1].m, V.m));     // am Halt zählt schon der nächste Abschnitt
  const q = left == null || V.done ? null : Y.supply(sl, k, at, V.dir, Math.max(0, left), stepOf(r), V.par), end = sl[V.dir > 0 ? sl.length - 1 : 0];
  const msg = left == null ? 'Antippen und Schläuche an Bord eintragen' : left < 0 ? 'Mehr abgeworfen als eingetragen. Antippen zum Berichtigen' : !q ? 'Antippen zum Berichtigen'
    : q.miss ? `Es fehlen ${q.miss} B bis ${place(sl.find(x => x.k === k))}, reicht noch etwa ${num(q.range)} m` : q.to.k === end.k ? `Reicht bis ${place(end)}` : `Reicht bis ${place(q.to)}`;
  box.className = left != null && (left < 0 || q?.miss) ? 'bad' : '';
  box.innerHTML = `<span><small>Abgeworfen</small><b>${n} B</b></span><span><small>Noch an Bord</small><b>${left == null ? '?' : Math.max(0, left) + ' B'}</b></span><em>${msg}</em>`;
}
$('#layCnt').addEventListener('click', () => {
  const r = route(); if (!r || Date.now() < V.lock) return; const n = used(r);
  const s = sheet({ title: 'Schläuche berichtigen', body: `<div class="form"><label>Abgeworfen${field('used', n)}<label>Noch an Bord${field('left', V.load == null ? null : Math.max(0, V.load - n))}</div><p class="fine">Die App zählt nach der gefahrenen Strecke, 20 m je B-Schlauch. Nach dem Nachladen hier die neue Zahl an Bord eintragen.</p>`,
    buttons: [{ label: 'Abbrechen' }, { label: 'Übernehmen', cls: 'primary', onClick: () => {
      if (!V || V.id !== r.id) return; const q = k => int(s.body.querySelector(`[name=${k}]`)), a = q('used') ?? 0, b = q('left');
      if (a !== n) { V.cnt = Y.counter(a); V.cnt.on = true; if (V.m != null) V.cnt.from = V.m; }       // ab hier weiterzählen
      V.load = b == null ? null : used(r) + b; render();
    } }] });
});

// ---------------------------------------------------------------- Karte: Fahrtrichtung oben, eigener Standort fest im unteren Drittel
let map = null, lines, rot = 0;
const icon = (cls, html) => L.divIcon({ className: cls, html, iconSize: [44, 44], iconAnchor: [22, 22] });
function drawMap(r, sl, cum) {
  const box = $('#layMap'), el = $('#layRot'); if (V.stop || V.done || !box.clientHeight) return;
  if (!map) { map = L.map(el, { zoomControl: false, attributionControl: false, dragging: false, touchZoom: false, scrollWheelZoom: false, doubleClickZoom: false, boxZoom: false, keyboard: false, zoomSnap: 0, maxZoom: 21, tap: false }); lines = L.layerGroup().addTo(map); }
  // Quadrat um den Standort, groß genug für jede Drehung
  const w = box.clientWidth, h = box.clientHeight, py = h * 0.7, size = Math.ceil(2 * Math.hypot(w / 2, py));
  if (V.size !== size + 'x' + w) { V.size = size + 'x' + w; Object.assign(el.style, { width: size + 'px', height: size + 'px', left: (w - size) / 2 + 'px', top: py - size / 2 + 'px' }); $('#layMe').style.top = py + 'px'; map.invalidateSize({ animate: false }); }
  if (V.base !== map) { V.base = map; V.attr = X.addBase(map); }
  const at = $('#layAttr'); if (at && at.textContent !== V.attr) at.textContent = V.attr;
  const here = V.m != null && V.d < 20 ? C.pointAt(r.pts, cum, V.m) : V.ll || r.pts[V.dir > 0 ? 0 : r.pts.length - 1];
  const sig = here.join() + V.dir; if (sig !== V.pos) { const first = !V.pos; V.pos = sig; if (first) map.setView(here, 17.5, { animate: false }); else map.panTo(here, { animate: true, duration: 0.8, easeLinearity: 1 }); }
  if (V.m != null) { const d = ((-Y.heading(r.pts, cum, V.m, heads(sl.find(x => x.k === V.k))) - rot + 540) % 360 + 360) % 360 - 180; rot += d; el.style.transform = `rotate(${rot}deg)`; el.style.setProperty('--back', `${-rot}deg`); }
  $('#layMe').toggleAttribute('hidden', !V.ll);     // SVG kennt .hidden nicht
  const ls = JSON.stringify([r.updated, V.k, sl.map(s => [s.m, cloud.mark(r.id, s.k).l || 0])]); if (ls === V.ls) return; V.ls = ls;
  lines.clearLayers(); const ln = (p, color, weight) => L.polyline(p, { color, weight, interactive: false }).addTo(lines);
  ln(r.pts, '#fff', 13); ln(r.pts, '#0b63ce', 8);
  for (const s of sl) if (s.next && cloud.mark(r.id, s.k).l) ln(C.slice(r.pts, s.m, s.next.m), '#1f9d55', 8);
  for (const s of sl) L.marker(s.ll, { interactive: false, keyboard: false, zIndexOffset: s.k === V.k ? 900 : 0, icon: icon((s.k === 'e' ? 'pe' : s.k === '0' ? 'p0' : 'pu') + (s.h ? ' hand' : '') + (s.k === V.k ? ' tg' : ''), `<i>${s.k === 'e' ? '' : s.h ? 'Ü' : +s.k + 1}</i>`) }).addTo(lines);
}
$('#layBot').addEventListener('click', e => {
  const r = route(), t = e.target.closest('[data-m]')?.dataset; if (!r || Date.now() < V.lock) return;
  if (e.target.closest('[data-n]')) return next(r);
  if (e.target.closest('[data-zu]')) return handOver(r);
  if (e.target.closest('[data-h]')) { hush(); const s = stops(r).find(x => x.k === V.k); if (X.isReported(r)) X.unreport(r); else X.report(r, spot(s) ?? s.m, V.dir); V.os = osig(r); return render(); }
  if (t) { hush(); render(); return X.toggle(r, t.mk, t.m, V.at).then(() => V && render()); }
  if (e.target.closest('[data-q]')) { hush(); render(); }
  if (e.target.closest('[data-stops]')) return pickStop(r);
  if (e.target.closest('[data-turn]')) { V.cnt = Y.counter(used(r)); V.dir = -V.dir; V.k = null; V.done = V.soon = false; check(r); render(); }
});
function pickStop(r) {
  const s = sheet({ title: 'Nächster Halt', body: stops(r).map(x => `<button class="list ${x.k === V.k ? 'on' : ''}" data-k="${x.k}">${x.name}<small>bei ${num(x.m)} m</small></button>`).join('') });
  s.body.addEventListener('click', e => { const k = e.target.closest('[data-k]')?.dataset.k; if (k == null || !V) return; s.close(); if (V.stop) return; V.k = k; V.soon = false; V.pre = X.order(r)?.a.k === k; check(route()); render(); });
}
$('#layBack').addEventListener('click', () => { end(); X.back(); });
window.addEventListener('resize', () => V && render());

// ---------------------------------------------------------------- Ton (iPhone: erst nach einem Tipp erlaubt, deshalb sound() beim Start)
let ac = null;
function sound() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume?.().catch(() => {}); const s = ac.createBufferSource(); s.buffer = ac.createBuffer(1, 1, 22050); s.connect(ac.destination); s.start(0); } catch { /* ohne Ton */ }
}
function tone(list) {
  if (!ac) return; if (ac.state !== 'running') ac.resume?.().catch(() => {});
  for (const [f, at, len] of list) { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(0.4, t); g.gain.setValueAtTime(0.4, t + len - 0.02); g.gain.linearRampToValueAtTime(0, t + len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len); }
}
function alarm() {
  let n = 0; const go = () => { if (++n > 20) { hush(); return; } tone([[1000, 0, 0.25], [700, 0.3, 0.25], [1000, 0.6, 0.25]]); navigator.vibrate?.([300, 100, 300]); };
  hush(); V.snd = setInterval(go, 1500); go();
}
function hush() { if (V?.snd) { clearInterval(V.snd); V.snd = null; } }
