// Szenarien des Übungsmodus. Einsatzstellen und Wege: tools/build-uebwege.py → js/uebwege.js.
// Bewusst nur Straßennamen ohne Hausnummer, damit kein Anwohner und kein Betrieb als Übungsobjekt genannt wird.
// eigene: Fahrzeuge der eigenen Wehr nach Art; passende kommen aus der Fahrzeugliste der Verwaltung, sonst gilt der Ersatz.
// fremde: feste Fahrzeuge. weg = Startort in WEGE, ab = Sekunden vom Alarm bis zum Ausrücken, v = mittlere Geschwindigkeit in m/s.
export const EIGENE = {
  fuehrung: { rx: /^(KDOW|ELW|MZF)/, ersatz: ['MZF', 'Florian Taufkirchen 11/1'], ab: 60 },
  hlf: { rx: /^HLF/, ersatz: ['HLF 20', 'Florian Taufkirchen 40/1'], ab: 90 },
  dlk: { rx: /^(DL|TM)/, ersatz: ['DLK 23-12', 'Florian Taufkirchen 30/1'], ab: 120 },
  tlf: { rx: /^TLF/, ersatz: ['TLF 3000', 'Florian Taufkirchen 21/1'], ab: 150 },
  lf: { rx: /^LF/, ersatz: null, ab: 180 },
};
export const SZENARIEN = [
  { id: 'brand', name: 'Zimmerbrand', stichwort: 'B 3', schlagwort: 'Zimmerbrand',
    strasse: 'Fichtenstraße', ort: '84416 Taufkirchen (Vils)', ll: [48.34735, 12.11616],
    meldung: 'Rauch aus einem Fenster im 1. Obergeschoss eines Mehrfamilienhauses. Laut Mitteiler haben die Bewohner die Wohnung verlassen.',
    eigene: ['fuehrung', 'hlf', 'dlk', 'tlf', 'lf'],
    fremde: [
      { typ: 'LF 20 KatS', name: 'Florian Moosen 40/1', weg: 'moosen', ab: 210, v: 15 },
      { typ: 'RTW', name: 'Rotkreuz Dorfen 71/1', org: 'rd', weg: 'rkdorfen', ab: 60, v: 19 },
    ] },
  { id: 'vu', name: 'Verkehrsunfall', stichwort: 'THL 3', schlagwort: 'Verkehrsunfall, Person eingeklemmt',
    strasse: 'B 388', ort: 'zwischen Taufkirchen (Vils) und Moosen', ll: [48.34752, 12.15685],
    meldung: 'Zusammenstoß zweier Pkw auf freier Strecke. Eine Person ist eingeklemmt, eine zweite sitzt verletzt am Fahrbahnrand. Betriebsstoffe laufen aus.',
    eigene: ['fuehrung', 'hlf', 'tlf', 'lf'],
    fremde: [
      { typ: 'LF 20 KatS', name: 'Florian Moosen 40/1', weg: 'moosen', ab: 180, v: 14 },
      { typ: 'RW', name: 'Florian Dorfen 61/1', weg: 'dorfen', ab: 210, v: 17 },
      { typ: 'RTW', name: 'Rotkreuz Dorfen 71/1', org: 'rd', weg: 'rkdorfen', ab: 60, v: 19 },
      { typ: 'NEF', name: 'Rotkreuz Dorfen 76/1', org: 'rd', weg: 'rkdorfen', ab: 90, v: 21 },
      { typ: 'RTW', name: 'Johannes Velden 71/1', org: 'rd', weg: 'velden', ab: 75, v: 19 },
    ] },
  { id: 'abc', name: 'Kleine Gefahrgutlage', stichwort: 'ABC 2', schlagwort: 'Gefahrstoff tritt aus',
    strasse: 'Gewerbepark Süd', ort: '84416 Taufkirchen (Vils)', ll: [48.32797, 12.12671],
    meldung: 'Beim Abladen wurde ein 1000-Liter-Behälter beschädigt, Flüssigkeit tropft auf den Hof. Aufschrift Natronlauge, Warntafel 80 / 1824. Der Fahrer klagt über gereizte Haut an den Händen.',
    eigene: ['fuehrung', 'hlf', 'tlf', 'lf'],
    fremde: [
      { typ: 'LF 20', name: 'Florian Dorfen 40/1', weg: 'dorfen', ab: 210, v: 17 },
      { typ: 'GW-G', name: 'Florian Erding GW-G', weg: 'erding', ab: 480, v: 18 },
      { typ: 'RTW', name: 'Rotkreuz Dorfen 71/1', org: 'rd', weg: 'rkdorfen', ab: 60, v: 19 },
    ] },
];
// Startorte für eigene Szenarien und Nachalarmierung (Verwaltung), Lage wie START in tools/build-uebwege.py
export const STARTORTE = {
  tk: { name: 'Feuerwehrhaus Taufkirchen', ll: [48.3478, 12.1311] },
  moosen: { name: 'Moosen', ll: [48.34293, 12.18139] },
  dorfen: { name: 'Dorfen', ll: [48.2750, 12.1510] },
  rkdorfen: { name: 'Rettungswache Dorfen', ll: [48.26782, 12.14354] },
  velden: { name: 'Rettungswache Velden', ll: [48.36679, 12.26688] },
  erding: { name: 'aus Richtung Erding', ll: [48.3250, 12.0050] },
};
export const EIGENER_WEG = { weg: 'tk', v: 11 };
