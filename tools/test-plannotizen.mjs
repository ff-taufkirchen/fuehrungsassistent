// Notizen im Feuerwehrplan (js/plannotizen.js): Sie müssen mit dem Einsatzende verschwinden und dürfen nie im Einsatz selbst landen.
import test from 'node:test';
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = new Proxy({
  getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k),
}, { ownKeys: () => [...store.keys()], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) });
const { S, prefs, createEinsatz, saveEinsatz, deleteEinsatz } = await import('../js/state.js');
const { notesEinsatz, loadNotes, saveNotes, sweepNotes, hitsStroke } = await import('../js/plannotizen.js');
const strich = { c: '#111111', w: 0.01, p: [[0.1, 0.1], [0.5, 0.1]] };
const start = room => { S.e = createEinsatz({ title: 'Test' }); S.view = null; if (room) { S.e.sync = { room }; prefs.unitActive = { a: { room }, u: 1 }; } else delete prefs.unitActive; return S.e; };
const da = e => !!loadNotes(e.id, 'plan')[2];

test('bleiben im laufenden Einsatz, je Plan und Seite, nicht in den Einsatzdaten', () => {
  const e = start(); assert.ok(saveNotes(notesEinsatz(), 'plan', { 1: [], 2: [strich] })); saveEinsatz(e); sweepNotes();
  assert.deepEqual(loadNotes(e.id, 'plan'), { 2: [strich] });
  assert.deepEqual(loadNotes(e.id, 'anderer'), {});
  assert.ok(!store.get('lk:e:' + e.id).includes('#111111'));
});
test('verschwinden beim Abschließen und Löschen', () => {
  for (const ende of [e => { e.closed = 1; saveEinsatz(e); }, e => deleteEinsatz(e.id)]) {
    const e = start(); saveNotes(e.id, 'plan', { 2: [strich] }); assert.ok(da(e)); ende(e); assert.ok(!da(e));
  }
});
test('verschwinden, wenn der Einsatz für alle beendet wird', () => {
  const e = start('raum1'); saveNotes(e.id, 'plan', { 2: [strich] });
  sweepNotes(); assert.ok(da(e));
  prefs.unitActive = { a: null, u: 2 }; sweepNotes(); assert.ok(!da(e));
});
test('ohne laufenden Einsatz wird nichts gespeichert', () => {
  const e = start(); e.closed = 1; assert.equal(notesEinsatz(), null);
  saveNotes(e.id, 'plan', { 2: [strich] }); assert.ok(!da(e));
  S.e = null; assert.equal(notesEinsatz(), null); assert.deepEqual(loadNotes(null, 'plan'), {});
});
test('Radierer trifft auch zwischen zwei Punkten', () => {
  assert.ok(hitsStroke(strich, [0.3, 0.11], 0.01));
  assert.ok(!hitsStroke(strich, [0.3, 0.2], 0.01));
});
