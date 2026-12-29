// Auswahl der Infoblöcke in der Präsentation (js/presblocks.js)
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { sichtbar, raster } = await import('../js/presblocks.js');
const da = ['#mapView', '#floorView', '#presSide'];

test('ausgeblendete Blöcke fehlen, einer bleibt immer', () => {
  assert.deepEqual(sichtbar(da, [], null), da);
  assert.deepEqual(sichtbar(da, ['#mapView'], null), ['#floorView', '#presSide']);
  assert.deepEqual(sichtbar(da, da, null), ['#mapView']);
});
test('großer Block steht allein, auch wenn er sonst ausgeblendet wäre; ohne Inhalt zählt er nicht', () => {
  assert.deepEqual(sichtbar(da, ['#presSide'], '#floorView'), ['#floorView']);
  assert.deepEqual(sichtbar(da, [], '#presForces'), da);
});
test('Raster hat für jeden Block einen eigenen Platz', () => {
  for (const n of [1, 2, 3, 4]) { const p = raster(n)[2]; assert.equal(p.length, n); assert.equal(new Set(p.map(String)).size, n); }
});
