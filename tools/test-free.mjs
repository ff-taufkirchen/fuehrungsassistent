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
  const t = drive(F.begin(at(0), 0), 0, 300); let g = F.target(t, null, flat); assert.ok(Math.abs(g.rest - 400) < 2, g.rest); assert.equal(F.hoses(t), 15);
  drive(t, 300, 700); assert.ok(Math.abs(F.target(t, null, flat).rest) < 2); F.setPump(t); assert.equal(F.hoses(t), 35); assert.ok(Math.abs(F.target(t, null, flat).rest - 700) < 2);
  assert.ok(F.bearing(t) < 1 || F.bearing(t) > 359); assert.ok(meters(F.couplings(t)[5], at(800)) < 3);        // 100 m voraus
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
    err.push(m - 690);
  }
  err.sort((a, b) => a - b); console.log('Abweichung in m: 5 %', err[10].toFixed(0), 'Mitte', err[100].toFixed(0), '95 %', err[190].toFixed(0)); assert.ok(err[10] > -60 && err[190] < 30, err.join());
});
