// Einsatztagebuch: eine gemeinsame Liste für Lagekarte und Doku. Sie liegt in e.log und wird mit allen Tablets des
// Einsatzes abgeglichen. Eintrag: { id, t, text, bem: Bemerkung, erf: ursprüngliche Zeit bei Nachträgen, m: 1 = von Hand }
import { S, loadEinsatz, persist, emit, refuse } from './state.js';
import { uid } from './util.js';

// Alle Einträge samt Zeichen der Lagekarte, älteste zuerst; null, wenn der Einsatz nicht (mehr) auf dem Gerät ist
export function diary(id, objText) {
  const e = S.e?.id === id ? S.e : loadEinsatz(id);
  if (!e) return null;
  return [
    ...e.log.map(l => ({ id: l.id, ts: l.t, text: l.text, bemerkung: l.bem || '', erfasst: l.erf || null, own: !!l.m })),
    ...e.map.objects.filter(o => o.t).map(o => ({ id: o.id, ts: o.t, text: objText(o), bemerkung: '', erfasst: null, own: false, map: true })),
  ].sort((a, b) => a.ts - b.ts);
}

// Ohne Rückgängig-Schritt: „Rückgängig“ auf der Karte darf keinen Tagebucheintrag löschen (siehe keepOwn in state.js)
function change(fn) {
  if (refuse()) return false;
  const before = S.e.log;
  S.e.log = fn(before);
  try { persist(); } catch { S.e.log = before; return false; }   // Speicher voll
  emit();
  return true;
}
export const addEntry = (text, bem = '') => {
  const x = { id: uid(), t: Date.now(), text, ...(bem ? { bem } : {}), m: 1 };
  return change(log => [...log, x]) ? x : null;
};
// v: { t, text, bem }; eine geänderte Uhrzeit gilt als Nachtrag, die erste Erfassungszeit bleibt vermerkt.
// nachtrag = false: Eintrag wandert von selbst mit (letzte Messung)
export const editEntry = (id, v, nachtrag = true) => {
  if (!S.e.log.some(l => l.id === id)) return false;
  return change(log => log.map(l => {
    if (l.id !== id) return l;
    const x = { ...l, ...v, m: 1 };
    if (!x.bem) delete x.bem;
    if (nachtrag && x.t !== l.t) x.erf = l.erf || l.t;
    return x;
  }));
};
export const removeEntry = id => change(log => log.filter(l => l.id !== id));
