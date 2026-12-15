// Ton bei neuem Einsatz: Fünftonfolge nach ZVEI (je 70 ms), im Gerät erzeugt (keine Tondatei).
// Safari spielt Ton erst, nachdem das Gerät seit dem Start einmal berührt wurde → AudioContext beim ersten Tipp freischalten.
import { prefs, listEinsaetze } from './state.js';

const ZVEI = { 0: 2400, 1: 1060, 2: 1160, 3: 1270, 4: 1400, 5: 1530, 6: 1670, 7: 1830, 8: 2000, 9: 2200, R: 2600 };
export const ALARM_CODE = '13579';
let ctx = null;
const ac = () => { try { return ctx ||= new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } };
function unlock() {
  const c = ac(); if (!c) return;
  if (c.state === 'suspended') c.resume().catch(() => {});
  // ein stummer Puffer schaltet iOS dauerhaft frei
  try { const b = c.createBuffer(1, 1, 22050), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0); } catch {}
}
for (const t of ['pointerdown', 'touchend', 'keydown']) document.addEventListener(t, unlock, { capture: true, passive: true });

// Gleiche Ziffern hintereinander werden wie im Funk mit dem Wiederholton R gesendet
export function playFiveTone(code = ALARM_CODE) {
  if (prefs.einsatzTon === false) return;
  const c = ac(); if (!c) return;
  if (c.state === 'suspended') c.resume().catch(() => {});
  const digits = [...String(code)].map((d, i, a) => (i && d === a[i - 1] ? 'R' : d));
  const out = c.createGain(); out.gain.value = 0.35; out.connect(c.destination);
  let t = c.currentTime + 0.05;
  for (const d of digits) {
    const o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.value = ZVEI[d] || 1000;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.003);
    g.gain.setValueAtTime(1, t + 0.064); g.gain.linearRampToValueAtTime(0, t + 0.07);
    o.connect(g).connect(out); o.start(t); o.stop(t + 0.072);
    t += 0.07;
  }
}

// Nur beim ersten Öffnen eines Einsatzes auf diesem Gerät (neu angelegt, FE2-Alarm, von der Einheit eingebucht)
const SEEN = 'lk:seenEinsatz';
const seenList = () => { try { return JSON.parse(localStorage.getItem(SEEN)) || []; } catch { return []; } };
// Erster Start mit dieser Funktion: schon vorhandene Einsätze gelten als bekannt (kein Ton beim Wiederöffnen)
if (localStorage.getItem(SEEN) === null) localStorage.setItem(SEEN, JSON.stringify(listEinsaetze().map(x => x.id).slice(-200)));
export function einsatzOpened(id) {
  const seen = seenList(); if (seen.includes(id)) return;
  localStorage.setItem(SEEN, JSON.stringify([...seen, id].slice(-200)));
  playFiveTone();
}
