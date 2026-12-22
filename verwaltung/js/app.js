// Verwaltung: Feuerwehrpläne, Zugänge und Fahrzeuge der Einheit pflegen (eigene App unter verwaltung/).
// Gleiche Datenbank, Konten und Verschlüsselung wie der Führungsassistent (FA). Im selben Browser gilt dessen Anmeldung mit.
// Rechte: Admins alles, Führungskräfte mit Personenkonto Pläne und Fahrzeuge. Konten, Geräte und Pläne sichert der Server ab
// (SQL in js/sync.js). Die Fahrzeugliste darf auf dem Server jedes Gerät der Einheit ändern, weil die Förderstrecken-App sie mitbenutzt.
import { prefs, savePrefs } from '../../js/state.js';
import { $, esc, toast, sheet, confirmDlg, newsDlg, newsUnread } from '../../js/util.js';
import { api, configured, sbError, dropChannel } from '../../js/sync.js';
import { KIND, roleName, sqlHint, signIn, firstPwDlg, newAccountDlg, resetDlg, passwdDlg } from '../../js/konten.js';
import { planLib, openViewer, plans } from '../../js/plaene.js';
import { loadFleet, saveVehicle, removeVehicle } from '../../js/fahrzeuge.js';
import { LOAD, loadOf, sameVeh, vehLabel } from '../../foerderstrecke/js/team.js';
import { normOf, moduleOf } from '../../foerderstrecke/js/norm.js';
import { APP_VERSION, NEUES } from './neues.js';

const page = $('#page'), U = () => prefs.unit, NEWS_KEY = 'vw:news';
const TABS = { plaene: ['Feuerwehrpläne', plansPage], zugaenge: ['Zugänge', accessPage], fahrzeuge: ['Fahrzeuge', fleetPage] };
let st = 'busy', msg = '', myUid = null;           // st: busy | login | ok | offline | err | lost | denied
let drawPlans = null, gen = 0;                     // gen: Antworten für eine inzwischen verlassene Seite verwerfen
let planQ = '', fleet = [], fleetQ = '';

const isAdmin = () => ['admin', 'fixed'].includes(U()?.role);
const allowed = () => isAdmin() || (U()?.role === 'lead' && U()?.kind === 'person');
const tab = () => { const t = location.hash.slice(1); return TABS[t] && (t !== 'zugaenge' || isAdmin()) ? t : 'plaene'; };
const when = t => new Date(t).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });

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
    const { data, error } = await sb.from('lk_members').select('status,role').eq('unit', U().id).eq('uid', myUid);
    if (error) throw error;
    const me = data?.[0];
    if (me?.status !== 'ok') { if (me?.status !== 'pending') window.dispatchEvent(new Event('lk:unitlost')); st = 'lost'; return render(); }   // Pläne der Einheit löschen wie im FA
    if (me.role && me.role !== U().role) { prefs.unit = { ...U(), role: me.role }; savePrefs(); }
    const was = st; st = allowed() ? 'ok' : 'denied'; msg = '';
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
async function tellMembers() {
  let ch; try { const sb = await api(); ch = sb.channel(`lk:${U().id}:u`, { config: { private: true, broadcast: { self: false } } }); await ch.httpSend('unit', { type: 'members' }); }
  catch (err) { console.warn('Hinweis an Geräte', err?.message); } finally { dropChannel(ch); }
}

// ---------------------------------------------------------------- Seite
function render() {
  const g = ++gen, ok = st === 'ok' || (['offline', 'err'].includes(st) && allowed());
  if (drawPlans) { window.removeEventListener('lk:plans', drawPlans); drawPlans = null; }
  $('#who').textContent = U()?.id && st !== 'login' ? `${U().accName || U().acc || 'Dieses Gerät'} · ${roleName(U().role)} · ${U().name}` : 'Pläne, Zugänge und Fahrzeuge';
  const tabs = $('#tabs'); tabs.hidden = !ok;
  tabs.innerHTML = Object.entries(TABS).filter(([k]) => k !== 'zugaenge' || isAdmin()).map(([k, [n]]) => `<a href="#${k}" class="${k === tab() ? 'on' : ''}" ${k === tab() ? 'aria-current="page"' : ''}>${n}</a>`).join('');
  page.scrollTop = 0; page.innerHTML = '';
  if (!ok) return gate();
  if (st !== 'ok') {
    const n = document.createElement('div'); n.className = 'vw-note'; n.innerHTML = `<span>${st === 'offline' ? 'Keine Internetverbindung.' : esc(msg || 'Server nicht erreichbar.')}</span><button class="btn small">Erneut versuchen</button>`;
    n.querySelector('button').onclick = () => start(); page.append(n);
  }
  const box = document.createElement('div'); page.append(box);
  TABS[tab()][1](box, () => g === gen);
  const f = document.createElement('p'); f.className = 'vw-foot';
  f.innerHTML = `Version ${APP_VERSION} · <a href="#" data-f="news">Was ist neu${newsUnread(NEWS_KEY, NEUES) ? ' <span class="badge">neu</span>' : ''}</a>${U().acc ? ' · <a href="#" data-f="pw">Eigenes Passwort ändern</a>' : ''} · <a href="#" data-f="out">Abmelden</a>`;
  f.addEventListener('click', e => {
    const a = e.target.closest('[data-f]')?.dataset.f; if (!a) return; e.preventDefault();
    if (a === 'news') { newsDlg(NEWS_KEY, NEUES); f.querySelector('.badge')?.remove(); }
    if (a === 'pw') passwdDlg();
    if (a === 'out') askLogout();
  });
  page.append(f);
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
    <label>Passwort<input class="input" name="pw" type="password" autocomplete="current-password" required></label><button class="btn primary">Anmelden</button></form>`;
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
    <div class="vw-bar"><input class="input" type="search" placeholder="Plan oder Adresse suchen" aria-label="Plan suchen" value="${esc(planQ)}"></div><div data-lib></div>`;
  drawPlans = planLib(box.querySelector('[data-lib]'), id => openViewer(id), () => planQ.trim().toLowerCase());
  box.querySelector('input').addEventListener('input', e => { planQ = e.target.value; drawPlans?.(); });
}

// ---------------------------------------------------------------- Zugänge: Benutzerkonten und angemeldete Geräte (nur Admins)
async function accessPage(box, here) {
  box.innerHTML = `<h2>Zugänge</h2><p class="hint">Wer sich anmelden darf und welche Geräte verbunden sind.</p>
    <div class="vw-bar"><button class="btn primary" data-new>+ Benutzerkonto anlegen</button></div><div data-l><p class="hint">Wird geladen…</p></div>`;
  const el = box.querySelector('[data-l]'); let acc = [], dev = [];
  const load = async () => {
    try {
      const sb = await api(), [a, m] = await Promise.all([sb.rpc('lk_acc_list', { p_unit: U().id }), sb.from('lk_members').select('uid,name,role,status').eq('unit', U().id)]);
      if (a.error || m.error) throw a.error || m.error;
      acc = a.data || []; dev = m.data || [];
    } catch (err) { if (here()) el.innerHTML = `<div class="vw-note"><span>${esc(sqlHint(err))}</span></div>`; return; }
    if (here()) draw();
  };
  const accRow = a => `<button class="vw-row ${a.disabled ? 'off' : ''}" data-login="${esc(a.login)}"><span class="t"><b>${esc(a.name)}</b> <span class="role-chip ${a.role}">${roleName(a.role)}</span>
      <small>${a.mine ? 'Du · ' : ''}${a.devices === 1 ? '1 Gerät' : a.devices + ' Geräte'} angemeldet${a.last_login ? ' · zuletzt ' + when(a.last_login) : ''}${a.kind === 'device' && a.plans_offline === false ? ' · Pläne nicht offline' : ''}${a.disabled ? ' · <span class="warn">gesperrt</span>' : ''}${a.must_change ? ' · <span class="warn">Startpasswort noch nicht geändert</span>' : ''}${a.locked ? ' · <span class="warn">wegen Fehlversuchen vorübergehend gesperrt</span>' : ''}</small></span></button>`;
  const devRow = m => `<div class="vw-row dev ${m.status === 'blocked' ? 'off' : ''}" data-uid="${esc(m.uid)}"><span class="t"><b>${esc(m.name || 'Gerät')}</b> <span class="role-chip ${m.role}">${roleName(m.role)}</span>
      <small>${m.uid === myUid ? 'dieses Gerät' : m.status === 'pending' ? '<span class="warn">wartet auf Freigabe</span>' : m.status === 'blocked' ? '<span class="warn">gesperrt</span>' : m.role === 'admin' ? 'Zugriff über das Benutzerkonto ändern' : 'verbunden'}</small></span>
      ${m.uid === myUid || m.role === 'admin' ? '' : `<span class="acts">${m.status === 'ok' ? '<button class="btn small" data-m="blocked">Sperren</button>' : `<button class="btn small" data-m="ok">${m.status === 'pending' ? 'Freigeben' : 'Entsperren'}</button>`}<button class="btn small danger" data-m="remove">Entfernen</button></span>`}</div>`;
  const draw = () => {
    const p = acc.filter(a => a.kind === 'person'), d = acc.filter(a => a.kind !== 'person'), o = { pending: 0, ok: 1, blocked: 2 };
    el.innerHTML = `<h3>Personen</h3>${p.map(accRow).join('') || '<p class="hint">Noch kein Personenkonto.</p>'}
      <h3>Gerätekonten</h3>${d.map(accRow).join('') || '<p class="hint">Noch kein Gerätekonto, z. B. für das HLF-iPad oder den Großbildschirm.</p>'}
      <h3>Verbundene Geräte</h3>${dev.sort((a, b) => o[a.status] - o[b.status] || String(a.name).localeCompare(b.name, 'de')).map(devRow).join('') || '<p class="hint">Kein Gerät verbunden.</p>'}`;
  };
  const changed = async text => { toast(text, 3500); tellMembers(); await load(); };
  box.querySelector('[data-new]').onclick = () => {
    // Noch ein altes Stammgerät ohne eigenes Konto: zuerst das Admin-Konto, dieses Gerät meldet sich gleich damit an
    if (U().role === 'fixed' && !acc.some(a => a.role === 'admin' && !a.disabled)) return newAccountDlg({ bootstrap: true, done: async (n, pw, k) => { await signIn(n, pw, k); await start(); render(); } });
    newAccountDlg({ done: load });
  };
  el.addEventListener('click', async e => {
    const row = e.target.closest('[data-login]');
    if (row) { const a = acc.find(x => x.login === row.dataset.login); if (a) accountDlg(a, changed, load); return; }
    const b = e.target.closest('[data-m]'), m = b && dev.find(x => x.uid === b.closest('[data-uid]').dataset.uid); if (!m) return;
    const x = b.dataset.m;
    if (x === 'blocked' && !await confirmDlg(`„${m.name}“ sperren? Das Gerät verliert sofort den Zugriff auf Einheit und Einsätze.`, 'Sperren', true)) return;
    if (x === 'remove' && !await confirmDlg(`„${m.name}“ entfernen? ${m.role === 'guest' ? 'Das Gast-Gerät wird getrennt.' : m.role === 'fixed' ? 'Mit einem gültigen Stammgerät-Link kann es wieder beitreten.' : 'Das Gerät wird abgemeldet, mit dem Benutzerkonto kann es sich wieder anmelden. Soll das nicht möglich sein, das Konto sperren.'}`, 'Entfernen', true)) return;
    try {
      const sb = await api(), { error } = x === 'remove' ? await sb.rpc('lk_remove_member', { p_unit: U().id, p_uid: m.uid }) : await sb.rpc('lk_set_member', { p_unit: U().id, p_uid: m.uid, p_status: x });
      if (error) throw error;
    } catch (err) { return toast(sqlHint(err), 6000); }
    changed(`${m.name}: ${{ ok: 'freigegeben', blocked: 'gesperrt', remove: 'entfernt' }[x]}`);
  });
  await load();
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
    if (x === 'pw') { s.close(); return resetDlg(a, out => { if (out) tellMembers(); reload(); }); }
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
      + (l.map(f => `<button class="vw-row" data-id="${esc(f.id)}"><span class="t"><b>${esc(f.name)}</b>${f.typ ? ` <span class="role-chip">${esc(f.typ)}</span>` : ''}<small>${esc(loadText(f))}</small></span></button>`).join('') || `<p class="hint">${q ? 'Kein Fahrzeug gefunden.' : 'Noch kein Fahrzeug angelegt.'}</p>`);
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
  const run = async fn => { try { await fn(); } catch (err) { toast(err?.stale ? err.message : sbError(err), 6000); if (err?.stale) { await done(); return true; } return false; } await done(); return true; };
  sheet({ title: f ? 'Fahrzeug ändern' : 'Fahrzeug anlegen', body: b, buttons: [
    ...(f ? [{ label: 'Löschen', cls: 'danger', onClick: async () => await confirmDlg(`„${vehLabel(f)}“ aus der Fahrzeugliste löschen?`, 'Löschen', true) && run(() => removeVehicle(f)) }] : []),
    { label: 'Abbrechen' },
    { label: 'Speichern', cls: 'primary', onClick: async () => {
      const d = { ...v, name: E.name.value.trim().replace(/\s+/g, ' '), typ: E.typ.value.trim() };
      if (!d.name) { toast('Bitte den Funkrufnamen eintragen', 3500); return false; }
      if (fleet.some(x => x.id !== v.id && sameVeh({ name: x.name }, { name: d.name }))) { toast(`„${d.name}“ gibt es schon in der Liste`, 4000); return false; }
      for (const k of Object.keys(LOAD)) { const n = parseInt(E[k].value, 10); d[k] = isFinite(n) ? Math.max(0, Math.min(999, n)) : null; }
      return run(() => saveVehicle(d));
    } }] });
}

$('#old')?.remove();
start();
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});
// Offene Uploads nicht durch versehentliches Schließen am PC verlieren (sie liegen auf dem Gerät und gehen sonst erst beim nächsten Öffnen hoch)
window.addEventListener('beforeunload', e => { if (plans().some(p => p.pending)) e.preventDefault(); });
