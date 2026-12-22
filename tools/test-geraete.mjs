// Geräte in der Verwaltung (verwaltung/js/geraete.js). Aufruf: node --test tools/test-geraete.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { useOf, waiting, isOld, group, without } from '../verwaltung/js/geraete.js';
const fleet = [{ id: 'a', name: 'Florian Taufkirchen 40/1', typ: 'HLF 20' }, { id: 'b', name: 'Florian Taufkirchen 30/1', typ: 'DLK 23/12' }];

test('Name des Geräts wird dem Fahrzeug zugeordnet', () => {
  assert.equal(useOf('Florian Taufkirchen 40/1 · HLF 20/16', fleet).veh.id, 'a');
  assert.equal(useOf('FL Taufkirchen 40/1', fleet).veh.id, 'a');
  assert.deepEqual(useOf('Florian Taufkirchen 11/1 · MZF', fleet), { kind: 'veh', veh: null, text: 'MZF · Florian Taufkirchen 11/1' });
  assert.equal(useOf('Bildschirm FWTFK · Sonstige', fleet).kind, 'work');
  assert.equal(useOf('Kater Erding 1/1 · KBM', fleet).kind, 'person');
  assert.equal(useOf('Kommandant · Verwaltung', fleet).kind, 'adm');
  assert.equal(useOf('iPad HLF', fleet).kind, null);
  assert.equal(useOf('', fleet).text, 'Gerät');
});
test('Zuordnung wartet nur, bis das Gerät sie übernommen hat', () => {
  const as = { kind: 'veh', label: 'Florian Taufkirchen 40/1', u: Date.parse('2026-12-22T10:00:00Z') };
  assert.equal(waiting({ name: 'iPad', updated: '2026-12-22T09:00:00Z' }, as), 'Fahrzeug Florian Taufkirchen 40/1');
  assert.equal(waiting({ name: 'Florian Taufkirchen 40/1 · HLF 20', updated: '2026-12-22T10:01:00Z' }, as), null);
  assert.equal(waiting({ name: 'iPad', updated: '2026-12-22T09:00:00Z' }, undefined), null);
});
test('Gruppen: je Konto neueste zuerst, Gäste und Geräte ohne Konto getrennt', () => {
  const m = (uid, acc, day, x = {}) => ({ uid, acc, name: uid, role: 'lead', status: 'ok', updated: `2026-12-${day}T00:00:00Z`, ...x });
  const dev = [m('1', 'hlf', '01'), m('2', 'hlf', '20'), m('3', null, '02', { role: 'fixed' }), m('4', null, '03', { role: 'guest' }), m('5', null, '01', { role: 'guest', status: 'pending' }), m('6', 'weg', '01')];
  const g = group(dev, [{ login: 'hlf' }, { login: 'leer' }]);
  assert.deepEqual(g.byAcc.get('hlf').map(x => x.uid), ['2', '1']); assert.deepEqual(g.byAcc.get('leer'), []);
  assert.deepEqual(g.guests.map(x => x.uid), ['5', '4']); assert.deepEqual(g.rest.map(x => x.uid), ['3', '6']);
});
test('Fahrzeuge ohne Gerät, lange nicht genutzt', () => {
  assert.deepEqual(without([{ name: 'Florian Taufkirchen 40/1 · HLF 20', status: 'ok', role: 'lead' }, { name: 'Florian Taufkirchen 30/1', status: 'blocked', role: 'lead' }], fleet).map(f => f.id), ['b']);
  const now = Date.parse('2026-12-22T00:00:00Z');
  assert.equal(isOld({ updated: '2026-10-01T00:00:00Z' }, now), true); assert.equal(isOld({ updated: '2026-12-01T00:00:00Z' }, now), false);
});
