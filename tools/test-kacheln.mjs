// Kacheln je Fahrzeug (js/kacheln.js): gespeichert werden nur Abweichungen von der Vorgabe.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { TILES, tileOn, tilesOf } from '../js/kacheln.js';
const vorgabe = Object.fromEntries(TILES.map(t => [t.id, t.def]));

test('Vorgabe wird nicht gespeichert, Abweichungen schon', () => {
  assert.equal(tilesOf(vorgabe), null);
  const s = tilesOf({ ...vorgabe, ueb: false });
  assert.deepEqual(s, { ueb: false });
  assert.deepEqual(TILES.filter(t => tileOn(s, t) !== t.def).map(t => t.id), ['ueb']);
  assert.equal(tilesOf(vorgabe, s), null);
  assert.deepEqual(tilesOf(vorgabe, { spaeter: true }), { spaeter: true }, 'unbekannte Kachel bleibt erhalten');
  assert.ok(TILES.every(t => tileOn(null, t) === t.def));
});
test('zu jeder Kachel gibt es den Knopf auf der Startseite', () => {
  const html = fs.readFileSync(path.join(import.meta.dirname, '../index.html'), 'utf8');
  for (const t of TILES) assert.ok(html.includes(`id="${t.btn}"`), t.btn);
});
