// Gemeinsame Doku (js/dokusync.js) zwischen zwei nachgebildeten Tablets und Berichtsverwaltung (berichte/js/): node --test tools/test-doku.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { state, sync, doku, dateien, rpc, db, zeile, neuerEinsatz } from './testumgebung.mjs';
state.prefs.unit.role = 'fixed';
await import('../doku/js/core.js');
const ED = window.ED;
ED.Media = { PROT: { lb: { name: 'Lagebesprechung' } } };
globalThis.createImageBitmap = async () => ({ width: 4000, height: 3000 });
document.createElement = () => ({ getContext: () => ({ drawImage() {} }), toBlob(cb) { cb(new Blob(['klein'], { type: 'image/jpeg' })); } });
rpc.lk_doku_space = () => platz; let platz = 0;
rpc.lk_plan_rights = () => ({ edit: true });

// Ein Tablet: Einsätze, Notizen und Fotos im Speicher statt in IndexedDB
const kopie = x => structuredClone(x);
function tablet(name) {
  const ein = new Map(), not = new Map(), fo = new Map();
  const Repo = {
    einsaetze: async () => [...ein.values()].map(kopie), einsatz: async id => (ein.has(id) ? kopie(ein.get(id)) : null), saveEinsatz: async e => { ein.set(e.id, kopie(e)); },
    notizen: async () => [...not.values()].map(kopie), deleteEinsatz: async id => { ein.delete(id); not.clear(); fo.clear(); },
    fotos: async () => [...fo.values()].map(f => ({ id: f.id, ...f.m, up: !!f.up, da: !!f.b })).sort((a, b) => a.ts - b.ts),
    saveFotoMeta: async ({ id, ts, kommentar, tag, von }) => { fo.get(id).m = { ts, kommentar, tag, von }; }, fernFoto: async (e, id, m) => { fo.set(id, { id, einsatzId: e, up: 1, m }); },
    setFoto: async (id, x) => { Object.assign(fo.get(id), x); }, full: async id => fo.get(id).b, thumb: async id => fo.get(id).t,
  };
  const DB = { get: async (s, id) => fo.get(id), del: async (s, id) => { fo.delete(id); } };
  return { name, ein, not, fo, an() { ED.Repo = Repo; ED.DB = DB; }, async sync() { this.an(); await D.jetzt('e'); return ein.get('e'); },
    notiz(id, text, ts = 100) { not.set(id, { id, ts, text, bemerkung: '', von: name }); }, foto(id, ts, kommentar = '') { fo.set(id, { id, einsatzId: 'e', m: { ts, kommentar, tag: '', von: name }, b: new Blob(['gross']), t: new Blob(['vorschau']) }); },
    eintraege() { return ED.eintraege(ein.get('e'), [...not.values()], null).map(n => n.text); } };
}
const D = await import('../js/dokusync.js');
await D.initDoku({ info: () => ({}), rahmen: () => null, offen: () => true });
const B = await import('../berichte/js/bericht.js'), V = await import('../berichte/js/daten.js');
function zwei() {
  doku.clear(); dateien.clear(); platz = 0;
  const hlf = tablet('HLF'), mzf = tablet('MZF');
  for (const t of [hlf, mzf]) t.ein.set('e', { id: 'e', doc: 'X', start: 50, status: 'offen', auto: {} });
  return { hlf, mzf };
}
const spaeter = () => new Promise(r => setTimeout(r, 3));

test('Notiz und Foto vom HLF kommen auf dem MZF an, der Server sieht nichts im Klartext', async () => {
  const { hlf, mzf } = zwei();
  hlf.notiz('n1', 'Person gerettet'); hlf.foto('f1', 200, 'Dachstuhl');
  await hlf.sync(); await mzf.sync();
  assert.deepEqual(mzf.eintraege(), ['Person gerettet']);
  assert.equal(mzf.fo.get('f1').m.kommentar, 'Dachstuhl'); assert.equal(mzf.fo.get('f1').m.von, 'HLF');
  assert.equal(await (await D.ladeFoto(await sync.api(), 'X', 'f1', 'b')).text(), 'klein');
  assert.ok(![...doku.values()].some(r => JSON.stringify(r).includes('gerettet')));
  assert.equal(dateien.size, 2, 'Foto und Vorschau');
});
test('Ohne Änderung wird nichts erneut geschrieben', async () => {
  const { hlf, mzf } = zwei(); hlf.notiz('n1', 'A'); await hlf.sync(); await mzf.sync(); await hlf.sync();
  const u = JSON.stringify([...doku.values()].map(r => r.u)); await spaeter();
  await mzf.sync(); await hlf.sync(); await mzf.sync();
  assert.equal(JSON.stringify([...doku.values()].map(r => r.u)), u);
});
test('Beide schreiben gleichzeitig: nichts geht verloren', async () => {
  const { hlf, mzf } = zwei();
  hlf.notiz('a', 'vom HLF', 1); mzf.notiz('b', 'vom MZF', 2); hlf.foto('f1', 10); mzf.foto('f2', 20);
  hlf.ein.get('e').mess = { geraet: 'X-am', list: [{ id: 'm1', ts: 1, ort: 'Keller', v: { co: 5 } }] };
  mzf.ein.get('e').mess = { geraet: '', list: [{ id: 'm2', ts: 2, ort: 'EG', v: { co: 7 } }] };
  await hlf.sync(); await mzf.sync(); await hlf.sync();
  for (const t of [hlf, mzf]) { assert.deepEqual(t.eintraege(), ['vom HLF', 'vom MZF']); assert.equal(t.fo.size, 2); assert.deepEqual(t.ein.get('e').mess.list.map(m => m.id), ['m1', 'm2']); }
});
test('Löschen und Ändern gelten auf beiden Tablets', async () => {
  const { hlf, mzf } = zwei(); hlf.notiz('a', 'falsch'); hlf.notiz('b', 'bleibt', 101); hlf.foto('f1', 10); await hlf.sync(); await mzf.sync(); await spaeter();
  const e = mzf.ein.get('e'); ED.entferne(e, 'l:a'); ED.entferne(e, 'f:f1'); mzf.fo.delete('f1'); e.fern.b = { ...e.fern.b, text: 'geändert', ed: Date.now() };
  await mzf.sync(); await hlf.sync();
  assert.deepEqual(hlf.eintraege(), ['geändert']); assert.equal(hlf.fo.size, 0); assert.equal(dateien.size, 0);
});
test('Abschluss auf einem Tablet gilt auf dem anderen, spätere Fotos vom HLF kommen trotzdem noch an', async () => {
  const { hlf, mzf } = zwei(); await hlf.sync(); await mzf.sync(); await spaeter();
  Object.assign(mzf.ein.get('e'), { status: 'abgeschlossen', ende: 900, zuVon: 'MZF', nr: '4711' }); hlf.foto('spaet', 300);
  await mzf.sync(); assert.equal(mzf.ein.get('e').fertig, true);
  const h = await hlf.sync(); assert.equal(h.status, 'abgeschlossen'); assert.equal(h.nr, '4711'); assert.equal(h.fertig, true); assert.ok(h.mit);
  await mzf.sync(); assert.ok(mzf.fo.has('spaet'));
});
test('Aus Titel und Ort abgeleitete Angaben verdrängen die aus dem Alarmfax nicht', async () => {
  const { hlf, mzf } = zwei();
  Object.assign(hlf.ein.get('e'), { stichwort: 'B3 Person' }); Object.assign(mzf.ein.get('e'), { stichwort: 'Einsatz', auto: { stichwort: 'Einsatz' } });
  await hlf.sync(); await mzf.sync(); await hlf.sync();
  assert.equal(mzf.ein.get('e').stichwort, 'B3 Person'); assert.equal(hlf.ein.get('e').stichwort, 'B3 Person');
});
test('Speicher voll: Foto bleibt auf dem Tablet und gilt nicht als übertragen', async () => {
  const { hlf } = zwei(); platz = D.MAX; hlf.foto('f1', 10); Object.assign(hlf.ein.get('e'), { status: 'abgeschlossen', ende: 900 });
  const e = await hlf.sync(); assert.equal(D.status('e').st, 'err'); assert.equal(D.status('e').offen, 1); assert.ok(!e.fertig); assert.ok(hlf.fo.get('f1').b);
});
test('Berichtsverwaltung: Auswahl bleibt gespeichert, Neues wird erkannt', async () => {
  const { hlf, mzf } = zwei(); hlf.notiz('a', 'eins', 1); hlf.notiz('b', 'zwei', 2); hlf.foto('f1', 10); await hlf.sync();
  assert.equal((await V.einsaetze()).length, 1);
  let x = await V.einsatz('X'), a = B.angebot([x]);
  const b = { ...B.vorgabe(a), id: 'r', l: ['b'], f: [], bekannt: B.kennungen(a), ts: 1 }; await V.berichtSpeichern('X', b);
  mzf.notiz('c', 'drei', 3); await mzf.sync();
  x = await V.einsatz('X'); a = B.angebot([x]); assert.equal(x.berichte[0].name, 'Einsatzbericht');
  assert.deepEqual(B.auswahl(a, x.berichte[0]).notizen.map(n => n.text), ['zwei']); assert.deepEqual(B.auswahl(a, x.berichte[0]).fotos, []);
  assert.deepEqual(B.neueTeile(a, x.berichte[0]), ['c']); assert.equal(B.vorgabe(a).mitteiler, false);
  assert.equal(doku.get('X|r:r').deleted, false, 'Tablets rühren gespeicherte Berichte nicht an');
});
test('In der Berichtsverwaltung gelöscht: Tablet räumt auf, außer es hat noch Eigenes', async () => {
  const { hlf, mzf } = zwei(); hlf.foto('f1', 10); await hlf.sync(); await mzf.sync();
  for (const t of [hlf, mzf]) Object.assign(t.ein.get('e'), { status: 'abgeschlossen', ende: 900, zuVon: 'MZF' });
  await hlf.sync(); await mzf.sync(); await spaeter(); await V.loeschen('X');
  assert.deepEqual([...doku.keys()], ['X|head']); assert.equal(dateien.size, 0); assert.equal((await V.einsaetze()).length, 0);
  mzf.notiz('neu', 'noch nicht übertragen');
  await hlf.sync(); await mzf.sync();
  assert.equal(hlf.ein.size, 0); assert.equal(mzf.ein.size, 1); assert.ok(mzf.ein.get('e').zentralWeg); assert.deepEqual([...doku.keys()], ['X|head']);
});
test('Einsatzleiter für die Einsatzdaten: einer nur mit Namen, bei Wechsel mit Zeiten', () => {
  const t = h => new Date(2026, 0, 1, h).getTime();
  assert.equal(ED.leitung([{ ts: 1, text: 'x' }]), ''); assert.equal(ED.leitung([{ ts: t(8), el: 'Huber' }]), 'Huber');
  assert.equal(ED.leitung([{ ts: t(9), el: 'Meier' }, { ts: t(8), el: 'Huber' }]), 'Huber (08:00 – 09:00 Uhr), Meier (ab 09:00 Uhr)');
  assert.equal(ED.eintraege({ verlauf: [{ id: 'a', ts: 1, text: 'x', own: true, el: 'Huber' }] }, [], null)[0].el, 'Huber');
});
test('Unterschrift: Einheitsführer ist Vorgabe, früher geleistete bleiben die des Einsatzleiters', () => {
  assert.equal(ED.sigRolle({}), 'Einheitsführer'); assert.equal(ED.sigRolle({ sig: { rolle: 'Einsatzleiter' } }), 'Einsatzleiter');
  assert.equal(ED.sigRolle({ sig: { el: { name: 'Huber' } } }), 'Einsatzleiter');
});
test('Örtlich zuständig: Einsatzleiter ist Vorgabe, auch auf anderen Tablets und im Bericht; die Wahl geht vor', async () => {
  const e = ED.neuerEinsatz('X', { sicher: { zust: '1' } }, {}); assert.equal(e.zust, '1'); assert.equal(ED.sigRolle(e), 'Einsatzleiter');
  assert.equal(ED.neuerEinsatz('X', { sicher: {} }, {}).zust, undefined);
  assert.equal(ED.sigRolle({ zust: '1', sig: { rolle: 'Einheitsführer' } }), 'Einheitsführer');
  const { hlf, mzf } = zwei(); hlf.ein.get('e').zust = '1'; await hlf.sync(); await mzf.sync();
  assert.equal(mzf.ein.get('e').zust, '1'); assert.equal(B.angebot([await V.einsatz('X')]).rolle, 'Einsatzleiter');
});
test('Logfile als Tabelle: Semikolon und Formeln sind entschärft', () => {
  const c = ED.logCsv([{ ts: 0, von: 'HLF', text: '=1+1; "x"', pos: [48.1, 12.2] }]);
  assert.match(c, /"'=1\+1; ""x"""/); assert.ok(c.startsWith('\ufeffDatum;'));
});

test('Berichte: vorbei, aber noch als laufend geführt, wird nachgeholt; Laufendes bleibt offen', async () => {
  doku.clear(); db.clear();
  const kopf = async (d, x) => { const z = await D.zeile(d, 'head', { start: 100, ...x }); doku.set(d + '|head', z); }, raum = async (r, id, x) => { const z = await zeile('U:' + r, id, 'x', x); db.set(z.room + '|' + id, z); };
  await kopf('weg'); const n = await D.zeile('weg', 'l:a', { ts: 700, text: 'x' }); doku.set('weg|l:a', n);
  await kopf('zu'); await raum('zu', 'meta', { closed: 900 });
  await kopf('aktiv'); await kopf('offen'); await raum('offen', 'meta', {}); await kopf('auf', { auf: 500 }); await kopf('e-1'); await kopf('neu', { start: Date.now() - 60000 });
  assert.equal(await V.nachholen(await V.einsaetze()), false, 'ohne Stand der Einheit nichts annehmen');
  await raum('unit', 'active', { room: 'U:aktiv' });
  const l = await V.einsaetze(); assert.equal(await V.nachholen(l), true);
  const ende = Object.fromEntries((await V.einsaetze()).map(h => [h.doc, h.ende]));
  assert.deepEqual(ende, { weg: 700, zu: 900, aktiv: undefined, offen: undefined, auf: undefined, 'e-1': undefined, neu: undefined });
  assert.ok(!V.laeuft(l.find(h => h.doc === 'weg')), 'Liste zeigt es sofort');
  assert.equal(await V.istAktiv('aktiv'), true); assert.equal(await V.istAktiv('weg'), false);
  await V.abschliessen('auf'); assert.ok(!V.laeuft((await V.einsatz('auf')).e), 'von Hand auch nach dem Wiederöffnen');
});
test('Tablet: Doku wird mit abgeschlossen, wenn die Lagekarte zu oder gelöscht ist', async () => {
  const { hlf } = zwei(); hlf.ein.clear();
  const zu = neuerEinsatz('zu', 'U:Z', { closed: 5000 }), offen = neuerEinsatz('offen', 'U:O'), da = (id, x) => hlf.ein.set(id, { id, start: 100, status: 'offen', auto: {}, ...x });
  da('a', { lk: zu.id }); da('b', { lk: offen.id }); da('c', { lk: 'gelöscht', start: 200, verlauf: [{ id: 'v', ts: 800, text: 'x', own: true }] }); da('d', { lk: 'gelöscht2', doc: 'R' }); da('e', { lk: 'gelöscht3', start: Date.now() - 3600e3 });
  hlf.an(); await D.alle();
  const st = Object.fromEntries([...hlf.ein.values()].map(e => [e.id, [e.status, e.ende]]));
  assert.deepEqual(st, { a: ['abgeschlossen', 5000], b: ['offen', undefined], c: ['abgeschlossen', 800], d: ['offen', undefined], e: ['offen', undefined] });
});
test('Lagekarte gelöscht: Doku schließt sich dem gleichen Einsatz an, statt doppelt zu erscheinen', async () => {
  const { hlf } = zwei(); hlf.ein.get('e').start = 777; await hlf.sync();
  const alt = tablet('alt'); alt.ein.set('e', { id: 'e', lk: 'gelöscht', start: 777, status: 'offen', auto: {} }); alt.notiz('n', 'vom alten Tablet'); await alt.sync();
  assert.equal(alt.ein.get('e').doc, 'X'); assert.equal((await V.einsaetze()).length, 1); assert.deepEqual((await V.einsatz('X')).notizen.map(n => n.text), ['vom alten Tablet']);
});
