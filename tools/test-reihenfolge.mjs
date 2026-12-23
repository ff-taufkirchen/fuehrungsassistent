// Reihenfolge der Kräfte beim Platzieren auf der Lagekarte (js/kraefte.js): eigene Wehr zuerst.
import test from 'node:test';
import assert from 'node:assert/strict';
import './testumgebung.mjs';
const { placeOrder } = await import('../js/kraefte.js');

test('Einheiten aus Taufkirchen stehen vorne, danach zählt die Ankunft', () => {
  const list = [
    { name: 'Florian Moosen 40/1', t: 1 }, { name: 'Rotkreuz Dorfen 71/1', t: 2 }, { name: '', typ: 'LF 20', t: 3 },
    { name: 'Florian Taufkirchen (Vils) 30/1', t: 5 }, { name: 'ED-T FL Taufkirchen 40/1', t: 4 }, { name: 'KBM Müller', t: 0 },
  ];
  assert.deepEqual(list.sort(placeOrder).map(f => f.name || f.typ),
    ['ED-T FL Taufkirchen 40/1', 'Florian Taufkirchen (Vils) 30/1', 'KBM Müller', 'Florian Moosen 40/1', 'Rotkreuz Dorfen 71/1', 'LF 20']);
});
