// Übungsmodus (js/uebung.js) und Vorrang echter Alarme. Aufruf: node --test tools/test-uebung.mjs
import test, { beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { state, leeren, oeffnen, lesen, db, wait } from './testumgebung.mjs';
const ueb = await import('../js/uebung.js');
const lauf = await import('../js/ueblauf.js');
const { SZENARIEN, EIGENE } = await import('../js/szenarien.js');
const { WEGE } = await import('../js/uebwege.js');
const T0 = 1.7e12;
beforeEach(leeren);
after(() => setTimeout(() => process.exit(), 50));

function uebung(sc = SZENARIEN[0], fz = ueb.vorschlag(sc)) {
  const e = state.createEinsatz({ title: ueb.uebTitel(sc.name) });
  e.created = T0;
  e.forces = fz.map((v, i) => ({ id: 'f' + i, name: v.name, status: 'anfahrt' }));
  ueb.einrichten(e, sc, fz);
  return e;
}
const meter = (a, b) => Math.hypot((a[0] - b[0]) * 111195, (a[1] - b[1]) * 73900);

for (const sc of SZENARIEN) test(`Szenario ${sc.name}: Wege vollständig, alle Fahrzeuge kommen an`, () => {
  const e = uebung(sc);
  for (const w of Object.values(WEGE[sc.id])) assert.ok(meter(w.at(-1), sc.ll) < 60, 'Weg endet an der Einsatzstelle');
  for (const f of e.forces) {
    const z = ueb.zeiten(e, f);
    assert.ok(z, `${f.name}: Weg fehlt`);
    assert.equal(ueb.stand(e, f, T0).s, 2);
    assert.equal(ueb.stand(e, f, z.ab + 1000).s, 3);
    const da = ueb.stand(e, f, z.an);
    assert.equal(da.s, 4); assert.ok(meter(da.ll, sc.ll) < 250);
    assert.ok(z.an - T0 < 25 * 60e3, `${f.name} braucht zu lange`);
  }
  for (const k of sc.eigene) assert.ok(EIGENE[k]);
});
test('Status 3 und 4 kommen genau einmal, auch wenn zwei Tablets schreiben', () => {
  const e = uebung(), kopie = structuredClone(e), n = e.log.length;
  ueb.fortschreiben(e, T0 + 3600e3); ueb.fortschreiben(e, T0 + 3601e3); ueb.fortschreiben(kopie, T0 + 3620e3);
  assert.equal(e.log.length, n + 2 * e.forces.length);
  assert.deepEqual(e, kopie);
  assert.ok(e.forces.every(f => f.status === 'vorort' && f.fms.s === 4 && f.ankunft < T0 + 3600e3));
});
test('Von Hand gesetzter Status bleibt', () => {
  const e = uebung(); e.forces[0].status = 'ab';
  ueb.fortschreiben(e, T0 + 3600e3);
  assert.equal(e.forces[0].status, 'ab'); assert.equal(e.forces[0].fms, undefined);
});
test('Fahrzeuge kommen aus der Fahrzeugliste, sonst gilt der Ersatz', () => {
  const v = ueb.vorschlag(SZENARIEN[0], [{ typ: 'HLF 20/16', name: 'Florian Muster 40/1' }, { typ: 'MTW', name: 'Florian Muster 14/1' }]);
  assert.equal(v.find(x => x.name === 'Florian Muster 40/1').an, true);
  assert.equal(v.find(x => x.name === 'Florian Muster 14/1').an, false);
  assert.ok(ueb.vorschlag(SZENARIEN[0]).some(x => x.typ === 'HLF 20'));
});
test('Kennzeichnung: Titel, Liste und andere Tablets', async () => {
  assert.equal(ueb.uebTitel('Zimmerbrand'), 'ÜBUNG: Zimmerbrand'); assert.equal(ueb.uebTitel('ÜBUNG: X'), 'ÜBUNG: X');
  const e = uebung(); e.sync = { room: 'r1', unit: 'U' }; state.saveEinsatz(e);
  assert.equal(state.listEinsaetze()[0].ueb, true);
  await oeffnen(e.id); await wait(1500);
  const meta = [...db.values()].find(r => r.room === 'r1' && r.kind === 'meta');
  assert.deepEqual((await lesen('r1', meta.id)).ueb, e.ueb);
});

test('Übungsuhr: Pause und Tempo gelten für alle gleich, Vergangenes bleibt', () => {
  const e = uebung(), f = e.forces[0], z = ueb.zeiten(e, f), M = 60e3;
  e.uebst = { st: [[T0, 0, 1]] };
  assert.deepEqual(ueb.zeiten(e, f), z, 'ohne Eingriff wie in echter Zeit');
  e.uebst.st = lauf.umstellen(e, 0, T0 + 30e3);                 // Pause nach 30 s
  assert.equal(lauf.uhr(e, T0 + 10 * M), 30e3); assert.equal(ueb.zeiten(e, f).ab, Infinity);
  assert.equal(ueb.fortschreiben(e, T0 + 10 * M), 0, 'in der Pause meldet niemand');
  e.uebst.st = lauf.umstellen(e, 5, T0 + 10 * M);               // danach 5-fach
  assert.equal(lauf.uhr(e, T0 + 11 * M), 30e3 + 5 * M);
  assert.equal(ueb.zeiten(e, f).ab, T0 + 10 * M + (z.xab - 30e3) / 5);
  const kopie = structuredClone(e); ueb.fortschreiben(e, T0 + 60 * M);
  e.uebst.st = lauf.umstellen(e, 1, T0 + 61 * M); kopie.uebst = structuredClone(e.uebst); ueb.fortschreiben(kopie, T0 + 70 * M);
  assert.deepEqual(kopie, e, 'spätere Eingriffe ändern frühere Zeiten nicht');
});
test('Eigenes Szenario: eigene Wege und Nachalarmierung', () => {
  const sc = { id: 'x1', name: 'Kellerbrand', stichwort: 'B 3', ll: [48.35, 12.13], wege: { tk: [[48.3478, 12.1311], [48.35, 12.13]] }, fahrzeuge: [{ name: 'Florian Muster 40/1', typ: 'HLF 20', weg: 'tk', ab: 60, v: 11 }] };
  const fz = ueb.vorschlag(sc, [{ name: 'Florian Muster 40/1', typ: 'HLF 20' }, { name: 'Florian Muster 30/1', typ: 'DLK 23-12' }]);
  assert.deepEqual(fz.map(v => [v.name, v.an]), [['Florian Muster 40/1', true], ['Florian Muster 30/1', false]]);
  const e = uebung(sc, fz.filter(v => v.an));
  const n = { ...lauf.neueKraft(fz[1]), ueb: { p: sc.wege.tk, ab: 600 + 120, v: 11, stop: 29, s: 2 } }; e.forces.push(n);
  assert.equal(ueb.stand(e, n, T0 + 700e3).s, 2); assert.equal(ueb.stand(e, n, T0 + 725e3).s, 3); assert.equal(ueb.stand(e, n, T0 + 1200e3).s, 4);
  assert.equal(n.sym, 'fw-dlk');
});

test('Tablets für die Übung: Kennungen kommen in die Zeile „active“, ohne eigenes Fahrzeug vorzugeben', async () => {
  const { readFileSync } = await import('node:fs'), unit = readFileSync(new URL('../js/unit.js', import.meta.url), 'utf8');
  assert.match(unit, /new Set\(\[myUid\(\), \.\.\.tablets\]\)\]\.map\(k => \[k, null\]\)/, 'das startende Tablet ist immer dabei');
  assert.match(unit, /active\.teil\?\.\[myUid\(\)\] \?\? undefined/, 'null heißt: wie sonst „Mein Fahrzeug“');
});
