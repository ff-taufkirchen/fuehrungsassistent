import { uid, toast, sheetLock } from './util.js';
import { logStand, logUnterschied } from './logfile.js';

const IDX = 'lk:index', PRE = 'lk:e:', PREFS = 'lk:prefs';
export const NOTES = 'lk:pn:';   // Notizen im Feuerwehrplan je Einsatz (plannotizen.js), verschwinden mit dem Einsatzende

export function blankFloor(name) { return { id: uid(), name, walls: [], openings: [], items: [], sketch: [] }; }

export function listEinsaetze() {
  try { return JSON.parse(localStorage.getItem(IDX)) || []; } catch { return []; }
}
function writeIndex(list) { localStorage.setItem(IDX, JSON.stringify(list)); }

export function loadEinsatz(id) {
  try { return migrate(JSON.parse(localStorage.getItem(PRE + id))); } catch { return null; }
}
function migrate(e) {
  if (!e) return e;
  e.map ||= { center: null, zoom: null, base: 'hybrid', objects: [] };
  e.log ||= [];
  e.floors ||= [blankFloor('EG')];
  e.forces ||= []; e.sections ||= []; e.el ||= {};
  return e;
}
// Einsätze, deren letzter Stand nicht gespeichert werden konnte (Speicher voll)
export const unsaved = new Set();
let warnT = null;
// Verzögert, weil alert() die Seite anhält: Vorher soll z. B. ein FE2-Alarm noch für andere Tablets freigegeben werden
function warnFull() {
  clearTimeout(warnT);
  warnT = setTimeout(() => alert('Speichern fehlgeschlagen – Speicher voll? Bitte alte Einsätze exportieren und löschen.'), 1500);
}
// quiet: ohne Meldung (der Aufrufer meldet selbst)
export function saveEinsatz(e, quiet = false) {
  e.updated = Date.now();
  try {
    localStorage.setItem(PRE + e.id, JSON.stringify(e));
  } catch (err) {
    unsaved.add(e.id);
    if (!quiet) warnFull();
    throw err;
  }
  unsaved.delete(e.id);
  if (e.closed) localStorage.removeItem(NOTES + e.id);
  const list = listEinsaetze().filter(x => x.id !== e.id);
  list.unshift({ id: e.id, title: e.title, ort: e.ort, created: e.created, updated: e.updated, closed: e.closed || null, level: e.level || 'gross', ...(e.ueb ? { ueb: true } : {}) });
  writeIndex(list);
}
// Was auf die Startseite gehört: offen, für die Einheit nicht vorbei und zuletzt vor höchstens 12 Stunden bearbeitet.
// Viele alte Einsätze wurden nie förmlich abgeschlossen, sie stehen unter „Frühere Einsätze“. vorbei(Raum): siehe unit.js
// Maßgeblich sind Einträge in Tagebuch und Logfile: x.updated ändert sich schon beim bloßen Ansehen
const FRISCH = 12 * 3600e3, stand = {};
function heimStand(x) {
  const e = loadEinsatz(x.id); let t = Math.max(e?.created || 0, e?.auf || 0, e?.geladen || 0);
  for (const l of e?.log || []) if (l.t > t && l.t <= x.updated) t = l.t;
  return { u: x.updated, t, room: e?.sync?.room || null };
}
export function heimEinsaetze(vorbei = () => false, now = Date.now()) {
  return listEinsaetze().filter(x => {
    if (x.closed || now - x.updated > FRISCH) return false;
    if (stand[x.id]?.u !== x.updated) stand[x.id] = heimStand(x);
    return now - stand[x.id].t <= FRISCH && !vorbei(stand[x.id].room);
  });
}
export function deleteEinsatz(id) {
  localStorage.removeItem(PRE + id); localStorage.removeItem('lk:sync:' + id); localStorage.removeItem(NOTES + id);
  writeIndex(listEinsaetze().filter(x => x.id !== id));
}
// Leerer Einsatz, noch nicht gespeichert
export function blankEinsatz({ title, ort = '', stichwort = '', level = 'karte' }) {
  const now = Date.now();
  return {
    v: 1, id: uid(), title: title || 'Einsatz ' + new Date(now).toLocaleString('de-DE'),
    ort, stichwort, created: now, updated: now, level,
    map: { center: null, zoom: null, base: 'hybrid', objects: [] },
    log: [{ id: uid(), t: now, text: 'Einsatz angelegt' + (stichwort ? ' – ' + stichwort : '') }],
    floors: [blankFloor('EG')],
    forces: [], sections: [], el: {},
  };
}
export function createEinsatz(opt) {
  const e = blankEinsatz(opt);
  saveEinsatz(e);
  return e;
}
export function importEinsatz(obj) {
  if (!obj || !obj.map || !obj.floors) throw new Error('Keine gültige Lagekarten-Datei');
  const exists = loadEinsatz(obj.id);
  if (exists) obj.id = uid();
  obj.geladen = Date.now();   // gehört damit wieder auf die Startseite
  saveEinsatz(migrate(obj));
  return obj;
}

// ---------- aktueller Einsatz + Undo ----------
export const S = { e: null, view: null, undo: [], redo: [], listeners: new Set() };   // view: angezeigte Aufzeichnung (nur Ansicht)

// Stand, mit dem das Logfile (logfile.js) die nächste Änderung vergleicht. Nach Änderungen von anderen Tablets neu setzen,
// damit jede Änderung nur auf dem Tablet ins Logfile kommt, auf dem sie gemacht wurde.
let logAlt = null;
export const logNeu = () => { logAlt = S.e ? logStand(S.e) : null; };
export function setCurrent(e) { S.e = e; S.undo = []; S.redo = []; logNeu(); emit(); }
export function onChange(fn) { S.listeners.add(fn); }
export function emit() { for (const fn of S.listeners) fn(); }

// Abgeschlossene Einsätze sind nur noch lesbar. Alle Änderungen laufen über commit(), persist(), undo() und redo();
// diese vier lassen dann nichts mehr durch. Zeichnen, Ziehen und Dialoge fragen zusätzlich selbst nach.
export const locked = () => !!S.e?.closed;
sheetLock.on = locked;
// Für Bedienelemente: Hinweis zeigen, true = nichts tun
export function refuse() {
  if (locked()) toast('Der Einsatz ist abgeschlossen und kann nur noch angesehen werden', 3500);
  return locked();
}
// Offenen Einsatz abschließen (letzte erlaubte Änderung)
export function closeCurrent(text = 'Einsatz abgeschlossen') {
  if (!S.e || locked()) return;
  commit(e => { e.closed = Math.max(Date.now(), (e.auf || 0) + 1); e.log.push({ id: uid(), t: e.closed, text }); });
}
// Wieder öffnen (nur Admin, siehe app.js). e.auf: Zeitpunkt; ein Abschluss gilt nur, wenn er jünger ist als das letzte Öffnen
export function reopenCurrent(text) {
  if (!locked()) return;
  S.e.auf = Math.max(Date.now(), S.e.closed + 1); delete S.e.closed;
  S.undo = []; S.redo = [];   // nicht hinter das Öffnen zurück
  commit(e => e.log.push({ id: uid(), t: Date.now(), text }));
}
// Für die Einheit abgeschlossen oder beendet, auch wenn der Einsatz hier nicht offen ist. rooms: Raum → Zeitpunkt (true = gerade eben)
export function closeByRoom(rooms) {
  for (const x of listEinsaetze()) {
    if (x.closed) continue;
    const cur = S.e?.id === x.id, e = cur ? S.e : loadEinsatz(x.id), t = e && !e.closed && rooms[e.sync?.room], auf = e?.auf || 0;
    if (!t || (t !== true && t <= auf)) continue;
    e.closed = t === true ? Math.max(Date.now(), auf + 1) : t;
    try { saveEinsatz(e, true); } catch { /* Speicher voll: gilt trotzdem, solange der Einsatz offen ist */ }
    if (cur) emit(); else window.dispatchEvent(new Event('lk:heim'));
  }
}

// Gemeinsame Einsätze, die auf diesem Gerät noch offen, aber nicht auf dem Bildschirm sind: { id, room, auf, abgeglichen }
export const offeneGemeinsame = unit => listEinsaetze().filter(x => !x.closed && x.id !== S.e?.id).map(x => loadEinsatz(x.id)).filter(e => e?.sync?.room?.startsWith(unit + ':'))
  .map(e => ({ id: e.id, room: e.sync.room, auf: e.auf || 0, abgeglichen: /"meta":/.test(localStorage.getItem('lk:sync:' + e.id) || ''), stand: e.updated }));

export function snapshot() {
  if (locked()) return;
  S.undo.push(JSON.stringify(S.e));
  if (S.undo.length > 80) S.undo.shift();
  S.redo = [];
}
// objText: Bezeichnung eines Kartenzeichens, wer: Name dieses Tablets (beide fürs Logfile)
export const hooks = { afterPersist: null, reconcile: null, stempel: null, objText: null, wer: null };
function store() {
  if (logAlt && S.e.id === logAlt.eid) logUnterschied(S.e, logAlt, hooks);
  saveEinsatz(S.e); logNeu(); hooks.afterPersist?.();
}
export function persist() { if (!locked()) store(); }
export function commit(fn) { if (refuse()) return; snapshot(); fn(S.e); hooks.reconcile?.(S.e); store(); emit(); }
// Tagebuch und Logfile gehören nicht zu Rückgängig/Wiederholen: Das Logfile hält auch das Zurücknehmen fest
function keepLog(now, back, text) {
  // Zurückgenommener Einsatzleiter: seine Tagebuchzeile verschwindet mit, damit nicht der falsche ab Einsatzbeginn dasteht
  const vorher = new Set(back.log.map(l => l.id)), z = now.log.filter(l => l.el !== undefined).pop();
  const weg = z && !vorher.has(z.id) && z.el === (now.el?.leiter || '').trim() && z.el !== (back.el?.leiter || '').trim();
  back.log = [...(weg ? now.log.filter(l => l !== z) : now.log), { id: uid(), t: Date.now(), text }];
  return back;
}
export function undo() {
  if (locked() || !S.undo.length) return false;
  S.redo.push(JSON.stringify(S.e)); S.e = keepLog(S.e, JSON.parse(S.undo.pop()), 'Rückgängig: letzten Schritt zurückgenommen'); persist(); emit(); return true;
}
export function redo() {
  if (locked() || !S.redo.length) return false;
  S.undo.push(JSON.stringify(S.e)); S.e = keepLog(S.e, JSON.parse(S.redo.pop()), 'Wiederholt: zurückgenommener Schritt gilt wieder'); persist(); emit(); return true;
}

// ---------- Einstellungen ----------
export const prefs = Object.assign(
  { penOnly: false, showTimes: true, showLabels: true, color: '#c8102e', symSize: 'm', dims: true, ghost: true, lastCat: 'fzg', recMin: 15 },
  (() => { try { return JSON.parse(localStorage.getItem(PREFS)) || {}; } catch { return {}; } })(),
);
export function savePrefs() { localStorage.setItem(PREFS, JSON.stringify(prefs)); }
