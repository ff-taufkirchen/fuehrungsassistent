// Karte der Flugzonen: amtliche Zonenbilder der dipul (WMS) über der Grundkarte des BKG. Kleine Vorschau auf der Seite, groß mit Abfrage per Antippen.
/* global L */
import { esc, sheet } from '../../js/util.js';
import { BASES } from '../../js/karten.js';
import { DIPUL, WICHTIGE, zonenHier, zoneText } from './umgebung.js';

const QUELLE = 'Zonen: DFS, BKG 2026 (dipul)';
function bauen(el, ll, opt, zoom) {
  const m = L.map(el, { maxZoom: 18, minZoom: 8, ...opt }).setView(ll, zoom);
  m.attributionControl.setPrefix(false);
  for (const d of BASES.basemap.layers) L.tileLayer(d.url, { maxNativeZoom: d.maxNativeZoom, attribution: d.attr }).addTo(m);
  const z = L.tileLayer.wms(DIPUL, { layers: WICHTIGE.map(k => 'dipul:' + k).join(','), format: 'image/png', transparent: true, version: '1.3.0', tileSize: 512, opacity: .75, attribution: QUELLE }).addTo(m);
  const kreis = L.circle(ll, { radius: 5000, color: '#1b3360', weight: 2, dashArray: '6 6', fill: false, interactive: false }).addTo(m);   // Suchumkreis
  const ort = L.circleMarker(ll, { radius: 9, color: '#fff', weight: 3, fillColor: '#c8102e', fillOpacity: 1, interactive: false }).addTo(m);
  const ro = new ResizeObserver(() => m.invalidateSize()); ro.observe(el); m.on('unload', () => ro.disconnect());
  return { m, z, setzen: p => { kreis.setLatLng(p); ort.setLatLng(p); } };
}

// Die Seite wird bei jeder Eingabe neu geschrieben. Die Vorschau bleibt bestehen und wird nur umgehängt, sonst lädt sie jedes Mal neu
let el = null, k = null, wo = '';
export function vorschau(platz, ll) {
  if (!platz) return;
  if (!el) { el = document.createElement('div'); el.className = 'fc-map'; }
  platz.prepend(el);
  if (!k) k = bauen(el, ll, { zoomControl: false, dragging: false, scrollWheelZoom: false, doubleClickZoom: false, touchZoom: false, boxZoom: false, keyboard: false }, 11);
  else if (wo !== String(ll)) { k.m.setView(ll, 11, { animate: false }); k.setzen(ll); }
  wo = String(ll);
}

export function gross(ll) {
  const s = sheet({ title: 'Flugzonen', wide: true, body: '<div class="fc-map gross"></div><p class="fc-antwort">Zone antippen, um Name und Höhe zu sehen.</p>' });
  const g = bauen(s.body.querySelector('.fc-map'), ll, {}, 12), aus = s.body.querySelector('.fc-antwort');
  s.onClose = () => g.m.remove();
  let nr = 0; const pin = L.circleMarker(ll, { radius: 7, color: '#1b3360', weight: 3, fillOpacity: 0, interactive: false });
  g.z.on('tileerror', () => { aus.textContent = 'Die Flugzonen sind gerade nicht erreichbar.'; });
  g.m.on('click', async e => {
    const n = ++nr; pin.setLatLng(e.latlng).addTo(g.m); aus.textContent = 'Wird abgefragt…';
    const l = await zonenHier([e.latlng.lat, e.latlng.lng]); if (n !== nr) return;
    aus.innerHTML = !l ? 'Gerade nicht erreichbar.' : l.length ? l.map(z => `<b>${esc(zoneText(z))}</b>`).join('<br>') : 'Hier ist keine der angezeigten Zonen verzeichnet.';
  });
}
