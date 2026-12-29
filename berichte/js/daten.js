// Einsätze aus der gemeinsamen Doku (Tabelle lk_doku) lesen, Berichte speichern, Einsätze löschen. Aufbau der Teile: ../../js/dokusync.js
import { prefs } from '../../js/state.js';
import { api } from '../../js/sync.js';
import * as E2E from '../../js/e2e.js';
import * as ARCHIV from '../../js/archiv.js';
import { BUCKET, einsetzen, zeilen, zeile, ladeFoto, ladeLage, letzte } from '../../js/dokusync.js';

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
// Raum des Einsatzes, der für die Einheit gerade läuft: '' = keiner, null = unbekannt
async function laufend(sb) {
  const r = ok(await sb.from('lk_items').select('id,data,deleted').eq('room', unit() + ':unit').eq('id', 'active'))[0];
  if (!r) return null;
  return r.deleted || !r.data ? '' : (await E2E.open(r.data))?.room || null;
}
export async function istAktiv(doc) { const r = await laufend(await api()); return r === unit() + ':' + doc; }
// Einsatz in der Doku abschließen, auf den Tablets gilt es nach dem nächsten Abgleich. ende: Zeitpunkt, sonst der letzte Eintrag
export async function abschliessen(doc, ende) {
  const rows = await rohzeilen(doc), h = rows.find(r => r.id === 'head')?.data; if (!h) return null;
  if (!laeuft(h)) return h.ende;
  const t = Math.max(ende || letzte(h.start, rows.filter(r => /^[lfp]:/.test(r.id)).map(r => r.data)), (h.auf || 0) + 1);
  ok(await (await api()).from('lk_doku').upsert([await zeile(doc, 'head', Object.fromEntries(Object.entries({ ...h, ende: t }).sort(([a], [b]) => (a < b ? -1 : 1))))]));
  return t;
}
// Gemeinsame Einsätze, die in der Doku noch laufen, für die Einheit aber vorbei sind: Die Lagekarte ist abgeschlossen oder nach „für alle
// beenden“ vom Server gelöscht. Wieder geöffnete bleiben offen, ebenso solche von einem einzelnen Tablet (e-…, d-…): das lässt sich hier nicht wissen
export async function nachholen(liste, now = Date.now()) {
  const l = liste.filter(h => laeuft(h) && !h.auf && !/^[ed]-/.test(h.doc) && now - h.start > 3600e3); if (!l.length) return false;
  const sb = await api(), aktiv = await laufend(sb); if (aktiv === null) return false;
  const raum = h => unit() + ':' + h.doc;
  let neu = false;
  for (let i = 0; i < l.length; i += 50) {
    const t = l.slice(i, i + 50), { rows, bad } = await E2E.openRows(ok(await sb.from('lk_items').select('room,id,data,u,deleted').eq('unit', unit()).in('room', t.map(raum)).eq('id', 'meta')));
    if (bad) continue;
    for (const h of t) {
      const m = rows.find(r => r.room === raum(h));
      if (m?.data?.auf || (m ? !m.data?.closed : raum(h) === aktiv)) continue;
      h.ende = await abschliessen(h.doc, m?.data.closed); neu = true;
    }
  }
  return neu;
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
export const rohzeilen = async doc => (await lesbar(await zeilen(await api(), doc, 'id,data,deleted'))).filter(r => !r.deleted);
// doc: Einsatz auf dem Server oder ein auf diesem Gerät geöffnetes Archiv (js/archiv.js), das genauso aussieht, nur mit x.archiv
export async function einsatz(doc) {
  if (!ARCHIV.istArchiv(doc)) return zusammensetzen(doc, await rohzeilen(doc));
  const v = await ARCHIV.holen(doc), x = v && zusammensetzen(doc, v.rows);
  if (x) x.archiv = { at: v.at, von: v.von, karte: v.karte, snaps: v.snaps };
  return x;
}
// Archivpasswort der Einheit: einmal festgelegt, für alle Führungskräfte gleich, mit dem Einheitsschlüssel verschlüsselt abgelegt
const PW = '_archiv';
export async function archivPw() { const { rows } = await E2E.openRows((await zeilen(await api(), PW, 'id,data,deleted')).filter(r => r.id === 'pw')); return rows[0]?.data || null; }
export async function archivPwSetzen(pw) { const d = { pw, at: Date.now(), von: prefs.unit.accName || prefs.unit.acc || '' }; ok(await (await api()).from('lk_doku').upsert([await zeile(PW, 'pw', d)])); return d; }

// Bilder nur einmal je Sitzung laden
const bilder = new Map();
export function foto(f, art) {
  const k = f.doc + '/' + f.id + art;
  if (!bilder.has(k)) { const p = ARCHIV.istArchiv(f.doc) ? ARCHIV.teil(f.doc, art === 't' ? f.id + '.t' : f.id).then(b => new Blob([b], { type: 'image/jpeg' })) : api().then(sb => ladeFoto(sb, f.doc, f.id, art)); p.catch(() => bilder.delete(k)); bilder.set(k, p); if (bilder.size > 400) bilder.delete(bilder.keys().next().value); }
  return bilder.get(k);
}
export const lage = async x => (!x.e.lageF ? null : x.archiv ? JSON.parse(new TextDecoder().decode(await ARCHIV.teil(x.doc, 'lage'))) : ladeLage(await api(), x.doc));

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
