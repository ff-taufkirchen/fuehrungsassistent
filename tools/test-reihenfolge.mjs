// Reihenfolge der Kräfte beim Platzieren auf der Lagekarte: Vorrang aus der Fahrzeugliste der Verwaltung.
import test from 'node:test';
import assert from 'node:assert/strict';
import { db, vonAnderem } from './testumgebung.mjs';
const { placeOrder } = await import('../js/kraefte.js');
const { loadFleet, saveVehicle } = await import('../js/fahrzeuge.js');
const { prefs } = await import('../js/state.js');
const kraefte = () => [
  { name: 'Florian Nachbarort 40/1', t: 1 }, { name: 'Rotkreuz Musterstadt 71/1', t: 2 }, { name: '', typ: 'LF 20', t: 3 },
  { name: 'Florian Musterdorf 30/1', t: 5 }, { name: 'ED-T FL Musterdorf 40/1', t: 6 }, { name: 'Florian Musterdorf 11/1', t: 7 }, { name: 'KBM Müller', t: 4 },
];
const folge = () => kraefte().sort(placeOrder()).map(f => f.t);

test('ohne Vorrang zählt nur die Ankunft', async () => {
  db.clear(); localStorage.removeItem('lk:fztyp');
  assert.deepEqual(folge(), [1, 2, 3, 4, 5, 6, 7]);
  localStorage.setItem('lk:fztyp', JSON.stringify({ unit: prefs.unit.id, typ: {} }));   // Kopie einer älteren Fassung
  assert.deepEqual(folge(), [1, 2, 3, 4, 5, 6, 7]);
});
test('Vorrang gilt für jeden Ort, auch ohne Netz und Typ, nur für die eigene Einheit', async () => {
  db.clear();
  await vonAnderem('U:fs', 'fv:a', 'fv', { name: 'Florian Musterdorf 11/1', vor: 1 });
  await vonAnderem('U:fs', 'fv:b', 'fv', { name: 'Florian Musterdorf 40/1', typ: 'HLF 20', vor: 2 });
  await vonAnderem('U:fs', 'fv:c', 'fv', { name: 'Florian Nachbarort 40/1', typ: 'LF 20', vor: 3 });
  await vonAnderem('U:fs', 'fv:d', 'fv', { name: 'Florian Musterdorf 30/1', typ: 'DLK 23-12' });
  const { list } = await loadFleet();
  assert.deepEqual(folge(), [7, 6, 1, 2, 3, 4, 5]);
  await saveVehicle({ ...list.find(v => v.id === 'a'), vor: null }); await loadFleet(); db.clear();
  assert.deepEqual(folge(), [6, 1, 2, 3, 4, 5, 7]);
  const u = prefs.unit; prefs.unit = { ...u, id: 'X' };
  assert.deepEqual(folge(), [1, 2, 3, 4, 5, 6, 7]); prefs.unit = u;
});
