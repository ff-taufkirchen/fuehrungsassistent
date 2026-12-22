// Normbeladung je Fahrzeugtyp als Annahme, solange für ein Fahrzeug nichts eingetragen ist.
// Quelle: Staatliche Feuerwehrschule Regensburg, „Mindestausrüstung für Normfahrzeuge“ (www.sfsr.de), Ausgabe 11/2019,
// LF 20 KatS 01/2021, TSF-L 02/2021, GW-TS 03/2022, TSA 12/2022, GW-L2 05/2013. Abgerufen am 22.12.2026.
// b: B-Schläuche 20 m, p: Tragkraftspritzen, d: Druckbegrenzungsventile, s: Sätze Schlauchbrücken (3 Schlauchbrücken 2B = 1 Satz).
// Eingebaute Pumpen zählen nicht mit. Was die Liste nicht nennt, ist 0.
const L = (b, p = 0, s = 0, d = 0) => ({ b, p, d, s });
const NORM = {
  'LF 10': L(14, 0, 1), 'HLF 10': L(14, 0, 1), 'LF 20': L(14, 0, 1), 'HLF 20': L(14, 0, 1), 'LF 20 KatS': L(30, 1, 1, 3), 'LF KatS': L(30, 1, 1, 3), MLF: L(10, 0, 1),
  TSF: L(10, 1, 1), 'TSF-W': L(10, 1, 1), 'TSF-L': L(10, 1, 1), 'GW-TS': L(6, 1), TSA: L(8, 1),
  'TLF 2000': L(4), 'TLF 2000 St': L(8), 'TLF 3000': L(6), 'TLF 3000 St': L(10), 'TLF 4000': L(6)   // St = mit Staffelkabine
};
// GW-L2: Die Schläuche gehören zum Zusatzmodul und sind nicht immer verladen, deshalb nur auf Knopfdruck
export const MODULE = { 'GW-L2': { name: 'Modul Wasserversorgung', ...L(100, 1, 4) } };
const key = s => String(s || '').toUpperCase().replace(/[^A-Z0-9/]/g, '');
const find = (o, typ) => Object.entries(o).find(([k]) => key(k) === key(typ))?.[1] || null;
// Nur eindeutige Typen: „LF 16/12“ oder „LF 20/16“ sind ältere Normen und bleiben unbekannt
export const normOf = typ => find(NORM, typ);
export const moduleOf = typ => find(MODULE, typ);
