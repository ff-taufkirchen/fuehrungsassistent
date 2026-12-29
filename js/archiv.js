// Archivdatei eines abgeschlossenen Einsatzes (.faarchiv): Dateiformat und die Archive, die auf diesem Gerät geöffnet wurden.
// Erstellt und geprüft wird sie in der Berichtsverwaltung (berichte/js/archiv.js). Ein geöffnetes Archiv ist nur lesbar,
// liegt nur auf diesem Gerät und wird nicht abgeglichen.
//
// Aufbau: Kennung (8 Zeichen) · Länge + Kopf (JSON, unverschlüsselt) · Länge + Verzeichnis · Teile (Fotos, Kartenbilder, Lagekarte).
// Verzeichnis und Teile sind einzeln mit einem eigenen Schlüssel je Datei verschlüsselt (AES-GCM), damit auch große Einsätze in den
// Speicher eines iPads passen. Diesen Schlüssel enthält der Kopf zweimal: mit dem Einheitsschlüssel (öffnet ohne Nachfrage) und mit
// dem Archivpasswort (öffnet auch dann noch, wenn es den Einheitsschlüssel nicht mehr gibt).
import { listEinsaetze, loadEinsatz, saveEinsatz, deleteEinsatz } from './state.js';
import { exportSnaps, importSnaps, deleteSnaps } from './record.js';
import * as E2E from './e2e.js';

export const ENDUNG = '.faarchiv', VOR = 'archiv:', MIN_PW = 10;   // VOR: Kennung eines Archivs in der Berichtsverwaltung
const MAGIC = 'FAARCH01', RUNDEN = 600000, LK = 'ar-';              // LK: Vorsilbe der Lagekarte aus einem Archiv
const enc = new TextEncoder(), dec = new TextDecoder();
const rnd = n => crypto.getRandomValues(new Uint8Array(n));
const b64 = u8 => btoa(String.fromCharCode(...u8)), unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const aes = (raw, use) => crypto.subtle.importKey('raw', raw, 'AES-GCM', false, use);

export const istArchiv = id => String(id || '').startsWith(VOR);
export const istLage = e => String(e?.id || '').startsWith(LK);
export const docVon = e => e.id.slice(LK.length);

// ---------------------------------------------------------------- Dateiformat
async function zu(key, name, u8) {
  const iv = rnd(12), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(name) }, key, u8)), out = new Uint8Array(12 + c.length);
  out.set(iv); out.set(c, 12); return out;
}
// name geht in die Prüfung ein: Vertauschte Teile fallen auf
async function auf(key, name, buf) {
  const u8 = new Uint8Array(buf);
  try { return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u8.subarray(0, 12), additionalData: enc.encode(name) }, key, u8.subarray(12))); }
  catch { throw new Error('Die Archivdatei ist beschädigt oder unvollständig'); }
}
async function pwKey(pw, salt, runden) {
  const base = await crypto.subtle.importKey('raw', enc.encode(pw.trim().normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: runden }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
const zahl = n => { const b = new Uint8Array(4); new DataView(b.buffer).setUint32(0, n); return b; };

// inhalt: Verzeichnis ohne „teile“. teile: [Name, async () => Uint8Array], werden nacheinander geholt
export async function packen(inhalt, teile, pw, prog = () => {}) {
  const raw = rnd(32), key = await aes(raw, ['encrypt']), fertig = [], liste = [];
  for (const [name, hole] of teile) {
    prog(liste.length, teile.length);
    const t = await zu(key, name, await hole()); liste.push([name, t.length]); fertig.push(new Blob([t]));
  }
  const salt = rnd(16), kopf = enc.encode(JSON.stringify({ v: 1, at: inhalt.at, einheit: b64(await E2E.sealBytes(raw)), pw: { salt: b64(salt), runden: RUNDEN, k: b64(await zu(await pwKey(pw, salt, RUNDEN), 'pw', raw)) } }));
  const verz = await zu(key, 'verzeichnis', enc.encode(JSON.stringify({ ...inhalt, teile: liste })));
  return new Blob([MAGIC, zahl(kopf.length), kopf, zahl(verz.length), verz, ...fertig], { type: 'application/octet-stream' });
}
const stueck = async (file, von, n) => { const b = await file.slice(von, von + n).arrayBuffer(); if (b.byteLength !== n) throw new Error('Die Archivdatei ist unvollständig'); return b; };
export const istDatei = async file => file.size > 16 && dec.decode(await file.slice(0, 8).arrayBuffer()) === MAGIC;

async function kopfLesen(file) {
  if (!await istDatei(file)) throw new Error('Das ist keine Archivdatei');
  const n = new DataView(await stueck(file, 8, 4)).getUint32(0);
  if (n > 65536) throw new Error('Die Archivdatei ist beschädigt');
  const kopf = JSON.parse(dec.decode(await stueck(file, 12, n)));
  if (kopf.v !== 1) throw new Error('Diese Archivdatei stammt aus einer neueren Version. Bitte die App aktualisieren');
  return { kopf, ab: 12 + n };
}
const mitPw = async (kopf, pw) => { try { return await auf(await pwKey(pw, unb64(kopf.pw.salt), kopf.pw.runden), 'pw', unb64(kopf.pw.k)); } catch { return null; } };
export async function passt(file, pw) { return !!await mitPw((await kopfLesen(file)).kopf, pw); }

// Datei öffnen: { verz, verzRoh, key, roh(name), teil(name) }. fragePw(falsch): Archivpasswort erfragen, null = abgebrochen.
// Ergibt null, wenn abgebrochen wurde
export async function oeffnen(file, fragePw) {
  const { kopf, ab } = await kopfLesen(file);
  let raw = null;
  if (E2E.hasKey()) raw = await E2E.openBytes(unb64(kopf.einheit)).catch(() => null);
  for (let falsch = false; !raw; falsch = true) { const pw = await fragePw(falsch); if (pw === null) return null; raw = pw && await mitPw(kopf, pw); }
  const key = await aes(raw, ['decrypt']), n = new DataView(await stueck(file, ab, 4)).getUint32(0), verzRoh = await stueck(file, ab + 4, n);
  const verz = JSON.parse(dec.decode(await auf(key, 'verzeichnis', verzRoh)));
  if (!/^[\w-]{1,80}$/.test(verz.doc) || !Array.isArray(verz.rows)) throw new Error('Die Archivdatei ist beschädigt');
  const wo = new Map(); let p = ab + 4 + n;
  for (const [name, len] of verz.teile) { wo.set(name, [p, len]); p += len; }
  if (p !== file.size) throw new Error('Die Archivdatei ist unvollständig');
  const roh = name => stueck(file, ...wo.get(name));
  return { verz, verzRoh, key, roh, teil: async name => auf(key, name, await roh(name)) };
}

// ---------------------------------------------------------------- Archive auf diesem Gerät (bleiben auch hier verschlüsselt)
let dbp = null;
const db = () => (dbp ||= new Promise((res, rej) => {
  const r = indexedDB.open('lk-archiv', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('archive', { keyPath: 'id' }); r.result.createObjectStore('teile'); };
  r.onsuccess = () => res(r.result); r.onerror = () => { dbp = null; rej(r.error); };
}));
async function tx(store, mode, fn, name = 'lk-archiv') {
  const d = await (name === 'lk-archiv' ? db() : afsDb());
  return new Promise((res, rej) => { const t = d.transaction(store, mode), r = fn(t.objectStore(store)); t.oncomplete = () => res(r?.result); t.onerror = t.onabort = () => rej(t.error || new Error('Speicher voll')); });
}
const bereich = doc => IDBKeyRange.bound(doc + '|', doc + '|\uffff');
const eintrag = doc => tx('archive', 'readonly', s => s.get(doc));
const verzeichnis = async r => JSON.parse(dec.decode(await auf(r.key, 'verzeichnis', r.verz)));

// Datei auf dieses Gerät übernehmen, ergibt die Kennung für die Berichtsverwaltung (null = abgebrochen)
export async function importieren(file, fragePw, prog = () => {}) {
  const a = await oeffnen(file, fragePw); if (!a) return null;
  const doc = a.verz.doc; let n = 0;
  // Zuerst alles prüfen: Eine beschädigte Datei darf ein schon geöffnetes Archiv nicht ersetzen
  for (const [name] of a.verz.teile) { prog(n++, a.verz.teile.length * 2); await a.teil(name); }
  await entfernen(doc);
  try {
    for (const [name] of a.verz.teile) { prog(n++, a.verz.teile.length * 2); const b = await a.roh(name); await tx('teile', 'readwrite', s => s.put(b, doc + '|' + name)); }
    await tx('archive', 'readwrite', s => s.put({ id: doc, key: a.key, verz: a.verzRoh }));
  } catch (err) {
    await entfernen(doc).catch(() => {});
    throw /quota|voll/i.test(err?.name + err?.message) ? new Error('Auf diesem Gerät ist zu wenig Speicher frei') : err;
  }
  return VOR + doc;
}
export async function liste() {
  const out = [];
  for (const r of await tx('archive', 'readonly', s => s.getAll())) try { out.push(await verzeichnis(r)); } catch (err) { console.warn('Archiv', r.id, err); }
  return out;
}
const ohne = id => id.slice(VOR.length);
export async function holen(id) { const r = await eintrag(ohne(id)); return r ? verzeichnis(r) : null; }
export async function teil(id, name) {
  const doc = ohne(id), r = await eintrag(doc), b = r && await tx('teile', 'readonly', s => s.get(doc + '|' + name));
  if (!b) throw new Error('Ist im Archiv nicht enthalten');
  return auf(r.key, name, b);
}
export async function entfernen(doc) {
  if (istArchiv(doc)) doc = ohne(doc);
  await tx('archive', 'readwrite', s => s.delete(doc)); await tx('teile', 'readwrite', s => s.delete(bereich(doc)));
  const e = loadEinsatz(LK + doc); if (!e) return;
  const fremd = new Set(listEinsaetze().filter(x => x.id !== e.id).flatMap(x => afsFotos(loadEinsatz(x.id))));
  for (const f of afsFotos(e)) if (!fremd.has(f)) await tx('p', 'readwrite', s => s.delete(f), 'afs').catch(() => {});
  deleteEinsatz(e.id); await deleteSnaps(e.id);
}
// Abgemeldet oder gesperrt: Archive verschwinden wie die Feuerwehrpläne vom Gerät, die Dateien selbst bleiben
globalThis.addEventListener?.('lk:unitlost', async () => { try { for (const id of await tx('archive', 'readonly', s => s.getAllKeys())) await entfernen(id); } catch (err) { console.warn('Archive', err); } });

// ---------------------------------------------------------------- Lagekarte im Archiv
// Fotos der Kurzberichte einer AFS-Lage liegen in einem eigenen Speicher (js/afs.js)
let afsP = null;
const afsDb = () => (afsP ||= new Promise((res, rej) => {
  const r = indexedDB.open('lagekarte-afs', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('p'); r.result.createObjectStore('out'); };
  r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
}));
const afsFotos = e => (e?.jobs || []).flatMap(j => j.report?.photos || []);
export const ohneAbgleich = e => { const { sync: _s, ...r } = e; return r; };

// Die Lagekarte zu einem Einsatz der gemeinsamen Doku, wie sie auf diesem Gerät liegt: { e, snaps, afs } oder null.
// lk: Kennung der Lagekarte, falls die Doku dieses Geräts sie kennt
export const lageFinden = (doc, lk) => listEinsaetze().filter(x => !istLage(x)).map(x => loadEinsatz(x.id)).find(x => x && (x.id === lk || (x.sync?.room ? x.sync.room.split(':').pop() === doc : 'e-' + x.id === doc))) || null;
export async function lageHier(doc, lk) {
  const e = lageFinden(doc, lk);
  if (!e) return null;
  const afs = {};
  for (const id of afsFotos(e)) { const f = await tx('p', 'readonly', s => s.get(id), 'afs').catch(() => null); if (f) afs[id] = f; }
  return { e: ohneAbgleich(e), snaps: await exportSnaps(e.id), afs };
}
// Lagekarte eines geöffneten Archivs für den Führungsassistenten bereitlegen, ergibt deren Kennung
export async function lageOeffnen(id) {
  const doc = ohne(id), da = loadEinsatz(LK + doc); if (da) return da.id;
  const { e, snaps, afs } = JSON.parse(dec.decode(await teil(id, 'karte')));
  if (!e?.map || !e.floors) throw new Error('Die Lagekarte im Archiv ist nicht lesbar');
  const kopf = (await holen(id)).rows.find(r => r.id === 'head')?.data;
  const neu = { ...ohneAbgleich(e), id: LK + doc, closed: e.closed || kopf?.ende || e.updated || Date.now() };
  for (const [k, v] of Object.entries(afs || {})) await tx('p', 'readwrite', s => s.put(v, k), 'afs');
  await importSnaps(neu.id, snaps);
  try { saveEinsatz(neu, true); } catch { deleteEinsatz(neu.id); await deleteSnaps(neu.id); throw new Error('Auf diesem Gerät ist zu wenig Speicher für die Lagekarte frei. Bitte alte Einsätze löschen'); }
  return neu.id;
}
