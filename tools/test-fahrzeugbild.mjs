// Fahrzeugbild (js/fahrzeugbild.js): verschlüsselt ablegen, laden, löschen; angezeigt werden nur fertige Pixelbilder.
import test from 'node:test';
import assert from 'node:assert/strict';
import { db, vonAnderem } from './testumgebung.mjs';
const { saveImage, loadImage, removeImage } = await import('../js/fahrzeugbild.js');
const PNG = 'data:image/png;base64,iVBORw0KGgo=';

test('ablegen, laden, löschen', async () => {
  db.clear();
  const id = await saveImage(PNG), row = db.get('U:bild|fb:' + id);
  assert.ok(!JSON.stringify(row).includes('iVBORw0KGgo'), 'liegt nur verschlüsselt auf dem Server');
  assert.equal(await loadImage(id), PNG);
  await removeImage(id);
  assert.equal(db.size, 0); assert.equal(await loadImage(id), null);
});
test('SVG oder fremde Adressen werden nicht angezeigt', async () => {
  for (const src of ['data:image/svg+xml;base64,PHN2Zz4=', 'https://example.org/a.png', 'data:text/html,x', PNG + '" onerror="x', null]) {
    await vonAnderem('U:bild', 'fb:x', 'fb', { src });
    assert.equal(await loadImage('x'), null);
  }
});
