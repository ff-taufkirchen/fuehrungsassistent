// Notizen im Feuerwehrplan: freihändig eingezeichnet, nur auf diesem Gerät, nie im Sync oder Export.
// Bei laufendem Einsatz bleiben sie bis zum Einsatzende gespeichert (state.js löscht sie beim Abschließen und Löschen,
// sweepNotes beim Beenden für alle). Ohne Einsatz gibt es sie nur, solange der Plan offen ist.
// Strich: { c: Farbe, w: Breite, p: [[x, y], …] }, alles in Anteilen der Seitenbreite, damit es bei jeder Auflösung passt.
import { S, prefs, NOTES } from './state.js';

const roomNow = () => prefs.unitActive?.a?.room || null;
const read = id => { try { return JSON.parse(localStorage.getItem(NOTES + id)) || null; } catch { return null; } };

// Einsatz, zu dem neue Notizen gehören; null = nur solange der Plan offen ist
export const notesEinsatz = () => (S.e && !S.e.closed && !S.view ? S.e.id : null);
export const loadNotes = (eid, plan) => (eid && read(eid)?.plans?.[plan]) || {};
// pages: { Seite: [Striche] }. false = Speicher voll
export function saveNotes(eid, plan, pages) {
  if (!eid || notesEinsatz() !== eid) return true;
  const d = read(eid) || { plans: {} }, room = S.e.sync?.room;
  d.room = room && room === roomNow() ? room : null;
  const full = Object.entries(pages).filter(([, s]) => s.length);
  if (full.length) d.plans[plan] = Object.fromEntries(full); else delete d.plans[plan];
  try {
    if (Object.keys(d.plans).length) localStorage.setItem(NOTES + eid, JSON.stringify(d)); else localStorage.removeItem(NOTES + eid);
    return true;
  } catch { return false; }
}
// Für alle beendet: Auf den anderen Tablets wird der Einsatz dabei nicht als abgeschlossen gespeichert, die Notizen müssen trotzdem weg
export function sweepNotes() {
  for (const k of Object.keys(localStorage)) {
    if (!k.startsWith(NOTES)) continue;
    const room = read(k.slice(NOTES.length))?.room;
    if (room && room !== roomNow()) localStorage.removeItem(k);
  }
}

// Weiche Linie durch die Punkte; ein einzelner Punkt wird ein runder Fleck
export function strokePath(p) {
  if (p.length < 2) return `M${p[0]}l.00001 0`;
  let d = `M${p[0]}`;
  for (let i = 1; i < p.length - 1; i++) d += `Q${p[i]} ${(p[i][0] + p[i + 1][0]) / 2},${(p[i][1] + p[i + 1][1]) / 2}`;
  return d + `L${p[p.length - 1]}`;
}
// Trifft der Radierer (Punkt q, Radius r) den Strich?
export function hitsStroke(s, q, r) {
  const R = r + s.w / 2;
  return s.p.some((b, i) => {
    const a = s.p[i - 1] || b, dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy;
    const t = l ? Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / l)) : 0;
    return Math.hypot(q[0] - a[0] - t * dx, q[1] - a[1] - t * dy) <= R;
  });
}
