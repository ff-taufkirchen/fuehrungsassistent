// Fahrzeuge der Einheit: gemeinsame Liste für Führungsassistent, Verwaltung und Förderstrecken-App.
// Ablage wie in foerderstrecke/js/cloud.js: lk_items, Raum „<Einheit>:fs“, Zeile fv:<id>, Ende-zu-Ende-verschlüsselt.
// Felder: name (Funkrufname), typ, img (Bild, siehe fahrzeugbild.js), tiles (Kacheln, siehe kacheln.js), vor (Vorrang beim Platzieren, siehe VORRANG), b/p/d/s (Beladung, siehe LOAD in team.js). Unbekannte Felder bleiben beim Speichern erhalten.
import { prefs } from './state.js';
import { uid } from './util.js';
import { api, allRows } from './sync.js';
import * as E2E from './e2e.js';
import { vkey } from '../foerderstrecke/js/team.js';

const room = () => prefs.unit.id + ':fs';
const byName = (a, b) => String(a.name).localeCompare(String(b.name), 'de', { numeric: true });
export async function loadFleet() {
  const sb = await api();
  const { data, error } = await allRows(() => sb.from('lk_items').select('id,data,u,deleted').eq('room', room()).like('id', 'fv:%'));
  if (error) throw error;
  const { rows, bad } = await E2E.openRows(data.filter(r => !r.deleted));
  const list = rows.filter(r => r.data).map(r => ({ ...r.data, id: r.id.slice(3), u: r.u })).sort(byName);
  if (!bad) keepTypes(list);
  return { list, bad };
}
// v.u = Stand beim Laden. Hat inzwischen jemand anderes gespeichert, wird nichts überschrieben (Fehler mit stale)
async function write(v, del) {
  const sb = await api(), now = Date.now(), id = v.id || uid();
  if (v.id) {
    const { data, error } = await sb.from('lk_items').select('u,deleted').eq('room', room()).eq('id', 'fv:' + id);
    if (error) throw error;
    if (!data?.[0] || data[0].deleted || data[0].u !== v.u) throw Object.assign(new Error('Das Fahrzeug wurde inzwischen auf einem anderen Gerät geändert. Die Liste ist jetzt aktuell, bitte noch einmal eintragen.'), { stale: true });
  }
  const { id: _i, u, ...rest } = v;
  const row = { unit: prefs.unit.id, room: room(), id: 'fv:' + id, kind: 'fv', data: del ? null : await E2E.seal({ created: now, ...rest, updated: now }), u: Math.max(now, (u || 0) + 1), deleted: !!del };
  const { error } = await sb.from('lk_items').upsert([row]);
  if (error) throw error;
}
export const saveVehicle = v => write(v, false);
export const removeVehicle = v => write(v, true);

// Passendes Fahrzeugzeichen zum Typ (null = keines eindeutig)
const SYM = [[/^HLF/, 'hlf'], [/^(TLF|PTLF|ULF|TROLF|SONLF|SONTLF|FLF)/, 'tlf'], [/^(LF|MLF|TSF|TSA|KLF|STLF)/, 'lf'], [/^(DLK|DLA|DL |TM|GM|TGM|MAST)/, 'dlk'], [/^(ELW|KDOW|FMKW)/, 'elw'], [/^RW/, 'rw'], [/^SW/, 'sw'], [/^(GW|DEKON|MESS|ABC|CBRN|LIMA|KLAF|KRAN|KRAD|TREPPE)/, 'gw'], [/^(MTW|MTF|MZF)/, 'mtw'], [/^WLF/, 'wlf']];
export const symForType = typ => { const t = String(typ || '').trim().toUpperCase(), m = SYM.find(([rx]) => rx.test(t)); return m ? 'fw-' + m[1] : null; };

// Übliche Fahrzeuge mit Standardbesatzung [Führer, Unterführer, Mannschaft] und Atemschutzgeräteträgern
export const TYPES = {
  'KdoW': [1, 0, 0, 0], 'ELW 1': [1, 0, 2, 0], 'ELW 2': [1, 1, 4, 0],
  'HLF 10': [0, 1, 8, 4], 'HLF 20': [0, 1, 8, 4], 'LF 10': [0, 1, 8, 4], 'LF 20': [0, 1, 8, 4], 'LF 20 KatS': [0, 1, 8, 4],
  'MLF': [0, 1, 5, 2], 'TSF': [0, 1, 5, 2], 'TSF-W': [0, 1, 5, 2], 'StLF 10': [0, 1, 5, 2],
  'TLF 2000': [0, 1, 2, 2], 'TLF 3000': [0, 1, 2, 2], 'TLF 4000': [0, 1, 2, 2], 'DLK 23-12': [0, 1, 2, 0], 'RW': [0, 1, 2, 0],
  'GW-L': [0, 1, 2, 0], 'GW-G': [0, 1, 2, 0], 'GW-A': [0, 1, 2, 0], 'MTW': [0, 1, 8, 0], 'WLF': [0, 0, 1, 0],
  'RTW': [0, 0, 2, 0], 'NEF': [0, 0, 2, 0], 'KTW': [0, 0, 2, 0], 'NAW': [0, 0, 3, 0],
};

// ---------------------------------------------------------------- Fahrzeugtyp zum Funkrufnamen (Alarmfax, FE2)
// Alarmfax und FE2 nennen nur den Funkrufnamen. Den genauen Typ kennt nur die Fahrzeugliste der Verwaltung. Kopie der Typen und des Vorrangs auf dem
// Gerät, damit sie beim Alarm sofort und ohne Netz da sind.
const KEY = 'lk:fztyp';
function keepTypes(list) {
  try { localStorage.setItem(KEY, JSON.stringify({ unit: prefs.unit.id, typ: Object.fromEntries(list.filter(v => v.name && v.typ).map(v => [vkey(v.name), v.typ])),
    vor: Object.fromEntries(list.filter(v => v.name && VORRANG[v.vor]).map(v => [vkey(v.name), v.vor])) })); } catch { /* Speicher voll: dann gilt nur die Kennzahl */ }
}
function listType(name) {
  try { const c = JSON.parse(localStorage.getItem(KEY)), t = c?.unit === prefs.unit?.id && c.typ[vkey(name)]; return typeof t === 'string' ? t : ''; } catch { return ''; }
}
// Vorrang beim Platzieren auf der Lagekarte, je Fahrzeug in der Verwaltung eingestellt. Ohne Eintrag: normal, nach allen Stufen
export const VORRANG = { 1: 'Stufe 1', 2: 'Stufe 2', 3: 'Stufe 3' };
// → Funktion Funkrufname → 1 bis 3, 9 = normal
export function vorrang() {
  let m = {};
  try { const c = JSON.parse(localStorage.getItem(KEY)); if (c?.unit === prefs.unit?.id && c.vor) m = c.vor; } catch { /* keine Liste auf dem Gerät: alle gleich */ }
  return name => { const n = m[vkey(name)]; return VORRANG[n] ? n : 9; };
}
globalThis.addEventListener?.('lk:unitlost', () => localStorage.removeItem(KEY));

// Kennzahlen nach der bayerischen Funkrufnamenrichtlinie (Anlagen 2.1 bis 2.9). Bei 20 bis 23 und 40 bis 43 steht die heutige
// Normbezeichnung auch für ältere Fahrzeuge (40 = HLF 20, auch LF 16/12; Wunsch der Wehr). Sonst nur so genau, wie es die Zahl hergibt:
// [Typ, Besatzung wie]. Ohne Typ bleiben Zahlen, die in der Richtlinie fehlen oder
// kein bestimmtes Fahrzeug bedeuten (15 = Luftfahrzeug, Luftbeobachter oder Flughelfer; 39 = Bagger, Stapler …; 74 = Sonstige).
const FUNK = {
  10: ['KdoW'], 11: ['MZF'], 12: ['ELW 1'], 13: ['ELW 2'], 14: ['MTW'], 16: ['FmKW'], 17: ['Krad', 'WLF'], 18: ['FSW'],
  20: ['TLF 3000'], 21: ['TLF 3000'], 22: ['TLF 2000'], 23: ['TLF 4000'], 25: ['TroLF', 'TLF 3000'], 27: ['SonLF', 'TLF 3000'], 29: ['TLF', 'TLF 4000'],
  30: ['DLK', 'DLK 23-12'], 31: ['DLK', 'DLK 23-12'], 32: ['DLK', 'DLK 23-12'], 33: ['Mast', 'DLK 23-12'], 34: ['Kran'], 35: ['WLF'], 36: ['WLF'], 38: ['Treppe'],
  40: ['HLF 20'], 41: ['LF 20'], 42: ['HLF 10'], 43: ['LF 10'],   // 40/42 mit, 41/43 ohne Rettungssatz
  44: ['TSF'], 45: ['TSA', 'TSA'], 46: ['TSF-W'], 47: ['LF', 'MLF'], 48: ['LF', 'LF 10'], 49: ['LF', 'MLF'],
  50: ['GW'], 51: ['GW-Öl'], 52: ['GW-G'], 53: ['GW-A'], 54: ['GW-San'], 55: ['GW-L'], 56: ['GW-L'], 57: ['SW'], 58: ['SW'], 59: ['GW'],
  60: ['RW'], 61: ['RW'], 62: ['RW'], 63: ['LiMa'], 65: ['KlaF'], 66: ['Mess'], 67: ['Dekon-P'], 68: ['Dekon-V'],
  70: ['NAW'], 71: ['RTW'], 72: ['KTW'], 73: ['KTW'], 75: ['G-RTW', 'RTW'], 76: ['NEF'], 77: ['ATW', 'KTW'], 78: ['San-Tr', 'RTW'], 79: ['FR', 'RTW'],
  90: ['KdoW'], 91: ['GW'], 94: ['MTW'], 95: ['ATV'], 98: ['WR-Tr'], 99: ['Boot'],
};
const RD = /^(Rotkreuz|RK|Akkon|Johannes|Sama|Pelikan|Wasserwacht|Bergwacht)\b/i, THW = /^(Heros|THW)\b/i;
// → { typ, staerke, pa, org } für eine neue Einheit
export function vehFromCall(name) {
  const org = THW.test(name) ? 'thw' : RD.test(name) ? 'rd' : 'fw', nr = String(name || '').match(/(\d{1,3})\s*\/\s*\d{1,2}/)?.[1];
  const hit = org === 'thw' || (org === 'rd' && nr < 70) ? null : FUNK[nr];   // das THW zählt anders, 10 bis 69 gibt es nur bei der Feuerwehr
  const own = listType(name), typ = own || hit?.[0] || '';
  const d = TYPES[own] || (hit?.[1] === 'TSA' ? [0, 0, 0, 0] : TYPES[hit?.[1] || hit?.[0]]) || [0, 1, 2, 0];   // TSA ist ein Anhänger ohne Besatzung
  return { typ, staerke: d.slice(0, 3), pa: d[3], org };
}
