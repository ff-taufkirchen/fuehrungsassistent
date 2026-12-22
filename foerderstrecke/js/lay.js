// Schlauch verlegen: Standort auf die Strecke übertragen, nächsten Halt und Restmeter bestimmen. Reine Rechnung (tools/test-lay.mjs).
import { pointAt } from './calc.js';
export const STOP = 10;        // ab so vielen Restmetern „STOPP“ (GPS am Handy: meist 5 bis 10 m genau)
export const SOON = 50;        // Vorwarnung
export const OFF = 50;         // weiter weg von der Strecke gibt es keine Restmeter
export const BAD = 40;         // schlechtere GPS-Genauigkeit in m wird nicht verwendet

// Nächster Punkt der Strecke. last = letzte Stelle in m: Wo die Strecke nah an sich selbst vorbeiführt, zählt der Ast, auf dem man gerade ist
export function project(pts, cum, ll, last = null) {
  const kx = 111320 * Math.cos(ll[0] * Math.PI / 180), ky = 110540, c = [];
  for (let i = 1; i < pts.length; i++) {
    const ax = (pts[i - 1][1] - ll[1]) * kx, ay = (pts[i - 1][0] - ll[0]) * ky, dx = (pts[i][1] - pts[i - 1][1]) * kx, dy = (pts[i][0] - pts[i - 1][0]) * ky;
    const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / ((dx * dx + dy * dy) || 1)));
    c.push({ d: Math.hypot(ax + dx * t, ay + dy * t), m: cum[i - 1] + (cum[i] - cum[i - 1]) * t });
  }
  const min = Math.min(...c.map(x => x.d)), near = c.filter(x => x.d <= min + (last == null ? 0 : 15));
  return near.reduce((a, b) => (last == null ? b.d < a.d : Math.abs(b.m - last) < Math.abs(a.m - last)) ? b : a);
}
// dir = 1: von der Wasserentnahme zur Einsatzstelle, -1: umgekehrt
export const nextStop = (slots, m, dir) => (dir > 0 ? slots : [...slots].reverse()).find(s => (s.m - m) * dir > STOP) || null;
export const after = (slots, k, dir) => slots[slots.findIndex(s => s.k === k) + dir] || null;
export const rest = (s, m, dir) => (s.m - m) * dir;
// Zu welchem Platz gehört der Abschnitt, der am Halt k endet? („Leitung liegt“ steht am Anfang des Abschnitts)
export const lineOf = (slots, k, dir) => (dir > 0 ? slots[slots.findIndex(s => s.k === k) - 1]?.k : k) ?? null;
// Anzeige runden: weit weg auf 5 m, sonst springt die Zahl ständig
export const shown = m => (m > SOON ? Math.round(m / 5) * 5 : Math.max(0, Math.round(m)));

// Fahrtrichtung in Grad (0 = Norden) an der Stelle m, über len Meter gemittelt
const deg = (a, b) => (Math.atan2((b[1] - a[1]) * Math.cos(a[0] * Math.PI / 180), b[0] - a[0]) * 180 / Math.PI + 360) % 360;
export function heading(pts, cum, m, dir, len = 20) {
  const end = cum[cum.length - 1]; let a = m, b = m + dir * len;
  if (b < 0 || b > end) { b = Math.max(0, Math.min(end, b)); a = b - dir * len; }
  return deg(pointAt(pts, cum, a), pointAt(pts, cum, b));
}
// Nächster deutlicher Knick bis max Meter voraus: { m: Entfernung, deg: + rechts, - links }
export function turn(pts, cum, m, dir, max = 300) {
  const end = cum[cum.length - 1], at = x => { const p = m + dir * x; if (p < 15 || p > end - 15) return 0; const d = heading(pts, cum, p, dir, 15) - heading(pts, cum, p - dir * 15, dir, 15); return ((d + 540) % 360) - 180; };
  for (let x = 5; x <= max; x += 5) if (Math.abs(at(x)) >= 40) {
    let b = x; for (let y = x + 5; y <= x + 20; y += 5) if (Math.abs(at(y)) > Math.abs(at(b))) b = y;
    return { m: b, deg: at(b) };
  }
  return null;
}
export const turnText = d => (Math.abs(d) >= 130 ? 'scharf ' : Math.abs(d) < 60 ? 'halb ' : '') + (d > 0 ? 'rechts' : 'links');

// ---------------------------------------------------------------- Abgeworfene Schläuche
// c = { base: schon gezählt, from: Beginn des laufenden Abschnitts in m, run: davon zurückgelegt, on: Verlegen läuft, last }
export const counter = (base = 0) => ({ base, from: null, run: 0, on: false, last: null });
export function move(c, m, dir, step) {
  if (c.from == null) c.from = m;
  let d = (m - c.from) * dir;
  if (!c.on && d < -15) { c.from = m; c.run = d = 0; c.last = null; }              // noch auf dem Weg zum Anfang
  if (c.last != null && d - c.last <= 25) c.run = Math.max(c.run, d);                // ein einzelner GPS-Ausreißer zählt nicht
  c.last = d; if (c.run > step) c.on = true;
}
const pieces = (len, step) => Math.max(0, Math.ceil(len / step - 0.05));
// par = gleichzeitig verlegte Leitungen. 0,3: Die ersten Meter sind meist nur GPS-Schwankung
export const dropped = (c, step, par = 1) => c.base + Math.max(0, Math.ceil(c.run / step - 0.3)) * par;
// Halt erreicht: Ab hier neu messen. Begann der Abschnitt an einem Standort, gilt die berechnete Schlauchzahl
export function reached(c, s, prev, dir, step, par = 1) {
  if (c.from == null || Math.abs((c.last ?? 0) - (s.m - c.from) * dir) > 40) return;
  const a = prev && Math.abs(prev.m - c.from) <= 25 ? prev.m : c.from;
  c.base += pieces((s.m - a) * dir, step) * par; c.from = s.m; c.run = 0; c.last = null; c.on = true;
}
// Reicht der Vorrat? left = Schläuche an Bord. { miss: fehlen bis zum nächsten Halt, to: letzter Halt, der noch erreicht wird }
export function supply(slots, k, m, dir, left, step, par = 1) {
  const i = slots.findIndex(s => s.k === k); if (i < 0 || m == null) return null;
  let to = null, miss = 0;
  for (let j = i; slots[j]; j += dir) { const n = pieces((slots[j].m - m) * dir, step) * par; if (n > left) { if (j === i) miss = n - left; break; } to = slots[j]; }
  return { miss, to, range: Math.floor(left / par) * step };
}
