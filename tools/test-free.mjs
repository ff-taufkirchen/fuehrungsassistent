// Freie Fahrt ohne geplante Strecke: node --test tools/test-free.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../foerderstrecke/js/free.js';
import { plan, meters } from '../foerderstrecke/js/calc.js';
const at = (m, side = 0) => [48 + m / 111195, 12 + side / (111195 * Math.cos(48 * Math.PI / 180))], flat = { q: 800, pout: 10, dir: 1 };
const drive = (t, a, b, step = 5) => { const s = Math.sign(b - a); for (let m = a; (b - m) * s >= 0; m += step * s) F.move(t, at(m), 5, t.at + 2000); return t; };
// Zufall mit festem Anfang, damit der Test immer gleich läuft
const rnd = seed => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };

test('In der Ebene wie Merkblatt: 800 l/min, 10 bar', () => {
  assert.deepEqual(F.reach([], flat), { m: 700, steep: false }); assert.equal(F.reach([], { ...flat, q: 600 }).m, 1200); assert.equal(F.reach([], { ...flat, q: 1000 }).m, 500);
  assert.equal(F.reach([], { ...flat, dir: -1 }).m, 700);
});
test('Gelände: gleiche Pumpenstandorte wie die geplante Strecke, in beide Richtungen', () => {
  const h = Array.from({ length: 200 }, (_, i) => 450 + 18 * Math.sin(i / 9) + i * 0.05), p = plan(h, { q: 800 }).pumps.map(x => x.i); let i = 0;
  for (const n of p.slice(1)) { assert.equal(F.reach(h.slice(i, i + 60), flat).m / 20, n - i); i = n; }
  const up = [0, 5, 10, 15, 20, 25, 30, 35, 40]; assert.ok(F.reach(up, flat).m < 400 && F.reach(up, { ...flat, dir: -1 }).m > 800);      // rückwärts fließt das Wasser bergab
  assert.equal(F.reach([0, 100], flat).steep, true);
});
test('Restmeter während der Fahrt, neue Pumpe beginnt neu', () => {
  const t = drive(F.begin(at(0), 0), 0, 300); let g = F.target(t, null, flat); assert.ok(Math.abs(g.rest - 360) < 2, g.rest); assert.equal(F.hoses(t), 15);
  drive(t, 300, 660); assert.ok(Math.abs(F.target(t, null, flat).rest) < 2); F.setPump(t); assert.equal(F.hoses(t), 33); assert.ok(Math.abs(F.target(t, null, flat).rest - 660) < 2);      // 700 m weniger 2 B Reserve
  assert.ok(F.bearing(t) < 1 || F.bearing(t) > 359); assert.ok(meters(F.couplings(t)[5], at(760)) < 3);        // 100 m voraus
});
test('Zurückfahren und Stehen zählen nicht doppelt', () => {
  const t = drive(F.begin(at(0), 0), 0, 400); drive(t, 395, 200); assert.ok(Math.abs(t.m - 200) < 3); assert.equal(F.hoses(t), 20);
  drive(t, 205, 500); assert.ok(Math.abs(t.m - 500) < 3, t.m); const r = rnd(7); for (let i = 0; i < 300; i++) F.move(t, at(500 + r() * 8 - 4, r() * 8 - 4), 6, t.at + 1000); assert.ok(Math.abs(t.m - 500) < 10, t.m);
});
test('Ausreißer wird übergangen, GPS-Lücke geschätzt', () => {
  const t = drive(F.begin(at(0), 0), 0, 200); F.move(t, at(200, 400), 10, t.at + 1000); assert.ok(Math.abs(t.m - 200) < 3); F.move(t, at(210), 5, t.at + 1000); assert.ok(Math.abs(t.m - 210) < 3); assert.equal(t.gap, false);
  F.move(t, at(450), 5, t.at + 30000); assert.ok(Math.abs(t.m - 450) < 3); assert.equal(t.gap, true);
});
test('Ungenaues GPS: Meldung nahe am richtigen Standort', () => {
  const err = [];
  for (let k = 1; k <= 200; k++) {
    const r = rnd(k * 7919), g = () => Math.sqrt(-2 * Math.log(r() || 1e-9)) * Math.cos(2 * Math.PI * r()); let x = 0, y = 0, t = null, m = 0;
    for (; m < 900; m += 2.8) { x = 0.9 * x + 1.5 * g(); y = 0.9 * y + 1.5 * g(); const ll = at(m + x, y); if (!t) t = F.begin(ll, 0); else F.move(t, ll, 6, t.at + 1000); if (F.target(t, null, flat).rest <= 10) break; }   // 10 km/h, Fehler um 3,5 m je Achse
    err.push(m - 650);
  }
  err.sort((a, b) => a - b); console.log('Abweichung in m: 5 %', err[10].toFixed(0), 'Mitte', err[100].toFixed(0), '95 %', err[190].toFixed(0)); assert.ok(err[10] > -60 && err[190] < 30, err.join());
});
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { buildNet, snap, path } from '../foerderstrecke/js/ways.js';
import { checkRide } from '../foerderstrecke/js/check.js';
import { stations, pointAt, cumLen, DEFAULTS } from '../foerderstrecke/js/calc.js';
const net = buildNet(new Uint8Array(inflateRawSync(readFileSync(new URL('../foerderstrecke/data/wege.bin', import.meta.url)))));
const way = path(net, snap(net, [48.3435, 12.13], 200), snap(net, [48.355, 12.15], 200)), wc = cumLen(way), wl = wc.at(-1);
const ride = (skip = () => false, fill = null, pumps = [690, 1380, 2070]) => { const t = F.begin(way[0], 0); let k = 0; for (let m = 5; m <= wl; m += 5) { if (skip(m)) continue; F.move(t, pointAt(way, wc, m), 5, m * 400, fill); if (t.m >= pumps[k]) { F.setPump(t); k++; } } return t; };
const calc = (w, h = () => 450) => { const st = stations(w.pts), hs = st.m.map(h); return { st, h: hs, res: plan(hs, { ...DEFAULTS, fixed: w.fixed }) }; };

test('Freie Fahrt wird eine normale Strecke, Pumpen bleiben am Ort', () => {
  const t = ride(), w = F.toRoute(t, 1), len = cumLen(w.pts).at(-1); assert.ok(wl > 1800, wl); assert.ok(Math.abs(len / wl - 1) < 0.03, `${len} ${wl}`); assert.ok(w.fixed.length === 3 && w.fixed.every((x, i) => Math.abs(x - 34.5 * (i + 1)) <= 1.5), w.fixed.join()); assert.equal(w.way.at(-1).n, w.pts.length - 1);
  const b = F.toRoute(t, -1); assert.deepEqual(b.pts[0], w.pts.at(-1)); for (const [i, p] of [[0, 3], [1, 2], [2, 1]]) assert.ok(meters(pointAt(b.pts, cumLen(b.pts), b.fixed[i] * 20), t.pumps[p].ll) < 15);
});
test('GPS-Lücke wird entlang der Straßen ergänzt', () => {
  const gap = m => m > 900 && m < 1300, fill = (a, b) => path(net, snap(net, a, 30), snap(net, b, 30)), t = ride(gap, fill, []), s = ride(gap, null, []);
  assert.equal(t.gaps.length, 1); assert.ok(Math.abs(t.m / wl - 1) < 0.03, `${t.m} ${wl}`); assert.ok(s.m <= t.m + 1); delete s.gaps; assert.equal(F.gapsOf(s).length, 1);
});
test('Prüfung: gute Fahrt ohne Befund, zu große Abstände, Lücken und Abkürzungen fallen auf', () => {
  const chk = (t, h) => { const w = F.toRoute(t, 1); return checkRide({ pts: w.pts, opt: DEFAULTS, rec: { gaps: t.gaps } }, calc(w, h), net); };
  const good = chk(ride()); assert.deepEqual(good.filter(x => !x.ok), [], JSON.stringify(good));
  const far = chk(ride(undefined, null, [1100])); assert.ok(far.some(x => !x.ok && /Pumpe 2 steht zu weit weg/.test(x.text)), JSON.stringify(far)); assert.ok(far.some(x => !x.ok && /Nur 2 Pumpen/.test(x.text)));
  assert.ok(chk(ride(undefined, null, [300, 600, 900, 1200, 1500])).some(x => x.ok && /rechnerisch reichen/.test(x.text)));
  const g = F.begin([48.3435, 12.13], 0); F.move(g, [48.3535, 12.143], 5, 60000); assert.ok(chk(g).filter(x => !x.ok).length >= 2, JSON.stringify(chk(g)));
});
test('Am Halt Gemeldetes steht in der gespeicherten Strecke', () => {
  const t = F.begin(way[0], 0), D = [{ p: 1, l: 2 }, { l: 3 }, { p: 4 }]; let k = 0; for (let m = 5; m <= wl; m += 5) { F.move(t, pointAt(way, wc, m), 5, m * 400); if (k < 3 && t.m >= 690 * (k + 1)) F.setPump(t, D[k++]); }
  const a = F.toRoute(t, 1).marks, b = F.toRoute(t, -1).marks, f = o => Object.entries(o).map(([x, v]) => `${x}:${v.p || ''}/${v.l || ''}`).sort().join(' ');
  assert.equal(f(a), '0:/2 1:1/3 3:4/'); assert.equal(f(b), '1:4/ 2:/3 3:1/2'); assert.deepEqual(F.toRoute(ride(), 1).marks, {});
});
test('Reserve: Auch 15 m nach der Meldung kommen an jeder Pumpe 1,5 bar an', () => {
  const hill = p => 470 + 12 * Math.sin((p[0] - at(0)[0]) * 111195 / 180);
  for (const dir of [1, -1]) for (let s = 0; s < 20; s++) {
    let t = F.begin(at(0), 0), last = 0; const o = { ...flat, dir };
    for (let m = 5; m < 3000; m += 5) { F.move(t, at(m), 5, t.at + 1000); if (F.target(t, F.couplings(t).map(hill), o).rest <= 10 && !last) last = m; if (last && m >= last + 15 - s % 4 * 5) { F.setPump(t); last = 0; } }
    const r = F.toRoute(t, dir), st = stations(r.pts, 0), res = plan(st.ll.map(hill), { q: 800, lines: 1, pout: 10, fixed: r.fixed });
    assert.ok(res.pumps.length > 3 && res.pumps.every(p => !p.bad), JSON.stringify(res.pumps.map(p => p.pin)));
  }
});
