// Strecken speichern und mit der Einheit abgleichen.
// Gleiche Datenbank, Konten und Ende-zu-Ende-Verschlüsselung wie der Führungsassistent (FA). Liegt die App im selben
// Browser wie der FA, gilt dessen Anmeldung mit; eine eigens installierte App meldet sich einmal selbst an.
//
// Ablage: Tabelle lk_items, eigener Raum „<Einsatz-Raum>:fs“ bzw. „<Einheit>:fs“ für Strecken ohne Einsatz.
// NICHT in den Einsatz-Raum selbst schreiben: Der Abgleich des FA löscht dort Einträge, die seine Version nicht kennt.
import { prefs } from '../../js/state.js';
import { uid } from '../../js/util.js';
import { SB_DEFAULT } from '../../js/config.js';
import * as E2E from '../../js/e2e.js';

const KEY = 'fs:routes';
export const net = { state: 'off', msg: '', active: null };   // state: off | busy | ok | offline | err | lost
let sb = null, chan = null, chanRoom = null, pushT = null, busy = false, again = false, listeners = new Set();
export const onCloud = fn => listeners.add(fn);
const tell = (what = 'state') => { for (const fn of listeners) fn(what); };
const set = (state, msg = '') => { net.state = state; net.msg = msg; tell(); };

// ---------------------------------------------------------------- Gerät
let routes = [];
try { routes = JSON.parse(localStorage.getItem(KEY)) || []; } catch { routes = []; }
export let full = false;
function store() { try { localStorage.setItem(KEY, JSON.stringify(routes)); full = false; } catch { full = true; } }
export const list = () => routes.filter(r => !r.del);
export const get = id => routes.find(r => r.id === id && !r.del) || null;
export function create(o) {
  const now = Date.now(), r = { id: uid(), created: now, updated: now, unit: prefs.unit?.id || null, room: null, dirty: true, ...o };
  routes.unshift(r); store(); schedule(); return r;
}
export function save(r) { r.updated = Date.now(); r.dirty = true; store(); schedule(); }
export function remove(r) {
  if (r.base) { r.del = true; r.updated = Date.now(); r.dirty = true; } else routes = routes.filter(x => x !== r);
  store(); schedule();
}

// ---------------------------------------------------------------- Anmeldung
export const unit = () => prefs.unit?.id ? prefs.unit : null;
export const canEdit = r => !r || !r.room || prefs.unit?.role !== 'guest';   // Gäste sehen die Strecke des Einsatzes nur an
const readPrefs = () => { try { return JSON.parse(localStorage.getItem('lk:prefs')) || {}; } catch { return {}; } };
// Nur den Teil „unit“ ändern: die übrigen Einstellungen gehören dem FA, der evtl. gleichzeitig offen ist
function setUnit(u) {
  const p = readPrefs();
  if (u) p.unit = u; else { delete p.unit; delete p.unitActive; delete p.unitFollowed; }
  localStorage.setItem('lk:prefs', JSON.stringify(p)); prefs.unit = u || undefined;
}
window.addEventListener('storage', ev => {
  if (ev.key !== 'lk:prefs') return;
  const u = readPrefs().unit;
  if (u?.id !== prefs.unit?.id || u?.ek !== prefs.unit?.ek) { prefs.unit = u; net.active = null; sync(); }
});
async function client() {
  if (sb) return sb;
  if (!window.supabase?.createClient) await new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = '../vendor/supabase/supabase.js'; s.onload = res; s.onerror = () => { s.remove(); rej(new Error('Keine Internetverbindung')); }; document.head.append(s);
  });
  const cfg = prefs.sb?.url && prefs.sb?.key ? prefs.sb : SB_DEFAULT;
  const c = window.supabase.createClient(cfg.url, cfg.key, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'lk-auth' } });
  let s = (await c.auth.getSession()).data?.session;
  if (!s) { const r = await c.auth.signInAnonymously(); if (r.error) throw r.error; s = r.data.session; }
  await c.realtime.setAuth(s.access_token);
  c.auth.onAuthStateChange((_e, x) => { if (x) c.realtime.setAuth(x.access_token); });
  c._uid = s.user.id;
  return sb = c;
}
const human = err => {
  const m = String(err?.message || err || '');
  return navigator.onLine === false || /failed to fetch|load failed|network/i.test(m) ? 'Keine Verbindung zum Server' : m;
};
export async function login(name, pw) {
  let c; try { c = await client(); } catch (err) { throw new Error(human(err)); }
  const k = await E2E.accKeys(name, pw), login = E2E.accLogin(name);
  const { data, error } = await c.rpc('lk_acc_login', { p_login: login, p_proof: k.proof, p_dev: prefs.devName || `${name} · Förderstrecke` });
  if (error) throw new Error(human(error));
  if (data?.error) throw new Error(data.error);
  if (data.must_change) throw new Error('Dieses Konto hat noch ein Startpasswort. Bitte zuerst im Führungsassistenten anmelden und ein eigenes Passwort festlegen.');
  const inner = await E2E.openWith(k.key, data.blob);
  setUnit({ id: data.unit, key: 'konto', ek: inner.ek, name: data.unit_name || inner.name || 'Einheit', role: data.role || 'lead', acc: login, accName: data.name || name, kind: data.kind || 'device', uid: c._uid });
  await sync();
}
export async function logout() {
  const u = unit(); if (!u) return;
  try { await (await client()).rpc('lk_leave', { p_unit: u.id }); } catch { /* offline: Gerät bleibt beim Server gelistet */ }
  dropSynced(u.id); setUnit(null); net.active = null; listen(null); set('off');
}
// Abgeglichene Strecken der Einheit vom Gerät nehmen (abgemeldet, entfernt oder gesperrt)
function dropSynced(id) { routes = routes.filter(r => !(r.base && r.unit === id)); store(); tell('routes'); }

// ---------------------------------------------------------------- Abgleich
const rowRoom = r => (r.room || r.unit) + ':fs';
export function schedule() { clearTimeout(pushT); pushT = setTimeout(sync, 700); }
export async function sync() {
  if (!unit()) { if (net.state !== 'off') set('off'); return; }
  if (!E2E.hasKey()) return set('err', 'Schlüssel der Einheit fehlt, bitte neu anmelden');
  if (busy) { again = true; return; }
  busy = true;
  try {
    if (net.state !== 'ok') set('busy');
    const c = await client(), u = unit();
    const { data: me, error } = await c.from('lk_members').select('status,role').eq('unit', u.id).eq('uid', c._uid);
    if (error) throw error;
    if (me?.[0]?.status !== 'ok') { if (me?.[0]?.status !== 'pending') dropSynced(u.id); net.active = null; listen(null); return set('lost'); }
    if (me[0].role && me[0].role !== u.role) prefs.unit.role = me[0].role;
    await loadActive(c, u);
    listen(net.active?.room || null);
    for (const r of routes) if (!r.unit && u.role !== 'guest') { r.unit = u.id; r.dirty = true; }   // vor der Anmeldung angelegt
    let changed = u.role !== 'guest' && await pull(c, u.id + ':fs', null, u);   // Vorplanungen nur für Mitglieder
    if (net.active) changed = await pull(c, net.active.room + ':fs', net.active.room, u) || changed;
    await push(c, u);
    store(); set('ok'); if (changed) tell('routes');
  } catch (err) {
    set(navigator.onLine === false ? 'offline' : 'err', human(err));
  } finally { busy = false; if (again) { again = false; schedule(); } }
}
async function loadActive(c, u) {
  const { data, error } = await c.from('lk_items').select('data,deleted').eq('room', u.id + ':unit').eq('id', 'active');
  if (error) throw error;
  const a = data?.[0] && !data[0].deleted ? await E2E.open(data[0].data) : null;
  if (!a?.room) { net.active = null; return; }
  const n = { room: a.room, title: a.title || 'Einsatz', ort: a.ort || '', ziel: net.active?.room === a.room ? net.active.ziel : null };
  const m = await c.from('lk_items').select('data').eq('room', a.room).eq('id', 'meta');
  try { const d = m.data?.[0] && await E2E.open(m.data[0].data); if (d?.ziel) n.ziel = d.ziel; } catch { /* Einsatzort nicht lesbar */ }
  net.active = n;
}
async function pull(c, room, einsatz, u) {
  const { data: heads, error } = await c.from('lk_items').select('id,u,deleted').eq('room', room);
  if (error) throw error;
  let changed = false; const want = [];
  for (const x of heads || []) {
    const id = x.id.slice(3), l = routes.find(r => r.id === id);
    if (!x.id.startsWith('fs:') || l?.base === x.u) continue;
    if (l?.dirty && l.updated > x.u) continue;          // eigene Änderung ist neuer: wird gleich hochgeladen
    if (x.deleted) { if (l) { routes = routes.filter(r => r !== l); changed = true; } } else want.push(x.id);
  }
  for (let i = 0; i < want.length; i += 50) {
    const { data, error: e2 } = await c.from('lk_items').select('id,data,u').eq('room', room).in('id', want.slice(i, i + 50));
    if (e2) throw e2;
    for (const x of (await E2E.openRows(data)).rows) {
      const id = x.id.slice(3), i0 = routes.findIndex(r => r.id === id), l = routes[i0];
      if (!x.data || (l?.dirty && l.updated > x.u)) continue;
      const r = { ...x.data, id, unit: u.id, room: einsatz, base: x.u, updated: x.u, dirty: false };
      if (l) { for (const k of Object.keys(l)) delete l[k]; Object.assign(l, r); } else routes.unshift(r);   // gleiches Objekt behalten: evtl. gerade geöffnet
      changed = true;
    }
  }
  return changed;
}
async function push(c, u) {
  if (u.role === 'guest') return;
  const mine = routes.filter(r => r.dirty && r.unit === u.id && (!r.room || r.room === net.active?.room));
  if (!mine.length) return;
  const rows = [], stamp = new Map();
  for (const r of mine) {
    const { id, unit: _u, room: _r, base, dirty, del, ...data } = r;
    const t = Math.max(r.updated, (base || 0) + 1);
    stamp.set(r, [r.updated, t]);
    rows.push({ unit: u.id, room: rowRoom(r), id: 'fs:' + id, kind: 'fs', data: del ? null : await E2E.seal(data), u: t, deleted: !!del });
  }
  const { error } = await c.from('lk_items').upsert(rows);
  if (error) throw error;
  for (const [r, [seen, t]] of stamp) { r.base = t; if (r.updated === seen) r.dirty = false; }
  routes = routes.filter(r => !(r.del && !r.dirty));
  if (mine.some(r => r.room)) chan?.send({ type: 'broadcast', event: 'm', payload: { t: Date.now() } }).catch(() => {});
}
// Live-Hinweis im laufenden Einsatz; ohne ihn greift der Abgleich alle 30 s
function listen(room) {
  if (room === chanRoom) return;
  if (chan) try { sb.removeChannel(chan); } catch { /* schon getrennt */ }
  chan = null; chanRoom = room; if (!room) return;
  chan = sb.channel(`lk:${room}:fs`, { config: { private: true, broadcast: { self: false } } });
  chan.on('broadcast', { event: 'm' }, schedule).subscribe();
}
setInterval(() => { if (document.visibilityState === 'visible') sync(); }, 30000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') sync(); });
window.addEventListener('online', sync);
window.addEventListener('offline', () => { if (unit()) set('offline'); });
