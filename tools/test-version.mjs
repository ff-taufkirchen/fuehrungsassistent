// Versionsnummern: Die laufende Nummer muss zum Service Worker passen, sonst zeigt die App eine falsche Version.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const root = path.join(import.meta.dirname, '..');

for (const [name, dir, pre] of [['Führungsassistent', '.', 'lk-v'], ['Förderstrecke', 'foerderstrecke', 'fs-v'], ['Verwaltung', 'verwaltung', 'vw-v'], ['Flugcheck', 'flugcheck', 'fc-v'], ['Berichte', 'berichte', 'be-v']]) test(`Version und „Was ist neu“: ${name}`, async () => {
  const { BUILD, NEUES, APP_VERSION } = await import(path.join(root, dir, 'js/neues.js'));
  const sw = fs.readFileSync(path.join(root, dir, 'sw.js'), 'utf8').match(/const VERSION = '([^']+)'/)[1];
  assert.equal(sw, pre + BUILD, 'BUILD in neues.js und VERSION in sw.js müssen gleich sein');
  assert.equal(APP_VERSION, `${NEUES[0].v} (${BUILD})`);
  const zahl = v => { assert.match(v, /^\d+\.\d+\.\d+$/); return v.split('.').reduce((s, n) => s * 1000 + +n, 0); };
  NEUES.forEach((n, i) => {
    assert.ok(n.t.length && n.t.every(Boolean), `${n.v} ohne Text`);
    assert.match(n.d, /^\d\d\.\d\d\.\d{4}$/);
    if (i) assert.ok(zahl(NEUES[i - 1].v) > zahl(n.v), 'neueste Version gehört nach oben');
  });
});
