// Fahrzeugliste der Einheit (js/fahrzeuge.js): gemeinsam für Führungsassistent, Verwaltung und Förderstrecken-App.
import test from 'node:test';
import assert from 'node:assert/strict';
import { db, vonAnderem, lesen } from './testumgebung.mjs';
const { loadFleet, saveVehicle, removeVehicle, symForType, vehFromCall } = await import('../js/fahrzeuge.js');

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
test('Typ aus dem Funkrufnamen: nur so genau wie die Kennzahl', () => {
  db.clear(); localStorage.removeItem('lk:fztyp');
  const t = n => vehFromCall(n).typ;
  assert.deepEqual([40, 41, 42, 43, 44, 46, 47, 48, 49].map(n => t(`Florian Musterdorf ${n}/1`)), ['HLF 20', 'LF 20', 'HLF 10', 'LF 10', 'TSF', 'TSF-W', 'LF', 'LF', 'LF']);
  assert.deepEqual([10, 11, 12, 13, 14, 21, 30, 34, 36, 45, 56, 61, 63, 65, 66, 67, 79, 15, 64].map(n => t(`FL Musterdorf ${n} / 2`)), ['KdoW', 'MZF', 'ELW 1', 'ELW 2', 'MTW', 'TLF 3000', 'DLK', 'Kran', 'WLF', 'TSA', 'GW-L', 'RW', 'LiMa', 'KlaF', 'Mess', 'Dekon-P', 'FR', '', '']);
  assert.deepEqual([20, 21, 22, 23].map(n => t(`Florian Musterdorf ${n}/1`)), ['TLF 3000', 'TLF 3000', 'TLF 2000', 'TLF 4000']);
  assert.deepEqual([71, 72, 76, 40].map(n => t(`Rotkreuz Musterstadt ${n}/1`)), ['RTW', 'KTW', 'NEF', '']);
  assert.deepEqual(vehFromCall('Heros Musterstadt 22/51'), { typ: '', staerke: [0, 1, 2], pa: 0, org: 'thw' });
  assert.deepEqual(vehFromCall('Florian Musterdorf 45/1').staerke, [0, 0, 0]);
  assert.deepEqual(['Florian Musterdorf', 'Kater Musterstadt 1/1', ''].map(t), ['', '', '']);
  assert.deepEqual(vehFromCall('Florian Musterdorf 47/1'), { typ: 'LF', staerke: [0, 1, 5], pa: 2, org: 'fw' });
  assert.equal(vehFromCall('Rotkreuz Musterstadt 71/1').org, 'rd');
});
test('Typ aus der Fahrzeugliste geht vor, auch ohne Netz, nur beim richtigen Ort und nur für die eigene Einheit', async () => {
  db.clear();
  await vonAnderem('U:fs', 'fv:a', 'fv', { name: 'Florian Musterdorf 43/1', typ: 'MLF' });
  await loadFleet(); db.clear();
  assert.deepEqual(vehFromCall('ED-T FL Musterdorf 43/1'), { typ: 'MLF', staerke: [0, 1, 5], pa: 2, org: 'fw' });
  assert.equal(vehFromCall('Florian Nachbarort 43/1').typ, 'LF 10');
  const { prefs } = await import('../js/state.js'), u = prefs.unit;
  prefs.unit = { ...u, id: 'X' }; assert.equal(vehFromCall('Florian Musterdorf 43/1').typ, 'LF 10'); prefs.unit = u;
});
