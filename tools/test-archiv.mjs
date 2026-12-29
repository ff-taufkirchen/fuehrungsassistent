// Archivdatei abgeschlossener Einsätze (js/archiv.js, berichte/js/archiv.js): node --test tools/test-archiv.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { state, E2E, doku, dateien, neuerEinsatz, leeren } from './testumgebung.mjs';
Object.assign(state.prefs.unit, { role: 'fixed', accName: 'Simon' });
await import('../doku/js/core.js');
const ED = window.ED; ED.Media = { PROT: {} };
let hier = []; ED.Repo = { einsaetze: async () => hier };
const D = await import('../js/dokusync.js'), A = await import('../js/archiv.js'), AD = await import('../berichte/js/archiv.js'), V = await import('../berichte/js/daten.js');
const PW = 'abcd-efgh-jkmn', enc = new TextEncoder(), nie = () => assert.fail('Passwort sollte nicht nötig sein');

// Abgeschlossener Einsatz „X“ mit einem Foto auf dem Server
async function server({ ende = 900, karte } = {}) {
  leeren(); doku.clear(); dateien.clear(); hier = [];
  const setze = async (id, d) => doku.set('X|' + id, await D.zeile('X', id, d));
  await setze('head', { start: 50, ende, stichwort: 'B3 Person' }); await setze('l:a', { ts: 60, text: 'Person gerettet' }); await setze('f:f1', { ts: 70, kommentar: 'Dachstuhl' });
  await setze('r:b', { name: 'Bericht 1', ts: 80, l: ['a'], f: [], p: [], log: [] }); await setze('lage', { at: 90 });
  const datei = (n, t) => D.hochladen({ storage: { from: () => ({ upload: async (p, b) => { dateien.set(p, b); return {}; } }) } }, 'X', n, enc.encode(t));
  await datei('f1', 'gross'); await datei('f1.t', 'klein'); await datei('lage', JSON.stringify({ at: 90, pages: [], ...(karte ? { karte } : {}) }));
  return { setze };
}
const text = u8 => new TextDecoder().decode(u8);

test('Archivdatei enthält alles, nichts davon im Klartext, und die Prüfung besteht', async () => {
  await server(); const r = await AD.erstellen('X', PW);
  assert.equal(r.fotos, 1); assert.equal(r.karte, false);
  assert.ok(!/gerettet|Dachstuhl|B3|Bericht 1|gross/.test(await r.blob.text()));
  const a = await A.oeffnen(r.blob, nie);
  assert.equal(text(await a.teil('f1')), 'gross'); assert.equal(text(await a.teil('f1.t')), 'klein');
  const x = V.zusammensetzen('archiv:X', a.verz.rows);
  assert.deepEqual(x.notizen.map(n => n.text), ['Person gerettet']); assert.equal(x.berichte[0].name, 'Bericht 1'); assert.equal(x.fotos[0].doc, 'archiv:X');
  assert.ok(await AD.pruefen(r.blob, 'X', PW, nie));
});
test('Ohne den Einheitsschlüssel öffnet das Archivpasswort die Datei', async () => {
  await server(); const { blob } = await AD.erstellen('X', PW), ek = state.prefs.unit.ek, fragen = [];
  state.prefs.unit.ek = E2E.newKey();
  try {
    const a = await A.oeffnen(blob, async falsch => { fragen.push(falsch); return falsch ? ` ${PW} ` : 'falsches Passwort'; });
    assert.deepEqual(fragen, [false, true]); assert.equal(text(await a.teil('f1')), 'gross');
    assert.equal(await A.oeffnen(blob, async () => null), null);
  } finally { state.prefs.unit.ek = ek; }
});
test('Beschädigte und abgeschnittene Dateien fallen auf', async () => {
  await server(); const { blob } = await AD.erstellen('X', PW), u8 = new Uint8Array(await blob.arrayBuffer());
  for (const i of [u8.length - 5, u8.length - 60]) { const k = u8.slice(); k[i] ^= 1; await assert.rejects(AD.pruefen(new Blob([k]), 'X', PW, nie), /beschädigt/); }
  await assert.rejects(AD.pruefen(new Blob([u8.slice(0, -3)]), 'X', PW, nie), /unvollständig/);
  await assert.rejects(AD.pruefen(new Blob(['{"map":{},"floors":[]}']), 'X', PW, nie), /keine Archivdatei/);
});
test('Prüfung schlägt an: Neues auf dem Server, anderer Einsatz, anderes Passwort', async () => {
  const { setze } = await server(); const { blob } = await AD.erstellen('X', PW);
  await assert.rejects(AD.pruefen(blob, 'Y', PW, nie), /anderen Einsatz/); await assert.rejects(AD.pruefen(blob, 'X', 'anderes-passwort', nie), /anderen Archivpasswort/);
  await setze('f:f2', { ts: 75, kommentar: 'nachgereicht' }); await assert.rejects(AD.pruefen(blob, 'X', PW, nie), /1 Eintrag geändert/);
});
test('Fehlt ein Foto auf dem Server oder läuft der Einsatz noch, gibt es keine Archivdatei', async () => {
  await server(); dateien.delete('U/X/f1'); await assert.rejects(AD.erstellen('X', PW));
  await server({ ende: 0 }); await assert.rejects(AD.erstellen('X', PW), /läuft noch/);
});
test('Lagekarte: von diesem Tablet, sonst die beim Abschluss mitgespeicherte; ohne Verbindung zum Raum', async () => {
  const lage = async b => JSON.parse(text(await (await A.oeffnen(b, nie)).teil('karte')));
  await server({ karte: { title: 'vom Server', map: {}, floors: [] } });
  assert.equal((await lage((await AD.erstellen('X', PW)).blob)).e.title, 'vom Server');
  assert.ok(!text(await (await A.oeffnen((await AD.erstellen('X', PW)).blob, nie)).teil('lage')).includes('karte'), 'nicht doppelt');
  neuerEinsatz('vom Tablet', 'U:X', { closed: 900 });
  const l = await lage((await AD.erstellen('X', PW)).blob); assert.equal(l.e.title, 'vom Tablet'); assert.equal(l.e.sync, undefined);
});
test('Archivpasswort gilt für die Einheit, liegt verschlüsselt und erscheint nicht als Einsatz', async () => {
  await server(); assert.equal(await V.archivPw(), null); await V.archivPwSetzen(PW);
  assert.equal((await V.archivPw()).pw, PW); assert.ok(!JSON.stringify([...doku.values()]).includes(PW)); assert.equal((await V.einsaetze()).length, 1);
  assert.match(AD.pwVorschlag(), /^[a-z2-9]{4}-[a-z2-9]{4}-[a-z2-9]{4}$/);
});
test('Lagekarte aus einem Archiv legt auf dem Server nichts neu an', async () => {
  await server(); const vorher = doku.size;
  const e = neuerEinsatz('Archiv', null, { closed: 900 }); state.deleteEinsatz(e.id); e.id = 'ar-X'; delete e.sync; state.saveEinsatz(e);
  assert.ok(A.istLage(e)); assert.equal(A.docVon(e), 'X');
  await D.initDoku({ info: () => ({}), rahmen: () => null, offen: () => false }); state.setCurrent(e);
  await new Promise(r => setTimeout(r, 1900)); assert.equal(doku.size, vorher);
});
test('Zu welcher Doku eine Lagekarte gehört', async () => {
  await server(); assert.equal(await D.docZuLage({ id: 'q', sync: { room: 'U:X' } }), 'X'); assert.equal(await D.docZuLage({ id: 'q' }), null);
  hier = [{ lk: 'q', doc: 'X' }]; assert.equal(await D.docZuLage({ id: 'q' }), 'X');
  await V.loeschen('X'); assert.equal(await D.docZuLage({ id: 'q' }), null);
});
test('Abgeschlossene Einsätze, die nur auf diesem Gerät liegen', async () => {
  await server(); neuerEinsatz('auf dem Server', 'U:X', { closed: 900 }); const alt = neuerEinsatz('von früher', null, { closed: 900 }); neuerEinsatz('offen', null);
  assert.deepEqual((await AD.nurHier(['X'])).map(e => e.id), [alt.id]);
  hier = [{ lk: alt.id, doc: 'Y' }]; assert.deepEqual(await AD.nurHier(['X', 'Y']), []);
  assert.equal(await AD.lageKennung('Y'), alt.id); assert.equal(await AD.lageKennung('Z'), null);
});
