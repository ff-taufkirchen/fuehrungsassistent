// Testumgebung für js/sync.js und js/fe2.js: nachgebildete Datenbank, Browser-Speicher und Live-Kanal.
// Je Testdatei ein eigener Prozess (node --test), deshalb genügt ein gemeinsamer Zustand.
export const db = new Map();                 // Raum|Kennung → Zeile
export const doku = new Map(), dateien = new Map();   // gemeinsame Doku: Einsatz|Kennung → Zeile, Pfad → Datei
export const ctl = { cap: 1000, limit: Infinity, hold: null };   // cap: Zeilen je Abfrage, limit: Speicher in Zeichen, hold: Abfrage anhalten
export const toasts = [], channels = [];
const store = new Map();
export const used = () => [...store.values()].reduce((a, v) => a + v.length, 0);

globalThis.localStorage = {
  getItem: k => (store.has(k) ? store.get(k) : null), removeItem: k => store.delete(k),
  setItem(k, v) {
    v = String(v);
    if (used() - (store.get(k)?.length || 0) + v.length > ctl.limit) throw new Error('QuotaExceededError');
    store.set(k, v);
  },
};
const el = () => ({ dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} }, append() {}, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] });
const toastEl = Object.defineProperty(el(), 'textContent', { set(v) { toasts.push(v); } });
globalThis.document = { visibilityState: 'visible', addEventListener() {}, getElementById: () => null, querySelector: s => (s === '#toast' ? toastEl : null), querySelectorAll: () => [], createElement: el, head: el(), body: el() };
globalThis.location = { origin: 'http://test', pathname: '/', hash: '', href: 'http://test/' };
Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true });
globalThis.addEventListener = () => {};
globalThis.dispatchEvent = () => true;
globalThis.alert = () => {};
globalThis.setInterval = () => 0;
globalThis.window = globalThis;

// Abfragen wie bei supabase-js, nur was die App benutzt
function table(name) {
  const db_ = name === 'lk_doku' ? doku : db;
  const f = []; let op = 'select', val = null, limit = Infinity, order = null;
  const o = {
    select: () => o, order: k => { order = k; return o; }, limit: n => { limit = n; return o; },
    neq: (k, v) => { f.push(r => r[k] !== v); return o; }, eq: (k, v) => { f.push(r => r[k] === v); return o; }, in: (k, v) => { f.push(r => v.includes(r[k])); return o; }, like: (k, v) => { f.push(r => r[k].startsWith(v.replace('%', ''))); return o; }, gt: (k, v) => { f.push(r => r[k] > v); return o; },
    update: v => { op = 'update'; val = v; return o; }, delete: () => { op = 'delete'; return o; }, upsert: v => { op = 'upsert'; val = v; return o; },
    then: (a, b) => run().then(a, b),
  };
  async function run() {
    if (ctl.hold) await ctl.hold(op);
    if (op === 'upsert') { for (const r of val) db_.set((r.room || r.doc) + '|' + r.id, structuredClone(r)); return { data: null, error: null }; }
    const hit = [...db_].filter(([, r]) => f.every(t => t(r)));
    if (op === 'update') for (const [k, r] of hit) db_.set(k, { ...r, ...val });
    if (op === 'delete') for (const [k] of hit) db_.delete(k);
    let rows = hit.map(([k, r]) => structuredClone(op === 'update' ? db_.get(k) : r));
    if (order) rows.sort((x, y) => (x[order] < y[order] ? -1 : 1));
    return { data: rows.slice(0, Math.min(limit, ctl.cap)), error: null };
  }
  return o;
}
const channel = () => { const c = { recv: {}, on(t, f, cb) { if (t === 'broadcast') c.recv[f.event] = cb; return c; }, subscribe: () => c, track: async () => {}, send: async () => {}, unsubscribe: async () => {}, teardown() {}, presenceState: () => ({}) }; channels.push(c); return c; };
export const rpc = {};
export const client = { auth: { getSession: async () => ({ data: { session: { access_token: 't', user: { id: 'u' } } } }), onAuthStateChange() {} },
  realtime: { setAuth: async () => {}, channels: [] }, from: table, channel, rpc: async n => ({ data: await rpc[n]?.(), error: null }),
  storage: { from: () => ({
    upload: async (p, b) => { dateien.set(p, b); return { data: {}, error: null }; },
    download: async p => (dateien.has(p) ? { data: dateien.get(p), error: null } : { data: null, error: new Error('fehlt') }),
    list: async d => ({ data: [...dateien.keys()].filter(p => p.startsWith(d + '/')).map(p => ({ name: p.slice(d.length + 1) })), error: null }),
    remove: async l => ({ data: l.filter(p => dateien.delete(p)), error: null }),
  }) } };
window.supabase = { createClient: () => client };

export const state = await import('../js/state.js');
export const sync = await import('../js/sync.js');
export const E2E = await import('../js/e2e.js');
state.prefs.unit = { id: 'U', ek: E2E.newKey() };
state.prefs.sb = { url: 'https://aaaaaaaaaaaaaaaaaaaa.supabase.co', key: 'k'.repeat(30) };

let clock = Date.now();
export const wait = ms => new Promise(r => setTimeout(r, ms));
export function neuerEinsatz(title, room, extra = {}) {
  const e = Object.assign(state.createEinsatz({ title }), { sync: { room, unit: 'U' } }, extra);
  state.saveEinsatz(e); return e;
}
export async function zeile(room, id, kind, data) {
  return { unit: 'U', room, id, kind, data: data && await E2E.seal(data), u: clock += 1000, deleted: !data };
}
export const vonAnderem = async (...a) => { const r = await zeile(...a); db.set(r.room + '|' + r.id, r); return r; };   // anderes Tablet speichert
export const lesen = async (room, id) => E2E.open(db.get(room + '|' + id).data);
export async function oeffnen(id) { state.setCurrent(state.loadEinsatz(id)); await sync.connect(state.S.e); return state.S.e; }
export function leeren() { sync.disconnect(); db.clear(); store.clear(); toasts.length = 0; state.S.e = null; ctl.limit = Infinity; ctl.hold = null; }
