// Übungsmodus (js/uebung.js) und Vorrang echter Alarme. Aufruf: node --test tools/test-uebung.mjs
import test, { beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { state, leeren, oeffnen, lesen, db, wait } from './testumgebung.mjs';
const ueb = await import('../js/uebung.js');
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
