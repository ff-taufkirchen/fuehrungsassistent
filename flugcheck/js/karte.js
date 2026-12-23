// Karten im Schritt „Umgebung“ über der Grundkarte des BKG: „zonen“ = amtliche Flugzonen der dipul (WMS), „hind“ = Hindernisse und Landeplätze aus
// OpenStreetMap, dazu die amtlichen Zonen um Leitungen und Anlagen. Kleine Vorschau auf der Seite, groß mit Auskunft per Antippen.
/* global L */
import { esc, sheet } from '../../js/util.js';
import { BASES } from '../../js/karten.js';
import { kompass } from './kompass.js';
import { DIPUL, WICHTIGE, HINDERNISSE, zonenHier, zoneText, fundName, dirName } from './umgebung.js';

const ARTEN = {
  zonen: { titel: 'Flugzonen', ebenen: WICHTIGE, kreise: [5000], zoom: 11, tipp: 'Zone antippen, um Name und Höhe zu sehen.', leer: 'Hier ist keine der angezeigten Zonen verzeichnet.' },
  hind: { titel: 'Hindernisse und Landeplätze', ebenen: HINDERNISSE, kreise: [100, 500], zoom: 15, tipp: 'Leitung, Mast oder Landeplatz antippen. Landeplätze sind bis 5 km eingetragen, dafür herauszoomen.', leer: 'Hier ist nichts verzeichnet. Das heißt nicht, dass dort nichts steht.' },
};
const farbe = x => (x.platz ? '#1d5fd0' : /^Strommast|leitung$/.test(x.art) ? '#d0021b' : '#e67e00');
function bauen(el, art, ll, opt, zoom) {
  const A = ARTEN[art], m = L.map(el, { maxZoom: 18, minZoom: 8, ...opt }).setView(ll, zoom);
  m.attributionControl.setPrefix(false);
  for (const d of BASES.basemap.layers) L.tileLayer(d.url, { maxNativeZoom: d.maxNativeZoom, attribution: d.attr }).addTo(m);
  const z = L.tileLayer.wms(DIPUL, { layers: A.ebenen.map(k => 'dipul:' + k).join(','), format: 'image/png', transparent: true, version: '1.3.0', tileSize: 512, opacity: art === 'hind' ? .5 : .75, attribution: 'Zonen: DFS, BKG 2026 (dipul)' }).addTo(m);
  const kreise = A.kreise.map(r => L.circle(ll, { radius: r, color: '#1b3360', weight: 2, dashArray: '6 6', fill: false, interactive: false }).addTo(m));   // Suchumkreis bzw. Abstände
  const funde = L.layerGroup().addTo(m), ort = L.circleMarker(ll, { radius: 9, color: '#fff', weight: 3, fillColor: '#c8102e', fillOpacity: 1, interactive: false }).addTo(m);
  const ro = new ResizeObserver(() => m.invalidateSize()); ro.observe(el); m.on('unload', () => ro.disconnect());
  if (art === 'hind') m.attributionControl.addAttribution('© OpenStreetMap-Mitwirkende');
  return { m, z, setzen: p => { for (const k of kreise) k.setLatLng(p); ort.setLatLng(p); },
    zeigen(geo, tipp) {
      funde.clearLayers();
      // Leitungen zuerst, Masten und Plätze liegen darüber. Breite unsichtbare Linie darunter, damit man sie mit Handschuhen trifft
      for (const x of [...geo || []].sort((a, b) => !!b.l - !!a.l)) {
        const c = farbe(x), an = l => { l.addTo(funde); if (tipp) l.on('click', e => { L.DomEvent.stopPropagation(e); tipp(x, e.latlng); }); };
        if (x.l) { L.polyline(x.l, { color: '#fff', weight: 7, interactive: false }).addTo(funde); L.polyline(x.l, { color: c, weight: 4, interactive: false }).addTo(funde); if (tipp) an(L.polyline(x.l, { weight: 34, opacity: 0 })); }
        else { L.circleMarker(x.p, { radius: x.art === 'Strommast' ? 5 : 9, color: '#fff', weight: 2, fillColor: c, fillOpacity: 1, interactive: false }).addTo(funde); if (tipp) an(L.circleMarker(x.p, { radius: 20, stroke: false, fillOpacity: 0 })); }
      }
      ort.bringToFront();
    } };
}

// Die Seite wird bei jeder Eingabe neu geschrieben. Die Vorschauen bleiben bestehen und werden nur umgehängt, sonst laden sie jedes Mal neu
const klein = {};
export function vorschau(platz, art, ll, geo) {
  const v = klein[art] || (klein[art] = { el: Object.assign(document.createElement('div'), { className: 'fc-map' }) }), zoom = ARTEN[art].zoom;
  platz.prepend(v.el);
  if (!v.k) v.k = bauen(v.el, art, ll, { zoomControl: false, dragging: false, scrollWheelZoom: false, doubleClickZoom: false, touchZoom: false, boxZoom: false, keyboard: false }, zoom);
  else if (v.wo !== String(ll)) { v.k.m.setView(ll, zoom, { animate: false }); v.k.setzen(ll); }
  v.wo = String(ll);
  const s = art === 'hind' ? JSON.stringify(geo || []) : '';
  if (s && v.s !== s) { v.k.zeigen(geo); v.s = s; }
}

// Karte mit der Blickrichtung drehen. Leaflet kann das nicht selbst: Das Kartenfeld wird größer als der Rahmen und per CSS gedreht, Tipps werden zurückgerechnet.
// Die Mitte ist der eigene Standort, solange er höchstens 2 km vom Einsatzort entfernt ist
function mitdrehen(rahmen, feld, m, ll, melden) {
  const knopf = Object.assign(document.createElement('button'), { className: 'fc-dreh', type: 'button' }), nord = Object.assign(document.createElement('i'), { className: 'fc-nord', textContent: 'N', hidden: true });
  rahmen.append(m._controlContainer, knopf, nord);   // Knöpfe und Quellenangabe drehen nicht mit
  let stopp = null, uhr = null, w = 0, ich = null; const punkt = L.circleMarker(ll, { radius: 8, color: '#fff', weight: 3, fillColor: '#14853a', fillOpacity: 1, interactive: false });
  m.mouseEventToContainerPoint = e => {
    const r = rahmen.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2, a = stopp ? w * Math.PI / 180 : 0;
    return L.point(feld.clientWidth / 2 + x * Math.cos(a) - y * Math.sin(a), feld.clientHeight / 2 + x * Math.sin(a) + y * Math.cos(a));
  };
  const text = t => { knopf.textContent = t; knopf.classList.toggle('on', !!stopp); knopf.setAttribute('aria-pressed', !!stopp); };
  function aus() {
    stopp?.(); stopp = null; if (uhr != null) navigator.geolocation.clearWatch(uhr); uhr = null; ich = null; punkt.remove();
    feld.classList.remove('dreht'); feld.style.transform = ''; nord.hidden = true; m.dragging.enable(); m.options.touchZoom = m.options.scrollWheelZoom = m.options.doubleClickZoom = true; text('Mitdrehen');
  }
  function an() {
    stopp = kompass(g => { w = g; feld.style.transform = `rotate(${-g}deg)`; nord.style.transform = `rotate(${-g}deg)`; nord.hidden = false; text(`Blick nach ${dirName(((g % 360) + 360) % 360)}`); }, t => { aus(); melden(t); });
    feld.classList.add('dreht'); m.dragging.disable(); m.options.touchZoom = m.options.scrollWheelZoom = m.options.doubleClickZoom = 'center'; m.setView(ll, m.getZoom(), { animate: false });
    text('Kompass startet…'); melden('Gerät flach halten, oben ist deine Blickrichtung, der grüne Punkt bist du. Neben Fahrzeugen und Stahl zeigt der Kompass falsch.');
    if (navigator.geolocation) uhr = navigator.geolocation.watchPosition(p => {
      const q = [p.coords.latitude, p.coords.longitude]; if (!stopp || p.coords.accuracy > 100) return;
      if (m.distance(q, ll) > 2000) { if (ich !== false) melden('Du bist weit vom Einsatzort entfernt. Die Mitte der Karte bleibt der Einsatzort.'); ich = false; return; }
      ich = q; punkt.setLatLng(q).addTo(m); punkt.bringToFront(); m.setView(q, m.getZoom(), { animate: false });
    }, () => { if (stopp) melden('Dein Standort ist nicht verfügbar. Die Mitte der Karte bleibt der Einsatzort.'); }, { enableHighAccuracy: true, maximumAge: 5000 });
  }
  knopf.onclick = () => (stopp ? aus() : an()); text('Mitdrehen');
  return { aus, ich: () => ich || null };
}

export function gross(art, ll, geo) {
  const A = ARTEN[art], s = sheet({ title: A.titel, wide: true, body: `<div class="fc-map gross"><div class="fc-feld"></div></div><p class="fc-antwort">${A.tipp}</p>` });
  const rahmen = s.body.querySelector('.fc-map'), feld = rahmen.firstChild, g = bauen(feld, art, ll, {}, art === 'zonen' ? 12 : 16), aus = s.body.querySelector('.fc-antwort');
  const dreh = art === 'hind' ? mitdrehen(rahmen, feld, g.m, ll, t => { aus.textContent = t; }) : null;
  s.onClose = () => { dreh?.aus(); g.m.remove(); };
  let nr = 0; const pin = L.circleMarker(ll, { radius: 7, color: '#1b3360', weight: 3, fillOpacity: 0, interactive: false });
  g.z.on('tileerror', () => { aus.textContent = 'Die amtlichen Zonen sind gerade nicht erreichbar.'; });
  if (art === 'hind') g.zeigen(geo, (x, p) => { nr++; pin.setLatLng(x.p || p).addTo(g.m); const ich = dreh.ich(); aus.innerHTML = `<b>${esc(fundName(x))}</b>${ich ? `<br>${Math.round(g.m.distance(ich, x.p || p) / 10) * 10} m von dir` : ''}`; });
  g.m.on('click', async e => {
    const n = ++nr; pin.setLatLng(e.latlng).addTo(g.m); aus.textContent = 'Wird abgefragt…';
    const l = await zonenHier([e.latlng.lat, e.latlng.lng], A.ebenen); if (n !== nr) return;
    aus.innerHTML = !l ? 'Gerade nicht erreichbar.' : l.length ? l.map(z => `<b>${esc(zoneText(z))}</b>`).join('<br>') : A.leer;
  });
}
