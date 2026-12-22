// Aufbau der Strecke: Fahrzeuge je Pumpe, Stand des Aufbaus, Abgleich mit der Beladung, Abschnitt in den Kräften.
// Reine Rechenfunktionen ohne Seite und Netz (tools/test-team.mjs).
import { stepLen } from './calc.js';
import { normOf } from './norm.js';

// Funkrufname vergleichbar machen: „FL Taufkirchen 40/1“ = „Florian Taufkirchen 40/1“ (wie funkKey im FA, js/kraefte.js)
export function vkey(s) {
  s = String(s || '').toLowerCase().trim();
  const m = s.replace(/\([^)]*\)/g, ' ').match(/([a-zäöüß][a-zäöüß.-]*)?\s*(\d{1,3})\s*\/\s*(\d{1,2})\b/);
  if (!m) return s.replace(/\s+/g, ' ');
  const place = (m[1] || '').replace(/[.-]+$/, '');
  return `${['fl', 'florian', 'flo'].includes(place) ? '' : place} ${+m[2]}/${+m[3]}`;
}
export const sameVeh = (a, b) => (!!a.id && a.id === b.id) || (!!a.name && vkey(a.name) === vkey(b.name));
export const vehLabel = v => [v.typ, v.name].filter(Boolean).join(' · ') || 'Fahrzeug';

// Plätze der Strecke: '0', '1', … = Pumpen, 'e' = Pumpe an der Einsatzstelle
export function slots(r) {
  const c = r.calc; if (!c) return [];
  const a = c.pumps.map((p, i) => ({ k: String(i), name: `Pumpe ${i + 1}`, ll: p.ll, m: p.m, pin: p.pin, pout: p.pout, bad: p.bad }));
  a.push({ k: 'e', name: 'Einsatzstelle', ll: r.pts[r.pts.length - 1], m: c.len, pin: c.end, pout: null, bad: false });
  return a.map((s, i) => ({ ...s, prev: a[i - 1] || null, next: a[i + 1] || null, toNext: a[i + 1] ? a[i + 1].m - s.m : 0,
    hoses: a[i + 1] ? Math.ceil((a[i + 1].m - s.m) / stepLen(r.opt?.extra || 0) - 0.05) * (r.opt?.lines || 1) : 0 }));
}
export const slotName = (r, k) => (k === 'x' ? 'ohne feste Pumpe' : slots(r).find(s => s.k === k)?.name || 'Pumpe');

// r.veh = { '0': [Fahrzeug], …, e: [], x: [] }: wer welche Pumpe betreibt, x = Fahrzeuge der Strecke ohne feste Pumpe.
// Ein Fahrzeug darf mehrere Pumpen betreiben, eine Pumpe braucht kein festes Fahrzeug.
export const allVeh = r => Object.entries(r.veh || {}).flatMap(([k, l]) => l.map(v => ({ ...v, k })));
const has = (r, v, k) => (r.veh?.[k] || []).some(x => sameVeh(x, v));
export function assign(r, k, v) {
  if (k === 'x' ? allVeh(r).some(x => sameVeh(x, v)) : has(r, v, k)) return;
  r.veh ||= {}; if (k !== 'x') drop(r, 'x', v);
  (r.veh[k] ||= []).push({ id: v.id || null, name: v.name || '', typ: v.typ || '' });
}
function drop(r, k, v) { if (!r.veh?.[k]) return; r.veh[k] = r.veh[k].filter(x => !sameVeh(x, v)); if (!r.veh[k].length) delete r.veh[k]; }
// Mit k: nur von dieser Pumpe nehmen, das Fahrzeug bleibt an der Strecke. Ohne k: ganz abziehen
export function unassign(r, v, k = null) {
  for (const q of k == null ? Object.keys(r.veh || {}) : [k]) drop(r, q, v);
  if (k != null) assign(r, 'x', v);
}
// Abschnitt „Wasserförderung“ und Fahrzeuge der Strecke sind dasselbe: im FA hineingezogene zählen mit, dort herausgezogene nicht mehr.
export const secOf = sections => (sections || []).find(s => !s.br && String(s.name || '').toLowerCase().includes(SEC.toLowerCase())) || null;
const findForce = (forces, v) => forces.find(f => v.id && f.id === v.id) || forces.find(f => !f.person && f.status !== 'ab' && sameVeh({ name: f.name }, { name: v.name }));
const gone = (v, forces, sec) => { const f = sec && findForce(forces, v); return !!f?.fs && f.sec !== sec.id; };
// Alle Fahrzeuge der Strecke, jedes einmal: { id, name, typ, ks: [Plätze] }. free = im Abschnitt, aber bei mehreren Strecken noch keiner zugeteilt
export function crewOf(r, forces = [], sections = [], routes = [r]) {
  const sec = secOf(sections), list = [], free = [];
  for (const v of allVeh(r)) {
    if (gone(v, forces, sec)) continue;
    const o = list.find(x => sameVeh(x, v)) || (list.push({ id: v.id, name: v.name, typ: v.typ, ks: [] }), list[list.length - 1]);
    if (v.k !== 'x') o.ks.push(v.k);
  }
  if (sec) for (const f of forces) {
    if (f.sec !== sec.id || f.person || f.status === 'ab' || routes.some(q => allVeh(q).some(v => findForce(forces, v) === f))) continue;
    (routes.length > 1 ? free : list).push({ id: f.id, name: f.name || '', typ: f.typ || '', ks: [] });
  }
  return { list, free };
}

// Verlegeauftrag: r.lay = { [Rufname]: { a: Platz am Anfang, b: Platz am Ende } }. Liegt b vor a, wird Richtung Wasserentnahme verlegt.
// Ergebnis: { a, b: Plätze, dir, stops: Plätze dazwischen, m, hoses } oder null (kein Auftrag oder Pumpe gibt es nicht mehr)
export function order(r, v) {
  const o = v?.name && r.lay?.[vkey(v.name)], sl = slots(r); if (!o) return null;
  const i = sl.findIndex(s => s.k === o.a), j = sl.findIndex(s => s.k === o.b); if (i < 0 || j < 0 || i === j) return null;
  const lo = Math.min(i, j), hi = Math.max(i, j);
  return { a: sl[i], b: sl[j], dir: j > i ? 1 : -1, stops: sl.slice(lo, hi + 1), m: sl[hi].m - sl[lo].m, hoses: sl.slice(lo, hi).reduce((n, s) => n + s.hoses, 0) };
}
export function setOrder(r, v, a, b) {
  const k = vkey(v.name); if (!k) return; r.lay = { ...r.lay };
  if (a == null || b == null || a === b) delete r.lay[k]; else r.lay[k] = { a, b };
}
// Führt dieses Fahrzeug den Abschnitt „Wasserförderung“? Im FA eingetragener Abschnittsleiter: das Fahrzeug selbst oder eine Führungskraft darin
export function leads(name, forces, sections) {
  const sec = secOf(sections), l = name && sec?.leiterF && forces.find(f => f.id === sec.leiterF), f = l && l.at ? forces.find(x => x.id === l.at) : l;
  return !!f && sameVeh({ name: f.name }, { name });
}

// Weniger Pumpen als vorher: deren Fahrzeuge zu den weiteren Fahrzeugen stellen. Ergebnis: verschobene Fahrzeuge
export function prune(r) {
  const n = r.calc?.pumps.length, out = []; if (!n || !r.veh) return out;
  for (const k of Object.keys(r.veh)) if (/^\d+$/.test(k) && +k >= n) { out.push(...r.veh[k]); delete r.veh[k]; }
  for (const v of out) assign(r, 'x', v);
  return out;
}

// Stand: mark(k) = { p, l, w: Zeitpunkte, m }. moved = Pumpe wurde seit „Pumpe steht“ um mehr als 30 m verschoben
export const moved = (s, m) => !!m.p && m.m != null && Math.abs(m.m - s.m) > 30;
export function progress(r, mark) {
  const a = slots(r), on = f => a.filter(s => mark(s.k)[f] && !(f === 'p' && moved(s, mark(s.k)))).length;
  return { n: a.length, p: on('p'), w: on('w'), sections: a.length - 1, l: a.filter(s => s.next && mark(s.k).l).length };
}

// Beladung: fleet = [{ name, typ, b: B-Schläuche, p: PFPN 10-1000, d: Druckbegrenzungsventile, s: Sätze Schlauchbrücken }]
export const LOAD = { b: 'B-Schläuche', p: 'Pumpen PFPN 10-1000', d: 'Druckbegrenzungsventile', s: 'Schlauchbrücken (Sätze)' };
// Beladung eines Fahrzeugs: eigene Angaben, was fehlt nach Normbeladung des Typs. norm = Angabe stammt (teilweise) aus der Norm. null = nichts bekannt
export function loadOf(v, fleet) {
  const f = fleet.find(x => sameVeh({ name: x.name }, v)), n = normOf(f?.typ || v.typ), l = { norm: false }; let any = false;
  for (const k of Object.keys(LOAD)) { l[k] = f?.[k] ?? n?.[k] ?? null; if (l[k] != null) any = true; if (f?.[k] == null && n?.[k] != null) l.norm = true; }
  return any ? l : null;
}
export function compare(list, mat, fleet) {
  const need = { b: mat.hoses + mat.spareHoses, p: mat.pumps + mat.sparePumps, d: mat.valves, s: mat.bridges }, have = { b: 0, p: 0, d: 0, s: 0 }, unknown = [], assumed = [];
  for (const v of list) {
    const l = loadOf(v, fleet);
    if (!l) { unknown.push(v); continue; }
    if (l.norm) assumed.push(v);
    for (const k of Object.keys(LOAD)) have[k] += +l[k] || 0;
  }
  return { rows: Object.keys(LOAD).filter(k => need[k] > 0).map(k => ({ k, name: LOAD[k], need: need[k], have: have[k], miss: Math.max(0, need[k] - have[k]) })), unknown, assumed };
}

// Abschnitt „Wasserförderung“ in den Kräften des FA nachführen. Ändert forces und sections, gibt Einträge für den Verlauf zurück.
// routes = Strecken des Einsatzes, stands = [{ rid, k }] = gerade als „Pumpe steht“ gemeldete Plätze.
// add/del = in dieser App gerade zugeteilte bzw. abgezogene Fahrzeuge. Sonst gilt, was im FA eingeteilt ist (f.fs = von dieser App in den Abschnitt gestellt).
export const SEC = 'Wasserförderung';
export function toForces(forces, sections, routes, { stands = [], add = [], del = [] } = {}, now = Date.now()) {
  const log = [], want = routes.flatMap(r => allVeh(r).map(v => ({ ...v, r })));
  const find = v => findForce(forces, v); let sec = secOf(sections);
  if (!sec && want.some(find)) { sec = { id: 'wasserf', t: now, name: SEC, leiter: '', funk: '', auftrag: 'Wasserförderung über lange Schlauchstrecke', color: '#00a3a3' }; sections.push(sec); log.push(`Einsatzabschnitt „${SEC}“ gebildet`); }
  if (!sec) return log;
  const keep = new Set();
  for (const v of want) {
    const f = find(v); if (!f) continue; keep.add(f.id);
    if (f.sec !== sec.id && f.fs && !add.some(x => find(x) === f)) continue;       // im FA woanders eingeteilt
    f.fs = 1;
    if (f.sec !== sec.id) { f.sec = sec.id; log.push(`${vehLabel(f)}: Abschnitt ${sec.name}, ${slotName(v.r, v.k)}`); }
    if (stands.some(s => s.rid === v.r.id && s.k === v.k) && ['anfahrt', 'vorort', 'bereit'].includes(f.status)) { f.status = 'einsatz'; f.ankunft ||= now; log.push(`${vehLabel(f)}: Im Einsatz`); }
  }
  // Ohne Strecke bleiben Fahrzeuge im Abschnitt, bis sie jemand abzieht
  for (const v of del) { const f = find(v); if (f && f.sec === sec.id && !keep.has(f.id)) { f.sec = null; delete f.fs; log.push(`${vehLabel(f)}: nicht mehr im Abschnitt ${sec.name}`); } }
  return log;
}
