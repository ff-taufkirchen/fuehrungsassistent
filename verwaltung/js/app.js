// Verwaltung: Feuerwehrpläne, Zugänge, Fahrzeuge, Rückmeldungen und Technik der Einheit pflegen (eigene App unter verwaltung/).
// Alles Administrative liegt nur hier, Führungsassistent (FA) und Förderstrecke führen bewusst nicht hierher (getrennte Anwendung).
// Gleiche Datenbank, Konten und Verschlüsselung wie der FA. Im selben Browser gilt dessen Anmeldung mit.
// Rechte: Admins alles, Führungskräfte mit Personenkonto Pläne und Fahrzeuge, Rückmeldungen nur Empfänger-Geräte. Konten, Geräte und Pläne sichert der Server ab
// (SQL in js/sync.js). Die Fahrzeugliste darf auf dem Server jedes Gerät der Einheit ändern, weil die Förderstrecken-App sie mitbenutzt.
import { prefs, savePrefs } from '../../js/state.js';
import { $, esc, toast, sheet, confirmDlg, newsDlg, newsUnread } from '../../js/util.js';
import { anleitungDlg } from '../../js/anleitung.js';
import { api, configured, sbError, dropChannel } from '../../js/sync.js';
import { KIND, roleName, sqlHint, signIn, firstPwDlg, newAccountDlg, resetDlg, passwdDlg } from '../../js/konten.js';
import { enableManage, planLib, openViewer, plans } from '../../js/plaene.js';
import { loadFleet, saveVehicle, removeVehicle, VORRANG } from '../../js/fahrzeuge.js';
import { readImage, saveImage, removeImage, loadImage } from '../../js/fahrzeugbild.js';
import { TILES, tileOn, tilesOf } from '../../js/kacheln.js';
import { LOAD, loadOf, sameVeh, vehLabel } from '../../foerderstrecke/js/team.js';
import { normOf, moduleOf } from '../../foerderstrecke/js/norm.js';
import { fbStatus, feedbackPage } from './meldungen.js';
import { techPage, createUnit, setupDlg } from './technik.js';
import { assignDlg, loadAssigned } from './zuordnen.js';
import { useOf, waiting, isOld, group, without } from './geraete.js';
import { exercisePage } from './uebungen.js';
import { checklistPage } from './checklisten.js';
import { logbookPage } from './flugbuch.js';
import { NUR_ADMIN } from '../../flugcheck/js/flugbuch.js';
import { APP_VERSION, NEUES } from './neues.js';

const page = $('#page'), U = () => prefs.unit, NEWS_KEY = 'vw:news';
const TABS = { plaene: ['Feuerwehrpläne', plansPage], zugaenge: ['Zugänge', accessPage], fahrzeuge: ['Fahrzeuge', fleetPage], checklisten: ['Checklisten', checklistPage], uebungen: ['Übungen', (box, here) => exercisePage(box, here, tell)], flugbuch: ['Flugbuch', logbookPage],
  meldungen: ['Rückmeldungen', (box, here) => feedbackPage(box, here, fb, drawTabs)], technik: ['Technik', techPage] };
let st = 'busy', msg = '', myUid = null;           // st: busy | login | ok | offline | err | lost | denied
let drawPlans = null, gen = 0;                     // gen: Antworten für eine inzwischen verlassene Seite verwerfen
let planQ = '', fleet = [], fleetQ = '';
let fb = { reader: false, any: true, open: 0 };    // Rückmeldungen: liest dieses Gerät mit?

const isAdmin = () => ['admin', 'fixed'].includes(U()?.role);
const allowed = () => isAdmin() || (U()?.role === 'lead' && U()?.kind === 'person');
const may = t => (['plaene', 'fahrzeuge', 'checklisten'].includes(t) ? allowed() : t === 'meldungen' ? isAdmin() || fb.reader : t === 'flugbuch' ? NUR_ADMIN && U()?.role === 'admin' : isAdmin());
const tab = () => { const t = location.hash.slice(1); return TABS[t] && may(t) ? t : Object.keys(TABS).find(may); };
const when = t => new Date(t).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });

// iOS ab 26 rechnet Home-Bildschirm-Apps um die Statusleiste zu niedrig und verwischt oben die erste Zeile (WebKit 313800, wie in
// foerderstrecke/js/app.js). Die Kopfzeile rückt dann tiefer. Unten bleibt nichts frei, weil hier das ganze Dokument scrollt.
const fitIos = () => document.documentElement.classList.toggle('short', !!navigator.standalone && innerHeight > innerWidth && innerWidth === screen.width && screen.height - innerHeight >= 30);
fitIos(); window.addEventListener('resize', fitIos);

// Der FA kann im selben Browser offen sein und dieselben Einstellungen ändern: Stand übernehmen, damit hier nichts Altes zurückgeschrieben wird
window.addEventListener('storage', ev => {
  if (ev.key !== 'lk:prefs') return;
  const old = U()?.id + '|' + U()?.acc; let p; try { p = JSON.parse(ev.newValue) || {}; } catch { return; }
  for (const k of Object.keys(prefs)) if (!(k in p)) delete prefs[k];
  Object.assign(prefs, p);
  if (old !== U()?.id + '|' + U()?.acc) start();
});

// ---------------------------------------------------------------- Zugang
async function start() {
  if (!U()?.id) { st = 'login'; return render(); }
  if (st !== 'ok') { st = 'busy'; render(); }
  try {
    if (!configured()) throw new Error('Keine Supabase-Verbindung eingerichtet');
    const sb = await api(); myUid = sb._uid;
    const { data, error } = await sb.from('lk_members').select('status,role,name,updated').eq('unit', U().id).eq('uid', myUid);
    if (error) throw error;
    const me = data?.[0];
    if (me?.status !== 'ok') { if (me?.status !== 'pending') window.dispatchEvent(new Event('lk:unitlost')); st = 'lost'; return render(); }   // Pläne der Einheit löschen wie im FA
    if (me.role && me.role !== U().role) { prefs.unit = { ...U(), role: me.role }; savePrefs(); }
    // „zuletzt gestartet“ in der Geräteliste: der FA meldet sich bei jedem Start, hier genügt einmal je Stunde
    if (me.role !== 'guest' && Date.now() - new Date(me.updated) > 36e5) sb.rpc('lk_join', { p_unit: U().id, p_key: U().key, p_dev: me.name }).then(() => {}, () => {});
    const old = JSON.stringify(fb); if (me.role !== 'guest') fb = await fbStatus().catch(() => fb); else fb = { reader: false, any: true, open: 0 };
    const was = st; st = allowed() || fb.reader ? 'ok' : 'denied'; msg = '';
    if (was === 'ok' && st === 'ok' && old !== JSON.stringify(fb)) drawTabs();
    if (was !== st) render(); else if (st === 'ok') window.dispatchEvent(new Event('lk:unitok'));   // Pläne abgleichen
  } catch (err) { st = navigator.onLine === false ? 'offline' : 'err'; msg = sbError(err); render(); }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && U()?.id) start(); });
window.addEventListener('online', () => start());
window.addEventListener('hashchange', () => render());

async function login(name, pw) {
  if (!configured()) throw new Error('Keine Supabase-Verbindung eingerichtet');   // trägt auch die feste Verbindung der Wehr ein
  const r = await signIn(name, pw, null, unit => { if (U()?.id && U().id !== unit) { delete prefs.unitActive; delete prefs.unitFollowed; } }, prefs.devName || `${name} · Verwaltung`);
  if (r.mustChange && !await firstPwDlg(r.k)) { await logout(); toast('Anmeldung abgebrochen – ohne eigenes Passwort ist kein Zugriff möglich', 5000); return; }
  await start();
}
async function logout() {
  const u = U(); if (!u) return;
  try { await (await api()).rpc('lk_leave', { p_unit: u.id }); } catch { /* offline: Gerät bleibt beim Server gelistet */ }
  for (const k of ['unit', 'unitActive', 'unitFollowed', 'accPrefsSent']) delete prefs[k];
  savePrefs(); window.dispatchEvent(new Event('lk:unitlost'));   // Pläne der Einheit vom Gerät löschen
  st = 'login'; render();
}
// Andere Geräte sofort informieren (sonst merken sie es binnen 2 Minuten; der Server sperrt in jedem Fall sofort)
async function tell(p = { type: 'members' }) {
  let ch; try { const sb = await api(); ch = sb.channel(`lk:${U().id}:u`, { config: { private: true, broadcast: { self: false } } }); await ch.httpSend('unit', p); }
  catch (err) { console.warn('Hinweis an Geräte', err?.message); } finally { dropChannel(ch); }
}

// ---------------------------------------------------------------- Seite
function render() {
  const g = ++gen, ok = st === 'ok' || (['offline', 'err'].includes(st) && allowed());
  if (drawPlans) { window.removeEventListener('lk:plans', drawPlans); drawPlans = null; }
  $('#who').textContent = U()?.id && st !== 'login' ? `${U().accName || U().acc || 'Dieses Gerät'} · ${roleName(U().role)} · ${U().name}` : 'Pläne, Zugänge, Fahrzeuge und Technik';
  $('#tabs').hidden = !ok; if (ok) drawTabs();
  window.scrollTo(0, 0); page.innerHTML = '';
  if (!ok) return gate();
  if (st !== 'ok') {
    const n = document.createElement('div'); n.className = 'vw-note'; n.innerHTML = `<span>${st === 'offline' ? 'Keine Internetverbindung.' : esc(msg || 'Server nicht erreichbar.')}</span><button class="btn small">Erneut versuchen</button>`;
    n.querySelector('button').onclick = () => start(); page.append(n);
  }
  const box = document.createElement('div'); page.append(box);
  TABS[tab()][1](box, () => g === gen);
  const f = document.createElement('p'); f.className = 'vw-foot';
  f.innerHTML = `Version ${APP_VERSION} · <a href="#" data-f="anl">Anleitung</a> · <a href="#" data-f="news">Was ist neu${newsUnread(NEWS_KEY, NEUES) ? ' <span class="badge">neu</span>' : ''}</a>${U().acc ? ' · <a href="#" data-f="pw">Eigenes Passwort ändern</a>' : ''} · <a href="#" data-f="out">Abmelden</a>`;
  f.addEventListener('click', e => {
    const a = e.target.closest('[data-f]')?.dataset.f; if (!a) return; e.preventDefault();
    if (a === 'anl') anleitungDlg('adm', 'QuickStart Verwaltung');
    if (a === 'news') { newsDlg(NEWS_KEY, NEUES); f.querySelector('.badge')?.remove(); }
    if (a === 'pw') passwdDlg();
    if (a === 'out') askLogout();
  });
  page.append(f);
}
function drawTabs() {
  const t = tab(), el = $('#tabs');
  el.innerHTML = Object.entries(TABS).filter(([k]) => may(k)).map(([k, [n]]) => `<a href="#${k}" class="${k === t ? 'on' : ''}" ${k === t ? 'aria-current="page"' : ''}>${n}${k === 'meldungen' && fb.reader && fb.open ? ` <span class="badge">${fb.open}</span>` : ''}</a>`).join('');
  const on = el.querySelector('.on'); if (on && el.scrollWidth > el.clientWidth) el.scrollLeft = on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2;
}
async function askLogout() {
  if (await confirmDlg('Abmelden? Der Führungsassistent wird in diesem Browser mit abgemeldet, die Feuerwehrpläne werden hier gelöscht.', 'Abmelden', true)) logout();
}
function gate() {
  const c = document.createElement('div'); c.className = 'vw-card'; page.append(c);
  if (st === 'busy') { c.innerHTML = '<p class="hint">Wird geladen…</p>'; return; }
  if (st === 'denied') {
    c.innerHTML = `<h2>Kein Zugriff</h2><p>${U().role === 'guest' ? 'Gäste können hier nichts ändern.' : `Das Gerätekonto „${esc(U().accName || U().acc || '')}“ kann hier nichts ändern.`} Pläne und Fahrzeuge pflegen Führungskräfte mit Personenkonto, Zugänge nur Admins.</p><p class="hint">Auf einem Fahrzeugtablet am besten angemeldet bleiben und die Verwaltung am PC öffnen.</p><button class="btn">Hier mit anderem Konto anmelden</button>`;
    c.querySelector('button').onclick = askLogout; return;
  }
  if (st === 'offline' || st === 'err') { c.innerHTML = `<h2>Keine Verbindung</h2><p>${esc(msg || 'Server nicht erreichbar.')}</p><button class="btn primary">Erneut versuchen</button>`; c.querySelector('button').onclick = () => start(); return; }
  c.innerHTML = `<h2>Anmelden</h2>${st === 'lost' ? '<p class="hint warn-box">Dieses Gerät hat keinen Zugriff mehr auf die Einheit. Bitte neu anmelden.</p>' : '<p class="hint">Mit demselben Benutzerkonto wie im Führungsassistenten.</p>'}
    <form class="form"><label>Kontoname<input class="input" name="name" autocomplete="username" autocapitalize="off" required></label>
    <label>Passwort<input class="input" name="pw" type="password" autocomplete="current-password" required></label><button class="btn primary">Anmelden</button></form>
    <details class="vw-first"><summary>Erste Einrichtung</summary><p class="hint">Nur nötig, wenn es für die Feuerwehr noch keine Einheit gibt.</p><div class="list"><button class="list-btn" data-x="new">Neue Einheit anlegen</button><button class="list-btn" data-x="sb">Supabase-Verbindung und SQL</button></div></details>`;
  c.querySelector('[data-x=new]').onclick = () => createUnit(async () => { await start(); location.hash = '#zugaenge'; firstAdmin(); });
  c.querySelector('[data-x=sb]').onclick = () => { configured(); setupDlg(); };
  c.querySelector('form').addEventListener('submit', async e => {
    e.preventDefault(); const f = e.target.elements, b = c.querySelector('.btn.primary'), name = f.name.value.trim(); if (!name || !f.pw.value) return;
    b.disabled = true; b.textContent = 'Anmelden…';
    try { await login(name, f.pw.value); } catch (err) { toast('Anmeldung fehlgeschlagen: ' + (err?.message || err), 6000); }
    b.disabled = false; b.textContent = 'Anmelden';
  });
}

// ---------------------------------------------------------------- Feuerwehrpläne (js/plaene.js)
function plansPage(box) {
  box.innerHTML = `<h2>Feuerwehrpläne</h2><p class="hint">Änderungen kommen auf alle Geräte der Einheit. „Daten“ öffnet Adresse, Schlüsseldepot und Ansprechpartner.</p>
    <div class="vw-bar"><input class="input" type="search" placeholder="Plan, Nummer oder Adresse" aria-label="Plan suchen" value="${esc(planQ)}"></div><div data-lib></div>`;
  drawPlans = planLib(box.querySelector('[data-lib]'), id => openViewer(id), () => planQ.trim().toLowerCase());
  box.querySelector('input').addEventListener('input', e => { planQ = e.target.value; drawPlans?.(); });
}

// ---------------------------------------------------------------- Zugänge: Benutzerkonten, angemeldete Geräte, Einladungslinks (nur Admins)
// Altes Stammgerät oder neue Einheit ohne Konto: zuerst das Admin-Konto, dieses Gerät meldet sich gleich damit an
const firstAdmin = () => newAccountDlg({ bootstrap: true, done: async (n, pw, k) => { await signIn(n, pw, k); await start(); render(); } });
async function accessPage(box, here) {
  box.innerHTML = `<h2>Zugänge</h2><p class="hint">Wer sich anmelden darf und auf welchen Geräten das Konto gerade angemeldet ist. Zum Ändern antippen.</p>
    <div class="vw-bar"><button class="btn primary" data-new>+ Benutzerkonto anlegen</button></div><div data-l><p class="hint">Wird geladen…</p></div>`;
  const el = box.querySelector('[data-l]'); let acc = [], dev = [], info = {}, cars = [], given = {};
  const load = async () => {
    try {
      const sb = await api(), [a, m, i, v, z] = await Promise.all([sb.rpc('lk_acc_list', { p_unit: U().id }), sb.from('lk_members').select('uid,name,role,status,acc,updated').eq('unit', U().id), sb.rpc('lk_info', { p_unit: U().id }), loadFleet().catch(() => null), loadAssigned().catch(() => ({}))]);
      if (a.error || m.error || i.error) throw a.error || m.error || i.error;
      acc = a.data || []; dev = m.data || []; info = i.data || {}; cars = v?.list || []; given = z;
    } catch (err) { if (here()) el.innerHTML = `<div class="vw-note"><span>${esc(sqlHint(err))}</span></div>`; return; }
    if (here()) draw();
  };
  const accRow = (a, l) => `<div class="vw-acc"><button class="vw-row ${a.disabled ? 'off' : ''}" data-login="${esc(a.login)}"><span class="t"><b>${esc(a.name)}</b> <span class="role-chip ${a.role}">${roleName(a.role)}</span>
      <small>${[a.mine && 'Dein Konto', !l.length && 'nirgends angemeldet', a.kind === 'device' && a.plans_offline === false && 'Pläne nicht offline', a.disabled && '<span class="warn">gesperrt</span>', a.must_change && '<span class="warn">Startpasswort noch nicht geändert</span>',
        a.locked && '<span class="warn">wegen Fehlversuchen vorübergehend gesperrt</span>', a.kind === 'device' && l.length > 1 && `<span class="warn">${l.length} Anmeldungen, üblich ist eine. Ältere stammen meist von einer Neuinstallation.</span>`].filter(Boolean).join(' · ')}</small></span></button>${l.map(m => devRow(m, a)).join('')}</div>`;
  const devRow = (m, a) => {
    const u = useOf(m.name, cars), w = waiting(m, given[m.uid]);
    const note = w ? `<span class="warn">wartet auf Übernahme: ${esc(w)}</span>` : u.kind === 'veh' && !u.veh && m.role !== 'guest' ? '<span class="warn">nicht in der Fahrzeugliste</span>' : !u.kind && a?.kind === 'device' ? '<span class="warn">keinem Fahrzeug zugeordnet</span>' : '';
    const st = m.status === 'pending' ? '<span class="warn">wartet auf Freigabe</span>' : m.status === 'blocked' ? '<span class="warn">gesperrt</span>' : '';
    return `<button class="vw-row dev ${m.status === 'blocked' ? 'off' : ''}" data-uid="${esc(m.uid)}"><span class="ic" aria-hidden="true">${{ veh: '🚒', person: '👤', work: '🗂️', adm: '⚙️' }[u.kind] || '📱'}</span><span class="t"><b>${esc(u.text)}</b>
      <small>${[m.uid === myUid && 'dieses Gerät', st, note, `zuletzt gestartet ${when(m.updated)}`, isOld(m) && '<span class="warn">lange nicht genutzt</span>'].filter(Boolean).join(' · ')}</small></span></button>`;
  };
  const draw = () => {
    const g = group(dev, acc), of = k => acc.filter(a => (a.kind === 'person') === k).map(a => accRow(a, g.byAcc.get(a.login))).join(''), no = without(dev, cars);
    el.innerHTML = `${g.guests.length ? `<h3>Gäste</h3><div class="vw-acc">${g.guests.map(m => devRow(m)).join('')}</div>` : ''}
      <h3>Gerätekonten</h3>${of(false) || '<p class="hint">Noch kein Gerätekonto, z. B. für das HLF-iPad oder den Großbildschirm.</p>'}
      ${no.length ? `<p class="hint">Fahrzeuge ohne angemeldetes Gerät: ${no.map(f => esc(vehLabel(f))).join(', ')}</p>` : ''}
      <h3>Personen</h3>${of(true) || '<p class="hint">Noch kein Personenkonto.</p>'}
      ${g.rest.length ? `<h3>Ohne Benutzerkonto</h3><p class="hint">Alte Stammgeräte. Bitte dort mit einem Benutzerkonto anmelden.</p><div class="vw-acc">${g.rest.map(m => devRow(m)).join('')}</div>` : ''}
      <p class="hint">Jeder Browser und jede App auf dem Home-Bildschirm zählt als eigene Anmeldung. Ein iPhone kann deshalb mehrfach erscheinen.</p>
      <h3>Einladungslinks</h3><p class="hint">Gäste lädt der Führungsassistent im laufenden Einsatz per Link ein. Ist ein Link in falsche Hände geraten, hier neue erzeugen.</p>
      <div class="list"><button class="list-btn" data-k="renew">Einladungslinks erneuern (alte werden ungültig)</button>
      ${U().role === 'admin' && !info.links_off ? `<button class="list-btn" data-k="off">Alte Stammgerät-Links abschalten${info.legacy ? ` (noch ${legacy()} ohne Konto)` : ''}</button>` : ''}</div>`;
  };
  const legacy = () => (info.legacy === 1 ? '1 Gerät' : `${info.legacy} Geräte`);
  const links = async k => {
    if (k === 'renew' && !await confirmDlg('Neue Einladungslinks erzeugen? Bisherige Links funktionieren dann nicht mehr. Bereits verbundene Geräte bleiben verbunden.', 'Erneuern')) return;
    if (k === 'off' && !await confirmDlg(`Alte Stammgerät-Links abschalten? ${info.legacy ? `${legacy()} ohne Benutzerkonto: Zugriff endet sofort, danach mit einem Konto anmelden. ` : ''}Neue Geräte kommen dann nur noch über Benutzerkonten dazu, Gäste weiter über Gast-Links.`, 'Abschalten', true)) return;
    try {
      const sb = await api(), { data, error } = k === 'renew' ? await sb.rpc('lk_keys', { p_unit: U().id, p_renew: true }) : await sb.rpc('lk_links_off', { p_unit: U().id, p_on: true });
      if (error) throw error;
      if (k === 'renew' && U().role === 'fixed' && data?.fixed_key) { prefs.unit = { ...U(), key: data.fixed_key }; savePrefs(); }
    } catch (err) { return toast(sqlHint(err), 6000); }
    changed(k === 'renew' ? 'Einladungslinks erneuert' : 'Alte Stammgerät-Links abgeschaltet');
  };
  const changed = async text => { toast(text, 3500); tell(); await load(); };
  box.querySelector('[data-new]').onclick = () => {
    if (U().role === 'fixed' && !acc.some(a => a.role === 'admin' && !a.disabled)) return firstAdmin();
    newAccountDlg({ done: load });
  };
  el.addEventListener('click', async e => {
    const row = e.target.closest('[data-login]');
    if (row) { const a = acc.find(x => x.login === row.dataset.login); if (a) accountDlg(a, changed, load); return; }
    const k = e.target.closest('[data-k]')?.dataset.k; if (k) return links(k);
    const m = dev.find(x => x.uid === e.target.closest('[data-uid]')?.dataset.uid); if (m) deviceDlg(m, acc.find(a => a.login === m.acc), changed, load);
  });
  await load();
}
// Ein angemeldetes Gerät: zuordnen, sperren, entfernen. Admin-Geräte entfernt nur derselbe Admin (Server: lk_remove_member)
function deviceDlg(m, a, changed, reload) {
  const me = m.uid === myUid, adm = m.role === 'admin', btn = (x, t, c = '') => `<button class="list-btn ${c}" data-m="${x}">${t}</button>`;
  const s = sheet({ title: m.name || 'Gerät', body: `<p class="hint">${a ? `Angemeldet mit „${esc(a.name)}“` : m.role === 'guest' ? 'Gast, wird beim Einsatzende automatisch entfernt' : 'Altes Stammgerät ohne Benutzerkonto'} · zuletzt gestartet ${when(m.updated)}${me ? ' · dieses Gerät' : ''}</p><div class="list">
    ${m.status === 'pending' ? btn('ok', 'Freigeben') : m.status === 'blocked' ? btn('ok', 'Entsperren') : btn('as', 'Fahrzeug oder Person zuordnen')}
    ${me || adm || m.status === 'blocked' ? '' : btn('blocked', m.status === 'pending' ? 'Ablehnen' : 'Sperren (z. B. bei Verlust)')}
    ${me || (adm && !a?.mine) ? '' : btn('remove', 'Abmelden und entfernen', 'danger')}</div>
    ${me ? '<p class="hint">Dieses Gerät meldest du unten auf der Seite über „Abmelden“ ab.</p>' : adm && !a?.mine ? '<p class="hint">Geräte eines anderen Admins lassen sich nur über sein Benutzerkonto abmelden.</p>' : ''}` });
  s.body.addEventListener('click', async e => {
    const x = e.target.closest('[data-m]')?.dataset.m; if (!x) return;
    if (x === 'as') { s.close(); return assignDlg(m, p => { tell(p); reload(); }); }
    if (x === 'blocked' && !await confirmDlg(`„${m.name}“ sperren? Das Gerät verliert sofort den Zugriff auf Einheit und Einsätze.`, 'Sperren', true)) return;
    if (x === 'remove' && !await confirmDlg(`„${m.name}“ entfernen? ${m.role === 'guest' ? 'Das Gast-Gerät wird getrennt.' : m.role === 'fixed' ? 'Mit einem gültigen Stammgerät-Link kann es wieder beitreten.' : 'Das Gerät wird abgemeldet, mit dem Benutzerkonto kann es sich wieder anmelden. Soll das nicht möglich sein, das Konto sperren.'}`, 'Entfernen', true)) return;
    try {
      const sb = await api(), { error } = x === 'remove' ? await sb.rpc('lk_remove_member', { p_unit: U().id, p_uid: m.uid }) : await sb.rpc('lk_set_member', { p_unit: U().id, p_uid: m.uid, p_status: x });
      if (error) throw error;
    } catch (err) { return toast(sqlHint(err), 6000); }
    s.close(); changed(`${m.name}: ${{ ok: 'freigegeben', blocked: 'gesperrt', remove: 'entfernt' }[x]}`);
  });
}
function accountDlg(a, changed, reload) {
  const admin = a.role === 'admin', off = a.plans_offline === false;
  const s = sheet({ title: a.name, body: `<p class="hint">${KIND[a.kind] === 'Gerät' ? 'Gerätekonto, bleibt dauerhaft angemeldet' : 'Personenkonto'} · ${roleName(a.role)}</p><div class="list">
    <button class="list-btn" data-x="pw">Neues Passwort vergeben</button>
    ${a.mine ? '' : `<button class="list-btn" data-x="role">${admin ? 'Zur Führungskraft machen' : 'Zum Admin machen'}</button>`}
    ${a.kind === 'device' ? `<button class="list-btn" data-x="plans">Feuerwehrpläne auf dem Gerät ${off ? 'wieder dauerhaft speichern' : 'nicht mehr dauerhaft speichern'}</button>` : ''}
    ${a.mine ? '<p class="hint">Das eigene Konto lässt sich nicht sperren, löschen oder herabstufen.</p>' : `<button class="list-btn" data-x="${a.disabled ? 'on' : 'off'}">${a.disabled ? 'Entsperren' : 'Sperren'}</button><button class="list-btn danger" data-x="del">Löschen</button>`}</div>` });
  s.body.addEventListener('click', async e => {
    const x = e.target.closest('[data-x]')?.dataset.x; if (!x) return;
    if (x === 'pw') { s.close(); return resetDlg(a, out => { if (out) tell(); reload(); }); }
    const lose = a.devices === 1 ? 'Das damit angemeldete Gerät verliert sofort den Zugriff. ' : a.devices ? `${a.devices} damit angemeldete Geräte verlieren sofort den Zugriff. ` : '';
    const ask = {
      role: [`„${a.name}“ ${admin ? 'zur Führungskraft machen? Konten verwalten geht dann nicht mehr.' : 'zum Admin machen? Admins können Konten anlegen, sperren und Passwörter vergeben.'}`, 'Ändern'],
      off: [`Konto „${a.name}“ sperren? ${lose}Entsperren ist jederzeit möglich.`, 'Sperren', true],
      del: [`Konto „${a.name}“ löschen? ${lose}`, 'Löschen', true],
      plans: off ? null : [`Feuerwehrpläne auf „${a.name}“ nicht mehr dauerhaft speichern? Das Gerät löscht sie beim nächsten Abgleich und bekommt nur noch den Plan des laufenden Einsatzes.`, 'Ausschalten', true],
    }[x];
    if (ask && !await confirmDlg(...ask)) return;
    const unit = { p_unit: U().id, p_login: a.login };
    try {
      const sb = await api(), { error } = x === 'del' ? await sb.rpc('lk_acc_delete', unit) : x === 'plans' ? await sb.rpc('lk_acc_plans', { ...unit, p_on: off })
        : await sb.rpc('lk_acc_update', { ...unit, p_role: x === 'role' ? (admin ? 'lead' : 'admin') : a.role, p_disabled: x === 'off' ? true : x === 'on' ? false : a.disabled });
      if (error) throw error;
    } catch (err) { return toast(sqlHint(err), 6000); }
    s.close(); changed({ del: 'Konto gelöscht', off: 'Konto gesperrt', on: 'Konto entsperrt', role: 'Rolle geändert', plans: off ? 'Pläne werden wieder dauerhaft gespeichert' : 'Pläne werden nicht mehr dauerhaft gespeichert' }[x]);
  });
}

// ---------------------------------------------------------------- Fahrzeuge (js/fahrzeuge.js)
const loadText = f => { const l = loadOf(f, [f]); return l ? Object.entries(LOAD).filter(([k]) => l[k] > 0 || f[k] != null).map(([k, n]) => `${l[k]} ${n}`).join(' · ') + (l.norm ? ' (mit Normbeladung)' : '') : 'Beladung nicht bekannt'; };
async function fleetPage(box, here) {
  box.innerHTML = `<h2>Fahrzeuge</h2><p class="hint">Diese Liste erscheint im Führungsassistenten bei „Mein Fahrzeug“ und in der Förderstrecken-App bei Fahrzeugen und Beladung.</p>
    <div class="vw-bar"><button class="btn primary" data-new>+ Fahrzeug anlegen</button><input class="input" type="search" placeholder="Fahrzeug suchen" aria-label="Fahrzeug suchen" value="${esc(fleetQ)}"></div><div data-l><p class="hint">Wird geladen…</p></div>`;
  const el = box.querySelector('[data-l]'); let bad = 0, ready = false;
  const draw = () => {
    if (!ready) return;
    const q = fleetQ.trim().toLowerCase(), l = fleet.filter(f => !q || `${f.name} ${f.typ || ''}`.toLowerCase().includes(q));
    el.innerHTML = (bad ? `<div class="vw-note"><span>${bad} Einträge lassen sich mit dem Schlüssel dieses Geräts nicht lesen.</span></div>` : '')
      + (l.map(f => `<button class="vw-row" data-id="${esc(f.id)}"><span class="t"><b>${esc(f.name)}</b>${f.typ ? ` <span class="role-chip">${esc(f.typ)}</span>` : ''}${VORRANG[f.vor] ? ` <span class="role-chip vw-vor">Vorrang ${VORRANG[f.vor]}</span>` : ''}<small>${esc(loadText(f))}</small></span></button>`).join('') || `<p class="hint">${q ? 'Kein Fahrzeug gefunden.' : 'Noch kein Fahrzeug angelegt.'}</p>`);
  };
  const load = async () => {
    try { const r = await loadFleet(); fleet = r.list; bad = r.bad; ready = true; } catch (err) { if (here()) el.innerHTML = `<div class="vw-note"><span>${esc(sbError(err))}</span></div>`; return; }
    if (here()) draw();
  };
  box.querySelector('input').addEventListener('input', e => { fleetQ = e.target.value; draw(); });
  box.querySelector('[data-new]').onclick = () => { if (ready) vehicleDlg(null, load); else toast('Die Liste ist noch nicht geladen', 3000); };   // sonst fielen doppelte Rufnamen nicht auf
  el.addEventListener('click', e => { const f = fleet.find(x => x.id === e.target.closest('[data-id]')?.dataset.id); if (f) vehicleDlg(f, load); });
  await load();
}
function vehicleDlg(f, done) {
  const v = f || {}, b = document.createElement('form'); b.className = 'form'; b.onsubmit = e => e.preventDefault();
  b.innerHTML = `<label>Funkrufname<input class="input" name="name" maxlength="60" value="${esc(v.name || '')}" placeholder="z. B. Florian Taufkirchen 40/1" autocomplete="off"></label>
    <label>Fahrzeugtyp<input class="input" name="typ" maxlength="30" value="${esc(v.typ || '')}" placeholder="z. B. HLF 20" autocomplete="off"></label>
    <h4 class="list-head">Vorrang auf der Lagekarte</h4>
    <div class="vw-stufen">${[['', 'Normal'], ...Object.entries(VORRANG)].map(([k, n]) => `<label class="check"><input type="radio" name="vor" value="${k}" ${(VORRANG[v.vor] ? String(v.vor) : '') === k ? 'checked' : ''}> ${n}</label>`).join('')}</div>
    <p class="hint">Beim Platzieren alarmierter Kräfte kommt zuerst Stufe 1, dann 2, dann 3, danach alle anderen. Innerhalb einer Stufe zählt die Reihenfolge der Ankunft oder Alarmierung.</p>
    <h4 class="list-head">Bild für die Startseite</h4>
    <div class="vw-img"><div data-img><span class="hint">Kein Bild</span></div><div><button type="button" class="btn small" data-pick>Bild wählen</button> <button type="button" class="btn small danger" data-noimg hidden>Entfernen</button>
      <p class="hint">Seitenansicht als SVG-Datei, auch PNG oder JPG. Leerer Rand wird abgeschnitten. Zu sehen auf allen Tablets, die diesem Fahrzeug zugeordnet sind.</p></div></div>
    <h4 class="list-head">Kacheln auf der Startseite</h4>
    <div class="vw-tiles">${TILES.map(t => `<label class="check"><input type="checkbox" name="k_${t.id}" ${tileOn(v.tiles, t) ? 'checked' : ''}> ${esc(t.name)}</label>`).join('')}</div>
    <p class="hint">Gilt für Tablets, die diesem Fahrzeug zugeordnet sind. „Neuer Einsatz“, „Einstellungen“ und „Anmelden“ sind immer da.</p>
    <h4 class="list-head">Beladung für die Wasserförderung</h4>
    <div class="grid2 form">${Object.entries(LOAD).map(([k, n]) => `<label>${n}<input class="input" name="${k}" type="number" inputmode="numeric" min="0" max="999" value="${v[k] ?? ''}"></label>`).join('')}</div>
    <p class="hint" data-norm></p><button type="button" class="btn small" data-mod hidden></button>`;
  const E = b.elements, hint = () => {
    const n = normOf(E.typ.value), m = moduleOf(E.typ.value), mb = b.querySelector('[data-mod]');
    for (const k of Object.keys(LOAD)) E[k].placeholder = n?.[k] ?? '';
    b.querySelector('[data-norm]').textContent = n ? 'Graue Zahlen: Mindestausrüstung nach Norm. Sie gelten, solange das Feld leer ist.' : 'Für diesen Typ ist keine Normbeladung hinterlegt. Leere Felder zählen als nicht vorhanden.';
    mb.hidden = !m; mb.textContent = m ? `${m.name} eintragen (${m.b} B)` : ''; mb.onclick = () => { for (const k of Object.keys(LOAD)) E[k].value = m[k]; };
  };
  E.typ.addEventListener('input', hint); hint();
  // Bild: undefined = unverändert, null = entfernt, sonst das neue Bild. Gespeichert wird erst mit „Speichern“
  let pic, reading = false;
  const drawImg = src => { const el = b.querySelector('[data-img]'); el.innerHTML = '<span class="hint">Kein Bild</span>'; if (src) { const i = new Image(); i.alt = 'Fahrzeugbild'; i.src = src; el.replaceChildren(i); } b.querySelector('[data-noimg]').hidden = !src; };
  if (v.img) { b.querySelector('[data-img]').innerHTML = '<span class="hint">Wird geladen…</span>'; b.querySelector('[data-noimg]').hidden = false; loadImage(v.img).then(s => { if (pic === undefined) { drawImg(s); b.querySelector('[data-noimg]').hidden = false; } }).catch(() => { if (pic === undefined) b.querySelector('[data-img]').innerHTML = '<span class="hint">Bild nicht geladen</span>'; }); }
  b.querySelector('[data-noimg]').onclick = () => { pic = null; drawImg(null); };
  b.querySelector('[data-pick]').onclick = () => {
    const inp = document.createElement('input'); inp.type = 'file';   // ohne accept: iPhone und iPad lassen SVG-Dateien sonst je nach Ablage nicht auswählen
    inp.onchange = async () => { const file = inp.files[0]; if (!file) return; reading = true; try { pic = await readImage(file); drawImg(pic); } catch (err) { toast(err.message, 5000); } finally { reading = false; } };
    inp.click();
  };
  // Neues Bild zuerst ablegen, dann das Fahrzeug darauf zeigen lassen, zuletzt das alte löschen
  const store = async d => {
    if (pic === undefined) return saveVehicle(d);
    const id = pic ? await saveImage(pic) : null;
    try { await saveVehicle({ ...d, img: id }); } catch (err) { removeImage(id).catch(() => {}); throw err; }
    removeImage(v.img).catch(() => {});
  };
  const run = async fn => { try { await fn(); } catch (err) { toast(err?.stale ? err.message : sbError(err), 6000); if (err?.stale) { await done(); return true; } return false; } await done(); return true; };
  sheet({ title: f ? 'Fahrzeug ändern' : 'Fahrzeug anlegen', body: b, buttons: [
    ...(f ? [{ label: 'Löschen', cls: 'danger', onClick: async () => await confirmDlg(`„${vehLabel(f)}“ aus der Fahrzeugliste löschen?`, 'Löschen', true) && run(async () => { await removeVehicle(f); removeImage(f.img).catch(() => {}); }) }] : []),
    { label: 'Abbrechen' },
    { label: 'Speichern', cls: 'primary', onClick: async () => {
      const d = { ...v, name: E.name.value.trim().replace(/\s+/g, ' '), typ: E.typ.value.trim(), vor: +E.vor.value || null, tiles: tilesOf(Object.fromEntries(TILES.map(t => [t.id, E['k_' + t.id].checked])), v.tiles) };
      if (!d.name) { toast('Bitte den Funkrufnamen eintragen', 3500); return false; }
      if (fleet.some(x => x.id !== v.id && sameVeh({ name: x.name }, { name: d.name }))) { toast(`„${d.name}“ gibt es schon in der Liste`, 4000); return false; }
      for (const k of Object.keys(LOAD)) { const n = parseInt(E[k].value, 10); d[k] = isFinite(n) ? Math.max(0, Math.min(999, n)) : null; }
      if (reading) { toast('Das Bild wird noch gelesen', 2500); return false; }
      return run(() => store(d));
    } }] });
}

enableManage();
$('#old')?.remove();
start();
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});
// Offene Uploads nicht durch versehentliches Schließen am PC verlieren (sie liegen auf dem Gerät und gehen sonst erst beim nächsten Öffnen hoch)
window.addEventListener('beforeunload', e => { if (plans().some(p => p.pending)) e.preventDefault(); });
