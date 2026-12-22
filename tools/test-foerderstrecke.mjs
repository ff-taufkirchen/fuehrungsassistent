// Prüft den Rechenkern der Förderstrecken-App gegen das Merkblatt 5.008. Aufruf: node --test tools/test-foerderstrecke.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { loss100, plan, stations, material, meters, linesFor, bufferMin, HOSE } from '../foerderstrecke/js/calc.js';
import { utm32, decodeGrid, sampleGrid } from '../foerderstrecke/js/dem.js';

const flat = m => Array(m / HOSE + 1).fill(500);
const near = (a, b, t) => assert.ok(Math.abs(a - b) <= t, `${a} statt ${b} (±${t})`);

test('Reibungsverlust wie Merkblatt Tabelle 3', () => {
  assert.deepEqual([600, 800, 1000, 1200].map(loss100), [0.7, 1.2, 1.7, 2.4]);
  assert.equal(loss100(400), 0.7);            // darunter: sichere Seite
  assert.equal(loss100(1201), null);          // darüber: keine Angabe
});
test('Pumpenabstände in der Ebene wie Merkblatt Tabelle 4 (auf ganze Schläuche abgerundet)', () => {
  const tab = { 10: { 600: 1210, 800: 700, 1000: 500, 1200: 350 }, 8: { 600: 930, 800: 540, 1000: 380, 1200: 270 } };
  for (const [pout, row] of Object.entries(tab)) for (const [q, m] of Object.entries(row)) {
    const r = plan(flat(4000), { q: +q, lines: 1, pout: +pout }), d = r.pumps[1].i * HOSE;
    assert.ok(d <= m + 5 && d > m - HOSE, `${q} l/min bei ${pout} bar: ${d} m statt ca. ${m} m`);
    assert.ok(r.ok && r.pumps.slice(1).every(p => p.pin >= 1.5 - 1e-9));
  }
});
test('Höhe: 10 m Steigung kosten 1 bar, 10 m Gefälle bringen 1 bar', () => {
  const up = plan([500, 510], { q: 800, lines: 1, pout: 10 }), dn = plan([500, 490], { q: 800, lines: 1, pout: 10 });
  near(up.end, 10 - 0.24 - 1, 1e-9); near(dn.end, 10 - 0.24 + 1, 1e-9); near(dn.max, 10.76, 1e-9);
});
test('Doppelleitung teilt die Wassermenge, über 1.000 l/min zwei Pumpen je Standort', () => {
  const r = plan(flat(1000), { q: 1600, lines: 2, pout: 10 });
  assert.equal(r.qLine, 800); assert.equal(r.loss, 1.2); assert.equal(r.perSite, 2);
  assert.equal(linesFor(1000), 1); assert.equal(linesFor(1200), 2);
  assert.equal(plan(flat(1000), { q: 1600, lines: 1, pout: 10 }).ok, false);
});
test('Zu steil für einen einzigen Schlauch wird gemeldet', () => {
  const r = plan([500, 600, 600], { q: 800, lines: 1, pout: 10 });
  assert.equal(r.ok, false); assert.ok(r.issues.includes('steep'));
});
test('Kuppe: Druck darf auch zwischendurch nicht unter 1,5 bar fallen', () => {
  const h = [...Array(26)].map((_, i) => 500 + (i <= 13 ? i * 6 : (26 - i) * 6)), r = plan(h, { q: 800, lines: 1, pout: 10 });
  assert.ok(r.pumps.length > 1 && r.ok && Math.min(...r.p) >= 1.5 - 1e-9);
});
test('Von Hand gesetzte Pumpen: zu wenig Eingangsdruck wird markiert', () => {
  const ok = plan(flat(1200), { q: 800, lines: 1, pout: 10, fixed: [30] }), bad = plan(flat(1200), { q: 800, lines: 1, pout: 10, fixed: [40] });
  assert.ok(ok.ok); assert.equal(ok.pumps.length, 2);
  assert.equal(bad.ok, false); assert.ok(bad.pumps[1].bad); assert.ok(bad.issues.includes('low'));
});
test('Material: Reserve nach Merkblatt', () => {
  const r = plan(flat(1400), { q: 800, lines: 1, pout: 10 }), m = material(r, 70, { lines: 1, bridges: 2 });
  assert.deepEqual([r.pumps.length, m.hoses, m.spareHoses, m.sparePumps, m.valves, m.bridges], [2, 70, 4, 1, 2, 2]);
  near(m.water, 6185, 2);
});
test('Kupplungspunkte: letzter Schlauch angebrochen, Zuschlag verkürzt den Schritt', () => {
  const a = [48.34, 12.13], b = [48.34 + 1010 / 111195, 12.13], s = stations([a, b]);
  near(s.len, 1010, 1); assert.equal(s.m.length - 1, 51); near(meters(s.ll[0], s.ll[1]), 20, 0.05);
  assert.equal(stations([a, b], 10).m.length - 1, 56);
});
test('UTM-Umrechnung und amtliche Höhen (Vergleich mit der Originalkachel)', () => {
  const [e, n] = utm32(48.3455, 12.13); near(e, 731907.347, 0.02); near(n, 5359437.361, 0.02);
  const g = decodeGrid(inflateRawSync(readFileSync(new URL('../foerderstrecke/data/dgm10.bin', import.meta.url))));
  const h = sampleGrid(g, 48.3455, 12.13); near(h, 466, 8);
  let lo = 1e9, hi = -1e9; for (const v of g) { if (v < lo) lo = v; if (v > hi) hi = v; }
  assert.deepEqual([lo, hi], [4255, 5316]);
  assert.equal(sampleGrid(g, 48.1, 11.6), null);   // München liegt außerhalb
});

test('Offene Schaltreihe: Vor dem Behälter ist kein Eingangsdruck nötig, nur 1 bar Puffer, davor gelten weiter 1,5 bar', () => {
  const o = { q: 800, lines: 1, pout: 10 }, zu = m => plan(flat(m), o), auf = m => plan(flat(m), { ...o, open: 1 });
  assert.equal(zu(740).pumps.length, 2); assert.equal(auf(740).pumps.length, 1); assert.equal(auf(760).pumps.length, 2);
  assert.ok(auf(740).ok && auf(740).end >= 1 && auf(740).low.length === 0);
  const r = auf(1440); assert.deepEqual([r.pumps.length, r.pumps[1].i, r.ok], [2, 35, true]); assert.ok(r.pumps[1].pin >= 1.5 - 1e-9);
  for (let m = 100; m <= 5000; m += 20) assert.ok(auf(m).pumps.length <= zu(m).pumps.length && auf(m).ok);
  const bad = plan(flat(1700), { ...o, open: 1, fixed: [40] }), weit = plan(flat(1700), { ...o, open: 1, fixed: [35] });
  assert.ok(bad.pumps[1].bad && !bad.ok); assert.ok(!weit.ok && weit.low.every(i => i > 35));
});
test('Offene Schaltreihe: Eine Kuppe vor dem Behälter muss überwunden werden', () => {
  const h = [...Array(31)].map((_, i) => 500 + (i <= 15 ? i * 5 : (30 - i) * 5)), r = plan(h, { q: 800, lines: 1, pout: 10, open: 1 });
  assert.ok(r.ok && Math.min(...r.p) >= 1 - 1e-9 && r.pumps.length > 1);
});
test('Behälter: Material und überbrückte Zeit', () => {
  const o = { q: 800, lines: 1, pout: 10, open: 1, vol: 4000 };
  assert.equal(material(plan(flat(1400), o), 70, o).tanks, 1); assert.equal(material(plan(flat(1400), o), 70, o).valves, 2);
  assert.equal(bufferMin(o), 5); assert.equal(bufferMin({ ...o, vol: 0 }), 0); assert.equal(bufferMin({ ...o, open: 0 }), 0);
});
