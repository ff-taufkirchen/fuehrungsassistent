// Schlauch verlegen mit GPS: node --test tools/test-lay.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as Y from '../foerderstrecke/js/lay.js';
import { cumLen } from '../foerderstrecke/js/calc.js';
const S = [0, 400, 800, 1000].map((m, i) => ({ k: i < 3 ? String(i) : 'e', m }));
test('Standort auf der Strecke', () => {
  const pts = [[48, 12], [48.01, 12]], q = Y.project(pts, cumLen(pts), [48.005, 12.0002]);
  assert.ok(Math.abs(q.m - cumLen(pts)[1] / 2) < 2); assert.ok(q.d > 12 && q.d < 17);
});
test('Hin- und Rückweg nebeneinander: es zählt der befahrene Ast', () => {
  const pts = [[48, 12], [48.01, 12], [48.01, 12.0001], [48, 12.0001]], c = cumLen(pts), ll = [48.005, 12.00006];
  assert.ok(Math.abs(Y.project(pts, c, ll, 500).m - 556) < 5); assert.ok(Math.abs(Y.project(pts, c, ll, 1600).m - 1676) < 12);
});
test('Nächster Halt in beide Richtungen, Abschnitt für „Leitung liegt“', () => {
  assert.equal(Y.nextStop(S, 0, 1).k, '1'); assert.equal(Y.nextStop(S, 395, 1).k, '2'); assert.equal(Y.nextStop(S, 1000, 1), null); assert.equal(Y.nextStop(S, 1000, -1).k, '2');
  assert.equal(Y.after(S, '2', 1).k, 'e'); assert.equal(Y.after(S, '0', -1), null); assert.equal(Y.lineOf(S, '1', 1), '0'); assert.equal(Y.lineOf(S, '1', -1), '1'); assert.equal(Y.rest(S[1], 420, 1), -20);
});
test('Fahrtrichtung und Abbiegen', () => {
  const pts = [[48, 12], [48.002, 12], [48.002, 12.003]], c = cumLen(pts), m = c[1];     // erst nach Norden, dann nach Osten
  assert.ok(Math.abs(Y.heading(pts, c, 50, 1)) < 1); assert.ok(Math.abs(Y.heading(pts, c, 50, -1) - 180) < 1);
  const t = Y.turn(pts, c, m - 100, 1); assert.ok(Math.abs(t.m - 100) <= 5 && t.deg > 80); assert.equal(Y.turnText(t.deg), 'rechts');
  assert.equal(Y.turnText(Y.turn(pts, c, m + 100, -1).deg), 'links'); assert.equal(Y.turn(pts, c, m + 30, 1), null);
});
test('Schlauchzähler: Anfahrt zählt nicht, Ausreißer zählt nicht, am Halt gilt die berechnete Zahl', () => {
  const c = Y.counter(); for (let m = 300; m >= 0; m -= 10) Y.move(c, m, 1, 20); assert.equal(Y.dropped(c, 20), 0);
  for (let m = 0; m <= 200; m += 5) Y.move(c, m, 1, 20); assert.equal(Y.dropped(c, 20), 10); assert.equal(Y.dropped(c, 20, 2), 20);
  Y.move(c, 400, 1, 20); Y.move(c, 205, 1, 20); assert.ok(Y.dropped(c, 20) <= 11);          // einmaliger Sprung
  for (let m = 200; m >= 100; m -= 10) Y.move(c, m, 1, 20); assert.ok(Y.dropped(c, 20) <= 11);     // zurückfahren
  for (let m = 200; m <= 392; m += 4) Y.move(c, m, 1, 20);
  Y.reached(c, S[1], S[0], 1, 20); assert.equal(Y.dropped(c, 20), 20); Y.move(c, 395, 1, 20); Y.move(c, 401, 1, 20); assert.equal(Y.dropped(c, 20), 20);
  for (let m = 400; m <= 500; m += 5) Y.move(c, m, 1, 20); assert.equal(Y.dropped(c, 20), 25);
});
test('Schlauchzähler in Gegenrichtung und Vorrat', () => {
  const c = Y.counter(5); for (let m = 1000; m >= 800; m -= 5) Y.move(c, m, -1, 20); assert.equal(Y.dropped(c, 20), 15);
  Y.reached(c, S[2], S[3], -1, 20); assert.equal(c.base, 15);
  assert.deepEqual([Y.supply(S, '1', 0, 1, 45, 20).miss, Y.supply(S, '1', 0, 1, 45, 20).to.k], [0, '2']);
  assert.equal(Y.supply(S, '1', 0, 1, 15, 20).miss, 5); assert.equal(Y.supply(S, '1', 0, 1, 50, 20).to.k, 'e'); assert.equal(Y.supply(S, '1', 0, 1, 45, 20, 2).to.k, '1');
});
