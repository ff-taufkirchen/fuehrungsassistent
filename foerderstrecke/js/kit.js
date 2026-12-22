// Gemeinsame Teile der beiden Fahransichten (layview.js mit geplanter Strecke, freeview.js ohne): GPS, Ton, Stoppschild, mitdrehende Karte.
import { $ } from '../../js/util.js';

// ---------------------------------------------------------------- Standort und Bildschirmsperre
let gps = null;            // { fix, err, id, wake }
export function startGps(fix, err) { stopGps(); gps = { fix, err, id: null, wake: null }; listen(); }
function listen() {
  const g = gps; if (g.id != null) navigator.geolocation.clearWatch(g.id);
  g.id = navigator.geolocation.watchPosition(p => gps === g && g.fix(p), e => { if (gps === g && e.code === 1) g.err('Der Zugriff auf den Standort ist nicht erlaubt. Bitte in den Einstellungen des Geräts für diese App freigeben.'); else if (gps === g) g.err(null); }, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
  navigator.wakeLock?.request('screen').then(w => { if (gps === g) g.wake = w; else w.release(); }).catch(() => {});
}
export function stopGps() { if (!gps) return; if (gps.id != null) navigator.geolocation.clearWatch(gps.id); gps.wake?.release?.().catch(() => {}); gps = null; }
// Zurück aus dem Hintergrund: GPS und Bildschirmsperre laufen dort nicht weiter
document.addEventListener('visibilitychange', () => { if (gps && document.visibilityState === 'visible') listen(); });

// ---------------------------------------------------------------- Ton (iPhone: erst nach einem Tipp erlaubt, deshalb sound() beim Start)
let ac = null, ring = null;
export function sound() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume?.().catch(() => {}); const s = ac.createBufferSource(); s.buffer = ac.createBuffer(1, 1, 22050); s.connect(ac.destination); s.start(0); } catch { /* ohne Ton */ }
}
export function tone(list) {
  if (!ac) return; if (ac.state !== 'running') ac.resume?.().catch(() => {});
  for (const [f, at, len] of list) { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(0.4, t); g.gain.setValueAtTime(0.4, t + len - 0.02); g.gain.linearRampToValueAtTime(0, t + len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len); }
}
export function alarm() {
  let n = 0; const go = () => { if (++n > 20) { hush(); return; } tone([[1000, 0, 0.25], [700, 0.3, 0.25], [1000, 0.6, 0.25]]); navigator.vibrate?.([300, 100, 300]); };
  hush(); ring = setInterval(go, 1500); go();
}
export function hush() { if (ring) { clearInterval(ring); ring = null; } }
export const ringing = () => !!ring;

// ---------------------------------------------------------------- Stoppschild wie Zeichen 206 der StVO
const oct = (r, w) => `<path d="${[...Array(8)].map((_, i) => { const a = (22.5 + 45 * i) * Math.PI / 180; return `${i ? 'L' : 'M'}${(100 + r * Math.cos(a)).toFixed(1)} ${(100 + r * Math.sin(a)).toFixed(1)}`; }).join('')}Z" fill="${w}"/>`;
export const SIGN = `<svg class="sign" viewBox="0 0 200 200" aria-label="STOP">${oct(106, '#fff')}${oct(99, '#c8102e')}<text x="100" y="124" text-anchor="middle" textLength="158" lengthAdjust="spacingAndGlyphs" font-size="68" font-weight="800" fill="#fff">STOP</text></svg>`;

// ---------------------------------------------------------------- Karte: Fahrtrichtung oben, eigener Standort fest im unteren Drittel
let map = null, lines, rot = 0, st = {};
export const icon = (cls, html) => L.divIcon({ className: cls, html, iconSize: [44, 44], iconAnchor: [22, 22] });
export function resetMap() { st = {}; }           // neue Fahrt
// here: Kartenmitte, dir: Fahrtrichtung in Grad oder null, me: eigenen Standort zeigen, sig: Kennung des Inhalts, draw(lines) zeichnet ihn neu
export function drawMap({ here, dir, me, sig, draw, addBase }) {
  const box = $('#layMap'), el = $('#layRot'); if (!box.clientHeight) return;
  if (!map) { map = L.map(el, { zoomControl: false, attributionControl: false, dragging: false, touchZoom: false, scrollWheelZoom: false, doubleClickZoom: false, boxZoom: false, keyboard: false, zoomSnap: 0, maxZoom: 21, tap: false }); lines = L.layerGroup().addTo(map); }
  // Quadrat um den Standort, groß genug für jede Drehung
  const w = box.clientWidth, h = box.clientHeight, py = h * 0.7, size = Math.ceil(2 * Math.hypot(w / 2, py));
  if (st.size !== size + 'x' + w) { st.size = size + 'x' + w; Object.assign(el.style, { width: size + 'px', height: size + 'px', left: (w - size) / 2 + 'px', top: py - size / 2 + 'px' }); $('#layMe').style.top = py + 'px'; map.invalidateSize({ animate: false }); }
  if (!st.base) { st.base = true; st.attr = addBase(map); }
  const at = $('#layAttr'); if (at && at.textContent !== st.attr) at.textContent = st.attr;
  const pos = here.join(); if (pos !== st.pos) { const first = !st.pos; st.pos = pos; if (first) map.setView(here, 17.5, { animate: false }); else map.panTo(here, { animate: true, duration: 0.8, easeLinearity: 1 }); }
  if (dir != null) { const d = ((-dir - rot + 540) % 360 + 360) % 360 - 180; rot += d; el.style.transform = `rotate(${rot}deg)`; el.style.setProperty('--back', `${-rot}deg`); }
  $('#layMe').toggleAttribute('hidden', !me);     // SVG kennt .hidden nicht
  if (sig === st.sig) return; st.sig = sig; lines.clearLayers(); draw(lines);
}
