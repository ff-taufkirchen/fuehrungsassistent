// Gemeinsame Einsatzdoku: gleicht Tagebuch, Fotos, Protokolle, Einsatzdaten und Logfile zwischen allen Geräten der Führungskräfte ab
// (Tabelle lk_doku, Fotos im Speicher lk-doku, alles mit dem Einheitsschlüssel verschlüsselt). Anders als der Lagekarten-Abgleich
// (sync.js) bleibt der Stand nach dem Einsatz liegen, daraus arbeitet die Berichtsverwaltung (berichte/). Gäste sind nicht beteiligt.
//
// Örtlich liegt die Doku in IndexedDB (doku/js/core.js). Ein Einsatz besteht aus Teilen: head (Einsatzdaten), l:<Eintrag>, f:<Foto>,
// p:<Protokoll>, mess, sig, lage (Kartenbilder), log (Logfile), r:<Bericht> (nur Berichtsverwaltung).
// e.sy merkt je Teil [Prüfsumme, Zeitstempel, Feldmarken] des letzten gemeinsamen Stands. Gelöscht wird nur, was in e.weg steht.
import { S, prefs, onChange, loadEinsatz, unsaved, offeneGemeinsame } from './state.js';
import { api, configured, dokuHint } from './sync.js';
import { H, fieldMarks, merge } from './merge.js';
import { diary } from './tagebuch.js';
import * as E2E from './e2e.js';
import { istLage } from './archiv.js';

export const BUCKET = 'lk-doku', MAX = 1024 ** 3, VOLL = 950 * 1024 ** 2;   // Gratis-Tarif: 1 GB für Fotos und Feuerwehrpläne zusammen
const U = () => prefs.unit, PAGE = 500;
export const darf = () => !!(U()?.id && U().ek && ['admin', 'lead', 'fixed'].includes(U().role) && configured());
export const pfad = (doc, datei) => `${U().id}/${doc}/${datei}`;
const ok = ({ data, error }) => { if (error) throw error; return data; };
const ED = () => window.ED;

// ---------------------------------------------------------------- Einsatz <-> Teile
const fotoTeil = f => ({ ts: f.ts, kommentar: f.kommentar || '', tag: f.tag || '', von: f.von || '' });
const protTeil = p => ({ id: p.id, type: p.type, ts: p.ts, note: p.note, fc: p.fc, teile: p.teile, ...Object.fromEntries(Object.entries(p.v || {}).map(([k, v]) => ['v.' + k, v])), ...Object.fromEntries(Object.entries(p.rows || {}).map(([k, v]) => ['r.' + k, v])) });
function protVon(t, p = {}) {
  p.v ||= {}; p.rows ||= {};
  for (const [k, v] of Object.entries(t)) if (k.startsWith('v.')) p.v[k.slice(2)] = v; else if (k.startsWith('r.')) p.rows[k.slice(2)] = v; else p[k] = v;
  return p;
}
// Alle Teile, die dieses Gerät kennt. fotos: nur hochgeladene; log = false: Logfile jetzt nicht (es ändert sich ständig)
export function teile(e, fotos, notizen, live, log = true) {
  const m = new Map(), weg = new Set(e.weg || []), put = (id, d) => { if (!weg.has(id)) m.set(id, JSON.parse(JSON.stringify(Object.fromEntries(Object.entries(d).sort(([a], [b]) => (a < b ? -1 : 1)))))); };   // feste Reihenfolge, damit die Prüfsummen auf allen Geräten gleich sind
  const head = { start: e.start, uebung: !!e.uebung, titel: e.titel || undefined, zust: e.zust || undefined, ende: Math.max(e.ende || 0, e.endeAlt || 0) || undefined, auf: e.auf || undefined, zuVon: e.zuVon || undefined };
  for (const [k] of ED().FIELDS) if (e[k] !== undefined && !(e.auto && e.auto[k] === e[k])) head[k] = e[k];
  put('head', head);
  for (const { id, ...n } of ED().eintraege(e, notizen, live)) put('l:' + id, n);
  for (const f of fotos) put('f:' + f.id, fotoTeil(f));
  for (const p of e.prots || []) put('p:' + p.id, protTeil(p));
  if (e.mess) put('mess', e.mess);
  if (e.sig) put('sig', e.sig);
  if (log) { const l = ED().logzeilen(e, live); if (l.length) put('log', { l }); }
  return m;
}
// Teil aus der gemeinsamen Doku in den Einsatz übernehmen (Fotos behandelt der Aufrufer). liveAuf: Lagekarte wurde dann wieder geöffnet
export function einsetzen(e, id, d, liveAuf = 0) {
  const c = id.indexOf(':'), art = c < 0 ? id : id.slice(0, c), k = id.slice(c + 1);
  if (d === null) {
    ED().entferne(e, id);
    if (art === 'l' && e.fern) delete e.fern[k];
    if (art === 'p') { const p = (e.prots || []).find(x => x.id === k); if (p?.fc) (e.flugWeg ||= []).push(p.fc); e.prots = (e.prots || []).filter(x => x.id !== k); }
    return;
  }
  if (art === 'head') {
    for (const f of [...ED().FIELDS.map(x => x[0]), 'titel', 'zuVon', 'zust']) if (d[f] !== undefined) { e[f] = d[f]; if (e.auto) delete e.auto[f]; }
    if (d.start) e.start = d.start;
    if (d.uebung) e.uebung = true;
    if (d.auf) e.auf = Math.max(e.auf || 0, d.auf);
    if (d.ende > Math.max(e.auf || 0, liveAuf)) { e.ende = d.ende; if (e.status === 'offen') { e.status = 'abgeschlossen'; e.mit = true; } }
    else if (d.ende) e.endeAlt = Math.max(e.endeAlt || 0, d.ende);
  } else if (art === 'l') (e.fern ||= {})[k] = d;
  else if (art === 'p') { const p = (e.prots ||= []).find(x => x.id === k); if (p) protVon(d, p); else { e.prots.push(protVon(d)); e.prots.sort((a, b) => a.ts - b.ts); } }
  else if (art === 'mess') { d.list = (d.list || []).sort((a, b) => a.ts - b.ts); if (e.mess) Object.assign(e.mess, d); else e.mess = d; }
  else if (art === 'sig') e.sig = d;
  else if (art === 'log') e.logF = d.l || [];
  else if (art === 'lage') e.lageF = d;
}
// Hier und dort geändert: Feld für Feld, Listen (Messungen) je Zeile; bei echtem Widerspruch gilt der gemeinsame Stand.
// Ohne früheren gemeinsamen Stand werden Listen vereinigt, damit keine Messung verloren geht.
export function vereine(id, marken, hier, dort) {
  const basis = marken || Object.fromEntries(Object.entries(hier).filter(([, v]) => Array.isArray(v)).map(([k]) => [k, { l: {} }]));
  const { data } = merge(basis, hier, dort);
  if (id === 'head') for (const k of ['ende', 'auf']) { const v = Math.max(hier[k] || 0, dort[k] || 0); if (v) data[k] = v; }
  if (id === 'log') { const m = new Map([...dort.l || [], ...hier.l || []].map(x => [x.id, x])); data.l = [...m.values()].sort((a, b) => a.ts - b.ts || (a.id < b.id ? -1 : 1)); }
  return data;
}

// ---------------------------------------------------------------- Server
export async function zeilen(sb, doc, spalten, ids) {
  const out = [];
  for (;;) {
    let q = sb.from('lk_doku').select(spalten).eq('unit', U().id).eq('doc', doc);
    if (ids) q = q.in('id', ids);
    if (out.length) q = q.gt('id', out[out.length - 1].id);
    const d = ok(await q.order('id').limit(PAGE)); out.push(...d);
    if (d.length < PAGE) return out;
  }
}
export const zeile = async (doc, id, data, u = Date.now()) => ({ unit: U().id, doc, id, data: data === null ? null : await E2E.seal(data), u, deleted: data === null });
export async function hochladen(sb, doc, datei, u8) {
  ok(await sb.storage.from(BUCKET).upload(pfad(doc, datei), new Blob([await E2E.sealBytes(u8)], { type: 'application/octet-stream' }), { upsert: true, contentType: 'application/octet-stream', cacheControl: '3600' }));
}
export async function laden(sb, doc, datei) {
  const b = ok(await sb.storage.from(BUCKET).download(pfad(doc, datei)));
  return E2E.openBytes(new Uint8Array(await b.arrayBuffer()));
}
export const ladeFoto = async (sb, doc, id, art) => new Blob([await laden(sb, doc, art === 't' ? id + '.t' : id)], { type: 'image/jpeg' });
export const ladeLage = async (sb, doc) => JSON.parse(new TextDecoder().decode(await laden(sb, doc, 'lage')));
export const belegt = async sb => +ok(await sb.rpc('lk_doku_space', { p_unit: U().id })) || 0;

// Fürs Teilen genügen 2048 Punkte Kantenlänge (rund 0,5 MB). Das Original bleibt auf dem Tablet, das fotografiert hat
async function kleiner(blob, max = 2048) {
  const b = await createImageBitmap(blob), s = Math.min(1, max / Math.max(b.width, b.height)), c = document.createElement('canvas');
  c.width = Math.round(b.width * s); c.height = Math.round(b.height * s); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); b.close?.();
  return new Promise((r, j) => c.toBlob(x => (x ? r(x) : j(new Error('Foto nicht lesbar'))), 'image/jpeg', .8));
}

// ---------------------------------------------------------------- Abgleich eines Einsatzes
let opt = {};                      // rahmen(): Fenster der geöffneten Doku, info(): Einsatzdaten der Lagekarte
const zustand = new Map();         // Doku-Einsatz → { st: 'ok' | 'busy' | 'offline' | 'err' | 'lokal', offen: Zahl, msg }
export const status = id => (darf() ? zustand.get(id) || { st: 'busy', offen: 0 } : { st: 'lokal', offen: 0 });
const melde = (id, z) => { const alt = JSON.stringify(zustand.get(id)); zustand.set(id, z); if (alt !== JSON.stringify(z)) opt.rahmen?.()?.EDEmbed?.stand?.(id); };
// Ist der Einsatz in der Doku gerade offen, dort weiterarbeiten: Sie schreibt ihren eigenen Stand zurück
const nimm = async id => opt.rahmen?.()?.EDEmbed?.cur?.(id) || ED().Repo.einsatz(id);
const lkVon = e => (!e.lk ? null : S.e?.id === e.lk ? S.e : loadEinsatz(e.lk));
const liveVon = e => (e.lk && e.status === 'offen' ? diary(e.lk) : null);
function docVon(e) {
  if (e.doc) return e.doc;
  const x = lkVon(e), r = x?.sync?.room;
  if (r) return r.split(':').pop();
  if (x && Date.now() - x.created < 20000) return null;   // wird vielleicht gerade für die Einheit gestartet
  return e.lk ? 'e-' + e.lk : 'd-' + e.id;
}
// Kennung der gemeinsamen Doku zu einem Einsatz der Lagekarte, null = dort gibt es keine (mehr)
export async function docZuLage(x) {
  const d = (await ED().Repo.einsaetze()).find(e => e.lk === x.id && !e.locked), doc = d?.doc || x.sync?.room?.split(':').pop() || 'e-' + x.id;
  const h = ok(await (await api()).from('lk_doku').select('id,deleted').eq('unit', U().id).eq('doc', doc).eq('id', 'head'));
  return h.length && !h[0].deleted ? doc : null;
}
// Letzter Eintrag, letztes Foto oder Protokoll: So lange wurde am Einsatz gearbeitet
export const letzte = (start, ...listen) => Math.max(start || 0, ...listen.flat().map(x => x?.ts || 0).filter(t => t <= Date.now()));
// Doku auf diesem Gerät abschließen, deren Lagekarte abgeschlossen ist oder hier nicht mehr liegt. Die offene Doku macht das selbst (doku/js/app.js)
async function nachAbschluss(id) {
  const e = await ED().Repo.einsatz(id), x = lkVon(e || {});
  if (!e?.lk || e.status !== 'offen' || e.locked || S.e?.id === e.lk || opt.rahmen?.()?.EDEmbed?.cur?.(id)) return;
  let ende = x?.closed || 0;
  if (!x && !gemeinsam(e)) {   // Lagekarte gelöscht: Hier kann niemand mehr weiterarbeiten. Bei einem gemeinsamen Einsatz arbeiten vielleicht andere daran
    ende = letzte(e.start, e.verlauf || [], await ED().Repo.notizen(id), await ED().Repo.fotos(id), e.prots || [], Object.values(e.fern || {}));
    if (Date.now() - ende < 864e5) return;
  }
  if (!(ende > (e.auf || 0))) return;
  ED().uebernimm(e, liveVon(e)); Object.assign(e, { status: 'abgeschlossen', ende, mit: true });
  await ED().Repo.saveEinsatz(e);
}
const gemeinsam = e => !!e.doc && !/^[ed]-/.test(e.doc);
// Lagekarte hier gelöscht und noch nie abgeglichen: Hat ein anderes Tablet denselben Einsatz (gleicher Beginn), dort anschließen, sonst stünde er doppelt da
async function gleicher(sb, e) {
  if (e.doc || !e.lk || lkVon(e)) return null;
  const { rows } = await E2E.openRows(ok(await sb.from('lk_doku').select('doc,id,data,deleted').eq('unit', U().id).eq('id', 'head').eq('deleted', false).limit(1000)));
  return rows.find(r => r.data?.start === e.start)?.doc || null;
}
const logZeit = new Map();   // Logfile höchstens alle 5 Minuten, beim Abschluss sofort

async function abgleich(id) {
  let e = await nimm(id);
  if (!e || !darf() || e.zentralWeg) return;
  let doc = docVon(e); if (!doc) return setTimeout(() => anstossen(id), 21000);
  if (navigator.onLine === false) return melde(id, { st: 'offline', offen: await offen(id) });
  const sb = await api();
  doc = await gleicher(sb, e) || doc;
  // Nach jedem Warten neu lesen: Die Doku kann inzwischen etwas eingetragen haben
  const frisch = async () => { const x = await nimm(id); if (x) { x.doc = doc; x.sy ||= {}; x.titel ||= lkVon(x)?.title || ''; } return x; };
  // 1. Holen, was sich in der gemeinsamen Doku geändert hat
  const kopf = (await zeilen(sb, doc, 'id,u,deleted')).filter(r => !r.id.startsWith('r:'));
  e = await frisch(); if (!e) return;
  if (kopf.some(r => r.id === 'head' && r.deleted)) return zentralGeloescht(e);
  const neu = kopf.filter(r => e.sy?.[r.id]?.[1] !== r.u).map(r => r.id), voll = [];
  for (let i = 0; i < neu.length; i += 80) voll.push(...await zeilen(sb, doc, 'id,data,u,deleted', neu.slice(i, i + 80)));
  const { rows, bad } = await E2E.openRows(voll);
  if (bad) throw new Error('Doku nicht lesbar, der Schlüssel der Einheit passt nicht');
  let notizen = await ED().Repo.notizen(id), fotos = await ED().Repo.fotos(id), fern = false;
  e = await frisch(); if (!e) return;
  ED().uebernimm(e, liveVon(e));
  const hier = teile(e, fotos, notizen, liveVon(e)), auf = lkVon(e)?.auf || 0, fotoNeu = [], fotoWeg = [];
  for (const r of rows) {
    const alt = e.sy[r.id], mein = hier.get(r.id), foto = r.id.startsWith('f:'), k = r.id.slice(2);
    if (r.deleted) { einsetzen(e, r.id, null); if (foto) fotoWeg.push(k); e.sy[r.id] = ['x', r.u]; fern = true; continue; }
    if ((e.weg || []).includes(r.id)) { e.sy[r.id] = [H(r.data), r.u]; continue; }   // hier gelöscht: geht unten hinaus
    const d = mein && (!alt || H(mein) !== alt[0]) && H(mein) !== H(r.data) ? vereine(r.id, alt?.[2], mein, r.data) : r.data;
    if (foto) fotoNeu.push([k, d]); else einsetzen(e, r.id, d, auf);
    e.sy[r.id] = [H(r.data), r.u, fieldMarks(r.data)]; if (!mein || H(mein) !== H(d)) fern = true;
  }
  if (rows.length) await ED().Repo.saveEinsatz(e);
  for (const k of fotoWeg) await ED().DB.del('fotos', k);
  for (const [k, d] of fotoNeu) { if (fotos.some(f => f.id === k)) await ED().Repo.saveFotoMeta({ id: k, ...d }); else await ED().Repo.fernFoto(id, k, d); }
  if (fern) opt.rahmen?.()?.EDEmbed?.fern?.(id);

  // 2. Eigene Fotos hochladen, jedes für sich: Bricht das Netz ab, geht es beim nächsten Mal weiter
  let fehler = '', platz = null;
  for (const f of await ED().Repo.fotos(id)) {
    if (f.up || !f.da) continue;
    melde(id, { st: 'busy', offen: await offen(id) });
    try {
      platz ??= await belegt(sb);
      if (platz > VOLL) { fehler = 'Der gemeinsame Speicher ist voll. Bitte in der Berichtsverwaltung alte Einsätze löschen.'; break; }
      const b = await kleiner(await ED().Repo.full(f.id)), t = await ED().Repo.thumb(f.id);
      await hochladen(sb, doc, f.id, new Uint8Array(await b.arrayBuffer()));
      await hochladen(sb, doc, f.id + '.t', new Uint8Array(await t.arrayBuffer()));
      await ED().Repo.setFoto(f.id, { up: 1 }); platz += b.size + t.size;
    } catch (err) { fehler = 'Foto nicht übertragen: ' + (err?.message || err); }
  }
  // Kartenbilder vom Abschluss: das abschließende Tablet hat Vorrang, sonst das erste
  e = await frisch(); if (!e) return;
  let lage = null;
  if (e.lage && (e.lageUp || 0) < e.lage.at && (!e.sy.lage || !e.mit)) { await hochladen(sb, doc, 'lage', new TextEncoder().encode(JSON.stringify(e.lage))); lage = { at: e.lage.at }; }

  // 3. Eigene Änderungen hinaus
  notizen = await ED().Repo.notizen(id); fotos = (await ED().Repo.fotos(id)).filter(f => f.up);
  e = await frisch(); if (!e) return;
  const zu = e.status !== 'offen', now = Date.now(), logDran = zu || !(now - (logZeit.get(id) || 0) < 300e3);
  if (ED().uebernimm(e, liveVon(e))) await ED().Repo.saveEinsatz(e);
  const raus = [], sy = {}, geloescht = [];
  for (const [k, d] of teile(e, fotos, notizen, liveVon(e), logDran)) { const h = H(d); if (e.sy[k]?.[0] !== h) { raus.push([k, d]); sy[k] = [h, now, fieldMarks(d)]; } }
  if (lage) { raus.push(['lage', lage]); sy.lage = [H(lage), now]; }
  for (const k of e.weg || []) if (e.sy[k]?.[0] !== 'x') { raus.push([k, null]); sy[k] = ['x', now]; if (k.startsWith('f:')) geloescht.push(k.slice(2)); }
  if (raus.length) {
    const enc = await Promise.all(raus.map(([k, d]) => zeile(doc, k, d, now)));
    for (let i = 0; i < enc.length; i += 100) ok(await sb.from('lk_doku').upsert(enc.slice(i, i + 100)));
    e = await frisch(); if (!e) return;
    Object.assign(e.sy, sy); if (lage) e.lageUp = lage.at;
    if (sy.log || logDran) logZeit.set(id, now);
    await ED().Repo.saveEinsatz(e);
    const r = lkVon(e)?.sync?.room; if (r) dokuHint(r);
    if (geloescht.length) await sb.storage.from(BUCKET).remove(geloescht.flatMap(k => [pfad(doc, k), pfad(doc, k + '.t')])).catch(() => {});
  }
  const rest = await offen(id), fertig = zu && !rest && !fehler;
  if (!!e.fertig !== fertig) { e = await frisch(); if (!e) return; e.fertig = fertig; await ED().Repo.saveEinsatz(e); }
  melde(id, { st: fehler ? 'err' : 'ok', offen: rest, ...(fehler ? { msg: fehler } : {}) });
}
const offen = async id => (await ED().Repo.fotos(id)).filter(f => !f.up && f.da).length;

// In der Berichtsverwaltung gelöscht: auch hier entfernen, außer es liegt noch etwas nur auf diesem Gerät
async function zentralGeloescht(e) {
  const fotos = await ED().Repo.fotos(e.id), alles = teile(e, fotos.filter(f => f.up), await ED().Repo.notizen(e.id), liveVon(e), false);
  const sauber = e.sy?.head && fotos.every(f => f.up) && [...alles].every(([k, d]) => e.sy[k]?.[0] === H(d));
  if (sauber && e.status !== 'offen') { await ED().Repo.deleteEinsatz(e.id); opt.rahmen?.()?.EDEmbed?.entfernt?.(e.id); return; }
  e.zentralWeg = true; await ED().Repo.saveEinsatz(e); melde(e.id, { st: 'lokal', offen: 0 });
}

// Verpasste Abschlüsse: Ein anderes Tablet hat den Einsatz abgeschlossen, hier ist er noch offen. Das steht im Einsatz selbst (Zeile meta),
// in der gemeinsamen Doku (Zeile head), oder er ist auf dem Server gelöscht. Das passiert nur mit „für alle beenden“ und wenn eine Übung abgelöst wird.
// aktiv: Raum, der für die Einheit gerade läuft. Ergebnis für closeByRoom(): Raum → Zeitpunkt
export async function abschluesse(sb, aktiv) {
  const l = offeneGemeinsame(U().id), out = {}, doc = x => x.room.split(':').pop();
  for (let i = 0; i < l.length; i += 50) {
    const t = l.slice(i, i + 50);
    const m = await E2E.openRows(ok(await sb.from('lk_items').select('room,id,data,u,deleted').eq('unit', U().id).in('room', t.map(x => x.room)).eq('id', 'meta')));
    const h = darf() ? await E2E.openRows(ok(await sb.from('lk_doku').select('doc,id,data,u,deleted').eq('unit', U().id).in('doc', t.map(doc)).eq('id', 'head'))) : { rows: [], bad: 0 };
    if (m.bad || h.bad) continue;   // Schlüssel passt nicht: lieber nichts annehmen
    for (const x of t) {
      const meta = m.rows.find(r => r.room === x.room), kopf = h.rows.find(r => r.doc === doc(x) && !r.deleted)?.data;
      const auf = Math.max(x.auf, meta?.data?.auf || 0, kopf?.auf || 0), zu = Math.max(meta?.data?.closed || 0, kopf?.ende || 0);
      if (zu > auf) out[x.room] = zu;
      else if (!meta && x.room !== aktiv && x.abgeglichen && !auf) out[x.room] = x.stand;
    }
  }
  return out;
}

// ---------------------------------------------------------------- Ablauf: immer nur ein Abgleich zur selben Zeit
const wartend = new Map(); let laeuft = Promise.resolve();
// Mit navigator.locks auch über Fenster hinweg (Führungsassistent und Berichtsverwaltung nebeneinander)
const allein = fn => (navigator.locks ? navigator.locks.request('lk-doku', fn) : fn());
export function jetzt(id) {
  if (wartend.has(id)) return wartend.get(id);
  const p = laeuft.then(() => { wartend.delete(id); return allein(() => abgleich(id)); }).catch(err => {
    console.warn('Gemeinsame Doku', err);
    melde(id, { st: navigator.onLine === false ? 'offline' : 'err', offen: 0, msg: /lk_doku|schema cache|bucket/i.test(err?.message || '') ? 'Die Datenbank kennt die gemeinsame Doku noch nicht.' : String(err?.message || err) });
  });
  wartend.set(id, p); laeuft = p; return p;
}
const uhr = new Map();
export function anstossen(id, ms = 1200) { clearTimeout(uhr.get(id)); uhr.set(id, setTimeout(() => jetzt(id), ms)); }
// Alle Einsätze auf diesem Gerät, die noch nicht vollständig in der gemeinsamen Doku liegen (auch von früher)
export async function alle() {
  if (!darf() || !ED()) return;
  for (const e of await ED().Repo.einsaetze()) if (!e.locked && !e.fertig && !e.zentralWeg) { await nachAbschluss(e.id); await jetzt(e.id); }
}
export async function holen(id, art) {
  const r = await ED().DB.get('fotos', id), e = r && await ED().Repo.einsatz(r.einsatzId);
  if (!e?.doc || !darf()) throw new Error('Foto ist noch nicht auf diesem Gerät');
  const b = await ladeFoto(await api(), e.doc, id, art);
  await ED().Repo.setFoto(id, { [art]: b }).catch(() => {});   // Speicher voll: trotzdem anzeigen
  return b;
}
export async function lageVon(id) { const e = await ED().Repo.einsatz(id); return e?.lage || (e?.lageF && e.doc ? ladeLage(await api(), e.doc) : null); }

// Der laufende Einsatz braucht eine Doku, auch wenn auf keinem Tablet jemand die Doku öffnet: beim ersten Tagebucheintrag oder beim Abschluss
let gesehen = null;
async function anlegen() {
  const x = S.e; if (!x || x.afsVeh || !darf() || gesehen === x.id || unsaved.has(x.id) || opt.offen?.()) return;
  if (!x.closed && !x.log.some(l => l.m)) return;
  gesehen = x.id;
  try {
    if ((await ED().Repo.einsaetze()).some(e => e.lk === x.id)) return;
    const room = x.sync?.room;
    if (room && ok(await (await api()).from('lk_doku').select('id').eq('unit', U().id).eq('doc', room.split(':').pop()).eq('id', 'head')).length) return;
    if (S.e?.id !== x.id || opt.offen?.()) { gesehen = null; return; }
    const e = ED().neuerEinsatz(x.id, opt.info(), {});
    ED().uebernimm(e, diary(x.id));
    if (x.closed) { e.status = 'abgeschlossen'; e.ende = x.closed; e.mit = true; e.ohneInhalt = true; }
    await ED().Repo.saveEinsatz(e); jetzt(e.id);
  } catch (err) { gesehen = null; console.warn('Gemeinsame Doku', err); }
}
async function laufender() {
  if (!S.e || !darf() || istLage(S.e)) return;   // Lagekarte aus einem Archiv: darf auf dem Server nichts neu anlegen
  const id = S.e.id, e = (await ED().Repo.einsaetze()).find(x => x.lk === id && !x.locked);
  if (e && !(e.fertig && e.status !== 'offen')) anstossen(e.id); else if (!e) anlegen();
}
export async function initDoku(o) {
  opt = o;
  if (!window.ED) await import('../doku/js/core.js');
  let t = null; const bald = () => { clearTimeout(t); t = setTimeout(laufender, 1500); };
  onChange(bald); window.addEventListener('lk:doku', bald);
  window.addEventListener('lk:unitok', () => setTimeout(alle, 3000)); window.addEventListener('online', () => setTimeout(alle, 3000));
  setInterval(() => { if (document.visibilityState === 'visible') bald(); }, 20000);
  setInterval(() => { if (document.visibilityState === 'visible') alle(); }, 300000);
}
