// Alle Programmteile müssen in der Dateiliste des jeweiligen Service Workers stehen, sonst fehlen sie ohne Netz.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const root = path.join(import.meta.dirname, '..');
const NUR_ONLINE = ['vendor/tesseract/tesseract.esm.min.js'];   // Texterkennung für Fax-Fotos

for (const app of ['.', 'foerderstrecke', 'verwaltung', 'flugcheck', 'berichte']) test(`Offline-Dateiliste vollständig: ${app === '.' ? 'Führungsassistent' : app}`, () => {
  const dir = path.join(root, app), sw = fs.readFileSync(path.join(dir, 'sw.js'), 'utf8'), seen = new Set();
  (function walk(f) {
    if (seen.has(f)) return; seen.add(f);
    for (const m of fs.readFileSync(f, 'utf8').matchAll(/(?:from|import)\s*\(?\s*'(\.[^']+)'/g)) walk(path.join(path.dirname(f), m[1]));
  })(path.join(dir, 'js/app.js'));
  const fehlt = [...seen].map(f => path.relative(dir, f)).filter(f => !sw.includes(`'${f}'`) && !NUR_ONLINE.includes(f));
  assert.deepEqual(fehlt, []);
  for (const [, f] of sw.match(/const APP = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)) assert.ok(fs.existsSync(path.join(dir, f)), `${f} gibt es nicht`);
});

// Jede App braucht ihre Anleitung samt allen Bildern in der Dateiliste.
for (const [app, id] of [['.', 'fa'], ['foerderstrecke', 'fs'], ['verwaltung', 'adm']]) test(`Anleitung ohne Netz: ${id}`, () => {
  const sw = fs.readFileSync(path.join(root, app, 'sw.js'), 'utf8'), html = fs.readFileSync(path.join(root, 'anleitung', `${id}.html`), 'utf8');
  const bilder = [...html.matchAll(/<img src="([^"]+)"/g)].map(m => m[1]);
  assert.ok(bilder.length > 0);
  assert.deepEqual([`${id}.html`, ...bilder].filter(f => !sw.includes(`anleitung/${f}'`)), []);
});
