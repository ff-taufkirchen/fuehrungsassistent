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
  assert.equal(S.e.ort, ''); assert.ok(texts().includes('HLF: Im Einsatz'), 'Logfile behält auch Zurückgenommenes'); assert.ok(texts().some(t => t.startsWith('Rückgängig'))); assert.ok(texts().includes('Lage unter Kontrolle'));
  D.editEntry(x.id, { text: 'Feuer aus' }); redo();
  assert.equal(S.e.ort, 'A'); assert.ok(texts().includes('HLF: Im Einsatz')); assert.ok(texts().includes('Feuer aus')); assert.ok(!texts().includes('Lage unter Kontrolle'));
  D.removeEntry(x.id); undo();
  assert.ok(!texts().includes('Feuer aus')); assert.ok(texts().some(t => t.includes('gelöscht') && t.includes('Feuer aus')), 'gelöschter Eintrag steht im Logfile');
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
test('Zeichen der Lagekarte stehen im Logfile, nicht im Tagebuch', () => {
  start();
  commit(e => e.map.objects.push({ id: 'o', kind: 'symbol', t: 5, ll: [48.1, 12.1] }));
  D.addEntry('Von Hand');
  const d = D.diary(S.e.id), z = d.find(n => n.pos);
  assert.match(z.text, /^Karte: .* gesetzt$/); assert.deepEqual(z.pos, [48.1, 12.1]); assert.equal(z.own, false);
  assert.deepEqual(d.filter(n => n.own).map(n => n.text), ['Von Hand']); assert.equal(D.diary('fehlt'), null);
});
test('Logfile: mehrfaches Verschieben kurz hintereinander ist eine Zeile, Löschen steht dabei', () => {
  start();
  commit(e => e.map.objects.push({ id: 'o', kind: 'symbol', ll: [48, 12] }));
  const n = S.e.log.length;
  for (const x of [48.1, 48.2, 48.3]) commit(e => { e.map.objects[0].ll = [x, 12]; });
  assert.equal(S.e.log.length, n + 1); assert.deepEqual(S.e.log.at(-1).p, [48.3, 12]);
  commit(e => { e.map.objects.length = 0; });
  assert.match(S.e.log.at(-1).text, /gelöscht$/);
});
test('Einsatzleiter: der erste gilt ab Einsatzbeginn, der nächste ab dem Wechsel, Rückgängig nimmt ihn zurück', () => {
  start(); S.e.created -= 600e3; state.logNeu();
  const el = () => D.diary(S.e.id).filter(n => n.el !== undefined), setze = n => commit(e => { e.el = { ...e.el, leiter: n }; });
  setze('Falsch'); undo(); assert.equal(el().length, 0, 'zurückgenommen');
  setze('Huber');
  assert.equal(el()[0].text, 'Einsatzleiter: Huber'); assert.equal(el()[0].ts, S.e.created); assert.ok(el()[0].erfasst > S.e.created); assert.equal(el()[0].own, true);
  commit(e => { e.ort = 'B'; }); assert.equal(el().length, 1);
  setze('Meier'); assert.equal(el()[1].text, 'Einsatzleiter gewechselt: Huber → Meier'); assert.ok(el()[1].ts > S.e.created + 500e3);
  undo(); assert.deepEqual(el().map(n => n.el), ['Huber']); redo(); assert.deepEqual(el().map(n => n.el), ['Huber', 'Meier']);
  setze(''); assert.match(el()[2].text, /ausgetragen/);
});
test('Speicher voll: Eintrag wird abgelehnt, nichts Halbes bleibt stehen', () => {
  start(); const n = S.e.log.length;
  ctl.limit = used(); assert.equal(D.addEntry('passt nicht mehr'), null); ctl.limit = Infinity;
  assert.equal(S.e.log.length, n); assert.equal(loadEinsatz(S.e.id).log.length, n);
});
