/* global L */
import { drawAfs } from './afs.js';
import { drawUebung, uebStandort, stempel } from './uebung.js';
import { initFoerder, drawFoerder, foerderCount } from './foerder.js';
import { S, commit, snapshot, persist, emit, undo, prefs, savePrefs, locked, refuse, hooks } from './state.js';
import { SYMBOLS, CATEGORIES, symbolSVG, symbolById } from './symbols.js';
import { sectionsOf, editSection, unplacedForces, linkForce, forceSym, forceLabel, STATUS, BR_SYM, brOf, brSections, brUnits, brForObj, moveToBR, leaveBR, dropBRForObj, stText,
  isLeader, leadersOn, carrierOf, canCarry, attachLeader, detachLeader, forceFromSym, isVehicleObj, areaSecAt, secFromArea, setAreaSection, unassigned, othersInArea, moveToSection, placeOrder } from './kraefte.js';
import { addEntry, editEntry, removeEntry } from './tagebuch.js';
import { windBadge } from './wetter.js';
import { plans, objCardHTML, bindObjCard, openViewer, isGas, gasPlanFor, gasOverlay, gasLayerState } from './plaene.js';
import { loadFleet, symForType } from './fahrzeuge.js';
import { BASES } from './karten.js';
import { ICON } from './icons.js';
import { kreis, laenge, flaeche, fmtStrecke, fmtFlaeche, leseRadius } from './messen.js';
import { barHTML, withKeys, swatch, BARRIER, openHere, mapGestures } from './kartenmenu.js';
import { attachGestures } from './gestures.js';
import * as HYD from './hydranten.js';
import { detectRoof } from './detect.js';
import { strokeToWalls, importOutline, outlineTarget } from './floormode.js';
import {
  $, $$, uid, esc, fmtTime, fmtDateTime, toLocalInput, rdp, sheet, promptDlg, confirmDlg, toast,
  shareOrDownload, loadImage, svgDataUrl, safeName, clamp,
  openNav,
} from './util.js';


export const COLORS = [
  ['#c8102e', 'Rot'], ['#0057b8', 'Blau'], ['#ffd500', 'Gelb'], ['#009640', 'Grün'],
  ['#ff7f00', 'Orange'], ['#7a1fa2', 'Violett'], ['#111111', 'Schwarz'], ['#ffffff', 'Weiß'],
];
const KIND_NAME = { arrow: 'Pfeil', line: 'Linie', barrier: 'Absperrung', area: 'Bereich', free: 'Skizze', text: 'Text' };
const kindName = o => (o.r ? 'Kreis' : KIND_NAME[o.kind] || o.kind);
const WEIGHT = { arrow: 6, line: 5, barrier: 7, free: 4, area: 3 };
const SYM_PX = { s: 34, m: 46, l: 64 };

let map, objLayer, baseLayers = [], locLayer, planLayer, hydLayer, afsLayer, uebLayer, foerderLayer, messLayer, imgLayer = null;
let inited = false, tool = 'select', placingSym = null, placingForce = null, placeQueue = [];
let ink = null, moving = null;   // ink: Farbe/Name dessen, was gerade gezeichnet wird; moving: Zeichen, das versetzt wird
let stroke = null;
let mess = [];   // Punkte der laufenden Messung, wird nicht gespeichert

const find = id => S.e.map.objects.find(o => o.id === id);
// Bei angezeigter Aufzeichnung (S.view) deren Stand, sonst die aktuelle Lage
const OBJ = () => S.view?.objects || S.e.map.objects;
// Beschriftung eines Bereichs: oben am Rand, damit Fahrzeuge in der Mitte sie nicht verdecken
function areaLabelAt(o) { const b = L.polygon(o.pts).getBounds(); return L.latLng(b.getNorth(), b.getCenter().lng); }
// Bereich, der einem Einsatzabschnitt zugeordnet ist: Farbe und Name des Abschnitts
function eff(o) {
  if (o.kind !== 'area' || !o.sec) return o;
  const s = sectionsOf(S.e).find(x => x.id === o.sec);
  return s ? { ...o, color: s.color, label: s.name + (o.label ? ' – ' + o.label : '') } : o;
}

// ---------------------------------------------------------------- Init
export function openMap() {
  if (!inited) init();
  const m = S.e.map;
  // Gespeicherten Ausschnitt VOR invalidateSize merken: das löst bei geänderter Fenstergröße ein moveend aus,
  // das sonst den Ausschnitt des vorigen Einsatzes in den neuen speichern würde
  const c0 = m.center ? [...m.center] : null, z0 = m.zoom;
  defaultView = false;
  skipSave = true;
  map.invalidateSize();   // Karte war evtl. ausgeblendet – sonst landet der Mittelpunkt versetzt
  m.center = c0; m.zoom = z0;
  skipSave = !c0 && !m.image && !m.objects.length;
  if (c0) { const c = c0, z = z0 ?? 17; map.setView(c, z, { animate: false }); setTimeout(() => { map.invalidateSize(); if (S.e?.map === m) map.setView(c, z, { animate: false }); }, 60); }
  else if (m.image) { map.invalidateSize(); map.fitBounds(m.image.bounds, { animate: false, padding: [10, 10] }); }
  else if (m.objects.length) {
    const b = L.latLngBounds(m.objects.flatMap(o => (o.ll ? [o.ll] : o.pts)));
    map.invalidateSize(); map.fitBounds(b, { animate: false, padding: [60, 60], maxZoom: 18 });
  }
  // Einsatz von einem anderen Gerät (z. B. iPhone) ohne eigenen Kartenausschnitt: zum Einsatzort aus dem Abgleich
  else if (S.e.ziel) { skipSave = false; map.invalidateSize(); map.setView(S.e.ziel, S.e.ueb ? 15 : 18, { animate: false }); }
  else { map.setView([51.16, 10.45], 6, { animate: false }); defaultView = true; }
  setBase(m.base || 'hybrid');
  if (imgLayer) { map.removeLayer(imgLayer); imgLayer = null; }
  drawGas();
  setTool('select');
  setTimeout(() => map.invalidateSize(), 50);
  render();
  preloadHyd(S.e.ziel || (S.e.map.center && (S.e.map.zoom ?? 0) >= 15 ? S.e.map.center : null));
  hydSoon();
}
// Steht die Karte noch auf der Deutschland-Übersicht und kommen Einsatzort/Zeichen erst danach per Abgleich an
// (Einsatz wurde auf einem anderen Gerät angelegt), jetzt dorthin springen – einmal je Einsatz.
let defaultView = false;
const locTried = new Set();
function ensurePlace() {
  if (!defaultView || !S.e || S.view || document.body.dataset.mode !== 'map' || S.e.map.center) return;
  const m = S.e.map;
  if (m.objects.length) { defaultView = false; skipSave = false; map.fitBounds(L.latLngBounds(m.objects.flatMap(o => (o.ll ? [o.ll] : o.pts))), { animate: false, padding: [60, 60], maxZoom: 18 }); }
  else if (S.e.ziel) { defaultView = false; skipSave = false; map.setView(S.e.ziel, S.e.ueb ? 15 : 18, { animate: false }); preloadHyd(S.e.ziel); }
  else if (S.e.ort && !locTried.has(S.e.id)) { defaultView = false; locateEinsatz(S.e.ort); }
}
export function resizeMap() { if (inited) map.invalidateSize(); }

function init() {
  inited = true;
  map = L.map('map', {
    zoomControl: false, zoomSnap: 0, zoomDelta: 0.5, wheelPxPerZoomLevel: 90,
    maxZoom: 21, minZoom: 3, tap: false, boxZoom: false,
  });
  map.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
  L.control.scale({ imperial: false, position: 'bottomright', maxWidth: 160 }).addTo(map);
  map.createPane('bgimg').style.zIndex = 250;
  objLayer = L.layerGroup().addTo(map);
  locLayer = L.layerGroup().addTo(map);
  planLayer = L.layerGroup().addTo(map);
  map.createPane('hyd').style.zIndex = 380;   // unter den eigenen Zeichen (markerPane 600)
  hydLayer = L.layerGroup().addTo(map);
  foerderLayer = L.layerGroup().addTo(map);
  initFoerder(() => { if (inited && !S.view) drawFoerder(L, foerderLayer); });
  afsLayer = L.layerGroup().addTo(map);
  uebLayer = L.layerGroup().addTo(map);
  messLayer = L.layerGroup().addTo(map);
  setInterval(() => { if (S.e?.ueb && ['map', 'present'].includes(document.body.dataset.mode)) drawUebung(L, uebLayer); }, 1000);
  window.addEventListener('lk:afs', () => { if (inited) drawAfs(L, afsLayer); });
  map.on('moveend', hydSoon);
  window.addEventListener('lk:plans', () => { if (S.e) render(); });
  window.addEventListener('lk:gaslayer', () => drawGas());
  window.addEventListener('lk:zu', () => setTool('select'));
  bindObjCard($('#planHint'));
  bindBRPanel();
  map.on('moveend', () => {
    if (!S.e || skipSave) return;
    // nur speichern, solange die Karte sichtbar ist (sonst könnte der Ausschnitt eines anderen Einsatzes hineinrutschen)
    if (!['map', 'present'].includes(document.body.dataset.mode) || document.body.dataset.screen !== 'editor') return;   // Übersicht Deutschland nicht als Einsatzort speichern
    const c = map.getCenter();
    S.e.map.center = [c.lat, c.lng]; S.e.map.zoom = map.getZoom();
    persist();
  });
  buildBar();
  buildControls();
  bindOverlay();
  buildLog();
}

let tileErrors = 0, tileNoticeShown = false;
function tileFail() {
  if (++tileErrors < 6 || tileNoticeShown) return;
  tileNoticeShown = true;
  toast('Kartenhintergrund nicht verfügbar (offline oder Vorschau). Zeichnen funktioniert trotzdem.', 5000);
}
function setBase(key) {
  if (!BASES[key]) key = 'hybrid';
  for (const l of baseLayers) map.removeLayer(l);
  baseLayers = BASES[key].layers.map((d, i) => L.tileLayer(d.url, {
    maxNativeZoom: d.maxNativeZoom, maxZoom: 21, attribution: d.attr, crossOrigin: d.cors ? 'anonymous' : undefined,
    keepBuffer: 4, zIndex: i,
  }).on('tileerror', tileFail).addTo(map));
  S.e.map.base = key;
}

// ---------------------------------------------------------------- Leiste unten
// Zustände: 'main' (Grundleiste), eine Unterauswahl aus MENU, 'tool' (es wird gerade gesetzt/gezeichnet), 'done' (eben gesetzt)
let bar = 'main', done = null, doneTimer = 0, here = null;
const RED = '#c8102e', BLUE = '#0057b8', ORANGE = '#ff7f00';
// Zeichnen nach Bedeutung: die Farbe kommt von selbst, ändern geht später durch Antippen
const DRAW = {
  gefahr: { kind: 'area', l: 'Gefahren\u00adbereich', color: RED, label: 'Gefahrenbereich', i: swatch(RED), hint: 'Gefahrenbereich mit dem Finger umfahren' },
  abschnitt: { kind: 'area', l: 'Einsatz\u00adabschnitt', color: BLUE, sec: true, i: swatch(BLUE), hint: 'Einsatzabschnitt mit dem Finger umfahren' },
  bereich: { kind: 'area', l: 'Anderer Bereich', color: ORANGE, i: swatch(ORANGE), hint: 'Bereich mit dem Finger umfahren' },
  sperre: { kind: 'barrier', l: 'Ab\u00adsperrung', color: RED, i: BARRIER, hint: 'Absperrung mit dem Finger ziehen' },
  gebaeude: { kind: 'building', l: 'Gebäude', i: ICON.wall, hint: 'Gebäude mit dem Finger umfahren' },
  angriff: { kind: 'arrow', l: 'Angriffs\u00adweg', color: RED, hint: 'Angriffsweg mit dem Finger ziehen' },
  anfahrt: { kind: 'arrow', l: 'Anfahrts\u00adweg', color: BLUE, hint: 'Anfahrtsweg mit dem Finger ziehen' },
  schlauch: { kind: 'line', l: 'Schlauch\u00adleitung', color: BLUE, hint: 'Schlauchleitung mit dem Finger ziehen' },
  kreis: { kind: 'circle', l: 'Kreis mit Radius', color: RED, i: '<i class="kb-sw rund" style="--c:' + RED + '"></i>' },
  frei: { kind: 'free', l: 'Freihand', i: ICON.free, hint: 'Freihand zeichnen' },
};
const tint = (svg, c) => svg.replace('<svg ', `<svg style="color:${c}" `);
DRAW.angriff.i = tint(ICON.arrow, RED); DRAW.anfahrt.i = tint(ICON.arrow, BLUE); DRAW.schlauch.i = tint(ICON.line, BLUE);
const dr = k => ({ a: 'd:' + k, l: DRAW[k].l, i: DRAW[k].i });
const sy = (id, l) => ({ a: 's:' + id, l, i: symbolSVG(id) });
// Knöpfe je Auswahl. 'here' und 'zeichen' gibt es nur beim Gedrückthalten der Karte
function menu(name) {
  const n = unplacedForces().length, rad = !!prefs.rad;
  const kr = { a: 'kr', l: 'Kräfte', i: symbolSVG('fw-hlf'), n }, weg = { a: 'm:weg', l: 'Weg / Linie', i: ICON.arrow }, area = { a: 'm:bereich', l: 'Bereich', i: ICON.area };
  const search = { a: 'search', l: 'Adresse suchen', i: ICON.search }, nav = { a: 'nav', l: 'Navi\u00adgation', i: ICON.nav };
  if (name === 'bereich') return [dr('gefahr'), ...(secsOn() ? [dr('abschnitt')] : []), dr('bereich'), dr('kreis'), dr('sperre'), dr('gebaeude')];
  if (name === 'weg') return [dr('angriff'), dr('anfahrt'), dr('schlauch'), dr('frei')];
  if (name === 'mehr') return [{ a: 'text', l: 'Text', i: ICON.text }, { a: 'mess', l: 'Messen', i: ICON.ruler }, search, nav, { a: 'park', l: 'Fahrzeug abstellen', i: ICON.park }];
  if (name === 'zeichen') return [sy('el', 'Einsatz\u00adleitung'), sy(BR_SYM, 'Bereit\u00adstellung'), sy('brand', 'Brand'), sy('schadenstelle', 'Schadensort'), sy('hydrant-u', 'Hydrant'), { a: 'pal', l: 'Alle Zeichen', i: ICON.more }];
  if (name === 'here') return rad
    ? [kr, { a: 'm:zeichen', l: 'Zeichen', i: ICON.symbol }, area, weg, dr('sperre'), { a: 'm:mehr', l: 'Mehr', i: ICON.more }]
    : [{ ...kr, l: 'Fahrzeug' }, sy('el', 'Einsatz\u00adleitung'), sy(BR_SYM, 'Bereit\u00adstellung'), sy('brand', 'Brand'), area, dr('sperre'), weg, { a: 'pal', l: 'Alle Zeichen', i: ICON.symbol }];
  if (locked()) return [search, nav];
  return [kr, { a: 'pal', l: 'Zeichen', i: ICON.symbol }, area, weg, { a: 'm:mehr', l: 'Mehr', i: ICON.more }];
}
const CANCEL = { a: 'x', l: 'Ab\u00adbrechen', cls: 'leer' };
function barList() {
  if (locked()) return menu('main');
  if (bar === 'tool') {
    if (tool === 'free') return [...[RED, BLUE, '#ffd500', '#111111'].map((c, i) => ({ a: 'c:' + c, c, l: ['Rot', 'Blau', 'Gelb', 'Schwarz'][i], cls: 'farbe' + (prefs.color === c ? ' on' : '') })), { a: 'x', l: 'Fertig', cls: 'voll' }];
    if (tool === 'measure') return [{ a: 'mzur', l: 'Punkt zurück', i: ICON.undo, cls: mess.length ? '' : 'aus' }, { a: 'mneu', l: 'Neu messen', i: ICON.ruler, cls: mess.length ? '' : 'aus' }, { a: 'x', l: 'Fertig', cls: 'voll' }];
    return [...(placeQueue.length ? [{ a: 'skip', l: 'Über\u00adspringen' }] : []),
      ...(tool === 'building' ? [{ a: 'auto', l: `Dach erkennen: ${prefs.autoDetect !== false ? 'an' : 'aus'}`, cls: prefs.autoDetect !== false ? 'on' : '' }] : []), CANCEL];
  }
  if (bar === 'done' && done) return [{ a: 'undo', l: 'Rück\u00adgängig', i: ICON.undo }, find(done.id)?.ll || find(done.id)?.r ? { a: 'move', l: 'Ver\u00adschieben', i: ICON.hand } : { a: 'edit', l: 'Ändern', i: ICON.free },
    ...(done.again ? [{ a: 'again', l: 'Noch einmal', i: ICON.plus }] : []), { a: 'x', l: 'Fertig', cls: 'voll' }];
  return bar === 'main' || bar === 'done' ? menu('main') : [...menu(bar), CANCEL];
}
// Tasten für PC und iPad mit Tastatur: Buchstaben für die Grundleiste, Ziffern für alles, was gerade zur Auswahl steht
const KEYS = { kr: 'K', pal: 'Z', 'm:bereich': 'B', 'm:weg': 'W', 'm:mehr': 'M' };
const isMain = () => locked() || bar === 'main';
const barKeys = () => (isMain() ? barList().map(b => ({ ...b, k: KEYS[b.a] || (b.a === 'search' ? 'F' : '') })) : withKeys(barList()));
const LETTERS = Object.fromEntries(Object.entries(KEYS).map(([a, k]) => [k.toLowerCase(), a]));
function onKey(e) {
  if (document.body.dataset.screen !== 'editor' || document.body.dataset.mode !== 'map' || document.querySelector('.plan-viewer, .fe2-over:not([hidden])')) return;
  const k = e.key, wraps = $$('#sheets .sheet-wrap.open'), typing = e.target.closest?.('input, textarea, select, [contenteditable]');
  if (k === 'Escape' && wraps.length) { e.preventDefault(); return wraps[wraps.length - 1].querySelector('.close').click(); }
  if (k === 'Escape' && typing) return e.target.blur();
  if (wraps.length || typing || e.altKey || (e.repeat && !e.ctrlKey && !e.metaKey)) return;
  const used = () => { e.preventDefault(); document.body.classList.add('tasten'); };   // ab jetzt Tasten auf den Knöpfen zeigen (iPad mit Tastatur)
  const low = k.toLowerCase();
  if (e.ctrlKey || e.metaKey) {
    if (low !== 'z' && low !== 'y') return;
    used(); here?.close();
    return $(low === 'y' || e.shiftKey ? '#redoBtn' : '#undoBtn').click();
  }
  if (here) { if (k === 'Escape' || /^[1-9]$/.test(k)) { used(); here.key(k); } return; }
  if (k === 'Escape') { used(); return isMain() ? undefined : act('x'); }
  if (/^[1-9]$/.test(k)) { const b = !isMain() && barList()[k - 1]; if (b) { used(); act(b.a); } return; }
  if (low === 't') { used(); return toggleLog(); }
  if (low !== 'f' && !LETTERS[low]) return;
  used();
  if (!isMain()) act('x');   // laufendes Werkzeug beenden, dann das neue
  act(low === 'f' ? 'search' : LETTERS[low]);
}
function toggleLog() { document.body.classList.toggle('log-open'); setTimeout(() => map.invalidateSize(), 260); }
let barHtml = '';
function renderBar() {
  if (!inited || !S.e) return;
  if (bar === 'done' && !find(done?.id)) { bar = 'main'; done = null; }
  const h = barHTML(barKeys());
  if (h !== barHtml) $('#mapTools').innerHTML = barHtml = h;   // nur bei Änderung, sonst ginge ein Tippen während eines Abgleichs verloren
  const chip = $('#mapChip'), t = bar === 'tool' ? toolHint() : bar === 'done' ? `✓ ${esc(done.text)}` : bar === 'main' ? '' : 'Was willst du einzeichnen?';
  if (chip.innerHTML !== t) chip.innerHTML = t;
  chip.classList.toggle('hidden', !t || bar === 'mehr');
}
function setBar(b) { bar = b; if (b !== 'done') { done = null; clearTimeout(doneTimer); } renderBar(); }
function toolHint() {
  if (tool === 'symbol' && placingSym) {
    const f = placingForce && S.e.forces.find(x => x.id === placingForce);
    return `<span class="chip-sym">${symbolSVG(placingSym, f ? { text: f.typ } : {})}</span> ${esc(f ? forceLabel(f) : symbolById(placingSym).name)}: auf die Karte tippen${placeQueue.length ? ` <span class="chip-more">noch ${placeQueue.length}</span>` : ''}`;
  }
  if (moving) return 'Auf die neue Stelle tippen';
  if (tool === 'measure') return mess.length < 2 ? (mess.length ? 'Nächsten Punkt antippen' : 'Punkte antippen oder die Strecke mit dem Finger ziehen')
    : `Strecke <b>${fmtStrecke(laenge(mess))}</b>${mess.length > 2 ? ` · Fläche <b>${fmtFlaeche(flaeche(mess))}</b>` : ''}`;
  return tool === 'text' ? 'Auf die Karte tippen, um Text zu setzen' : esc(ink?.hint || '');
}
// Eben gesetzt: kurz anbieten, was man damit meist noch will. Verschwindet von selbst, sobald man weiterarbeitet
function showDone(id, text, again = null, moved = false) {
  if (!find(id)) return;
  done = { id, text, again, moved }; setBar('done');
  clearTimeout(doneTimer); doneTimer = setTimeout(() => { if (bar === 'done') setBar('main'); }, 8000);
}
function buildBar() {
  document.addEventListener('keydown', onKey);
  $('#mapTools').addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (a) act(a); });
  map.on('dragstart zoomstart click', () => { if (bar === 'done') setBar('main'); });
  mapGestures($('#mapView .map-wrap'), {
    canHold: () => tool === 'select' && !here && !presenting() && !S.view && !locked(),
    onHold(x, y, held) {
      const ll = map.containerPointToLatLng(L.point(x, y));
      map.dragging.disable(); setBar('main');
      here = openHere({ wrap: $('#mapView .map-wrap'), x, y, held, rad: !!prefs.rad, menus: menu, pick: a => act(a, ll), onClose() { here = null; map.dragging.enable(); } });
    },
    onTwoTap() {
      if (here || presenting() || S.view || locked()) return;
      if (bar === 'done') return act('undo');
      toast(undo() ? 'Rückgängig gemacht' : 'Nichts rückgängig zu machen');
    },
  });
}
// at: Kartenposition, wenn die Aktion beim Gedrückthalten gewählt wurde – Zeichen landen dann direkt dort
function act(a, at = null) {
  const v = a.slice(2);
  if (a === 'search') { setBar('main'); return searchDlg(); }
  if (a === 'nav') { setBar('main'); return navDlg(); }
  if (refuse()) return;
  if (a.startsWith('m:')) return setBar(v);
  if (a === 'd:kreis') return kreisDlg(at);
  if (a.startsWith('d:')) return startDraw(v);
  if (a.startsWith('s:')) return at ? placeSym(v, at) : startSym(v);
  if (a.startsWith('c:')) { prefs.color = v; savePrefs(); return renderBar(); }
  if (a === 'kr' || a === 'pal') return openMapPalette(a === 'kr', at);
  if (a === 'text') return at ? textAt(at) : setTool('text');
  if (a === 'park') { setBar('main'); return parkVehicle(); }
  if (a === 'mess') { placeQueue = []; setTool('measure'); if (at) messPunkte([llArr(at)]); return; }
  if (a === 'mzur') { mess.pop(); return zeigMess(); }
  if (a === 'mneu') { mess = []; return zeigMess(); }
  if (a === 'skip') return nextForce();
  if (a === 'auto') { prefs.autoDetect = prefs.autoDetect === false; savePrefs(); return renderBar(); }
  if (a === 'x') { placeQueue = []; return setTool('select'); }
  const d = done; if (!d) return;
  if (a === 'undo') { let n = 0; do undo(); while (!d.moved && find(d.id) && ++n < 4); setBar('main'); toast('Rückgängig gemacht'); }
  if (a === 'move') { setTool('symbol', { moving: d }); }
  if (a === 'edit') { setBar('main'); editObj(d.id); }
  if (a === 'again') d.again();
}
function startDraw(k) { placeQueue = []; setTool(DRAW[k].kind, { ink: { ...DRAW[k], k } }); }
// Kreis mit festem Radius, z. B. Absperrgrenze: erst der Radius, dann die Mitte. Gespeichert als Bereich mit Mitte c und Radius r
const RADIEN = [25, 50, 100, 200, 300, 500, 1000];
function kreisDlg(at) {
  setBar('main');
  const body = document.createElement('div'), los = r => { sh.close(); if (at) setzeKreis(at, r); else startKreis(r); };
  body.innerHTML = `<div class="radien">${RADIEN.map(r => `<button type="button" class="btn" data-r="${r}">${fmtStrecke(r)}</button>`).join('')}</div>
    <label class="form">Anderer Radius in Metern<input class="input" name="r" inputmode="numeric" autocomplete="off" placeholder="z. B. 150"></label>`;
  const sh = sheet({ title: 'Welcher Radius?', body, edit: true, buttons: [{ label: 'Abbrechen' }, { label: 'Übernehmen', cls: 'primary', onClick: () => {
    const r = leseRadius(body.querySelector('input').value);
    if (!r) { toast('Bitte einen Radius wählen oder in Metern eintragen', 3500); return false; }
    los(r);
  } }] });
  body.addEventListener('click', ev => { const r = ev.target.closest('[data-r]')?.dataset.r; if (r) los(+r); });
}
function startKreis(r) { placeQueue = []; setTool('circle', { ink: { r, hint: `Kreis ${fmtStrecke(r)}: auf die Mitte tippen` } }); }
const kreisName = r => `Radius ${fmtStrecke(r)}`;
function setzeKreis(ll, r) {
  const c = llArr(ll), id = addObj({ kind: 'area', c, r, pts: kreis(c, r), color: RED, label: kreisName(r) });
  if (!id) return;
  // Passt der Kreis nicht ins Bild, herauszoomen, sonst sieht man nur eine rote Fläche
  const b = L.latLngBounds(find(id).pts); if (!map.getBounds().contains(b)) map.fitBounds(b, { padding: [40, 110] });
  showDone(id, `Kreis mit ${fmtStrecke(r)} Radius gesetzt`, () => startKreis(r));
}
// Messen: nur auf diesem Tablet, verschwindet mit „Fertig“
function messPunkte(pts) { mess.push(...pts); zeigMess(); }
function zeigMess() {
  messLayer.clearLayers();
  if (tool === 'measure' && mess.length) {
    if (mess.length > 2) L.polygon(mess, { stroke: false, fillColor: '#ffd500', fillOpacity: 0.18, interactive: false }).addTo(messLayer);
    L.polyline(mess, { color: '#111', weight: 7, interactive: false }).addTo(messLayer);
    L.polyline(mess, { color: '#ffd500', weight: 4, interactive: false }).addTo(messLayer);
    for (const p of mess) L.circleMarker(p, { radius: 6, color: '#111', weight: 2, fillColor: '#ffd500', fillOpacity: 1, interactive: false }).addTo(messLayer);
  }
  renderBar();
}
function startSym(id) { placeQueue = []; placingForce = null; placingSym = id; setTool('symbol'); }
function placeSym(sym, ll) {
  const id = addObj({ kind: 'symbol', sym, ll: llArr(ll), size: prefs.symSize, label: '', text: '' });
  if (id) showDone(id, `${symbolById(sym).name} gesetzt`, () => startSym(sym));
}
function textAt(ll) {
  promptDlg('Text auf der Karte', '', 'z. B. Abschnitt Nord').then(t => {
    const id = t && addObj({ kind: 'text', ll: llArr(ll), label: t, color: prefs.color, size: 'm' });
    if (id) showDone(id, 'Text gesetzt');
  });
}
// Zeichen-Menü der Lagekarte. nurKraefte: nur die alarmierten Kräfte, sonst alle taktischen Zeichen
function openMapPalette(nurKraefte = false, at = null) {
  if (refuse()) return;
  setTool('select');
  openPalette(id => (at ? placeSym(id, at) : startSym(id)), {
    only: nurKraefte ? 'kr' : 'zeichen',
    forces: {
      at,
      place(ids) {
        if (at) { placeForceAt(ids[0], at); return forceDone(ids[0]); }
        placeQueue = ids.slice(1); startForce(ids[0]);
      },
      target(item, x, y) { const ll = clientToLL(x, y); return ll ? dropTargetAt(ll, { clientX: x, clientY: y }, item) : null; },
      drop: dropFromPalette,
      show(oid) {
        const o = find(oid); if (!o) return;
        map.flyTo(o.ll, Math.max(map.getZoom(), 18), { duration: 0.6 });
        toast('Schon auf der Karte – zum Verschieben das Zeichen ziehen');
      },
    },
  });
}
function forceDone(fid) { const f = S.e.forces.find(x => x.id === fid); if (f?.obj) showDone(f.obj, `${forceLabel(f)} gesetzt`); }
// Bildschirmpunkt -> Kartenposition (null außerhalb der Karte)
function clientToLL(x, y) {
  const r = $('#map').getBoundingClientRect();
  if (x < r.left || x > r.right || y < r.top || y > r.bottom) return null;
  return map.containerPointToLatLng(L.point(x - r.left, y - r.top));
}
// Aus dem Zeichen-Menü auf die Karte gezogen. true = erledigt (Menü schließt), false = Menü wieder einblenden
function dropFromPalette(item, x, y, hot) {
  if (refuse()) return true;
  const ll = clientToLL(x, y); if (!ll) return false;
  const t = hot || dropTargetAt(ll, { clientX: x, clientY: y }, item);
  setTool('select');
  if (item.fid) {
    const f = S.e.forces.find(z => z.id === item.fid); if (!f) return false;
    if (t) { dropForceOn(f.id, t); return true; }
    const o = f.obj && find(f.obj);
    if (o) { commit(() => { o.ll = llArr(ll); }); return true; }   // schon auf der Karte: verschieben
    placeForceAt(f.id, ll); forceDone(f.id); return true;
  }
  const sym = item.sym; if (!sym) return false;
  if (!t) { placeSym(sym, ll); return true; }
  // Neues Fahrzeug / neue Person ohne Kartenzeichen: direkt in den Bereitstellungsraum bzw. auf das Fahrzeug
  let nf = null;
  commit(e => {
    if (t.sid) {
      nf = forceFromSym(e, sym, { status: 'bereit', sec: t.sid, ankunft: Date.now() });
      e.log.push({ id: uid(), t: Date.now(), text: `${forceLabel(nf)} → ${brOf(e, t.sid)?.name || 'Bereitstellungsraum'}` });
    } else if (t.vid) { nf = forceFromSym(e, sym, { status: 'vorort', ankunft: Date.now() }); attachLeader(e, nf.id, t.vid); }
  });
  if (!nf) return true;
  const fid = nf.id, person = sym === 'fw-fk';
  promptDlg(person ? 'Führungskraft: Funktion und Name' : 'Funkrufname des Fahrzeugs', '', person ? 'z. B. KBM Müller' : 'z. B. Florian Taufkirchen 40/1').then(v => {
    v = (v || '').trim(); if (!v) return;
    commit(e => { const f = e.forces.find(z => z.id === fid); if (!f) return;
      if (person) { const m = v.match(/^(KBR|KBI|KBM|KDT|ÖEL|ZF|GF|VF)\b\.?\s*(.*)$/i); if (m) { f.typ = m[1].toUpperCase(); f.name = m[2] || m[1].toUpperCase(); } else f.name = v; }
      else f.name = v; });
  });
  return true;
}
function startForce(fid) {
  const f = S.e.forces.find(x => x.id === fid);
  if (!f || (f.obj && find(f.obj))) return nextForce();
  placingSym = forceSym(f); placingForce = fid; setTool('symbol');
}
function nextForce() {
  while (placeQueue.length) {
    const id = placeQueue.shift(), f = S.e.forces.find(x => x.id === id);
    if (f && !(f.obj && find(f.obj)) && f.status !== 'ab') return startForce(id);
  }
  endTool();
}

function setTool(t, o = {}) {
  if (t !== 'select' && refuse()) t = 'select';
  tool = t; ink = o.ink || null; moving = o.moving || null;
  if (t !== 'symbol' || moving) { placingSym = null; placingForce = null; }
  $('#mapDraw').classList.toggle('active', t !== 'select');
  mess = []; messLayer.clearLayers();
  setBar(t === 'select' ? 'main' : 'tool');
  render();
}

// Nach dem Setzen zurück zu „Bewegen“. Ein versehentlicher Doppeltipp soll das neue Zeichen nicht gleich öffnen.
let placedAt = 0;
function endTool() { setTool('select'); placedAt = Date.now(); }
const justPlaced = () => !!here || Date.now() - placedAt < 500;

// ---------------------------------------------------------------- Palette
const FAVS = ['el', BR_SYM, 'schadenstelle', 'brand-entst', 'brand', 'brand-voll'];
const FAV_NAME = { schadenstelle: 'Schadensort', 'brand-entst': 'Brand (Entstehung)', brand: 'Brand', 'brand-voll': 'Vollbrand' };
// opt.forces (nur Lagekarte): Bereich „Alarmierte Kräfte“ – { place(ids), show(objId) }
export function openPalette(onPick, opt = {}) {
  const live = () => (opt.forces && S.e && !S.view ? (S.e.forces || []).filter(f => f.status !== 'ab') : []);
  const onMap = f => !!(f.obj && S.e.map.objects.some(o => o.id === f.obj));
  const parked = f => !!brOf(S.e, f.sec) || !!carrierOf(S.e, f);   // im Bereitstellungsraum oder auf einem Fahrzeug
  // Lagekarte: Reiter „Favoriten“ (häufige Zeichen + alarmierte Kräfte) steht vorn und ist Standard
  // opt.only 'kr': nur die alarmierten Kräfte; 'zeichen': Favoriten ohne Kräfte
  const fav = !!opt.forces && !!S.e && !S.view, onlyKr = opt.only === 'kr';
  const catList = fav ? [{ id: 'kr', name: onlyKr ? 'Kräfte' : '★ Favoriten' }, ...(onlyKr ? [] : CATEGORIES)] : CATEGORIES;
  let start = opt.cat || (fav ? 'kr' : prefs.lastCat || 'fzg');
  if (!catList.some(c => c.id === start)) start = 'fzg';
  const cats = catList.map(c => `<button class="seg-btn ${c.id === 'kr' ? 'seg-kr' : ''}" data-cat="${c.id}">${c.name}</button>`).join('');
  const body = document.createElement('div');
  body.innerHTML = `${onlyKr ? '' : `<div class="seg-row">${cats}</div>`}<div class="palette"></div>`;
  const pal = body.querySelector('.palette');
  const showForces = () => {
    const byRank = placeOrder(), list = live().map(f => ({ f, on: onMap(f) })).sort((a, b) => a.on - b.on || parked(a.f) - parked(b.f) || byRank(a.f, b.f));
    const n = list.filter(x => !x.on && !parked(x.f)).length;
    if (!onlyKr) { pal.innerHTML = FAVS.map(id => `<button class="pal-item" data-id="${id}">${symbolSVG(id)}<span>${esc(FAV_NAME[id] || symbolById(id).name)}</span></button>`).join(''); return; }
    pal.innerHTML = (list.length ? '' : `<p class="hint kr-hint">Noch keine Kräfte – sie kommen aus Alarmfax, FE2 oder der Kräfteübersicht.</p>`)
      + (n > 1 && !opt.forces.at ? `<button class="btn primary kr-all" data-all>Alle ${n} nacheinander platzieren</button>` : '')
      + list.map(({ f, on }) => `<button class="pal-item kr-item ${on ? 'placed' : ''}" data-f="${f.id}" title="${esc(forceLabel(f))}">
        ${symbolSVG(forceSym(f), { text: f.typ })}<span class="kr-name">${esc(f.name || f.typ || 'Einheit')}</span>
        ${f.name && f.typ ? `<small>${esc(f.typ)}</small>` : ''}
        <i class="kr-st" style="--c:${STATUS[f.status]?.color || '#8a8f98'}">${esc(STATUS[f.status]?.name || '')}</i>
        ${on ? '<em class="kr-ok">✓ auf Karte</em>' : brOf(S.e, f.sec) ? `<em class="kr-ok kr-br">im ${esc(brOf(S.e, f.sec).name.length > 14 ? 'BR' : brOf(S.e, f.sec).name)}</em>`
          : carrierOf(S.e, f) ? `<em class="kr-ok kr-at">auf ${esc((c => c.typ || c.name || 'Fahrzeug')(carrierOf(S.e, f)))}</em>` : ''}</button>`).join('')
      + (list.length ? `<p class="hint kr-hint">Antippen, dann auf die Karte tippen – oder direkt auf die Karte ziehen: auf ein Bereitstellungsraum-Zeichen bzw. die Bereitstellungs-Leiste, Führungskräfte auch auf ein Fahrzeug. Name und Typ bleiben mit Kräfteübersicht und Funkskizze verknüpft. Bereits platzierte Kräfte sind grün markiert – Antippen zeigt sie auf der Karte.</p>` : '');
  };
  const show = cat => {
    if (cat !== 'kr') { prefs.lastCat = cat; savePrefs(); }
    $$('.seg-btn', body).forEach(b => b.classList.toggle('on', b.dataset.cat === cat));
    pal.classList.toggle('kr-pal', cat === 'kr');
    if (cat === 'kr') return showForces();
    pal.innerHTML = SYMBOLS.filter(s => s.cat === cat).map(s => `<button class="pal-item" data-id="${s.id}">${symbolSVG(s.id)}<span>${esc(s.name)}</span></button>`).join('');
  };
  const sh = sheet({ title: onlyKr ? 'Alarmierte Kräfte' : fav ? 'Zeichen wählen' : 'Taktisches Zeichen wählen', body, wide: true });
  let drag = null, justDragged = false;
  body.addEventListener('click', e => {
    if (justDragged) { e.preventDefault(); e.stopPropagation(); return; }
    const c = e.target.closest('[data-cat]'); if (c) return show(c.dataset.cat);
    if (e.target.closest('[data-all]')) {
      const ids = live().filter(f => !onMap(f) && !parked(f)).sort(placeOrder()).map(f => f.id);
      if (ids.length) { sh.close(); opt.forces.place(ids); }
      return;
    }
    const fi = e.target.closest('[data-f]');
    if (fi) {
      const f = (S.e.forces || []).find(x => x.id === fi.dataset.f); if (!f) return;
      sh.close();
      return onMap(f) ? opt.forces.show(f.obj) : opt.forces.place([f.id]);
    }
    const it = e.target.closest('.pal-item[data-id]'); if (it) { sh.close(); onPick(it.dataset.id); }
  });
  // Lagekarte: Zeichen und Kräfte aus dem Menü direkt auf die Karte ziehen (Menü blendet sich beim Ziehen aus).
  // Finger: waagerecht ziehen oder kurz halten und ziehen (senkrecht scrollt die Liste); Stift und Maus sofort.
  if (opt.forces?.drop) {
    const hotOff = () => { drag?.hot?.el?.classList.remove('br-hot'); if (drag) drag.hot = null; };
    const begin = ev => {
      drag.on = true; clearTimeout(drag.timer);
      const g = document.createElement('div'); g.className = 'drag-ghost pal-ghost';
      g.innerHTML = drag.src.querySelector('svg')?.outerHTML + `<span>${esc(drag.src.querySelector('span')?.textContent || '')}</span>`;
      document.body.append(g); drag.ghost = g; drag.src.classList.add('dragging');
      sh.el.classList.add('drag-out');
      move(ev);
    };
    const move = ev => {
      drag.cx = ev.clientX; drag.cy = ev.clientY;
      drag.ghost.style.transform = `translate(${ev.clientX - 30}px, ${ev.clientY - 28}px)`;
      const t = opt.forces.target(drag.item, ev.clientX, ev.clientY);
      if (t?.key !== drag.hot?.key) { hotOff(); t?.el?.classList.add('br-hot'); drag.hot = t; }
    };
    const stop = (ev, cancel) => {
      if (!drag || ev.pointerId !== drag.id) return;
      const d = drag; drag = null; clearTimeout(d.timer);
      if (!d.on) return;
      d.ghost?.remove(); d.src.classList.remove('dragging'); d.hot?.el?.classList.remove('br-hot');
      justDragged = true; setTimeout(() => { justDragged = false; }, 50);
      const ok = !cancel && opt.forces.drop(d.item, ev.clientX ?? d.cx, ev.clientY ?? d.cy, d.hot);
      if (ok) sh.close(); else sh.el.classList.remove('drag-out');
    };
    // Während des Ziehens am Fenster lauschen: das Menü ist dann ausgeblendet (pointer-events: none)
    const onMove = ev => {
      if (!drag || ev.pointerId !== drag.id) return;
      if (drag.on) { ev.preventDefault(); return move(ev); }
      const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y, dist = Math.hypot(dx, dy);
      if (dist < 10) return;
      if (!drag.touch || drag.held || pal.classList.contains('no-scroll') || Math.abs(dx) > Math.abs(dy) * 1.3) begin(ev);
      else { clearTimeout(drag.timer); drag.src.classList.remove('lift'); drag = null; off(); }   // senkrecht: Liste scrollt
    };
    // iPad: Scrollen verhindern, solange gezogen wird bzw. das Zeichen „angehoben“ ist
    const onTouch = ev => { if (drag && (drag.on || drag.held)) ev.preventDefault(); };
    const onUp = ev => { drag?.src.classList.remove('lift'); stop(ev, false); if (!drag) off(); };
    const onCancel = ev => { drag?.src.classList.remove('lift'); stop(ev, true); if (!drag) off(); };
    const off = () => { removeEventListener('pointermove', onMove); removeEventListener('pointerup', onUp); removeEventListener('pointercancel', onCancel); removeEventListener('touchmove', onTouch); };
    body.addEventListener('pointerdown', ev => {
      const src = ev.target.closest('.pal-item[data-f], .pal-item[data-id]'); if (!src || ev.button > 0) return;
      const item = src.dataset.f ? { fid: src.dataset.f } : { sym: src.dataset.id };
      off();
      drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, src, item, on: false, hot: null, touch: ev.pointerType === 'touch', held: false };
      if (drag.touch) { const d = drag; d.timer = setTimeout(() => { if (drag === d) { d.held = true; d.src.classList.add('lift'); } }, 280); }
      addEventListener('pointermove', onMove, { passive: false }); addEventListener('pointerup', onUp); addEventListener('pointercancel', onCancel);
      addEventListener('touchmove', onTouch, { passive: false });
    });
  }
  show(start);
  // Passt das Menü ohne Scrollen, kann man in jede Richtung sofort ziehen (sonst: waagerecht oder kurz halten)
  if (opt.forces?.drop) {
    const fit = () => { const sb = sh.el.querySelector('.sheet-body'); pal.classList.toggle('no-scroll', !!sb && sb.scrollHeight <= sb.clientHeight + 2); };
    requestAnimationFrame(fit); body.addEventListener('click', () => requestAnimationFrame(fit));
  }
}

// ---------------------------------------------------------------- Zeichnen (Overlay)
const inkColor = () => ink?.color || prefs.color;
function bindOverlay() {
  const ov = $('#mapDraw');
  const svg = $('#mapPreview');
  let anchor = null, z0 = 0;
  const toLL = p => map.containerPointToLatLng(L.point(p[0], p[1]));
  attachGestures(ov, {
    penOnly: () => prefs.penOnly,
    onNavStart(c) { map.stop(); anchor = toLL(c); z0 = map.getZoom(); },
    onNav({ c, scale }) {
      const z = clamp(z0 + Math.log2(scale), map.getMinZoom(), map.getMaxZoom());
      const centerPx = map.project(anchor, z).subtract(L.point(c[0], c[1])).add(map.getSize().divideBy(2));
      map.setView(map.unproject(centerPx, z), z, { animate: false });
    },
    onWheel(p, e) { map.setZoomAround(L.point(p[0], p[1]), map.getZoom() - e.deltaY / 250, { animate: false }); },
    onStrokeStart(p) {
      stroke = [p];
      if (tool === 'building') {
        svg.innerHTML = `<polyline fill="rgba(255,255,255,.25)" stroke="#111" stroke-width="3" stroke-dasharray="6 4" stroke-linecap="round" stroke-linejoin="round"/>`;
      } else if (tool === 'measure') {
        svg.innerHTML = '<polyline fill="none" stroke="#ffd500" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>';
      } else if (['arrow', 'line', 'barrier', 'area', 'free'].includes(tool)) {
        svg.innerHTML = `<polyline fill="${tool === 'area' ? inkColor() + '33' : 'none'}" stroke="${inkColor()}" stroke-width="${WEIGHT[tool]}" stroke-linecap="round" stroke-linejoin="round" ${tool === 'barrier' ? 'stroke-dasharray="12 12"' : ''}/>`;
      }
    },
    onStrokeMove(p) {
      if (!stroke) return;
      stroke.push(p);
      const pl = svg.firstChild;
      if (pl) pl.setAttribute('points', stroke.map(q => q.join(',')).join(' '));
    },
    onStrokeCancel() { stroke = null; svg.innerHTML = ''; },
    onStrokeEnd(p, isTap) {
      const pts = stroke; stroke = null; svg.innerHTML = '';
      if (!pts) return;
      if (tool === 'symbol' && moving) {   // „Verschieben“: gesetztes Zeichen an die angetippte Stelle
        const m = moving, ll = llArr(toLL(pts[0])); endTool();
        if (!find(m.id)) return;
        commit(() => { const x = find(m.id); if (x.r) { x.c = ll; x.pts = kreis(ll, x.r); } else x.ll = ll; });
        return showDone(m.id, 'Verschoben', m.again, true);
      }
      if (tool === 'symbol' && placingSym && placingForce) {   // Einheit aus Kräfteübersicht/Funkskizze platzieren
        const fid = placingForce;
        placeForceAt(fid, toLL(pts[0]), placingSym, symbolById(placingSym));
        nextForce(); if (tool === 'select') forceDone(fid); return;
      }
      // Einmal gesetzt = fertig: zurück zu „Bewegen“, sonst landet beim nächsten Tippen (z. B. Karte schieben) das Zeichen noch einmal
      if (tool === 'symbol' && placingSym) {
        const sym = placingSym; endTool();
        return placeSym(sym, toLL(pts[0]));
      }
      if (tool === 'text') { endTool(); return textAt(toLL(pts[0])); }
      if (tool === 'circle') { const { r } = ink; endTool(); return setzeKreis(toLL(pts[0]), r); }
      if (tool === 'measure') return messPunkte((isTap || pts.length < 3 ? [pts[0]] : rdp(pts, 1.5)).map(q => llArr(toLL(q))));
      if (isTap || pts.length < 3) return;
      if (tool === 'building') return takeBuildingAuto(pts);
      const eps = tool === 'free' ? 1.5 : 4;
      let simp = rdp(pts, eps);
      if (tool === 'area' && simp.length < 3) return;
      if (simp.length < 2) return;
      const kind = tool, d = ink, color = inkColor();
      if (kind !== 'free') endTool();   // Freihand besteht oft aus mehreren Strichen und bleibt an
      const id = addObj({ kind, pts: simp.map(q => llArr(toLL(q))), color, label: d?.label || '' });
      if (!id || kind === 'free') return;
      showDone(id, `${d?.l || KIND_NAME[kind]} eingezeichnet`, d ? () => startDraw(d.k) : null);
      if (d?.sec) areaSecDlg(id);
    },
  });
}
// Einheit an Position setzen (Palette, Seitenleiste). Kommt sie aus dem Bereitstellungsraum, geht sie in den Einsatz;
// liegt der Ort in einem Bereich mit Einsatzabschnitt, wird sie diesem zugeordnet.
function placeForceAt(fid, latlng, sym, sd) {
  const f0 = S.e.forces.find(x => x.id === fid); if (!f0) return;
  sym ||= forceSym(f0); sd ||= symbolById(sym);
  const oid = uid(), ll = llArr(latlng);
  commit(e => {
    const f = e.forces.find(x => x.id === fid); if (!f) return;
    e.map.objects.push({ id: oid, t: Date.now(), kind: 'symbol', sym, ll, size: prefs.symSize, label: f.name || '', text: sd.editableText ? (f.typ || '') : '' });
    linkForce(fid, oid);
    if (f.at) detachLeader(e, f);   // Führungskraft steigt aus: behält den Abschnitt, außer sie steht in einem anderen Bereich
    if (brOf(e, f.sec)) leaveBR(e, f, areaSecAt(e, ll));
    else secFromArea(e, f, ll);   // Führungskraft oder noch nicht zugeordnete Einheit im Bereich eines Abschnitts
  });
}
// Einheit auf ein Ziel gezogen: Bereitstellungsraum (sid) oder Fahrzeug (vid, nur Führungskräfte)
function dropForceOn(fid, t) {
  const f = S.e.forces.find(x => x.id === fid); if (!f) return;
  if (t.sid) { moveToBR(fid, t.sid); return toast(`${forceLabel(f)} → ${brOf(S.e, t.sid)?.name || 'Bereitstellungsraum'}`); }
  if (t.vid) {
    const v = S.e.forces.find(x => x.id === t.vid); if (!v) return;
    commit(e => attachLeader(e, fid, t.vid));
    toast(`${forceLabel(f)} ist jetzt auf ${forceLabel(v)}${v.sec ? ' – ' + (v.sec === 'el' ? 'Einsatzleitung' : (S.e.sections.find(s => s.id === v.sec)?.name || 'Abschnitt')) : ''}`, 3500);
  }
}

// Lasso -> Dach im Luftbild erkennen -> Umriss
async function takeBuildingAuto(lasso) {
  if (prefs.autoDetect === false) return takeBuilding(lasso, true);
  const sz = map.getSize(), W = sz.x, H = sz.y;
  let res = null, x0 = 0, y0 = 0;
  try {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    const tiles = await renderTiles(W, H, 1);
    if (tiles) ctx.drawImage(tiles, 0, 0, W, H);
    const im = S.e.map.image;
    if (im) {
      const bi = await loadImage(im.src), b = L.latLngBounds(im.bounds);
      const p1 = map.latLngToContainerPoint(b.getNorthWest()), p2 = map.latLngToContainerPoint(b.getSouthEast());
      ctx.globalAlpha = im.opacity ?? 1; ctx.drawImage(bi, p1.x, p1.y, p2.x - p1.x, p2.y - p1.y); ctx.globalAlpha = 1;
    }
    if (tiles || im) {
      const xs = lasso.map(p => p[0]), ys = lasso.map(p => p[1]);
      x0 = Math.max(0, Math.floor(Math.min(...xs)) - 2); y0 = Math.max(0, Math.floor(Math.min(...ys)) - 2);
      const x1 = Math.min(W, Math.ceil(Math.max(...xs)) + 2), y1 = Math.min(H, Math.ceil(Math.max(...ys)) + 2);
      const w = x1 - x0, h = y1 - y0;
      const px = ctx.getImageData(x0, y0, w, h).data;
      const mc = document.createElement('canvas'); mc.width = w; mc.height = h;
      const mx = mc.getContext('2d'); mx.fillStyle = '#000'; mx.beginPath();
      lasso.forEach((p, i) => (i ? mx.lineTo(p[0] - x0, p[1] - y0) : mx.moveTo(p[0] - x0, p[1] - y0))); mx.closePath(); mx.fill();
      const ma = mx.getImageData(0, 0, w, h).data, inside = new Uint8Array(w * h);
      for (let i = 0; i < w * h; i++) inside[i] = ma[i * 4 + 3] > 127 ? 1 : 0;
      res = detectRoof(px, inside, w, h);
    }
  } catch (err) { console.warn('Erkennung fehlgeschlagen', err); }
  if (res) {
    toast('Gebäudeumriss im Luftbild erkannt');
    return takeBuilding(res.pts.map(p => [p[0] + x0, p[1] + y0]), true);
  }
  toast('Dach nicht sicher erkannt – Lasso-Umriss wird verwendet', 3500);
  takeBuilding(lasso, true);
}

// Gebäudeumriss aus dem Luftbild -> Außenwände im Grundriss
function takeBuilding(pts, auto = false) {
  const mpp = 40075016.686 * Math.cos(map.getCenter().lat * Math.PI / 180) / (256 * Math.pow(2, map.getZoom()));
  let m = pts.map(p => [p[0] * mpp, p[1] * mpp]);
  const total = m.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - m[i - 1][0], p[1] - m[i - 1][1]) : 0), 0);
  if (total < 4) return toast('Bitte das ganze Gebäude umfahren');
  if (Math.hypot(m[0][0] - m[m.length - 1][0], m[0][1] - m[m.length - 1][1]) < total * 0.25) m.push(m[0].slice());
  // Ausrichtung: längste Kante waagrecht legen (Drehung höchstens ±45°)
  // Hauptrichtung: Histogramm der Kantenwinkel (mod 90°), gewichtet nach Länge
  const simp = rdp(m, Math.max(0.3, (auto ? 2.5 : 5) * mpp));
  const hist = new Float64Array(90);
  for (let i = 1; i < simp.length; i++) {
    const dx = simp[i][0] - simp[i - 1][0], dy = simp[i][1] - simp[i - 1][1], l = Math.hypot(dx, dy);
    const deg = ((Math.atan2(dy, dx) * 180 / Math.PI) % 90 + 90) % 90;
    for (let k = -3; k <= 3; k++) hist[(Math.round(deg) + k + 90) % 90] += l * (4 - Math.abs(k));
  }
  let bi = 0; for (let k = 1; k < 90; k++) if (hist[k] > hist[bi]) bi = k;
  let ang = (bi > 45 ? bi - 90 : bi) * Math.PI / 180;
  const ca = Math.cos(-ang), sa = Math.sin(-ang);
  m = m.map(([x, y]) => [x * ca - y * sa, x * sa + y * ca]);
  const minX = Math.min(...m.map(p => p[0])), minY = Math.min(...m.map(p => p[1]));
  m = m.map(([x, y]) => [x - minX + 1, y - minY + 1]);
  const walls = strokeToWalls(m, [], 1 / mpp, auto ? { eps: Math.max(0.6, 6 * mpp), minL: Math.max(1, 10 * mpp), ortho: true, strict: true, jog: Math.max(3, 18 * mpp) } : { eps: Math.max(0.4, 5 * mpp), minL: Math.max(0.6, 8 * mpp) });
  if (walls.length < 3) return toast('Umriss nicht erkannt – bitte langsamer und geschlossen umfahren', 4000);
  const finish = replace => {
    importOutline(walls, replace, ((-ang * 180 / Math.PI) % 360 + 360) % 360);
    setTool('select');
    window.dispatchEvent(new CustomEvent('lk:mode', { detail: 'floor' }));
    toast(`${walls.length} Außenwände übernommen${Math.abs(ang) > 0.02 ? ' (Plan gerade ausgerichtet)' : ''}`, 3500);
  };
  const target = outlineTarget();
  if (!target.walls.length) return finish(false);
  sheet({
    title: `Geschoss ${target.name} enthält schon Wände`, body: '<div class="hint">Soll der Gebäudeumriss ergänzt werden oder die vorhandenen Wände ersetzen?</div>',
    buttons: [{ label: 'Abbrechen' }, { label: 'Ersetzen', cls: 'danger', onClick: () => finish(true) }, { label: 'Hinzufügen', cls: 'primary', onClick: () => finish(false) }],
  });
}
const llArr = ll => [+ll.lat.toFixed(7), +ll.lng.toFixed(7)];

function addObj(o) {
  if (refuse()) return;
  o.id = uid(); o.t = Date.now();
  commit(e => e.map.objects.push(o));
  return o.id;
}

// ---------------------------------------------------------------- Bereiche ↔ Einsatzabschnitte
// Abschnitte gibt es nur bei „Große Lage“ und nicht in AFS-Lagen
const secsOn = () => !!S.e && !S.e.afs && document.body.dataset.level === 'gross';
function assignArea(oid, sec) {
  const o = find(oid); if (!o || (o.sec || null) === (sec || null)) return;
  let n = 0;
  commit(e => { n = setAreaSection(e, oid, sec); });
  const s = sec && S.e.sections.find(x => x.id === sec);
  if (s) toast(`Bereich → ${s.name}${n ? ` · ${n} ${n === 1 ? 'Einheit' : 'Einheiten'} im Bereich zugeordnet` : ''}`, 3500);
  if (s) { const others = othersInArea(S.e, oid); if (others.length) askMove(others.map(f => f.id), sec); }
}
// Rückfrage: Fahrzeuge, die schon in einem anderen Abschnitt sind, in den Abschnitt des Bereichs übernehmen?
async function askMove(fids, sec) {
  const secName = id => id === 'el' ? 'Einsatzleitung' : (S.e.sections.find(x => x.id === id)?.name || 'Abschnitt');
  const fs = fids.map(id => S.e.forces.find(f => f.id === id)).filter(Boolean); if (!fs.length) return;
  const msg = fs.length === 1
    ? `${forceLabel(fs[0])} gehört zu ${secName(fs[0].sec)}. In ${secName(sec)} wechseln?`
    : `${fs.length} Fahrzeuge im Bereich gehören zu anderen Abschnitten (${fs.map(f => `${f.name || f.typ} – ${secName(f.sec)}`).join(', ')}). In ${secName(sec)} übernehmen?`;
  if (!await confirmDlg(msg, fs.length === 1 ? 'Wechseln' : 'Übernehmen')) return;
  commit(e => { for (const id of fids) moveToSection(e, e.forces.find(f => f.id === id), sec); });
  toast(`${fs.length === 1 ? forceLabel(fs[0]) : fs.length + ' Fahrzeuge'} → ${secName(sec)}`);
}
// Direkt nach dem Zeichnen: Bereich einem Abschnitt zuordnen (ein Tipp) – oder einfach so lassen
function areaSecDlg(oid) {
  const secs = (S.e.sections || []).filter(s => !s.br);
  const body = document.createElement('div');
  body.className = 'area-sec';
  body.innerHTML = `<p class="hint">Ordne den Bereich einem Einsatzabschnitt zu. Er bekommt dessen Farbe und Namen; Fahrzeuge, die darin stehen oder hineingesetzt werden, kommen in den Abschnitt.</p>
    <div class="area-sec-list">${secs.map(s => `<button type="button" class="btn area-sec-btn" data-sec="${s.id}" style="--c:${s.color}"><i></i>${esc(s.name)}</button>`).join('')}
    <button type="button" class="btn area-sec-btn new" data-sec="__new">+ Neuer Abschnitt</button></div>`;
  const sh = sheet({ title: 'Einsatzabschnitt für den Bereich?', body, buttons: [{ label: 'Ohne Abschnitt' }] });
  body.addEventListener('click', ev => {
    const b = ev.target.closest('[data-sec]'); if (!b) return;
    sh.close();
    if (b.dataset.sec === '__new') editSection(null, nid => assignArea(oid, nid));
    else assignArea(oid, b.dataset.sec);
  });
}
// Aus der Funkskizze: Bereiche eines Abschnitts auf der Lagekarte zeigen
window.addEventListener('lk:showSec', ev => {
  const areas = (S.e?.map.objects || []).filter(o => o.kind === 'area' && o.sec === ev.detail);
  window.dispatchEvent(new CustomEvent('lk:mode', { detail: 'map' }));
  if (!areas.length) return;
  setTimeout(() => { resizeMap(); map.fitBounds(L.latLngBounds(areas.flatMap(o => o.pts)), { padding: [60, 60], maxZoom: 19 }); }, 80);
});

// ---------------------------------------------------------------- Rendern
export function render() {
  if (!inited || !S.e) return;
  objLayer.clearLayers(); brMarkers.clear(); vehMarkers.clear();
  renderImage();
  const order = { area: 0, free: 1, line: 1, barrier: 1, arrow: 2, text: 3, symbol: 4 };
  const objs = OBJ().slice().sort((a, b) => order[a.kind] - order[b.kind]);
  for (const o of objs) drawObj(eff(o));
  if (S.view) foerderLayer.clearLayers(); else drawFoerder(L, foerderLayer);
  drawAfs(L, afsLayer);
  drawUebung(L, uebLayer);
  planLayer.clearLayers();
  for (const p of plans()) if (p.ll && !isGas(p)) {
    L.marker(p.ll, { icon: L.divIcon({ className: 'fwp-icon', iconSize: [34, 24], iconAnchor: [17, 12], html: `<div class="fwp" title="${esc(p.name)}">FwP</div>` }), keyboard: false, zIndexOffset: -100 })
      .on('click', () => openViewer(p.id, p.overview || 1)).addTo(planLayer);
  }
  $('#planHint').innerHTML = objCardHTML();
  renderBar();
  const wb = $('#windBox');
  if (wb) wb.innerHTML = windBadge(S.e.weather);
  renderBRPanel();
  renderLog();
  ensurePlace();
}

// ---------------------------------------------------------------- Gasschieberplan als Kartenebene (unter den Zeichen)
let gasLayer = null, gasKey = '';
async function drawGas() {
  if (!inited) return;
  const st = gasLayerState(), p = st.on && S.e ? gasPlanFor(S.e) : null;
  if (!p?.geo) { if (gasLayer) { map.removeLayer(gasLayer); gasLayer = null; gasKey = ''; } return; }
  const key = p.id + JSON.stringify(p.geo) + (p.fv || p.u);
  if (gasLayer && gasKey === key) { gasLayer.setOpacity(st.op); return; }
  toast('Gasschieberplan wird auf die Karte gelegt…');
  try {
    const ov = await gasOverlay(p); if (!ov) return;
    if (gasLayer) map.removeLayer(gasLayer);
    gasLayer = L.imageOverlay(ov.url, ov.bounds, { pane: 'bgimg', opacity: st.op, interactive: false }).addTo(map); gasKey = key;
  } catch (err) { toast('Plan konnte nicht auf die Karte gelegt werden: ' + (err?.message || err), 5000); }
}

// ---------------------------------------------------------------- Seitenleiste Bereitstellungsraum
function renderBRPanel() {
  const el = $('#brPanel'); if (!el) return;
  const brs = presenting() || S.view || S.e.afs ? [] : brSections(S.e);
  if (!brs.length) { el.innerHTML = ''; return; }
  const total = brs.reduce((a, b) => a + brUnits(S.e, b.id).length, 0);
  el.classList.toggle('min', !!prefs.brMin);
  el.innerHTML = `<button class="brp-head" data-brp="min"><b>Bereitstellung</b><span class="badge">${total}</span><i>${prefs.brMin ? '▸' : '▾'}</i></button>
    ${prefs.brMin ? '' : `<div class="brp-body">${brs.map(b => { const us = brUnits(S.e, b.id);
      const st = [0, 1, 2].map(i => us.reduce((a, f) => a + (+(f.staerke || [])[i] || 0), 0));
      return `<div class="brp-br" data-br="${b.id}"><button class="brp-name" data-brp="go:${b.id}" title="Auf der Karte zeigen">${esc(b.name)}<small>${us.length} · ${stText(st)}</small></button>
        ${us.map(f => `<div class="brp-unit" data-bru="${f.id}">${symbolSVG(forceSym(f), { text: f.typ })}<span><b>${esc(f.name || f.typ || 'Einheit')}</b>${f.name && f.typ ? `<small>${esc(f.typ)}</small>` : ''}</span></div>`).join('')
        || '<div class="brp-empty">Fahrzeuge auf das BR-Zeichen oder hierher ziehen</div>'}</div>`; }).join('')}
      <p class="brp-hint">Einheit auf die Karte ziehen = in den Einsatz. Antippen, dann auf die Karte tippen.</p></div>`}`;
}
function bindBRPanel() {
  const el = $('#brPanel'); let d = null;
  el.addEventListener('click', ev => {
    if (d?.moved) return;
    const a = ev.target.closest('[data-brp]')?.dataset.brp;
    if (a === 'min') { prefs.brMin = !prefs.brMin; savePrefs(); return renderBRPanel(); }
    if (a?.startsWith('go:')) { const b = brOf(S.e, a.slice(3)); const o = b && find(b.obj); if (o) map.flyTo(o.ll, Math.max(map.getZoom(), 18), { duration: 0.6 }); return; }
    const u = ev.target.closest('[data-bru]'); if (u) { placeQueue = []; startForce(u.dataset.bru); }
  });
  el.addEventListener('pointerdown', ev => {
    const u = ev.target.closest('[data-bru]'); if (!u || ev.button > 0 || locked()) return;
    d = { fid: u.dataset.bru, x: ev.clientX, y: ev.clientY, src: u, ghost: null, moved: false, id: ev.pointerId };
  });
  el.addEventListener('pointermove', ev => {
    if (!d || ev.pointerId !== d.id) return;
    if (!d.moved) {
      if (Math.hypot(ev.clientX - d.x, ev.clientY - d.y) < 8) return;
      d.moved = true;
      const g = document.createElement('div'); g.className = 'drag-ghost br-ghost';
      g.innerHTML = d.src.innerHTML; document.body.append(g); d.ghost = g; d.src.classList.add('dragging');
      try { el.setPointerCapture(ev.pointerId); } catch {}
    }
    ev.preventDefault();
    d.ghost.style.transform = `translate(${ev.clientX - 30}px, ${ev.clientY - 28}px)`;
  });
  const end = ev => {
    if (!d || ev.pointerId !== d.id) return;
    const x = d; setTimeout(() => { if (d === x) d = null; }, 0);
    x.ghost?.remove(); x.src.classList.remove('dragging');
    if (!x.moved) return;
    const r = $('#map').getBoundingClientRect(), pr = el.getBoundingClientRect();
    const inPanel = ev.clientX >= pr.left && ev.clientX <= pr.right && ev.clientY >= pr.top && ev.clientY <= pr.bottom;
    if (inPanel || ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom) return;
    const ll = map.containerPointToLatLng(L.point(ev.clientX - r.left, ev.clientY - r.top));
    const f = S.e.forces.find(y => y.id === x.fid); if (!f) return;
    placeForceAt(x.fid, ll);
    toast(`${forceLabel(f)}: aus dem Bereitstellungsraum in den Einsatz`);
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
}

// ---------------------------------------------------------------- Eigenes Kartenbild
function renderImage() {
  const im = S.e.map.image;
  if (imgLayer && (!im || imgLayer._lkSrc !== im.src)) { map.removeLayer(imgLayer); imgLayer = null; }
  if (!im) return;
  if (!imgLayer) {
    imgLayer = L.imageOverlay(im.src, im.bounds, { pane: 'bgimg', opacity: im.opacity ?? 1, interactive: false });
    imgLayer._lkSrc = im.src; imgLayer.addTo(map);
  }
  imgLayer.setBounds(L.latLngBounds(im.bounds)); imgLayer.setOpacity(im.opacity ?? 1);
}
function fitBoundsFor(w, h) {
  // Bild mittig in 90 % des aktuellen Ausschnitts einpassen (Seitenverhältnis bleibt)
  const sz = map.getSize(), k = Math.min(sz.x * 0.9 / w, sz.y * 0.9 / h);
  const c = sz.divideBy(2), hw = w * k / 2, hh = h * k / 2;
  const nw = map.containerPointToLatLng([c.x - hw, c.y - hh]), se = map.containerPointToLatLng([c.x + hw, c.y + hh]);
  return [[+se.lat.toFixed(7), +nw.lng.toFixed(7)], [+nw.lat.toFixed(7), +se.lng.toFixed(7)]];
}
function loadImageFile() {
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = 'image/*';
  inp.onchange = async () => {
    const f = inp.files[0]; if (!f) return;
    toast('Bild wird geladen…');
    try {
      const url = URL.createObjectURL(f);
      const img = await loadImage(url);
      URL.revokeObjectURL(url);
      const k = Math.min(1, 2400 / Math.max(img.width, img.height));
      const cv = document.createElement('canvas'); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      const src = cv.toDataURL('image/jpeg', 0.82);
      commit(e => {
        e.map.image = { src, w: cv.width, h: cv.height, bounds: fitBoundsFor(cv.width, cv.height), opacity: 1, name: f.name };
        if (tileNoticeShown && e.map.base !== 'none') { e.map.base = 'none'; setBase('none'); }
      });
      toast('Kartenbild geladen');
    } catch { toast('Bild konnte nicht geladen werden', 4000); }
  };
  inp.click();
}

function symIcon(o) {
  const px = SYM_PX[o.size] || SYM_PX.m;
  const lab = (prefs.showLabels && o.label) || prefs.showTimes
    ? `<div class="sym-label">${prefs.showLabels && o.label ? `<b>${esc(o.label)}</b>` : ''}${prefs.showTimes ? `<i>${fmtTime(o.t)}</i>` : ''}</div>` : '';
  return L.divIcon({
    className: 'sym-icon', iconSize: [px, px], iconAnchor: [px / 2, px / 2],
    html: `<div class="sym" style="width:${px}px;height:${px}px">${symbolSVG(o.sym, { text: o.text })}${brBadge(o)}${leadBadge(o)}${lab}</div>`,
  });
}
function brBadge(o) {
  if (o.sym !== BR_SYM || S.view) return '';
  const br = brForObj(S.e, o.id); if (!br) return '';
  const n = brUnits(S.e, br.id).length;
  return `<span class="br-count ${n ? '' : 'zero'}">${n}</span>`;
}
// Führungskräfte auf dem Fahrzeug: kleines Personen-Zeichen mit Funktion (z. B. KBM)
function leadBadge(o) {
  if (o.sym === BR_SYM) return '';
  const v = (S.view?.forces || S.e.forces || []).find(f => f.obj === o.id); if (!v) return '';
  const ls = (S.view?.forces || S.e.forces || []).filter(f => f.at === v.id && f.status !== 'ab'); if (!ls.length) return '';
  const t = ls.map(l => l.typ || l.name || 'FK');
  return `<span class="fk-on" title="${esc(ls.map(forceLabel).join(', '))}">${symbolSVG('fw-fk', {}, 'width="18" height="18"')}${esc(t[0].length > 10 ? t[0].slice(0, 9) + '…' : t[0])}${t.length > 1 ? ` +${t.length - 1}` : ''}</span>`;
}
function textIcon(o) {
  const fs = { s: 13, m: 17, l: 24 }[o.size || 'm'];
  const dark = ['#ffffff', '#ffd500'].includes(o.color);
  return L.divIcon({
    className: 'txt-icon', iconSize: [0, 0],
    html: `<div class="map-text" style="font-size:${fs}px;color:${o.color};background:${dark ? 'rgba(0,0,0,.75)' : 'rgba(255,255,255,.9)'}">${esc(o.label)}</div>`,
  });
}
function headIcon(o, deg) {
  return L.divIcon({
    className: 'head-icon', iconSize: [30, 28], iconAnchor: [26, 14],
    html: `<svg width="30" height="28" viewBox="-26 -14 30 28" style="transform:rotate(${deg}deg);transform-origin:26px 14px"><path d="M2 0 L-22 -12 L-16 0 L-22 12 Z" fill="${o.color}" stroke="rgba(0,0,0,.6)" stroke-width="1.2" stroke-linejoin="round"/></svg>`,
  });
}
function arrowAngle(pts) {
  // Richtung über die letzten ~25 px (zoomunabhängig in Web-Mercator)
  const z = map.getZoom();
  const P = pts.map(p => map.project(L.latLng(p), z));
  const end = P[P.length - 1];
  let i = P.length - 2;
  while (i > 0 && end.distanceTo(P[i]) < 25) i--;
  const a = P[i];
  return Math.atan2(end.y - a.y, end.x - a.x) * 180 / Math.PI;
}

const presenting = () => document.body.dataset.mode === 'present';
const brMarkers = new Map(), vehMarkers = new Map();   // Zeichen-ID -> Marker (Bereitstellungsräume, Fahrzeuge mit Einheit)
// Ziel beim Ziehen einer Führungskraft: Fahrzeug in der Nähe (≤ 34 px)
function vehTargetAt(latlng, exceptFid) {
  const p = map.latLngToContainerPoint(latlng);
  let best = null;
  for (const [oid, { mk, fid }] of vehMarkers) {
    if (fid === exceptFid) continue;
    const f = S.e.forces.find(x => x.id === fid), o = find(oid); if (!canCarry(f) || !o) continue;
    const d = map.latLngToContainerPoint(o.ll).distanceTo(p);
    if (d <= 34 && (!best || d < best.d)) best = { d, key: 'v' + fid, vid: fid, el: mk.getElement()?.querySelector('.sym') };
  }
  return best;
}
// Ablageziel auf der Karte für eine Einheit (fid) bzw. ein neues Zeichen (sym): Bereitstellungsraum oder Fahrzeug
function dropTargetAt(latlng, oe, { fid, sym }) {
  const f = fid && S.e.forces.find(x => x.id === fid);
  const vehLike = f ? true : (sym && sym !== BR_SYM && isVehicleObj({ kind: 'symbol', sym }));
  const br = vehLike ? brTargetAt(latlng, oe) : null; if (br) return br;
  if (f ? isLeader(f) : sym === 'fw-fk') return vehTargetAt(latlng, fid);
  return null;
}
// Ziel beim Ziehen eines Fahrzeugs: BR-Zeichen in der Nähe (≤ 40 px) oder BR-Kasten der Seitenleiste
function brTargetAt(latlng, oe) {
  if (oe && 'clientX' in oe || oe?.touches?.[0]) {
    const pt = oe.touches?.[0] || oe.changedTouches?.[0] || oe;
    const box = document.elementsFromPoint(pt.clientX, pt.clientY).map(el => el.closest?.('[data-br]')).find(Boolean);
    if (box && brOf(S.e, box.dataset.br)) return { key: 'p' + box.dataset.br, sid: box.dataset.br, el: box };
  }
  const p = map.latLngToContainerPoint(latlng);
  let best = null;
  for (const b of brSections(S.e)) {
    const mk = brMarkers.get(b.obj), o = find(b.obj); if (!mk || !o) continue;
    const d = map.latLngToContainerPoint(o.ll).distanceTo(p);
    if (d <= 40 && (!best || d < best.d)) best = { d, key: 'm' + b.id, sid: b.id, el: mk.getElement()?.querySelector('.sym') };
  }
  return best;
}
function drawObj(o) {
  const sel = tool === 'select' && !presenting();
  if (o.kind === 'symbol' || o.kind === 'text') {
    const mk = L.marker(o.ll, { icon: o.kind === 'symbol' ? symIcon(o) : textIcon(o), draggable: sel && !locked(), keyboard: false, autoPan: false });
    mk.on('click', () => { if (sel && !justPlaced()) editObj(o.id); });
    const fid = o.kind === 'symbol' && o.sym !== BR_SYM && S.e.forces?.find(f => f.obj === o.id)?.id;
    if (o.sym === BR_SYM) brMarkers.set(o.id, mk);
    if (fid) vehMarkers.set(o.id, { mk, fid });
    let hot = null;
    mk.on('dragstart', () => { snapshot(); hot = null; });
    if (fid) mk.on('drag', ev => {
      const t = dropTargetAt(ev.target.getLatLng(), ev.originalEvent, { fid });
      if (t?.key !== hot?.key) { hot?.el?.classList.remove('br-hot'); t?.el?.classList.add('br-hot'); hot = t; }
    });
    mk.on('dragend', ev => {
      hot?.el?.classList.remove('br-hot');
      if (fid && hot) { S.undo.pop(); dropForceOn(fid, hot); hot = null; return; }   // legt selbst einen Undo-Stand an
      const ll = ev.target.getLatLng(), lf = fid && S.e.forces.find(x => x.id === fid);
      // Führungskraft (oder noch nicht zugeordnete Einheit) in einen Bereich mit Einsatzabschnitt gezogen: dem Abschnitt zuordnen
      const sec = lf && (isLeader(lf) || unassigned(S.e, lf)) ? areaSecAt(S.e, llArr(ll)) : null;
      if (sec && sec !== lf.sec) {
        S.undo.pop();
        commit(e => { const obj = find(o.id), f = e.forces.find(x => x.id === fid); if (obj) obj.ll = llArr(ll);
          if (f) secFromArea(e, f, llArr(ll)); });
        return toast(`${forceLabel(lf)} → ${S.e.sections.find(s => s.id === sec)?.name || 'Abschnitt'}`);
      }
      const obj = find(o.id); if (obj) { obj.ll = llArr(ll); persist(); emit(); }
      // Fahrzeug, das schon zu einem anderen Abschnitt gehört, in einen Bereich gezogen: nachfragen
      const other = lf && !lf.at && !isLeader(lf) && !brOf(S.e, lf.sec) ? areaSecAt(S.e, llArr(ll)) : null;
      if (other && lf.sec && other !== lf.sec) askMove([lf.id], other);
    });
    mk.addTo(objLayer);
    return;
  }
  const base = { color: o.color, weight: WEIGHT[o.kind], opacity: 0.95, lineCap: 'round', lineJoin: 'round', interactive: false };
  if (o.kind === 'area') {
    L.polygon(o.pts, { ...base, fillColor: o.color, fillOpacity: 0.22, dashArray: '10 7' }).addTo(objLayer);
  } else if (o.kind === 'barrier') {
    L.polyline(o.pts, { ...base, color: '#ffffff' }).addTo(objLayer);
    L.polyline(o.pts, { ...base, dashArray: '14 14', lineCap: 'butt' }).addTo(objLayer);
  } else {
    L.polyline(o.pts, { ...base, color: 'rgba(0,0,0,.35)', weight: base.weight + 3 }).addTo(objLayer);
    L.polyline(o.pts, base).addTo(objLayer);
  }
  if (o.kind === 'arrow' && o.pts.length > 1) {
    L.marker(o.pts[o.pts.length - 1], { icon: headIcon(o, arrowAngle(o.pts)), interactive: false, keyboard: false }).addTo(objLayer);
  }
  const hit = (o.kind === 'area' ? L.polygon : L.polyline)(o.pts, { opacity: 0, fillOpacity: o.kind === 'area' ? 0.001 : 0, weight: 26, interactive: sel });
  hit.on('click', () => { if (sel && !justPlaced()) editObj(o.id); });
  hit.addTo(objLayer);
  if (o.label && prefs.showLabels) {
    const at = o.kind === 'area' ? areaLabelAt(o) : o.pts[Math.floor(o.pts.length / 2)];
    L.marker(at, { icon: L.divIcon({ className: 'txt-icon', iconSize: [0, 0], html: `<div class="map-text small" style="color:#111">${esc(o.label)}</div>` }), interactive: false }).addTo(objLayer);
  }
}

// ---------------------------------------------------------------- Bearbeiten
function colorRow(cur) {
  return `<div class="swatches inline">${COLORS.map(([c, n]) => `<label class="sw ${c === cur ? 'on' : ''}" style="--c:${c}" title="${n}"><input type="radio" name="color" value="${c}" ${c === cur ? 'checked' : ''}></label>`).join('')}</div>`;
}
function sizeRow(cur) {
  return `<div class="seg-row">${[['s', 'Klein'], ['m', 'Mittel'], ['l', 'Groß']].map(([v, n]) => `<label class="seg-btn ${v === (cur || 'm') ? 'on' : ''}"><input type="radio" name="size" value="${v}" ${v === (cur || 'm') ? 'checked' : ''}>${n}</label>`).join('')}</div>`;
}
export function wireRadios(root) {
  root.addEventListener('change', e => {
    if (e.target.type !== 'radio') return;
    $$(`input[name="${e.target.name}"]`, root).forEach(i => i.parentElement.classList.toggle('on', i.checked));
  });
}

function leadBlock(o) {
  if (o.kind !== 'symbol' || o.sym === BR_SYM) return '';
  const v = S.e.forces?.find(f => f.obj === o.id); if (!v) return '';
  const ls = leadersOn(S.e, v.id); if (!ls.length) return '';
  return `<div class="fk-block"><b>Führungskräfte auf diesem Fahrzeug</b>${ls.map(l => `<div class="fk-row">${symbolSVG('fw-fk', { text: l.typ }, 'width="30" height="30"')}<span>${esc(forceLabel(l))}</span>
    <button type="button" class="btn small" data-unlead="${l.id}">Aussteigen</button></div>`).join('')}
    <small class="hint">„Aussteigen“ setzt die Führungskraft als eigenes Zeichen neben das Fahrzeug.</small></div>`;
}
// Führungskraft verlässt das Fahrzeug: eigenes Zeichen neben dem Fahrzeug
function unloadLeader(fid, vehObjId) {
  const o = find(vehObjId); if (!o) return;
  const p = map.latLngToContainerPoint(o.ll).add(L.point(44, 0));
  placeForceAt(fid, map.containerPointToLatLng(p));
}
function editObj(id) {
  const o = find(id); if (!o) return;
  if (bar === 'done') setBar('main');
  const isSym = o.kind === 'symbol';
  const sdef = isSym ? symbolById(o.sym) : null;
  const body = document.createElement('form');
  body.className = 'form';
  body.onsubmit = e => e.preventDefault();
  body.innerHTML = `
    ${isSym ? `<div class="edit-head">${symbolSVG(o.sym, { text: o.text })}<b>${esc(sdef.name)}</b><button type="button" class="btn small" data-act="change">Zeichen ändern</button></div>` : ''}
    ${isSym && sdef.editableText ? `<label>Text im Zeichen<input class="input" name="text" value="${esc(o.text || '')}" placeholder="z. B. HLF 20"></label>` : ''}
    <label>${o.kind === 'text' ? 'Text' : 'Beschriftung'}<input class="input" name="label" value="${esc(o.label || '')}" placeholder="${isSym ? 'z. B. Florian Musterstadt 1/46-1' : ''}"></label>
    ${o.r ? `<label>Radius in Metern<input class="input" name="r" inputmode="numeric" autocomplete="off" value="${o.r}"></label><button type="button" class="btn" data-act="kreisweg">Kreis verschieben</button>` : ''}
    ${o.pts && o.kind !== 'free' ? `<p class="hint">${o.kind === 'area' ? `Fläche etwa ${fmtFlaeche(flaeche(o.pts))}` : `Länge etwa ${fmtStrecke(laenge(o.pts))}`}</p>` : ''}
    ${isSym || o.kind === 'text' ? `<label>Größe${sizeRow(o.size)}</label>` : ''}
    ${o.kind === 'area' && (secsOn() || o.sec) ? `<label>Einsatzabschnitt<select class="input" name="sec"><option value="">– kein Abschnitt –</option>${(S.e.sections || []).filter(s => !s.br).map(s => `<option value="${s.id}" ${s.id === o.sec ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}<option value="__new">+ Neuer Abschnitt…</option></select></label>` : ''}
    ${!isSym ? `<label>Farbe${colorRow(o.color)}</label>` : ''}
    ${leadBlock(o)}
    <label>Zeitpunkt<input class="input" type="datetime-local" name="t" value="${toLocalInput(o.t)}"></label>
    <label>Notiz<textarea class="input" name="note" rows="2">${esc(o.note || '')}</textarea></label>`;
  wireRadios(body);
  let newSym = null;
  body.querySelector('[data-act="change"]')?.addEventListener('click', () => openPalette(sid => {
    newSym = sid; body.querySelector('.edit-head svg').outerHTML = symbolSVG(sid);
    body.querySelector('.edit-head b').textContent = symbolById(sid).name;
  }));
  body.querySelector('[data-act="kreisweg"]')?.addEventListener('click', () => { edSh.close(); setTool('symbol', { moving: { id } }); });
  body.addEventListener('click', ev => {
    const b = ev.target.closest('[data-unlead]'); if (!b) return;
    ev.preventDefault(); edSh?.close(); unloadLeader(b.dataset.unlead, o.id);
  });
  const edSh = sheet({
    title: isSym ? 'Zeichen bearbeiten' : kindName(o) + ' bearbeiten', body, edit: true,
    buttons: [
      { label: 'Löschen', cls: 'danger', onClick: () => commit(e => { dropBRForObj(e, id); e.map.objects = e.map.objects.filter(x => x.id !== id); }) },
      { label: 'Duplizieren', onClick: () => commit(e => {
        const c = JSON.parse(JSON.stringify(find(id))); c.id = uid(); c.t = Date.now();
        const off = 20 / Math.pow(2, map.getZoom() - 17) * 0.0001;
        if (c.ll) c.ll = [c.ll[0] - off, c.ll[1] + off]; else c.pts = c.pts.map(p => [p[0] - off, p[1] + off]);
        if (c.c) c.c = [c.c[0] - off, c.c[1] + off];
        e.map.objects.push(c);
      }) },
      { label: 'Fertig', cls: 'primary', onClick: () => {
        const f = new FormData(body), r = f.has('r') ? leseRadius(f.get('r')) : null;
        if (f.has('r') && !r) { toast('Bitte den Radius in Metern eintragen', 3500); return false; }
        commit(() => {
          const x = find(id); if (!x) return;
          x.label = (f.get('label') || '').trim();
          if (r && r !== x.r) { if (x.label === kreisName(x.r)) x.label = kreisName(r); x.r = r; x.pts = kreis(x.c, r); }
          if (f.has('text')) x.text = (f.get('text') || '').trim();
          if (f.get('size')) x.size = f.get('size');
          if (f.get('color')) x.color = f.get('color');
          if (f.get('t') !== toLocalInput(x.t)) { const t = new Date(f.get('t')).getTime(); if (!isNaN(t)) x.t = t; }
          x.note = (f.get('note') || '').trim();
          if (newSym) x.sym = newSym;
        });
        if (f.has('sec') && f.get('sec') !== '__new') assignArea(id, f.get('sec'));
        if (f.get('sec') === '__new') editSection(null, nid => assignArea(id, nid));
      } },
    ],
  });
}

// ---------------------------------------------------------------- Bedienelemente
function buildControls() {
  const c = $('#mapCtl');
  c.innerHTML = `
    <button class="fab" data-act="layers">${ICON.layers}<span>Karte</span></button>
    <button class="fab" data-act="locate">${ICON.locate}<span>Standort</span></button>
    <button class="fab" data-act="log">${ICON.list}<span>Tagebuch</span><kbd>T</kbd></button>`;
  c.addEventListener('click', e => {
    const a = e.target.closest('[data-act]')?.dataset.act;
    if (a === 'layers') layerDlg();
    if (a === 'locate') locate();
    if (a === 'log') toggleLog();
  });
}
function layerDlg() {
  const body = Object.entries(BASES).map(([k, b]) => `<button class="list-btn ${k === S.e.map.base ? 'on' : ''}" data-k="${k}">${esc(b.name)}</button>`).join('')
    + `<div class="hint">Kartenbereiche, die online angesehen wurden, bleiben offline verfügbar.</div>`
    + (locked() ? '' : `<h4 class="sub">Eigenes Kartenbild</h4><div class="hint">Luftbild, Screenshot oder Feuerwehrplan (JPG/PNG) über den aktuellen Ausschnitt legen – funktioniert auch ohne Internet.</div>`
    + (S.e.map.image
      ? `<div class="row"><button class="btn" data-img="load">Anderes Bild…</button><button class="btn" data-img="fit">An Ausschnitt anpassen</button><button class="btn danger" data-img="del">Entfernen</button></div>
         <label class="check">Deckkraft <input type="range" name="opacity" min="0.2" max="1" step="0.05" value="${S.e.map.image.opacity ?? 1}" style="flex:1"></label>`
      : `<button class="btn primary" data-img="load">Bild laden…</button>`))
    + `<label class="check"><input type="checkbox" name="labels" ${prefs.showLabels ? 'checked' : ''}> Beschriftungen anzeigen</label>`
    + `<label class="check"><input type="checkbox" name="times" ${prefs.showTimes ? 'checked' : ''}> Uhrzeiten an Zeichen anzeigen</label>`
    + `<label class="check"><input type="checkbox" name="hydrants" ${prefs.hydrants !== false ? 'checked' : ''}> Hydranten und Rettungstreffpunkte (OpenStreetMap) anzeigen</label>`
    + `<div class="hint">Hydranten und Rettungstreffpunkte erscheinen ab Straßenebene. Einmal geladene Gebiete bleiben offline verfügbar. Daten ohne Gewähr.</div>`
    + (foerderCount() ? `<label class="check"><input type="checkbox" name="foerder" ${prefs.foerder !== false ? 'checked' : ''}> Förderstrecken anzeigen</label>` : '');
  const sh = sheet({ title: 'Kartenansicht', body });
  sh.body.addEventListener('click', e => {
    const k = e.target.closest('[data-k]')?.dataset.k;
    if (k) { setBase(k); persist(); sh.close(); }
    const a = e.target.closest('[data-img]')?.dataset.img;
    if (a) sh.close();
    if (a === 'load') loadImageFile();
    if (a === 'fit') commit(ev => { ev.map.image.bounds = fitBoundsFor(ev.map.image.w, ev.map.image.h); });
    if (a === 'del') commit(ev => { delete ev.map.image; });
  });
  sh.body.addEventListener('change', e => {
    if (e.target.name === 'labels') prefs.showLabels = e.target.checked;
    if (e.target.name === 'times') prefs.showTimes = e.target.checked;
    if (e.target.name === 'foerder') prefs.foerder = e.target.checked;
    if (e.target.name === 'hydrants') { prefs.hydrants = e.target.checked; savePrefs(); drawHyd(); return; }
    if (e.target.name === 'opacity') { commit(ev => { ev.map.image.opacity = +e.target.value; }); return; }
    savePrefs(); render();
  });
}
let skipSave = false;

// ---------- Hydranten aus OpenStreetMap (nur Anzeige, nicht Teil des Einsatzes) ----------
const HYD_MINZ = 15;
const HYD_SYM = { uh: 'UH', ueh: 'ÜH', wh: 'WH', rohr: 'SR', h: 'H', saug: 'S', tank: 'LB', teich: 'LT' };
// kompaktes eigenes Zeichen: Hydranten rund, Wandhydrant und offene Entnahmestellen eckig (an DIN 14034 angelehnt)
export function hydIcon(kind, sz) {
  if (kind === 'rtp') return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${sz}" height="${sz}"><rect x="4" y="4" width="56" height="56" rx="8" fill="#008a3e" stroke="#fff" stroke-width="5"/><path d="M26 14h12v12h12v12H38v12H26V38H14V26h12z" fill="#fff"/></svg>`;
  const lab = HYD_SYM[kind] || 'H', round = !['wh', 'saug', 'tank', 'teich'].includes(kind), fs = lab.length > 1 ? 25 : 32;
  const shape = round ? '<circle cx="32" cy="32" r="28" fill="#0057b8" stroke="#fff" stroke-width="5"/>'
    : `<rect x="5" y="5" width="54" height="54" rx="${kind === 'wh' ? 4 : 14}" fill="${kind === 'wh' ? '#0057b8' : '#2a9fd8'}" stroke="#fff" stroke-width="5"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${sz}" height="${sz}">${shape}<text x="32" y="${32 + fs * 0.36}" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-weight="800" font-size="${fs}" fill="#fff">${lab}</text></svg>`;
}
let hydTimer = 0;
// Nahbereich um den Einsatzort sofort laden (auch schon beim Anlegen, bevor die Karte geöffnet ist)
export function preloadHyd(ll) {
  if (!ll || prefs.hydrants === false) return;
  HYD.near(ll).then(ok => { if (ok && inited && S.e) drawHyd(false); });
}
function hydSoon() { clearTimeout(hydTimer); hydTimer = setTimeout(drawHyd, 150); }
function hydBounds() {
  const b = map.getBounds().pad(0.15);
  return { s: b.getSouth(), w: b.getWest(), n: b.getNorth(), e: b.getEast() };
}
async function drawHyd(fetchMissing = true) {
  if (!inited) return;
  hydLayer.clearLayers();
  const HATTR = 'Hydranten © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
  map.attributionControl.removeAttribution(HATTR);
  if (prefs.hydrants !== false && map.getZoom() >= HYD_MINZ) map.attributionControl.addAttribution(HATTR);
  if (prefs.hydrants === false || !S.e || map.getZoom() < HYD_MINZ) return;
  const b = hydBounds(), z = map.getZoom(), sz = z >= 18 ? 30 : z >= 17 ? 26 : 22;
  for (const h of HYD.within(b)) {
    const [id, lat, lon, kind, dn, ref, info] = h;
    const dnTxt = String(dn).replace(/^(DN|dn)\s*/, '');
    L.marker([lat, lon], {
      pane: 'hyd', keyboard: false,
      icon: L.divIcon({ className: 'hyd-icon', iconSize: [sz, sz], iconAnchor: [sz / 2, sz / 2],
        html: `${hydIcon(kind, sz)}${kind === 'rtp' ? (ref ? `<span class="hyd-dn rtp">${esc(ref)}</span>` : '') : dnTxt && z >= 17 ? `<span class="hyd-dn">${esc(dnTxt)}</span>` : ''}` }),
    }).on('click', () => sheet({ title: HYD.KIND_NAME[kind] || 'Hydrant', body: `<div class="list">
        ${dn ? `<div class="kv"><b>Nennweite</b> DN ${esc(dnTxt)}</div>` : ''}${ref ? `<div class="kv"><b>Nummer</b> ${esc(ref)}</div>` : ''}
        ${info ? `<div class="kv">${esc(info)}</div>` : ''}<div class="kv"><b>Lage</b> ${lat.toFixed(5)}, ${lon.toFixed(5)}</div></div>
        <div class="hint">Daten: © OpenStreetMap-Mitwirkende, ohne Gewähr. Vor Ort prüfen – fehlende oder falsche Hydranten und Rettungstreffpunkte können auf openstreetmap.org ergänzt werden (Objekt-Nr. ${id}).</div>` }))
      .addTo(hydLayer);
  }
  if (fetchMissing && await HYD.ensure(b)) drawHyd(false);
}
// Navigation zum Einsatzort: öffnet direkt Google Maps (kostenlos, keine eigene Routenberechnung)
export function navDlg(e = S.e) {
  if (!e) return;
  const ll = e.ziel, addr = e.ort || [e.alarm?.strasse || '', e.alarm?.ort || ''].filter(Boolean).join(', ');
  if (!ll && !addr) return toast('Kein Einsatzort bekannt – bitte unter „Einsatzdaten“ eintragen oder auf der Karte suchen.', 4500);
  openNav(ll ? `${ll[0]},${ll[1]}` : addr);
}

// Einsatzort automatisch anfahren (beim ersten Öffnen eines neuen Einsatzes mit Adresse)
export async function locateEinsatz(q) {
  if (S.e) locTried.add(S.e.id);
  if (!q || navigator.onLine === false) return false;
  for (const v of [...new Set(searchVariants(q))]) {
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=de&countrycodes=de&q=${encodeURIComponent(v)}`);
      const x = (await r.json())[0];
      if (x) {
        if (!S.e) return false;
        skipSave = false;
        const exact = v === q || v === searchVariants(q)[1];
        map.setView([+x.lat, +x.lon], exact ? 18 : 15, { animate: false });
        if (exact && !S.e.ziel && !locked()) { S.e.ziel = [+(+x.lat).toFixed(6), +(+x.lon).toFixed(6)]; persist(); preloadHyd(S.e.ziel); }
        toast(exact ? 'Karte auf Einsatzort gestellt' : `Genaue Adresse nicht gefunden – Karte auf „${v}“ gestellt`, 3500);
        return true;
      }
    } catch { return false; }
    await new Promise(r => setTimeout(r, 1100));
  }
  return false;
}
// Adresse → Koordinaten (Nominatim, mit Rückfallstufen); null wenn nichts gefunden
export async function geocode(q) {
  if (!q || navigator.onLine === false) return null;
  for (const v of [...new Set(searchVariants(q))]) {
    try {
      const x = (await (await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=de&countrycodes=de&q=${encodeURIComponent(v)}`)).json())[0];
      if (x) return [+(+x.lat).toFixed(6), +(+x.lon).toFixed(6)];
    } catch { return null; }
  }
  return null;
}
function searchVariants(q) {
  const a = q.replace(/\s*\([^)]*\)/g, '').replace(/\s+[-–]\s+[^,]*$/, '').replace(/\s+/g, ' ').trim();
  const parts = a.split(/\s*,\s*/), street = parts[0] || '', place = parts.slice(1).join(', ');
  const noNr = street.replace(/\s+\d+\s*[a-z]?$/i, '');
  const ort = place.replace(/^\d{5}\s*/, '');
  return [q, a, place ? `${noNr}, ${place}` : a, place, ort].filter(Boolean);
}
function searchDlg() {
  const body = `<form class="search-row"><input class="input" name="q" placeholder="Adresse oder Ort" autocomplete="off" value="${esc(S.e.ort || '')}"><button class="btn primary">Suchen</button></form><div class="results"></div>`;
  const sh = sheet({ title: 'Adresse suchen', body });
  const res = sh.body.querySelector('.results');
  const input = sh.body.querySelector('input');
  setTimeout(() => input.focus(), 50);
  sh.body.querySelector('form').addEventListener('submit', async e => {
    e.preventDefault();
    const q = input.value.trim(); if (!q) return;
    res.innerHTML = '<div class="hint">Suche…</div>';
    try {
      // Faxadressen wie „Hauptstraße 12, 84416 Taufkirchen (Vils) - Taufkirchen“ findet Nominatim oft nicht wörtlich:
      // nacheinander vereinfachen (Klammern/Ortsteil weg, ohne Hausnummer, nur Ort)
      const qs = [...new Set(searchVariants(q))];
      let list = [], used = q;
      for (const v of qs) {
        const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&accept-language=de&countrycodes=de&q=${encodeURIComponent(v)}`);
        list = await r.json(); used = v;
        if (list.length) break;
        await new Promise(r => setTimeout(r, 1100));   // Nominatim: max. 1 Anfrage pro Sekunde
      }
      if (!list.length) { res.innerHTML = '<div class="hint">Nichts gefunden.</div>'; return; }
      res.innerHTML = (used !== q ? `<div class="hint">Genaue Adresse nicht gefunden – Treffer für „${esc(used)}“:</div>` : '') + list.map((x, i) => `<button class="list-btn" data-i="${i}">${esc(x.display_name)}</button>`).join('');
      res.onclick = ev => {
        const i = ev.target.closest('[data-i]')?.dataset.i; if (i == null) return;
        const x = list[i];
        map.setView([+x.lat, +x.lon], 18);
        if (!S.e.ziel && !locked()) S.e.ziel = [+(+x.lat).toFixed(6), +(+x.lon).toFixed(6)];
        if (!S.e.ort && !locked()) S.e.ort = q;
        persist();
        sh.close();
      };
    } catch { res.innerHTML = '<div class="hint">Suche nicht möglich (offline?).</div>'; }
  });
}
// ---------------------------------------------------------------- Eigenes Fahrzeug (GPS des Tablets)
// Jedes Tablet gehört zu einem Fahrzeug (Einstellung nur auf diesem Gerät). „Fahrzeug abstellen“
// fixiert den aktuellen GPS-Standort einmalig – danach darf das Tablet das Fahrzeug verlassen.
export function vehicleDlg(after, opt = {}) {
  const v = { sym: 'fw-hlf', text: '', label: '', ...(prefs.myVeh || {}) };
  const body = document.createElement('form'); body.className = 'form'; body.onsubmit = e => e.preventDefault();
  const fz = SYMBOLS.filter(s => s.cat === 'fzg');
  body.innerHTML = `${opt.hint ? `<div class="hint"><b>${opt.hint}</b></div>` : ''}<div data-fleet></div><div class="hint">Gilt dauerhaft für dieses Tablet. Bei jedem Einsatz wird das Tablet automatisch dem passenden Fahrzeug aus dem Alarmfax zugeordnet (gleicher Ort und gleiche Nummer im Funkrufnamen). Mit dem Knopf <b>Fahrzeug abstellen</b> wird das Fahrzeug am aktuellen GPS-Standort auf die Lagekarte gesetzt.</div>
    <div class="palette veh-pal">${fz.map(s => `<button type="button" class="pal-item ${s.id === v.sym ? 'on' : ''}" data-id="${s.id}">${symbolSVG(s.id)}<span>${esc(s.name)}</span></button>`).join('')}</div>
    <label>Text im Zeichen<input class="input" name="text" value="${esc(v.text || '')}" placeholder="z. B. HLF 20"></label>
    <label>Funkrufname<input class="input" name="label" value="${esc(v.label || '')}" placeholder="z. B. Florian Taufkirchen 40/1"></label>`;
  let sym = v.sym;
  const pick = id => { sym = id; $$('.veh-pal .pal-item', body).forEach(b => b.classList.toggle('on', b.dataset.id === id)); };
  body.querySelector('.veh-pal').addEventListener('click', e => { const it = e.target.closest('.pal-item'); if (it) pick(it.dataset.id); });
  // Fahrzeuge aus der Verwaltung zum Antippen (nur Geräte der Einheit, ohne Verbindung einfach von Hand)
  if (prefs.unit?.id && prefs.unit.role !== 'guest' && navigator.onLine !== false) loadFleet().then(({ list }) => {
    if (!list.length) return;
    const box = body.querySelector('[data-fleet]');
    box.innerHTML = `<div class="hint">Fahrzeug der Einheit antippen oder unten selbst eintragen:</div><div class="row wrap">${list.map((f, i) => `<button type="button" class="btn small" data-f="${i}">${esc([f.typ, f.name].filter(Boolean).join(' · '))}</button>`).join('')}</div>`;
    box.addEventListener('click', e => {
      const f = list[e.target.closest('[data-f]')?.dataset.f]; if (!f) return;
      body.elements.label.value = f.name; body.elements.text.value = f.typ || ''; const s = symForType(f.typ); if (s) pick(s);
      $$('[data-f]', box).forEach(b => b.classList.toggle('primary', list[b.dataset.f] === f));
    });
  }).catch(() => {});
  let saved = false;
  const sh = sheet({ title: opt.title || 'Mein Fahrzeug', body, wide: true, buttons: [
    ...(prefs.myVeh && !opt.required ? [{ label: 'Entfernen', cls: 'danger', onClick: () => { delete prefs.myVeh; savePrefs(); } }] : []),
    { label: 'Abbrechen' },
    { label: opt.ok || 'Speichern', cls: 'primary', onClick: () => {
      const f = new FormData(body);
      if (opt.required && !f.get('label').trim()) { toast('Bitte den Funkrufnamen eintragen', 3500); return false; }
      const nv = { key: v.key || Math.random().toString(36).slice(2, 10), sym, text: f.get('text').trim(), label: f.get('label').trim() };
      saved = true;
      prefs.myVeh = nv; savePrefs(); after?.(true);
    } },
  ] });
  if (opt.required) sh.onClose = () => { if (!saved) after?.(false); };
}
function vehName(v) { return v.text || symbolById(v.sym)?.name || 'Fahrzeug'; }
function parkVehicle() {
  if (refuse()) return;
  if (!prefs.myVeh && !(S.e.ueb && S.e.uebIch !== undefined)) return vehicleDlg(parkVehicle);
  if (S.e.ueb) {   // Übung: vorgegebener Standort statt GPS
    const p = uebStandort();
    if (!p) return toast('Dein Fahrzeug ist in dieser Übung nicht alarmiert', 4000);
    if (!p.da) return toast('Dein Fahrzeug ist noch auf der Anfahrt', 4000);
    return placeVehicle(p.veh, { ll: p.ll, acc: 5 });
  }
  if (!navigator.geolocation) return toast('Dieses Gerät liefert keinen Standort');
  const v = prefs.myVeh;
  let best = null, watch = null;
  const body = document.createElement('div');
  body.innerHTML = `<div class="edit-head">${symbolSVG(v.sym, { text: v.text })}<b>${esc(vehName(v))}${v.label ? ' – ' + esc(v.label) : ''}</b></div>
    <div class="gps-state">Standort wird ermittelt …</div>
    <div class="hint">Am besten im oder direkt am Fahrzeug stehen. Die Genauigkeit wird in den ersten Sekunden meist besser. <button type="button" class="btn small" data-act="veh">Fahrzeug ändern</button></div>`;
  const stop = () => { if (watch != null) navigator.geolocation.clearWatch(watch); watch = null; };
  const sh = sheet({ title: 'Fahrzeug abstellen', body, buttons: [
    { label: 'Abbrechen', onClick: stop },
    { label: 'Hier fixieren', cls: 'primary', onClick: () => { if (!best) { toast('Noch kein Standort – bitte kurz warten'); return false; } stop(); placeVehicle(v, best); } },
  ] });
  body.querySelector('[data-act=veh]').onclick = () => { stop(); sh.close(); vehicleDlg(parkVehicle); };
  const fixBtn = sh.el.querySelector('.sheet-foot .btn.primary'); if (fixBtn) fixBtn.disabled = true;
  const st = body.querySelector('.gps-state');
  watch = navigator.geolocation.watchPosition(p => {
    if (!best || p.coords.accuracy <= best.acc) best = { ll: [+p.coords.latitude.toFixed(7), +p.coords.longitude.toFixed(7)], acc: p.coords.accuracy };
    const a = Math.round(best.acc);
    st.innerHTML = `Standort gefunden: Genauigkeit <b>± ${a} m</b>${a > 30 ? ' <span class="warn">– noch ungenau, kurz warten</span>' : ' ✓'}`;
    if (fixBtn) fixBtn.disabled = false;
  }, err => {
    st.textContent = err.code === 1 ? 'Standortzugriff verweigert – bitte in den iPad-Einstellungen (Datenschutz › Ortungsdienste) erlauben.' : 'Standort konnte nicht ermittelt werden.';
  }, { enableHighAccuracy: true, maximumAge: 0, timeout: 60000 });
  setTimeout(stop, 120000);
}
function placeVehicle(v, fix) {
  const old = S.e.map.objects.find(o => o.veh === v.key);
  const name = vehName(v);
  commit(e => {
    const now = Date.now();
    if (old) {
      const o = e.map.objects.find(x => x.id === old.id);
      Object.assign(o, { ll: fix.ll, sym: v.sym, text: v.text, label: v.label || o.label, acc: Math.round(fix.acc) });
      e.log.push({ id: uid(), t: now, text: `${name}: Standort neu fixiert` });
    } else {
      e.map.objects.push({ id: uid(), t: now, kind: 'symbol', sym: v.sym, text: v.text, label: v.label, ll: fix.ll, size: prefs.symSize, veh: v.key, acc: Math.round(fix.acc), note: 'Standort per GPS fixiert' });
    }
  });
  map.setView(fix.ll, Math.max(map.getZoom(), 18));
  toast(`${name} ${old ? 'versetzt' : 'auf der Lagekarte platziert'} (± ${Math.round(fix.acc)} m)`);
}

function locate() {
  if (S.e.ueb) { const p = uebStandort(); return p ? showLoc(p.ll, 5) : toast('Dein Fahrzeug ist in dieser Übung nicht alarmiert', 4000); }
  if (!navigator.geolocation) return toast('Standort nicht verfügbar');
  toast('Standort wird ermittelt…');
  navigator.geolocation.getCurrentPosition(p => showLoc([p.coords.latitude, p.coords.longitude], p.coords.accuracy),
    () => toast('Standort konnte nicht ermittelt werden'), { enableHighAccuracy: true, timeout: 15000 });
}
function showLoc(ll, acc) {
  locLayer.clearLayers();
  L.circle(ll, { radius: acc, color: '#0a84ff', weight: 1, fillOpacity: 0.1, interactive: false }).addTo(locLayer);
  L.circleMarker(ll, { radius: 7, color: '#fff', weight: 3, fillColor: '#0a84ff', fillOpacity: 1, interactive: false }).addTo(locLayer);
  map.setView(ll, Math.max(map.getZoom(), 18));
}

// ---------------------------------------------------------------- Einsatztagebuch (Seitenleiste, gleiche Liste wie in der Doku)
export function objText(o) {
  if (o.kind === 'symbol') {
    const n = symbolById(o.sym).name;
    return n + (o.text && o.text !== n ? ' ' + o.text : '') + (o.label ? ' – ' + o.label : '');
  }
  return kindName(o) + (o.label ? ': ' + o.label : '');
}
hooks.objText = objText;
function buildLog() {
  const p = $('#logPanel');
  p.innerHTML = `<div class="panel-head"><h3>Einsatztagebuch</h3><button class="icon-btn" data-act="close">✕</button></div>
    <div class="seg log-seg"><button data-l="tb" class="on">Tagebuch</button><button data-l="lf">Logfile</button></div>
    <div class="log-list"></div>
    <form class="log-add"><input class="input" placeholder="Lagemeldung / Maßnahme eintragen…" autocomplete="off"><button class="btn primary">+</button></form>`;
  p.querySelector('[data-act=close]').onclick = () => { document.body.classList.remove('log-open'); setTimeout(() => map.invalidateSize(), 260); };
  p.querySelector('.log-seg').addEventListener('click', e => {
    const b = e.target.closest('[data-l]'); if (!b) return;
    logArt = b.dataset.l; for (const x of p.querySelectorAll('[data-l]')) x.classList.toggle('on', x === b);
    p.querySelector('form').hidden = logArt === 'lf'; p.querySelector('h3').textContent = logArt === 'lf' ? 'Logfile' : 'Einsatztagebuch';
    renderLog();
  });
  p.querySelector('form').addEventListener('submit', e => {
    e.preventDefault();
    const i = p.querySelector('form input'); const text = i.value.trim(); if (!text) return;
    if (addEntry(text)) i.value = '';
  });
  p.querySelector('.log-list').addEventListener('click', e => {
    const row = e.target.closest('[data-id]'); if (!row) return;
    if (logArt === 'tb') return editLog(row.dataset.id);
    // Logfile: nur zur Stelle auf der Karte springen, ändern lässt es sich nicht
    const l = S.e.log.find(x => x.id === row.dataset.id), o = l?.o && find(l.o);
    if (l?.p) map.setView(l.p, Math.max(map.getZoom(), 17)); else if (o?.pts) map.fitBounds(L.polyline(o.pts).getBounds(), { maxZoom: 18, padding: [60, 60] });
  });
}
function editLog(id) {
  const l = S.e.log.find(x => x.id === id); if (!l) return;
  const body = `<form class="form"><label>Zeitpunkt<input class="input" type="datetime-local" name="t" value="${toLocalInput(l.t)}"></label>
    <label>Eintrag<textarea class="input" name="text" rows="3">${esc(l.text)}</textarea></label>
    <label>Bemerkung<input class="input" name="bem" value="${esc(l.bem || '')}" autocomplete="off"></label></form>
    ${l.erf ? `<div class="hint">Nachgetragen, erfasst ${fmtDateTime(l.erf)}</div>` : ''}`;
  sheet({
    title: 'Eintrag bearbeiten', edit: true, body, buttons: [
      { label: 'Löschen', cls: 'danger', onClick: () => removeEntry(id) },
      { label: 'Fertig', cls: 'primary', onClick: api => {
        const f = new FormData(api.body.querySelector('form'));
        const v = { text: f.get('text').trim() || l.text, bem: f.get('bem').trim() }, t = new Date(f.get('t')).getTime();
        if (f.get('t') !== toLocalInput(l.t) && !isNaN(t)) v.t = t;
        if (v.t || v.text !== l.text || v.bem !== (l.bem || '')) editEntry(id, v);
      } },
    ],
  });
}
// art: tb = Tagebuch, lf = Logfile, meldungen = Tagebuch und Statusmeldungen ohne Zeichnen (Großbild), karte = Tagebuch und Zeichen (Bildexport)
let logArt = 'tb';
const LOG_ART = { tb: l => l.m, lf: l => !l.m, meldungen: l => !l.k, karte: l => l.m };
export function timelineEntries(art = 'tb') {
  const lim = S.view?.t ?? Infinity;
  return [
    ...S.e.log.filter(l => l.t <= lim && LOG_ART[art](l)).map(l => ({ id: l.id, t: l.t, type: 'log', text: l.text, bem: l.bem, own: l.m, von: l.w })),
    ...(art === 'karte' ? OBJ() : []).map(o => ({ id: o.id, t: o.t, type: 'obj', text: objText(o), o })),
  ].sort((a, b) => a.t - b.t);
}
function renderLog() {
  const list = $('#logPanel .log-list'); if (!list) return;
  const rows = timelineEntries(logArt);
  let lastDay = '';
  list.innerHTML = rows.map(r => {
    const day = new Date(r.t).toDateString();
    const dayHead = day !== lastDay ? `<div class="log-day">${new Date(r.t).toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' })}</div>` : '';
    lastDay = day;
    return `${dayHead}<div class="log-row${r.own ? ' own' : ''}" data-id="${r.id}" data-type="${r.type}" data-t="${r.t}">
      <span class="log-time">${fmtTime(r.t)}</span><span class="log-text">${esc(r.text)}${r.bem ? `<small>${esc(r.bem)}</small>` : ''}${r.von ? `<small>${esc(r.von)}</small>` : ''}</span></div>`;
  }).join('') || '<div class="hint">Noch keine Einträge.</div>';
  list.scrollTop = list.scrollHeight;
}

// ---------------------------------------------------------------- Export (PNG)
export async function exportMap(asBlob = false) {
  if (!asBlob) toast('Export wird erstellt…', 4000);
  const size = map.getSize(), W = size.x, H = size.y;
  const HEAD = 76, SIDE = asBlob ? 0 : Math.round(clamp(W * 0.34, 300, 420)), SC = 2;
  const cv = document.createElement('canvas');
  cv.width = (W + SIDE) * SC; cv.height = (H + HEAD) * SC;
  const ctx = cv.getContext('2d');
  ctx.scale(SC, SC);
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W + SIDE, H + HEAD);

  // Kartenhintergrund
  const tiles = await renderTiles(W, H, SC);
  ctx.fillStyle = '#d9dde3'; ctx.fillRect(0, HEAD, W, H);
  if (tiles) ctx.drawImage(tiles, 0, HEAD, W, H);
  const im = S.e.map.image;
  if (im) {
    try {
      const bi = await loadImage(im.src);
      const b = L.latLngBounds(im.bounds), p1 = map.latLngToContainerPoint(b.getNorthWest()), p2 = map.latLngToContainerPoint(b.getSouthEast());
      ctx.save(); ctx.beginPath(); ctx.rect(0, HEAD, W, H); ctx.clip(); ctx.globalAlpha = im.opacity ?? 1;
      ctx.drawImage(bi, p1.x, HEAD + p1.y, p2.x - p1.x, p2.y - p1.y); ctx.restore();
    } catch {}
  }

  // Objekte
  ctx.save(); ctx.translate(0, HEAD); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
  await drawObjectsCanvas(ctx);
  drawNorthAndScale(ctx, W, H);
  ctx.restore();

  // Kopf
  const stand = S.view?.t ?? Date.now();
  ctx.fillStyle = '#c8102e'; ctx.fillRect(0, 0, 8, HEAD);
  ctx.fillStyle = '#111'; ctx.font = '700 24px Helvetica, Arial, sans-serif';
  ctx.fillText(S.e.title || 'Lagekarte', 22, 34, W + SIDE - 260);
  ctx.font = '15px Helvetica, Arial, sans-serif'; ctx.fillStyle = '#444';
  ctx.fillText([S.e.stichwort, S.e.ort].filter(Boolean).join(' · ') || 'Lagekarte', 22, 58, W + SIDE - 260);
  ctx.textAlign = 'right'; ctx.font = '700 16px Helvetica, Arial, sans-serif'; ctx.fillStyle = '#111';
  ctx.fillText('Lage: ' + fmtDateTime(stand), W + SIDE - 18, 34);
  ctx.font = '13px Helvetica, Arial, sans-serif'; ctx.fillStyle = '#666';
  ctx.fillText('erstellt ' + fmtDateTime(Date.now()), W + SIDE - 18, 56);
  ctx.textAlign = 'left';
  ctx.strokeStyle = '#ccc'; ctx.beginPath(); ctx.moveTo(0, HEAD - 0.5); ctx.lineTo(W + SIDE, HEAD - 0.5); ctx.stroke();

  // Attribution
  const attr = [...new Set(BASES[S.e.map.base].layers.map(l => l.attr).filter(Boolean)), 'Zeichen angelehnt an DV 102'].join(' | ');
  ctx.font = '11px Helvetica, Arial, sans-serif';
  const aw = ctx.measureText(attr).width + 12;
  ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(W - aw, HEAD + H - 18, aw, 18);
  ctx.fillStyle = '#333'; ctx.fillText(attr, W - aw + 6, HEAD + H - 5);
  if (!tiles && !im && BASES[S.e.map.base].layers.length) { ctx.fillStyle = '#a00'; ctx.fillText('Kartenhintergrund offline nicht verfügbar', 10, HEAD + H - 5); }

  ctx.save(); ctx.translate(0, HEAD); stempel(ctx, W, H); ctx.restore();

  // Seitenleiste Einsatztagebuch (nicht im Bericht der Doku, dort steht es als Tabelle)
  if (SIDE) drawSide(ctx, W, HEAD, SIDE, H, stand);

  const blob = await new Promise(r => cv.toBlob(r, asBlob ? 'image/jpeg' : 'image/png', 0.85));
  if (asBlob) return blob;
  const d = new Date(stand);
  await shareOrDownload(blob, `${safeName(S.e.title)}_Lage_${d.toISOString().slice(0, 16).replace(/[:T]/g, '-')}.png`);
}

// Lagekarte als Bild für Berichte (z. B. Einsatztagebuch der Doku) – auch wenn die Karte gerade nicht sichtbar ist
export async function mapReportBlob() {
  const v = $('#mapView'), off = !['map', 'present'].includes(document.body.dataset.mode);
  if (off) v.classList.add('offscreen');
  const keep = inited ? { c: map.getCenter(), z: map.getZoom() } : null;
  try {
    if (!inited) openMap(); else map.invalidateSize();
    const m = S.e.map, pts = m.objects.flatMap(o => (o.ll ? [o.ll] : o.pts || []));
    if (pts.length) map.fitBounds(L.latLngBounds(pts), { animate: false, padding: [70, 70], maxZoom: 19 });
    await new Promise(r => setTimeout(r, 400));
    return await exportMap(true);
  } finally {
    if (keep) map.setView(keep.c, keep.z, { animate: false });
    if (off) v.classList.remove('offscreen');
    setTimeout(() => inited && map.invalidateSize(), 50);
  }
}

async function renderTiles(W, H, SC) {
  const cv = document.createElement('canvas'); cv.width = W * SC; cv.height = H * SC;
  const ctx = cv.getContext('2d'); ctx.scale(SC, SC);
  const zoom = map.getZoom();
  let any = false;
  for (const def of BASES[S.e.map.base].layers) {
    const z = Math.min(Math.round(zoom), def.maxNativeZoom);
    const nw = map.project(map.containerPointToLatLng([0, 0]), z).divideBy(256).floor();
    const se = map.project(map.containerPointToLatLng([W, H]), z).divideBy(256).floor();
    const scale = map.getZoomScale(zoom, z) * 256;
    const jobs = [];
    for (let x = nw.x; x <= se.x; x++) for (let y = nw.y; y <= se.y; y++) {
      const url = def.url.replace('{z}', z).replace('{x}', x).replace('{y}', y);
      const pt = map.latLngToContainerPoint(map.unproject([x * 256, y * 256], z));
      jobs.push(loadImage(url, true).then(img => { ctx.drawImage(img, pt.x, pt.y, scale + 0.6, scale + 0.6); any = true; }).catch(() => {}));
    }
    await Promise.all(jobs);
  }
  if (!any) return null;
  try { ctx.getImageData(0, 0, 1, 1); return cv; } catch { return null; }
}

async function drawObjectsCanvas(ctx) {
  const objs = OBJ().map(eff);
  const P = ll => { const p = map.latLngToContainerPoint(ll); return [p.x, p.y]; };
  const path = (pts, close) => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); if (close) ctx.closePath(); };
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const order = { area: 0, free: 1, line: 1, barrier: 1, arrow: 2, text: 3, symbol: 4 };
  objs.sort((a, b) => order[a.kind] - order[b.kind]);
  const imgs = {};
  await Promise.all(objs.filter(o => o.kind === 'symbol').map(async o => {
    imgs[o.id] = await loadImage(svgDataUrl(symbolSVG(o.sym, { text: o.text }, 'width="128" height="128"'))).catch(() => null);
  }));
  for (const o of objs) {
    if (o.pts) {
      const pts = o.pts.map(P);
      ctx.setLineDash([]);
      if (o.kind === 'area') {
        path(pts, true); ctx.fillStyle = o.color + '38'; ctx.fill();
        ctx.setLineDash([10, 7]); ctx.strokeStyle = o.color; ctx.lineWidth = 3; ctx.stroke(); ctx.setLineDash([]);
      } else if (o.kind === 'barrier') {
        path(pts); ctx.strokeStyle = '#fff'; ctx.lineWidth = 7; ctx.stroke();
        ctx.lineCap = 'butt'; ctx.setLineDash([14, 14]); ctx.strokeStyle = o.color; ctx.stroke(); ctx.setLineDash([]); ctx.lineCap = 'round';
      } else {
        path(pts); ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = WEIGHT[o.kind] + 3; ctx.stroke();
        ctx.strokeStyle = o.color; ctx.lineWidth = WEIGHT[o.kind]; ctx.stroke();
      }
      if (o.kind === 'arrow' && pts.length > 1) {
        const a = arrowAngle(o.pts) * Math.PI / 180, e = pts[pts.length - 1];
        ctx.save(); ctx.translate(e[0], e[1]); ctx.rotate(a);
        ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(-22, -12); ctx.lineTo(-16, 0); ctx.lineTo(-22, 12); ctx.closePath();
        ctx.fillStyle = o.color; ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 1.2; ctx.stroke(); ctx.restore();
      }
      if (o.label && prefs.showLabels) {
        const at = o.kind === 'area' ? P(areaLabelAt(o)) : pts[Math.floor(pts.length / 2)];
        pill(ctx, o.label, at[0], at[1], 13, '#111', 'rgba(255,255,255,.9)');
      }
    } else if (o.kind === 'text') {
      const [x, y] = P(o.ll); const fs = { s: 13, m: 17, l: 24 }[o.size || 'm'];
      const dark = ['#ffffff', '#ffd500'].includes(o.color);
      pill(ctx, o.label, x, y, fs, o.color, dark ? 'rgba(0,0,0,.75)' : 'rgba(255,255,255,.9)');
    } else if (o.kind === 'symbol') {
      const [x, y] = P(o.ll); const px = SYM_PX[o.size] || SYM_PX.m;
      if (imgs[o.id]) ctx.drawImage(imgs[o.id], x - px / 2, y - px / 2, px, px);
      const parts = [prefs.showLabels && o.label, prefs.showTimes && fmtTime(o.t)].filter(Boolean);
      if (parts.length) pill(ctx, parts.join(' · '), x, y + px / 2 + 10, 11, '#111', 'rgba(255,255,255,.88)');
    }
  }
}
function pill(ctx, text, x, y, fs, color, bg) {
  ctx.font = `700 ${fs}px Helvetica, Arial, sans-serif`;
  const w = ctx.measureText(text).width + fs * 0.9, h = fs * 1.55;
  ctx.fillStyle = bg; roundRect(ctx, x - w / 2, y - h / 2, w, h, 5); ctx.fill();
  ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 0.5); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
}
function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

function drawNorthAndScale(ctx, W, H) {
  // Nordpfeil
  ctx.save(); ctx.translate(W - 34, 40);
  ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(9, 10); ctx.lineTo(0, 4); ctx.lineTo(-9, 10); ctx.closePath(); ctx.fillStyle = '#111'; ctx.fill();
  ctx.font = '700 11px Helvetica, Arial'; ctx.textAlign = 'center'; ctx.fillText('N', 0, 21); ctx.restore();
  // Windpfeil (zeigt, wohin der Wind weht)
  const wc = S.e.weather?.cur;
  if (wc && wc.wdir != null && prefs.windOnMap !== false) {
    ctx.save(); ctx.translate(W - 34, 98);
    ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.fill();
    ctx.rotate((wc.wdir + 180) * Math.PI / 180);
    ctx.beginPath(); ctx.moveTo(0, -19); ctx.lineTo(7, -3); ctx.lineTo(2, -5); ctx.lineTo(2, 18); ctx.lineTo(-2, 18); ctx.lineTo(-2, -5); ctx.lineTo(-7, -3); ctx.closePath();
    ctx.fillStyle = '#0057b8'; ctx.fill(); ctx.restore();
    const dirs = ['N', 'NNO', 'NO', 'ONO', 'O', 'OSO', 'SO', 'SSO', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    pill(ctx, `Wind ${dirs[Math.round(wc.wdir / 22.5) % 16]} ${wc.wspd} km/h`, W - 64, 136, 11, '#111', 'rgba(255,255,255,.9)');
  }
  // Maßstab (nur bei echter Karte sinnvoll)
  if (!BASES[S.e.map.base].layers.length) return;
  const y = H / 2, m = map.distance(map.containerPointToLatLng([W / 2, y]), map.containerPointToLatLng([W / 2 + 100, y])) / 100;
  const nice = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000, 10000, 20000, 50000];
  const len = nice.reduce((best, n) => (n / m <= 160 ? n : best), nice[0]);
  const px = len / m;
  ctx.fillStyle = 'rgba(255,255,255,.88)'; ctx.fillRect(10, H - 46, px + 20, 26);
  ctx.fillStyle = '#111'; ctx.fillRect(20, H - 30, px, 4); ctx.fillRect(20, H - 36, 2, 10); ctx.fillRect(20 + px - 2, H - 36, 2, 10);
  ctx.font = '700 11px Helvetica, Arial'; ctx.fillText(len >= 1000 ? len / 1000 + ' km' : len + ' m', 26, H - 35);
}

function drawSide(ctx, W, top, SW, H, stand) {
  ctx.fillStyle = '#f5f6f8'; ctx.fillRect(W, top, SW, H);
  ctx.fillStyle = '#111'; ctx.font = '700 16px Helvetica, Arial'; ctx.fillText('Einsatztagebuch und Zeichen', W + 16, top + 26);
  let y = top + 50;
  const rows = timelineEntries('karte').filter(r => r.t <= stand);
  ctx.font = '13px Helvetica, Arial';
  const lines = [];
  for (const r of rows) {
    const words = r.text.split(/\s+/); let line = ''; const out = [];
    for (const w of words) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > SW - 86) { out.push(line); line = w; } else line = t; }
    out.push(line);
    lines.push({ t: r.t, out, obj: r.type === 'obj' });
  }
  const maxY = top + H - 14;
  // Wenn zu viele, die neuesten zeigen
  let total = lines.reduce((s, l) => s + l.out.length * 17 + 6, 0), skip = 0;
  while (total > maxY - y && skip < lines.length) { total -= lines[skip].out.length * 17 + 6; skip++; }
  if (skip) { ctx.fillStyle = '#888'; ctx.fillText(`… ${skip} frühere Einträge`, W + 16, y); y += 22; }
  for (const l of lines.slice(skip)) {
    ctx.fillStyle = '#c8102e'; ctx.font = '700 13px Helvetica, Arial'; ctx.fillText(fmtTime(l.t), W + 16, y);
    ctx.fillStyle = l.obj ? '#555' : '#111'; ctx.font = (l.obj ? 'italic ' : '') + '13px Helvetica, Arial';
    l.out.forEach((s, i) => ctx.fillText(s, W + 66, y + i * 17));
    y += l.out.length * 17 + 6;
  }
}
