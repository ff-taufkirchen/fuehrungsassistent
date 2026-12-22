// Freie Fahrt ohne geplante Strecke: gefahrenen Weg mitschreiben und daraus den Standort der nächsten Pumpe bestimmen.
// Reine Rechnung (tools/test-free.mjs), Werte wie in calc.js nach Merkblatt 5.008.
import { HOSE, PIN, loss100, meters, cumLen, pointAt } from './calc.js';
import { project } from './lay.js';
import { rdp } from '../../js/util.js';
export const DEFAULT = { q: 800, pout: 10, dir: 1 };   // dir 1: von der Wasserentnahme zur Einsatzstelle, -1: umgekehrt
export const SPARE = 2;                    // Schläuche Reserve bis zur Meldung: GPS, Anhalteweg und die Rundung auf ganze Schläuche kosten sonst Eingangsdruck
const STEP = 20, ON = 15, MAX = 250;       // Abstand der Wegpunkte; bis hier gilt man als auf dem gefahrenen Weg; höchstens geprüfte Schläuche
const pieces = len => Math.max(0, Math.ceil(len / HOSE - 0.05));

// t = { pts: gefahrener Weg, pumps: [{ m, ll }] (erste = Start), m: aktuelle Stelle, at: Zeit der letzten Position, gap: Lücke im GPS }
export const begin = (ll, now) => ({ pts: [ll], pumps: [{ m: 0, ll }], m: 0, at: now, t0: now, gap: false, gaps: [], ll });
// Neue Position. Zurück auf dem eigenen Weg zählt nicht doppelt, einzelne Ausreißer werden übergangen. Ergebnis: wurde ein Wegpunkt ergänzt?
// fill(a, b) liefert für Lücken den Weg entlang der Straßen oder null
export function move(t, ll, acc, now, fill = null) {
  const cum = cumLen(t.pts), end = cum[cum.length - 1], last = t.pts[t.pts.length - 1], d = meters(last, ll), jump = meters(t.ll, ll), sec = Math.max(0, (now - t.at) / 1000);
  if (jump > 40 + 40 * sec && !(t.odd && meters(t.odd, ll) < 60)) { t.odd = ll; return false; }
  t.odd = null; if (jump > 100) { t.gap = true; (t.gaps ||= []).push(Math.round(jump)); } t.at = now; t.ll = ll;
  if (t.pts.length > 1) { const q = project(t.pts, cum, ll, t.m); if (q.d <= ON && q.m < end - 3) { t.m = q.m; return false; } }
  t.m = end + d; if (d < (acc > 15 ? 30 : STEP)) return false;
  if (fill && jump > 60) { const w = fill(last, ll), l = w && cumLen(w).pop(); if (l && l < d * 3 + 100) { t.pts.push(...w.filter(p => meters(p, last) > 3 && meters(p, ll) > 3)); t.pts.push(ll); t.m = cumLen(t.pts).pop(); return true; } }
  t.pts.push(ll); return true;
}
// Pumpe an der aktuellen Stelle: Hier beginnt der nächste Abschnitt. done = { p: Pumpe gesetzt, l: Leitung bis hier liegt } als Zeitpunkte
export function setPump(t, done = {}) {
  const cum = cumLen(t.pts), end = cum[cum.length - 1]; if (t.m > end + 1) { t.pts.push(t.ll); t.m = end + meters(t.pts[t.pts.length - 2], t.ll); }
  t.pumps.push({ m: t.m, ll: pointAt(t.pts, cumLen(t.pts), t.m), p: done.p || null, l: done.l || null }); t.gap = false;
}
const from = t => t.pumps[t.pumps.length - 1].m;
// Fahrtrichtung in Grad, über die letzten 30 m gemittelt; null = noch nicht losgefahren
export function bearing(t) {
  const pts = [...t.pts, t.ll], cum = cumLen(pts), end = cum[cum.length - 1]; if (end < 8) return null;
  const a = pointAt(pts, cum, Math.max(0, end - 30)), b = pts[pts.length - 1];
  return (Math.atan2((b[1] - a[1]) * Math.cos(a[0] * Math.PI / 180), b[0] - a[0]) * 180 / Math.PI + 360) % 360;
}
// Kupplungspunkte ab der letzten Pumpe: gefahrener Weg, dahinter 100 m geradeaus. Weiter vorn ist das Gelände noch nicht bekannt.
export function couplings(t, ahead = 100) {
  const pts = [...t.pts], cum0 = cumLen(pts), end0 = cum0[cum0.length - 1]; if (t.m > end0 + 1) pts.push(t.ll);
  const cum = cumLen(pts), end = cum[cum.length - 1], b = bearing(t), p = pts[pts.length - 1], a = from(t), out = [];
  const len = end + (b == null ? 0 : ahead);
  for (let m = a; m <= len + 1e-6; m += HOSE) {
    const x = m - end; if (x <= 0) { out.push(pointAt(pts, cum, m)); continue; }
    const r = b * Math.PI / 180; out.push([p[0] + x * Math.cos(r) / 111195, p[1] + x * Math.sin(r) / (111195 * Math.cos(p[0] * Math.PI / 180))]);
  }
  return out;
}
// h = Höhen der Kupplungspunkte in m (danach eben). Ergebnis: { m: Entfernung der nächsten Pumpe ab der letzten, steep: schon ein Schlauch ist zu steil }
// Vorwärts: Druck ab der letzten Pumpe bis zum letzten Punkt mit mindestens 1,5 bar. Rückwärts: Die neue Pumpe muss jeden Punkt bis zur letzten versorgen.
export function reach(h, { q, pout, dir } = DEFAULT) {
  const fric = loss100(q) * HOSE / 100, H = i => (h?.length ? h[Math.min(i, h.length - 1)] : 0) ?? 0;
  const ok = n => { if (dir > 0) return pout - fric * n - (H(n) - H(0)) / 10 >= PIN - 1e-9; for (let j = 0; j < n; j++) if (pout - fric * (n - j) - (H(j) - H(n)) / 10 < PIN - 1e-9) return false; return true; };
  let n = 0; while (n < MAX && ok(n + 1)) n++;
  return { m: Math.max(1, n) * HOSE, steep: n === 0 };
}
export const target = (t, h, opt) => { const r = reach(h, opt), m = from(t) + Math.max(HOSE, r.m - SPARE * HOSE); return { ...r, m, rest: m - t.m }; };
// GPS-Lücken in m. Fahrten aus App 10 haben keine Liste: Dort verrät sie der Abstand der Wegpunkte
export const gapsOf = t => t.gaps || t.pts.slice(1).map((p, i) => Math.round(meters(t.pts[i], p))).filter(d => d > 100);
// Gefahrener Weg als normale Strecke, immer von der Wasserentnahme zur Einsatzstelle: { pts, way, fixed: Kupplungspunkte der Pumpen, len, marks: gemeldeter Stand je Platz }
export function toRoute(t, dir) {
  const pts = [...t.pts], end = cumLen(pts).pop(); if (t.m > end + 1) pts.push(t.ll);
  const kx = 111195 * Math.cos(pts[0][0] * Math.PI / 180), slim = rdp(pts.map(p => [p[1] * kx, p[0] * 111195]), 2).map(p => [+(p[1] / 111195).toFixed(6), +(p[0] / kx).toFixed(6)]);
  const c0 = cumLen(pts), l0 = c0[c0.length - 1]; let pumps = t.pumps.slice(1).map(p => ({ ...p, x: p.m / l0 }));                  // Lage als Anteil: Beim Ausdünnen ändert sich die Länge kaum
  if (dir < 0) { slim.reverse(); pumps = pumps.map(p => ({ ...p, x: 1 - p.x })).reverse(); }
  const len = cumLen(slim).pop(), n = Math.ceil(len / HOSE - 1e-6);
  for (const p of pumps) p.i = Math.round(p.x * len / HOSE);
  const fixed = [...new Set(pumps.map(p => p.i))].filter(i => i > 0 && i < n), marks = {}, set = (k, o) => { marks[k] = { ...marks[k], ...o }; };
  // „Leitung liegt“ steht am Anfang des Abschnitts: vorwärts bei der Pumpe davor, rückwärts bei der neuen Pumpe
  for (const p of pumps) {
    const j = p.i <= 0 ? 0 : p.i >= n ? fixed.length + 1 : fixed.indexOf(p.i) + 1, k = j > fixed.length ? 'e' : String(j), a = dir > 0 ? j - 1 : j;
    if (p.p) set(k, { p: p.p, m: Math.min(len, p.i * HOSE) }); if (p.l && a >= 0 && a <= fixed.length) set(String(a), { l: p.l });
  }
  return { pts: slim, way: slim.map((p, i) => ({ p, s: 1, n: i })), fixed, len, marks };
}
// Verlegte Schläuche: fertige Abschnitte und der laufende. 0,3: Die ersten Meter sind meist nur GPS-Schwankung
export function hoses(t) {
  let n = 0; for (let i = 1; i < t.pumps.length; i++) n += pieces(t.pumps[i].m - t.pumps[i - 1].m);
  const cum = cumLen(t.pts), run = Math.max(t.m, cum[cum.length - 1]) - from(t); return n + Math.max(0, Math.ceil(run / HOSE - 0.3));
}
