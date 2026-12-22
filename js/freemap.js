// Freie Karte: Karte ohne Einsatz ansehen (Adresse suchen, Standort, Hydranten). Es wird nichts gespeichert außer dem Ausschnitt.
import { prefs, savePrefs } from './state.js';
import { $, esc, sheet, toast, promptDlg } from './util.js';
import { hydIcon } from './mapmode.js';
import { BASES } from './karten.js';
import * as HYD from './hydranten.js';
import { ICON } from './icons.js';
import { plans, openViewer, isGas } from './plaene.js';

const HYD_MINZ = 15, START = { c: [48.3445, 12.13], z: 14 };   // Taufkirchen (Vils)
let map, baseLayers = [], hydLayer, locLayer, planLayer, prevPlans, hydTimer = 0;

export function openFreeMap() {
  document.body.dataset.screen = 'freemap';
  if (!map) init(); else map.invalidateSize();
}
function close() { document.body.dataset.screen = 'home'; refreshPreview(); }

// Kartenvorschau auf der Startseite: nur Anzeige, Antippen öffnet die Karte
let prev, prevBase = [], prevKey = '';
export function initPreview() {
  const el = $('#homeMap'); if (!el || prev) return;
  prev = L.map('homeMapEl', { zoomControl: false, attributionControl: false, dragging: false, touchZoom: false, scrollWheelZoom: false,
    doubleClickZoom: false, boxZoom: false, keyboard: false, tap: false, zoomSnap: 0 });
  prevPlans = L.layerGroup().addTo(prev); drawPlans(prevPlans, false);
  el.addEventListener('click', openFreeMap);
  refreshPreview();
}
export function refreshPreview() {
  if (!prev) return;
  const v = prefs.freeMap || {}, key = BASES[v.base] ? v.base : 'hybrid';
  if (key !== prevKey) {
    prevBase.forEach(l => l.remove()); prevKey = key;
    prevBase = BASES[key].layers.map(d => L.tileLayer(d.url, { maxNativeZoom: d.maxNativeZoom, maxZoom: 21, crossOrigin: d.cors ? 'anonymous' : undefined }).addTo(prev));
  }
  prev.invalidateSize();
  prev.setView(v.c || START.c, Math.min(v.z || START.z, 16), { animate: false });
}
window.addEventListener('resize', () => { if (prev && document.body.dataset.screen === 'home') { clearTimeout(prev._rt); prev._rt = setTimeout(refreshPreview, 200); } });

function init() {
  map = L.map('freeMapEl', { zoomControl: false, zoomSnap: 0, zoomDelta: 0.5, maxZoom: 21, minZoom: 3, tap: false, boxZoom: false });
  map.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
  L.control.scale({ imperial: false, position: 'bottomright', maxWidth: 160 }).addTo(map);
  map.createPane('hyd').style.zIndex = 380;
  hydLayer = L.layerGroup().addTo(map);
  locLayer = L.layerGroup().addTo(map);
  planLayer = L.layerGroup().addTo(map);
  drawPlans(planLayer, true);
  setBase(prefs.freeMap?.base || 'hybrid');
  const v = prefs.freeMap || {};
  map.setView(v.c || START.c, v.z || START.z);
  map.on('moveend', () => {
    const c = map.getCenter();
    prefs.freeMap = { ...prefs.freeMap, c: [c.lat, c.lng], z: map.getZoom() }; savePrefs();
    clearTimeout(hydTimer); hydTimer = setTimeout(drawHyd, 150);
  });
  drawHyd();
  const fabs = $('#freeMapFabs');
  fabs.innerHTML = `<button class="fab" data-a="search" title="Adresse suchen">${ICON.search}</button>
    <button class="fab" data-a="base" title="Kartenart">${ICON.layers}</button>
    <button class="fab" data-a="locate" title="Mein Standort">${ICON.locate}</button>`;
  fabs.addEventListener('click', e => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'search') search();
    if (a === 'base') baseDlg();
    if (a === 'locate') locate();
  });
  $('#freeMapBack').addEventListener('click', close);
}

function setBase(key) {
  if (!BASES[key]) key = 'hybrid';
  baseLayers.forEach(l => l.remove());
  baseLayers = BASES[key].layers.map(d => L.tileLayer(d.url, { maxNativeZoom: d.maxNativeZoom, maxZoom: 21, attribution: d.attr, crossOrigin: d.cors ? 'anonymous' : undefined }).addTo(map));
  prefs.freeMap = { ...prefs.freeMap, base: key }; savePrefs();
}
function baseDlg() {
  const cur = prefs.freeMap?.base || 'hybrid';
  const sh = sheet({ title: 'Kartenart', body: `<div class="list">${Object.entries(BASES).filter(([k]) => k !== 'none')
    .map(([k, b]) => `<button class="list-btn ${k === cur ? 'on' : ''}" data-k="${k}">${esc(b.name)}</button>`).join('')}</div>
    <label class="check"><input type="checkbox" name="hyd" ${prefs.hydrants !== false ? 'checked' : ''}> Hydranten und Rettungstreffpunkte (OpenStreetMap) anzeigen</label>` });
  sh.body.addEventListener('click', e => { const k = e.target.closest('[data-k]')?.dataset.k; if (k) { setBase(k); sh.close(); } });
  sh.body.addEventListener('change', e => { if (e.target.name === 'hyd') { prefs.hydrants = e.target.checked; savePrefs(); drawHyd(); } });
}

async function search() {
  const v = await promptDlg('Adresse suchen', '', 'Straße, Ort');
  if (!v) return;
  try {
    const x = (await (await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=de&countrycodes=de&q=${encodeURIComponent(v)}`)).json())[0];
    if (!x) return toast('Adresse nicht gefunden');
    map.setView([+x.lat, +x.lon], 18);
    HYD.near([+x.lat, +x.lon]).then(ok => ok && drawHyd(false)).catch(() => {});
  } catch { toast('Adresssuche nicht erreichbar (offline?)'); }
}

function locate() {
  if (!navigator.geolocation) return toast('Standort nicht verfügbar');
  toast('Standort wird ermittelt…');
  navigator.geolocation.getCurrentPosition(p => {
    const ll = [p.coords.latitude, p.coords.longitude];
    locLayer.clearLayers();
    L.circle(ll, { radius: p.coords.accuracy, color: '#0a84ff', weight: 1, fillOpacity: 0.1, interactive: false }).addTo(locLayer);
    L.circleMarker(ll, { radius: 7, color: '#fff', weight: 3, fillColor: '#0a84ff', fillOpacity: 1, interactive: false }).addTo(locLayer);
    map.setView(ll, Math.max(map.getZoom(), 17));
  }, () => toast('Standort konnte nicht ermittelt werden'), { enableHighAccuracy: true, timeout: 15000 });
}

async function drawHyd(fetchMissing = true) {
  hydLayer.clearLayers();
  const HATTR = 'Hydranten © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
  map.attributionControl.removeAttribution(HATTR);
  if (prefs.hydrants === false || map.getZoom() < HYD_MINZ) return;
  map.attributionControl.addAttribution(HATTR);
  const p = map.getBounds().pad(0.15), b = { s: p.getSouth(), w: p.getWest(), n: p.getNorth(), e: p.getEast() };
  const z = map.getZoom(), sz = z >= 18 ? 30 : z >= 17 ? 26 : 22;
  for (const [id, lat, lon, kind, dn, ref, info] of HYD.within(b)) {
    const dnTxt = String(dn).replace(/^(DN|dn)\s*/, '');
    L.marker([lat, lon], { pane: 'hyd', keyboard: false,
      icon: L.divIcon({ className: 'hyd-icon', iconSize: [sz, sz], iconAnchor: [sz / 2, sz / 2],
        html: `${hydIcon(kind, sz)}${kind === 'rtp' ? (ref ? `<span class="hyd-dn rtp">${esc(ref)}</span>` : '') : dnTxt && z >= 17 ? `<span class="hyd-dn">${esc(dnTxt)}</span>` : ''}` }),
    }).on('click', () => sheet({ title: HYD.KIND_NAME[kind] || 'Hydrant', body: `<div class="list">
        ${dn ? `<div class="kv"><b>Nennweite</b> DN ${esc(dnTxt)}</div>` : ''}${ref ? `<div class="kv"><b>Nummer</b> ${esc(ref)}</div>` : ''}
        ${info ? `<div class="kv">${esc(info)}</div>` : ''}<div class="kv"><b>Lage</b> ${lat.toFixed(5)}, ${lon.toFixed(5)}</div></div>
        <div class="hint">Daten: © OpenStreetMap-Mitwirkende, ohne Gewähr (Objekt-Nr. ${id}).</div>` }))
      .addTo(hydLayer);
  }
  if (fetchMissing && await HYD.ensure(b).catch(() => false)) drawHyd(false);
}

// Feuerwehrpläne mit Lage als „FwP“-Marker (wie auf der Lagekarte); Antippen öffnet den Plan
function drawPlans(layer, click) {
  if (!layer) return;
  layer.clearLayers();
  for (const p of plans()) if (p.ll && !isGas(p)) {
    const m = L.marker(p.ll, { icon: L.divIcon({ className: 'fwp-icon', iconSize: [34, 24], iconAnchor: [17, 12], html: `<div class="fwp" title="${esc(p.name)}">FwP</div>` }), keyboard: false, interactive: click });
    if (click) m.bindTooltip(esc(p.name), { direction: 'top', offset: [0, -10] }).on('click', () => openViewer(p.id));
    m.addTo(layer);
  }
}
window.addEventListener('lk:plans', () => { drawPlans(planLayer, true); drawPlans(prevPlans, false); });
