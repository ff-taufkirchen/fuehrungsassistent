// Wegsuche der Förderstrecken-App: node --test tools/test-wege.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { buildNet, snap, path, trace } from '../foerderstrecke/js/ways.js';
import { cumLen } from '../foerderstrecke/js/calc.js';
const net = buildNet(new Uint8Array(inflateRawSync(readFileSync(new URL('../foerderstrecke/data/wege.bin', import.meta.url)))));
const len = p => cumLen(p).at(-1);

test('Netz deckt das Gebiet ab', () => {
  let km = 0; for (let e = 0; e < net.ea.length; e++) km += Math.hypot(net.X[net.ea[e]] - net.X[net.eb[e]], net.Y[net.ea[e]] - net.Y[net.eb[e]]) / 1000;
  assert.ok(km > 2000 && km < 2400, km); assert.ok(net.la.every(v => v > 48.1 && v < 48.6));
});
test('Weg ist zusammenhängend, folgt den Kanten und ist nie kürzer als die Luftlinie', () => {
  let z = 7; const r = () => (z = z * 16807 % 2147483647) / 2147483647, edges = new Set();
  for (let e = 0; e < net.ea.length; e++) { edges.add(net.ea[e] + '-' + net.eb[e]); edges.add(net.eb[e] + '-' + net.ea[e]); }
  const id = new Map(net.la.map((v, i) => [v + ',' + net.lo[i], i]));
  let slow = 0;
  for (let k = 0; k < 60; k++) {
    const a = snap(net, [48.28 + r() * .14, 12.03 + r() * .2], 3000), b = snap(net, [a.ll[0] + (r() - .5) * .03, a.ll[1] + (r() - .5) * .04], 3000), t = performance.now(), p = path(net, a, b); slow = Math.max(slow, performance.now() - t);
    assert.ok(p, 'kein Weg'); assert.ok(len(p) >= len([a.ll, b.ll]) - .5);
    for (let i = 2; i < p.length - 1; i++) assert.ok(edges.has(id.get(p[i - 1] + '') + '-' + id.get(p[i] + '')), 'Sprung');
    const q = path(net, b, a); assert.ok(Math.abs(len(q) - len(p)) < len(p) * .06 + 1, 'Hin- und Rückweg');
  }
  assert.ok(slow < 500, slow);
});
test('Kürzester Weg stimmt mit Dijkstra ohne Zielrichtung überein', () => {
  const a = snap(net, [48.344, 12.13], 500), b = snap(net, [48.352, 12.145], 500), dist = new Map([[net.ea[a.e], a.t * net.W[a.e]], [net.eb[a.e], (1 - a.t) * net.W[a.e]]]), open = new Set(dist.keys());
  while (open.size) { const n = open.values().next().value; open.delete(n); if (dist.get(n) > 6000) continue; for (let i = net.first[n]; i < net.first[n + 1]; i++) { const e = net.adj[i], m = net.ea[e] === n ? net.eb[e] : net.ea[e], d = dist.get(n) + net.W[e]; if (d < (dist.get(m) ?? Infinity)) { dist.set(m, d); open.add(m); } } }
  const soll = Math.min(dist.get(net.ea[b.e]) + b.t * net.W[b.e], dist.get(net.eb[b.e]) + (1 - b.t) * net.W[b.e]), p = path(net, a, b);
  let w = 0; const f = new Map(); for (let e = 0; e < net.ea.length; e++) for (const [u, v] of [[net.ea[e], net.eb[e]], [net.eb[e], net.ea[e]]]) f.set(u + '-' + v, net.W[e]);
  const id = new Map(net.la.map((v, i) => [v + ',' + net.lo[i], i])); for (let i = 2; i < p.length - 1; i++) w += f.get(id.get(p[i - 1] + '') + '-' + id.get(p[i] + ''));
  const s0 = id.get(p[1] + ''), s1 = id.get(p.at(-2) + ''); w += (s0 === net.ea[a.e] ? a.t : 1 - a.t) * net.W[a.e] + (s1 === net.ea[b.e] ? b.t : 1 - b.t) * net.W[b.e];
  assert.ok(Math.abs(w - soll) < .5, `${w} ${soll}`);
});
test('gerade Abschnitte, Punkte abseits und fehlende Wege', () => {
  const A = [48.344, 12.13], B = [48.352, 12.145];
  assert.equal(trace(net, [{ p: A }, { p: B, s: 1 }]).pts.length, 2);
  const t = trace(net, [{ p: A }, { p: B }]); assert.ok(t.pts.length > 5); assert.deepEqual(t.pts[0], A); assert.deepEqual(t.pts[t.n[1]], B); assert.equal(t.miss.length, 0);
  const x = trace(net, [{ p: [49, 13] }, { p: [49.01, 13] }]); assert.deepEqual(x.miss, [1]); assert.equal(x.pts.length, 2);
  assert.deepEqual(trace(null, [{ p: A }, { p: B }]).miss, [1]);
});
