// Präsentation: Infoblöcke wählen, ohne dass dauerhaft ein Menü im Bild steht.
// Kleines Zeichen neben der Uhr öffnet ein Menü zum Anhaken; Tippen daneben schließt es, von selbst geht es nach 15 s zu.
// Block antippen = groß, nochmal = zurück.
// Die Auswahl gilt je Gerät (prefs.presAus), „groß“ nur bis zum Verlassen der Präsentation.
import { S, prefs, savePrefs } from './state.js';
import { $, toast } from './util.js';

const BLOCKS = [['#mapView', 'Lagekarte'], ['#floorView', 'Grundriss'], ['#presRadio', 'Funkskizze', 'Einsatzstellen'], ['#presForces', 'Kräfte'], ['#presSide', 'Wetter und Meldungen', 'Wetter']];
const SHOW_MS = 15000;
export const PICK_BTN = '<button class="pres-ico" data-pick aria-label="Infoblöcke auswählen" title="Infoblöcke auswählen"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 6 1.5 1.5L7.5 4.5M3 12.5l1.5 1.5 3-3M3 19l1.5 1.5 3-3M11.5 6H21M11.5 12.5H21M11.5 19H21"/></svg></button>';
let big = null, avail = [], redraw = () => {}, timer = 0;

// da: Blöcke mit Inhalt. Mindestens einer bleibt sichtbar, auch wenn alle gewählten gerade leer sind
export function sichtbar(da, aus, gross) {
  if (gross && da.includes(gross)) return [gross];
  const v = da.filter(id => !aus.includes(id));
  return v.length ? v : da.slice(0, 1);
}
// Aufteilung ohne Lagekarte oder mit nur einem Block → [Spalten, Zeilen, [[Spalte, Zeile], …]]
export function raster(n) {
  if (n <= 1) return [1, 1, [['1', 1]]];
  if (n === 2) return [2, 1, [['1', 1], ['2', 1]]];
  return [2, 2, [['1', 1], ['2', 1], [n === 3 ? '1 / -1' : '1', 2], ['2', 2]].slice(0, n)];
}
const aus = () => prefs.presAus || [];
export const presWahl = ids => { avail = ids; if (big && !ids.includes(big)) klein(); return sichtbar(ids, aus(), big); };
function klein() { big = null; delete $('#presFloors').dataset.one; }

export function presVerlassen() { klein(); zu(); }
function zu() { clearTimeout(timer); $('#presPick')?.remove(); }
function menu() {
  let el = $('#presPick');
  if (!el) { el = document.createElement('div'); el.id = 'presPick'; el.className = 'pres-pick'; $('main').append(el); }
  const v = sichtbar(avail, aus(), null);
  el.innerHTML = '<b>Anzeigen</b>' + BLOCKS.filter(b => avail.includes(b[0])).map(([id, n, afs]) => `<label><input type="checkbox" data-b="${id}" ${v.includes(id) ? 'checked' : ''}>${S.e?.afs && afs || n}</label>`).join('');
  clearTimeout(timer); timer = setTimeout(zu, SHOW_MS);
}
function schalten(id) {
  const v = sichtbar(avail, aus(), null);
  if (v.includes(id)) {
    if (v.length === 1) { menu(); return toast('Ein Block muss sichtbar bleiben', 2500); }
    prefs.presAus = [...aus().filter(x => x !== id), id];
  } else prefs.presAus = aus().filter(x => x !== id);
  savePrefs(); klein(); redraw(); menu();
}
function tippen(t) {
  if ($('#presPick')) return t.closest('#presPick') ? null : zu();
  if (big) { klein(); return redraw(); }
  const b = BLOCKS.find(([id]) => t.closest(id)); if (!b) return;
  big = b[0];
  const blatt = t.closest('.pf[data-fid]'); if (blatt) $('#presFloors').dataset.one = blatt.dataset.fid;   // Grundriss: nur das angetippte Geschoss
  redraw();
}

export function initPresBlocks(neu) {
  redraw = neu;
  const main = $('main'), an = () => document.body.dataset.mode === 'present', finger = new Set();
  let start = null;
  // Tippen von Verschieben und Zoomen der Karte unterscheiden
  main.addEventListener('pointerdown', e => {
    if (!an()) return;
    if (e.isPrimary) finger.clear();
    finger.add(e.pointerId);
    start = finger.size === 1 && !e.button ? { x: e.clientX, y: e.clientY, t: Date.now(), el: e.target } : null;
  }, true);
  const ende = e => finger.delete(e.pointerId);
  main.addEventListener('pointercancel', e => { ende(e); start = null; }, true);
  main.addEventListener('pointerup', e => {
    ende(e); const s = start; start = null;
    if (!an() || !s || Date.now() - s.t > 500 || Math.hypot(e.clientX - s.x, e.clientY - s.y) > 10) return;
    if (s.el.closest('button, a, input, label, .leaflet-popup')) return;
    setTimeout(() => { if (an()) tippen(s.el); }, 0);
  }, true);
  main.addEventListener('click', e => { if (e.target.closest('[data-pick]')) $('#presPick') ? zu() : menu(); });
  main.addEventListener('change', e => { const id = e.target.closest('#presPick') && e.target.dataset.b; if (id) schalten(id); });
}
