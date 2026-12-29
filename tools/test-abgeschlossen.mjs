// Abgeschlossene Einsätze sind nur noch lesbar, auf allen Tablets und auch nach einem Funkloch.
import test from 'node:test';
import assert from 'node:assert/strict';
import { db, toasts, state, sync, wait, neuerEinsatz, vonAnderem, lesen, oeffnen, leeren, client, doku, zeile } from './testumgebung.mjs';
import { addEntry, editEntry, removeEntry } from '../js/tagebuch.js';
const { S } = state;
const meta = (e, extra = {}) => ({ ...sync.items(e).get('meta').data, ...extra });
test.beforeEach(leeren);

test('Nach dem Abschluss ändert nichts mehr den Einsatz', async () => {
  await oeffnen(neuerEinsatz('Brand', 'r1').id);
  const x = addEntry('Lage unter Kontrolle');
  state.commit(e => { e.ort = 'Hauptstraße'; });
  state.closeCurrent();
  assert.ok(S.e.closed);
  assert.equal(S.e.log.at(-1).text, 'Einsatz abgeschlossen');
  const vorher = JSON.stringify(S.e);
  state.commit(e => { e.ort = 'falsch'; });
  assert.equal(addEntry('zu spät'), null);
  assert.equal(editEntry(x.id, { t: 1, text: 'anders', bem: '' }), false);
  assert.equal(removeEntry(x.id), false);
  assert.equal(state.undo(), false); assert.equal(state.redo(), false);
  state.closeCurrent();
  assert.equal(JSON.stringify(S.e), vorher);
  assert.equal(JSON.stringify(state.loadEinsatz(S.e.id).log), JSON.stringify(S.e.log));
  assert.ok(toasts.some(t => /abgeschlossen/.test(t)));
});

test('Der Abschluss und die letzten Änderungen gehen an die anderen Tablets', async () => {
  await oeffnen(neuerEinsatz('Brand', 'r2').id);
  const x = addEntry('letzter Eintrag');
  state.closeCurrent();
  await wait(700);
  assert.equal((await lesen('r2', 'meta')).closed, S.e.closed);
  assert.equal((await lesen('r2', 'l:' + x.id)).text, 'letzter Eintrag');
});

test('Anderes Tablet schließt ab: hier gesperrt', async () => {
  const e = await oeffnen(neuerEinsatz('Brand', 'r3').id);
  await wait(700);
  await vonAnderem('r3', 'meta', 'meta', meta(e, { closed: 12345 }));
  await oeffnen(e.id);
  assert.equal(S.e.closed, 12345);
  state.commit(x => { x.ort = 'falsch'; });
  assert.notEqual(S.e.ort, 'falsch');
});

test('Ohne Netz weitergearbeitet, inzwischen abgeschlossen: nichts davon kommt auf den Server', async () => {
  const e = await oeffnen(neuerEinsatz('Brand', 'r4').id);
  await wait(700);
  await vonAnderem('r4', 'meta', 'meta', meta(e, { closed: 12345 }));   // Live-Hinweis verpasst
  const x = addEntry('nach dem Abschluss');
  await wait(900);
  assert.equal(S.e.closed, 12345);
  assert.equal(db.has('r4|l:' + x.id), false);
  assert.ok(S.e.log.some(l => l.id === x.id), 'bleibt auf diesem Tablet stehen');
  assert.ok(toasts.some(t => /nur auf diesem Tablet/.test(t)));
});

test('Abschluss über die Einheit, auch für nicht geöffnete Einsätze', async () => {
  const a = neuerEinsatz('Brand', 'r5'), b = neuerEinsatz('Unwetter', 'r6');
  state.closeByRoom({ r5: 777 });
  assert.equal(state.loadEinsatz(a.id).closed, 777);
  assert.equal(state.loadEinsatz(b.id).closed, undefined);
  assert.equal(state.listEinsaetze().find(x => x.id === a.id).closed, 777);
});

test('Vor dem Beenden wird gewartet, bis der Abschluss auf dem Server steht', async () => {
  await oeffnen(neuerEinsatz('Brand', 'r7').id);
  await wait(700);
  state.closeCurrent('Einsatz beendet und abgeschlossen (ELW)');
  await sync.flushed();
  assert.equal((await lesen('r7', 'meta')).closed, S.e.closed);
  assert.equal(S.e.log.at(-1).text, 'Einsatz beendet und abgeschlossen (ELW)');
});

test('Admin öffnet wieder: gilt für alle, auch gegen eine alte Abschluss-Meldung, und lässt sich neu abschließen', async () => {
  const e = await oeffnen(neuerEinsatz('Brand', 'r8').id);
  await wait(700);
  state.closeCurrent(); const zu = S.e.closed;
  await wait(900);
  const geschlossen = await lesen('r8', 'meta');
  state.reopenCurrent('Einsatz wieder geöffnet (Admin)');
  assert.equal(S.e.closed, undefined);
  assert.equal(state.undo() && !!S.e.closed, false);
  await wait(900);
  const offen = await lesen('r8', 'meta');
  assert.equal(offen.closed, undefined); assert.ok(offen.auf > zu);
  state.closeByRoom({ r8: zu });
  assert.equal(S.e.closed, undefined);
  // Ein Tablet, das nur den Abschluss kannte, wird mit dem neuen Stand wieder frei
  await vonAnderem('r8', 'meta', 'meta', geschlossen); await oeffnen(e.id);
  assert.equal(S.e.closed, undefined);
  state.closeCurrent();
  assert.ok(S.e.closed > S.e.auf);
});
test('Anderes Tablet: gesperrt, dann vom Admin geöffnet', async () => {
  const e = await oeffnen(neuerEinsatz('Brand', 'r9').id);
  await wait(700);
  await vonAnderem('r9', 'meta', 'meta', meta(e, { closed: 1000 })); await oeffnen(e.id);
  assert.equal(S.e.closed, 1000);
  await vonAnderem('r9', 'meta', 'meta', meta(e, { closed: undefined, auf: 2000 })); await oeffnen(e.id);
  assert.equal(S.e.closed, undefined);
  state.commit(x => { x.ort = 'Hauptstraße'; });
  await wait(900);
  assert.equal((await lesen('r9', 'meta')).ort, 'Hauptstraße');
  state.closeByRoom({ r9: true });
  assert.ok(S.e.closed > 2000);
});

test('Startseite: nur woran gerade gearbeitet wird', async () => {
  const H = 3600e3, lauf = neuerEinsatz('läuft', 'U:1'), aus = neuerEinsatz('für die Einheit vorbei', 'U:2'), hier = neuerEinsatz('nur hier', null);
  const zu = neuerEinsatz('zu', null); zu.closed = Date.now(); state.saveEinsatz(zu);
  const da = (...a) => state.heimEinsaetze(...a).map(x => x.id).sort();
  assert.deepEqual(da(), [lauf.id, aus.id, hier.id].sort(), 'ohne Verbindung bleibt alles Offene stehen');
  assert.deepEqual(da(r => r === 'U:2'), [lauf.id, hier.id].sort());
  assert.deepEqual(da(() => false, Date.now() + 11 * H).length, 3);
  assert.deepEqual(da(() => false, Date.now() + 13 * H), []);
  // Nur angesehen: Der Einsatz wird dabei gespeichert, gehört aber nicht wieder auf die Startseite
  const alt = state.loadEinsatz(hier.id); alt.created -= 48 * H; alt.log.forEach(l => { l.t -= 48 * H; }); await wait(5); state.saveEinsatz(alt);
  assert.ok(!da().includes(hier.id));
  alt.log.push({ id: 'neu', t: Date.now(), text: 'weiter' }); await wait(5); state.saveEinsatz(alt); assert.ok(da().includes(hier.id), 'nach einer Änderung wieder da');
});

test('Verpasste Abschlüsse werden nachgeholt, laufende und wieder geöffnete Einsätze bleiben offen', async () => {
  const { abschluesse } = await import('../js/dokusync.js'), zu = async aktiv => { const r = await abschluesse(client, aktiv); state.closeByRoom(r); return r; };
  state.prefs.unit.role = 'fixed'; doku.clear();
  const da = async (r, x) => { const z = await zeile('U:' + r, 'meta', 'meta', x); db.set(z.room + '|meta', z); }, kopf = async (d, x) => { const { room: _r, ...z } = await zeile(d, 'head', '', x); doku.set(d + '|head', { ...z, doc: d }); };
  const neu = (r, abgeglichen = true, extra = {}) => { const e = neuerEinsatz(r, 'U:' + r, extra); if (abgeglichen) localStorage.setItem('lk:sync:' + e.id, '{"meta":["x",1]}'); return e; };
  const meta1 = neu('A'), doku1 = neu('B'), weg = neu('C'), lauf = neu('D'), nieDa = neu('E', false), wieder = neu('F', true, { auf: 900 }), offen = neu('G'), fremd = neuerEinsatz('H', 'V:H');
  await da('A', { closed: 500 }); await da('B', {}); await kopf('B', { ende: 600 }); await da('F', { closed: 500 }); await kopf('F', { ende: 800, auf: 850 }); await da('G', {}); await kopf('G', { start: 1 });
  const r = await zu('U:D');
  assert.deepEqual(Object.keys(r).sort(), ['U:A', 'U:B', 'U:C']);
  assert.equal(state.loadEinsatz(meta1.id).closed, 500); assert.equal(state.loadEinsatz(doku1.id).closed, 600); assert.ok(state.loadEinsatz(weg.id).closed);
  for (const e of [lauf, nieDa, wieder, offen, fremd]) assert.equal(state.loadEinsatz(e.id).closed, undefined, e.title);
  assert.deepEqual(await zu('U:D'), {}, 'beim zweiten Mal nichts mehr zu tun');
});
