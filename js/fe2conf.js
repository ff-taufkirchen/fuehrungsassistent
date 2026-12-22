// FE2-Anbindung: Zuordnung der Parameter und Einstellungen der Einheit. Der Führungsassistent (fe2.js) liest damit die Alarme,
// eingerichtet wird die Anbindung nur in der Verwaltung (verwaltung/js/technik.js).
import { prefs } from './state.js';
import * as E2E from './e2e.js';

// ---------------------------------------------------------------- Zuordnung der FE2-Parameter
// Feld der App → mögliche Parameternamen in der Adresse (Groß-/Kleinschreibung egal). In der Verwaltung änderbar.
export const FIELDS = [
  ['stichwort', 'Stichwort', 'stichwort, keyword, kw'],
  ['schlagwort', 'Schlagwort / Meldebild', 'schlagwort, abek, keyword_description, keyword_misc, meldebild, beschreibung'],
  ['strasse', 'Straße', 'strasse, straße, street, str'],
  ['hausnr', 'Hausnummer', 'hausnr, hausnummer, house, housenumber, hnr'],
  ['plz', 'Postleitzahl', 'plz, postalcode, zip'],
  ['ort', 'Ort', 'ort, city, gemeinde, stadt'],
  ['ortsteil', 'Ortsteil', 'ortsteil, district, city_abbr'],
  ['objekt', 'Objekt', 'objekt, building, object, objektname'],
  ['lat', 'Breitengrad (Lat)', 'lat, latitude, breite'],
  ['lng', 'Längengrad (Lng)', 'lng, lon, long, longitude, laenge'],
  ['x', 'Rechtswert / Ostwert (GK/UTM)', 'x, rw, rechtswert, ostwert, east'],
  ['y', 'Hochwert / Nordwert (GK/UTM)', 'y, hw, hochwert, nordwert, north'],
  ['einsatzmittel', 'Alarmierte Einsatzmittel', 'einsatzmittel, units, fahrzeuge, vehicles'],
  ['nr', 'Einsatznummer', 'nr, einsatznummer, einsatznr, alarmnr, external_id'],
  ['prio', 'Priorität', 'prio, priority, prioritaet'],
  ['mitteiler', 'Mitteiler (freiwillig)', 'mitteiler, caller, meldender'],
  ['bemerkung', 'Bemerkung (freiwillig)', 'bemerkung, message, info, comment'],
  ['text', 'Kompletter Alarmtext (wird wie ein Fax gelesen)', 'text, alarmtext, fax, faxtext'],
  // Statusmeldungen und nachgebuchte Fahrzeuge (eigene Adressen bzw. Bausteine in FE2)
  ['art', 'Meldungsart (alarm / status / fahrzeug)', 'art, typ, type, event'],
  ['fz', 'Fahrzeug (Funkrufname) bei Status / Nachbuchung', 'fahrzeug, fz, vehicle, unit, einheit'],
  ['status', 'FMS-Status (Ziffer)', 'status, fms, state'],
];
export const names = (c, f) => String(c?.map?.[f] ?? FIELDS.find(x => x[0] === f)[2]).split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
export const EC = { name: 'ECDH', namedCurve: 'P-256' };

// { priv, token, map, since } oder null (nicht eingerichtet). Wirft bei Serverfehlern.
export async function readCfg(sb) {
  const { data, error } = await sb.rpc('lk_fe2_get', { p_unit: prefs.unit.id });
  if (error) throw error;
  return data ? E2E.open(data).catch(() => null) : null;
}
