// Checklisten (js/checklisten.js, doku) und Maße auf der Karte (js/messen.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { db } from './testumgebung.mjs';
import '../doku/js/core.js';
import '../doku/js/media.js';
const C = await import('../js/checklisten.js'), M = await import('../js/messen.js'), D = await import('../js/dokusync.js');
const { fieldMarks } = await import('../js/merge.js');

test('Kreis, Strecke, Fläche', () => {
  const c = [48.3456, 12.1289], k = M.kreis(c, 50);
  for (const p of k) assert.ok(Math.abs(M.abstand(c, p) - 50) < 0.1);
  assert.ok(Math.abs(M.flaeche(k) - Math.PI * 2500) < 30);
  assert.ok(Math.abs(M.laenge([k[0], c, k[36]]) - 100) < 0.2);
  assert.equal(M.flaeche(k.slice(0, 2)), 0);
  assert.equal(M.fmtStrecke(245.4), '245 m'); assert.equal(M.fmtStrecke(1250), '1,25 km'); assert.equal(M.fmtFlaeche(12000), '1,2 ha');
  for (const [s, r] of [['50', 50], ['1.000', 1000], [' 75 m', 75], ['', null], ['abc', null], ['0', null], ['99999', null]]) assert.equal(M.leseRadius(s), r, s);
});

test('Punkte lesen und passende Liste finden', () => {
  assert.deepEqual(C.lesePunkte('# Kopf\n\n  eins \n#\nzwei'), [{ t: 'Kopf', k: 1 }, { t: 'eins' }, { t: 'zwei' }]);
  for (const v of C.VORLAGEN) assert.deepEqual(C.lesePunkte(C.alsText(v.p)), v.p);
  const treffer = t => C.VORLAGEN.filter(v => C.passt(v, t)).map(v => v.id);
  assert.deepEqual(treffer('B 3 Zimmerbrand'), ['brand']);
  assert.deepEqual(treffer('THL 3 Verkehrsunfall'), ['vu']);
  assert.deepEqual(treffer('Gasgeruch im Gebäude'), ['gas']);
  assert.deepEqual(treffer('ABC 2'), ['abc']);
  assert.deepEqual(treffer('Abgasanlage prüfen, Ölspur'), []);
});

test('Eigene Listen: ersetzen, ausblenden, zurücksetzen, gleichzeitige Änderung', async () => {
  await C.speichere({ id: 'brand', name: 'Brand Taufkirchen', w: 'Brand', p: [{ t: 'a' }] });
  await C.speichere({ name: 'Unwetter', w: 'Sturm', p: [{ t: 'b' }] });
  let l = await C.ladeEigene();
  assert.deepEqual(l.map(x => x.name), ['Brand Taufkirchen', 'Unwetter']);
  assert.equal(C.listen().list.find(v => v.id === 'brand').name, 'Brand Taufkirchen', 'Kopie auf dem Gerät');
  const b = l[0];
  await C.speichere({ ...b, aus: true });
  await assert.rejects(C.speichere({ ...b, name: 'veraltet' }), /inzwischen/);
  assert.ok(!C.zusammen(await C.ladeEigene()).some(v => v.id === 'brand'));
  await C.speichere((await C.ladeEigene()).find(v => v.id === 'brand'), true);
  assert.equal(C.zusammen(await C.ladeEigene()).find(v => v.id === 'brand').name, 'Brand im Gebäude');
  await C.speichere({ id: 'brand', name: 'wieder angepasst', p: [{ t: 'c' }] });
  assert.equal((await C.ladeEigene()).find(v => v.id === 'brand').name, 'wieder angepasst');
  assert.ok([...db.values()].filter(r => r.id.startsWith('cl:') && r.data).every(r => !JSON.stringify(r.data).includes('angepasst')), 'verschlüsselt');
});

test('Einstellung der Einheit: ob und wie Checklisten verwendet werden', async () => {
  assert.deepEqual((await C.lade()).einst, { art: 'alle', eigene: true }, 'ohne Einstellung wie bisher');
  await C.speichereEinst({ art: 'passend', eigene: false });
  const d = await C.lade();
  assert.deepEqual(d.einst, { art: 'passend', eigene: false });
  assert.ok(d.list.every(l => l.id !== 'clcfg'));
  assert.deepEqual(C.listen().einst, d.einst, 'Kopie auf dem Gerät');
  await assert.rejects(C.speichereEinst({ art: 'aus' }, 1), /inzwischen/);
  await C.speichereEinst({ art: 'aus', eigene: true }, d.einstU);
  assert.equal((await C.lade()).einst.art, 'aus');
  const ids = (art, text) => C.angebot(C.VORLAGEN, { art }, text).map(v => v.id);
  assert.deepEqual(ids('aus', 'B 3'), []);
  assert.deepEqual(ids('passend', 'B 3 Zimmerbrand'), ['brand', 'ende']);
  assert.equal(ids('passend', '').length, C.VORLAGEN.length, 'ohne Stichwort alle');
  assert.equal(ids('alle', 'ABC 2')[0], 'abc'); assert.equal(ids('alle', 'ABC 2').length, C.VORLAGEN.length);
});

test('Zwei Tablets haken gleichzeitig ab', () => {
  const pr = v => ({ id: 'x', type: 'cl', ts: 1, note: 'n', v: { name: 'Brand', src: 'brand', ...v.v }, rows: { punkte: [{ id: 'a', t: 'A' }, { id: 'b', t: 'B' }, ...(v.p || [])] } });
  const teil = v => D.teile({ prots: [pr(v)], start: 1 }, [], [], null, false).get('p:x');
  const hier = teil({ v: { p_a: { s: 'ok', ts: 5, von: 'HLF' } } }), dort = teil({ v: { p_b: { s: 'n', ts: 6, von: 'MZF' } }, p: [{ id: 'c', t: 'C' }] });
  const e = { prots: [] }; D.einsetzen(e, 'p:x', D.vereine('p:x', fieldMarks(teil({})), hier, dort));
  assert.equal(e.prots[0].v.p_a.von, 'HLF'); assert.equal(e.prots[0].v.p_b.von, 'MZF'); assert.equal(e.prots[0].rows.punkte.length, 3);
  assert.deepEqual(window.ED.Media.clStand(e.prots[0]), { n: 3, ok: 2 });
  assert.equal(window.ED.Media.protName(e.prots[0]), 'Checkliste Brand');
});
