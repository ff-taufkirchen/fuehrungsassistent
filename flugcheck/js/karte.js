// Karten im Schritt „Umgebung“ über der Grundkarte des BKG: „zonen“ = amtliche Flugzonen der dipul (WMS), „hind“ = Hindernisse und Landeplätze aus
// OpenStreetMap, dazu die amtlichen Zonen um Leitungen und Anlagen. Kleine Vorschau auf der Seite, groß mit Auskunft per Antippen.
/* global L */
import { esc, sheet } from '../../js/util.js';
import { BASES } from '../../js/karten.js';
import { DIPUL, WICHTIGE, HINDERNISSE, zonenHier, zoneText, fundName } from './umgebung.js';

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

export function gross(art, ll, geo) {
  const A = ARTEN[art], s = sheet({ title: A.titel, wide: true, body: `<div class="fc-map gross"></div><p class="fc-antwort">${A.tipp}</p>` });
  const g = bauen(s.body.querySelector('.fc-map'), art, ll, {}, art === 'zonen' ? 12 : 16), aus = s.body.querySelector('.fc-antwort');
  s.onClose = () => g.m.remove();
  let nr = 0; const pin = L.circleMarker(ll, { radius: 7, color: '#1b3360', weight: 3, fillOpacity: 0, interactive: false });
  g.z.on('tileerror', () => { aus.textContent = 'Die amtlichen Zonen sind gerade nicht erreichbar.'; });
  if (art === 'hind') g.zeigen(geo, (x, p) => { nr++; pin.setLatLng(x.p || p).addTo(g.m); aus.innerHTML = `<b>${esc(fundName(x))}</b>`; });
  g.m.on('click', async e => {
    const n = ++nr; pin.setLatLng(e.latlng).addTo(g.m); aus.textContent = 'Wird abgefragt…';
    const l = await zonenHier([e.latlng.lat, e.latlng.lng], A.ebenen); if (n !== nr) return;
    aus.innerHTML = !l ? 'Gerade nicht erreichbar.' : l.length ? l.map(z => `<b>${esc(zoneText(z))}</b>`).join('<br>') : A.leer;
  });
}
