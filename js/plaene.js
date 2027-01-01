// Feuerwehrpläne: Objektbibliothek der Einheit (PDF nach DIN 14095 oder Bilder), offline in IndexedDB.
// Betrachter mit Zoom, FwP-Zeichen auf der Lagekarte, Objektkarte beim Einsatz an genau dieser Adresse, Übersichtsplan als Kartenbild.
// Zentral (v100): Ist das Gerät mit einer Einheit verbunden, liegen die Pläne Ende-zu-Ende-verschlüsselt in Supabase
// (Objektdaten in lk_plans, PDF im Storage-Bucket lk-plans) und jedes Gerät hält eine Offline-Kopie.
// Anlegen, ändern, löschen und einmessen geht nur in der Verwaltung (verwaltung/), dort Admins und Führungskräfte mit
// Personenkonto. Der Führungsassistent zeigt die Pläne nur an.
// Gäste und Gerätekonten mit „Pläne offline“ aus bekommen nur
// den Plan des laufenden Einsatzes (vom Einsatz freigegeben, nach Einsatzende gelöscht).
import { S, commit, prefs, savePrefs, onChange } from './state.js';
import { $, uid, esc, sheet, toast, confirmDlg, shareOrDownload, fmtDate, fmtDateTime } from './util.js';
import { attachGestures } from './gestures.js';
import { api, configured } from './sync.js';
import * as E2E from './e2e.js';
import { BASES } from './karten.js';
import { distM, planForEinsatz, fillNr } from './planort.js';
import { ICON } from './icons.js';
import { notesEinsatz, loadNotes, saveNotes, sweepNotes, strokePath, hitsStroke } from './plannotizen.js';

const DB = 'lagekarte-plaene', ST = 'plans', NEAR_M = 300;
let dbp = null, cache = null;
const changed = () => window.dispatchEvent(new CustomEvent('lk:plans'));

function db() {
  return dbp ||= new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(ST, { keyPath: 'id' });
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function tx(mode, fn) {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction(ST, mode), req = fn(t.objectStore(ST));
    t.oncomplete = () => res(req?.result);
    t.onerror = t.onabort = () => rej(t.error || new Error('Speichern auf dem Gerät fehlgeschlagen (Speicher voll?)'));
  });
}
export async function loadPlans() {
  try {
    cache = ((await tx('readonly', s => s.getAll())) || []);
    // ältere Einträge: Doppelpunkte/getrennte Umlaute aus dem PDF in der Anzeige bereinigen (gespeichert wird beim nächsten „Daten“ › Speichern)
    for (const p of cache) { p.name = cleanText(p.name) || p.name; if (p.adresse) p.adresse = cleanText(p.adresse); fillNr(p); }
    // nach Plan-Nummer, Pläne ohne Nummer dahinter nach Name
    cache.sort((a, b) => !a.nr - !b.nr || a.nr.localeCompare(b.nr, 'de', { numeric: true }) || a.name.localeCompare(b.name, 'de'));
  }
  catch { cache = []; }
  // Pläne einer Einheit, mit der dieses Gerät nicht (mehr) verbunden ist, sofort löschen
  const gone = cache.filter(p => p.cloud && p.unit !== unitId());
  if (gone.length) { for (const p of gone) await dropLocal(p.id); cache = cache.filter(p => !gone.includes(p)); }
  changed();
  return cache;
}
export const plans = () => cache || [];
// iOS/Safari kann eine Datei (Blob), die aus IndexedDB gelesen wurde, nicht erneut speichern (Transaktion bricht ohne
// Fehlertext ab). Deshalb vor jedem Speichern eine frische Kopie der Datei anlegen.
async function putPlan(rec) {
  if (rec.file) rec = { ...rec, file: new Blob([await rec.file.arrayBuffer()], { type: rec.file.type || 'application/pdf' }) };
  await tx('readwrite', s => s.put(rec));
}
async function savePlan(p) { await putPlan(p); docs.delete(p.id); await loadPlans(); }
async function deletePlan(id) { await tx('readwrite', s => s.delete(id)); await loadPlans(); }
async function dropLocal(id) { try { await tx('readwrite', s => s.delete(id)); } catch {} docs.delete(id); }
loadPlans();

// ---------------------------------------------------------------- Zentral in der Einheit (Supabase, Ende-zu-Ende-verschlüsselt)
const BUCKET = 'lk-plans', LOCAL_ONLY = ['file', 'cloud', 'unit', 'pending', 'u', 'synced'];
const unitId = () => prefs.unit?.id || null;
// Mit einer Einheit verbunden (Gast oder Mitglied) und Schlüssel vorhanden
export const cloudOn = () => !!(unitId() && configured() && prefs.unit?.ek);
// Rechte dieses Geräts (vom Server, offline zuletzt bekannter Stand): edit = hochladen/ändern/löschen, all = alle Pläne offline
const rights = () => (prefs.planRights?.unit === unitId() && prefs.planRights) || { edit: false, all: false };
// Ohne Einheit bleibt alles wie bisher (Pläne nur auf diesem Gerät)
let manage = false;
export const enableManage = () => { manage = true; };   // ruft nur die Verwaltung auf
export const canEdit = () => manage && (!cloudOn() || !!rights().edit);
export const planSyncInfo = () => ({ on: cloudOn(), ...rights(), at: prefs.planSyncAt?.unit === unitId() ? prefs.planSyncAt.t : 0, busy: !!syncing, err: syncErr });
const path = id => `${unitId()}/${id}`;
const metaOf = p => { const m = {}; for (const k in p) if (!LOCAL_ONLY.includes(k)) m[k] = p[k]; return m; };
let syncing = null, syncErr = '', again = false;
const planErr = {};   // letzter Upload-Fehler je Plan (wird am Plan angezeigt)
const errText = err => !err ? 'Unbekannter Fehler (keine Meldung vom Gerät)' : typeof err === 'string' ? err
  : String(err.message || '').trim() ? (err.name && err.name !== 'Error' && !String(err.message).includes(err.name) ? err.name + ': ' : '') + err.message
  : err.name ? err.name : 'Unbekannter Fehler';

export function syncPlans() {
  if (syncing) { again = true; return syncing; }
  syncing = doSync().catch(err => { syncErr = errText(err); }).finally(() => {
    syncing = null; changed();
    if (again) { again = false; syncPlans(); }
  });
  changed();
  return syncing;
}
async function doSync() {
  if (!cloudOn() || navigator.onLine === false) return;
  const sb = await api(), unit = unitId();
  const { data: r, error: e0 } = await sb.rpc('lk_plan_rights', { p_unit: unit });
  if (e0) { syncErr = /lk_plan|does not exist|could not find/i.test(e0.message) ? 'Das SQL der App ist noch nicht aktuell (Feuerwehrpläne)' : e0.message; return; }
  if (!r?.ok) return;   // (noch) kein Zugriff, z. B. Gast wartet auf Freigabe
  prefs.planRights = { unit, edit: !!r.edit, all: !!r.all }; savePrefs();
  if (r.edit) await pushPending(sb);
  const { data: rows, error } = await sb.from('lk_plans').select('id,u,deleted').eq('unit', unit);
  if (error) { syncErr = errText(error); return; }
  const local = new Map(plans().map(p => [p.id, p])), seen = new Set();
  let n = 0;
  for (const row of rows) {
    seen.add(row.id);
    const l = local.get(row.id);
    if (row.deleted) { if (l?.cloud) { await dropLocal(row.id); n++; } continue; }
    if (l?.pending) continue;                       // eigene Änderung wartet noch auf das Hochladen
    if (l?.cloud && l.unit === unit && l.u >= row.u) continue;
    await fetchPlan(sb, row.id, l); n++;
  }
  // nicht mehr sichtbar (gelöscht, Freigabe für den Einsatz beendet, „Pläne offline“ aus): vom Gerät löschen
  for (const l of local.values()) if (l.cloud && !l.pending && !seen.has(l.id)) { await dropLocal(l.id); n++; }
  syncErr = '';
  prefs.planSyncAt = { unit, t: Date.now() }; savePrefs();
  if (n) { await loadPlans(); if (r.all) navigator.storage?.persist?.().catch(() => {}); }
}
async function fetchPlan(sb, id, old) {
  const { data, error } = await sb.from('lk_plans').select('meta,u').eq('unit', unitId()).eq('id', id);
  if (error || !data?.[0]?.meta) return;
  const meta = await E2E.open(data[0].meta);
  let file = old?.cloud && old.fv === meta.fv ? old.file : null;   // nur Objektdaten geändert: PDF nicht neu laden
  if (!file) {
    const { data: blob, error: e2 } = await sb.storage.from(BUCKET).download(path(id));
    if (e2 || !blob) throw new Error(`Plan „${meta.name}“ konnte nicht geladen werden`);
    file = new Blob([await E2E.openBytes(new Uint8Array(await blob.arrayBuffer()))], { type: meta.type || 'application/pdf' });
  }
  await putPlan({ ...meta, id, file, cloud: true, unit: unitId(), u: data[0].u });
  docs.delete(id);
}
// Eigene neue/geänderte Pläne hochladen (auch nachträglich, wenn das Gerät beim Speichern offline war)
async function pushPending(sb) {
  const dels = (prefs.planDel || []).filter(d => d.unit === unitId());
  for (const d of dels) {
    const { error } = await sb.from('lk_plans').upsert([{ unit: d.unit, id: d.id, meta: null, size: 0, u: Date.now(), deleted: true, by_name: who() }]);
    if (error) throw new Error('Löschen fehlgeschlagen: ' + error.message);
    await sb.storage.from(BUCKET).remove([`${d.unit}/${d.id}`]).catch(() => {});
    prefs.planDel = (prefs.planDel || []).filter(x => x.id !== d.id); savePrefs();
  }
  const up = plans().filter(x => x.pending && x.pending !== 'hold');   // 'hold' (bis v120): am Tablet angelegt, Objektdaten nie bestätigt
  // jeden Plan einzeln: ein fehlerhafter Plan hält die anderen nicht auf
  const bad = [];
  for (const p of up) {
    try { await upload(sb, p); delete planErr[p.id]; }
    catch (err) { planErr[p.id] = errText(err); bad.push(`„${p.name}“: ${planErr[p.id]}`); }
  }
  if (up.length) await loadPlans();
  if (bad.length) throw new Error(`Upload fehlgeschlagen – ${bad.join('; ')}`);   // Zwischenspeicher auf den hochgeladenen Stand bringen
}
const who = () => prefs.unit?.accName || prefs.devName || '';
async function upload(sb, p) {
  const u = Date.now();
  if (p.pending === 'all' || !p.fv) {
    p.fv = u;
    const enc = await E2E.sealBytes(new Uint8Array(await p.file.arrayBuffer()));
    const { error } = await sb.storage.from(BUCKET).upload(path(p.id), new Blob([enc], { type: 'application/octet-stream' }), { upsert: true, contentType: 'application/octet-stream', cacheControl: '0' });
    if (error) throw new Error(`Plan „${p.name}“ konnte nicht hochgeladen werden: ${error.message}`);
  }
  const meta = await E2E.seal({ ...metaOf(p), type: p.file?.type || 'application/pdf', by: who() });
  const row = { unit: unitId(), id: p.id, meta, size: p.size || 0, u, deleted: false, by_name: who() };
  const { error } = await sb.from('lk_plans').upsert([row]);
  if (error) throw new Error(`Plan „${p.name}“ konnte nicht gespeichert werden: ${error.message}`);
  const rec = { ...p, cloud: true, unit: unitId(), u };
  delete rec.pending;
  await putPlan(rec);
}
// Änderung merken und hochladen (offline: beim nächsten Abgleich)
async function savePlanShared(p, what) {
  if (cloudOn() && p.pending === 'hold') { p.pending = 'all'; p.unit = unitId(); }
  else if (cloudOn() && rights().edit) { p.pending = p.pending === 'all' ? 'all' : what; p.unit = unitId(); }
  await savePlan(p);
  if (p.pending) syncPlans().then(() => { if (syncErr) toast(syncErr + ' – wird später erneut versucht', 5000); });
}
async function deletePlanShared(p) {
  if (p.cloud && p.unit === unitId()) { prefs.planDel = [...(prefs.planDel || []), { unit: p.unit, id: p.id }]; savePrefs(); }
  await deletePlan(p.id);
  if (p.cloud) syncPlans().then(() => { if (syncErr) toast(syncErr + ' – Löschen wird später erneut versucht', 5000); });
}
// Bisher nur auf diesem Gerät gespeicherte Pläne für die ganze Einheit hochladen
async function uploadLocal() {
  const list = plans().filter(p => !p.cloud && (!p.pending || p.pending === 'hold'));
  for (const p of list) { p.pending = 'all'; p.unit = unitId(); await putPlan(p); }
  await loadPlans();
  toast(`${list.length} ${list.length === 1 ? 'Plan wird' : 'Pläne werden'} hochgeladen…`, 3000);
  await syncPlans();
  toast(syncErr ? syncErr : 'Pläne sind jetzt auf allen Geräten der Einheit', 5000);
}
// Abgleich: beim Verbinden mit der Einheit, alle 2 Minuten (mit dem Einheits-Abgleich) und beim Öffnen der Bibliothek
window.addEventListener('lk:unitok', () => syncPlans());
window.addEventListener('online', () => syncPlans());
// Zugriff verloren (gesperrt, abgemeldet, Gast-Ende): alle Pläne der Einheit vom Gerät löschen
window.addEventListener('lk:unitlost', async () => {
  const list = plans().filter(p => p.cloud || p.pending);
  for (const p of list) await dropLocal(p.id);
  if (list.length) await loadPlans();
});
// Einsatz für die Einheit beendet: Geräte ohne Offline-Pläne (Gäste, Gerätekonten mit „aus“) löschen auch ohne Netz sofort
window.addEventListener('lk:unit', async () => {
  if (prefs.unitActive?.a || rights().all) return;
  const list = plans().filter(p => p.cloud);
  for (const p of list) await dropLocal(p.id);
  if (list.length) await loadPlans();
  syncPlans();
});

// Plan des laufenden Einsatzes für Gäste freigeben (nur die Plan-Nummer ist für den Server sichtbar, der Inhalt bleibt verschlüsselt)
let shareKey = '', shareT = null;
function shareSoon() { clearTimeout(shareT); shareT = setTimeout(share, 2000); }
async function share() {
  const e = S.e, a = prefs.unitActive?.a;
  if (!e || !cloudOn() || !rights().all || !a || e.sync?.room !== a.room) return;
  const ids = [objPlan(e), gasPlanFor(e)].filter(x => x?.cloud).map(x => x.id); if (!ids.length) return;
  const key = a.room + '|' + ids.join(','); if (key === shareKey) return;
  shareKey = key;
  try {
    const { error } = await (await api()).rpc('lk_plan_share_set', { p_unit: unitId(), p_ids: ids });
    if (error) shareKey = '';
  } catch { shareKey = ''; }
}
onChange(shareSoon);
window.addEventListener('lk:plans', shareSoon);
window.addEventListener('lk:unit', shareSoon);
window.addEventListener('lk:unit', sweepNotes);

// ---------------------------------------------------------------- Geometrie
function einsatzPos(e = S.e) {
  if (e?.ziel) return e.ziel;
  const m = e?.map; if (!m) return null;
  if (m.center) return m.center;
  if (m.image) { const b = m.image.bounds; return [(b[0][0] + b[1][0]) / 2, (b[0][1] + b[1][1]) / 2]; }
  return null;
}
export function nearPlans(e = S.e, r = NEAR_M) {
  const at = einsatzPos(e); if (!at) return [];
  return plans().filter(p => p.ll && !isGas(p) && distM(at, p.ll) <= r).sort((a, b) => distM(at, a.ll) - distM(at, b.ll));
}

// ---------------------------------------------------------------- PDF
let pdfjs = null;
export async function lib() {
  if (!pdfjs) {
    pdfjs = await import('../vendor/pdfjs/pdf.min.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdfjs/pdf.worker.min.mjs', import.meta.url).href;
  }
  return pdfjs;
}
const docs = new Map();
async function openDoc(p) {
  if (docs.has(p.id)) return docs.get(p.id);
  const d = (await lib()).getDocument({ data: new Uint8Array(await p.file.arrayBuffer()), isEvalSupported: false }).promise;
  docs.set(p.id, d);
  return d;
}
async function blobImage(blob) {
  const url = URL.createObjectURL(blob);
  try { return await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; }); }
  finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
}
// Seite als Canvas, längste Seite = maxPx
export async function renderPage(p, n, maxPx) {
  const cv = document.createElement('canvas');
  if (p.kind === 'pdf') {
    const page = await (await openDoc(p)).getPage(n);
    const v0 = page.getViewport({ scale: 1 }), vp = page.getViewport({ scale: maxPx / Math.max(v0.width, v0.height) });
    cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
    const ctx = cv.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
    await page.render({ canvasContext: ctx, viewport: vp }).promise;
  } else {
    const img = await blobImage(p.file), k = Math.min(1, maxPx / Math.max(img.width, img.height));
    cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
  }
  return cv;
}

// ---------------------------------------------------------------- Seite auf den Grundriss legen
// Seite als Bild an floormode.js geben (dort Geschoss und Maßstab wählen)
async function pageToFloor(p, pg, info) {
  let wPt, hPt, m = null, c;
  if (p.kind === 'pdf') {
    const page = await (await openDoc(p)).getPage(pg), vp = page.getViewport({ scale: 1 });
    const txt = (await page.getTextContent()).items.map(i => i.str).join(' ');
    m = txt.match(/(?:M|Maßstab|Massstab)\.?\s*1\s*:\s*(\d{2,4})/i) || txt.match(/\b1\s*:\s*(50|100|200|250|500|1000)\b/);
    [wPt, hPt] = [vp.width, vp.height]; c = await renderPage(p, pg, 2000);
  } else {   // Bild: längste Seite wie A4
    c = await renderPage(p, 1, 2000); const k = 842 / Math.max(c.width, c.height); [wPt, hPt] = [c.width * k, c.height * k];
  }
  window.dispatchEvent(new CustomEvent('lk:floorbg', { detail: { src: c.toDataURL('image/jpeg', 0.72), wPt, hPt, page: pg, scale: m ? +m[1] : null, ...info } }));
}
// Beliebiges PDF oder Bild vom Gerät auf den Grundriss legen. Es kommt nicht in die Feuerwehrpläne; bei mehreren Seiten wird eine gewählt.
export function pickForFloor() {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'application/pdf,.pdf,image/*';
  inp.onchange = () => { if (inp.files[0]) fileToFloor(inp.files[0]); };
  inp.click();
}
async function fileToFloor(f) {
  const kind = f.type === 'application/pdf' || /\.pdf$/i.test(f.name) ? 'pdf' : f.type.startsWith('image/') ? 'img' : null;
  if (!kind) return toast(`${f.name}: nur PDF oder Bild möglich`, 3500);
  const eid = S.e?.id, p = { id: 'datei-' + uid(), kind, file: f }, name = f.name.replace(/\.[^.]+$/, '').replace(/_+/g, ' ');
  const done = async () => { const d = docs.get(p.id); docs.delete(p.id); try { (await d)?.destroy(); } catch {} };
  const lay = async pg => {
    try { if (S.e?.id === eid) await pageToFloor(p, pg, { name: pages > 1 ? `${name} – Seite ${pg}` : name, sheet: name }); }
    catch { toast('Seite konnte nicht übernommen werden', 4000); }
    done();
  };
  let pages = 1;
  toast('Datei wird gelesen…');
  try { if (kind === 'pdf') pages = (await openDoc(p)).numPages; }
  catch (err) { done(); return toast(err?.name === 'PasswordException' ? 'Das PDF ist mit einem Passwort geschützt und kann nicht gelesen werden' : `${f.name} konnte nicht gelesen werden`, 4500); }
  if (S.e?.id !== eid) return done();
  if (pages === 1) return lay(1);
  let picked = false, open = true;
  const body = document.createElement('div'); body.className = 'pdf-pages';
  body.innerHTML = Array.from({ length: pages }, (_, i) => `<button type="button" data-pg="${i + 1}"><span class="pp-img"></span><b>Seite ${i + 1}</b></button>`).join('');
  const sh = sheet({ title: 'Welche Seite?', body, wide: true });
  sh.onClose = () => { open = false; if (!picked) done(); };
  body.addEventListener('click', e => { const b = e.target.closest('[data-pg]'); if (!b || picked) return; picked = true; sh.close(); lay(+b.dataset.pg); });
  for (let i = 1; i <= pages && open; i++) {   // Vorschaubilder nacheinander, damit das iPad nicht ins Stocken kommt
    try { const c = await renderPage(p, i, 360); if (open) body.querySelector(`[data-pg="${i}"] .pp-img`).append(c); } catch { /* Seite bleibt ohne Vorschau wählbar */ }
  }
}

// ---------------------------------------------------------------- Inhalte aus dem PDF lesen (DIN 14095)
const PAGE_KINDS = [[/objektinformation|allgemeine gebäudedaten/i, 'Objektinformation'], [/planersteller|tragende bauteile/i, 'Objektinformation 2'],
  [/übersichtsplan/i, 'Übersichtsplan'], [/geschossplan/i, 'Geschossplan'], [/wasserplan/i, 'Wasserplan'],
  [/umgebungsplan/i, 'Umgebungsplan'], [/sonderplan|detailplan/i, 'Sonderplan']];
const FLOOR_RX = /(kellergeschoss|untergeschoss|erdgeschoss|obergeschoss|dachgeschoss|\b[0-9]\.\s?OG\b|\bEG\b|\bKG\b|\bUG\b|\bDG\b)/i;
// Geschoss aus dem Reiter, auch wenn er umbenannt ist: „Geschossplan 1. OG“ → 1. OG, „EG Halle“ → EG
const floorOf = t => String(t || '').match(/Geschossplan (.+)/)?.[1] || String(t || '').match(FLOOR_RX)?.[0] || '';
// Text aus PDFs säubern: Umlaute als getrenntes Trema („u¨“ oder „¨u“) zusammensetzen, Unicode vereinheitlichen,
// führende Doppelpunkte (Spalte „:“ im Formular) entfernen
const UML = { a: 'ä', o: 'ö', u: 'ü', A: 'Ä', O: 'Ö', U: 'Ü' };
export const cleanText = s => String(s || '').normalize('NFC')
  .replace(/([aouAOU])\s?[\u00A8\u0308]/g, (_, v) => UML[v]).replace(/[\u00A8]\s?([aouAOU])/g, (_, v) => UML[v])
  .replace(/\u00DF\s+(?=e\b|en\b)/g, 'ß').replace(/[\u00A0\s]+/g, ' ').replace(/^[\s:;,.\-–]+/, '').replace(/\s*,\s*:\s*/g, ', ').trim();
// pdf.js liefert Wörter oft in Stücken („Stra“ + „ße“): direkt aneinanderstoßende Stücke einer Zeile zusammenfügen
function mergeItems(raw) {
  const its = raw.filter(i => i.str.trim()).map(i => ({ x: i.transform[4], y: i.transform[5], w: i.width || 0, h: Math.abs(i.transform[3]) || i.height || 10, s: i.str }))
    .sort((a, b) => b.y - a.y || a.x - b.x);
  const out = [];
  for (const i of its) {
    const prev = out[out.length - 1];
    if (prev && Math.abs(prev.y - i.y) <= 1.5 && i.x >= prev.x && i.x - (prev.x + prev.w) < Math.max(0.8, prev.h * 0.12)) {
      prev.s += i.s; prev.w = i.x + i.w - prev.x;
    } else out.push({ ...i });
  }
  return out.map(i => ({ x: i.x, y: i.y, s: cleanText(i.s.replace(/\s+/g, ' ')) || i.s.trim() })).filter(i => i.s);
}
async function extractMeta(p) {
  const out = { titles: [], fields: {} };
  if (p.kind !== 'pdf') return out;
  const doc = await openDoc(p);
  for (let n = 1; n <= doc.numPages; n++) {
    const items = mergeItems((await (await doc.getPage(n)).getTextContent()).items);
    const text = items.map(i => i.s).join(' ');
    let title = (PAGE_KINDS.find(([rx]) => rx.test(text)) || [null, 'Seite ' + n])[1];
    if (title === 'Geschossplan') { const f = text.match(FLOOR_RX); if (f) title = 'Geschossplan ' + f[1]; }
    out.titles.push(title);
    // Felder der Objektinformation: Wert steht rechts neben der Beschriftung in derselben Zeile
    const val = rx => {
      const l = items.find(i => rx.test(i.s)); if (!l) return '';
      const row = items.filter(i => i !== l && Math.abs(i.y - l.y) <= 3 && i.x > l.x + 30).sort((a, b) => a.x - b.x);
      // Wert steht im selben Textstück hinter einem Doppelpunkt („Straße: Hauptstraße 5“)
      const inl = l.s.includes(':') ? l.s.slice(l.s.indexOf(':') + 1) : '';
      return cleanText([inl, ...row.map(i => i.s)].join(' '));
    };
    const f = out.fields;
    f.nr ||= val(/^Gebäude-?Nr/i); f.name ||= val(/^Bezeichnung/i); f.str ||= val(/^Straße/i); f.ort ||= val(/^Postleitzahl/i);
    f.bma ||= val(/^Brandmeldeanlage-?Nr/i); f.bmz ||= val(/^Lage Brandmeldezentrale/i); f.nutzung ||= val(/^Nutzung/i) || (l => l ? items.filter(i => i.y < l.y - 4 && i.y > l.y - 20).map(i => i.s).join(' ') : '')(items.find(i => /^Nutzung:?$/i.test(i.s)));
    f.fsd ||= val(/schlüsseldepot|^FSD/i); f.gefahr ||= val(/^Gefahrenstoffe|^Gefahrstoffe/i);
    if (!f.kontakt) {
      const h = items.find(i => /^Ansprechpartner$/i.test(i.s));
      if (h) f.kontakt = items.filter(i => i.y < h.y - 4 && i.y > h.y - 24).sort((a, b) => a.x - b.x).map(i => i.s).join(' · ');
    }
  }
  return out;
}

async function addFiles(files) {
  let n = 0;
  for (const f of files) {
    const kind = f.type === 'application/pdf' || /\.pdf$/i.test(f.name) ? 'pdf' : f.type.startsWith('image/') ? 'img' : null;
    if (!kind) { toast(`${f.name}: nur PDF oder Bild möglich`, 3500); continue; }
    try {
      const p = { id: uid(), t: Date.now(), name: f.name.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' '), kind, file: f, fname: f.name, size: f.size, info: {} };
      p.pages = kind === 'pdf' ? (await openDoc(p)).numPages : 1;
      p.thumb = (await renderPage(p, 1, 360)).toDataURL('image/jpeg', 0.75);
      // Objektdaten und Seitentitel aus dem PDF übernehmen (Formular nach DIN 14095)
      try {
        const m = await extractMeta(p), f = m.fields;
        p.titles = m.titles;
        const ov = m.titles.findIndex(t => t === 'Übersichtsplan'); if (ov >= 0) { p.overview = ov + 1; p.thumb = (await renderPage(p, ov + 1, 360)).toDataURL('image/jpeg', 0.75); }
        if (f.name) p.name = f.name + (f.nr ? ` (${f.nr})` : '');
        if (f.str) p.adresse = [f.str, f.ort].filter(Boolean).join(', ');
        p.info = { bma: [f.bma, f.bmz && 'BMZ: ' + f.bmz].filter(Boolean).join(' · '), fsd: f.fsd || '', zufahrt: '', kontakt: f.kontakt || '',
          notiz: [f.nutzung, f.gefahr && 'Gefahrstoffe: ' + f.gefahr].filter(Boolean).join(' · ') };
        if (p.adresse && navigator.onLine !== false) p.ll = await geocode(p.adresse).catch(() => null);
      } catch {}
      // Gespeichert wird eine Kopie als Blob (iPad: File-Objekte aus der Dateien-App sind sonst später ggf. nicht mehr lesbar)
      p.file = new Blob([await f.arrayBuffer()], { type: kind === 'pdf' ? 'application/pdf' : f.type });
      docs.delete(p.id);
      if (cloudOn()) { p.pending = 'all'; p.unit = unitId(); }
      await savePlan(p); n++;
    } catch (err) { toast(`${f.name} konnte nicht gelesen werden`, 4000); }
  }
  if (!n) return;
  toast(`${n} ${n === 1 ? 'Plan' : 'Pläne'} hinzugefügt – Objektdaten bitte kurz prüfen${cloudOn() ? '. Wird für alle Geräte der Einheit hochgeladen.' : ''}`, 4000);
  if (cloudOn()) syncPlans();
}

async function geocode(q) {
  const r = await (await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=de&accept-language=de&q=${encodeURIComponent(q)}`)).json();
  return r.length ? [+(+r[0].lat).toFixed(6), +(+r[0].lon).toFixed(6)] : null;
}

// ---------------------------------------------------------------- Bibliothek
let libSheet = null;
const STALE_MS = 7 * 86400000;   // so lange ohne Abgleich: Hinweis, dass Pläne veraltet sein könnten
export const planStale = () => { const i = planSyncInfo(); return i.on && plans().some(p => p.cloud) && (!i.at || Date.now() - i.at > STALE_MS); };
function syncLine() {
  const i = planSyncInfo(); if (!i.on) return '';
  const local = plans().filter(p => !p.cloud && (!p.pending || p.pending === 'hold')).length, wait = plans().filter(p => p.pending && p.pending !== 'hold').length + (prefs.planDel || []).filter(d => d.unit === unitId()).length;
  const st = i.busy ? 'Wird abgeglichen…' : i.at ? `Zuletzt abgeglichen: ${fmtDateTime(i.at)}` : 'Noch nicht abgeglichen';
  const mode = i.all ? 'Alle Pläne der Einheit liegen offline auf diesem Gerät.' : 'Dieses Gerät bekommt nur den Plan des laufenden Einsatzes (wird nach Einsatzende gelöscht).';
  return `<div class="plan-sync ${planStale() || i.err ? 'warn' : ''}"><div><b>Zentral für die Einheit</b> · ${mode}<br><small>${esc(st)}${wait ? ` · ${wait} Änderung${wait === 1 ? '' : 'en'} warte${wait === 1 ? 't' : 'n'} auf Upload` : ''}${planStale() ? ' · <b>Länger nicht abgeglichen – Pläne evtl. veraltet</b>' : ''}${i.err ? ` · <b>${esc(i.err)}</b>` : ''}</small></div>
    <button class="btn small" data-a="sync" ${i.busy ? 'disabled' : ''}>Jetzt abgleichen</button></div>
    ${!local ? '' : `<div class="plan-sync"><div>${local === 1 ? '1 Plan liegt' : local + ' Pläne liegen'} bisher nur auf diesem Gerät.${!canEdit() && i.edit ? ' Hochladen geht in der Verwaltung.' : ''}</div>${canEdit() ? '<button class="btn small primary" data-a="up">Für die Einheit hochladen</button>' : ''}</div>`}`;
}
export function planLibDlg() {
  const body = document.createElement('div');
  libSheet = sheet({ title: 'Feuerwehrpläne', body, wide: true });
  planLib(body, id => { libSheet.close(); openViewer(id); });
}
// Bibliothek in ein Element zeichnen (Fenster im Führungsassistenten, Seite in der Verwaltung). filter(): Suchtext in Kleinbuchstaben
export function planLib(body, open, filter = () => '') {
  if (cloudOn()) syncPlans();
  const draw = () => {
    const q = filter(), at = einsatzPos(), list = plans().filter(p => !q || `${p.nr} ${p.name} ${p.adresse || ''}`.toLowerCase().includes(q)), ed = canEdit(), cl = cloudOn();
    if (at) list.sort((a, b) => (a.ll ? distM(at, a.ll) : 1e9) - (b.ll ? distM(at, b.ll) : 1e9));
    const empty = !ed
      ? `<p class="hint">${!cl || rights().all ? 'Pläne werden in der Verwaltung angelegt und erscheinen dann auf allen Geräten der Einheit.' : 'Für den laufenden Einsatz ist kein Feuerwehrplan freigegeben.'}</p>`
      : `<p class="hint">PDFs aus der Dateien-App hinzufügen (mehrere auf einmal möglich), danach je Objekt die Adresse eintragen. ${cl ? 'Die Pläne werden verschlüsselt für alle Geräte der Einheit hochgeladen und liegen dort offline.' : 'Die Pläne liegen nur auf diesem Gerät und funktionieren offline. Auf andere Tablets kommen sie über eine Sicherung (Bereich Technik).'}</p>`;
    body.innerHTML = `${syncLine()}${ed ? `<div class="row plan-actions">
        <button class="btn primary" data-a="add">+ Plan hinzufügen (PDF)</button></div>` : ''}
      <div class="plan-list">${list.map(p => {
        const d = at && p.ll ? distM(at, p.ll) : null;
        const tag = !cl ? '' : p.pending === 'hold' ? ' · <em>nur auf diesem Gerät</em>' : p.pending ? ` · <em>wartet auf Upload</em>${planErr[p.id] ? `<br><em>Fehler: ${esc(planErr[p.id])}</em>` : ''}` : p.cloud ? ` · Stand ${fmtDate(p.u)}` : ' · <em>nur auf diesem Gerät</em>';
        return `<div class="plan-card" data-id="${p.id}">
          <img src="${p.thumb || ''}" alt="">
          <div class="pc-main">${p.nr ? `<small class="pc-nr">Plan-Nr. ${esc(p.nr)}</small>` : ''}<b>${esc(p.name)}</b><span>${esc(p.adresse || '')}</span>
            <small>${p.pages} Seite${p.pages === 1 ? '' : 'n'} · ${(p.size / 1048576).toFixed(1).replace('.', ',')} MB${tag}${p.ll ? '' : ' · <em>keine Position</em>'}${d != null ? ` · ${d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1).replace('.', ',') + ' km'} vom Einsatzort` : ''}</small></div>
          ${ed ? `<button class="btn small" data-edit="${p.id}">Daten</button>` : ''}</div>`;
      }).join('') || (q ? '<div class="empty-state"><p>Kein Plan gefunden.</p></div>' : `<div class="empty-state"><p>Noch keine Feuerwehrpläne.</p>${empty}</div>`)}</div>`;
  };
  body.addEventListener('click', async e => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'sync') { syncPlans().then(() => syncErr && toast(syncErr, 5000)); return; }
    if (a === 'up') return uploadLocal();
    if (a === 'add') {
      const inp = document.createElement('input'); inp.type = 'file'; inp.multiple = true; inp.accept = 'application/pdf,.pdf,image/*';
      inp.onchange = async () => { if (!inp.files.length) return; toast('Wird geladen…'); await addFiles([...inp.files]); draw(); };
      inp.click(); return;
    }
    const ed = e.target.closest('[data-edit]')?.dataset.edit; if (ed) return editPlan(ed, draw);
    const id = e.target.closest('[data-id]')?.dataset.id; if (id) open(id);
  });
  draw();
  window.addEventListener('lk:plans', draw);
  return draw;
}

// Reiter im Plan: je Seite ein Name (leer = kein Reiter) und die Seite, mit der der Plan aufgeht
const TAB_NAMES = ['Objektinformation', 'Übersichtsplan', 'Umgebungsplan', 'Wasserplan', 'Geschossplan KG', 'Geschossplan EG', 'Geschossplan 1. OG', 'Geschossplan 2. OG', 'Geschossplan DG', 'Sonderplan'];
const tabName = (p, n) => (p.titles?.length ? p.titles[n - 1] || '' : 'Seite ' + n);
function tabsForm(p) {
  const nums = Array.from({ length: p.pages }, (_, k) => k + 1);
  return `<fieldset class="pt-tabs"><legend>Reiter im Plan</legend>
    <p class="hint">Name je Seite. Leer lassen, wenn die Seite keinen Reiter braucht. Zum Vergrößern das Bild antippen.</p>
    ${nums.map(n => `<div class="pt-row"><button type="button" class="pt-img" data-prev="${n}" aria-label="Seite ${n} vergrößern"></button>
      <label>Seite ${n}<input class="input" name="tab" list="ptNames" value="${esc(tabName(p, n))}" autocomplete="off"></label></div>`).join('')}
    <datalist id="ptNames">${TAB_NAMES.map(t => `<option value="${esc(t)}">`).join('')}</datalist>
    <label>Startseite im Einsatz (auch Vorschaubild)<select class="input" name="start">${nums.map(n => `<option value="${n}" ${n === (p.overview || 1) ? 'selected' : ''}>Seite ${n}</option>`).join('')}</select></label></fieldset>`;
}
// Vorschaubilder nacheinander, damit das Formular sofort da ist
async function tabPreviews(p, body) {
  for (const b of body.querySelectorAll('[data-prev]')) {
    if (!body.isConnected) return;
    try { const c = await renderPage(p, +b.dataset.prev, 900); b.innerHTML = `<img src="${c.toDataURL('image/jpeg', 0.7)}" alt="">`; } catch { b.textContent = '–'; }
  }
}

function editPlan(id, after) {
  const p = plans().find(x => x.id === id); if (!p) return;
  if (!canEdit()) return;
  const i = p.info || {};
  const body = document.createElement('form'); body.className = 'form'; body.onsubmit = ev => ev.preventDefault();
  body.innerHTML = `<label>Art<select class="input" name="typ"><option value="fwp">Feuerwehrplan (Objekt)</option><option value="gas" ${isGas(p) ? 'selected' : ''}>Gasschieberplan (ganzer Ort)</option></select></label>
    <label data-gas ${isGas(p) ? '' : 'hidden'}>Öffnet automatisch bei Stichwort/ABEK mit (durch Komma getrennt)<input class="input" name="trig" value="${esc(p.trig ?? 'Gas')}" placeholder="z. B. Gas, #T1234#"></label>
    <label>${isGas(p) ? 'Bezeichnung' : 'Objekt'}<input class="input" name="name" value="${esc(p.name)}"></label>
    <label>Plan-Nr.<input class="input" name="nr" value="${esc(p.nr || '')}" placeholder="z. B. ED 61-440" autocomplete="off"></label>
    <label>Adresse<div class="search-row"><input class="input" name="adresse" value="${esc(p.adresse || '')}" placeholder="Straße Nr, Ort"><button type="button" class="btn" data-a="geo">Position suchen</button></div></label>
    <div class="hint" data-pos>${p.ll ? `Position: ${p.ll[0].toFixed(5)}, ${p.ll[1].toFixed(5)}` : 'Noch keine Position – ohne Position erscheint der Plan nicht auf der Karte.'}</div>
    ${S.e?.map?.center ? '<button type="button" class="btn small" data-a="here">Position = aktuelle Kartenmitte</button>' : ''}
    <div class="grid2">
      <label>BMA / Meldergruppe<input class="input" name="bma" value="${esc(i.bma || '')}"></label>
      <label>Schlüsseldepot (FSD)<input class="input" name="fsd" value="${esc(i.fsd || '')}"></label>
    </div>
    <label>Zufahrt / Aufstellflächen<input class="input" name="zufahrt" value="${esc(i.zufahrt || '')}"></label>
    <label>Ansprechpartner<input class="input" name="kontakt" value="${esc(i.kontakt || '')}"></label>
    <label>Hinweise (Gefahren, Besonderheiten)<textarea class="input" name="notiz" rows="2">${esc(i.notiz || '')}</textarea></label>${p.pages > 1 ? tabsForm(p) : ''}`;
  let ll = p.ll || null;
  body.addEventListener('click', ev => { ev.target.closest('.pt-img')?.closest('.pt-row').classList.toggle('big'); });
  const pos = body.querySelector('[data-pos]');
  body.querySelector('[name=typ]').addEventListener('change', ev => { body.querySelector('[data-gas]').hidden = ev.target.value !== 'gas'; });
  body.addEventListener('click', async ev => {
    const a = ev.target.closest('[data-a]')?.dataset.a;
    if (a === 'here') { ll = S.e.map.center.map(v => +v.toFixed(6)); pos.textContent = `Position: ${ll[0].toFixed(5)}, ${ll[1].toFixed(5)} (Kartenmitte)`; }
    if (a === 'geo') {
      const q = body.querySelector('[name=adresse]').value.trim(); if (!q) return;
      pos.textContent = 'Suche…';
      try {
        const r = await (await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=de&q=${encodeURIComponent(q)}`)).json();
        if (!r.length) { pos.textContent = 'Adresse nicht gefunden – „Position = Kartenmitte“ nutzen.'; return; }
        ll = [+(+r[0].lat).toFixed(6), +(+r[0].lon).toFixed(6)];
        pos.textContent = `Position: ${r[0].display_name}`;
      } catch { pos.textContent = 'Suche nicht möglich (offline?)'; }
    }
  });
  sheet({ title: 'Objektdaten', body, buttons: [
    { label: 'Löschen', cls: 'danger', onClick: async () => { if (await confirmDlg(p.cloud ? `Plan „${p.name}“ für alle Geräte der Einheit löschen?` : `Plan „${p.name}“ von diesem Gerät löschen?`, 'Löschen', true)) { await deletePlanShared(p); after?.(); } } },
    { label: 'Speichern', cls: 'primary', onClick: async () => {
      const d = new FormData(body);
      Object.assign(p, { typ: d.get('typ') === 'gas' ? 'gas' : 'fwp', trig: String(d.get('trig') || '').trim() || 'Gas',
        name: cleanText(d.get('name')) || p.name, nr: cleanText(d.get('nr')), adresse: cleanText(d.get('adresse')), ll,
        info: { bma: d.get('bma').trim(), fsd: d.get('fsd').trim(), zufahrt: d.get('zufahrt').trim(), kontakt: d.get('kontakt').trim(), notiz: d.get('notiz').trim() } });
      if (p.pages > 1) {
        const start = +d.get('start') || 1;
        p.titles = d.getAll('tab').map(cleanText);
        if (start !== (p.overview || 1)) { p.overview = start; p.thumb = (await renderPage(p, start, 360)).toDataURL('image/jpeg', 0.75); }
      }
      if (p.cloud || p.pending) await savePlanShared(p, 'meta'); else await savePlan(p);
      after?.();
    } },
  ] });
  if (p.pages > 1) tabPreviews(p, body);
}

// Sicherung (Verwaltung › Technik): eine Datei mit allen Plänen (Kopf als JSON + PDF-Daten, nicht verschlüsselt)
export async function exportBundle() {
  const list = plans(); if (!list.length) return;
  toast('Datei wird erstellt…');
  const head = list.map(p => ({ ...metaOf(p), bytes: p.file.size, type: p.file.type }));
  const hb = new TextEncoder().encode(JSON.stringify({ v: 1, plans: head }));
  const len = new Uint8Array(4); new DataView(len.buffer).setUint32(0, hb.length);
  const blob = new Blob([new TextEncoder().encode('LKPL'), len, hb, ...list.map(p => p.file)], { type: 'application/octet-stream' });
  await shareOrDownload(blob, `Feuerwehrplaene_${new Date().toISOString().slice(0, 10)}.lkplaene`);
}
export async function importBundle(f) {
  try {
    const buf = await f.arrayBuffer(), u8 = new Uint8Array(buf);
    if (new TextDecoder().decode(u8.slice(0, 4)) !== 'LKPL') throw new Error('keine Sicherung der Pläne');
    const hl = new DataView(buf).getUint32(4), head = JSON.parse(new TextDecoder().decode(u8.slice(8, 8 + hl)));
    let off = 8 + hl, n = 0;
    for (const m of head.plans) {
      const file = new Blob([u8.slice(off, off + m.bytes)], { type: m.type }); off += m.bytes;
      const { bytes, type, ...rest } = m;
      const old = plans().find(x => x.id === m.id);
      if (old && old.t >= m.t && old.size === m.size) continue;
      const rec = { ...rest, file };
      if (cloudOn() && rights().edit) { rec.pending = 'all'; rec.unit = unitId(); }
      await tx('readwrite', s => s.put(rec)); docs.delete(m.id); n++;
    }
    await loadPlans();
    if (n && cloudOn()) syncPlans();
    toast(n ? `${n} ${n === 1 ? 'Plan' : 'Pläne'} übernommen` : 'Alle Pläne waren schon vorhanden', 3500);
  } catch (err) { toast('Sicherung konnte nicht gelesen werden: ' + err.message, 4500); }
}

// ---------------------------------------------------------------- Betrachter
const PENS = [['#d0021b', 'Rot'], ['#0a5bd3', 'Blau'], ['#12833a', 'Grün'], ['#111111', 'Schwarz']];
export async function openViewer(id, pageNo = 1, opt = {}) {
  const p = plans().find(x => x.id === id); if (!p) return toast('Plan nicht gefunden');
  $('#planViewer')?.remove();
  const v = document.createElement('div'); v.id = 'planViewer'; v.className = 'plan-viewer';
  const i = p.info || {};
  const facts = [['BMA', i.bma], ['FSD', i.fsd], ['Zufahrt', i.zufahrt], ['Kontakt', i.kontakt], ['Hinweis', i.notiz]].filter(x => x[1]);
  v.innerHTML = `<header><button class="icon-btn" data-a="close" aria-label="Schließen">✕</button>
      <div class="pv-title"><b>${esc(p.name)}</b><span>${esc([p.nr, p.adresse].filter(Boolean).join(' · '))}</span></div>
      <div class="pv-pages"><button class="btn small" data-a="prev">◀</button><span></span><button class="btn small" data-a="next">▶</button></div>
      ${manage ? '' : `<button class="btn small pv-draw" data-a="draw">${ICON.free}Notizen</button>`}
      ${isGas(p) ? `${p.geo && focusPos() ? '<button class="btn small" data-a="focus">Einsatzort</button>' : ''}${canEdit() ? `<button class="btn small" data-a="geo">${p.geo ? 'Neu einmessen' : 'Einmessen'}</button>` : ''}`
        : S.e && !S.e.closed ? `${S.view ? '' : '<button class="btn small" data-a="link"></button>'}<button class="btn small" data-a="floor">Auf Grundriss legen</button>` : ''}</header>
    ${isGas(p) && !p.geo ? `<div class="pv-facts"><span>${canEdit() ? 'Noch nicht eingemessen – mit „Einmessen“ drei Punkte im Plan und auf der Karte festlegen, dann zeigt die App den Einsatzort im Plan.' : 'Noch nicht eingemessen. Das geht in der Verwaltung.'}</span></div>` : ''}
    ${p.titles?.length > 1 && p.titles.some(Boolean) ? `<div class="pv-tabs">${p.titles.map((t, k) => (t ? `<button data-pg="${k + 1}">${esc(t)}</button>` : '')).join('')}</div>` : ''}
    ${facts.length ? `<div class="pv-facts">${facts.map(([k, val]) => `<span><b>${k}:</b> ${esc(val)}</span>`).join('')}</div>` : ''}
    <div class="pv-stage"><canvas></canvas><svg class="pv-notes"><g></g></svg><div class="pv-busy">Plan wird geladen…</div></div>`;
  document.body.append(v);
  const stage = v.querySelector('.pv-stage'), cv = v.querySelector('canvas'), busy = v.querySelector('.pv-busy');
  // Plan von Hand zum Einsatz nehmen, wenn die Adresse nicht passt (z. B. Alarm für das Nebengebäude)
  const linkBtn = () => {
    const b = v.querySelector('[data-a=link]'); if (!b) return;
    const own = S.e.objPlan === p.id; b.hidden = !own && objPlan()?.id === p.id; b.textContent = own ? 'Vom Einsatz lösen' : 'Zum Einsatz nehmen';
  };
  linkBtn();
  let page = pageNo, T = { s: 1, x: 0, y: 0 }, base = null, fitS = 1, atFit = true, box = null, run = 0;
  const pageW = () => cv.width / 2 || 1;   // Seitenbreite in CSS-Pixeln (Canvas mit doppelter Auflösung)
  const ink = v.querySelector('.pv-notes g');
  const apply = () => {
    cv.style.transform = `translate(${T.x}px, ${T.y}px) scale(${T.s})`;
    ink.setAttribute('transform', `translate(${T.x} ${T.y}) scale(${T.s * pageW()})`);
  };
  const focusAt = (x, y, k) => {   // x/y in CSS-Pixeln des Canvas
    const r = stage.getBoundingClientRect(), s = Math.min(fitS * 12, fitS * k); atFit = false;
    T = { s, x: r.width / 2 - x * s, y: r.height / 2 - y * s }; apply();
  };
  const fit = () => {
    const r = stage.getBoundingClientRect(), w = pageW(), h = cv.height / 2; box = r; atFit = true;
    fitS = Math.min(r.width / w, r.height / h);
    T = { s: fitS, x: (r.width - w * fitS) / 2, y: (r.height - h * fitS) / 2 }; apply();
  };
  // Gerät gedreht: ganze Seite neu einpassen, einen gezoomten Ausschnitt aber behalten (Mitte bleibt Mitte)
  const onResize = () => {
    if (!v.isConnected) return window.removeEventListener('resize', onResize);
    if (atFit || !box) return fit();
    const r = stage.getBoundingClientRect();
    T.x += (r.width - box.width) / 2; T.y += (r.height - box.height) / 2; box = r;
    fitS = Math.min(r.width / pageW(), r.height / (cv.height / 2)); apply();
  };
  const show = async () => {
    v.querySelector('.pv-pages span').textContent = `Seite ${page} / ${p.pages}`;
    v.querySelectorAll('.pv-tabs [data-pg]').forEach(b => b.classList.toggle('on', +b.dataset.pg === page));
    busy.hidden = false; ink.innerHTML = ''; stroke = null;
    const my = ++run;
    try {
      const c = await renderPage(p, page, isGas(p) ? GAS_PX : 3000);
      if (my !== run) return;   // inzwischen weitergeblättert
      cv.width = c.width; cv.height = c.height; cv.style.width = c.width / 2 + 'px'; cv.style.height = c.height / 2 + 'px';
      const ctx = cv.getContext('2d'); ctx.drawImage(c, 0, 0); fit();
      // Gasschieberplan: Einsatzort markieren und heranzoomen
      const ll = opt.focus || (isGas(p) ? focusPos() : null), g = p.geo && page === p.geo.page && ll ? geoOf(p) : null;
      if (g) {
        const [u, vv] = g.toPage(ll);
        if (u > -0.05 && u < 1.05 && vv > -0.05 && vv < 1.05) {
          const X = u * cv.width, Y = vv * cv.height, r = Math.max(14, cv.width / 120);
          ctx.lineWidth = r / 3; ctx.strokeStyle = '#d00'; ctx.fillStyle = 'rgba(220,0,0,.18)';
          ctx.beginPath(); ctx.arc(X, Y, r * 2.2, 0, 7); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(X - r * 3.5, Y); ctx.lineTo(X + r * 3.5, Y); ctx.moveTo(X, Y - r * 3.5); ctx.lineTo(X, Y + r * 3.5); ctx.stroke();
          focusAt(X / 2, Y / 2, 5);
        } else if (opt.focus) toast('Der Einsatzort liegt außerhalb dieses Plans', 3500);
      }
      drawNotes();
    } catch (err) { if (my !== run) return; toast('Seite konnte nicht angezeigt werden', 3500); }
    busy.hidden = true;
  };
  // Notizen: ein Finger oder Stift zeichnet, zwei Finger zoomen und verschieben weiter
  const eid = notesEinsatz(), notes = loadNotes(eid, p.id), undo = [];
  let drawing = false, tool = PENS[0][0], stroke = null, wiped = false, tools = null;
  const line = s => `<path d="${strokePath(s.p)}" stroke="${s.c}" stroke-width="${s.w}"/>`;
  const drawNotes = () => { ink.innerHTML = (notes[page] || []).map(line).join(''); toolState(); };
  const toolState = () => {
    if (!tools) return;
    tools.querySelectorAll('[data-pen]').forEach(b => b.classList.toggle('on', b.dataset.pen === tool));
    tools.querySelector('[data-n=undo]').disabled = !undo.length;
    tools.querySelector('[data-n=clear]').disabled = !notes[page]?.length;
  };
  const setNotes = (pg, list) => {
    notes[pg] = list;
    if (!saveNotes(eid, p.id, notes)) toast('Notiz konnte nicht gespeichert werden (Speicher voll). Sie verschwindet beim Schließen des Plans.', 5000);
  };
  const change = list => { undo.push([page, notes[page] || []]); setNotes(page, list); drawNotes(); };
  const at = q => { const k = T.s * pageW(); return [+((q[0] - T.x) / k).toFixed(5), +((q[1] - T.y) / k).toFixed(5)]; };
  const wipe = q => {
    const list = notes[page] || [], rest = list.filter(s => !hitsStroke(s, at(q), 14 / (T.s * pageW())));
    if (rest.length === list.length) return;
    if (!wiped) { undo.push([page, list]); wiped = true; }   // einmal Wischen = ein Schritt zurück
    setNotes(page, rest); drawNotes();
  };
  const toggleDraw = () => {
    drawing = !drawing; stroke = null;
    v.querySelector('[data-a=draw]').classList.toggle('on', drawing);
    tools?.remove(); tools = null;
    if (!drawing) return;
    tools = document.createElement('div'); tools.className = 'pv-tools';
    tools.innerHTML = `<div>${PENS.map(([c, n]) => `<button data-pen="${c}" aria-label="${n}"><i style="background:${c}"></i></button>`).join('')}
      <button data-pen="wipe" aria-label="Radierer">${ICON.eraser}</button><button data-n="undo" aria-label="Rückgängig">${ICON.undo}</button>
      <button data-n="clear" aria-label="Alle Notizen dieser Seite löschen">${ICON.trash}</button><button class="btn small primary" data-a="draw">Fertig</button></div>
      <small>Nur auf diesem Gerät. ${eid ? 'Verschwindet mit dem Einsatzende.' : 'Verschwindet beim Schließen des Plans.'}</small>`;
    tools.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.pen) tool = b.dataset.pen;
      if (b.dataset.n === 'clear') return change([]);
      if (b.dataset.n === 'undo' && undo.length) {
        const [pg, list] = undo.pop(); setNotes(pg, list);
        if (pg !== page) { page = pg; show(); } else drawNotes();
      }
      toolState();
    });
    v.append(tools); toolState();
  };
  // Einsatz beendet, während der Plan offen ist: Notizen auch aus der Anzeige nehmen
  const onUnit = () => {
    if (!v.isConnected) return window.removeEventListener('lk:unit', onUnit);
    setTimeout(() => { if (!eid || notesEinsatz() === eid) return; for (const k in notes) delete notes[k]; undo.length = 0; drawNotes(); });
  };
  window.addEventListener('lk:unit', onUnit);
  attachGestures(stage, {
    navFirst: () => !drawing || !busy.hidden,
    penOnly: () => prefs.penOnly,
    onStrokeStart: q => {
      wiped = false;
      if (tool === 'wipe') return wipe(q);
      stroke = { c: tool, w: +(4 / (T.s * pageW())).toFixed(6), p: [at(q)] };
      ink.insertAdjacentHTML('beforeend', line(stroke));
    },
    onStrokeMove: q => {
      if (tool === 'wipe') return wipe(q);
      if (!stroke) return;
      const n = at(q), l = stroke.p[stroke.p.length - 1];
      if (Math.hypot(n[0] - l[0], n[1] - l[1]) * T.s * pageW() < 2) return;
      stroke.p.push(n); ink.lastElementChild.setAttribute('d', strokePath(stroke.p));
    },
    onStrokeEnd: () => { if (stroke) { const s = stroke; stroke = null; change([...(notes[page] || []), s]); } },
    onStrokeCancel: () => {   // zweiter Finger dazu: zoomen statt zeichnen oder radieren
      stroke = null;
      if (wiped) { wiped = false; setNotes(...undo.pop()); }
      drawNotes();
    },
    onNavStart: () => { base = { ...T }; atFit = false; },
    onNav: ({ c0, c, scale }) => {
      const s = Math.max(fitS * 0.5, Math.min(fitS * 12, base.s * scale)), k = s / base.s;
      T = { s, x: c[0] - (c0[0] - base.x) * k, y: c[1] - (c0[1] - base.y) * k }; apply();
    },
    onWheel: (p0, e) => { atFit = false; const k = Math.exp(-e.deltaY / 300), s = Math.max(fitS * 0.5, Math.min(fitS * 12, T.s * k)), kk = s / T.s; T = { s, x: p0[0] - (p0[0] - T.x) * kk, y: p0[1] - (p0[1] - T.y) * kk }; apply(); },
  });
  // Doppeltipp = ganze Seite. Nur echte Tipps mit einem Finger zählen: Beim Loslassen nach dem Zoomen kommen zwei Finger
  // kurz nacheinander hoch, das ist kein Doppeltipp.
  let lastTap = null, pickCb = null, down = null;
  const fingers = new Set();
  stage.addEventListener('pointerdown', e => { fingers.add(e.pointerId); down = fingers.size === 1 ? [e.clientX, e.clientY] : null; if (!down) lastTap = null; });
  stage.addEventListener('pointercancel', e => { fingers.delete(e.pointerId); down = lastTap = null; });
  stage.addEventListener('pointerup', e => {
    fingers.delete(e.pointerId);
    // Einmessen: einfacher Tipp wählt den Punkt im Plan
    if (pickCb && down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 8) {
      const r = stage.getBoundingClientRect(), u = (e.clientX - r.left - T.x) / T.s / (cv.width / 2), vv = (e.clientY - r.top - T.y) / T.s / (cv.height / 2);
      if (u >= 0 && u <= 1 && vv >= 0 && vv <= 1) { const cb = pickCb; pickCb = null; cb([+u.toFixed(5), +vv.toFixed(5)]); }
      return;
    }
    const tap = !drawing && down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 10 ? { t: Date.now(), x: e.clientX, y: e.clientY } : null;
    if (tap && lastTap && tap.t - lastTap.t < 320 && Math.hypot(tap.x - lastTap.x, tap.y - lastTap.y) < 40) { fit(); lastTap = null; } else lastTap = tap;
  });
  // Einmessen: dreimal Punkt im Plan antippen, dann denselben Punkt auf der Karte
  const pickPlan = () => new Promise(res => { pickCb = res; });
  const mark = (u, vv, n) => { const ctx = cv.getContext('2d'), X = u * cv.width, Y = vv * cv.height, r = Math.max(12, cv.width / 150);
    ctx.fillStyle = '#1565c0'; ctx.beginPath(); ctx.arc(X, Y, r, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `bold ${r * 1.3}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(n, X, Y); };
  async function calibrate() {
    const bar = document.createElement('div'); bar.className = 'pv-calib'; v.append(bar);
    const pts = [];
    try {
      for (let n = 1; n <= 3; n++) {
        bar.innerHTML = `<b>Punkt ${n} von 3:</b> im Plan einen markanten Punkt antippen (z. B. Kreuzung, Gebäudeecke) – vorher zoomen. <button class="btn small" data-c="x">Abbrechen</button>`;
        const uv = await Promise.race([pickPlan(), new Promise((_, rej) => bar.querySelector('[data-c=x]').onclick = () => rej(new Error('abgebrochen')))]);
        mark(uv[0], uv[1], n);
        bar.innerHTML = `<b>Punkt ${n} von 3:</b> jetzt denselben Punkt auf der Karte antippen.`;
        const ll = await pickMap(n, pts.map(x => x.ll));
        if (!ll) throw new Error('abgebrochen');
        pts.push({ uv, ll });
      }
      const g = solveGeo({ page, pts });
      if (!g) throw new Error('Die drei Punkte liegen auf einer Linie – bitte weiter auseinanderliegende Punkte wählen');
      p.geo = { page, pts };
      await savePlanShared(p, 'meta');
      toast('Plan eingemessen – bei Gas-Einsätzen zeigt die App jetzt den Einsatzort im Plan', 4500);
      bar.remove(); v.remove(); openViewer(p.id, page);
    } catch (err) { bar.remove(); pickCb = null; if (err.message !== 'abgebrochen') toast(err.message, 5000); show(); }
  }
  v.addEventListener('click', async e => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    const pg = e.target.closest('.pv-tabs [data-pg]')?.dataset.pg; if (pg) { page = +pg; show(); return; }
    if (a === 'close') v.remove();
    if (a === 'draw') toggleDraw();
    if (a === 'link') {
      const on = S.e.objPlan !== p.id; commit(ev => { ev.objPlan = on ? p.id : null; }); hiddenCards.delete(S.e.id + ':' + p.id); linkBtn();
      toast(on ? 'Plan gehört jetzt zum Einsatz und steht auf der Lagekarte' : 'Plan vom Einsatz gelöst', 3000);
    }
    if (a === 'geo') calibrate();
    if (a === 'focus') { opt.focus = focusPos(); if (p.geo && page !== p.geo.page) page = p.geo.page; show(); }
    if (a === 'prev' && page > 1) { page--; show(); }
    if (a === 'next' && page < p.pages) { page++; show(); }
    if (a === 'floor') {
      // aktuelle Seite, außer sie ist kein Gebäudeplan (Textseite, Wasser-/Umgebungsplan) – dann die Startseite
      const t = p.titles?.[page - 1] || '', pg = /objektinfo|wasserplan|umgebungsplan/i.test(t) ? (p.overview || page) : page;
      toast('Plan wird vorbereitet…');
      try {
        await pageToFloor(p, pg, { name: `${p.name} – ${p.titles?.[pg - 1] || 'Seite ' + pg}`, plan: p.id, floorName: floorOf(p.titles?.[pg - 1]) });
        v.remove();
      } catch (err) { toast('Seite konnte nicht übernommen werden: ' + err.message, 4000); }
    }
  });
  window.addEventListener('resize', onResize);
  show();
}

// ---------------------------------------------------------------- Gasschieberplan
// Ein Plan für den ganzen Ortsbereich (Art 'gas'). Er wird einmal mit drei Passpunkten eingemessen (p.geo) und öffnet sich
// bei Einsätzen, deren Stichwort/ABEK-Text eines der Auslöse-Wörter (p.trig, Standard „Gas“) enthält, direkt am Einsatzort.
export const isGas = p => p?.typ === 'gas';
const GAS_PX = 4600;   // längste Seite beim Anzeigen (iOS erlaubt höchstens ca. 16 Mio. Pixel je Canvas)
const focusPos = (e = S.e) => e?.ziel || einsatzPos(e);
const alarmText = e => [e?.title, e?.stichwort, e?.alarm?.stichwort, e?.alarm?.schlagwort].filter(Boolean).join(' ').toLowerCase();
export const gasTriggers = p => String(p?.trig ?? 'Gas').split(/[,;\n]+/).map(x => x.trim().toLowerCase()).filter(Boolean);
export function gasPlanFor(e = S.e) {
  const t = e ? alarmText(e) : ''; if (!t) return null;
  return plans().find(p => isGas(p) && gasTriggers(p).some(k => t.includes(k))) || null;
}
// Passpunkte → affine Abbildung zwischen Karte (lokale Meter) und Planseite (0…1); ab 3 Punkten, mehr = Ausgleich
const M_LAT = 110540, mLng = lat => Math.cos(lat * Math.PI / 180) * 111320;
function solveGeo(geo) {
  const pts = geo?.pts || []; if (pts.length < 3) return null;
  const o = pts[0].ll, k = mLng(o[0]);
  const xy = ll => [(ll[1] - o[1]) * k, (ll[0] - o[0]) * M_LAT];
  const P = pts.map(q => xy(q.ll));
  // Normalgleichungen (3×3) für u = a·x + b·y + c und v = d·x + e·y + f
  const N = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], bu = [0, 0, 0], bv = [0, 0, 0];
  P.forEach(([x, y], i) => { const r = [x, y, 1]; for (let m = 0; m < 3; m++) { for (let n = 0; n < 3; n++) N[m][n] += r[m] * r[n]; bu[m] += r[m] * pts[i].uv[0]; bv[m] += r[m] * pts[i].uv[1]; } });
  const det = M => M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]);
  const D = det(N); if (Math.abs(D) < 1e-6 * Math.max(1, Math.abs(N[0][0] * N[1][1]))) return null;
  const solve = b => [0, 1, 2].map(c => det(N.map((row, i) => row.map((v, j) => j === c ? b[i] : v))) / D);
  const [a, b, c] = solve(bu), [d, e, f] = solve(bv), dd = a * e - b * d;
  if (!isFinite(dd) || Math.abs(dd) < 1e-15) return null;
  return {
    toPage: ll => { const [x, y] = xy(ll); return [a * x + b * y + c, d * x + e * y + f]; },
    toXY: (u, v) => [(e * (u - c) - b * (v - f)) / dd, (-d * (u - c) + a * (v - f)) / dd],
    toLL: ([x, y]) => [o[0] + y / M_LAT, o[1] + x / k],
    m: { a, b, c, d, e, f, dd },
  };
}
const geoCache = new Map();
function geoOf(p) { const key = p.id + JSON.stringify(p.geo); if (!geoCache.has(key)) geoCache.set(key, solveGeo(p.geo)); return geoCache.get(key); }
// Plan als nordausgerichtetes, transparentes Bild für die Lagekarte (Leaflet imageOverlay)
const ovCache = new Map();
export async function gasOverlay(p) {
  const key = p.id + ':' + (p.fv || p.u) + ':' + JSON.stringify(p.geo);
  if (ovCache.has(key)) return ovCache.get(key);
  const g = geoOf(p); if (!g) return null;
  const pg = await renderPage(p, p.geo.page, 4096), W = pg.width, H = pg.height;
  const C = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([u, v]) => g.toXY(u, v));
  const xmin = Math.min(...C.map(q => q[0])), xmax = Math.max(...C.map(q => q[0])), ymin = Math.min(...C.map(q => q[1])), ymax = Math.max(...C.map(q => q[1]));
  const sc = 4096 / Math.max(xmax - xmin, ymax - ymin), out = document.createElement('canvas');
  out.width = Math.max(1, Math.round((xmax - xmin) * sc)); out.height = Math.max(1, Math.round((ymax - ymin) * sc));
  const { a, b, c, d, e, f, dd } = g.m, i11 = e / dd, i12 = -b / dd, i21 = -d / dd, i22 = a / dd;
  const ctx = out.getContext('2d');
  // Planpixel → (u,v) → Meter → Bildpixel (Norden oben)
  ctx.setTransform(sc * i11 / W, -sc * i21 / W, sc * i12 / H, -sc * i22 / H, sc * (-i11 * c - i12 * f - xmin), sc * (ymax + i21 * c + i22 * f));
  ctx.drawImage(pg, 0, 0);
  const blob = await new Promise(r => out.toBlob(r, 'image/png'));
  const res = { url: URL.createObjectURL(blob), bounds: [g.toLL([xmin, ymin]), g.toLL([xmax, ymax])] };
  ovCache.set(key, res);
  return res;
}
// Karte zum Antippen des Passpunkts
function pickMap(n, prev) {
  return new Promise(res => {
    const body = document.createElement('div');
    body.innerHTML = `<div class="hint">Punkt ${n}: denselben Punkt wie im Plan auf der Karte antippen (Zoomen mit zwei Fingern), dann „Übernehmen“.</div><div class="pick-map"></div>`;
    let ll = null, mk = null, done = false;
    const sh = sheet({ title: `Passpunkt ${n} auf der Karte`, body, wide: true, buttons: [
      { label: 'Abbrechen', onClick: () => { done = true; res(null); } },
      { label: 'Übernehmen', cls: 'primary', onClick: () => { if (!ll) { toast('Bitte zuerst auf der Karte tippen'); return false; } done = true; res(ll); } },
    ] });
    sh.onClose = () => { if (!done) res(null); };
    const el = body.querySelector('.pick-map');
    const start = prev[prev.length - 1] || focusPos() || prefs.homeWx?.ll || [48.3437, 12.1288];
    const m = L.map(el, { zoomControl: true, attributionControl: false }).setView(start, prev.length ? 17 : 16);
    for (const d of BASES.hybrid.layers) L.tileLayer(d.url, { maxNativeZoom: d.maxNativeZoom, maxZoom: 21 }).addTo(m);
    prev.forEach((q, i) => L.circleMarker(q, { radius: 7, color: '#1565c0', fillOpacity: .8 }).bindTooltip(String(i + 1), { permanent: true }).addTo(m));
    m.on('click', ev => { ll = [+ev.latlng.lat.toFixed(7), +ev.latlng.lng.toFixed(7)]; if (mk) mk.setLatLng(ll); else mk = L.marker(ll).addTo(m); });
    setTimeout(() => m.invalidateSize(), 250);
  });
}
// Einmal je Einsatz und Gerät automatisch öffnen, wenn das Stichwort passt
let lastAuto = '';
function autoGas() {
  const e = S.e; if (!e || S.view || e.closed) return;
  const p = gasPlanFor(e); if (!p) return;
  const k = e.id + ':' + p.id; if (k === lastAuto || (prefs.gasShown || []).includes(k)) return;
  lastAuto = k; prefs.gasShown = [...(prefs.gasShown || []).slice(-40), k]; savePrefs();
  if (!$('#planViewer')) openViewer(p.id, p.geo?.page || 1, { focus: focusPos(e) });
}
setInterval(autoGas, 3000);
// Kartenebene ein/aus (Lagekarte zeichnet sie, siehe mapmode.js 'lk:gaslayer')
let gasOn = false;
export const gasLayerState = () => ({ on: gasOn, op: prefs.gasOp ?? 0.7 });
function setGasLayer(on, op) {
  gasOn = on; if (op != null) { prefs.gasOp = op; savePrefs(); }
  window.dispatchEvent(new CustomEvent('lk:gaslayer', { detail: { on: gasOn, op: prefs.gasOp ?? 0.7, plan: gasPlanFor()?.id || null } }));
}
function gasCardHTML(e = S.e) {
  const p = gasPlanFor(e); if (!p) return '';
  const st = gasLayerState();
  return `<div class="obj-card gas-card"><div class="oc-head"><span class="fwp gas">GAS</span><b>${esc(p.name)}</b></div>
    <div class="oc-foot"><button class="btn small" data-a="gasopen">Plan öffnen</button>${p.geo ? `<button class="btn small ${st.on ? 'primary' : ''}" data-a="gaslayer">${st.on ? 'Ebene aus' : 'Auf Karte'}</button>
      ${st.on ? `<input type="range" min="0.2" max="1" step="0.1" value="${st.op}" data-a="gasop" aria-label="Deckkraft">` : ''}` : '<small>noch nicht eingemessen</small>'}</div></div>`;
}

// ---------------------------------------------------------------- Hinweise für Karte und Startmenü
// Objektinfo-Karte auf der Lagekarte: von Hand zugeordneter Plan (e.objPlan) oder der Plan genau dieser Adresse (planort.js)
export function objPlan(e = S.e) {
  return (e?.objPlan && plans().find(p => p.id === e.objPlan)) || planForEinsatz(plans().filter(p => !isGas(p)), e);
}
const hiddenCards = new Set();
export function objCardHTML(e = S.e) { return objCardInner(e) + gasCardHTML(e); }
function objCardInner(e) {
  const p = objPlan(e); if (!p) return '';
  const key = e.id + ':' + p.id;
  if (hiddenCards.has(key)) return `<button class="plan-hint" data-a="show"><span class="fwp">FwP</span><span>Objektinfo: <b>${esc(p.name)}</b></span></button>`;
  const i = p.info || {}, small = prefs.objCardSmall;
  const rows = [['Plan-Nr.', p.nr], ['Adresse', p.adresse], ['BMA', i.bma], ['FSD', i.fsd], ['Zufahrt', i.zufahrt], ['Kontakt', i.kontakt], ['Hinweis', i.notiz]].filter(x => x[1]);
  const others = nearPlans(e).filter(x => x.id !== p.id);
  return `<div class="obj-card ${small ? 'small' : ''}">
    <div class="oc-head" data-drag><span class="fwp">FwP</span><b>${esc(p.name)}</b>
      <button class="oc-btn" data-a="small" aria-label="${small ? 'Aufklappen' : 'Zuklappen'}">${small ? '▾' : '▴'}</button><button class="oc-btn" data-a="hide" aria-label="Ausblenden">✕</button></div>
    ${small ? '' : `<dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
    <div class="oc-foot"><button class="btn small" data-a="open">Plan öffnen</button>${others.length && !e.closed ? `<select class="input oc-sel" data-a="pick"><option value="">Anderes Objekt…</option>${others.map(o => `<option value="${o.id}">${esc(o.name)}</option>`).join('')}</select>` : ''}</div>`}
  </div>`;
}
export function bindObjCard(box) {
  const place = () => { const c = prefs.objCard; if (c) { box.style.left = c.x + 'px'; box.style.top = c.y + 'px'; box.classList.add('placed'); } };
  place();
  box.addEventListener('input', e => { if (e.target.dataset.a === 'gasop') setGasLayer(true, +e.target.value); });
  box.addEventListener('click', e => {
    const a0 = e.target.closest('[data-a]')?.dataset.a;
    if (a0 === 'gasopen') { const g = gasPlanFor(); if (g) openViewer(g.id, g.geo?.page || 1, { focus: focusPos() }); return; }
    if (a0 === 'gaslayer') { setGasLayer(!gasOn); box.innerHTML = objCardHTML(); return; }
    const a = e.target.closest('[data-a]')?.dataset.a, p = objPlan(); if (!a || !p) return;
    if (a === 'open') openViewer(p.id, p.overview || 1);
    if (a === 'hide') hiddenCards.add(S.e.id + ':' + p.id);
    if (a === 'show') hiddenCards.delete(S.e.id + ':' + p.id);
    if (a === 'small') { prefs.objCardSmall = !prefs.objCardSmall; savePrefs(); }
    if (a !== 'pick') box.innerHTML = objCardHTML();
  });
  box.addEventListener('change', e => { if (e.target.dataset.a === 'pick' && e.target.value) { const id = e.target.value; commit(ev => { ev.objPlan = id; }); } });
  // Verschieben am Kopf
  box.addEventListener('pointerdown', e => {
    if (!e.target.closest('[data-drag]') || e.target.closest('button')) return;
    const par = box.offsetParent.getBoundingClientRect(), r = box.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    box.setPointerCapture(e.pointerId); e.preventDefault();
    const mv = ev => {
      const x = Math.max(0, Math.min(par.width - r.width, ev.clientX - par.left - dx)), y = Math.max(0, Math.min(par.height - 40, ev.clientY - par.top - dy));
      prefs.objCard = { x: Math.round(x), y: Math.round(y) }; place();
    };
    const up = () => { box.removeEventListener('pointermove', mv); savePrefs(); };
    box.addEventListener('pointermove', mv); box.addEventListener('pointerup', up, { once: true }); box.addEventListener('pointercancel', up, { once: true });
  });
}
