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
export const slotName = (r, k) => (k === 'x' ? 'Material und Leitungsbau' : slots(r).find(s => s.k === k)?.name || 'Pumpe');

// r.veh = { '0': [Fahrzeug], …, e: [], x: [] }, x = weitere Fahrzeuge (Schläuche, Leitungsbau, Reserve). Ein Fahrzeug steht nur an einem Platz.
export const allVeh = r => Object.entries(r.veh || {}).flatMap(([k, l]) => l.map(v => ({ ...v, k })));
export function assign(r, k, v) {
  unassign(r, v); r.veh ||= {}; (r.veh[k] ||= []).push({ id: v.id || null, name: v.name || '', typ: v.typ || '' });
}
export function unassign(r, v) {
  for (const k of Object.keys(r.veh || {})) { r.veh[k] = r.veh[k].filter(x => !sameVeh(x, v)); if (!r.veh[k].length) delete r.veh[k]; }
}
// Weniger Pumpen als vorher: deren Fahrzeuge zu den weiteren Fahrzeugen stellen. Ergebnis: verschobene Fahrzeuge
export function prune(r) {
  const n = r.calc?.pumps.length, out = []; if (!n || !r.veh) return out;
  for (const k of Object.keys(r.veh)) if (/^\d+$/.test(k) && +k >= n) { out.push(...r.veh[k]); delete r.veh[k]; }
  if (out.length) (r.veh.x ||= []).push(...out);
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
export function compare(r, mat, fleet) {
  const need = { b: mat.hoses + mat.spareHoses, p: mat.pumps + mat.sparePumps, d: mat.valves, s: mat.bridges }, have = { b: 0, p: 0, d: 0, s: 0 }, unknown = [], assumed = [];
  for (const v of allVeh(r)) {
    const l = loadOf(v, fleet);
    if (!l) { unknown.push(v); continue; }
    if (l.norm) assumed.push(v);
    for (const k of Object.keys(LOAD)) have[k] += +l[k] || 0;
  }
  return { rows: Object.keys(LOAD).filter(k => need[k] > 0).map(k => ({ k, name: LOAD[k], need: need[k], have: have[k], miss: Math.max(0, need[k] - have[k]) })), unknown, assumed };
}

// Abschnitt „Wasserförderung“ in den Kräften des FA nachführen. Ändert forces und sections, gibt Einträge für den Verlauf zurück.
// routes = Strecken des Einsatzes mit r.ea (gewünscht), stands = [{ rid, k }] = gerade als „Pumpe steht“ gemeldete Plätze.
export const SEC = 'Wasserförderung';
export function toForces(forces, sections, routes, stands = [], now = Date.now()) {
  const log = [], ours = routes.filter(r => r.ea), want = ours.flatMap(r => allVeh(r).map(v => ({ ...v, r })));
  let sec = sections.find(s => !s.br && String(s.name || '').trim().toLowerCase() === SEC.toLowerCase());
  const find = v => forces.find(f => v.id && f.id === v.id) || forces.find(f => !f.person && f.status !== 'ab' && sameVeh({ name: f.name }, { name: v.name }));
  if (!sec && want.some(find)) { sec = { id: 'wasserf', t: now, name: SEC, leiter: '', funk: '', auftrag: 'Wasserförderung über lange Schlauchstrecke', color: '#00a3a3' }; sections.push(sec); log.push(`Einsatzabschnitt „${SEC}“ gebildet`); }
  if (!sec) return log;
  const keep = new Set();
  for (const v of want) {
    const f = find(v); if (!f) continue; keep.add(f.id);
    if (f.sec !== sec.id) { f.sec = sec.id; f.fs = 1; log.push(`${vehLabel(f)}: Abschnitt ${sec.name}, ${slotName(v.r, v.k)}`); }
    if (stands.some(s => s.rid === v.r.id && s.k === v.k) && ['anfahrt', 'vorort', 'bereit'].includes(f.status)) { f.status = 'einsatz'; f.ankunft ||= now; log.push(`${vehLabel(f)}: Im Einsatz`); }
  }
  // Nur Fahrzeuge zurückstellen, die diese App selbst zugeordnet hat
  for (const f of forces) if (f.fs && !keep.has(f.id)) { delete f.fs; if (f.sec === sec.id) { f.sec = null; log.push(`${vehLabel(f)}: nicht mehr im Abschnitt ${sec.name}`); } }
  return log;
}
