// Einheit: feste Gruppe von Tablets (z. B. alle Fahrzeuge einer Feuerwehr).
// - Benutzerkonten (v97, Name + Passwort): Personen- oder Gerätekonto, Rolle Admin oder Führungskraft. Admins verwalten
//   die Konten. Alte Stammgerät-Links (Rolle 'fixed') gelten als Admin, bis ein Admin sie abschaltet.
// - Stammgeräte (per Stammgerät-Link, alt) sind automatisch freigegeben und dauerhaft verbunden.
// - Gäste (per Gast-Link) warten, bis ein Stammgerät sie freigibt; nach Einsatzende ist die Freigabe wieder weg.
// - Jedes Gerät kann gesperrt werden. Daten und Live-Kanäle sind serverseitig nur für freigegebene Geräte lesbar.
// - Startet ein Tablet einen Einsatz und läuft noch keiner, werden alle anderen automatisch eingebucht.
// - Das startende Tablet ist Host; die Rolle kann (unter Stammgeräten) übergeben oder übernommen werden.
import { istLage } from './archiv.js';
import { abschluesse } from './dokusync.js';
import { vehImage } from './fahrzeugbild.js';
import { S, prefs, savePrefs, saveEinsatz, commit, onChange, closeByRoom, closeCurrent } from './state.js';
import { uid, toast, sheet, esc, $, confirmDlg, promptDlg } from './util.js';
import { configured, api, api as api_, sbError, dropChannel, newRoom, flushed, connect as syncConnect, join as syncJoin } from './sync.js';
import { symbolById } from './symbols.js';
import { TYPES, matchForce } from './kraefte.js';
import * as E2E from './e2e.js';
import { ACC_PREFS, roleName, signIn, firstPwDlg, passwdDlg } from './konten.js';
import { ROLES, WORK, asText } from './anmeldung.js';
import { showQR, scanQR } from './qr.js';
import * as AFS from './afs.js';
import { initFe2, checkFe2, onHint as fe2Hint } from './fe2.js';

let sb = null, chU = null, active = null, activeU = 0, online = [], members = [], ustate = 'off';
let uebst = null;   // Übungsuhr der Übungsleitung: { room, st, u }, Zeile „ueb“ im Raum der Einheit
let app = { open: () => {}, home: () => {} }, following = null, poll = null, uerr = '', retryT = null, retryN = 0;

if (!prefs.devId) { prefs.devId = uid() + uid(); savePrefs(); }
const U = () => prefs.unit;                          // { id, name, key, role }
const ROOM = () => U().id + ':unit';                 // Raum für den Einheitsstatus
export const unitReady = () => !!(U()?.id && configured() && ustate === 'ok');
const myUid = () => sb?._uid;
export const activeRoom = () => active?.room || null;
// Gemeinsamer Einsatz, der für die Einheit nicht mehr läuft. Nur sicher zu sagen, wenn der Stand vom Server gerade bekannt ist
let geholt = false;
export const vorbei = room => unitReady() && geholt && !!room && room.startsWith(U().id + ':') && room !== active?.room;
// Vorgaben der Übungsleitung für die offene Übung, ich = zugewiesenes Fahrzeug ('' = nur mitarbeiten, undefined = wie sonst „Mein Fahrzeug“)
export const uebLeitung = () => (active?.ueb && active.room === S.e?.sync?.room ? { st: uebst?.room === active.room ? uebst.st : null, ich: active.teil?.[myUid()] ?? undefined } : null);
// Für die Übung sind Tablets ausgewählt (Verwaltung oder Start im FA) und dieses ist nicht dabei. Gäste gibt es nur zum Mitmachen, sie zählen immer dazu
const ohneMich = () => !!(active?.ueb && active.teil && U()?.role !== 'guest' && !(myUid() in active.teil));
function setUeb(d, u) { if (d && u > (uebst?.u || 0)) uebst = { ...d, u }; }
export const isHost = () => !!active && !!myUid() && active.host === myUid();
// Gemeinsamer Einsatz der Einheit, dieses Tablet ist nicht Host: Abschließen/Beenden nur beim Host
export const pendingCount = () => isFixed() ? members.filter(m => m.status === 'pending').length : 0;
export const notHost = () => !!active && S.e?.sync?.room === active.room && !isHost();
// Dieses Tablet zeigt den laufenden Einsatz der Einheit und der ist noch nicht abgeschlossen
const inActive = () => !!active?.room && S.e?.sync?.room === active.room && !S.e.closed;
// Mitglied der Einheit (kein Gast): mit Konto angemeldet oder altes Stammgerät
export const isFixed = () => ustate === 'ok' && ['admin', 'lead', 'fixed'].includes(U()?.role);
const isAdmin = () => ustate === 'ok' && ['admin', 'fixed'].includes(U()?.role);
export function myName() {
  const v = prefs.myVeh;
  if (prefs.devName) return prefs.devName;
  if (v) return v.label || v.text || symbolById(v.sym)?.name || 'Fahrzeug';
  return 'Tablet ' + prefs.devId.slice(0, 4).toUpperCase();
}
const hhmm = t => new Date(t).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

// ---------------------------------------------------------------- Verbindung
export async function initUnit(hooks) {
  app = hooks;
  initFe2({ sb: () => sb, unit: U, fixed: () => isFixed(), active: () => active,
    notify: () => chU?.send({ type: 'broadcast', event: 'unit', payload: { type: 'fe2' } }).catch(() => {}),
    create: (r, at, auto, claim) => app.alarm?.(r, at, auto, claim) });
  if (prefs.unitActive) { active = prefs.unitActive.a; activeU = prefs.unitActive.u || 0; }
  render();
  await connectUnit();
  follow(true);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refresh(); });
  window.addEventListener('online', refresh);
  setInterval(refresh, 120000);   // Absicherung, falls ein Live-Hinweis verloren ging (1 kleine Abfrage / 2 min)
  setInterval(() => { if (active?.ueb) fetchActive(); if (isFixed()) { loadMembers(); if (document.visibilityState === 'visible') checkFe2(); } }, 30000);   // neue Beitrittsanfragen von Gästen, FE2-Alarme (falls der Live-Hinweis fehlt)
}
async function connectUnit() {
  disconnectUnit();
  if (!U()?.id || !configured()) return render();
  ustate = 'busy'; uerr = ''; render();
  try { sb = await api(); } catch (err) { return fail(sbError(err)); }
  // Von einem Stammgerät entfernt? Dann NICHT mit dem gespeicherten Link automatisch wieder beitreten
  if (U().uid && U().uid === sb._uid) {
    const { data: me, error: e0 } = await sb.from('lk_members').select('status').eq('unit', U().id).eq('uid', sb._uid);
    if (!e0 && !me?.length) { removed(); return; }
  }
  // Beitritt bestätigen (legt das Gerät an bzw. aktualisiert Namen); Ergebnis: Rolle + Freigabe
  const { data, error } = await sb.rpc('lk_join', { p_unit: U().id, p_key: U().key, p_dev: myName() });
  if (error) {
    // Gast nach Einsatzende entfernt: Verbindung komplett lösen (Schlüssel und Zugangsdaten der Einheit vergessen)
    if (/ungültig|unbekannt/i.test(error.message) && U().role === 'guest') { guestDone(); return; }
    if (/ungültig|unbekannt|abgeschaltet|gesperrt|Passwort festlegen/i.test(error.message)) { unitLost(); ustate = 'invalid'; uerr = /abgeschaltet|gesperrt|Passwort festlegen/i.test(error.message) ? error.message : ''; render(); return; }
    return fail(sbError(error));
  }
  prefs.unit = { ...U(), name: data.name, role: data.role, uid: sb._uid }; savePrefs();
  if (data.status === 'pending') { ustate = 'pending'; render(); clearInterval(poll); poll = setInterval(checkPending, 5000); return; }
  if (data.status === 'blocked') { unitLost(); ustate = 'blocked'; render(); return; }
  clearInterval(poll);
  chU = sb.channel(`lk:${U().id}:u`, { config: { private: true, broadcast: { self: false }, presence: { key: myUid() } } });
  chU.on('broadcast', { event: 'unit' }, ({ payload }) => onMsg(payload));
  chU.on('presence', { event: 'sync' }, () => {
    online = Object.values(chU.presenceState()).map(a => a[a.length - 1]).filter(Boolean);
    render();
  });
  const ch = chU;
  chU.subscribe((s, err) => {
    if (ch !== chU) return;   // Rückmeldung eines bereits gelösten Kanals
    if (s === 'SUBSCRIBED') { ustate = 'ok'; uerr = ''; retryN = 0; clearTimeout(retryT); track(); render(); }
    else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') fail(s === 'TIMED_OUT' ? 'Live-Verbindung: Zeitüberschreitung' : 'Live-Verbindung: ' + (err?.message ? sbError(err) : 'getrennt'));
  });
  ustate = 'ok'; retryN = 0;
  await fetchActive();
  pullAs();
  if (isFixed()) { loadMembers(); checkFe2(); }
  pushAccPrefs();
  window.dispatchEvent(new Event('lk:unitok'));   // z. B. Feuerwehrpläne abgleichen
}
// Zugriff auf die Einheit verloren (gesperrt, entfernt, abgemeldet): Daten der Einheit auf dem Gerät löschen (Feuerwehrpläne)
const unitLost = () => window.dispatchEvent(new Event('lk:unitlost'));
async function checkPending() {
  if (!sb || ustate !== 'pending') return clearInterval(poll);
  const { data } = await sb.from('lk_members').select('status,role').eq('unit', U().id).eq('uid', myUid());
  const st = data?.[0]?.status;
  if (st === 'ok') { clearInterval(poll); toast('Freigegeben – dieses Tablet ist jetzt mit der Einheit verbunden', 4000); await connectUnit(); follow(true); }
  if (st === 'blocked') { clearInterval(poll); unitLost(); ustate = 'blocked'; render(); }
  if (!st && U().role === 'guest') { clearInterval(poll); guestDone(); }
}
// Verbindungsfehler: Grund merken (wird unter „Einheit“ angezeigt) und selbst erneut versuchen (15 s, 30 s, 60 s, dann alle 2 min)
function fail(msg) {
  ustate = navigator.onLine === false ? 'offline' : 'err'; uerr = msg || ''; render();
  clearTimeout(retryT);
  retryT = setTimeout(() => { if (ustate === 'err' || ustate === 'offline') connectUnit(); }, Math.min(15000 * 2 ** retryN++, 120000));
}
function disconnectUnit() {
  clearInterval(poll); clearTimeout(retryT);
  dropChannel(chU);
  chU = null; online = []; ustate = 'off'; geholt = false; gesehen = 0;
}
async function refresh() {
  if (!U()?.id || !configured()) return;
  if (ustate !== 'ok') return connectUnit();
  // Freigabe noch gültig? (gesperrt oder Gast nach Einsatzende)
  const { data, error } = await sb.from('lk_members').select('status').eq('unit', U().id).eq('uid', myUid());
  if (!data?.[0] || data[0].status !== 'ok') { if (!error) unitLost(); lostAccess(); return connectUnit(); }
  await fetchActive();
  pullAs();
  if (isFixed()) { loadMembers(); checkFe2(); }
  pushAccPrefs();
  window.dispatchEvent(new Event('lk:unitok'));
}
// Gerätekonten: Einstellungen dieses Geräts verschlüsselt im Konto sichern (eine Neuinstallation ist nach dem Anmelden sofort eingerichtet)
async function pushAccPrefs() {
  if (U()?.kind !== 'device' || !sb || ustate !== 'ok') return;
  const o = {}; for (const k of ACC_PREFS) if (prefs[k] !== undefined) o[k] = prefs[k];
  const j = JSON.stringify(o); if (j === prefs.accPrefsSent) return;
  let enc; try { enc = await E2E.seal(o); } catch { return; }
  const { error } = await sb.rpc('lk_acc_prefs', { p_unit: U().id, p_blob: enc });
  if (!error) { prefs.accPrefsSent = j; savePrefs(); }
}
function guestDone() {
  const n = U()?.name || 'Einheit';
  if (AFS.vehicleActive()) AFS.stopVehicle();
  if (S.e?.sync?.unit === U()?.id) app.home();
  leave(true);
  toast(`Gastzugang bei „${n}“ beendet – die Verbindung wurde getrennt`, 6000);
}
function removed() {
  const n = U()?.name || 'Einheit';
  if (AFS.vehicleActive()) AFS.stopVehicle();
  if (S.e?.sync?.unit === U()?.id) app.home();
  leave(U()?.role === 'guest');
  toast(`Dieses Tablet wurde aus der Einheit „${n}“ entfernt oder das Konto wurde gelöscht. Zum erneuten Beitritt bitte mit einem Benutzerkonto anmelden.`, 7000);
}
function lostAccess() {
  if (S.e?.sync?.unit === U()?.id) { toast('Zugriff auf die Einheit wurde beendet', 5000); app.home(); }
}
export function track() {
  if (!chU || ustate !== 'ok') return;
  chU.track({ uid: myUid(), name: myName(), role: U().role, room: S.e?.sync?.room || null, at: Date.now() }).catch(() => {});
}
async function loadMembers() {
  const { data } = await sb.from('lk_members').select('uid,name,role,status,updated').eq('unit', U().id);
  if (data) { members = data; render(); window.dispatchEvent(new Event('lk:afs')); }
}
async function fetchActive() {
  if (!sb || ustate !== 'ok') return;
  const { data, error } = await sb.from('lk_items').select('id,data,u,deleted').eq('room', ROOM()).in('id', ['active', 'ueb', 'zu']);
  if (error) return;
  const z = data?.find(r => r.id === 'zu');
  if (z && !z.deleted && z.u !== zuU) { const d = await E2E.open(z.data).catch(() => null); if (d) { closeByRoom(d); zuU = z.u; } }
  sendClosed();
  const x = data?.find(r => r.id === 'ueb'), r = data?.find(r => r.id === 'active');
  if (x && !x.deleted) setUeb(await E2E.open(x.data).catch(() => null), x.u);
  if (r) setActive(r.deleted ? null : await E2E.open(r.data).catch(() => null), r.u); else setActive(null, 1);
  if (!geholt) { geholt = true; render(); }
  if (data.length) nachsehen();
}
// Abschlüsse nachholen, die dieses Tablet verpasst hat. Höchstens alle 10 Minuten
let gesehen = 0;
async function nachsehen() {
  if (!isFixed() || Date.now() - gesehen < 600e3) return;
  gesehen = Date.now();
  try { closeByRoom(await abschluesse(sb, active?.room)); } catch { gesehen = 0; }
}
// Abgeschlossene Einsätze der Einheit (Zeile „zu“: Raum → Zeitpunkt). Der Abschluss steht auch im Einsatz selbst, der
// verschwindet mit „für alle beenden“ aber vom Server. Tablets, die da kein Netz hatten, erfahren es hier.
let zuU = 0, zuBusy = false;
// t = 0: wieder geöffnet
export function noteClosed(room, t) {
  prefs.zuOffen = { ...prefs.zuOffen, [room]: t }; savePrefs();
  sendClosed();
}
// Wieder öffnen darf nur ein Admin, ohne eingerichtete Einheit (keine Konten) jedes Tablet für seine eigenen Einsätze
export const canReopen = () => !istLage(S.e) && (U()?.id ? isAdmin() : !S.e?.sync?.room);
export const reopenName = () => U()?.accName || myName();
export async function runsForAll(e) { await fetchActive(); return !!active && e.sync?.room === active.room; }
// Ohne Netz bleibt es gemerkt und geht beim nächsten Kontakt hinaus
async function sendClosed() {
  const neu = { ...prefs.zuOffen };
  if (zuBusy || !Object.keys(neu).length || !sb || !isFixed()) return;
  zuBusy = true;
  try {
    const { data, error } = await sb.from('lk_items').select('data,u,deleted').eq('room', ROOM()).eq('id', 'zu');
    if (error) return;
    const old = data[0] && !data[0].deleted ? await E2E.open(data[0].data) : {};
    const all = Object.fromEntries(Object.entries({ ...old, ...neu }).filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 50));
    const u = Math.max(Date.now(), (data[0]?.u || 0) + 1);
    const r = await sb.from('lk_items').upsert([{ unit: U().id, room: ROOM(), id: 'zu', kind: 'unit', data: await E2E.seal(all), u, deleted: false }]);
    if (r.error) return;
    for (const k of Object.keys(neu)) if (prefs.zuOffen[k] === neu[k]) delete prefs.zuOffen[k];
    savePrefs();
    chU?.send({ type: 'broadcast', event: 'unit', payload: { type: 'zu' } }).catch(() => {});   // Tablets, die ihn gerade nicht offen haben
  } catch { /* nächster Versuch mit dem nächsten Abgleich */ } finally { zuBusy = false; }
}
function onMsg(p) {
  if (p?.type === 'active') E2E.open(p.data).then(d => setActive(d, p.u), () => {});
  if (p?.type === 'ueb') E2E.open(p.data).then(d => setUeb(d, p.u), () => {});
  if (p?.type === 'members') refresh();
  if (p?.type === 'zu') fetchActive();
  if (p?.type === 'as' && p.uid === myUid()) pullAs();
  if (p?.type === 'fe2') fe2Hint(p);
}
// Offene Dialoge und Pläne schließen, damit beim Wechsel aus der Übung nichts den echten Einsatz verdeckt
export function closeDialogs() {
  for (const b of document.querySelectorAll('.sheet-wrap .close, #planViewer [data-a=close]')) b.click();
}
function setActive(a, u) {
  if (u < activeU) return;
  const prev = active;
  // Eine Übung darf einen echten Einsatz nie ablösen (zwei Tablets starten im selben Moment): Der Host des Einsatzes trägt ihn wieder ein
  if (a?.ueb && prev && !prev.ueb && prev.host === myUid() && S.e?.sync?.room === prev.room && !S.e.closed) { activeU = u; writeActive(prev); return; }
  active = a; activeU = u;
  prefs.unitActive = { a, u }; savePrefs();
  render(); track(); window.dispatchEvent(new Event('lk:unit'));
  if (!a && AFS.vehicleActive()) { AFS.stopVehicle(`Die AFS-Lage „${prev?.title || ''}“ wurde beendet`); return; }
  if (!a && prev?.room) closeByRoom({ [prev.room]: true });   // für alle beendet: ab jetzt nur noch lesbar
  if (!a && prev?.room && S.e?.sync?.room === prev.room) {
    toast(`„${prev.title}“ wurde vom Host beendet`, 5000);
    app.home();
    return;
  }
  if (a && !a.ueb && S.e?.ueb) { closeDialogs(); toast(`Echter Einsatz: ${a.title} – die Übung ist beendet`, 10000); }
  if (a && prev && prev.room === a.room && prev.host !== a.host) {
    toast(a.host === myUid() ? 'Du bist jetzt Host dieses Einsatzes' : `Host ist jetzt ${a.hostName}`, 4000);
  }
  follow();
}
// Automatisch nur bei einem neu gestarteten Einsatz oder beim App-Start – wer bewusst zur
// Startseite zurückgeht, wird nicht ständig wieder hineingezogen (Knopf auf der Startseite).
async function follow(force = false, forceFull = false) {
  if (ustate !== 'ok' || !active?.room || S.e?.sync?.room === active.room || following === active.room) return;
  if (ohneMich() && force !== 'hand') return;
  if (!force && prefs.unitFollowed === active.room) return;
  // AFS-Lage: Fahrzeuge bekommen nur ihre Aufträge (Fahrzeug-Ansicht), nicht den ganzen Einsatz
  if (active.afs && prefs.guestAs?.kind === 'veh' && !forceFull) {
    prefs.unitFollowed = active.room; savePrefs();
    // Fahrzeuggeräte sehen nur ihre Aufträge – Lagekarte, Kräfte, Funkskizze, Präsentation bleiben der AFS vorbehalten
    return AFS.openVehicle({ room: active.room, title: active.title, as: prefs.guestAs, myUid: myUid(), onEnd: () => app.home() });
  }
  following = active.room;
  prefs.unitFollowed = active.room; savePrefs();
  if (!S.e?.ueb) toast(`Eingebucht in ${active.ueb ? 'die' : 'Einsatz'} „${active.title}“`, 4000);
  try { await syncJoin(active.room, U().id, id => { app.open(id); addAsForce(); }); } finally { following = null; }
}
// Anmeldung eines Tablets: als Fahrzeug, als Person/Führungskraft oder nur mitarbeiten (ohne Eintrag in den Kräften)
// prefs.guestAs = { kind: 'veh'|'person'|'work', typ, label, key, sym } – bei Stammgeräten dauerhaft, bei Gästen bis Einsatzende
// opt.guest: Pflicht (Abbrechen = kein Beitritt); opt.cur: bisherige Anmeldung
function asDlg(opt = {}) {
  return new Promise(res => {
    let done = false;
    const cur = opt.cur || {};
    const sh = sheet({ title: 'Als Einheit eintragen', body: `<div class="hint">${opt.guest ? '<b>Gast-Tablet:</b> Bitte zuerst eintragen, wer sich anmeldet. Damit wirst du in der Kräfteübersicht des Einsatzes geführt und kannst freigegeben werden.'
        : 'Wofür wird dieses Tablet genutzt? Die Angabe gilt dauerhaft und lässt sich unter <b>Einheit</b> ändern.'}</div>
      <div class="list"><button class="list-btn" data-k="veh">🚒 Als Fahrzeug (Fahrzeugtyp und Funkrufname)</button>
      <button class="list-btn" data-k="person">👤 Als Person / Führungskraft (z. B. KBM, Kommandant)</button>
      <button class="list-btn" data-k="work">🗂️ Nur mitarbeiten (z. B. Lagekartenführer, Melder) – kein Eintrag in den Kräften</button></div>` });
    sh.onClose = () => { if (!done) res(null); };
    sh.body.addEventListener('click', ev => {
      const k = ev.target.closest('[data-k]')?.dataset.k; if (!k) return;
      done = true; sh.close();
      const key = cur.key || Math.random().toString(36).slice(2, 10);
      if (k === 'veh') {
        app.vehicle?.(v => {
          if (!v) return res(null);
          if (v === true) v = prefs.myVeh;
          res(v?.label ? { kind: 'veh', typ: v.text || '', label: v.label, key: v.key || key, sym: v.sym } : null);
        }, { required: true, title: 'Als Fahrzeug eintragen', ok: 'Weiter', hint: 'Fahrzeug und Funkrufnamen mit Ort eintragen (z. B. Florian Taufkirchen 40/1).' });
      } else formDlg(k, cur.kind === k ? cur : {}, key, res);
    });
  });
}
function formDlg(kind, p, key, res) {
  const list = kind === 'person' ? ROLES : WORK;
  const body = document.createElement('form'); body.className = 'form'; body.onsubmit = e => e.preventDefault();
  body.innerHTML = `<label>Funktion<select class="input" name="typ">${list.map(r => `<option ${r === p.typ ? 'selected' : ''}>${esc(r)}</option>`).join('')}</select></label>
    <label>Name bzw. Funkrufname${kind === 'work' ? ' (freiwillig)' : ''}<input class="input" name="label" value="${esc(p.label && p.label !== p.typ ? p.label : '')}" placeholder="${kind === 'person' ? 'z. B. Kater Erding 1/1 oder KBM Müller' : 'z. B. Max Mustermann'}"></label>`;
  let done = false;
  const sh = sheet({ title: kind === 'person' ? 'Als Person eintragen' : 'Nur mitarbeiten', body, buttons: [
    { label: 'Abbrechen' },
    { label: 'Weiter', cls: 'primary', onClick: () => {
      const f = new FormData(body), label = f.get('label').trim(), typ = f.get('typ');
      if (!label && kind === 'person') { toast('Bitte Name oder Funkrufnamen eintragen', 3500); return false; }
      done = true; res({ kind, typ, label: label || typ, key });
    } }] });
  sh.onClose = () => { if (!done) res(null); };
}
// Anmeldung auf diesem Tablet übernehmen (Gerätename, Fahrzeug)
function applyAs(as, u = Date.now()) {
  prefs.guestAs = as; prefs.asU = u;
  prefs.devName = [as.label, as.typ].filter(Boolean).filter((x, i, a) => a.indexOf(x) === i).join(' · ');
  if (as.kind === 'veh') prefs.myVeh = { key: prefs.myVeh?.key || as.key, sym: as.sym || prefs.myVeh?.sym || 'fw-hlf', text: as.typ || '', label: as.label };
  else delete prefs.myVeh;
  savePrefs();
}
async function announceName() {
  if (sb && U()?.id && ustate === 'ok') await sb.rpc('lk_join', { p_unit: U().id, p_key: U().key, p_dev: myName() }).then(() => {}, () => {});
  track(); notifyMembers(); pushAccPrefs();
}
// „Mein Fahrzeug“ aus den Einstellungen: Anmeldung als Fahrzeug übernehmen
export function vehAsSaved() {
  const v = prefs.myVeh; if (!v?.label) return;
  applyAs({ kind: 'veh', typ: v.text || '', label: v.label, key: v.key, sym: v.sym }); announceName();
}
async function changeAs() {
  const as = await asDlg({ cur: prefs.guestAs }); if (!as) return;
  applyAs(as); await announceName(); toast(`Dieses Tablet: ${asText(as)}`, 3500);
  if (S.e) { delete (prefs.asIn ||= {})[S.e.id]; savePrefs(); addAsForce(); }
}
// Zuordnung aus der Verwaltung: verschlüsselt im Einheits-Raum, das Tablet übernimmt sie selbst
async function fetchAs(id) {
  const { data } = await sb.from('lk_items').select('data,u,deleted').eq('room', ROOM()).eq('id', 'as:' + id);
  const r = data?.[0]; if (!r || r.deleted) return null;
  try { return { ...(await E2E.open(r.data)), _u: r.u }; } catch { return null; }
}
async function pullAs() {
  if (!sb || ustate !== 'ok') return;
  const as = await fetchAs(myUid());
  if (!as || as._u <= (prefs.asU || 0)) return;
  const { _u, ...a } = as;
  applyAs(a, _u); await announceName();
  toast(`Dieses Tablet wurde zugeordnet: ${asText(a)}`, 5000);
  if (S.e) addAsForce();
}
// Stammgerät mit festem Fahrzeug: im Einsatz automatisch mit dem alarmierten Fahrzeug der Dispo verknüpfen
let linkT = null;
function linkMyVeh() {
  const v = prefs.myVeh, e = S.e;
  if (!v?.label || !e?.forces?.length || e.closed || U()?.role === 'guest') return;
  if (e.forces.some(f => f.vehKey === v.key)) return;
  const f0 = matchForce(e, v.label); if (!f0) return;
  if (e.uebIch !== undefined && e.uebIch !== f0.name) return;   // in der Übung ein anderes Fahrzeug
  commit(e => { const f = e.forces.find(x => x.id === f0.id); if (!f || f.vehKey) return;
    f.vehKey = v.key; f.name = v.label; if (v.text) f.typ = v.text;
    e.log.push({ id: uid(), t: Date.now(), text: `${v.label}: Tablet eingebucht` }); });
}
onChange(() => { clearTimeout(linkT); linkT = setTimeout(() => { linkMyVeh(); addAsForce(); }, 400); });
// Einmal je Einsatz in die Kräfteübersicht: Gast-Fahrzeug, Personen (Gast oder Stammgerät). „Nur mitarbeiten“ nie.
function addAsForce() {
  const g = prefs.guestAs, e = S.e, guest = U()?.role === 'guest';
  if (!g?.label || !e || e.closed || !e.sync?.room || g.kind === 'work') return;
  if (g.kind === 'veh' && !guest) return;            // Stammgerät-Fahrzeug: nur Verknüpfung mit der Dispo (linkMyVeh)
  if ((prefs.asIn ||= {})[e.id] || (e.forces || []).some(f => f.guestKey === g.key)) return;
  prefs.asIn[e.id] = Date.now();
  const ids = Object.keys(prefs.asIn); if (ids.length > 30) delete prefs.asIn[ids.sort((a, b) => prefs.asIn[a] - prefs.asIn[b])[0]];
  savePrefs();
  const d = g.kind === 'person' ? [1, 0, 0, 0] : TYPES[g.typ] || [0, 1, 2, 0];
  const txt = `${guest ? 'Gast eingebucht' : 'Eingebucht'}: ${g.label}${g.typ && g.typ !== g.label ? ' (' + g.typ + ')' : ''}`;
  const f0 = g.kind === 'veh' && matchForce(e, g.label);
  if (f0) return commit(e => { const f = e.forces.find(x => x.id === f0.id); if (!f) return;
    Object.assign(f, { guestKey: g.key, name: g.label, ...(g.typ ? { typ: g.typ } : {}) });
    e.log.push({ id: uid(), t: Date.now(), text: txt + ' – alarmierte Einheit übernommen' }); });
  commit(e => { e.forces ||= []; e.forces.push({ id: uid(), t: Date.now(), typ: g.typ || '', name: g.label, org: 'fw', staerke: d.slice(0, 3), pa: d[3], status: 'anfahrt', sec: null, funk: '', auftrag: '', guestKey: g.key, ...(g.kind === 'person' ? { person: true, sym: 'fw-fk' } : {}) });
    e.log.push({ id: uid(), t: Date.now(), text: txt }); });
}
async function writeActive(a) {
  const u = Math.max(Date.now(), activeU + 1);   // auch wenn die Uhr des vorigen Hosts vorging
  let enc;
  try { enc = await E2E.seal(a); } catch (err) { toast(err.message, 6000); return false; }
  const { error } = await sb.from('lk_items').upsert([{ unit: U().id, room: ROOM(), id: 'active', kind: 'unit', data: enc, u, deleted: !a }]);
  if (error) { toast('Einheit nicht erreichbar: ' + error.message, 5000); return false; }
  chU?.send({ type: 'broadcast', event: 'unit', payload: { type: 'active', data: enc, u } }).catch(() => {});
  setActive(a, u);
  return true;
}
const notifyMembers = () => chU?.send({ type: 'broadcast', event: 'unit', payload: { type: 'members' } }).catch(() => {});

// ---------------------------------------------------------------- Einsatz starten / beenden
// Vor „Neuer Einsatz“: 'join' (erledigt), 'local' (nur dieses Gerät), 'new' (für die Einheit), null (abbrechen)
// alarm: echter Alarm, löst eine laufende Übung ohne Rückfrage ab
export async function beforeNew(alarm = false) {
  if (!unitReady()) return 'local';
  await fetchActive();
  if (!active || (alarm && active.ueb)) return 'new';
  if (active.ueb) return new Promise(res => {
    const sh = sheet({
      title: 'Es läuft eine Übung',
      body: `<div class="unit-active"><b>${esc(active.title)}</b><span>seit ${hhmm(active.started)} · Host: ${esc(active.hostName)}</span></div>
        <div class="hint">Ein neuer Einsatz beendet die Übung auf allen Tablets und bucht sie in den Einsatz ein.</div>`,
      buttons: [
        { label: 'Abbrechen' },
        { label: 'Übung beitreten', onClick: () => { res('join'); follow('hand'); } },
        { label: 'Übung beenden, Einsatz anlegen', cls: 'primary', onClick: () => res('new') },
      ],
    });
    sh.onClose = () => res(null);
  });
  return new Promise(res => sheet({
    title: 'Es läuft bereits ein Einsatz',
    body: `<div class="unit-active"><b>${esc(active.title)}</b>${active.ort ? `<span>${esc(active.ort)}</span>` : ''}<span>seit ${hhmm(active.started)} · Host: ${esc(active.hostName)}</span></div>
      <div class="hint">Solange dieser Einsatz offen ist, arbeiten alle Tablets der Einheit darin. Ein neuer Einsatz kann erst nach dem Beenden für alle gestartet werden.</div>`,
    buttons: [
      { label: 'Nur auf diesem Tablet', onClick: () => res('local') },
      { label: 'Abbrechen', onClick: () => res(null) },
      { label: 'Beitreten', cls: 'primary', onClick: () => { res('join'); follow(true); } },
    ],
  }));
}
// Vor dem Start einer Übung: laufenden Einsatz der Einheit abfragen (null = keiner)
export async function runningUnit() { if (unitReady()) await fetchActive(); return active; }
// Eine laufende Übung wird abgelöst: Gäste der Übung zuerst trennen, damit sie den neuen Einsatz nicht sehen. Höchstens 4 s, der Alarm wartet nicht länger
async function dropExercise() {
  if (!active?.ueb) return null;
  const room = active.room;
  if (isFixed()) await Promise.race([sb.rpc('lk_end_guests', { p_unit: U().id }).then(() => {}, () => {}), new Promise(r => setTimeout(r, 4000))]);
  return room;
}
// Tablets der Einheit zur Auswahl für eine Übung, ohne Gäste: [{ uid, name, on, ich }], verbundene zuerst
export async function uebTablets() {
  if (!isFixed()) return [];
  await loadMembers();
  const onl = new Set(online.map(o => o.uid)), zeit = m => new Date(m.updated).getTime() || 0;
  return members.filter(m => m.status === 'ok' && m.role !== 'guest' && (m.uid === myUid() || !/ · (Verwaltung|Berichte)$/.test(m.name || '')))
    .map(m => ({ uid: m.uid, name: m.name || 'Gerät', ich: m.uid === myUid(), on: m.uid === myUid() || onl.has(m.uid), t: zeit(m) })).sort((a, b) => b.ich - a.ich || b.on - a.on || b.t - a.t);
}
// tablets: nur diese Geräte in die Übung einbuchen (Kennungen), null = alle. Die übrigen bleiben im normalen Betrieb und können von Hand beitreten
export async function startForUnit(e, tablets = null) {
  const old = await dropExercise();
  e.sync = { room: U().id + ':' + newRoom(), unit: U().id }; saveEinsatz(e);
  prefs.unitFollowed = e.sync.room; savePrefs();
  localStorage.removeItem('lk:sync:' + e.id);
  await syncConnect(e);
  if (e.ueb) {
    await fetchActive();
    if (active && !active.ueb) {   // inzwischen kam ein echter Einsatz: Er geht vor
      await sb.from('lk_items').delete().eq('unit', U().id).eq('room', e.sync.room);
      return false;
    }
  }
  const ok = await writeActive({ room: e.sync.room, title: e.title, ort: e.ort || '', started: Date.now(), host: myUid(), hostName: myName(), ...(e.afs ? { afs: true } : {}), ...(e.ueb ? { ueb: true } : {}), ...(e.ueb && tablets ? { teil: Object.fromEntries([...new Set([myUid(), ...tablets])].map(k => [k, null])) } : {}) });
  if (ok) toast(e.ueb && tablets ? 'Übung gestartet – die ausgewählten Tablets werden eingebucht' : `${e.ueb ? 'Übung' : 'Einsatz'} für die Einheit gestartet – alle Tablets werden eingebucht`, 4000);
  if (ok && old) { notifyMembers(); sb.from('lk_items').delete().eq('unit', U().id).in('room', [old, old + ':fs']).then(() => {}, () => {}); }
  setTimeout(fetchActive, 2500);   // zwei Tablets gleichzeitig? Die zuletzt geschriebene Zeile gilt für alle.
  return ok;
}
// Gilt der Einsatz der Einheit noch, auf den sich ein Knopf bezog? Sonst träfe er z. B. den echten Einsatz statt der Übung
async function still(room) {
  await fetchActive();
  if (active?.room === room) return true;
  toast('Inzwischen läuft ein anderer Einsatz – nichts geändert', 5000);
  return false;
}
export async function endForAll() {
  if (!active) return;
  const room = active.room, offen = !active.ueb && inActive();
  if (!await confirmDlg(`${active.ueb ? '' : 'Einsatz '}„${active.title}“ für alle Tablets beenden? Die Daten bleiben auf allen Geräten gespeichert, die Kopie auf dem Server wird gelöscht. Gast-Tablets werden komplett getrennt.${offen ? ' Danach kann niemand mehr etwas ändern. Der Einsatz ist noch nicht abgeschlossen, in der Doku fehlen dann Unterschriften und Einsatzdaten.' : ' Danach kann niemand mehr etwas ändern.'}`, 'Beenden', true)) return;
  if (!await still(room)) return;
  const t = active.title;
  if (inActive()) closeCurrent(`Einsatz beendet und abgeschlossen (${myName()})`);
  await flushed();   // Eintrag und Abschluss noch übertragen
  await AFS.beforeEnd(room);   // AFS: Fotos sichern, Austauschraum löschen
  if (await writeActive(null)) {
    noteClosed(room, Date.now());   // Tablets ohne Netz erfahren es beim nächsten Kontakt
    if (isFixed()) await sb.rpc('lk_end_guests', { p_unit: U().id });
    // Serverkopie des Einsatzes löschen: alle Tablets haben ihre eigene Kopie, auf dem Server bleibt nichts liegen
    await sb.from('lk_items').delete().eq('unit', U().id).in('room', [room, room + ':fs']);   // :fs = Förderstrecken
    notifyMembers();
    toast(`„${t}“ beendet`); app.home();
  }
}
async function handover(d) {
  if (!active || !await still(active.room)) return;
  if (inActive()) commit(e => e.log.push({ id: uid(), t: Date.now(), text: `Host an ${d.name} übergeben` }));
  await writeActive({ ...active, host: d.uid, hostName: d.name });
}
async function takeover() {
  if (!active) return;
  const room = active.room;
  if (!await confirmDlg(`Host-Rolle von ${active.hostName} übernehmen? (z. B. wenn das Host-Tablet ausgefallen ist)`, 'Übernehmen') || !await still(room)) return;
  if (inActive()) commit(e => e.log.push({ id: uid(), t: Date.now(), text: `Host übernommen von ${myName()}` }));
  await writeActive({ ...active, host: myUid(), hostName: myName() });
}
async function setMember(m, status) {
  const { error } = await sb.rpc('lk_set_member', { p_unit: U().id, p_uid: m.uid, p_status: status });
  if (error) return toast(error.message, 4000);
  const txt = { ok: 'freigegeben', blocked: 'gesperrt', pending: 'Freigabe entzogen' }[status];
  if (inActive()) commit(e => e.log.push({ id: uid(), t: Date.now(), text: `Tablet ${m.name} ${txt}` }));
  notifyMembers(); await loadMembers();
  toast(`${m.name}: ${txt}`);
}

// ---------------------------------------------------------------- Einheit einrichten / beitreten
async function guestLink() {
  const { data, error } = await sb.rpc('lk_keys', { p_unit: U().id, p_renew: false });
  if (error) { toast(error.message, 4000); return null; }
  return `${location.origin + location.pathname}#unit=${encodeURIComponent(U().id)}&k=${data.guest_key}&n=${encodeURIComponent(U().name)}&e=${U().ek}&g=1&sb=${encodeURIComponent(btoa(prefs.sb.url + '|' + prefs.sb.key))}`;
}
export async function joinUnit(input) {
  const s = String(input || '').trim();
  const m = s.match(/unit=([^&\s]+)/), k = s.match(/[#&]k=([^&\s]+)/), n = s.match(/[#&]n=([^&\s]+)/), sbm = s.match(/sb=([^&\s]+)/), ek = s.match(/[#&]e=([A-Za-z0-9_-]{40,})/);
  if (!m || !k || !ek) return toast('Bitte den vollständigen, aktuellen Einladungslink einfügen', 4000);
  // Gäste tragen sich zuerst als Einheit ein (Fahrzeug + Funkrufname) – so sehen Freigabe und Kräfteübersicht, wer kommt
  const guest = /[#&]g=1/.test(s);
  if (guest || !prefs.guestAs) {
    const as = await asDlg({ guest, cur: guest ? null : prefs.guestAs });
    if (as) applyAs(as);
    else if (guest) return toast('Beitritt abgebrochen', 3000);
  }
  if (sbm) { try { const [url, key] = atob(decodeURIComponent(sbm[1])).split('|'); if (url && key) prefs.sb = { url, key }; } catch {} }
  prefs.unit = { id: decodeURIComponent(m[1]), key: k[1], ek: ek[1], name: n ? decodeURIComponent(n[1]) : 'Einheit', role: null };
  delete prefs.unitActive; delete prefs.unitFollowed; active = null; activeU = 0;
  savePrefs();
  if (!configured()) return toast('Der Einladungslink enthält keine Verbindungsdaten. Bitte einen neuen Link geben lassen.', 5000);
  await connectUnit();
  if (ustate === 'ok') { toast(`Einheit „${U().name}“: dieses Tablet ist als ${U().role === 'fixed' ? 'Stammgerät' : 'Gast'} verbunden`, 4000); follow(true); }
  else if (ustate === 'pending') toast('Beitritt angefragt – ein Stammgerät der Einheit muss dieses Tablet freigeben', 5000);
  else if (ustate === 'invalid') toast('Einladungslink ungültig oder erneuert', 5000);
}
function nameDlg() {
  promptDlg('Name dieses Tablets', prefs.devName || myName(), 'z. B. ELW 1 oder Gruppenführer HLF').then(async v => {
    if (v == null) return; prefs.devName = v; savePrefs();
    if (sb && U()) await sb.rpc('lk_join', { p_unit: U().id, p_key: U().key, p_dev: myName() });
    track(); notifyMembers(); unitDlg();
  });
}
export function leave(guest = false) {
  if (!guest && sb && U()?.id) sb.rpc('lk_leave', { p_unit: U().id }).then(() => {}, () => {});
  if (guest || U()?.role === 'guest') { delete prefs.sb; delete prefs.guestAs; }   // Gäste behalten keine Zugangsdaten der fremden Einheit
  delete prefs.accPrefsSent;
  disconnectUnit(); delete prefs.unit; delete prefs.unitActive; delete prefs.unitFollowed; active = null; members = []; savePrefs(); render();
  unitLost();
}

export async function unitDlg() {
  if (!U()?.id) {
    const sh = sheet({ title: 'Einheit', body: `<div class="hint">Eine <b>Einheit</b> verbindet die Geräte deiner Feuerwehr. Geräte der Einheit melden sich mit einem <b>Benutzerkonto</b> (Name + Passwort) an, das ein Admin angelegt hat. <b>Gast-Tablets</b> (z. B. Nachbarwehr, Kreisbrandmeister) kommen per Gast-Link und müssen freigegeben werden. Startet ein Gerät einen Einsatz, werden alle anderen automatisch eingebucht.</div>
      <div class="list"><button class="list-btn" data-a="login">👤 Mit Benutzerkonto anmelden (Name + Passwort)</button>
      <button class="list-btn" data-a="scan">📷 Als Gast beitreten: Einladungs-QR-Code scannen</button>
      <button class="list-btn" data-a="join">Einladungslink einfügen</button></div>` });
    sh.body.addEventListener('click', async ev => {
      const a = ev.target.closest('[data-a]')?.dataset.a; if (!a) return;
      sh.close();
      if (a === 'scan') { const t = await scanQR('Einladung scannen', x => /[#&]unit=/.test(x)); if (t) joinUnit(t); }
      if (a === 'join') { const c = await promptDlg('Einheit beitreten', '', 'Einladungslink einfügen'); if (c) joinUnit(c); }
      if (a === 'login') loginDlg();
    });
    return;
  }
  if (ustate === 'pending' || ustate === 'blocked' || ustate === 'invalid') {
    const msg = { pending: `Dieses Tablet (<b>${esc(myName())}</b>) wartet auf Freigabe. Ein Stammgerät der Einheit kann es unter <b>Einheit</b> freigeben.`,
      blocked: 'Dieses Tablet wurde für die Einheit gesperrt.', invalid: uerr ? esc(uerr) : 'Der Einladungslink ist ungültig oder wurde erneuert. Bitte mit einem Benutzerkonto anmelden oder einen neuen Link anfordern.' }[ustate];
    const sh = sheet({ title: 'Einheit ' + U().name, body: `<div class="hint">${msg}</div><div class="list">${ustate === 'invalid' ? '<button class="list-btn" data-a="login">👤 Mit Benutzerkonto anmelden</button>' : ''}<button class="list-btn" data-a="retry">Erneut prüfen</button><button class="list-btn" data-a="name">Name dieses Tablets: ${esc(myName())}</button><button class="list-btn danger" data-a="leave">Einheit auf diesem Tablet verlassen</button></div>` });
    sh.body.addEventListener('click', async ev => {
      const a = ev.target.closest('[data-a]')?.dataset.a; if (!a) return;
      sh.close();
      if (a === 'retry') { await connectUnit(); follow(true); }
      if (a === 'login') loginDlg(true);
      if (a === 'name') nameDlg();
      if (a === 'leave') leave();
    });
    return;
  }
  if (ustate === 'err' || ustate === 'offline' || ustate === 'busy') {
    const sh = sheet({ title: 'Einheit ' + U().name, body: `<div class="hint">Dieses Tablet (${roleName(U().role)}) ist gerade <b>${ustate === 'busy' ? 'beim Verbinden' : ustate === 'offline' ? 'offline' : 'nicht mit der Einheit verbunden'}</b>.${uerr ? `<br>Grund: ${esc(uerr)}` : ''}</div>
      <div class="hint">Die App versucht es selbst erneut. Die Einheit und die Daten auf diesem Tablet bleiben erhalten.</div>
      <div class="list"><button class="list-btn" data-a="retry">Jetzt erneut verbinden</button><button class="list-btn" data-a="name">Name dieses Tablets: ${esc(myName())}</button><button class="list-btn danger" data-a="leave">Einheit auf diesem Tablet verlassen</button></div>` });
    sh.body.addEventListener('click', async ev => {
      const a = ev.target.closest('[data-a]')?.dataset.a; if (!a) return;
      sh.close();
      if (a === 'retry') { retryN = 0; await connectUnit(); if (ustate === 'ok') { toast('Mit der Einheit verbunden', 3000); follow(true); } else unitDlg(); }
      if (a === 'name') nameDlg();
      if (a === 'leave' && await confirmDlg(`Einheit „${U().name}“ auf diesem Tablet verlassen?`, 'Verlassen', true)) { leave(); toast('Einheit verlassen'); }
    });
    return;
  }
  if (isFixed()) await loadMembers();
  const host = isHost(), fixed = isFixed();
  let info = {};
  if (fixed) try { info = (await sb.rpc('lk_info', { p_unit: U().id })).data || {}; } catch {}
  const guestRow = m => fixed && m.role === 'guest' && m.uid !== myUid();   // Gäste gehören zum Einsatz, die eigenen Geräte pflegt die Verwaltung
  const onl = new Set(online.map(o => o.uid));
  const inE = new Set(online.filter(o => active && o.room === active.room).map(o => o.uid));
  const list = fixed ? members.slice() : online.map(o => ({ uid: o.uid, name: o.name, role: o.role, status: 'ok' }));
  const order = { pending: 0, ok: 1, blocked: 2 };
  list.sort((a, b) => order[a.status] - order[b.status] || (onl.has(b.uid) - onl.has(a.uid)) || String(a.name).localeCompare(b.name));
  const st = { ok: 'verbunden', busy: 'verbinde…', err: 'nicht erreichbar', offline: 'offline', off: 'nicht verbunden' }[ustate];
  const row = m => `<div class="dev-row ${m.status}" data-uid="${esc(m.uid)}"><span class="sdot ${onl.has(m.uid) ? (inE.has(m.uid) ? 'in' : 'on') : ''}"></span>
      <b>${esc(m.name || 'Tablet')}</b>${m.uid === myUid() ? ' <small>(dieses Tablet)</small>' : ''}
      ${active && m.uid === active.host ? '<span class="host-chip">Host</span>' : ''}
      <span class="role-chip ${m.role}">${roleName(m.role)}</span>
      <span class="dev-act">${m.status === 'pending' ? '<small class="warn">wartet auf Freigabe</small>' : m.status === 'blocked' ? '<small>gesperrt</small>' : `<small>${onl.has(m.uid) ? (inE.has(m.uid) ? 'im Einsatz' : 'online') : 'offline'}</small>`}
      ${guestRow(m) ? (m.status === 'pending' ? '<button class="btn small primary" data-m="ok">Freigeben</button><button class="btn small" data-m="blocked">Ablehnen</button>'
        : m.status === 'ok' ? '<button class="btn small" data-m="blocked">Sperren</button>' : '<button class="btn small" data-m="ok">Entsperren</button>') + '<button class="btn small danger" data-m="remove">Entfernen</button>' : ''}</span></div>`;
  const hostCands = list.filter(m => ['admin', 'lead', 'fixed'].includes(m.role) && m.status === 'ok' && m.uid !== myUid() && onl.has(m.uid));
  const legacy = U().role === 'fixed';
  const body = `<div class="hint">Einheit <b>${esc(U().name)}</b> · ${st} · ${U().acc ? `angemeldet als <b>${esc(U().accName || U().acc)}</b>` : 'dieses Tablet'}: ${roleName(U().role)}</div>
    ${legacy && !info.has_admin ? `<div class="hint warn-box"><b>Neu: Benutzerkonten.</b> Lege zuerst in der Verwaltung (getrennte Anwendung) unter „Zugänge“ dein persönliches Admin-Konto an.</div>` : ''}
    ${legacy && info.has_admin ? '<div class="hint warn-box">Dieses Gerät nutzt noch einen alten Stammgerät-Link. Bitte mit einem Benutzerkonto anmelden – die alten Links werden bald abgeschaltet.</div><button class="btn primary" data-a="relogin">Mit Benutzerkonto anmelden</button>' : ''}
    ${active ? `<div class="unit-active"><b>${esc(active.title)}</b><span>seit ${hhmm(active.started)} · Host: ${esc(active.hostName)}${host ? ' (dieses Tablet)' : ''}</span></div>` : '<div class="hint">Kein Einsatz offen. Der nächste „Neuer Einsatz“ wird für alle Tablets gestartet.</div>'}
    <h4 class="sub">${fixed ? 'Tablets der Einheit' : 'Tablets online'}</h4>${fixed && list.filter(m => m.status === 'pending').length > 1 ? `<button class="btn primary" data-a="okall">Alle ${list.filter(m => m.status === 'pending').length} wartenden Geräte freigeben</button>` : ''}${list.map(row).join('') || '<div class="hint">Keine Tablets.</div>'}
    ${active && host && hostCands.length ? `<h4 class="sub">Host übergeben an</h4><div class="row wrap">${hostCands.map(d => `<button class="btn" data-host="${esc(d.uid)}">${esc(d.name)}</button>`).join('')}</div>` : ''}
    <div class="list">
      ${active && S.e?.sync?.room !== active.room ? '<button class="list-btn" data-a="open">Zum laufenden Einsatz</button>' : ''}
      ${active && !host && fixed ? '<button class="list-btn" data-a="take">Host-Rolle übernehmen</button>' : ''}
      ${active && host ? '<button class="list-btn danger" data-a="end">Einsatz für alle beenden</button>' : ''}
      ${fixed && active ? '<button class="list-btn" data-a="inv-guest">Gast-Tablet für diesen Einsatz einladen (Freigabe nötig)</button>' : ''}
      <button class="list-btn" data-a="as">Anmeldung dieses Tablets: ${esc(asText(prefs.guestAs))}</button>
      <button class="list-btn" data-a="name">Name dieses Tablets: ${esc(myName())}</button>
      ${U().acc ? '<button class="list-btn" data-a="pw">Eigenes Passwort ändern</button>' : ''}
      <button class="list-btn danger" data-a="leave">${U().acc ? `Abmelden (${esc(U().accName || U().acc)})` : 'Einheit auf diesem Tablet verlassen'}</button>
    </div>`;
  const sh = sheet({ title: 'Einheit', body, wide: true });
  sh.body.addEventListener('click', async ev => {
    const mb = ev.target.closest('[data-m]');
    if (mb) {
      const m = list.find(x => x.uid === mb.closest('[data-uid]').dataset.uid); if (!m) return;
      if (mb.dataset.m === 'remove') {
        if (!await confirmDlg(`${m.name} aus der Einheit entfernen? Das Gast-Tablet wird getrennt.`, 'Entfernen', true)) return;
        const { error } = await sb.rpc('lk_remove_member', { p_unit: U().id, p_uid: m.uid });
        if (error) return toast(sbError(error), 5000);
        if (inActive()) commit(e => e.log.push({ id: uid(), t: Date.now(), text: `Tablet ${m.name} entfernt` }));
        notifyMembers(); sh.close(); await loadMembers(); unitDlg(); return;
      }
      if (mb.dataset.m === 'blocked' && m.status === 'ok' && !await confirmDlg(`${m.name} sperren? Das Tablet verliert sofort den Zugriff auf Einheit und Einsätze.`, 'Sperren', true)) return;
      sh.close(); await setMember(m, mb.dataset.m); unitDlg(); return;
    }
    const hb = ev.target.closest('[data-host]');
    if (hb) { sh.close(); const d = list.find(x => x.uid === hb.dataset.host); if (d) handover(d); return; }
    const a = ev.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'inv-guest') {
      const l = await guestLink(); if (!l) return;
      window.__lastInvite = l;
      showQR('Gast-Tablet einladen', l,
        'Auf dem neuen Tablet in der App: ⋯ › Einheit › „Einladungs-QR-Code scannen“. Das Gast-Tablet muss danach hier freigegeben werden. Der Gastzugang endet automatisch mit dem Einsatz.',
        [{ label: 'Link teilen…', onClick: () => { if (navigator.share) navigator.share({ title: `Lagekarte – Gast bei ${U().name}`, url: l }).catch(() => {}); else navigator.clipboard?.writeText(l).then(() => toast('Link kopiert'), () => toast(l, 8000)); return false; } },
         { label: 'Fertig', cls: 'primary' }]);
      return;
    }
    sh.close();
    if (a === 'okall') {
      for (const m of list.filter(x => x.status === 'pending')) await sb.rpc('lk_set_member', { p_unit: U().id, p_uid: m.uid, p_status: 'ok' });
      if (inActive()) commit(e => e.log.push({ id: uid(), t: Date.now(), text: `${list.filter(x => x.status === 'pending').length} Tablets freigegeben` }));
      notifyMembers(); await loadMembers(); unitDlg(); return;
    }
    if (a === 'open') follow('hand');
    if (a === 'relogin') loginDlg(true);
    if (a === 'pw') passwdDlg();
    if (a === 'take') takeover();
    if (a === 'end') endForAll();
    if (a === 'name') nameDlg();
    if (a === 'as') changeAs();
    if (a === 'leave' && await confirmDlg(U().acc ? `Auf diesem Gerät abmelden? Zum erneuten Anmelden werden Kontoname und Passwort gebraucht.` : `Einheit „${U().name}“ auf diesem Tablet verlassen?`, U().acc ? 'Abmelden' : 'Verlassen', true)) { leave(); toast('Abgemeldet'); }
  });
}

// ---------------------------------------------------------------- Benutzerkonten (gemeinsam mit der Verwaltung: js/konten.js)
async function accLogin(name, pw, k) {
  sb = await api_();
  return signIn(name, pw, k, unit => { if (U()?.id && U().id !== unit) { disconnectUnit(); delete prefs.unitActive; delete prefs.unitFollowed; active = null; activeU = 0; } });
}
// Verwaltung (verwaltung/): alles Administrative liegt nur dort. Für die Nutzer ist sie eine getrennte Anwendung, deshalb führt von hier
// bewusst kein Link und kein Knopf dorthin (Simon, 23.12.2026).
// Auf diesem Gerät mit einem Benutzerkonto anmelden (Startseite „Anmelden“). force: auch wenn schon verbunden (Umstieg vom alten Link)
export function loginDlg(force = false) {
  if (U()?.id && ustate === 'ok' && !force) return unitDlg();
  const body = document.createElement('form'); body.className = 'form'; body.onsubmit = e => e.preventDefault();
  body.innerHTML = `<div class="hint">Mit dem Benutzerkonto anmelden, das ein Admin in der <b>Verwaltung</b> angelegt hat.</div>
    <label>Kontoname<input class="input" name="name" autocomplete="username" autocapitalize="off"></label>
    <label>Passwort<input class="input" name="pw" type="password" autocomplete="current-password"></label>
    <div class="row wrap"><button type="button" class="btn small" data-link>Stattdessen Einladungslink einfügen (Gast)</button></div>`;
  let busy = false;
  const go = async api => {
    if (busy) return false;
    const f = new FormData(body), name = String(f.get('name')).trim(), pw = String(f.get('pw'));
    if (!name || !pw) { toast('Bitte Kontoname und Passwort eingeben', 3500); return false; }
    if (!configured()) { toast('Keine Supabase-Verbindung eingerichtet', 5000); return false; }
    const btn = api.el?.querySelector('.btn.primary'); busy = true; if (btn) { btn.disabled = true; btn.textContent = 'Anmelden…'; }
    const reset = () => { busy = false; if (btn) { btn.disabled = false; btn.textContent = 'Anmelden'; } };
    try {
      const r = await accLogin(name, pw);
      api.close?.();
      if (r.mustChange && !await firstPwDlg(r.k)) { leave(); toast('Anmeldung abgebrochen – ohne eigenes Passwort ist kein Zugriff möglich', 5000); return false; }
      if (!prefs.guestAs) { const as = await asDlg({ cur: null }); if (as) applyAs(as); }
      await connectUnit();
      if (ustate === 'ok') { toast(`Angemeldet als ${U().accName} (${roleName(U().role)}) · Einheit „${U().name}“`, 4500); follow(true); }
      else unitDlg();
    } catch (err) { toast('Anmeldung fehlgeschlagen: ' + (err?.message || err), 6000); reset(); }
    return false;
  };
  const sh = sheet({ title: 'Anmelden', body, buttons: [{ label: 'Abbrechen' }, { label: 'Anmelden', cls: 'primary', onClick: go }] });
  body.querySelector('[name="pw"]').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); go(sh); } });
  body.querySelector('[data-link]').addEventListener('click', async () => {
    sh.close(); const c = await promptDlg('Einheit beitreten', '', 'Einladungslink einfügen'); if (c) joinUnit(c);
  });
}

// ---------------------------------------------------------------- Anzeige (Startseite + Kopfzeile)
export function render() {
  window.dispatchEvent(new Event('lk:heim'));   // Einsatzliste der Startseite
  const bar = $('#unitBar'), tag = $('#hostTag');
  const pending = isFixed() ? members.filter(m => m.status === 'pending').length : 0;
  const chip = $('#unitChip');
  if (chip) {
    // Startseite oben rechts: das auf diesem Tablet angemeldete Fahrzeug, darunter der Zustand der Einheit
    const v = prefs.myVeh, vname = v ? (v.label || v.text || '') : '', vsub = v?.label && v.text && v.text !== v.label ? v.text : '';
    const label = !U()?.id ? 'keine Einheit' : ({ pending: 'wartet auf Freigabe', blocked: 'gesperrt', invalid: 'Link ungültig', err: 'nicht erreichbar', offline: 'offline', busy: 'verbinde…' }[ustate] || `${online.length} online`);
    const sub = [vsub, U()?.id ? `Einheit ${esc(U().name)} · ${label}` : label].filter(Boolean).join(' · ');
    // Nur Anzeige im Kopf (weiß auf Blau): Fahrzeug wird ausschließlich über die Einstellungen gewählt
    chip.innerHTML = `<div class="unit-show">${U()?.id ? `<span class="sdot" data-state="${ustate}"></span>` : ''}<span class="uc-t"><b>${vname ? esc(vname) : 'Kein Fahrzeug'}</b><small>${vname ? sub : 'Fahrzeug in den Einstellungen festlegen' + (sub ? ' · ' + sub : '')}${pending ? ` · <b class="warn">${pending} Freigabe${pending > 1 ? 'n' : ''} offen</b>` : ''}</small></span></div>`;
  }
  vehImage(ustate === 'ok');
  const join = $('#joinBtn b');
  if (join) { join.textContent = U()?.id && ustate === 'ok' ? 'Einheit' : 'Anmelden'; }
  if (bar) {
    bar.innerHTML = U()?.id && active && ustate === 'ok' ? `<button class="btn primary unit-go" data-go>${active.ueb ? 'Laufende Übung' : 'Laufender Einsatz'}: ${esc(active.title)} – ${ohneMich() ? 'dieses Tablet ist nicht eingeteilt, trotzdem öffnen' : 'öffnen'}</button>` : '';
    bar.hidden = !bar.innerHTML;
  }
  if (tag) {
    const inUnit = active && S.e?.sync?.room === active.room;
    tag.hidden = !inUnit;
    tag.textContent = (isHost() ? 'Host' : 'Einheit') + (pending ? ` · ${pending} ⚠` : '');
    tag.classList.toggle('me', isHost());
  }
}
document.addEventListener('click', e => {
  if (e.target.closest('[data-unit]') || e.target.closest('#hostTag')) unitDlg();
  if (e.target.closest('[data-go]')) follow('hand');
});
