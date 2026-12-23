// Bild des Fahrzeugs: in der Verwaltung hochgeladen, auf der Startseite des FA beim eigenen Fahrzeug gezeigt.
// Eine SVG-Datei kann Skripte enthalten. Sie wird deshalb nur beim Hochladen über <img> gezeichnet (dort führt der Browser nichts aus
// und lädt nichts nach) und als fertiges PNG/JPEG gespeichert. Die SVG selbst verlässt das Gerät nicht.
// Ablage: lk_items, Raum „<Einheit>:bild“, Zeile fb:<Bild>, Ende-zu-Ende-verschlüsselt. Am Fahrzeug steht nur die Kennung (img).
// Ein Bild wird nie geändert, ein neues bekommt eine neue Kennung: Gleiche Kennung = Kopie auf dem Gerät ist aktuell.
import { prefs } from './state.js';
import { $, uid } from './util.js';
import { api } from './sync.js';
import * as E2E from './e2e.js';
import { loadFleet } from './fahrzeuge.js';
import { showTiles } from './kacheln.js';
import { vkey } from '../foerderstrecke/js/team.js';

const W = 720, H = 360, MAX = 250000, KEY = 'lk:fzbild', RAW = 15e6;
const SAFE = /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/;   // nur fertige Pixelbilder anzeigen, nie SVG
const room = () => prefs.unit.id + ':bild';

// ---------------------------------------------------------------- Hochladen (Verwaltung)
// Breite und Höhe fest eintragen, sonst zeichnet Safari SVG-Dateien ohne Größenangabe klein und unscharf
function sizedSvg(text) {
  const doc = new DOMParser().parseFromString(text, 'image/svg+xml'), svg = doc.documentElement;
  if (svg?.nodeName.replace(/^.*:/, '') !== 'svg' || doc.querySelector('parsererror')) throw new Error('Die SVG-Datei ist beschädigt');
  let [, , w, h] = (svg.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
  if (!(w > 0 && h > 0)) {
    w = parseFloat(svg.getAttribute('width')); h = parseFloat(svg.getAttribute('height'));
    if (!(w > 0 && h > 0)) throw new Error('In der SVG-Datei fehlt die Größe (viewBox)');
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  }
  const k = 1600 / Math.max(w, h);
  svg.setAttribute('width', Math.max(1, Math.round(w * k))); svg.setAttribute('height', Math.max(1, Math.round(h * k)));
  return new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' });
}
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; return [c, x]; }
// Leeren (durchsichtigen oder weißen) Rand abschneiden, damit das Fahrzeug die Kachel füllt
function bounds(x, w, h) {
  const d = x.getImageData(0, 0, w, h).data; let l = w, t = h, r = -1, b = -1;
  for (let i = 0, y = 0; y < h; y++) for (let q = 0; q < w; q++, i += 4) if (d[i + 3] > 12 && (d[i] < 248 || d[i + 1] < 248 || d[i + 2] < 248)) { if (q < l) l = q; if (q > r) r = q; if (y < t) t = y; if (y > b) b = y; }
  return r < 0 ? null : [l, t, r - l + 1, b - t + 1];
}
export async function readImage(file) {
  if (file.size > RAW) throw new Error('Die Datei ist zu groß (höchstens 15 MB)');
  const svg = /\.svg$/i.test(file.name) || file.type === 'image/svg+xml';
  if (!svg && !/^image\//.test(file.type)) throw new Error('Bitte eine SVG-Datei oder ein Bild wählen');
  const url = URL.createObjectURL(svg ? sizedSvg(await file.text()) : file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Das Bild lässt sich nicht öffnen')); i.src = url; });
    const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight)), w = Math.max(1, Math.round(img.naturalWidth * k)), h = Math.max(1, Math.round(img.naturalHeight * k));
    const [c, x] = canvas(w, h); x.drawImage(img, 0, 0, w, h);
    const b = bounds(x, w, h); if (!b) throw new Error('Auf dem Bild ist nichts zu sehen');
    const s = Math.min(W / b[2], H / b[3], 1), [o, y] = canvas(Math.max(1, Math.round(b[2] * s)), Math.max(1, Math.round(b[3] * s)));
    y.drawImage(c, ...b, 0, 0, o.width, o.height);
    const png = o.toDataURL('image/png'); if (png.length <= MAX) return png;
    y.globalCompositeOperation = 'destination-over'; y.fillStyle = '#fff'; y.fillRect(0, 0, o.width, o.height);   // Foto: kleiner als JPEG
    return o.toDataURL('image/jpeg', 0.82);
  } finally { URL.revokeObjectURL(url); }
}
export async function saveImage(src) {
  const id = uid(), { error } = await (await api()).from('lk_items').upsert([{ unit: prefs.unit.id, room: room(), id: 'fb:' + id, kind: 'fb', data: await E2E.seal({ src }), u: Date.now(), deleted: false }]);
  if (error) throw error;
  return id;
}
export async function removeImage(id) { if (id) await (await api()).from('lk_items').delete().eq('unit', prefs.unit.id).eq('room', room()).eq('id', 'fb:' + id); }
export async function loadImage(id) {
  const { data, error } = await (await api()).from('lk_items').select('id,data').eq('room', room()).eq('id', 'fb:' + id);
  if (error) throw error;
  const src = data?.[0]?.data && (await E2E.open(data[0].data)).src;
  return SAFE.test(src || '') ? src : null;
}

// ---------------------------------------------------------------- Anzeige (Startseite des FA): Bild und Kacheln des eigenen Fahrzeugs
const EVERY = 15 * 60e3;   // so oft nachsehen, ob es ein neues Bild gibt
let at = 0, seen = '', busy = false;
const mine = () => (prefs.unit?.id && prefs.unit.role !== 'guest' && prefs.myVeh ? vkey(prefs.myVeh.label || prefs.myVeh.text) : '');
const cached = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; } };
function keep(c) { try { if (c) localStorage.setItem(KEY, JSON.stringify(c)); else localStorage.removeItem(KEY); } catch { /* Speicher voll: Bild nur bis zum Neustart */ } }
function show() {
  const el = $('#homeVeh'); if (!el) return;
  const c = cached(), own = c && c.unit === prefs.unit?.id && c.veh === mine() ? c : null, src = SAFE.test(own?.src || '') ? own.src : '';
  showTiles(own?.tiles, !!own);
  if (el.hidden === !src && (el.firstChild?.src || '') === src) return;
  el.hidden = !src; el.textContent = '';
  if (src) { const i = new Image(); i.alt = prefs.myVeh.text || prefs.myVeh.label || 'Fahrzeug'; i.src = src; el.append(i); }
  window.dispatchEvent(new Event('resize'));   // Kartenvorschau daneben ist jetzt anders groß
}
// ok: mit der Einheit verbunden
export async function vehImage(ok) {
  show();
  const veh = mine(), unit = prefs.unit?.id;
  // Auch ohne eigenes Fahrzeug laden: loadFleet merkt sich die Fahrzeugtypen für Alarmfax und FE2
  if (!ok || !unit || prefs.unit.role === 'guest' || busy || (veh === seen && Date.now() - at < EVERY)) return;
  busy = true; at = Date.now(); seen = veh;
  try {
    const { list, bad } = await loadFleet(), f = list.find(x => vkey(x.name) === veh), c = cached(), same = c?.unit === unit && c.veh === veh;
    if (!veh) return;
    if (!f) { if (same && !bad) keep(null); }
    else {
      const n = { unit, veh, id: null, src: '', tiles: f.tiles || null };
      if (f.img && same && c.id === f.img) Object.assign(n, { id: c.id, src: c.src });
      keep(n); show();
      if (f.img && !n.id) { const src = await loadImage(f.img); if (src && prefs.unit?.id === unit) keep({ ...n, id: f.img, src }); }
    }
  } catch { at = Date.now() - EVERY + 60e3; /* in einer Minute noch einmal */ } finally { busy = false; }
  show();
  if (mine() && mine() !== veh) vehImage(ok);   // Fahrzeug inzwischen gewechselt
}
globalThis.addEventListener?.('lk:unitlost', () => { keep(null); seen = ''; show(); });
