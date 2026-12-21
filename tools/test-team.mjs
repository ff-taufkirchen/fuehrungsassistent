// Aufbau, Beladung und Kräfte der Förderstrecken-App: node --test tools/test-team.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../foerderstrecke/js/team.js';
const pump = (m, pin) => ({ ll: [48, 12], m, pin, pout: 10, bad: false });
const route = () => ({ id: 'r', pts: [[48, 12], [48.01, 12]], opt: { lines: 2, extra: 0 }, calc: { len: 1000, end: 4, perSite: 1, pumps: [pump(0, null), pump(400, 1.7), pump(800, 1.6)] } });
test('Funkrufnamen', () => {
  assert.equal(T.vkey('FL Taufkirchen 40/1'), T.vkey('Florian Taufkirchen 40 / 1')); assert.notEqual(T.vkey('Florian Taufkirchen 40/1'), T.vkey('Florian Velden 40/1'));
  assert.ok(!T.sameVeh({ name: '' }, { name: '' }));
});
test('Plätze, Abstände, Schläuche', () => {
  const s = T.slots(route()); assert.deepEqual(s.map(x => x.k), ['0', '1', '2', 'e']); assert.deepEqual(s.map(x => x.hoses), [40, 40, 20, 0]); assert.equal(s[3].pin, 4); assert.equal(T.slots({}).length, 0);
});
test('Fahrzeug steht nur an einem Platz, wegfallende Pumpe', () => {
  const r = route(); T.assign(r, '1', { id: 'a', name: 'Florian Taufkirchen 40/1' }); T.assign(r, '2', { name: 'Taufkirchen 40/1' }); assert.deepEqual(Object.keys(r.veh), ['2']);
  T.assign(r, 'e', { name: 'Florian Velden 40/1' }); r.calc.pumps.length = 2; assert.equal(T.prune(r).length, 1); assert.equal(r.veh.x.length, 1); assert.equal(r.veh.e.length, 1); assert.ok(!r.veh['2']);
});
test('Stand des Aufbaus und verschobene Pumpe', () => {
  const marks = { 0: { p: 1, l: 1, m: 0 }, 1: { p: 1, m: 300 }, e: { p: 1, w: 1, m: 1000 } };
  assert.deepEqual(T.progress(route(), k => marks[k] || {}), { n: 4, p: 2, w: 1, sections: 3, l: 1 });
});
test('Beladung', () => {
  const r = route(); T.assign(r, '0', { name: 'Florian Taufkirchen 40/1' }); T.assign(r, 'x', { name: 'Florian Velden 58/1' });
  const c = T.compare(r, { hoses: 50, spareHoses: 6, pumps: 3, sparePumps: 1, valves: 3, bridges: 0 }, [{ name: 'Taufkirchen 40/1', b: 14, p: 1 }, { name: 'Florian Velden 58/1' }]);
  assert.deepEqual(c.rows.map(x => [x.k, x.need, x.have, x.miss]), [['b', 56, 14, 42], ['p', 4, 1, 3], ['d', 3, 0, 3]]); assert.equal(c.unknown.length, 1);
});
test('Abschnitt in den Kräften', () => {
  const F = [{ id: 'a', name: 'Florian Taufkirchen 40/1', typ: 'LF 20', status: 'anfahrt', sec: null }, { id: 'b', name: 'Florian Velden 40/1', status: 'vorort', sec: 'ea1' }, { id: 'c', name: 'Florian Dorfen 1/1', status: 'vorort', sec: null }], S = [{ id: 'ea1', name: 'EA 1' }], r = { ...route(), ea: 1 };
  assert.deepEqual(T.toForces(F, S, [{ ...r, ea: 0 }]), []); assert.deepEqual(T.toForces(F, S, [r]), []); assert.equal(S.length, 1);
  T.assign(r, '0', { id: 'a', name: 'x' }); T.assign(r, '1', { name: 'Velden 40/1' });
  assert.equal(T.toForces(F, S, [r], [{ rid: 'r', k: '0' }]).length, 4); assert.equal(S.length, 2); assert.deepEqual(F.map(f => f.sec), ['wasserf', 'wasserf', null]); assert.deepEqual(F.map(f => f.status), ['einsatz', 'vorort', 'vorort']);
  assert.deepEqual(T.toForces(F, S, [r]), []);                       // nichts doppelt
  F[2].sec = 'wasserf'; T.unassign(r, { id: 'a' }); T.toForces(F, S, [r]); assert.deepEqual(F.map(f => f.sec), [null, 'wasserf', 'wasserf']);   // von Hand Zugeordnetes bleibt
});

test('Normbeladung als Annahme, eigene Angaben gehen vor', () => {
  const fleet = [{ name: 'Florian Testort 40/1', typ: 'LF 20', b: 20 }], l = v => T.loadOf(v, fleet);
  assert.deepEqual([l({ name: 'Testort 40/1', typ: 'LF 20' }).b, l({ name: 'Testort 40/1', typ: 'LF 20' }).p], [20, 0]);
  assert.deepEqual([l({ name: 'X 41/1', typ: 'lf20 kats' }).b, l({ name: 'X 44/1', typ: 'TSF-W' }).p], [30, 1]);
  assert.equal(l({ name: 'X 44/1', typ: 'TSF' }).norm, true);
  assert.deepEqual(['TLF 3000', 'TLF 3000 St'].map(typ => l({ name: 'X 21/1', typ }).b), [6, 10]);
  assert.equal(l({ name: 'X 42/1', typ: 'LF 20 KatS' }).d, 3);
  for (const typ of ['GW-L2', 'LF 16/12', 'LF 20/16', '']) assert.equal(l({ name: 'X 55/1', typ }), null, typ);
});
