// Fahrzeugliste der Einheit (js/fahrzeuge.js): gemeinsam für Führungsassistent, Verwaltung und Förderstrecken-App.
import test from 'node:test';
import assert from 'node:assert/strict';
import { db, vonAnderem, lesen } from './testumgebung.mjs';
const { loadFleet, saveVehicle, removeVehicle, symForType } = await import('../js/fahrzeuge.js');

test('anlegen, ändern, löschen; fremde Felder und andere Zeilen bleiben', async () => {
  db.clear();
  await vonAnderem('U:fs', 'fs:r1', 'fs', { name: 'Strecke' });
  await vonAnderem('U:fs', 'fv:a', 'fv', { name: 'Florian Test 40/1', typ: 'HLF 20', b: 14, neu: 'x' });
  await saveVehicle({ name: 'Florian Test 11/1', typ: 'MZF' });
  let { list } = await loadFleet();
  assert.deepEqual(list.map(v => v.name), ['Florian Test 11/1', 'Florian Test 40/1']);
  await saveVehicle({ ...list[1], b: 20 });
  const a = await lesen('U:fs', 'fv:a');
  assert.equal(a.b, 20); assert.equal(a.neu, 'x'); assert.equal(a.u, undefined);
  ({ list } = await loadFleet());
  await removeVehicle(list[1]);
  assert.equal(db.get('U:fs|fv:a').deleted, true); assert.equal(db.get('U:fs|fv:a').data, null);
  assert.equal((await loadFleet()).list.length, 1);
  assert.equal(db.get('U:fs|fs:r1').deleted, false);
});
test('inzwischen anderswo geändert: nicht überschreiben', async () => {
  db.clear();
  await vonAnderem('U:fs', 'fv:a', 'fv', { name: 'A', typ: 'LF 10' });
  const { list: [alt] } = await loadFleet();
  await vonAnderem('U:fs', 'fv:a', 'fv', { name: 'A', typ: 'LF 20' });
  await assert.rejects(saveVehicle({ ...alt, typ: 'RW' }), e => e.stale);
  await assert.rejects(removeVehicle(alt), e => e.stale);
  assert.equal((await lesen('U:fs', 'fv:a')).typ, 'LF 20');
});
test('Zeichen zum Fahrzeugtyp', () => {
  assert.deepEqual(['HLF 20', 'LF 20 KatS', 'TLF 3000', 'DLK 23/12', 'MZF', 'GW-L2', 'KdoW', 'Boot', ''].map(symForType), ['fw-hlf', 'fw-lf', 'fw-tlf', 'fw-dlk', 'fw-mtw', 'fw-gw', 'fw-elw', null, null]);
});
