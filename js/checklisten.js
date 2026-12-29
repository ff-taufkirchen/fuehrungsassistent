// Checklisten für den Einsatz: feste Vorlagen und die der Einheit (Verwaltung › Checklisten). Abgehakt wird in der Doku (doku/js/app.js).
// Ablage der eigenen: lk_items, Raum der Einheit, Zeile cl:<id>, verschlüsselt. Gleiche id wie eine feste Vorlage: ersetzt sie, aus: ausgeblendet.
// Einstellung für die ganze Einheit: Zeile clcfg im selben Raum, siehe EINST (die Kennung ohne Doppelpunkt, damit ältere Fassungen sie nicht als Liste lesen).
// Vorlage: { id, name, w: Auslösewörter mit Komma, p: [{ t: Text, k: 1 = Zwischenüberschrift }] }
import { prefs } from './state.js';
import { uid } from './util.js';
import { api } from './sync.js';
import * as E2E from './e2e.js';

// Zeilen ↔ Punkte: „# “ am Anfang macht eine Zwischenüberschrift
export const lesePunkte = text => String(text).split('\n').map(z => z.trim()).filter(z => z.replace(/^#+/, '').trim()).map(z => (z.startsWith('#') ? { t: z.replace(/^#+\s*/, ''), k: 1 } : { t: z }));
export const alsText = p => p.map(x => (x.k ? '# ' : '') + x.t).join('\n');

const V = (id, name, w, text) => ({ id, name, w, p: lesePunkte(text) });
export const VORLAGEN = [
  V('brand', 'Brand im Gebäude', 'B, Brand, Feuer, Rauch, Rauchwarnmelder, BMA, Kamin', `# Erkunden
Rückmeldung an die Leitstelle
Alle Gebäudeseiten erkundet
Personen im Gebäude geklärt
Brandstelle und Rauchausbreitung bekannt
# Sichern
Rettungswege festgelegt, zweiter Rettungsweg gestellt
Wasserversorgung aufgebaut
Atemschutzüberwachung eingerichtet
Sicherheitstrupp steht bereit
Strom und Gas geklärt
# Nachbereiten
Nachbargebäude und Dach kontrolliert
Auf Glutnester kontrolliert
Kohlenmonoxid gemessen, bevor Personen zurückkehren
Einsatzstelle übergeben, Brandwache geklärt`),
  V('vu', 'Verkehrsunfall', 'VU, Verkehrsunfall, eingeklemmt, PKW, LKW, THL P', `# Erkunden
Rückmeldung an die Leitstelle
Zahl der Verletzten und Eingeklemmten geklärt
Umgebung nach weiteren Beteiligten abgesucht
Antriebsart der Fahrzeuge geklärt
Ladung und austretende Stoffe geprüft
# Sichern
Verkehr gesichert, Absperrung steht
Brandschutz sichergestellt
Fahrzeuge gegen Wegrollen gesichert
Batterie und Zündung geklärt, Rettungskarte gesichtet
Mit dem Rettungsdienst abgestimmt
# Nachbereiten
Betriebsstoffe aufgenommen
Straßenbaulastträger verständigt
Einsatzstelle an die Polizei übergeben`),
  V('gas', 'Gasgeruch und Kohlenmonoxid', 'Gas, Gasgeruch, Gasaustritt, CO, Kohlenmonoxid', `# Eigenschutz
Fahrzeuge außerhalb des Gefahrenbereichs aufgestellt
Zündquellen vermieden, keine Klingel und keine Schalter betätigt
Messgerät eingeschaltet, laufend gemessen
Atemschutz festgelegt
# Maßnahmen
Personen aus dem Gebäude gebracht
Gaszufuhr abgesperrt
Netzbetreiber verständigt
Gebäude gelüftet
Nachbargebäude und Keller gemessen
# Nachbereiten
Abschließend gemessen und Werte eingetragen
Betroffene dem Rettungsdienst vorgestellt
Anlage oder Gebäude übergeben`),
  V('abc', 'Gefahrstoff', 'ABC, Gefahrgut, Gefahrstoff, Chemie, Chemikalie', `# Erste Maßnahmen
Aus Windrichtung angefahren, Abstand gehalten
Gefahr erkannt: Warntafel, Gefahrzettel, Beförderungspapiere
Absperrgrenze festgelegt und auf der Karte eingetragen
Menschenrettung unter Eigenschutz geklärt
Spezialkräfte angefordert
# Weiteres Vorgehen
Stoff und Menge bekannt
Windrichtung im Blick, Bevölkerung gewarnt
Schutzkleidung festgelegt
Dekontaminationsplatz eingerichtet
Kanaleinläufe und Gewässer gesichert
# Nachbereiten
Kontaminierte Personen und Geräte erfasst
Zuständige Behörden verständigt
Einsatzstelle übergeben`),
  V('ende', 'Einsatzende', '', `Einsatzstelle abschließend kontrolliert
Einsatzstelle übergeben, Empfänger im Tagebuch eingetragen
Vollzähligkeit der Mannschaft festgestellt
Geräte vollständig verladen
Verschmutzte Einsatzkleidung getrennt verpackt
Verletzungen und Schäden notiert
Verbrauchsmaterial und Atemschutzgeräte zum Auffüllen gemeldet
Rückmeldung an die Leitstelle`),
];

// Feste und eigene zusammen, ausgeblendete fehlen
export function zusammen(eigene) {
  const m = new Map(VORLAGEN.map(v => [v.id, v]));
  for (const e of eigene) m.set(e.id, e);
  return [...m.values()].filter(v => !v.aus && v.p?.length);
}
// Ob und wie die Einheit Checklisten verwendet. art: alle | passend | aus; eigene: leere Listen und eigene Punkte im Einsatz
export const EINST = { art: 'alle', eigene: true };
const einstVon = d => ({ art: ['alle', 'passend', 'aus'].includes(d?.art) ? d.art : EINST.art, eigene: d?.eigene !== false });
// Was im Einsatz angeboten wird, passende zuerst. „Nur passende“ lässt Listen ohne Auslösewörter stehen (z. B. Einsatzende) und braucht ein Stichwort
export function angebot(list, einst, text) {
  if (einst.art === 'aus') return [];
  const l = list.map(v => ({ ...v, passt: passt(v, text) })).sort((a, b) => b.passt - a.passt);
  return einst.art === 'passend' && String(text || '').trim() ? l.filter(v => v.passt || !String(v.w || '').trim()) : l;
}
// Passt die Liste zum Einsatz? Verglichen wird am Wortanfang, damit „Gas“ nicht bei „Abgas“ anspringt; kurze Kürzel müssen ganz passen
export function passt(liste, text) {
  const T = ' ' + String(text || '').toLowerCase().replace(/[^a-z0-9äöüß]+/g, ' ') + ' ';
  return String(liste.w || '').toLowerCase().split(',').map(w => w.replace(/[^a-z0-9äöüß]+/g, ' ').trim()).filter(Boolean).some(w => T.includes(' ' + w + (w.length <= 3 && w !== 'gas' ? ' ' : '')));
}

// Kopie auf dem Gerät, damit die Listen auch ohne Netz da sind
const KEY = 'lk:cl', RAUM = () => prefs.unit.id + ':unit';
function kopie() { try { const c = JSON.parse(localStorage.getItem(KEY)); if (c?.unit === prefs.unit?.id && Array.isArray(c.list)) return { list: c.list, einst: einstVon(c.einst) }; } catch { /* unlesbar: wie leer */ } return { list: [], einst: einstVon() }; }
globalThis.addEventListener?.('lk:unitlost', () => localStorage.removeItem(KEY));

// { list: eigene Listen, einst: Einstellung, einstU: deren Stand }
export async function lade() {
  const { data, error } = await (await api()).from('lk_items').select('id,data,u,deleted').eq('room', RAUM()).like('id', 'cl%');
  if (error) throw error;
  const { rows, bad } = await E2E.openRows(data.filter(r => !r.deleted));
  const cfg = rows.find(r => r.id === 'clcfg' && r.data), einst = einstVon(cfg?.data);
  const list = rows.filter(r => r.data && r.id.startsWith('cl:')).map(r => ({ ...r.data, id: r.id.slice(3), u: r.u })).sort((a, b) => String(a.name).localeCompare(String(b.name), 'de'));
  if (!bad) try { localStorage.setItem(KEY, JSON.stringify({ unit: prefs.unit.id, list, einst })); } catch { /* Speicher voll: dann nur mit Netz */ }
  return { list, einst, einstU: cfg?.u || 0 };
}
export const ladeEigene = async () => (await lade()).list;
// Hat inzwischen jemand anderes gespeichert, wird nichts überschrieben
export const speichere = ({ id = uid(), u = 0, ...v }, del = false) => schreib('cl:' + id, v, u, del, 'Die Checkliste wurde inzwischen auf einem anderen Gerät geändert. Bitte noch einmal öffnen.');
export const speichereEinst = (einst, u = 0) => schreib('clcfg', einstVon(einst), u, false, 'Die Einstellung wurde inzwischen auf einem anderen Gerät geändert. Bitte prüfen.');
async function schreib(id, v, u, del, alt) {
  const sb = await api(), { data, error: e1 } = await sb.from('lk_items').select('u,deleted').eq('room', RAUM()).eq('id', id);
  if (e1) throw e1;
  const da = data?.[0];
  if (da && !da.deleted && da.u !== u) throw new Error(alt);
  const { error } = await sb.from('lk_items').upsert([{ unit: prefs.unit.id, room: RAUM(), id, kind: 'unit', data: del ? null : await E2E.seal(v), u: Math.max(Date.now(), (da?.u || 0) + 1), deleted: del }]);
  if (error) throw error;
}
// Für die Doku { list, einst }: sofort, was auf dem Gerät liegt; neu({ list, einst }), falls der Server etwas anderes hat
export function listen(neu) {
  const fertig = c => ({ list: zusammen(c.list), einst: c.einst }), alt = fertig(kopie());
  if (neu && prefs.unit?.id && prefs.unit.ek && navigator.onLine !== false) lade().then(c => { const n = fertig(c); if (JSON.stringify(n) !== JSON.stringify(alt)) neu(n); }, () => {});
  return alt;
}
