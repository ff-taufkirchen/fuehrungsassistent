// Ablauf einer Übung, gemeinsam für Führungsassistent (js/uebung.js) und Verwaltung (verwaltung/js/uebungen.js), ohne Oberfläche.
// Eine Übung ist ein normaler Einsatz mit e.ueb = { sc: Szenario, t0: Alarmzeit }. Je Fahrzeug f.ueb = { w: Weg aus uebwege.js
// oder p: eigene Wegpunkte, ab: Ausrücken in s Übungszeit, v: m/s, stop: m vor dem Ziel, s: Status }.
// Die Übungsuhr steuert die Übungsleitung: e.uebst.st = [[Zeitpunkt, Übungszeit in ms, Tempo], …], Tempo 0 = Pause. Ohne Angabe
// läuft sie in echter Zeit. Weil alle Abschnitte stehen bleiben, kommt jedes Tablet auf dieselben Zeiten.
import { uid } from './util.js';
import { TYPES, symForType, loadFleet } from './fahrzeuge.js';
import { prefs } from './state.js';
import { api } from './sync.js';
import * as E2E from './e2e.js';
import { EIGENE, EIGENER_WEG } from './szenarien.js';
import { WEGE } from './uebwege.js';

// Der Titel trägt die Kennzeichnung in alle Listen, Dateinamen, Ausdrucke und Hinweise
export const uebTitel = t => (/^übung/i.test(t) ? t : 'ÜBUNG: ' + t);

// ---------------------------------------------------------------- Übungsuhr
const abschnitte = e => (e.uebst?.st?.length ? e.uebst.st : [[e.ueb.t0, 0, 1]]);
const aktuell = (e, now) => { const l = abschnitte(e); return l.filter(a => a[0] <= now).pop() || l[0]; };
export const tempo = (e, now = Date.now()) => aktuell(e, now)[2];
export const uhr = (e, now = Date.now()) => { const [at, x, f] = aktuell(e, now); return x + Math.max(0, now - at) * f; };
// Wann war (oder ist beim jetzigen Tempo) diese Übungszeit erreicht? In einer Pause: Infinity
export function echt(e, x) {
  const l = abschnitte(e);
  for (let i = 0; i < l.length; i++) {
    const [at, x0, f] = l[i];
    if (x <= x0) return at;
    if (f && (i === l.length - 1 || x <= l[i + 1][1])) return at + (x - x0) / f;
  }
  return Infinity;
}
// Neuer Abschnitt der Uhr ab jetzt
export const umstellen = (e, f, now = Date.now()) => [...abschnitte(e), [now, uhr(e, now), f]];

// ---------------------------------------------------------------- Weg und Zeit
const KY = 111195, KX = KY * Math.cos(48.35 * Math.PI / 180);
export const abstand = (a, b) => Math.hypot((a[0] - b[0]) * KY, (a[1] - b[1]) * KX);
const laengen = new WeakMap();
const wegVon = (e, f) => f.ueb?.p || WEGE[e.ueb?.sc]?.[f.ueb?.w] || null;
function laenge(w) {
  if (!laengen.has(w)) laengen.set(w, w.slice(1).reduce((s, p, i) => s + abstand(w[i], p), 0));
  return laengen.get(w);
}
function punkt(w, m) {
  for (let i = 1; i < w.length; i++) {
    const d = abstand(w[i - 1], w[i]);
    if (m <= d && d) { const t = Math.max(0, m) / d; return [w[i - 1][0] + (w[i][0] - w[i - 1][0]) * t, w[i - 1][1] + (w[i][1] - w[i - 1][1]) * t]; }
    m -= d;
  }
  return w[w.length - 1];
}
// Ausrücken und Ankunft: xab/xan in Übungszeit, ab/an als Uhrzeit (ms)
export function zeiten(e, f) {
  const w = wegVon(e, f); if (!w) return null;
  const xab = f.ueb.ab * 1000, xan = Math.round(xab + Math.max(0, laenge(w) - f.ueb.stop) / f.ueb.v * 1000);
  return { xab, xan, ab: echt(e, xab), an: echt(e, xan) };
}
// Standort und Funkstatus eines Fahrzeugs: 2 auf Wache, 3 unterwegs, 4 am Einsatzort. min = Minuten bis zur Ankunft
export function stand(e, f, now = Date.now()) {
  const z = zeiten(e, f); if (!z) return null;
  const x = uhr(e, now), w = wegVon(e, f), m = Math.min(Math.max(0, laenge(w) - f.ueb.stop), Math.max(0, (x - z.xab) / 1000 * f.ueb.v));
  return { ll: punkt(w, m), s: x >= z.xan ? 4 : x >= z.xab ? 3 : 2, z, min: Math.max(0, Math.ceil((z.xan - x) / (tempo(e, now) || 1) / 60e3)) };
}
export const parkplatz = i => 15 + 14 * i;   // wer später kommt, stellt sich hinter die anderen

// ---------------------------------------------------------------- Übung anlegen
const kopf = v => String(v || '').trim().toUpperCase();
const sauber = n => String(n).replace(/\s*,\s*/g, ' ');
// Fahrzeuge zur Auswahl: { typ, name, org, weg, ab, v, an: vorausgewählt }. flotte = Fahrzeuge der Einheit aus der Verwaltung
export function vorschlag(sc, flotte = []) {
  let frei = flotte.filter(v => v.name && !/^(AB|FWA|ANH)/.test(kopf(v.typ)));
  const out = [], eigen = (typ, name, ab, an) => out.push({ typ, name: sauber(name), ab, an, ...EIGENER_WEG });
  if (sc.fahrzeuge) {   // eigenes Szenario: Fahrzeuge stehen fest, die übrigen eigenen lassen sich dazunehmen
    out.push(...sc.fahrzeuge.map(v => ({ ...v, an: true })));
    frei = frei.filter(v => !out.some(x => x.name === sauber(v.name)));
    frei.forEach((v, i) => eigen(v.typ || '', v.name, 210 + i * 20, false));
    return out;
  }
  const treffer = sc.eigene.map(k => { const i = frei.findIndex(v => EIGENE[k].rx.test(kopf(v.typ))); return i < 0 ? null : [frei.splice(i, 1)[0], EIGENE[k].ab]; }).filter(Boolean);
  if (treffer.length) {
    for (const [v, ab] of treffer) eigen(v.typ, v.name, ab, true);
    frei.forEach((v, i) => eigen(v.typ || '', v.name, 210 + i * 20, false));
  } else for (const k of sc.eigene) if (EIGENE[k].ersatz) eigen(...EIGENE[k].ersatz, EIGENE[k].ab, true);
  return [...out, ...sc.fremde.map(v => ({ ...v, an: true }))];
}
// Angaben zu einem Fahrzeug der Übung, wie sie in e.forces stehen
export function kraft(v) {
  const d = TYPES[v.typ] || [0, 1, 2, 0], sym = v.org && v.org !== 'fw' ? null : symForType(v.typ);
  return { typ: v.typ, org: v.org || 'fw', staerke: d.slice(0, 3), pa: d[3], ...(sym ? { sym } : {}) };
}
export const neueKraft = v => ({ id: uid(), t: Date.now(), name: v.name, status: 'anfahrt', sec: null, funk: '', auftrag: '', ...kraft(v) });
// Alarm wie aus Fax oder FE2, damit der Einsatz auf demselben Weg entsteht
export const alarmVon = (sc, fz) => ({ nr: 'ÜBUNG', stichwort: sc.stichwort, schlagwort: sc.schlagwort, strasse: sc.strasse, ort: sc.ort, bemerkung: sc.meldung,
  koord: { lat: sc.ll[0], lng: sc.ll[1], src: 'Übung' }, einsatzmittel: fz.map(v => v.name).join(', ') });
// Nach dem Übernehmen des Alarms: Fahrzeuge mit Typ und Anfahrt versehen
export function einrichten(e, sc, fz) {
  e.ueb = { sc: sc.id, t0: e.created };
  e.title = uebTitel(sc.name);
  if (e.map) e.map.zoom = 15;   // etwas weiter weg als sonst, damit die Anfahrt zu sehen ist
  const da = [];
  for (const v of fz) {
    const f = e.forces.find(x => x.name === v.name && !x.ueb); if (!f) continue;
    const k = kraft(v), p = sc.wege?.[v.weg];
    Object.assign(f, k, { ueb: { ...(p ? { p } : { w: v.weg }), ab: v.ab, v: v.v, stop: 0, s: 2 } });
    if (f.person) { delete f.person; if (!k.sym) delete f.sym; }   // gewählt sind nur Fahrzeuge
    if (zeiten(e, f)) da.push(f); else delete f.ueb;
  }
  da.sort((a, b) => zeiten(e, a).an - zeiten(e, b).an).forEach((f, i) => { f.ueb.stop = parkplatz(i); });
  if (sc.meldung) e.log.push({ id: uid(), t: e.created, text: `Übungslage: ${sc.meldung}` });
}

// ---------------------------------------------------------------- Eigene Szenarien: Zeile uz:<id> im Raum der Einheit, verschlüsselt
// Wie in szenarien.js, statt eigene/fremde: fahrzeuge = [{ typ, name, org, weg, ab, v }], wege = { Startort: Punkte }, einlagen = [{ min, text }]
const RAUM = () => prefs.unit.id + ':unit';
export async function ladeSzenarien() {
  const { data, error } = await (await api()).from('lk_items').select('id,data,u,deleted').eq('room', RAUM()).like('id', 'uz:%');
  if (error) throw error;
  const { rows } = await E2E.openRows(data.filter(r => !r.deleted));
  return rows.filter(r => r.data?.ll).map(r => ({ ...r.data, id: r.id.slice(3), u: r.u })).sort((a, b) => a.name.localeCompare(b.name, 'de'));
}
export async function speichereSzenario({ id = uid(), u = 0, ...sc }, del = false) {
  const { error } = await (await api()).from('lk_items').upsert([{ unit: prefs.unit.id, room: RAUM(), id: 'uz:' + id, kind: 'unit', data: del ? null : await E2E.seal(sc), u: Math.max(Date.now(), u + 1), deleted: del }]);
  if (error) throw error;
}
export { loadFleet };
