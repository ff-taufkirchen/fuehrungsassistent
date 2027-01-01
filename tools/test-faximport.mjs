// Mehrere Einsatzfaxe in eine AFS-Lage übernehmen, nur erfundene Daten. Aufruf: node --test tools/test-faximport.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { state, neuerEinsatz } from './testumgebung.mjs';
import { faxToJob, pageKind, groupPages, sameFax, pdfLines } from '../js/faximport.js';
import { parseAlarmFax } from '../js/faxocr.js';
import { addJobs } from '../js/afs.js';

const fax = (nr, str) => `Absender: ILS Erding\nEinsatz:  B 1.1 260102 ${nr}\n------- EINSATZORT -------\nStraße:   ${str}\nOrt:      84416 Taufkirchen (Vils)\n------- EINSATZGRUND -------\nSchlagw.: #T1110#Wasser#Keller\n`;
const WEITER = '------- EINSATZMITTEL -------\nED-T FL Taufkirchen 40/1   : 02.01.2026 10:42\n';

test('Angaben aus dem Fax', () => {
  const j = faxToJob(parseAlarmFax(fax(123, 'Musterweg 1')));
  assert.deepEqual([j.title, j.adr, j.ll], ['Wasser Keller', 'Musterweg 1, 84416 Taufkirchen (Vils)', null]);
  assert.match(j.lnr, /260102 123/);
});
test('PDF mit mehreren Faxen: Folgeseite gehört zum Fax davor, leere Seite zählt nicht, Unlesbares bleibt sichtbar', () => {
  assert.equal(pageKind(WEITER), 'weiter'); assert.equal(pageKind(' \n 1'), 'leer');
  assert.equal(pageKind('N AA b x AW m \\ ag EN | q nn X y'), 'neu');
  assert.deepEqual(groupPages([fax(1, 'Aweg 1'), WEITER, '', fax(2, 'Bweg 2')]).map(g => g.pages), [[0, 1], [3]]);
});
test('Doppelte Faxe', () => {
  const a = { lnr: 'B 1.1 260102 123', title: 'x', adr: 'Aweg 1' };
  assert.ok(sameFax(a, { lnr: 'B 1.1  260102 123', title: 'y', adr: '' }));
  assert.ok(!sameFax(a, { ...a, lnr: 'B 1.1 260102 124' }));
  assert.ok(sameFax({ ...a, lnr: '' }, a)); assert.ok(!sameFax({ lnr: '', title: '', adr: '' }, { lnr: '', title: '', adr: '' }));
});
test('PDF-Textebene behält Spalten', () => {
  const i = (str, x, y) => ({ str, transform: [1, 0, 0, 10, x, y], width: str.length * 6 });
  assert.equal(pdfLines([i('Ort:', 0, 80), i('Straße:', 0, 100), i('Weg 1', 60, 100.5)]), 'Straße:   Weg 1\nOrt:');
});
test('Anlegen: fortlaufende Nummern, abgeschlossene Lage bleibt unverändert', () => {
  const e = neuerEinsatz('AFS', 'U:1', { afs: true, jobs: [{ id: 'a', nr: 4, status: 'offen' }] });
  state.setCurrent(state.loadEinsatz(e.id));
  assert.equal(addJobs([{ title: 'A', adr: 'Aweg 1' }, { title: 'B', adr: 'Bweg 2', prio: 1 }]), true);
  assert.deepEqual(state.S.e.jobs.map(j => [j.nr, j.status]), [[4, 'offen'], [5, 'offen'], [6, 'offen']]);
  assert.equal(state.S.e.jobs[2].prio, 1);
  state.closeCurrent(); assert.equal(addJobs([{ title: 'C', adr: '' }]), false);
  assert.equal(state.S.e.jobs.length, 3);
});
