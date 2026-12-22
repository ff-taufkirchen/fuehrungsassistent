// Zuordnung Feuerwehrplan ↔ Einsatzort (js/planort.js): kein Plan für das Nachbargebäude.
import test from 'node:test';
import assert from 'node:assert/strict';
const { planForEinsatz, parseAddr, sameAddr, splitNr, fillNr } = await import('../js/planort.js');

const at = [48.34, 12.13], m = n => [48.34 + n / 111195, 12.13];   // n Meter nördlich
const P = (id, adresse, ll) => ({ id, adresse, ll });
const plan = (plans, e) => planForEinsatz(plans, e)?.id || null;

test('Nachbargebäude: kein Plan, auch wenn er nur 15 m entfernt liegt', () => {
  const plans = [P('schule', 'Rosenstraße 25, 84416 Taufkirchen', m(15))];
  assert.equal(plan(plans, { ort: 'Rosenstraße 27, 84416 Taufkirchen', ziel: at }), null);
  assert.equal(plan(plans, { ort: 'Schulweg 1, Taufkirchen', ziel: at }), null);
  assert.equal(plan(plans, { ort: 'Rosenstraße 25a, Taufkirchen', ziel: at }), null);
});
test('gleiche Adresse in anderer Schreibweise, auch ohne Koordinaten', () => {
  const plans = [P('schule', 'Rosenstraße 25, 84416 Taufkirchen')];
  for (const s of ['Rosenstr. 25', 'ROSENSTRASSE 25', 'Rosenstr.25']) assert.equal(plan(plans, { alarm: { strasse: s, ort: 'Taufkirchen (Vils)' } }), 'schule', s);
  assert.equal(plan([P('a', 'Am Markt 12 a')], { ort: 'Am Markt 12a' }), 'a');
});
test('Hausnummernbereich gilt für seine Straßenseite', () => {
  const p = parseAddr('Hauptstr. 12-16');
  assert.deepEqual([11, 12, 13, 14, 16, 18].map(n => sameAddr(p, parseAddr('Hauptstraße ' + n))), [false, true, false, true, true, false]);
});
test('gleiche Straße in einem anderen Ort: kein Plan', () => {
  const plans = [P('tk', 'Hauptstraße 1, 84416 Taufkirchen', m(9000))];
  assert.equal(plan(plans, { ort: 'Hauptstraße 1, 84405 Dorfen', ziel: at }), null);
  assert.equal(plan(plans, { ort: 'Hauptstraße 1, 84416 Taufkirchen', ziel: at }), 'tk');
});
test('ohne Hausnummer zählt nur der Plan direkt am Einsatzort', () => {
  const plans = [P('fern', 'Rosenstraße 25', m(120)), P('nah', 'Rosenstraße 27', m(20))];
  assert.equal(plan(plans, { ort: 'Taufkirchen', ziel: at }), 'nah');
  assert.equal(plan([plans[0]], { ort: 'Taufkirchen', ziel: at }), null);
  assert.equal(plan([P('hof', 'Algasing', m(20))], { ort: 'Algasing 4', ziel: at }), 'hof');
});
test('Kartenausschnitt allein ordnet keinen Plan zu', () => {
  assert.equal(plan([P('a', 'Rosenstraße 25', at)], { ort: '', map: { center: at } }), null);
});
test('Plan-Nummer aus Name oder Dateiname', () => {
  assert.deepEqual(splitNr('(ED 61-440) Wohnhaus Süd'), { nr: 'ED 61-440', name: 'Wohnhaus Süd' });
  assert.deepEqual(splitNr('ED 61-500 Grundschule'), { nr: 'ED 61-500', name: 'Grundschule' });
  assert.deepEqual(splitNr('Halle (3)'), { nr: '', name: 'Halle (3)' });
  assert.equal(splitNr('Hauptstraße A 12-16').nr, '');
  assert.deepEqual(fillNr({ name: 'Schule', fname: '(ED_61-500)_Schule.pdf' }), { name: 'Schule', fname: '(ED_61-500)_Schule.pdf', nr: 'ED 61-500' });
  assert.equal(fillNr({ name: '(ED 61-440) Haus', nr: '' }).nr, '', 'geleertes Feld bleibt leer');
});
