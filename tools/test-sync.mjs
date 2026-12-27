// Abgleich zwischen den Tablets (js/sync.js, js/merge.js). Aufruf: node --test tools/test-sync.mjs
import test, { beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { db, ctl, used, toasts, channels, state, sync, wait, neuerEinsatz, zeile, vonAnderem, lesen, oeffnen, leeren } from './testumgebung.mjs';
import { fieldMarks, merge } from '../js/merge.js';
const { S, commit } = state;
beforeEach(leeren);
after(() => setTimeout(() => process.exit(), 50));   // offene Wiederholungs-Timer der App
const fz = (id, x = {}) => ({ id, name: id, status: 'anfahrt', auftrag: '', ...x });

test('Speicher voll beim Empfang: nach dem Neuöffnen wird nichts für andere gelöscht', async () => {
  const e = neuerEinsatz('Brand', 'R'); await oeffnen(e.id);
  for (let i = 0; i < 3; i++) await vonAnderem('R', 'k:f' + i, 'force', fz('f' + i, { x: 'y'.repeat(3000) }));
  ctl.limit = used() + 4000;
  await sync.connect(S.e);
  assert.equal(S.e.forces.length, 3, 'im Arbeitsspeicher sichtbar');
  assert.ok(toasts.some(t => /Speicher voll/.test(t)));
  ctl.limit = Infinity;
  await oeffnen(e.id);
  assert.equal([...db.values()].filter(r => r.deleted).length, 0);
  assert.equal(state.loadEinsatz(e.id).forces.length, 3);
});

test('Speicher voll bei eigener Änderung: alter Stand überschreibt nach dem Neuöffnen nichts', async () => {
  const e = neuerEinsatz('Brand', 'R', { forces: [fz('f1')] }); await oeffnen(e.id);
  ctl.limit = used() + 60;   // Merker passen noch, der Einsatz nicht mehr
  assert.throws(() => commit(x => { x.forces[0].auftrag = 'Riegelstellung '.repeat(20); }));
  await sync.connect(S.e);   // lädt trotzdem hoch
  assert.match((await lesen('R', 'k:f1')).auftrag, /Riegel/);
  ctl.limit = Infinity;
  await oeffnen(e.id);
  assert.match(S.e.forces[0].auftrag, /Riegel/);
  assert.match((await lesen('R', 'k:f1')).auftrag, /Riegel/);
});

test('Mehr als 1.000 Teile kommen vollständig an', async () => {
  for (let i = 0; i < 1300; i++) await vonAnderem('R', 'l:' + i, 'log', { id: '' + i, t: i, text: 'Eintrag ' + i });
  await oeffnen(neuerEinsatz('Unwetter', 'R', { log: [] }).id);
  assert.equal(S.e.log.length, 1300);
});

test('Einsatzwechsel während eines Abrufs mischt keine Daten', async () => {
  await vonAnderem('RA', 'k:fa', 'force', fz('fa'));
  const a = neuerEinsatz('A', 'RA'), b = neuerEinsatz('B', 'RB');
  let go; ctl.hold = () => new Promise(r => { go = r; });
  const p = oeffnen(a.id); await wait(20); ctl.hold = null;
  await oeffnen(b.id); go(); await p; await wait(20);
  assert.equal(S.e.title, 'B'); assert.equal(S.e.forces.length, 0);
  assert.ok(![...db.values()].some(r => r.room === 'RB' && r.id === 'k:fa'));
});

test('Änderung ohne Netz und fremde Änderung am selben Fahrzeug bleiben beide', async () => {
  const e = neuerEinsatz('X', 'R', { forces: [fz('f1')] }); await oeffnen(e.id); sync.disconnect();
  commit(x => { x.forces[0].auftrag = 'Innenangriff'; });
  await vonAnderem('R', 'k:f1', 'force', fz('f1', { status: 'einsatz' }));
  await oeffnen(e.id);
  assert.deepEqual([S.e.forces[0].auftrag, S.e.forces[0].status], ['Innenangriff', 'einsatz']);
  const srv = await lesen('R', 'k:f1');
  assert.deepEqual([srv.auftrag, srv.status], ['Innenangriff', 'einsatz']);
  assert.equal(toasts.length, 0);
});

test('Dasselbe Feld auf beiden Seiten: Stand des anderen gilt, mit Hinweis', async () => {
  const e = neuerEinsatz('X', 'R', { forces: [fz('f1')] }); await oeffnen(e.id); sync.disconnect();
  commit(x => { x.forces[0].auftrag = 'hier'; });
  await vonAnderem('R', 'k:f1', 'force', fz('f1', { auftrag: 'dort' }));
  await oeffnen(e.id);
  assert.equal(S.e.forces[0].auftrag, 'dort');
  assert.ok(toasts.some(t => /f1 \(Auftrag\)/.test(t)), toasts.join());
});

test('Live empfangener Strich löscht den eigenen, noch nicht gesendeten nicht', async () => {
  const e = neuerEinsatz('X', 'R'); await oeffnen(e.id);
  const id = S.e.floors[0].id, w = i => ({ id: i, a: [0, 0], b: [1, 0] });
  commit(x => { x.floors[0].walls.push(w('hier')); });
  const r = await zeile('R', 'f:' + id, 'floor', { ...e.floors[0], walls: [w('dort')] });
  db.set('R|' + r.id, r);
  await channels.at(-1).recv.rows({ payload: { rows: [r] } }); await wait(700);
  assert.deepEqual(S.e.floors[0].walls.map(x => x.id).sort(), ['dort', 'hier']);
  assert.equal((await lesen('R', 'f:' + id)).walls.length, 2);
});

test('Weitertippen während des Hochladens ist kein Konflikt', async () => {
  const e = neuerEinsatz('X', 'R', { forces: [fz('f1')] }); await oeffnen(e.id);
  commit(x => { x.forces[0].auftrag = 'eins'; });
  let r0; ctl.hold = op => (op === 'upsert' ? new Promise(r => { r0 = r; }) : null);
  await wait(600);
  commit(x => { x.forces[0].auftrag = 'eins zwei'; });
  ctl.hold = null; r0(); await wait(700);
  assert.equal(S.e.forces[0].auftrag, 'eins zwei');
  assert.equal((await lesen('R', 'k:f1')).auftrag, 'eins zwei');
});

test('Löschen wird weiterhin übertragen', async () => {
  const e = neuerEinsatz('X', 'R', { forces: [fz('f1'), fz('f2')] }); await oeffnen(e.id);
  commit(x => { x.forces.shift(); }); await wait(700);
  assert.equal(db.get('R|k:f1').deleted, true); assert.equal(db.get('R|k:f2').deleted, false);
});

test('merge: Listen je Element, Löschungen auf beiden Seiten', () => {
  const base = { w: [{ id: 1, v: 0 }, { id: 2, v: 0 }, { id: 3, v: 0 }], n: 'a' };
  const { data, conflicts } = merge(fieldMarks(base), { w: [{ id: 1, v: 1 }, { id: 3, v: 0 }, { id: 4, v: 0 }], n: 'a' }, { w: [{ id: 1, v: 0 }, { id: 2, v: 0 }, { id: 5, v: 0 }], n: 'b' });
  assert.deepEqual(data, { w: [{ id: 1, v: 1 }, { id: 5, v: 0 }, { id: 4, v: 0 }], n: 'b' });
  assert.deepEqual(conflicts, []);
});
