// Bildschirmschoner auf der Startseite: Wehr-Logo, Fahrzeug, Uhrzeit und Datum.
// Springt nach prefs.saverMin Minuten ohne Berührung an (0 = aus), verschwindet bei Antippen, Alarm oder Einsatzstart.
import { prefs } from './state.js';
import { $, esc } from './util.js';

export const SAVER_OPTS = [0, 1, 2, 5, 10, 15, 30];
const mins = () => prefs.saverMin ?? 5;
let last = Date.now(), el;

export function initSaver() {
  el = document.createElement('div');
  el.id = 'saver'; el.hidden = true;
  el.innerHTML = `<div class="sv-box"><img src="doku/icons/logo.png" alt=""><b data-t></b><span data-d></span><em data-u></em></div><small class="sv-hint">Antippen zum Fortfahren</small>`;
  document.body.append(el);
  // Antippen beendet den Schoner und wird nicht an die Startseite weitergereicht: Der Schoner verschwindet erst beim
  // Loslassen, und der Klick, den der Browser danach erzeugt, wird verschluckt (sonst löst er darunter z. B. „Neuer Einsatz“ aus)
  let swallow = 0;
  const eat = ev => { if (Date.now() < swallow && !(el.contains(ev.target) && !el.hidden)) { ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation(); } };
  for (const t of ['click', 'pointerup', 'mouseup', 'touchend']) document.addEventListener(t, eat, { capture: true, passive: false });
  const stop = ev => { if (el.hidden) return; ev.preventDefault(); ev.stopPropagation(); swallow = Date.now() + 700; };
  el.addEventListener('pointerdown', stop); el.addEventListener('touchstart', stop, { passive: false });
  el.addEventListener('pointerup', ev => { if (el.hidden) return; ev.preventDefault(); ev.stopPropagation(); swallow = Date.now() + 700; hide(); });
  el.addEventListener('click', ev => { ev.preventDefault(); ev.stopPropagation(); if (!el.hidden) hide(); });
  for (const t of ['pointerdown', 'keydown', 'wheel', 'touchstart']) document.addEventListener(t, () => { last = Date.now(); }, { capture: true, passive: true });
  // Einsatz geöffnet (z. B. automatisch durch Alarm oder andere Tablets der Einheit) → weg
  new MutationObserver(() => { if (document.body.dataset.screen !== 'home') hide(); }).observe(document.body, { attributes: true, attributeFilter: ['data-screen'] });
  window.addEventListener('lk:alarm', hide);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) last = Date.now(); });
  setInterval(check, 1000);
}

// nie während eines Einsatzes: läuft einer in der Einheit oder wartet ein FE2-Alarm, bleibt die Startseite sichtbar
const busy = () => !!document.querySelector('#unitBar [data-go]') || !!(document.getElementById('fe2Bar') && !document.getElementById('fe2Bar').hidden);
export function hide() { if (!el || el.hidden) return; el.hidden = true; last = Date.now(); }
function show() {
  el.hidden = false; render();
}
function check() {
  if (!el) return;
  if (!el.hidden) { if (busy()) return hide(); render(); return; }
  const m = mins();
  if (!m || document.body.dataset.screen !== 'home' || document.hidden || document.querySelector('.sheet-wrap') || busy()) return;
  if (Date.now() - last >= m * 60e3) show();
}
function render() {
  const d = new Date();
  el.querySelector('[data-t]').textContent = d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  el.querySelector('[data-d]').textContent = d.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const v = prefs.myVeh, u = v ? (v.label || v.text) : '';
  el.querySelector('[data-u]').innerHTML = u ? esc(u) : '';
}
