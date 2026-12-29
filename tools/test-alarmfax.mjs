// Alarmfax auswerten (js/faxocr.js + doku/js/fax.js), nur erfundene Daten. Aufruf: node --test tools/test-alarmfax.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseAlarmFax, mergeFax, faxComplete, fieldOk } from '../js/faxocr.js';
await import('../doku/js/fax.js');
const lesen = t => mergeFax(parseAlarmFax(t), globalThis.parseFax(t));
const KO = '4510000.5 / 5356000.25 (Gauß-Krüger)';
const KOPF = 'ILS Erding Alarmdruck                              02.01.26 12:00\n                                          B 1.1 260102 123\nMitteiler\nName          Muster\n';
const REST = `
Einsatzgrund
Schlagwort:   #B1710#Meldeanlage#Brandmeldeanlage
Stichwort:    B BMA, RD ABSICHERUNG
Bemerkung                                   Einsatzmittel
Testtext                                    Örtlich zust. FF:
Florian Taufkirchen (Vils) 40/1`;
const fax = ort => KOPF + 'Einsatzort\n' + ort + REST;
const zeilen = (s, hn, ab = '', kr = '', ob = '') => fax(`Straße        ${s}                    Hs. Nr.  ${hn}\nAbschnitt     ${ab}\nKreuzung      ${kr}\nOrt           84416          Taufkirchen (Vils)\nObjekt        ${ob}\nStation\nKoordinaten:  ${KO}`);
function pruefe(r, strasse, objekt = '') {
  assert.equal(r.strasse, strasse); assert.equal(r.objekt, objekt);
  assert.equal(r.ort, '84416 Taufkirchen (Vils)');
  assert.equal(r.koord?.lat.toFixed(4), '48.3418'); assert.equal(r.koord?.lng.toFixed(4), '12.1335');
}

test('Straße, Hausnummer und Einsatznummer; Objekt bleibt leer', () => {
  const r = lesen(zeilen('Musterweg', '1', 'Musterweg')); pruefe(r, 'Musterweg 1');
  assert.equal(r.nr, 'B 1.1 260102 123'); assert.equal(r.einsatzmittel, 'Florian Taufkirchen (Vils) 40/1');
});
test('Echtes Objekt und Kreuzung bleiben erhalten', () => {
  pruefe(lesen(zeilen('Musterweg', '7', 'Musterweg', '', 'Grundschule Muster')), 'Musterweg 7', 'Grundschule Muster');
  pruefe(lesen(zeilen('Musterweg', '', '', 'Beispielstraße')), 'Musterweg', 'Kreuzung Beispielstraße');
});
test('Straße leer: Abschnitt wird übernommen, auch mit „Hs, Nr.“', () => {
  const t = zeilen('', '', 'ED12 Musterdorf - Beispielhausen');
  pruefe(lesen(t), 'ED12 Musterdorf - Beispielhausen'); pruefe(lesen(t.replace('Hs. Nr.', 'Hs, Nr.')), 'ED12 Musterdorf - Beispielhausen');
});
test('Bezeichnungen und Werte als getrennte Spalten gelesen', () => {
  pruefe(lesen(fax(`Straße\nAbschnitt\nKreuzung\nOrt\nObjekt\nStation\nKoordinaten:\nMusterweg    Hs. Nr. 1\n84416   Taufkirchen (Vils)\n${KO}`)), 'Musterweg 1');
});
test('Bezeichnung der Koordinaten unleserlich: trotzdem Koordinaten, nicht Objekt', () => {
  pruefe(lesen(zeilen('Musterweg', '1').replace('Koordinaten:', 'Koordınaten')), 'Musterweg 1');
});
test('Telefonnummer, Datum und Funkrufname sind keine Einsatznummer', () => {
  assert.equal(lesen(zeilen('Musterweg', '1').replace('B 1.1 260102 123', 'Tel. 08122 123456')).nr, '');
});
test('Fax ohne lesbaren Einsatzort gilt als unvollständig', () => {
  assert.equal(faxComplete(zeilen('Musterweg', '1')), true);
  assert.equal(faxComplete('Hs. Nr. 1\nTaufkirchen (Vils)\nEinsatzmittel\nFlorian Taufkirchen 40/1'), false);
});
test('Örtlich zuständige Wehr: nur die eigene zählt, fehlendes Feld nicht', () => {
  const f = zeilen('Musterweg', '1'), z = t => lesen(t).zust || '';
  const EIN = 'Florian Taufkirchen (Vils) 40/1', nach = s => z(f.replace(EIN, s));
  assert.equal(z(f), '1');
  assert.equal(nach('Anfahrt frei\nTesttext                                    FF Taufkirchen (Vils)'), '1');
  assert.equal(z(f.replace('zust. FF:', 'zust. FF: Taufkirchen')), '1');
  assert.equal(z(f.replace('zust. FF:', 'zust. FF: Musterdorf')), '');
  assert.equal(nach('Florian Musterdorf 43/1\n' + EIN), '');
  assert.equal(nach('Florian Taufkirchen (Inn) 40/1'), '');
  assert.equal(nach('über Taufkirchen anfahren\nFlorian Musterdorf 43/1'), '');
  assert.equal(nach('Testtext                                    Weitere Kräfte:\n' + EIN), '');
  assert.equal(z(f.replace('Örtlich zust. FF:', '')), '');
});
test('„zw.“ und „km“ im Objekt sind kein Lesefehler', () => assert.ok(fieldOk('zw. Musterdorf und Beispielhausen, km 3,2')));
