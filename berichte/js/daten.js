// Einsätze aus der gemeinsamen Doku (Tabelle lk_doku) lesen, Berichte speichern, Einsätze löschen. Aufbau der Teile: ../../js/dokusync.js
import { prefs } from '../../js/state.js';
import { api } from '../../js/sync.js';
import * as E2E from '../../js/e2e.js';
import { BUCKET, einsetzen, zeilen, zeile, ladeFoto, ladeLage } from '../../js/dokusync.js';

const ED = window.ED, unit = () => prefs.unit.id, PAGE = 500;
const ok = ({ data, error }) => { if (error) throw error; return data; };
const lesbar = async rows => { const { rows: r, bad } = await E2E.openRows(rows); if (bad && !r.length) throw new Error('Nicht lesbar, der Schlüssel der Einheit passt nicht. Bitte ab- und neu anmelden.'); return r; };
export const laeuft = h => !(h.ende > (h.auf || 0));

// Übersicht: nur die Einsatzdaten (Zeile head) aller Einsätze
export async function einsaetze() {
  const sb = await api(), out = [];
  for (;;) {
    let q = sb.from('lk_doku').select('doc,data').eq('unit', unit()).eq('id', 'head').eq('deleted', false);
    if (out.length) q = q.gt('doc', out[out.length - 1].doc);
    const d = ok(await q.order('doc').limit(PAGE)); out.push(...d);
    if (d.length < PAGE) break;
  }
  return (await lesbar(out)).map(r => ({ doc: r.doc, ...r.data })).sort((a, b) => b.start - a.start);
}
// Zeilen eines Einsatzes zu { doc, e, notizen, fotos, log, berichte } zusammensetzen, null = gibt es nicht (mehr)
export function zusammensetzen(doc, rows) {
  if (!rows.some(r => r.id === 'head' && !r.deleted)) return null;
  const e = { id: doc, status: 'offen' }, fotos = [], berichte = [];
  for (const r of rows) {
    if (r.deleted) continue;
    if (r.id.startsWith('f:')) fotos.push({ ...r.data, id: r.id.slice(2), doc });
    else if (r.id.startsWith('r:')) berichte.push({ ...r.data, id: r.id.slice(2) });
    else einsetzen(e, r.id, r.data);
  }
  fotos.sort((a, b) => a.ts - b.ts || (a.id < b.id ? -1 : 1)).forEach((f, i) => { f.nr = i + 1; });
  return { doc, e, fotos, notizen: ED.eintraege(e, [], null), log: ED.logzeilen(e, null), berichte: berichte.sort((a, b) => b.ts - a.ts) };
}
export const einsatz = async doc => zusammensetzen(doc, await lesbar(await zeilen(await api(), doc, 'id,data,deleted')));

// Bilder nur einmal je Sitzung laden
const bilder = new Map();
export function foto(f, art) {
  const k = f.id + art;
  if (!bilder.has(k)) { const p = api().then(sb => ladeFoto(sb, f.doc, f.id, art)); p.catch(() => bilder.delete(k)); bilder.set(k, p); if (bilder.size > 400) bilder.delete(bilder.keys().next().value); }
  return bilder.get(k);
}
export const lage = async x => (x.e.lageF ? ladeLage(await api(), x.doc) : null);

export async function berichtSpeichern(doc, b) { const { id, ...d } = b; ok(await (await api()).from('lk_doku').upsert([await zeile(doc, 'r:' + id, d)])); }
export async function berichtLoeschen(doc, id) { ok(await (await api()).from('lk_doku').upsert([await zeile(doc, 'r:' + id, null)])); }

// Darf dieses Konto Einsätze löschen? (Admin oder Führungskraft mit Personenkonto, prüft auch der Server)
export async function darfLoeschen() { return !!ok(await (await api()).rpc('lk_plan_rights', { p_unit: unit() }))?.edit; }
// Zuerst die Löschmarke, damit kein Tablet mehr nachlädt, dann Bilder und Zeilen. Bricht es dazwischen ab, räumt aufraeumen() später auf
export async function loeschen(doc) {
  const sb = await api();
  ok(await sb.from('lk_doku').upsert([await zeile(doc, 'head', null)]));
  await leeren(sb, doc);
}
async function leeren(sb, doc) {
  for (;;) {
    const l = ok(await sb.storage.from(BUCKET).list(`${unit()}/${doc}`, { limit: 100 }));
    if (!l.length) break;
    if (!ok(await sb.storage.from(BUCKET).remove(l.map(f => `${unit()}/${doc}/${f.name}`))).length) break;   // nichts gelöscht: nicht endlos versuchen
  }
  ok(await sb.from('lk_doku').delete().eq('unit', unit()).eq('doc', doc).neq('id', 'head'));
}
// Reste gelöschter Einsätze: ein Tablet ohne Netz kann nach dem Löschen noch Zeilen nachgeschoben haben
export async function aufraeumen() {
  const sb = await api(), weg = ok(await sb.from('lk_doku').select('doc').eq('unit', unit()).eq('id', 'head').eq('deleted', true).limit(PAGE)).map(r => r.doc);
  for (let i = 0; i < weg.length; i += 50) {
    const rest = ok(await sb.from('lk_doku').select('doc').eq('unit', unit()).in('doc', weg.slice(i, i + 50)).neq('id', 'head').limit(PAGE));
    for (const doc of new Set(rest.map(r => r.doc))) await leeren(sb, doc);
  }
}
