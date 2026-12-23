// Fahrzeuge der Einheit: gemeinsame Liste für Führungsassistent, Verwaltung und Förderstrecken-App.
// Ablage wie in foerderstrecke/js/cloud.js: lk_items, Raum „<Einheit>:fs“, Zeile fv:<id>, Ende-zu-Ende-verschlüsselt.
// Felder: name (Funkrufname), typ, img (Bild, siehe fahrzeugbild.js), tiles (Kacheln, siehe kacheln.js), b/p/d/s (Beladung, siehe LOAD in team.js). Unbekannte Felder bleiben beim Speichern erhalten.
import { prefs } from './state.js';
import { uid } from './util.js';
import { api, allRows } from './sync.js';
import * as E2E from './e2e.js';

const room = () => prefs.unit.id + ':fs';
const byName = (a, b) => String(a.name).localeCompare(String(b.name), 'de', { numeric: true });
export async function loadFleet() {
  const sb = await api();
  const { data, error } = await allRows(() => sb.from('lk_items').select('id,data,u,deleted').eq('room', room()).like('id', 'fv:%'));
  if (error) throw error;
  const { rows, bad } = await E2E.openRows(data.filter(r => !r.deleted));
  return { list: rows.filter(r => r.data).map(r => ({ ...r.data, id: r.id.slice(3), u: r.u })).sort(byName), bad };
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
const SYM = [[/^HLF/, 'hlf'], [/^(TLF|PTLF|ULF)/, 'tlf'], [/^(LF|MLF|TSF|KLF|STLF)/, 'lf'], [/^(DLK|DLA|DL |TM)/, 'dlk'], [/^(ELW|KDOW)/, 'elw'], [/^RW/, 'rw'], [/^SW/, 'sw'], [/^GW/, 'gw'], [/^(MTW|MTF|MZF)/, 'mtw'], [/^WLF/, 'wlf']];
export const symForType = typ => { const t = String(typ || '').trim().toUpperCase(), m = SYM.find(([rx]) => rx.test(t)); return m ? 'fw-' + m[1] : null; };

// Übliche Fahrzeuge mit Standardbesatzung [Führer, Unterführer, Mannschaft] und Atemschutzgeräteträgern
export const TYPES = {
  'KdoW': [1, 0, 0, 0], 'ELW 1': [1, 0, 2, 0], 'ELW 2': [1, 1, 4, 0],
  'HLF 10': [0, 1, 8, 4], 'HLF 20': [0, 1, 8, 4], 'LF 10': [0, 1, 8, 4], 'LF 20': [0, 1, 8, 4], 'LF 20 KatS': [0, 1, 8, 4],
  'MLF': [0, 1, 5, 2], 'TSF': [0, 1, 5, 2], 'TSF-W': [0, 1, 5, 2], 'StLF 10': [0, 1, 5, 2],
  'TLF 3000': [0, 1, 2, 2], 'TLF 4000': [0, 1, 2, 2], 'DLK 23-12': [0, 1, 2, 0], 'RW': [0, 1, 2, 0],
  'GW-L': [0, 1, 2, 0], 'GW-G': [0, 1, 2, 0], 'GW-A': [0, 1, 2, 0], 'MTW': [0, 1, 8, 0], 'WLF': [0, 0, 1, 0],
  'RTW': [0, 0, 2, 0], 'NEF': [0, 0, 2, 0], 'KTW': [0, 0, 2, 0], 'NAW': [0, 0, 3, 0],
};
