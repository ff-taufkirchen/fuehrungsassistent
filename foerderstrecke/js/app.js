// Förderstrecken-App: lange Schlauchstrecken planen (Stufe 1). Eigenständige PWA neben dem Führungsassistenten (FA).
/* global L */
import { $, $$, esc, toast, sheet, confirmDlg, promptDlg, fmtDateTime, clamp, newsDlg, newsUnread } from '../../js/util.js';
import { anleitungDlg } from '../../js/anleitung.js';
import { APP_VERSION, NEUES } from './neues.js';
import * as HYD from '../../js/hydranten.js';
import * as C from './calc.js';
import { heights } from './dem.js';
import * as W from './ways.js';
import { profileSVG, indexAt, de } from './profile.js';
import * as cloud from './cloud.js';
import * as T from './team.js';
import * as crew from './crew.js';
import * as lay from './layview.js';
import * as free from './freeview.js';
import { checkRide } from './check.js';

const NEWS_KEY = 'fs:neues';
const newsBtn = () => `<button class="btn news" data-anl>Anleitung</button><button class="btn news" data-news>Was ist neu${newsUnread(NEWS_KEY, NEUES) ? ' <span class="new">neu</span>' : ''}</button>`;
const START = { c: [48.3445, 12.13], z: 15 };   // Taufkirchen (Vils)
const WATER = new Set(['uh', 'ueh', 'wh', 'rohr', 'h', 'saug', 'tank', 'teich']);
const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services', XYZ = '/MapServer/tile/{z}/{y}/{x}';
const BASES = {
  hybrid: { name: 'Satellit + Straßen', layers: [[ESRI + '/World_Imagery' + XYZ, 19, 'Luftbild © Esri, Maxar, Earthstar Geographics'], [ESRI + '/Reference/World_Transportation' + XYZ, 18, ''], [ESRI + '/Reference/World_Boundaries_and_Places' + XYZ, 18, '']] },
  osm: { name: 'Straßenkarte (OSM)', layers: [['https://tile.openstreetmap.org/{z}/{x}/{y}.png', 19, '© OpenStreetMap-Mitwirkende']] },
  basemap: { name: 'basemap.de (amtlich)', layers: [['https://sgx.geodatenzentrum.de/wmts_basemapde/tile/1.0.0/de_basemapde_web_raster_farbe/default/GLOBAL_WEBMERCATOR/{z}/{y}/{x}.png', 18, '© basemap.de / BKG', false]] },
};
const ui = (() => { try { return JSON.parse(localStorage.getItem('fs:ui')) || {}; } catch { return {}; } })();
// iOS ab 26 rechnet Home-Bildschirm-Apps um die Statusleiste zu niedrig (WebKit 313800): Unten bleibt ein Streifen frei, oben verwischt iOS die erste Zeile.
// Der untere Rand entfällt dann, dafür rückt die Kopfzeile tiefer (css html.short).
const fitIos = () => document.documentElement.classList.toggle('short', !!navigator.standalone && innerHeight > innerWidth && innerWidth === screen.width && screen.height - innerHeight >= 30);
fitIos(); window.addEventListener('resize', fitIos);
const PAD = { paddingTopLeft: [40, 60], paddingBottomRight: [80, 100] };   // Platz für Hinweis, Knöpfe rechts und unten
const saveUi = () => { try { localStorage.setItem('fs:ui', JSON.stringify(ui)); } catch { /* nur Bequemlichkeit */ } };
const num = v => Math.round(v).toLocaleString('de-DE');
const pl = (n, a, b) => `${num(n)} ${n === 1 ? a : b}`;
const LINES = n => (n === 2 ? 'Doppelleitung' : 'einfache Leitung');

let R = null;        // geöffnete Strecke
let K = null;        // Rechenergebnis: { st, h, src, res, mat, opt }
let calcNo = 0, drawing = false, straight = false, cur = null;

// ================================================================= Start
function home() {
  document.body.dataset.screen = 'home'; R = K = null; drawing = false; renderHome();
}
function accLabel() {
  const u = cloud.unit(); if (!u) return 'Anmelden';
  return { ok: u.accName || u.name, busy: 'Verbinden…', offline: 'Offline', err: 'Keine Verbindung', lost: 'Kein Zugriff' }[cloud.net.state] || u.name;
}
function item(r) {
  const c = r.calc, sub = c ? `${num(c.len)} m · ${pl(c.pumps.length * c.perSite, 'Pumpe', 'Pumpen')} · ${pl(c.hoses, 'B-Schlauch', 'B-Schläuche')}` : r.pts?.length > 1 ? 'noch nicht berechnet' : free.interrupted(r) ? 'Freie Fahrt unterbrochen' : 'noch nicht eingezeichnet';
  return `<div class="itemrow"><button class="item ${c && !c.ok ? 'warn' : ''}" data-id="${esc(r.id)}"><b>${esc(r.name)}</b><span>${sub}</span><small>${fmtDateTime(r.updated)}${r.einsatz && r.room !== cloud.net.active?.room ? ' · Einsatz: ' + esc(r.einsatz) : ''}</small></button>${cloud.canEdit(r) ? `<button class="del" data-del="${esc(r.id)}" aria-label="${esc(r.name)} löschen"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/></svg></button>` : ''}</div>`;
}
async function delRoute(r) {
  const live = r?.room && r.room === cloud.net.active?.room;
  if (!r || !await confirmDlg(`„${r.name}“ löschen?${live ? ' Sie verschwindet bei allen Geräten im Einsatz, auch von der Lagekarte.' : r.unit && !r.room ? ' Sie verschwindet bei allen Geräten der Einheit.' : ''}`, 'Löschen', true)) return false;
  cloud.remove(r); if (ui.mine?.id === r.id) { delete ui.mine; saveUi(); } return true;
}
function renderHome() {
  const vm = cloud.vehicleMode(); document.body.classList.toggle('veh', vm);
  $('#accBtn').textContent = accLabel(); $('#accBtn').dataset.state = cloud.unit() ? cloud.net.state : 'off';
  if (vm) { const h = crew.vehicleHTML(`<button class="btn free" data-map>Karte öffnen<small>${free.anyOpen() ? 'Unterbrochene Freie Fahrt fortsetzen oder speichern' : 'Freie Fahrt: ohne Auftrag eine Leitung legen'}</small></button>`) + `${newsBtn()}<p class="fine">Version ${APP_VERSION}</p>`; if (h !== renderHome.h) $('#homeBody').innerHTML = renderHome.h = h; return; }   // nur bei Änderung, sonst geht ein Tipp verloren
  renderHome.h = null;
  const a = cloud.net.active, all = cloud.list().sort((x, y) => y.updated - x.updated), inA = a ? all.filter(r => r.room === a.room) : [], rest = all.filter(r => !inA.includes(r));
  const guest = cloud.unit()?.role === 'guest';
  const my = crew.mine();
  $('#homeBody').innerHTML = `
    ${my.map((m, i) => `<button class="item my" data-my="${i}"><small>Meine Pumpe</small><b>${T.slotName(m.r, m.k)}</b><span>${esc(m.r.name)}</span></button>`).join('')}
    ${cloud.full ? '<div class="note bad">Der Speicher des Geräts ist voll. Änderungen werden nicht mehr gesichert.</div>' : ''}
    ${a ? `<div class="live"><div class="lh"><span>Laufender Einsatz</span><b>${esc(a.title)}</b>${a.ort ? `<small>${esc(a.ort)}</small>` : ''}</div>
      ${inA.map(item).join('')}${guest ? (inA.length ? '' : '<p class="empty">Für diesen Einsatz ist noch keine Strecke geplant.</p>') : '<button class="btn primary" data-new="einsatz">+ Strecke für diesen Einsatz</button>'}
      <p class="fine">Die Strecke erscheint bei allen Geräten im Einsatz auf der Lagekarte.</p></div>` : ''}
    <h2>${a ? 'Weitere Strecken' : 'Gespeicherte Strecken'}</h2>
    ${rest.map(item).join('') || '<p class="empty">Noch keine Strecke gespeichert.</p>'}
    <button class="btn ${a ? '' : 'primary'}" data-new="plan">+ Neue Strecke${a ? ' ohne Einsatz' : ''}</button>
    ${cloud.unit() && !guest ? '<button class="btn" data-lead="0">Zur Fahrzeugansicht</button>' : ''}
    ${cloud.unit() ? '' : '<div class="note">Ohne Anmeldung bleibt die Strecke nur auf diesem Gerät. Mit deinem Konto aus dem Führungsassistenten sehen sie alle Geräte der Einheit.</div>'}
    ${newsBtn()}
    <p class="fine">Berechnung nach Merkblatt 5.008 der Staatlichen Feuerwehrschulen Bayerns. Planungshilfe ohne Gewähr, maßgeblich sind die Manometer vor Ort.<br>Version ${APP_VERSION} · Höhen und Wege: Bayerische Vermessungsverwaltung – www.geodaten.bayern.de, <a href="https://creativecommons.org/licenses/by/4.0/deed.de" target="_blank" rel="noopener">CC BY 4.0</a>, Höhen auf 10 m gemittelt, Wege als Netz aufbereitet</p>`;
}
$('#homeBody').addEventListener('click', e => {
  if (e.target.closest('[data-map]')) return openMap();
  if (e.target.closest('[data-anl]')) return anleitungDlg('fs', 'QuickStart Förderstrecke');
  if (e.target.closest('[data-news]')) { newsDlg(NEWS_KEY, NEUES); return renderHome(); }
  if (crew.homeClick(e)) return;
  const n = e.target.closest('[data-new]')?.dataset.new, id = e.target.closest('[data-id]')?.dataset.id;
  const del = e.target.closest('[data-del]')?.dataset.del;
  if (del) return delRoute(cloud.get(del)).then(ok => { if (ok) renderHome(); });
  if (id) return openRoute(cloud.get(id));
  if (e.target.closest('[data-my]')) { const m = crew.mine()[+e.target.closest('[data-my]').dataset.my]; return m && crew.openPump(m.r, m.k); }
  if (!n) return;
  const a = n === 'einsatz' ? cloud.net.active : null, count = cloud.list().filter(r => (r.room || null) === (a?.room || null)).length + 1;
  openRoute(cloud.create({ name: 'Förderstrecke ' + count, pts: [], way: [], opt: { ...C.DEFAULTS }, fixed: null, dz: null, room: a?.room || null, einsatz: a?.title || null }));
});
$('#accBtn').addEventListener('click', accDlg);
function accDlg() {
  const u = cloud.unit();
  if (u && cloud.net.state !== 'lost') {
    const txt = { ok: 'Verbunden, alles abgeglichen.', busy: 'Verbindung wird hergestellt…', offline: 'Offline. Planen geht weiter, abgeglichen wird bei der nächsten Verbindung.', err: esc(cloud.net.msg || 'Keine Verbindung') }[cloud.net.state] || '';
    return sheet({ title: u.accName || u.name, body: `<p>${esc(u.name)}<br>${txt}</p>`, buttons: [
      { label: 'Abmelden', cls: 'danger', onClick: async () => { if (await confirmDlg('Abmelden? Strecken der Einheit werden von diesem Gerät entfernt. Im selben Browser wird auch der Führungsassistent abgemeldet.', 'Abmelden', true)) { await cloud.logout(); renderHome(); } } },
      { label: 'Jetzt abgleichen', cls: 'primary', onClick: () => { cloud.sync(); } }] });
  }
  const f = document.createElement('form'); f.className = 'form';
  f.innerHTML = `${u ? '<div class="note bad">Dieses Gerät hat keinen Zugriff mehr auf die Einheit. Bitte neu anmelden.</div>' : ''}<p>Mit demselben Konto wie im Führungsassistenten.</p>
    <label>Kontoname<input class="input" name="name" autocomplete="username" autocapitalize="off"></label>
    <label>Passwort<input class="input" name="pw" type="password" autocomplete="current-password"></label><div class="err" hidden></div>`;
  let run = false;
  const go = async api => {
    if (run) return false;
    const name = f.elements.name.value.trim(), pw = f.elements.pw.value, er = f.querySelector('.err'), b = api.el.querySelector('.btn.primary');
    if (!name || !pw) { er.hidden = false; er.textContent = 'Bitte Kontoname und Passwort eingeben.'; return false; }
    run = true; b.disabled = true; b.textContent = 'Anmelden…'; er.hidden = true;
    try { await cloud.login(name, pw); toast('Angemeldet'); renderHome(); return true; }
    catch (err) { er.hidden = false; er.textContent = err.message; return false; }
    finally { run = false; b.disabled = false; b.textContent = 'Anmelden'; }
  };
  const sh = sheet({ title: 'Anmelden', body: f, buttons: [{ label: 'Abbrechen' }, { label: 'Anmelden', cls: 'primary', onClick: go }] });
  f.addEventListener('submit', async e => { e.preventDefault(); if (await go(sh)) sh.close(); });
}

// ================================================================= Strecke öffnen / ändern
const editable = () => !!R && !R.temp && cloud.canEdit(R);
// Karte der Fahrzeugtablets: zeigt die Strecken und startet eine Freie Fahrt, gespeichert wird hier nichts
function openMap() { const a = cloud.net.active; openRoute({ temp: true, id: '', name: 'Karte', pts: [], way: [], opt: {}, room: a?.room || null }); const p = pool().flatMap(r => r.pts); if (p.length) map.fitBounds(L.latLngBounds(p), { ...PAD, maxZoom: 17, animate: false }); }
const pool = () => cloud.list().filter(r => r.pts?.length > 1 && (cloud.net.active ? r.room === cloud.net.active.room : !r.room));
function openRoute(r) {
  if (!r) return;
  R = r; K = null; cur = null; straight = false; R.pts ||= []; fixWay(); W.loadNet().catch(() => {}); R.opt = { ...C.DEFAULTS, ...R.opt };
  document.body.dataset.screen = 'route'; document.body.classList.toggle('temp', !!R.temp); setTab('map');
  initMap(); map.invalidateSize();
  drawing = editable() && R.pts.length < 2;
  const a = cloud.net.active;
  if (R.pts.length > 1) map.fitBounds(L.latLngBounds(R.pts), { ...PAD, maxZoom: 18, animate: false });
  else map.setView(R.pts[0] || (R.room && a?.room === R.room && a.ziel) || ui.c || START.c, R.pts[0] || R.room ? 16 : ui.z || START.z, { animate: false });
  renderAll(); recalc(false);
}
// R.way = gesetzte Punkte [{ p, s: 1 = gerade dorthin, n: Index in R.pts }], R.pts = fertiger Verlauf (nur diesen kennt der FA).
// Strecken aus Version 1 haben nur R.pts: dort ist jeder Punkt ein gesetzter Punkt mit gerader Verbindung.
function fixWay() { if (!R.way || (R.way.at(-1)?.n ?? -1) !== R.pts.length - 1) R.way = R.pts.map((p, n) => ({ p, s: 1, n })); }
// Punkte geändert: Verlauf entlang der Straßen und Wege neu bestimmen
async function reroute() {
  const r = R; if (!W.net) await W.loadNet().catch(() => {});
  if (R !== r) return;
  const w = r.way;
  // Zwischenpunkte auf den Weg ziehen, sonst entsteht dort ein Abstecher hin und zurück
  if (W.net) for (let i = 1; i < w.length - 1; i++) if (!w[i].s && !w[i + 1].s) { const q = W.snap(W.net, w[i].p); if (q) w[i].p = rnd(q.ll); }
  const t = W.trace(W.net, w);
  r.pts = t.pts; w.forEach((x, i) => { x.n = t.n[i]; });
  if (t.miss.length) { for (const i of t.miss) w[i].s = 1; toast('Kein Weg in der Nähe gefunden, der Abschnitt ist gerade', 3500); }
  changed();
}
// Änderung durch den Nutzer: zeichnen, rechnen, speichern
function changed({ keepPumps = false } = {}) {
  cur = null;
  if (!keepPumps && R.fixed) { R.fixed = null; toast('Pumpen neu berechnet'); }
  renderAll(); recalc(true);
}
// Ergebnis zum Speichern: der FA zeigt es an, ohne selbst zu rechnen
const summary = (st, res, hoses, src) => ({ ok: res.ok, len: Math.round(st.len), hoses, perSite: res.perSite, end: +res.end.toFixed(2), src,
  pumps: res.pumps.map(p => ({ ll: st.ll[p.i].map(v => +v.toFixed(6)), m: Math.round(st.m[p.i]), pin: p.pin == null ? null : +p.pin.toFixed(2), pout: p.pout, bad: p.bad })) });
// Aufgezeichnete Strecke berechnen, auch wenn dieses Gerät sie nicht öffnen darf
async function calcSaved(r) {
  const st = C.stations(r.pts, r.opt.extra), { h, src } = await heights(st.ll), res = h && C.plan(h, { ...r.opt, fixed: r.fixed });
  if (res?.loss != null) { r.calc = summary(st, res, C.material(res, st.m.length - 1, r.opt).hoses, src); cloud.save(r); }
}
// Prüfung einer Aufzeichnung, nur bei Änderung neu gerechnet
let rideC = {};
function rideHTML() {
  if (!R.rec || !K?.mat) return ''; if (!W.net) { W.loadNet().then(() => { if (R) renderSide(); }).catch(() => {}); }
  const key = [R.id, R.updated, K.st.len, !!W.net].join(); if (rideC.key !== key) rideC = { key, l: checkRide(R, K, W.net) };
  const bad = rideC.l.filter(x => !x.ok).length;
  return `<h3>Prüfung der Aufzeichnung</h3><div class="note ${bad ? 'bad' : 'good'}"><b>${bad ? `${pl(bad, 'Punkt', 'Punkte')} ansehen` : 'Aufzeichnung ist plausibel'}</b></div><ul class="chk">${rideC.l.map(x => `<li class="${x.ok ? '' : 'miss'}">${esc(x.text)}</li>`).join('')}</ul>`;
}
async function recalc(persist) {
  const no = ++calcNo, r = R;
  if (persist) { r.calc = null; cloud.save(r); }     // sofort sichern, Ergebnis folgt
  if (r.pts.length < 2) { K = null; renderAll(); return; }
  const st = C.stations(r.pts, r.opt.extra);
  let h = null, src = null;
  if (r.dz != null) { h = st.m.map(v => r.dz * v / st.len); src = 'hand'; }
  else ({ h, src } = await heights(st.ll));
  if (no !== calcNo || R !== r) return;
  if (!h) { K = { st, h: null, src: null, res: null }; renderAll(); return; }
  const res = C.plan(h, { ...r.opt, fixed: r.fixed }), hoses = st.m.length - 1;
  K = { st, m: st.m, h, src, res, hoses, mat: res.loss == null ? null : C.material(res, hoses, r.opt) };
  const sum = res.loss == null ? null : summary(st, res, K.mat.hoses, src);
  if (persist || (editable() && !r.calc)) {
    r.calc = sum; const off = T.prune(r); cloud.save(r);
    if (off.length) toast(`Weniger Pumpen nötig. Jetzt bei „${T.slotName(r, 'x')}“: ${off.map(T.vehLabel).join(', ')}`, 5000);
  }
  renderAll();
}
cloud.onCloud(what => {
  crew.flushForces();
  if (R?.temp && document.body.dataset.screen === 'route') { if (!cloud.vehicleMode()) return home(); renderSync(); return drawRoute(); }
  if (cloud.vehicleMode() && document.body.dataset.screen === 'route') { toast('Die Leitung liegt auf einem anderen Gerät', 4000); return home(); }
  if (document.body.dataset.screen === 'lay') return lay.render();
  if (document.body.dataset.screen === 'pump') { crew.renderPump(); if (!R) return; }
  if (document.body.dataset.screen === 'home') return renderHome();
  renderSync();
  if (what !== 'routes' || !R) return;
  if (!cloud.get(R.id)) { toast('Diese Strecke wurde auf einem anderen Gerät gelöscht', 4000); return home(); }
  R.opt = { ...C.DEFAULTS, ...R.opt }; R.pts ||= []; fixWay(); renderAll(); recalc(false);
});

// ================================================================= Karte
let map, baseL = [], hydL, lineL, ptL, pumpL, locL, curL, hydT;
function initMap() {
  if (map) return;
  L.Draggable.mergeOptions({ clickTolerance: glove() ? 12 : 3 });      // mit Handschuh verrutscht der Finger beim Tippen
  map = L.map('map', { zoomControl: false, zoomSnap: 0, zoomDelta: 0.5, maxZoom: 21, minZoom: 6, tap: false, boxZoom: false, doubleClickZoom: false });
  map.attributionControl.setPrefix('');
  L.control.scale({ imperial: false, position: 'topleft' }).addTo(map);
  map.createPane('hyd').style.zIndex = 380;
  [hydL, lineL, ptL, pumpL, locL, curL] = Array.from({ length: 6 }, () => L.layerGroup().addTo(map));
  setBase(ui.base || 'hybrid');
  map.on('moveend', () => { const c = map.getCenter(); ui.c = [c.lat, c.lng]; ui.z = map.getZoom(); saveUi(); clearTimeout(hydT); hydT = setTimeout(drawHyd, 150); });
  map.on('click', e => { if (drawing && editable()) addPoint([e.latlng.lat, e.latlng.lng]); });
  $('#fabs').innerHTML = [['in', 'Karte vergrößern', '<path d="M12 5v14M5 12h14"/>'], ['out', 'Karte verkleinern', '<path d="M5 12h14"/>'], ['search', 'Adresse suchen', '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>'], ['layers', 'Kartenart', '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>'], ['locate', 'Mein Standort', '<circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/><circle cx="12" cy="12" r="7"/>'], ['fit', 'Ganze Strecke zeigen', '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>']]
    .map(([a, t, p]) => `<button ${a === 'in' || a === 'out' ? 'class="zoom"' : ''} data-a="${a}" title="${t}" aria-label="${t}"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg></button>`).join('');
}
function setBase(k) {
  if (!BASES[k]) k = 'hybrid';
  baseL.forEach(l => l.remove());
  baseL = BASES[k].layers.map(([url, z, attr, cors = true]) => L.tileLayer(url, { maxNativeZoom: z, maxZoom: 21, attribution: attr, crossOrigin: cors ? 'anonymous' : undefined }).addTo(map));
  ui.base = k; saveUi();
}
const rnd = p => [+p[0].toFixed(6), +p[1].toFixed(6)];
function addPoint(p) { R.way.push({ p: rnd(p), ...(straight && R.way.length ? { s: 1 } : {}) }); reroute(); }
// Tablet: größere Tippflächen wie in css/app.css
const glove = () => matchMedia('(min-width: 700px) and (min-height: 600px) and (pointer: coarse)').matches;
const divI = (cls, html, s0, s = glove() ? s0 + 20 : s0) => L.divIcon({ className: cls, html, iconSize: [s, s], iconAnchor: [s / 2, s / 2] });
function drawRoute() {
  [lineL, ptL, pumpL, curL].forEach(l => l.clearLayers());
  const pts = R.pts, ed = editable();
  if (R.temp) for (const r of pool()) { L.polyline(r.pts, { color: '#fff', weight: 8, opacity: 0.9, interactive: false }).addTo(lineL); L.polyline(r.pts, { color: '#0b63ce', weight: 5, interactive: false }).addTo(lineL); r.calc?.pumps.forEach((q, i) => L.marker(q.ll, { icon: divI(i ? 'pu' : 'p0', `<i>${i + 1}</i>`, 44), interactive: false, keyboard: false }).addTo(pumpL)); }
  const z = cloud.net.active; if (z?.ziel && z.room === R.room) {
    L.marker(z.ziel, { icon: divI('ziel', '<i></i>', 30), keyboard: false, title: 'Einsatzort' }).on('click', () => { if (drawing && ed) addPoint(z.ziel); }).addTo(ptL);
  }
  if (pts.length > 1) {
    const two = R.opt.lines === 2;
    L.polyline(pts, { color: '#fff', weight: two ? 11 : 8, opacity: 0.9, interactive: false }).addTo(lineL);
    L.polyline(pts, { color: '#0b63ce', weight: two ? 8 : 5, interactive: false }).addTo(lineL);
    if (two) L.polyline(pts, { color: '#fff', weight: 2, interactive: false }).addTo(lineL);
    // Fertige Abschnitte grün
    for (const s of T.slots(R)) if (s.next && cloud.mark(R.id, s.k).l) L.polyline(C.slice(pts, s.m, s.next.m), { color: '#1f9d55', weight: two ? 8 : 5, interactive: false }).addTo(lineL);
    if (K?.res) for (const i of K.res.low || []) L.polyline([K.st.ll[i - 1], K.st.ll[i]], { color: '#d11', weight: 7, interactive: false }).addTo(lineL);
    if (ed) L.polyline(pts, { weight: 30, opacity: 0 }).on('click', e => { L.DomEvent.stop(e); if (drawing) addPoint([e.latlng.lat, e.latlng.lng]); else lineDlg(e.latlng); }).addTo(lineL);
  }
  // Knickpunkte (nur beim Zeichnen), Anfang und Ende immer
  R.way.forEach(({ p }, i) => {
    const first = !i, last = i === R.way.length - 1 && i > 0;
    if (!first && !last && !drawing) return;
    const m = L.marker(p, { icon: first ? divI('p0' + stCls('0'), '<i>1</i>', 44) : last ? divI('pe' + stCls('e'), '<i></i>', 44) : divI('pk', '<i></i>', 40), draggable: ed && (drawing || first || last), keyboard: false, zIndexOffset: first || last ? 500 : 0 });
    m.on('dragstart', () => { m._drag = true; }).on('dragend', () => { const q = m.getLatLng(); R.way[i].p = rnd([q.lat, q.lng]); reroute(); })
      .on('click', () => (ed && drawing ? pointDlg(i) : first ? pumpDlg(0) : last && endDlg())).addTo(ptL);
  });
  (K?.res?.pumps || []).forEach((p, k) => {
    if (!k) return;
    const m = L.marker(K.st.ll[p.i], { icon: divI('pu' + (p.bad ? ' bad' : '') + stCls(String(k)), `<i>${k + 1}</i>`, 44), draggable: ed, keyboard: false, zIndexOffset: 1000 });
    m.on('dragend', () => { const q = m.getLatLng(); movePump(k, nearest([q.lat, q.lng])); }).on('click', () => pumpDlg(k)).addTo(pumpL);
  });
  if (cur != null && K?.st) L.circleMarker(K.st.ll[cur], { radius: 9, color: '#fff', weight: 3, fillColor: '#c8102e', fillOpacity: 1, interactive: false }).addTo(curL);
}
// Stand des Aufbaus am Zeichen: Haken = Pumpe steht, Tropfen = Wasser marsch
function stCls(k) { const m = cloud.mark(R.id, k), s = T.slots(R).find(x => x.k === k); return !s ? '' : m.w ? ' wm' : m.p && !T.moved(s, m) ? ' ok' : ''; }
const crewBtn = k => (T.slots(R).some(s => s.k === k) ? [{ label: 'Aufbau dieser Pumpe', cls: 'primary', onClick: () => crew.openPump(R, k) }] : []);
const crewKv = k => crew.vehAt(R, k).map(v => `<div class="kv"><span>Fahrzeug</span><b>${esc(T.vehLabel(v))}</b></div>`).join('');
const nearest = ll => { let b = 0, bd = Infinity; K.st.ll.forEach((p, i) => { const d = C.meters(p, ll); if (d < bd) { bd = d; b = i; } }); return b; };
const pumpIdx = () => K.res.pumps.slice(1).map(p => p.i);
function setPumps(a) { R.fixed = [...new Set(a)].filter(i => i > 0 && i < K.st.m.length - 1).sort((x, y) => x - y); changed({ keepPumps: true }); }
function movePump(k, i) {
  const a = pumpIdx();
  if (i <= 0 || i >= K.st.m.length - 1 || (a.includes(i) && a[k - 1] !== i)) { toast('Hier lässt sich keine eigene Pumpe setzen'); return drawRoute(); }
  a[k - 1] = i; setPumps(a);
}
const hAt = i => (K.src === 'hand' ? '' : `<div class="kv"><span>Gelände</span><b>${num(K.h[i])} m</b></div>`);
function pumpDlg(k) {
  if (!K?.res?.pumps) return;
  const p = K.res.pumps[k], n = K.res.perSite;
  sheet({ title: k ? `Pumpe ${k + 1}` : 'Pumpe 1 an der Wasserentnahme', body: `
    ${p.bad ? '<div class="note bad">Der Eingangsdruck ist zu niedrig. Pumpe näher an die vorherige setzen.</div>' : ''}
    <div class="kv"><span>Standort</span><b>${num(K.st.m[p.i])} m ab Wasserentnahme</b></div>${hAt(p.i)}
    ${n > 1 ? `<div class="kv"><span>Pumpen am Standort</span><b>${n} parallel</b></div>` : ''}
    ${p.pin == null ? '' : `<div class="kv"><span>Eingangsdruck</span><b class="${p.bad ? 'red' : ''}">${de(p.pin)} bar</b></div>`}
    <div class="kv"><span>Ausgangsdruck</span><b>${de(p.pout)} bar</b></div>${crewKv(String(k))}`,
  buttons: [...(k && editable() ? [{ label: 'Entfernen', cls: 'danger', onClick: () => { setPumps(pumpIdx().filter((_, j) => j !== k - 1)); } }, ...(R.fixed ? [{ label: 'Alle automatisch setzen', onClick: () => { R.fixed = null; changed({ keepPumps: true }); } }] : [])] : []), ...crewBtn(String(k))] });
}
const tankKv = () => { const o = R.opt, t = C.bufferMin(o); return `<div class="kv"><span>Behälter${t ? `<small>überbrückt bei ${num(o.q)} l/min etwa ${de(t)} Minuten</small>` : ''}</span><b>${num(o.vol)} l</b></div>`; };
function endDlg() {
  if (!K?.res) return;
  sheet({ title: 'Einsatzstelle', body: `<div class="kv"><span>Länge der Strecke</span><b>${num(K.st.len)} m</b></div>${hAt(K.st.m.length - 1)}<div class="kv"><span>${R.opt.open ? 'Druck am Behälter' : 'Ankommender Druck'}</span><b class="${K.res.end < C.minAt(K.res, K.res.p.length - 1) ? 'red' : ''}">${de(K.res.end)} bar</b></div>${R.opt.open ? tankKv() : ''}<p class="fine">Hier kommt die Pumpe an der Einsatzstelle dazu. Sie ist in der Zahl der Pumpen nicht enthalten.</p>${crewKv('e')}`, buttons: crewBtn('e') });
}
function pointDlg(i) {
  const first = !i, last = i === R.way.length - 1;
  sheet({ title: first ? 'Wasserentnahme' : last ? 'Letzter Punkt' : 'Punkt der Strecke', body: '<p>Zum Verschieben den Punkt auf der Karte ziehen.</p>', buttons: [
    { label: 'Punkt löschen', cls: 'danger', onClick: () => { R.way.splice(i, 1); if (!i && R.way[0]) delete R.way[0].s; reroute(); } }, { label: 'Schließen', cls: 'primary' }] });
}
function lineDlg(ll) {
  if (!K?.st) return;
  const i = nearest([ll.lat, ll.lng]), leg = legAt(i), s = R.way[leg].s;
  sheet({ title: `Bei ${num(K.st.m[i])} m`, body: K.res?.p.length ? `${hAt(i)}<div class="kv"><span>Druck in der Leitung</span><b>${de(K.res.p[i])} bar</b></div>` : '', buttons: [
    { label: 'Punkt zum Verschieben einfügen', onClick: () => { R.way.splice(leg, 0, { p: rnd([ll.lat, ll.lng]), ...(s ? { s: 1 } : {}) }); drawing = true; reroute(); } },
    { label: s ? 'Abschnitt entlang der Straße' : 'Abschnitt gerade ziehen', onClick: () => { if (s) delete R.way[leg].s; else R.way[leg].s = 1; reroute(); } },
    ...(K.res?.pumps.length ? [{ label: 'Pumpe hier setzen', cls: 'primary', onClick: () => { if (i <= 0 || i >= K.st.m.length - 1) { toast('Hier lässt sich keine eigene Pumpe setzen'); return; } setPumps([...pumpIdx(), i]); } }] : [])] });
}
function legAt(i) { const c = C.cumLen(R.pts), m = K.st.m[i], j = c.findIndex(v => v > m), k = R.way.findIndex((w, q) => q && w.n >= (j < 1 ? R.pts.length - 1 : j)); return k < 1 ? R.way.length - 1 : k; }

function hydIcon(kind) { return `<svg viewBox="0 0 24 24" width="24" height="24"><circle cx="12" cy="12" r="10" fill="#fff" stroke="#0b63ce" stroke-width="2.5"/>${kind === 'saug' || kind === 'teich' || kind === 'tank' ? '<path d="M5 12q2-3 3.5 0t3.5 0 3.5 0 3.5 0" fill="none" stroke="#0b63ce" stroke-width="2.4"/>' : '<text x="12" y="16.5" text-anchor="middle" font-size="12" font-weight="800" fill="#0b63ce">H</text>'}</svg>`; }
async function drawHyd(load = true) {
  if (!map || !R) return;
  hydL.clearLayers(); if (map.getZoom() < 14.5) return;
  const p = map.getBounds().pad(0.15), b = { s: p.getSouth(), w: p.getWest(), n: p.getNorth(), e: p.getEast() };
  for (const [, lat, lon, kind, dn, ref, info] of HYD.within(b)) {
    if (!WATER.has(kind)) continue;
    L.marker([lat, lon], { pane: 'hyd', keyboard: false, icon: divI('hy', hydIcon(kind), 26) }).on('click', () => {
      const can = editable() && !R.way.length;
      sheet({ title: HYD.KIND_NAME[kind] || 'Wasserentnahme', body: `${dn ? `<div class="kv"><span>Nennweite</span><b>DN ${esc(String(dn).replace(/^dn\s*/i, ''))}</b></div>` : ''}${ref ? `<div class="kv"><span>Nummer</span><b>${esc(ref)}</b></div>` : ''}${info ? `<p>${esc(info)}</p>` : ''}<p class="fine">Daten © OpenStreetMap-Mitwirkende, ohne Gewähr. Ergiebigkeit vor Ort prüfen.</p>`,
        buttons: can ? [{ label: 'Als Wasserentnahme verwenden', cls: 'primary', onClick: () => { drawing = true; addPoint([lat, lon]); } }] : [] });
    }).addTo(hydL);
  }
  if (load && await HYD.ensure(b).catch(() => false)) drawHyd(false);
}
$('#fabs').addEventListener('click', async e => {
  const a = e.target.closest('[data-a]')?.dataset.a;
  if (a === 'in' || a === 'out') map.setZoom(map.getZoom() + (a === 'in' ? 1 : -1));
  if (a === 'fit') { if (R.pts.length > 1) map.fitBounds(L.latLngBounds(R.pts), { ...PAD }); else toast('Noch keine Strecke eingezeichnet'); }
  if (a === 'layers') { const s = sheet({ title: 'Kartenart', body: Object.entries(BASES).map(([k, b]) => `<button class="list ${k === ui.base ? 'on' : ''}" data-k="${k}">${esc(b.name)}</button>`).join('') }); s.body.onclick = ev => { const k = ev.target.closest('[data-k]')?.dataset.k; if (k) { setBase(k); s.close(); } }; }
  if (a === 'search') {
    const v = await promptDlg('Adresse suchen', '', 'Straße, Ort'); if (!v) return;
    try { const x = (await (await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=de&countrycodes=de&q=${encodeURIComponent(v)}`)).json())[0]; if (x) map.setView([+x.lat, +x.lon], 17); else toast('Adresse nicht gefunden'); }
    catch { toast('Adresssuche nicht erreichbar'); }
  }
  if (a === 'locate') {
    if (!navigator.geolocation) return toast('Standort nicht verfügbar');
    toast('Standort wird ermittelt…');
    navigator.geolocation.getCurrentPosition(p => { const ll = [p.coords.latitude, p.coords.longitude]; locL.clearLayers();
      L.circle(ll, { radius: p.coords.accuracy, color: '#0a84ff', weight: 1, fillOpacity: 0.1, interactive: false }).addTo(locL);
      L.circleMarker(ll, { radius: 7, color: '#fff', weight: 3, fillColor: '#0a84ff', fillOpacity: 1, interactive: false }).addTo(locL); map.setView(ll, Math.max(map.getZoom(), 16));
    }, () => toast('Standort konnte nicht ermittelt werden'), { enableHighAccuracy: true, timeout: 15000 });
  }
});
$('#drawBar').addEventListener('click', e => {
  const a = e.target.closest('[data-d]')?.dataset.d;
  if (a === 'free') return free.startFree(R.temp ? null : R);
  if (a === 'freesave') return free.saveFree(R.temp ? null : R);
  if (a === 'on') { drawing = true; renderAll(); }
  if (a === 'off') { drawing = false; renderAll(); if (R.pts.length > 1) map.fitBounds(L.latLngBounds(R.pts), { ...PAD }); }
  if (a === 'undo' && R.way.length) { R.way.pop(); reroute(); }
  if (a === 'road' || a === 'line') { straight = a === 'line'; renderAll(); }
  if (a === 'ziel') { const p = cloud.net.active.ziel; drawing = false; addPoint(p); }
});

// ================================================================= Anzeige
function setTab(t) { document.body.dataset.tab = t; $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t)); if (map && t === 'map') setTimeout(() => map.invalidateSize(), 0); renderSide(); }
$('#tabs').addEventListener('click', e => { const t = e.target.closest('[data-t]')?.dataset.t; if (t) setTab(t); });
function renderSync() {
  const d = $('#rSync'), s = !cloud.unit() || (R?.room && R.room !== cloud.net.active?.room) ? 'off' : R?.dirty && cloud.net.state === 'ok' ? 'busy' : cloud.net.state;
  d.dataset.state = s; d.title = { off: 'Nur auf diesem Gerät', ok: 'Abgeglichen', busy: 'Wird abgeglichen', offline: 'Offline', err: 'Keine Verbindung', lost: 'Kein Zugriff' }[s];
}
function renderAll() {
  if (!R) return;
  $('#rTitle').innerHTML = `<b>${esc(R.name)}</b><small>${R.room && R.room === cloud.net.active?.room ? 'Einsatz: ' + esc(cloud.net.active.title) : R.einsatz ? 'Früherer Einsatz: ' + esc(R.einsatz) : 'Ohne Einsatz'}</small>`;
  renderSync(); drawRoute();
  const n = R.way.length, a = cloud.net.active, ed = editable();
  $('#hint').textContent = !drawing ? '' : !n ? 'Tippe auf die Wasserentnahme oder starte eine Freie Fahrt' : n === 1 ? 'Tippe weiter in Richtung Einsatzstelle' : 'Weiter tippen, Punkte ziehen oder „Fertig“';
  $('#drawBar').innerHTML = R.temp ? free.mapHTML(null) : !ed ? '' : !n ? free.mapHTML(R) : drawing
    ? `${W.net ? `<div class="way"><button data-d="road" class="${straight ? '' : 'on'}">Entlang Straßen</button><button data-d="line" class="${straight ? 'on' : ''}">Querfeldein</button></div>` : ''}<button data-d="undo">Punkt zurück</button>${a?.ziel && a.room === R.room ? '<button data-d="ziel">Bis Einsatzort</button>' : ''}<button class="p" data-d="off" ${n > 1 ? '' : 'disabled'}>Fertig</button>`
    : '<button data-d="on">Strecke bearbeiten</button>';
  $('#sum').innerHTML = sumHTML(); $('#sum').classList.toggle('bad', !!K?.res && !K.res.ok);
  renderSide();
}
function problem() {
  const r = K?.res; if (!r) return '';
  if (r.issues.includes('flow')) return `${num(R.opt.q)} l/min sind für eine einfache B-Leitung zu viel. Bitte Doppelleitung wählen.`;
  if (r.issues.includes('steep')) return 'Das Gelände ist an einer Stelle zu steil für diesen Ausgangsdruck.';
  if (r.free != null && r.low.every(i => i > r.free)) return r.low.length ? `Vor dem Behälter bleibt weniger als ${de(C.TANK_MIN, 0)} bar Restdruck. Pumpen verschieben oder automatisch setzen.` : '';
  if (r.issues.includes('low')) return 'Der Druck fällt an der rot markierten Stelle unter 1,5 bar. Pumpen verschieben oder automatisch setzen.';
  return '';
}
function sumHTML() {
  const o = R.opt, foot = `<span class="sf">${num(o.q)} l/min · ${LINES(o.lines)} · ${de(o.pout, 0)} bar${o.open ? ' · mit Behälter' : ''} <u>Ändern</u></span>`;
  if (R.pts.length < 2) return `<b>Noch keine Strecke</b>${foot}`;
  if (!K) return `<b>Wird berechnet…</b>${foot}`;
  if (!K.h) return `<b>Keine Höhendaten verfügbar</b><span class="sw">Tippe hier und trage den Höhenunterschied ein.</span>${foot}`;
  if (!K.mat) return `<b>${esc(problem())}</b>${foot}`;
  return `<b>${pl(K.mat.pumps, 'Pumpe', 'Pumpen')} · ${pl(K.mat.hoses, 'B-Schlauch', 'B-Schläuche')} · ${num(K.st.len)} m</b>${problem() ? `<span class="sw">${problem()}</span>` : ''}${K.src === 'grob' ? '<span class="sw o">Höhen ungenauer: außerhalb des amtlichen Datensatzes</span>' : K.src === 'hand' ? '<span class="sw o">Höhenunterschied von Hand eingetragen</span>' : ''}${foot}`;
}
function renderSide() {
  if (!R) return;
  const pp = $('#profPane'), mp = $('#matPane'); $('#teamPane').innerHTML = crew.teamHTML(K?.mat) || (document.body.dataset.tab === 'team' ? '<p class="empty">Zeichne zuerst auf der Karte die Strecke ein.</p>' : '');
  if (!K?.res || !K.mat) { const t = `<p class="empty">${R.pts.length < 2 ? 'Zeichne zuerst auf der Karte die Strecke ein.' : !K ? 'Wird berechnet…' : esc(problem() || 'Keine Höhendaten verfügbar. Trage den Höhenunterschied unter „Ändern“ ein.')}</p>`; pp.innerHTML = t; mp.innerHTML = t; return; }
  const W = Math.max(300, pp.clientWidth - 20); if (cur != null && cur >= K.m.length) cur = null;
  pp.innerHTML = `${rideHTML()}<h3>Höhen- und Druckverlauf</h3><div id="svgBox">${profileSVG(K, W, cur)}</div>
    <p class="read">${cur == null ? 'Über das Bild wischen, um Werte abzulesen.' : `<b>${num(K.m[cur])} m</b>${K.src === 'hand' ? '' : ` · Gelände ${num(K.h[cur])} m`} · Druck ${de(K.res.p[cur])} bar`}</p>
    ${K.res.max > R.opt.pout + 0.05 ? `<div class="note">Durch Gefälle steigt der Druck in der Leitung auf bis zu ${de(K.res.max)} bar. Ausgangsdruck der Pumpe davor entsprechend senken.</div>` : ''}
    <p class="fine">${{ dgm: 'Höhen: Bayerische Vermessungsverwaltung – www.geodaten.bayern.de, CC BY 4.0, auf 10 m gemittelt', grob: 'Höhen: Freie Höhenkacheln (Terrain Tiles, EU-DEM, Raster rund 25 m), ungenauer als die amtlichen Daten', hand: 'Höhenunterschied von Hand eingetragen, gleichmäßig über die Strecke verteilt' }[K.src]}</p>`;
  const m = K.mat, row = (a, b, c = '') => `<div class="kv"><span>${a}${c ? `<small>${c}</small>` : ''}</span><b>${b}</b></div>`;
  mp.innerHTML = `<h3>Material</h3>
    ${row('Pumpen PFPN 10-1000', num(m.pumps), `${m.pumps !== m.sites ? `${m.sites} Standorte mit je ${K.res.perSite} Pumpen, ` : ''}dazu die Pumpe an der Einsatzstelle`)}
    ${row('B-Schläuche', num(m.hoses), `je 20 m${R.opt.lines === 2 ? ', zwei Leitungen' : ''}${R.opt.extra ? `, ${R.opt.extra} % Zuschlag für Bögen` : ''}`)}
    ${row('Reserve B-Schläuche', num(m.spareHoses), '2 je Pumpe')}${row('Reservepumpen', num(m.sparePumps), '1 je 3 Pumpen')}
    ${row('Löschfahrzeug als Reserve', '1', 'mindestens eines für die ganze Strecke')}
    ${row('Druckbegrenzungsventile', num(m.valves), R.opt.open ? 'vor jeder Verstärkerpumpe, etwa 0,5 bar über dem Eingangsdruck, und vor dem Behälter' : 'vor jeder Verstärkerpumpe und vor der Pumpe an der Einsatzstelle, etwa 0,5 bar über dem Eingangsdruck')}
    ${m.tanks ? `${tankKv()}${row('Verteiler', '1', 'vor dem Behälter, regelt mit dem Druckbegrenzungsventil den Wasserstand')}` : ''}
    <div class="kv"><span>Straßenquerungen<small>je Leitung ein Satz Schlauchbrücken${m.bridges ? `: ${pl(m.bridges, 'Satz', 'Sätze')}` : ''}</small></span>${editable() ? `<span class="step"><button data-b="-1" aria-label="Weniger">−</button><b>${R.opt.bridges}</b><button data-b="1" aria-label="Mehr">+</button></span>` : `<b>${R.opt.bridges}</b>`}</div>
    ${row('Wasser in der Leitung', num(m.water) + ' l', 'zum Füllen der ganzen Strecke')}
    ${crew.loadHTML(m)}
    <h3>Pumpenstandorte</h3><table><tr><th>Pumpe</th><th>Meter</th><th>Eingang</th><th>Ausgang</th></tr>
    ${K.res.pumps.map((p, k) => `<tr class="${p.bad ? 'red' : ''}"><td>${k + 1}</td><td>${num(K.m[p.i])}</td><td>${p.pin == null ? 'Entnahme' : de(p.pin) + ' bar'}</td><td>${de(p.pout)} bar</td></tr>`).join('')}
    <tr><td>${R.opt.open ? 'Behälter' : 'Einsatzstelle'}</td><td>${num(K.st.len)}</td><td>${de(K.res.end)} bar</td><td></td></tr></table>
    <h3>Leitungen im Vergleich</h3>${compare()}
    <p class="fine">Nach Merkblatt 5.008 der Staatlichen Feuerwehrschulen Bayerns, ${R.opt.open ? 'offene Schaltreihe mit Behälter vor der Einsatzstelle. Ein Eingangsdruck ist dort nicht nötig. Eingeplant sind ${de(C.TANK_MIN, 0)} bar Restdruck als Sicherheitspuffer, das ist ein eigener Wert und steht nicht im Merkblatt. Wasser gleichmäßig fördern und freien Auslauf vermeiden' : 'geschlossene Schaltreihe'}. ${K.res.qLine < 600 ? 'Unter 600 l/min je Leitung nennt das Merkblatt keinen Reibungswert, gerechnet wird mit dem Wert für 600 l/min. ' : ''}Planungshilfe ohne Gewähr, maßgeblich sind die Manometer vor Ort.</p>`;
}
function compare() {
  const v = [1, 2].map(lines => { const o = { ...R.opt, lines }, r = C.plan(K.h, o); return { lines, r, m: r.loss == null ? null : C.material(r, K.hoses, o) }; });
  return `<table class="cmp"><tr><th></th>${v.map(x => `<th class="${x.lines === R.opt.lines ? 'on' : ''}">${x.lines === 1 ? 'Einfach' : 'Doppelt'}</th>`).join('')}</tr>
    <tr><td>Pumpen</td>${v.map(x => `<td>${x.m ? num(x.m.pumps) : 'nicht möglich'}</td>`).join('')}</tr><tr><td>B-Schläuche</td>${v.map(x => `<td>${x.m ? num(x.m.hoses) : ''}</td>`).join('')}</tr>
    <tr><td>Druck am Ende</td>${v.map(x => `<td>${x.m ? de(x.r.end) + ' bar' : ''}</td>`).join('')}</tr>
    ${editable() ? `<tr><td></td>${v.map(x => `<td>${x.lines === R.opt.lines ? 'gewählt' : x.m ? `<button class="btn small" data-l="${x.lines}">Wählen</button>` : ''}</td>`).join('')}</tr>` : ''}</table>`;
}
$('#teamPane').addEventListener('click', crew.teamClick);
$('#matPane').addEventListener('click', e => {
  if (e.target.closest('[data-load]')) return crew.teamClick(e);
  const b = e.target.closest('[data-b]')?.dataset.b, l = e.target.closest('[data-l]')?.dataset.l;
  if (b) { R.opt.bridges = clamp(R.opt.bridges + +b, 0, 50); changed({ keepPumps: true }); }
  if (l) { R.opt.lines = +l; changed(); }
});
let dragP = false;
const scrub = e => { const s = $('#svgBox svg'); if (!s || !K?.m) return; const b = s.getBoundingClientRect(), i = indexAt(K, b.width, e.clientX - b.left); if (i === cur) return; cur = i; renderSide(); drawRoute(); };
$('#profPane').addEventListener('pointerdown', e => { if (e.target.closest('#svgBox')) { dragP = true; scrub(e); } });
window.addEventListener('pointermove', e => { if (dragP) scrub(e); });
for (const n of ['pointerup', 'pointercancel']) window.addEventListener(n, () => { dragP = false; });

$('#sum').addEventListener('click', () => { if (editable()) optDlg(); });
function optDlg() {
  const o = { ...R.opt }, st = { dz: R.dz };
  const body = document.createElement('form'); body.className = 'form'; body.onsubmit = e => e.preventDefault();
  const seg = (name, vals, v) => `<div class="seg" data-n="${name}">${vals.map(([x, t]) => `<button type="button" data-v="${x}" class="${String(x) === String(v) ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  const draw = () => {
    body.innerHTML = `<label>Wassermenge in l/min</label>${seg('q', C.FLOWS.map(q => [q, num(q)]), o.q)}
      ${o.q > C.PUMP_Q ? '<p class="fine">Über 1.000 l/min: zwei PFPN 10-1000 je Standort.</p>' : ''}
      <label>Leitung</label>${seg('lines', [[1, 'Einfach'], [2, 'Doppelt']], o.lines)}
      ${o.lines === 1 && o.q > C.LINE_MAX ? '<div class="note bad">Für eine einfache B-Leitung zu viel Wasser.</div>' : o.lines === 1 && o.q > C.ONE_LINE_MAX ? '<div class="note">Über 1.000 l/min empfiehlt das Merkblatt zwei Leitungen.</div>' : ''}
      <label>Ausgangsdruck der Pumpen</label>${seg('pout', [[10, '10 bar'], [8, '8 bar (ältere Pumpen)']], o.pout)}
      <label>Behälter vor der Einsatzstelle</label>${seg('open', [[0, 'Ohne'], [1, 'Mit Behälter']], o.open)}
      ${o.open ? `<div class="kv"><span>Inhalt des Behälters<small>überbrückt etwa ${de(C.bufferMin(o))} Minuten</small></span><span class="step vol"><button type="button" data-vol="-1000" aria-label="Weniger">−</button><b>${num(o.vol)} l</b><button type="button" data-vol="1000" aria-label="Mehr">+</button></span></div>` : ''}
      <label>Zuschlag für Bögen und Umwege</label>${seg('extra', [[0, 'Keiner'], [5, '5 %'], [10, '10 %']], o.extra)}
      <label>Höhen</label>${seg('hm', [['auto', 'Aus Höhendaten'], ['hand', 'Von Hand']], st.dz == null ? 'auto' : 'hand')}
      ${st.dz == null ? '' : `<label class="in">Höhenunterschied in m (Gefälle mit Minus)<input class="input" name="dz" type="text" inputmode="text" value="${String(st.dz).replace('.', ',')}"></label><p class="fine">Wird gleichmäßig verteilt. Kuppen und Senken dazwischen fehlen dann in der Rechnung.</p>`}`;
  };
  const readDz = () => { const i = body.elements.dz; if (i) { const v = parseFloat(i.value.replace(',', '.').replace('−', '-')); st.dz = isFinite(v) ? clamp(v, -500, 500) : st.dz; } };
  body.addEventListener('click', e => {
    const s = e.target.closest('[data-vol]'); if (s) { readDz(); o.vol = clamp(o.vol + +s.dataset.vol, 1000, 50000); return draw(); }
    const b = e.target.closest('[data-v]'); if (!b) return; readDz();
    const n = b.parentElement.dataset.n, v = b.dataset.v;
    if (n === 'hm') st.dz = v === 'hand' ? st.dz ?? 0 : null; else o[n] = +v;
    if (n === 'q') o.lines = C.linesFor(o.q);
    draw();
  });
  draw();
  sheet({ title: 'Werte der Strecke', body, buttons: [{ label: 'Abbrechen' }, { label: 'Übernehmen', cls: 'primary', onClick: () => { readDz(); const same = st.dz === R.dz && ['q', 'lines', 'pout', 'extra'].every(k => o[k] === R.opt[k]); R.opt = o; R.dz = st.dz; changed({ keepPumps: same }); } }] });
}

// ================================================================= Menü
$('#backBtn').addEventListener('click', () => { if (R && !R.way.length && editable() && !free.interrupted(R)) cloud.remove(R); home(); });
async function rename() { if (!editable()) return; const v = await promptDlg('Name der Strecke', R.name); if (v) { R.name = v.slice(0, 80); cloud.save(R); renderAll(); } }
$('#rTitle').addEventListener('click', rename);
$('#menuBtn').addEventListener('click', () => {
  const a = cloud.net.active, ed = editable(), member = cloud.unit()?.role !== 'guest';
  const s = sheet({ title: R.name, body: [
    ed && ['name', 'Umbenennen'], ed && R.pts.length > 1 && ['rev', 'Richtung umkehren'], ed && R.way.some((w, i) => i && w.s) && ['road', 'Ganze Strecke an Straßen ausrichten'], ed && R.fixed && ['auto', 'Pumpen automatisch setzen'],
    a && member && R.room !== a.room && ['copy', `In den Einsatz „${a.title}“ übernehmen`], R.pts.length > 1 && ['share', 'Als Datei teilen'], ed && ['del', 'Strecke löschen', 'danger'],
  ].filter(Boolean).map(([k, t, c]) => `<button class="list ${c || ''}" data-m="${k}">${esc(t)}</button>`).join('') || '<p>Gäste können die Strecke nur ansehen.</p>' });
  s.body.onclick = async e => {
    const m = e.target.closest('[data-m]')?.dataset.m; if (!m) return; s.close();
    if (m === 'name') rename();
    if (m === 'share') crew.shareRoute(R);
    if (m === 'rev') { const w = R.way; R.way = w.map((_, i) => ({ p: w[w.length - 1 - i].p, ...(i && w[w.length - i].s ? { s: 1 } : {}) })); if (R.dz != null) R.dz = -R.dz; delete R.lay; cloud.clearHands(R); reroute(); }
    if (m === 'road') { for (const w of R.way) delete w.s; reroute(); }
    if (m === 'auto') { R.fixed = null; changed({ keepPumps: true }); }
    if (m === 'copy') { const { name, pts, way, veh, lay: ord, opt, fixed, dz, calc } = JSON.parse(JSON.stringify(R)); const n = cloud.create({ name, pts, way, veh, lay: ord, opt, fixed, dz, calc, ea: 1, room: a.room, einsatz: a.title }); crew.queueForces(n); openRoute(n); toast('In den Einsatz übernommen'); }
    if (m === 'del' && await delRoute(R)) home();
  };
});
let rz; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (R) { map.invalidateSize(); renderSide(); } }, 150); });

function back() { if (R) { document.body.dataset.screen = 'route'; map.invalidateSize(); renderAll(); } else home(); }
$('#pumpBack').addEventListener('click', back);
crew.initCrew({ route: () => R, editable, ui, saveUi, home, back, render: () => (document.body.dataset.screen === 'pump' ? crew.renderPump() : R ? renderAll() : renderHome()) });
const addBase = m => { const l = (BASES[ui.base] || BASES.hybrid).layers; for (const [url, z, , cors = true] of l) L.tileLayer(url, { maxNativeZoom: z, maxZoom: 21, crossOrigin: cors ? 'anonymous' : undefined }).addTo(m); return [...new Set(l.map(x => x[2]).filter(Boolean))].join(', ').replace(/<[^>]+>/g, ''); };
free.initFree({ addBase, left: r => (cloud.vehicleMode() ? openMap() : r ? openRoute(r) : home()), calc: calcSaved, ui, saveUi, saved: async r => { await calcSaved(r); if (cloud.canEdit(r)) { openRoute(r); setTab('prof'); toast('Als Strecke gespeichert'); } else { home(); toast(cloud.unit()?.role === 'guest' ? 'Auf diesem Gerät gespeichert' : 'Gespeichert, die Leitung sieht die Strecke', 4000); } } });
lay.initLay({ addBase, home, back, ui, saveUi, canMark: crew.canMark, order: crew.ownOrder, loads: crew.loads, toggle: crew.toggle, report: crew.report, unreport: crew.unreport, isReported: crew.isReported });
// Rückweg nur, wenn der Führungsassistent hierher geführt hat (die einzeln installierte App liegt woanders)
try { $('#faBtn').hidden = window.sessionStorage.getItem('lk:vonFA') !== '1'; } catch {}
renderHome(); cloud.sync();
if ('serviceWorker' in navigator && location.protocol === 'https:' || location.hostname === 'localhost') navigator.serviceWorker?.register('sw.js').catch(() => {});
