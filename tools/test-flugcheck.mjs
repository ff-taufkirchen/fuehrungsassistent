// Flugcheck: Ampel, Wettergrenzen und Flugzeiten.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PHASEN, NACH_START, WECHSEL, QUELLEN, NOTFALL } from '../flugcheck/js/liste.js';
import * as U from '../flugcheck/js/umgebung.js';
import * as L from '../flugcheck/js/logik.js';

const gut = () => ({ t: Date.now(), wind: 3, boe: 5, temp: 15, nass: false, warn: [] });
function fertig(art = 'einsatz') {
  const f = { art, created: Date.now(), titel: 'Suche', ort: 'Ort', pilot: 'Anna', lrb: 'Bernd', gebiet: '1', items: {}, wx: gut(), fluege: [] };
  for (const ph of L.VOR) for (const p of L.punkte(f, ph)) f.items[p.id] = { s: 'ok' };
  return f;
}
test('Liste: Kennungen eindeutig, jede Quelle bekannt', () => {
  const l = [...PHASEN.flatMap(p => p.punkte), ...NACH_START, ...WECHSEL];
  assert.equal(new Set(l.map(p => p.id)).size, l.length);
  for (const p of [...l, ...NOTFALL]) assert.ok(QUELLEN[p.q], p.t);
});
test('Ampel: leer offen, alles grün startklar, gelb mit Vorsicht, rot gesperrt', () => {
  const leer = { art: 'einsatz', items: {}, fluege: [] };
  assert.equal(L.ampel(leer), 'offen'); assert.equal(L.darfStarten(leer), false);
  for (const art of ['einsatz', 'uebung']) assert.equal(L.ampel(fertig(art)), 'gruen');
  const f = fertig(); f.items.prop = { s: 'warn', n: 'Kratzer' };
  assert.equal(L.ampel(f), 'gelb'); assert.equal(L.darfStarten(f), true);
  f.items.sd = { s: 'bad' }; assert.equal(L.ampel(f), 'rot'); assert.equal(L.darfStarten(f), false); assert.equal(L.stand(f, 'geraet'), 'rot');
});
test('Ampel: jeder Pflichtpunkt sperrt, freiwillige Punkte werden nur gelb', () => {
  for (const ph of L.VOR) for (const p of L.punkte(fertig(), ph)) { const f = fertig(); delete f.items[p.id]; assert.equal(L.ampel(f), p.must ? 'offen' : 'gelb', p.t); }
});
test('Fernpilot und Luftraumbeobachter sind zwei Personen', () => {
  const f = fertig(); f.lrb = ' anna '; assert.equal(L.ampel(f), 'rot');
  f.lrb = ''; assert.equal(L.ampel(f), 'offen');
});
test('Wettergrenzen', () => {
  const s = o => L.wetterPruefen({ ...gut(), ...o }).stufe;
  assert.equal(L.wetterPruefen(null).stufe, null); assert.equal(s({ temp: null }), null);
  assert.equal(s({}), 'ok'); assert.equal(s({ boe: 9.9 }), 'ok'); assert.equal(s({ boe: 10 }), 'gelb'); assert.equal(s({ boe: 12 }), 'gelb'); assert.equal(s({ boe: 12.1 }), 'rot');
  assert.equal(s({ boe: null, wind: 13 }), 'rot');
  assert.equal(s({ temp: -10 }), 'gelb'); assert.equal(s({ temp: -10.1 }), 'rot'); assert.equal(s({ temp: 40 }), 'ok'); assert.equal(s({ temp: 40.1 }), 'rot');
  assert.equal(s({ nass: true }), 'rot'); assert.equal(s({ nassBald: true }), 'gelb'); assert.equal(s({ sicht: 400 }), 'rot'); assert.equal(s({ t: Date.now() - 2 * 3600e3 }), 'gelb');
});
test('Wetterdienst: km/h in m/s, Böen der nächsten zwei Stunden', () => {
  const now = Date.now(), w = L.wetterAus({ cur: { wspd: 18, gust: 36, temp: 4, prec: 0 }, hours: [{ t: now + 3600e3, gust: 54, prec: .2 }, { t: now + 5 * 3600e3, gust: 90 }] }, now);
  assert.deepEqual([w.wind, w.boe, w.boeBald, w.nassBald], [5, 10, 15, true]);
});
test('Abstand: 100 m fest, im Langsamflug 1:1, mindestens 13 m', () => {
  assert.deepEqual([L.abstand(30, ''), L.abstand(30, '1'), L.abstand(10, '1')], [100, 30, 13]);
});
test('Flüge: Start, Landung, Akkuwechsel neu prüfen', () => {
  const f = fertig(), t = Date.now(); L.starten(f, t); assert.ok(L.inDerLuft(f));
  f.items.schwebe = { s: 'warn', n: 'driftet' }; L.landen(f, 25, t + 20 * 60e3);
  assert.equal(L.minuten(f), 20); assert.equal(f.items.schwebe, undefined); assert.equal(f.fluege[0].check.schwebe.n, 'driftet');
  assert.deepEqual(L.maengel(f).map(m => m.wo), ['Flug 1']);
  assert.equal(L.ampel(f), 'offen'); for (const p of WECHSEL) f.items[p.id] = { s: 'ok' }; assert.equal(L.ampel(f), 'gruen');
  L.starten(f, t + 30 * 60e3); assert.ok(f.fluege[1].check.wakku); assert.equal(f.items.wakku, undefined);
});
test('Offene Mängel: nur am Gerät, nur aus abgeschlossenen Checks, bis behoben', () => {
  const f = fertig(); f.items.prop = { s: 'bad' }; f.items.geo = { s: 'warn' };
  assert.equal(L.offeneMaengel([f]).length, 0); f.ende = 1;
  assert.deepEqual(L.offeneMaengel([f]).map(m => m.text), ['Propeller in Ordnung']);
  f.items.prop.fix = 2; assert.equal(L.offeneMaengel([f]).length, 0);
});
test('Flugbuch: nur beendete Flüge, keine Formeln für Excel', () => {
  const f = fertig(), t = Date.now(); f.titel = '=1+1;"x"'; L.starten(f, t); L.landen(f, 40, t + 60e3); L.starten(f, t + 120e3);
  const z = L.csv([f]).split('\r\n'); assert.equal(z.length, 2); assert.ok(z[1].includes(`"'=1+1;""x"""`));
});
test('Laufender Einsatz: nur eindeutige Treffer übernehmen', () => {
  const now = Date.now(), e = (id, o = {}) => ({ id, updated: now, closed: null, ...o });
  const l = [e('a'), e('b', { closed: 1 }), e('c', { updated: now - 25 * 3600e3 }), e('u', { ueb: true })];
  assert.deepEqual(L.laufende(l, 'einsatz', now).map(x => x.id), ['a']); assert.deepEqual(L.laufende(l, 'uebung', now).map(x => x.id), ['u']);
  const raum = x => x.r;
  assert.equal(L.eindeutig([], null, raum), null); assert.equal(L.eindeutig([e('a')], null, raum).id, 'a');
  assert.equal(L.eindeutig([e('a'), e('d')], undefined, raum), null); assert.equal(L.eindeutig([e('a'), e('d', { r: 'R' })], 'R', raum).id, 'd');
});
test('Tageslicht: Sonnenauf- und -untergang in Taufkirchen (Vils)', () => {
  const ll = [48.3445, 12.13], unter = tag => { for (let t = Date.parse(tag + 'T11:00Z'); ; t += 60e3) if (U.sonne(ll, t) < -.833) return t; };
  const nahe = (t, soll) => assert.ok(Math.abs(t - Date.parse(soll)) < 6 * 60e3, new Date(t).toISOString());
  nahe(unter('2026-12-23'), '2026-12-23T15:20Z'); nahe(unter('2026-06-21'), '2026-06-21T19:16Z');
  const u = unter('2026-12-23'); assert.equal(U.licht(ll, u + 60e3).dunkel, true); assert.equal(U.licht(ll, u - 30 * 60e3).bis, u); assert.deepEqual(U.licht(ll, u - 90 * 60e3), { dunkel: false, bis: null });
});
test('Umgebung: Entfernung, Richtung und Ampel', () => {
  const ll = [48, 12], g = (n, e) => ({ lat: 48 + n / 110574, lon: 12 + e / (111320 * Math.cos(48 * Math.PI / 180)) }), node = (tags, n, e) => ({ type: 'node', tags, ...g(n, e) }), way = (tags, ...p) => ({ type: 'way', tags, geometry: p.map(x => g(...x)) });
  const l = U.auswerten([way({ power: 'line' }, [80, -400], [80, 400]), way({ power: 'line' }, [90, -400], [90, 400]), node({ man_made: 'mast' }, 0, 300), node({ man_made: 'mast' }, 0, 600),
    node({ aeroway: 'helipad', name: 'Klinik' }, -2000, 0), node({ aeroway: 'helipad' }, 9000, 0)], ll);
  assert.deepEqual(l.map(x => [x.art, x.d, x.dir]), [['Hochspannungsleitung', 80, 0], ['Mast', 300, 90], ['Hubschrauberlandeplatz', 2000, 180]]);
  assert.deepEqual(l.map(U.nah), [true, false, false]); assert.equal(U.fundText(l[2]), 'Hubschrauberlandeplatz Klinik, 2,0 km S');
  const f = fertig(); f.umg = { funde: l }; assert.equal(L.ampel(f), 'gelb'); f.umg = { fehler: 'netz' }; assert.equal(L.ampel(f), 'gruen');
  assert.equal(U.auswerten([way({ aeroway: 'aerodrome' }, [-500, -500], [500, -500], [500, 500], [-500, 500], [-500, -500])], ll)[0].d, 0);
});
test('Flugzonen: Antwort der dipul lesen, Höhe entscheidet', () => {
  const b = (k, name, ab) => `Results for FeatureType 'de.dfs.dipul:${k}':\n--------------------------------------------\ngeom = [GEOMETRY (Polygon) with 130 points]\nlower_limit_m_agl = ${ab}\nname = ${name}\ngenerated_name_DE = ${name}\n--------------------------------------------\n`;
  const z = U.zonenLesen(b('kontrollzonen', 'Muenchen (EDDM) Zone 4', '100.0') + b('flughaefen', 'Verkehrsflughafen München', '0.0') + b('wohngrundstuecke', 'Stadt Erding', '0.0'));
  assert.deepEqual(z.map(x => [x.k, x.ab]), [['kontrollzonen', 100], ['flughaefen', 0], ['wohngrundstuecke', 0]]);
  assert.equal(U.zoneText(z[0]), 'Kontrollzone Muenchen (EDDM) Zone 4, ab 100 m über Grund');
  assert.deepEqual(z.map(x => U.betroffen(x, 50)), [false, true, false]); assert.equal(U.betroffen(z[0], 100), true); assert.equal(U.betroffen({ k: 'flugplaetze', name: '', ab: null }, 10), true);
  assert.deepEqual(U.zonenLesen('no features were found\n'), []); assert.equal(U.zonenLesen('<ServiceExceptionReport/>'), null);
  const f = fertig(); f.hoehe = 50; f.umg = { zonen: [z[0]] }; assert.equal(L.ampel(f), 'gruen'); f.hoehe = 110; assert.equal(L.ampel(f), 'gelb');
  const [n, w, r] = [z[0], { k: 'flugplaetze', name: 'X', ab: 0 }, { k: 'krankenhaeuser', name: 'Y', ab: 0 }], g = U.ringe([[n], [n, w, r], [n, w, r, z[1]]]);
  assert.deepEqual(g.map(x => [x.k, x.r]), [['kontrollzonen', 0], ['flugplaetze', 1500], ['krankenhaeuser', 1500], ['flughaefen', 5000]]);
  assert.deepEqual(g.map(x => U.betroffen(x, 50)), [false, true, false, false]); assert.ok(U.zoneText(g[1]).endsWith(', im Umkreis von 1,5 km')); assert.equal(U.ringe([[n], null, []]), null);
});
test('Matrice 300 RTK: eigene Punkte, Grenzen und Mängel', () => {
  const f = { ...fertig(), typ: 'm300' }; assert.equal(L.ampel(f), 'offen'); f.items.ports = { s: 'ok' }; assert.equal(L.ampel(f), 'gruen');
  assert.ok(!L.punkte(fertig(), 'geraet').some(p => p.id === 'ports')); assert.equal(L.punkt('akku', f).t, 'Beide Akkus sitzen fest'); assert.equal(L.punkt('akku', fertig()).t, 'Akku sitzt fest');
  for (const ph of PHASEN) for (const p of L.punkte(f, ph.id)) { assert.ok(QUELLEN[p.q]); assert.notEqual(p.q, 'dji'); }
  const s = (o, typ) => L.wetterPruefen({ ...gut(), ...o }, undefined, typ).stufe;
  assert.equal(s({ temp: -15 }, 'm300'), 'gelb'); assert.equal(s({ temp: -15 }), 'rot'); assert.equal(s({ nass: true }, 'm300'), 'gelb'); assert.equal(s({ nass: true }), 'rot'); assert.equal(s({ boe: 13 }, 'm300'), 'rot');
});
test('Drohne wechseln: Geräteprüfung verfällt, nach dem ersten Flug gesperrt', () => {
  const f = fertig(); assert.equal(L.typWechseln(f, 'm300'), true);
  assert.equal(f.items.akku, undefined); assert.equal(f.items.rth, undefined); assert.ok(f.items.funk && f.items.geo); assert.equal(L.ampel(f), 'offen');
  const g = fertig(); L.starten(g); assert.equal(L.typWechseln(g, 'm300'), false); assert.equal(L.typVon(g), 'm4t');
});
test('Flugprotokoll für die Doku: nur Einsatzflüge mit Einsatz und Landung', () => {
  const f = { ...fertig(), lk: 'e1', hoehe: 60 }; assert.equal(L.protokoll(f), null);
  L.starten(f, Date.now()); assert.equal(L.protokoll(f), null); L.landen(f, 40, Date.now() + 10 * 60e3);
  f.items.prop = { s: 'warn', n: 'Kratzer' }; const p = L.protokoll(f);
  assert.deepEqual(p.teile.map(t => t.t), ['Flugdaten', 'Fluglog', 'Checkliste']); assert.equal(p.ts, f.fluege[0].start);
  assert.ok(p.teile[1].z.some(z => z[1] === '10 min')); assert.deepEqual(p.teile[2].z[0], ['Gelb', 'Propeller in Ordnung: Kratzer']); assert.ok(p.teile.every(t => t.z.every(z => typeof z[1] === 'string')));
  assert.equal(L.protokoll({ ...f, art: 'uebung' }), null); assert.equal(L.protokoll({ ...f, lk: undefined }), null);
});

test('Flugbuch: löschen trifft nur den abgeschlossenen Eintrag', async () => {
  const s = new Map(); globalThis.localStorage = { getItem: k => s.get(k) ?? null, setItem: (k, v) => s.set(k, v) };
  const { KEY, laden, eintraege, loeschen } = await import('../flugcheck/js/flugbuch.js');
  assert.deepEqual(laden(), []);
  s.set(KEY, JSON.stringify([{ id: 'a', ende: 5, created: 1 }, { id: 'b', created: 2 }, { id: 'c', ende: 6, created: 3 }]));
  assert.deepEqual(eintraege().map(x => x.id), ['c', 'a']);
  loeschen('a'); loeschen('b');
  assert.deepEqual(laden().map(x => x.id), ['b', 'c']);
});

test('Karte der Hindernisse: Leitungen gekürzt, Masten und Plätze als Punkte', () => {
  const ll = [48.34, 12.13], p = (n, o) => ({ lat: ll[0] + n / 110574, lon: ll[1] + o / (111320 * Math.cos(ll[0] * Math.PI / 180)) });
  const l = U.kartenfunde([
    { type: 'way', tags: { power: 'line' }, geometry: [-9000, -3000, -300, 300, 3000, 9000].map(n => p(n, 80)) },
    { type: 'node', tags: { power: 'tower' }, ...p(300, 80) }, { type: 'node', tags: { power: 'tower' }, ...p(3000, 80) },
    { type: 'way', tags: { aeroway: 'helipad', name: 'Klinik' }, geometry: [p(1990, 0), p(2010, 0), p(2010, 20), p(1990, 0)] }], ll);
  assert.deepEqual(l.map(x => [x.art, x.d]), [['Hochspannungsleitung', 80], ['Strommast', 310], ['Hubschrauberlandeplatz', 1990]]);
  assert.equal(l[0].l.length, 4);
  assert.ok(Math.abs(l[2].p[0] - p(2000, 0).lat) < 1e-4);
});

test('Checkliste: Punkte einer Gruppe stehen hintereinander, jeder Punkt der Umgebung hat seine Karte', () => {
  for (const ph of PHASEN) { const g = ph.punkte.map(x => x.g), k = g.filter((x, i) => x !== g[i - 1]); assert.equal(k.length, new Set(k).size, ph.id); }
  const luft = PHASEN.find(x => x.id === 'luft').punkte;
  assert.ok(luft.every(x => ['zonen', 'hind', 'abstand', 'platz'].includes(x.g)));
});

test('Kompass: Bildschirmdrehung, ungültige Werte, kürzester Weg über Nord', async () => {
  const { richtung, glatt } = await import('../flugcheck/js/kompass.js');
  assert.equal(richtung({ webkitCompassHeading: 300, webkitCompassAccuracy: 10 }, 90), 30);
  assert.equal(richtung({ webkitCompassHeading: 30, webkitCompassAccuracy: 10 }, -90), 300);
  assert.equal(richtung({ webkitCompassHeading: 30, webkitCompassAccuracy: -1 }), null);
  assert.equal(richtung({ alpha: 90, absolute: true }), 270);
  assert.equal(richtung({ alpha: 90, absolute: false }), null);
  assert.equal(glatt(350, 10, .5), 360);
  assert.equal(glatt(370, 350, .5), 360);
});
