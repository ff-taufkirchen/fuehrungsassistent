// Gemeinsames Einsatztagebuch von Lagekarte und Doku: node --test tools/test-tagebuch.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { state, ctl, used } from './testumgebung.mjs';
const { S, commit, undo, redo, createEinsatz, setCurrent, loadEinsatz } = state;
const D = await import('../js/tagebuch.js');
const start = () => setCurrent(createEinsatz({ title: 'Test' }));
const texts = () => S.e.log.map(l => l.text);

test('Rückgängig und Wiederholen lassen eigene Einträge stehen', () => {
  start();
  commit(e => { e.ort = 'A'; e.log.push({ id: 'auto', t: Date.now(), text: 'HLF: Im Einsatz' }); });
  const x = D.addEntry('Lage unter Kontrolle', 'an ILS');
  undo();
  assert.equal(S.e.ort, ''); assert.ok(!texts().includes('HLF: Im Einsatz')); assert.ok(texts().includes('Lage unter Kontrolle'));
  D.editEntry(x.id, { text: 'Feuer aus' }); redo();
  assert.equal(S.e.ort, 'A'); assert.ok(texts().includes('HLF: Im Einsatz')); assert.ok(texts().includes('Feuer aus')); assert.ok(!texts().includes('Lage unter Kontrolle'));
  D.removeEntry(x.id); undo();
  assert.ok(!texts().includes('Feuer aus'));
});
test('Geänderte Uhrzeit gilt als Nachtrag, die erste Erfassung bleibt', () => {
  start();
  const x = D.addEntry('Eintrag'), t = x.t;
  D.editEntry(x.id, { t: t - 60000 }); D.editEntry(x.id, { t: t - 120000 });
  assert.equal(S.e.log.find(l => l.id === x.id).erf, t);
  const y = D.addEntry('Letzte Messung'); D.editEntry(y.id, { t: y.t + 5 }, false);
  assert.equal(S.e.log.find(l => l.id === y.id).erf, undefined);
  assert.equal(D.editEntry('fehlt', { text: 'x' }), false);
});
test('Zeichen der Lagekarte stehen mit im Tagebuch, nach Zeit sortiert', () => {
  start();
  commit(e => e.map.objects.push({ id: 'o', kind: 'symbol', t: 5 }));
  const d = D.diary(S.e.id, o => 'Zeichen ' + o.id);
  assert.equal(d[0].text, 'Zeichen o'); assert.ok(d[0].map); assert.equal(D.diary('fehlt', String), null);
});
test('Speicher voll: Eintrag wird abgelehnt, nichts Halbes bleibt stehen', () => {
  start(); const n = S.e.log.length;
  ctl.limit = used(); assert.equal(D.addEntry('passt nicht mehr'), null); ctl.limit = Infinity;
  assert.equal(S.e.log.length, n); assert.equal(loadEinsatz(S.e.id).log.length, n);
});
