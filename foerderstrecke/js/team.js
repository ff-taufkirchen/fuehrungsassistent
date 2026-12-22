// Aufbau der Strecke: Fahrzeuge je Pumpe, Stand des Aufbaus, Abgleich mit der Beladung, Abschnitt in den Kräften.
// Reine Rechenfunktionen ohne Seite und Netz (tools/test-team.mjs).
import { stepLen, cumLen, pointAt } from './calc.js';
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
  a.push({ k: 'e', name: 'Einsatzstelle', ll: r.pts[r.pts.length - 1], m: c.len, pin: c.end, pout: null, bad: false, tank: !!r.opt?.open });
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
// Aufgezeichnete Strecken (rec) beanspruchen den Abschnitt nicht: Dort zählen nur ausdrücklich zugeteilte Fahrzeuge
export function crewOf(r, forces = [], sections = [], routes = [r]) {
  const sec = secOf(sections), list = [], free = [];
  for (const v of allVeh(r)) {
    if (gone(v, forces, sec)) continue;
    const o = list.find(x => sameVeh(x, v)) || (list.push({ id: v.id, name: v.name, typ: v.typ, ks: [] }), list[list.length - 1]);
    if (v.k !== 'x') o.ks.push(v.k);
  }
  if (sec) for (const f of forces) {
    if (f.sec !== sec.id || f.person || f.status === 'ab' || routes.some(q => allVeh(q).some(v => findForce(forces, v) === f))) continue;
    (r.rec || routes.filter(q => !q.rec).length > 1 ? free : list).push({ id: f.id, name: f.name || '', typ: f.typ || '', ks: [] });
  }
  return { list, free };
}

// Verlegeauftrag: r.lay = { [Rufname]: { a: Platz am Anfang, b: Platz am Ende, n: Schläuche bis zur Übergabe } }. Liegt b vor a, wird Richtung Wasserentnahme verlegt.
// Ohne n verlegt das Fahrzeug bis b. Mit n endet es nach n Schläuchen, dort übernimmt das Fahrzeug, dessen a = '@' + Rufname ist.
// mark('@' + Rufname) = { h: Zeitpunkt, m, d: Richtung }: tatsächliche Übergabestelle, vom Fahrzeug gemeldet, geht vor n.
// Ergebnis: { a, b: Plätze, dir, stops: Plätze dazwischen, m, hoses, part: endet an einer Übergabe } oder null (kein Auftrag oder er passt nicht mehr zur Strecke)
const NONE = () => ({}), handAt = k => typeof k === 'string' && k[0] === '@';
export const handKey = v => '@' + vkey(v.name);
export const handover = k => handAt(k);
const hosesFor = (r, len) => Math.max(0, Math.ceil(len / stepLen(r.opt?.extra || 0) - 0.05)) * (r.opt?.lines || 1);
const handSlot = (r, k, m) => ({ k, h: true, name: `Übergabe bei ${Math.round(m).toLocaleString('de-DE')} m`, m, ll: pointAt(r.pts, cumLen(r.pts), m), pin: null, pout: null, bad: false });
function handStart(r, k, mark, depth) {
  const o = depth < 9 ? order(r, { name: k.slice(1) }, mark, depth + 1) : null, x = mark(k);
  return o ? { s: o.b, dir: o.dir } : x.h && x.d && x.m > 0 && x.m < r.calc.len && !r.lay?.[k.slice(1)] ? { s: handSlot(r, k, x.m), dir: x.d } : null;
}
export function order(r, v, mark = NONE, depth = 0) {
  const key = v?.name && vkey(v.name), o = key && r.lay?.[key], sl = slots(r); if (!o || !sl.length) return null;
  const st = handAt(o.a) ? handStart(r, o.a, mark, depth) : { s: sl.find(s => s.k === o.a) }, a = st?.s; let b = sl.find(s => s.k === o.b); if (!a || !b) return null;
  const dir = Math.sign(b.m - a.m); if (!dir || (st.dir && st.dir !== dir)) return null;
  let way = [a, ...(dir > 0 ? sl : [...sl].reverse()).filter(s => (s.m - a.m) * dir > 1 && (b.m - s.m) * dir > 1), b];
  const x = mark('@' + key), lines = r.opt?.lines || 1; let cut = x.h && (x.m - a.m) * dir > 1 && (b.m - x.m) * dir > 1 ? x.m : null;
  if (cut == null && o.n > 0) {
    let n = o.n;
    for (let i = 1; i < way.length; i++) { const q = hosesFor(r, Math.abs(way[i].m - way[i - 1].m)); if (n < q) { cut = way[i - 1].m + dir * Math.floor(n / lines) * stepLen(r.opt?.extra || 0); break; } n -= q; }
  }
  if (cut != null && (cut - a.m) * dir <= 1) return null;
  if (cut != null) { const near = way.find(s => Math.abs(s.m - cut) <= 1); b = near || handSlot(r, '@' + key, cut); way = [...way.filter(s => (cut - s.m) * dir > 1), b]; }
  const stops = (dir > 0 ? way : [...way].reverse()).map((s, i, l) => { const next = l[i + 1] || null; return { ...s, prev: l[i - 1] || null, next, toNext: next ? next.m - s.m : 0, hoses: next ? hosesFor(r, next.m - s.m) : 0 }; });
  return { a, b, dir, stops, m: Math.abs(b.m - a.m), hoses: stops.reduce((n, s) => n + s.hoses, 0), part: cut != null };
}
// Wer übernimmt an der Übergabe dieses Fahrzeugs? Ergebnis: Rufname wie in r.lay oder null
export const follower = (r, v) => Object.entries(r.lay || {}).find(([, o]) => o.a === handKey(v))?.[0] || null;
export function setOrder(r, v, a, b, n = null) {
  const k = vkey(v.name); if (!k) return; const old = r.lay?.[k]; r.lay = { ...r.lay };
  if (a == null || b == null || a === b) {
    delete r.lay[k]; const f = follower(r, v); if (!f) return;
    if (old) r.lay[f] = { ...r.lay[f], a: old.a }; else delete r.lay[f];          // das zweite Fahrzeug übernimmt den Rest von vorn
    return;
  }
  r.lay[k] = { a, b, ...(n > 0 ? { n } : {}) };
  for (let f = follower(r, v), i = 0; f && old && old.b !== b && i < 9; f = follower(r, { name: f }), i++) if (r.lay[f].b === old.b) r.lay[f] = { ...r.lay[f], b };   // neues Ziel gilt auch für die Ablösung
}
// So viele Schläuche kann das Fahrzeug bis zur Übergabe verlegen, ohne die Reserve anzugreifen
export function handHoses(r, v, fleet) {
  const k = vkey(v.name), o = r.lay?.[k], lines = r.opt?.lines || 1, at = n => ({ ...r, lay: { ...r.lay, [k]: { a: o.a, b: o.b, n } } }); if (!o) return null;
  const full = order(at(0), v), have = loadOf(v, fleet)?.b; if (!full || full.hoses < 2 * lines) return null;
  let n = Math.floor(Math.min(full.hoses - lines, have ?? full.hoses / 2) / lines) * lines;
  for (; n >= lines; n -= lines) { const x = order(at(n), v); if (have == null || (x && x.hoses + (x.stops.length - 1) * 2 <= have)) return n; }
  return null;
}
// Reicht der Schlauch an Bord für den Auftrag? Reserve wie in der Strecke: 2 B je Pumpe (Merkblatt 5.008).
// Ergebnis: { need, spare, have, norm, miss, state: 'bad' = zu wenig, 'tight' = ohne volle Reserve, 'ok', '?' = Beladung nicht bekannt, fit: Platz, bis zu dem es mit Reserve reicht } oder null
export function plausible(r, v, fleet, o = order(r, v)) {
  if (!o) return null;
  const l = loadOf(v, fleet), have = l?.b ?? null, spare = (o.stops.length - 1) * 2, c = { need: o.hoses, spare, have, norm: !!l?.norm && fleet.find(x => sameVeh({ name: x.name }, v))?.b == null, miss: 0, fit: null };
  if (have == null) return { ...c, state: '?' };
  c.miss = Math.max(0, o.hoses - have); c.state = c.miss ? 'bad' : have < o.hoses + spare ? 'tight' : 'ok';
  const way = o.dir > 0 ? o.stops : [...o.stops].reverse(); let n = 0;
  for (let i = 1; i < way.length; i++) { n += (o.dir > 0 ? way[i - 1] : way[i]).hoses; if (n + i * 2 > have) break; c.fit = way[i]; }
  return c;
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
