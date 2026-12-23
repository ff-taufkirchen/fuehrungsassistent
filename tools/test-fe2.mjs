// Übernahme von FE2-Alarmen (js/fe2.js). Aufruf: node --test tools/test-fe2.mjs
import test, { beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto as wc } from 'node:crypto';
import { db, ctl, used, toasts, client, rpc, state, E2E, leeren } from './testumgebung.mjs';
const fe2 = await import('../js/fe2.js');
const EC = { name: 'ECDH', namedCurve: 'P-256' }, b64 = u => Buffer.from(u).toString('base64'), enc = new TextEncoder();
const kp = await wc.subtle.generateKey(EC, true, ['deriveBits']);
rpc.lk_fe2_get = async () => E2E.seal({ priv: await wc.subtle.exportKey('jwk', kp.privateKey), token: 't', map: {} });

// Verschlüsselt wie die Supabase-Funktion fe2-alarm
async function alarm(id, x = {}, pub = kp.publicKey) {
  const eph = await wc.subtle.generateKey(EC, true, ['deriveBits']), epk = new Uint8Array(await wc.subtle.exportKey('raw', eph.publicKey));
  const hk = await wc.subtle.importKey('raw', await wc.subtle.deriveBits({ name: 'ECDH', public: pub }, eph.privateKey, 256), 'HKDF', false, ['deriveKey']);
  const key = await wc.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: epk, info: enc.encode('lk-fe2') }, hk, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
  const iv = wc.getRandomValues(new Uint8Array(12));
  const c = await wc.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify({ at: Date.now(), p: { stichwort: 'B 3', ort: 'Musterort', nr: id } })));
  db.set('U:fe2|' + id, { unit: 'U', room: 'U:fe2', id, kind: 'fe2', u: Date.now(), data: { e2e: 2, epk: b64(epk), iv: b64(iv), c: b64(new Uint8Array(c)) }, ...x });
}
let anlegen, aktiv = null;
fe2.initFe2({ sb: () => client, unit: () => ({ id: 'U' }), fixed: () => true, admin: () => true, active: () => aktiv, notify() {}, create: (...a) => anlegen(...a) });
beforeEach(() => { leeren(); aktiv = null; anlegen = async r => { state.createEinsatz({ title: r.stichwort }); return true; }; });
after(() => setTimeout(() => process.exit(), 50));
const zeileVon = id => db.get('U:fe2|' + id);

test('Alarm wird angelegt und danach gelöscht', async () => {
  await alarm('a1');
  let waehrend; const alt = anlegen; anlegen = async r => { waehrend = zeileVon('a1')?.kind; return alt(r); };
  await fe2.checkFe2();
  assert.equal(waehrend, 'fe2c'); assert.equal(state.listEinsaetze().length, 1); assert.equal(zeileVon('a1'), undefined);
});
test('Speicher voll: Alarm bleibt für die anderen Tablets erhalten', async () => {
  await alarm('a2'); ctl.limit = used() + 10;
  await fe2.checkFe2();
  assert.equal(state.listEinsaetze().length, 0);
  assert.equal(zeileVon('a2')?.kind, 'fe2');
  assert.ok(toasts.some(t => /konnte hier nicht angelegt/.test(t)));
  ctl.limit = Infinity; await fe2.checkFe2();
  assert.equal(state.listEinsaetze().length, 0, 'gleiches Tablet versucht es nicht endlos automatisch');
});
test('Von einem anderen Tablet reservierter Alarm wird nicht doppelt angelegt', async () => {
  await alarm('a3', { kind: 'fe2c' });
  await fe2.checkFe2();
  assert.equal(state.listEinsaetze().length, 0); assert.equal(zeileVon('a3').kind, 'fe2c');
});
test('Abgelaufene Reservierung (Tablet ausgefallen) wird übernommen', async () => {
  await alarm('a4', { kind: 'fe2c', u: Date.now() - 3 * 60e3 });
  await fe2.checkFe2();
  assert.equal(state.listEinsaetze().length, 1); assert.equal(zeileVon('a4'), undefined);
});
test('Zwei Tablets greifen gleichzeitig zu: nur eines legt an', async () => {
  await alarm('a5');
  ctl.hold = async op => { if (op === 'update') { ctl.hold = null; zeileVon('a5').kind = 'fe2c'; } };   // das andere war schneller
  await fe2.checkFe2();
  assert.equal(state.listEinsaetze().length, 0); assert.equal(zeileVon('a5').kind, 'fe2c');
});
test('Unlesbarer Alarm (alter Schlüssel) wird entfernt', async () => {
  await alarm('a6', {}, (await wc.subtle.generateKey(EC, true, ['deriveBits'])).publicKey);
  await fe2.checkFe2();
  assert.equal(zeileVon('a6'), undefined);
});

test('Übung läuft: echter Alarm wird trotzdem sofort angelegt', async () => {
  const e = state.createEinsatz({ title: 'ÜBUNG: Zimmerbrand' }); e.ueb = { sc: 'brand', t0: Date.now() }; e.sync = { room: 'rue', unit: 'U' }; state.S.e = e;
  aktiv = { room: 'rue', title: e.title, ueb: true };
  await alarm('u1'); await fe2.checkFe2();
  assert.equal(state.listEinsaetze().length, 2); assert.equal(zeileVon('u1'), undefined);
});
test('Echter Einsatz läuft: weiterer Alarm wird nicht von selbst angelegt', async () => {
  aktiv = { room: 'r', title: 'B 3' };
  await alarm('u2'); await fe2.checkFe2();
  assert.equal(state.listEinsaetze().length, 0); assert.equal(zeileVon('u2').kind, 'fe2');
});
test('Nachalarmierte Löschfahrzeuge werden nicht alle zu LF 20', () => {
  const e = { forces: [], log: [] };
  fe2.applyUpdate(e, { kind: 'book', u: { fz: ['Florian Musterdorf 40/1', 'Florian Musterdorf 43/1', 'Florian Musterdorf 1/1'] }, at: Date.now() });
  assert.deepEqual(e.forces.map(f => [f.typ, !!f.person]), [['HLF 20', false], ['LF 10', false], ['', true]]);
});
