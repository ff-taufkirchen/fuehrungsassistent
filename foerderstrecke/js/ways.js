// Wegsuche entlang von Straßen und Wegen, ohne Internet. Daten: data/wege.bin (tools/build-wege.py),
// ATKIS Basis-DLM der Bayerischen Vermessungsverwaltung, CC BY 4.0. Gebiet wie die Höhendaten, 20 × 20 km.
const FILE = 'data/wege.bin';
export const SNAP = 80;                 // so weit darf ein Punkt neben dem Weg liegen (m)
const FACTOR = [1, 1.05, 1.5];          // Straße/Fahrweg, Rad-/Fußweg, Pfad: Pfade nur, wenn es sich deutlich lohnt
const KY = 111195, KX = KY * Math.cos(48.35 * Math.PI / 180);   // Meter je Grad, für das kleine Gebiet genau genug

// Netz: Knoten sind alle Linienpunkte, gleiche Koordinate = gleicher Knoten
export function buildNet(u8, factor = FACTOR) {
  let o = 0; const vi = () => { let v = 0, s = 0, b; do { b = u8[o++]; v += (b & 127) * 2 ** s; s += 7; } while (b > 127); return v; }, zz = () => { const v = vi(); return v % 2 ? -(v + 1) / 2 : v / 2; };
  const id = new Map(), la = [], lo = [], ea = [], eb = [], ek = []; let a = 0, b = 0;
  for (let n = vi(); n > 0; n--) {
    const k = vi(); let prev = -1;
    for (let c = vi(); c > 0; c--) {
      a += zz(); b += zz(); const key = a * 1e9 + b; let i = id.get(key);
      if (i === undefined) { i = la.length; id.set(key, i); la.push(a / 1e6); lo.push(b / 1e6); }
      if (prev >= 0 && prev !== i) { ea.push(prev); eb.push(i); ek.push(k); }
      prev = i;
    }
  }
  const N = la.length, E = ea.length, X = Float64Array.from(lo, v => v * KX), Y = Float64Array.from(la, v => v * KY), W = new Float64Array(E), first = new Uint32Array(N + 1);
  for (let e = 0; e < E; e++) { W[e] = Math.hypot(X[ea[e]] - X[eb[e]], Y[ea[e]] - Y[eb[e]]) * factor[ek[e]]; first[ea[e] + 1]++; first[eb[e] + 1]++; }
  for (let i = 0; i < N; i++) first[i + 1] += first[i];
  const pos = first.slice(), adj = new Uint32Array(2 * E);
  for (let e = 0; e < E; e++) { adj[pos[ea[e]]++] = e; adj[pos[eb[e]]++] = e; }
  return { la, lo, X, Y, W, first, adj, ea: Uint32Array.from(ea), eb: Uint32Array.from(eb) };
}
// Nächster Punkt auf einem Weg: { e: Kante, t: Lage auf der Kante, d: Abstand in m, ll }
export function snap(net, ll, max = SNAP) {
  const { X, Y, ea, eb, la, lo } = net, x = ll[1] * KX, y = ll[0] * KY; let best = null, bd = max;
  for (let e = 0; e < ea.length; e++) {
    const x1 = X[ea[e]], y1 = Y[ea[e]], x2 = X[eb[e]], y2 = Y[eb[e]];
    if ((x1 < x - bd && x2 < x - bd) || (x1 > x + bd && x2 > x + bd) || (y1 < y - bd && y2 < y - bd) || (y1 > y + bd && y2 > y + bd)) continue;
    const dx = x2 - x1, dy = y2 - y1, t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy))), d = Math.hypot(x1 + t * dx - x, y1 + t * dy - y);
    if (d < bd || (!best && d <= bd)) { bd = d; best = { e, t, d }; }
  }
  if (best) { const { e, t } = best; best.ll = [la[ea[e]] + (la[eb[e]] - la[ea[e]]) * t, lo[ea[e]] + (lo[eb[e]] - lo[ea[e]]) * t]; }
  return best;
}
// Kürzester Weg zwischen zwei eingerasteten Punkten (A*), Ergebnis: Punkte von a nach b oder null
export function path(net, a, b) {
  if (a.e === b.e) return [a.ll, b.ll];
  const { X, Y, W, first, adj, ea, eb, la, lo } = net, tx = b.ll[1] * KX, ty = b.ll[0] * KY, g = new Map(), from = new Map(), done = new Set();
  const heap = [], up = i => { while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; for (let i = 0; ;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[i], heap[c]] = [heap[c], heap[i]]; i = c; } } return r; };
  const T = -1, relax = (n, d, p) => { if (d >= (g.get(n) ?? Infinity)) return; g.set(n, d); from.set(n, p); heap.push([d + (n === T ? 0 : Math.hypot(X[n] - tx, Y[n] - ty)), n]); up(heap.length - 1); };
  relax(ea[a.e], a.t * W[a.e], null); relax(eb[a.e], (1 - a.t) * W[a.e], null);
  while (heap.length) {
    const n = pop()[1]; if (done.has(n)) continue; done.add(n);
    if (n === T) { const r = [b.ll]; for (let q = from.get(T); q != null; q = from.get(q)) r.push([la[q], lo[q]]); r.push(a.ll); return r.reverse(); }
    const d = g.get(n);
    if (n === ea[b.e]) relax(T, d + b.t * W[b.e], n);
    if (n === eb[b.e]) relax(T, d + (1 - b.t) * W[b.e], n);
    for (let i = first[n]; i < first[n + 1]; i++) { const e = adj[i], m = ea[e] === n ? eb[e] : ea[e]; if (!done.has(m)) relax(m, d + W[e], n); }
  }
  return null;
}

// Stützpunkte way [{ p: [lat, lng], s: 1 = gerade zum vorherigen }] → { pts, n: Index je Stützpunkt, miss: Abschnitte ohne Weg }
const legs = new Map();   // schon gesuchte Abschnitte: beim Zeichnen ändert sich meist nur einer
function leg(net, p, q) {
  const k = p + '|' + q; if (legs.has(k)) return legs.get(k);
  const a = snap(net, p), b = a && snap(net, q), r = b && path(net, a, b);
  if (legs.size > 400) legs.clear();
  legs.set(k, r); return r;
}
const same = (a, b) => Math.abs(a[0] - b[0]) < 2e-6 && Math.abs(a[1] - b[1]) < 2e-6, rnd = p => [+p[0].toFixed(6), +p[1].toFixed(6)];
export function trace(net, way) {
  const pts = [], n = [], miss = [], add = p => { p = rnd(p); if (!pts.length || !same(pts[pts.length - 1], p)) pts.push(p); };
  way.forEach((w, i) => {
    if (i && !w.s) {
      const r = net && leg(net, way[i - 1].p, w.p);
      if (r) r.forEach(add); else miss.push(i);
    }
    add(w.p); n.push(pts.length - 1);
  });
  return { pts, n, miss };
}

let netP = null; export let net = null;
// Straßennetz für die Anfahrt von Fahrzeugen (Verwaltung › Übungen): Rad- und Fußwege nur, wenn es nicht anders geht
export const loadRoads = async url => buildNet(await read(url), [1, 10, 50]);
async function read(url) {
  const res = await fetch(url); if (!res.ok) throw new Error('Wegenetz fehlt');
  return new Uint8Array(await new Response(res.body.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
}
export function loadNet() {
  return netP ||= (async () => {
    net = buildNet(await read(FILE)); return net;
  })().catch(err => { netP = null; throw err; });
}
