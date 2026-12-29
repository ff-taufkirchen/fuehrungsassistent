// Einsatztagebuch und Logfile: eine Liste (e.log), die mit allen Tablets des Einsatzes abgeglichen wird.
// Ins Tagebuch gehört nur, was von Hand geschrieben wurde oder aus der Doku kommt (m: 1). Alles andere ist Logfile (logfile.js).
// Eintrag: { id, t, text, bem: Bemerkung, erf: ursprüngliche Zeit bei Nachträgen, ed: zuletzt geändert, w: Tablet, m: 1, el: Name des Einsatzleiters ab t }
import { S, loadEinsatz, persist, emit, refuse } from './state.js';
import { uid, fmtTime } from './util.js';

// Alle Zeilen, älteste zuerst; own = Tagebuch, sonst Logfile. null, wenn der Einsatz nicht (mehr) auf dem Gerät ist
export function diary(id) {
  const e = S.e?.id === id ? S.e : loadEinsatz(id);
  if (!e) return null;
  return e.log.map(l => ({ id: l.id, ts: l.t, text: l.text, bemerkung: l.bem || '', erfasst: l.erf || null, own: !!l.m, ed: l.ed || 0, von: l.w || '', ...(l.p ? { pos: l.p } : {}), ...(l.el !== undefined ? { el: l.el } : {}) }))
    .sort((a, b) => a.ts - b.ts);
}

// Ohne Rückgängig-Schritt: „Rückgängig“ auf der Karte darf keinen Tagebucheintrag löschen (siehe keepLog in state.js)
function change(fn) {
  if (refuse()) return false;
  const before = S.e.log;
  S.e.log = fn(before);
  try { persist(); } catch { S.e.log = before; return false; }   // Speicher voll
  emit();
  return true;
}
const spur = text => ({ id: uid(), t: Date.now(), text });   // Zeile fürs Logfile
export const addEntry = (text, bem = '') => {
  const x = { id: uid(), t: Date.now(), text, ...(bem ? { bem } : {}), m: 1 };
  return change(log => [...log, x]) ? x : null;
};
// v: { t, text, bem }; eine geänderte Uhrzeit gilt als Nachtrag, die erste Erfassungszeit bleibt vermerkt.
// nachtrag = false: Eintrag wandert von selbst mit (letzte Messung), das steht nicht im Logfile
export const editEntry = (id, v, nachtrag = true) => {
  const alt = S.e.log.find(l => l.id === id);
  if (!alt) return false;
  return change(log => [...log.map(l => {
    if (l.id !== id) return l;
    const x = { ...l, ...v, m: 1, ed: Math.max(Date.now(), (l.ed || 0) + 1) };
    if (!x.bem) delete x.bem;
    if (nachtrag && x.t !== l.t) x.erf = l.erf || l.t;
    return x;
  }), ...(nachtrag ? [spur(`Tagebucheintrag geändert, vorher ${fmtTime(alt.t)} Uhr: ${alt.text}${alt.bem ? ` (${alt.bem})` : ''}`)] : [])]);
};
export const removeEntry = id => change(log => {
  const alt = log.find(l => l.id === id), rest = log.filter(l => l.id !== id);
  return alt ? [...rest, spur(`Tagebucheintrag gelöscht, ${fmtTime(alt.t)} Uhr: ${alt.text}${alt.bem ? ` (${alt.bem})` : ''}`)] : rest;
});
