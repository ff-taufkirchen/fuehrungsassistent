// Aufbau der Strecke: Fahrzeuge zuteilen, Stand abhaken, Ansicht „Meine Pumpe“, Fahrzeuge der Einheit mit Beladung.
import { $, esc, toast, sheet, confirmDlg, fmtTime, shareOrDownload, safeName } from '../../js/util.js';
import * as T from './team.js';
import { normOf, moduleOf } from './norm.js';
import * as cloud from './cloud.js';
import { startLay } from './layview.js';
import { de } from './profile.js';
import { PIN, TANK_MIN } from './calc.js';

const num = v => Math.round(v).toLocaleString('de-DE');
export const STEPS = { p: 'Pumpe gesetzt', l: 'Leitung liegt', w: 'Wasser marsch' };
let X = null;      // aus app.js: { route, editable, ui, saveUi, render, home, open }
export function initCrew(ctx) { X = ctx; }
export const markOf = r => k => cloud.mark(r.id, k);
// Gäste melden den Stand im laufenden Einsatz, ändern aber keine Strecke
export const canMark = r => cloud.unit()?.role !== 'guest' || r.room === cloud.net.active?.room;

// ---------------------------------------------------------------- Kräfte im FA
// Änderungen werden vorgemerkt und bei der nächsten Verbindung eingetragen: { stands: [{ rid, k }], add: [Fahrzeug], del: [Fahrzeug] }
let flushing = null;               // wird gerade eingetragen
export async function flushForces() {
  const q = X.ui.kq; if (flushing || !q || cloud.net.state !== 'ok') return;
  const a = cloud.net.active; if (!a || a.room !== q.room) { delete X.ui.kq; X.saveUi(); return; }   // Einsatz beendet
  flushing = q;
  try {
    delete X.ui.kq;                                             // was währenddessen dazukommt, bleibt vorgemerkt
    await cloud.patchForces((f, s) => T.toForces(f, s, live(), q)); X.saveUi();
  } catch (err) {
    console.warn('Kräfte', err); const n = X.ui.kq;
    X.ui.kq = n ? { room: q.room, stands: [...q.stands, ...n.stands], add: [...q.add.filter(v => !n.del.some(x => T.sameVeh(x, v))), ...n.add], del: [...q.del.filter(v => !n.add.some(x => T.sameVeh(x, v))), ...n.del] } : q; X.saveUi();
  } finally { flushing = null; }
}
const live = () => cloud.list().filter(r => r.room && r.room === cloud.net.active?.room);
const isLive = r => !!r.room && r.room === cloud.net.active?.room;
export function queueForces(r, { stand = null, add = null, del = null } = {}) {
  if (!isLive(r)) return;
  const q = X.ui.kq ||= { room: r.room, stands: [], add: [], del: [] };
  if (stand != null) q.stands.push({ rid: r.id, k: stand });
  if (add) { q.del = q.del.filter(v => !T.sameVeh(v, add)); q.add.push(add); }
  if (del) { q.add = q.add.filter(v => !T.sameVeh(v, del)); q.del.push(del); }
  X.saveUi(); flushForces();
}
// Fahrzeuge der Strecke, im Einsatz abgeglichen mit dem Abschnitt „Wasserförderung“ im FA
function crew(r) {
  if (!isLive(r)) return T.crewOf(r);
  const del = [...(flushing?.del || []), ...(X.ui.kq?.del || [])], here = v => !del.some(x => T.sameVeh(x, v)) || T.allVeh(r).some(x => T.sameVeh(x, v));   // Abgezogene sofort ausblenden
  const c = T.crewOf(r, cloud.net.forces, cloud.net.sections, live()); return { list: c.list.filter(here), free: c.free.filter(here) };
}
// Schlauchvorrat je Fahrzeug der Strecke für das Verlegen
export const loads = r => crew(r).list.map(v => ({ name: v.name || v.typ, b: T.loadOf(v, fleet())?.b || 0, own: !!cloud.own() && T.sameVeh({ name: v.name }, { name: cloud.own() }) })).filter(v => v.b > 0 && (v.own || !cloud.vehicleMode()));   // Fahrzeugtablet: nur die eigene Beladung
export const vehAt = (r, k) => crew(r).list.filter(v => v.ks.includes(k));

// ---------------------------------------------------------------- Stand abhaken
// since: Meldungen von danach lassen sich ohne Rückfrage zurücknehmen
export async function toggle(r, k, f, since = Infinity) {
  const m = cloud.mark(r.id, k), s = T.slots(r).find(x => x.k === k); if (!s || !canMark(r)) return;
  if (m[f] && !(f === 'p' && T.moved(s, m))) {
    if (m[f] < since && !await confirmDlg(`„${STEPS[f]}“ bei ${s.name} (${fmtTime(m[f])} Uhr) zurücknehmen?`, 'Zurücknehmen')) return;
    cloud.setMark(r, k, { [f]: null });
  } else { cloud.setMark(r, k, { [f]: Date.now(), ...(f === 'p' ? { m: s.m } : {}) }); if (f === 'p') queueForces(r, { stand: k }); }
  X.render();
}
const steps = (r, s, big = false) => {
  const m = cloud.mark(r.id, s.k), mv = T.moved(s, m), dis = canMark(r) ? '' : 'disabled';
  const btn = f => { const on = m[f] && !(f === 'p' && mv); return `<button class="${on ? 'on' : ''}" data-st="${f}" data-k="${s.k}" ${dis}><b>${on ? '✓ ' : ''}${STEPS[f]}</b>${on ? `<small>${fmtTime(m[f])} Uhr</small>` : big && f === 'l' ? `<small>bis ${s.next.name}</small>` : ''}</button>`; };
  return `${mv ? `<div class="note">Der Standort wurde geändert, seit die Pumpe als aufgebaut gemeldet wurde: jetzt bei ${num(s.m)} m statt ${num(m.m)} m.</div>` : ''}<div class="steps ${big ? 'big' : ''}">${btn('p')}${s.next ? btn('l') : ''}${btn('w')}</div>`;
};

// ---------------------------------------------------------------- Ansicht „Aufbau“
const fleet = () => cloud.list('fv');
const pumpsText = (r, v) => (v.ks.length ? 'betreibt ' + v.ks.map(k => (k === 'e' ? 'Pumpe an der Einsatzstelle' : T.slotName(r, k))).join(', ') : 'ohne feste Pumpe');
const loadShort = v => { const b = T.loadOf(v, fleet()); return [b?.b != null && `${b.b} B-Schläuche`, b?.p > 0 && T_pl(b.p), b?.norm && 'Normbeladung'].filter(Boolean).join(' · ') || 'Beladung nicht bekannt'; };
// Reicht der Schlauch an Bord für den Verlegeauftrag?
const missText = c => (c.state === 'bad' ? `Zu wenig Schlauch: ${c.need} B nötig, ${c.have} B an Bord${c.norm ? ' (Normbeladung)' : ''}, es fehlen ${c.miss} B`
  : c.state === 'tight' ? `Zu knapp: ${c.need} B nötig, ${c.have} B an Bord${c.norm ? ' (Normbeladung)' : ''}. Für die Reserve (2 B je Pumpe) fehlen ${c.need + c.spare - c.have} B` : '');
const orderOf = (r, v) => T.order(r, v, markOf(r)), fits = (r, v) => T.plausible(r, v, fleet(), orderOf(r, v));
const reported = (r, v) => { const m = cloud.mark(r.id, T.handKey(v)); return m.h ? m : null; };       // Übergabe vom Fahrzeug gemeldet
const nameOf = (r, k) => { const v = crew(r).list.find(x => T.vkey(x.name) === k); return v ? v.name : k; };
// Ab der Übergabe muss jemand weiterverlegen, außer die Leitung dieses Abschnitts ist schon als fertig gemeldet
const laidAt = (r, v) => { const h = reported(r, v), o = orderOf(r, v), m = o?.b.h ? o.b.m : !o && h ? h.m : null, s = m == null ? null : T.slots(r).filter(x => x.m < m - 1).pop(); return !!s && !!cloud.mark(r.id, s.k).l; };
const open = (r, v) => !laidAt(r, v) && !!(orderOf(r, v)?.part || (reported(r, v) && !r.lay?.[T.vkey(v.name)])) && !T.follower(r, v);
const missLine = (r, v) => {
  const c = fits(r, v), t = c && missText(c), l = r.lay?.[T.vkey(v.name)], out = [];
  if (t) out.push(t); if (l && !orderOf(r, v)) out.push('Verlegeabschnitt passt nicht mehr, bitte neu wählen'); if (open(r, v)) out.push('Ab der Übergabe übernimmt noch niemand');
  return out.map(x => `<b class="warn">${x}</b><br>`).join('');
};
// Alle Fahrzeuge zusammen: reicht der Schlauch für die ganze Strecke?
function sumNote(list, m) {
  if (!list.length || !m) return '';
  const c = T.compare(list, m, fleet()), b = c.rows.find(x => x.k === 'b'); if (!b?.miss) return '';
  return `<div class="note bad">Schlauch reicht nicht für die ganze Strecke: ${num(b.need)} B nötig (mit Reserve), ${num(b.have)} B auf den Fahrzeugen, es fehlen ${num(b.miss)} B.${c.unknown.length ? ` Nicht mitgezählt, weil die Beladung nicht bekannt ist: ${c.unknown.map(v => esc(v.name || v.typ)).join(', ')}.` : ''}</div>`;
}
export function teamHTML(mat = null) {
  const r = X.route(), sl = T.slots(r); if (!sl.length) return '';
  const ed = X.editable(), g = T.progress(r, markOf(r)), c = crew(r);
  const chips = k => c.list.filter(v => v.ks.includes(k)).map(v => `<span class="chip">${esc(v.name || v.typ)}</span>`).join('');
  return `<h3>Fahrzeuge der Strecke</h3>
    ${c.list.map((v, i) => `<button class="list" data-veh="${i}" ${ed ? '' : 'disabled'}>${esc(T.vehLabel(v))}<small>${orderText(r, v) || 'kein fester Verlegeabschnitt'}<br>${missLine(r, v)}${pumpsText(r, v)}<br>${loadShort(v)}</small></button>`).join('') || '<p class="empty">Noch kein Fahrzeug zugeteilt.</p>'}
    ${sumNote(c.list, mat)}
    ${ed ? `<div class="chips"><button class="chip add" data-add="x">+ Fahrzeug</button></div>` : ''}
    ${c.free.length && ed ? `<div class="note">Im Abschnitt „${T.SEC}“, aber noch keiner Strecke zugeteilt:<div class="chips">${c.free.map((v, i) => `<button class="chip add" data-free="${i}">+ ${esc(v.name || v.typ)}</button>`).join('')}</div></div>` : ''}
    ${isLive(r) ? `<p class="fine">Entspricht dem Abschnitt „${T.SEC}“ im Führungsassistenten. Du kannst die Fahrzeuge hier oder dort zuteilen.</p>` : ''}
    <h3>Aufbau</h3><p class="prog"><b>${g.p} von ${g.n}</b> Pumpen gesetzt · <b>${g.l} von ${g.sections}</b> Leitungen liegen · <b>${g.w} von ${g.n}</b> Wasser marsch</p>
    <button class="btn lay" data-lay>Schlauch verlegen mit GPS</button>
    ${sl.map(s => `<div class="slot"><button class="sh" data-pump="${s.k}"><span class="no ${s.k === 'e' ? 'e' : ''}">${s.k === 'e' ? '' : +s.k + 1}</span><span><b>${s.name}</b><small>${num(s.m)} m${s.tank ? ' · mit Behälter' : ''}${s.pout ? ` · Ausgang ${de(s.pout)} bar` : ''}${s.next ? ` · ${s.hoses} B bis ${s.next.name}` : ''}</small></span><i>›</i></button>
      <div class="chips">${chips(s.k)}${ed ? `<button class="chip add" data-add="${s.k}">Betrieben von …</button>` : ''}</div>${steps(r, s)}</div>`).join('')}
    ${ed && (g.p || g.l || g.w) ? '<button class="btn small" data-reset>Aufbaustand zurücksetzen</button>' : ''}`;
}
const orderText = (r, v) => { const o = orderOf(r, v), h = reported(r, v); return (o ? `verlegt ${o.a.name} bis ${o.b.name}, ${o.hoses} B` : '') + (h ? `${o ? ', ' : ''}Übergabe bei ${num(h.m)} m gemeldet (${fmtTime(h.h)} Uhr)` : ''); };
export async function teamClick(e) {
  const r = X.route(), t = e.target, q = a => t.closest(`[data-${a}]`)?.dataset[a];
  if (t.closest('[data-st]')) return toggle(r, q('k'), q('st'));
  if (q('load')) { const v = crew(r).list.find(x => T.vkey(x.name) === q('load')); return v && editVeh(fleet().find(f => T.sameVeh({ name: f.name }, { name: v.name })) || null, v); }
  if (q('pump')) return openPump(r, q('pump'));
  if (t.closest('[data-lay]')) return startLay(r);
  if (!X.editable()) return;
  if (q('add')) return pick(r, q('add'));
  if (q('veh')) return vehDlg(r, crew(r).list[+q('veh')]);
  if (q('free')) return put(r, 'x', crew(r).free[+q('free')]);
  if (t.closest('[data-reset]') && await confirmDlg('Alle Häkchen des Aufbaus löschen? Die Fahrzeuge bleiben zugeteilt.', 'Zurücksetzen', true)) { cloud.clearMarks(r); X.render(); }
}
function put(r, k, v) { T.assign(r, k, v); r.ea = 1; cloud.save(r); queueForces(r, { add: { id: v.id || null, name: v.name } }); X.render(); }   // ea: Kennzeichen für ältere Versionen der App
function off(r, v, k = null) { T.unassign(r, v, k); if (k == null) { T.setOrder(r, v, null, null); unreport(r, v); } cloud.save(r); queueForces(r, k == null ? { del: { id: v.id || null, name: v.name } } : {}); X.render(); }

// Übergabestelle melden: Der Schlauch ist zu Ende, ab hier verlegt ein anderes Fahrzeug
export function report(r, m, dir) { if (cloud.own() && canMark(r)) cloud.setMark(r, T.handKey({ name: cloud.own() }), { h: Date.now(), m, d: dir }); }
export function unreport(r, v = { name: cloud.own() }) { if (reported(r, v)) cloud.setMark(r, T.handKey(v), { h: null, m: null, d: null }); }
export const isReported = r => (cloud.own() ? reported(r, { name: cloud.own() }) : null);

// Ein Fahrzeug: welche Pumpen betreibt es?
function vehDlg(r, v) {
  if (!v) return;
  const b = document.createElement('div');
  b.innerHTML = `<p data-ls>${loadShort(v)}</p><h4>Verlegt Schlauch</h4><div data-o></div><h4>Betreibt diese Pumpen</h4>${T.slots(r).map(s => `<label class="check"><input type="checkbox" value="${s.k}" ${v.ks.includes(s.k) ? 'checked' : ''}><span>${s.name}<small>bei ${num(s.m)} m</small></span></label>`).join('')}<p class="fine">Ohne Auswahl gehört das Fahrzeug zur Strecke, hat aber keine feste Pumpe.</p>`;
  // Verlegeauftrag: Anfang und Ende wählen, die Richtung ergibt sich daraus
  const key = T.vkey(v.name), sl = T.slots(r), o = { ...r.lay?.[key] }, from = k => `Übergabe von ${esc(nameOf(r, k.slice(1)))}`;
  const nm = k => (T.handover(k) ? from(k) : sl.find(s => s.k === k)?.name || 'wählen');
  const edit = '<button class="btn small" data-eb>Beladung ändern</button>', second = '<button class="btn small" data-next>Zweites Fahrzeug übernimmt den Rest</button>';
  // Reicht der Schlauch? Wenn nicht: zweites Fahrzeug, kürzer oder Beladung berichtigen
  const check = x => {
    const c = fits(r, v); if (!c || c.state === 'ok') return '';
    const more = !x.part && T.handHoses(r, v, fleet()) ? second : '';
    if (c.state === '?') return `<div class="note">Beladung nicht bekannt. Ob der Schlauch reicht, kann die App nicht prüfen.<div class="acts">${more}${edit}</div></div>`;
    return `<div class="note bad"><b>${missText(c)}.</b><div class="acts">${more}${c.fit && !x.part ? `<button class="btn small" data-fit="${c.fit.k}">Nur bis ${c.fit.name}</button>` : ''}${edit}</div></div>`;
  };
  const hand = x => {
    const h = reported(r, v), f = T.follower(r, v); if (!x?.part && !(h && !x)) return '';
    return `<h4>Übergabe</h4><p>${h ? `Vom Fahrzeug gemeldet: Schlauch zu Ende bei ${num(h.m)} m (${fmtTime(h.h)} Uhr).` : `Verlegt ${x.hoses} B bis ${x.b.h ? 'zur ' : ''}${x.b.name}.`}</p>
      ${h || !x ? '' : `<div class="numf hand"><button type="button" data-hn="-10">−10</button><button type="button" data-hn="-1">−1</button><b>${x.hoses} B</b><button type="button" data-hn="1">+1</button><button type="button" data-hn="10">+10</button></div>`}
      ${!open(r, v) ? '' : '<div class="note bad"><b>Ab hier übernimmt noch niemand.</b></div>'}
      <div class="acts"><button class="btn" data-next>${f ? `Danach übernimmt: ${esc(nameOf(r, f))}` : 'Zweites Fahrzeug wählen'}</button>${h ? '' : '<button class="btn small" data-nocut>Ohne Übergabe</button>'}</div>`;
  };
  const draw = () => {
    const x = orderOf(r, v);
    b.querySelector('[data-o]').innerHTML = `<div class="row2"><button class="btn" data-end="a">Von: ${nm(o.a)}</button><button class="btn" data-end="b">Bis: ${nm(o.b)}</button></div><p class="fine">${x ? `${num(x.m)} m, ${x.hoses} B. Das Tablet des Fahrzeugs zeigt genau diesen Abschnitt.` : o.a != null && o.b != null ? 'Dieser Abschnitt passt nicht mehr zur Strecke oder zur Übergabe. Bitte neu wählen.' : 'Ohne Abschnitt wählt das Fahrzeug die Richtung beim Start selbst.'}</p>${check(x)}${hand(x)}${o.a != null || o.b != null ? '<div class="acts"><button class="btn small" data-noend>Abschnitt entfernen</button></div>' : ''}`;
    b.querySelector('[data-ls]').textContent = loadShort(v);
  };
  const keep = () => { put(r, 'x', v); T.setOrder(r, v, o.a ?? null, o.b ?? null, o.n); const f = T.follower(r, v); if (f && !orderOf(r, v)?.part) T.setOrder(r, { name: f }, null, null); cloud.save(r); draw(); X.render(); };
  const fresh = () => { delete o.n; unreport(r, v); };            // neuer Abschnitt: alte Übergabe gilt nicht mehr
  // In der Auswahl gleich zeigen, wie viel Schlauch der Abschnitt braucht
  const reach = (w, k) => {
    const e = { a: o.a, b: o.b, [w]: k }; if (e.a == null || e.b == null) return '';
    const q = { ...r, lay: { ...r.lay, [key]: e } }, c = T.plausible(q, v, fleet(), T.order(q, v, x => (x === '@' + key ? {} : cloud.mark(r.id, x)))); if (!c) return '';
    return ` · ${c.need} B${c.state === 'bad' ? `<b class="warn"> zu wenig an Bord (${c.have} B)</b>` : c.state === 'tight' ? '<b class="warn"> ohne Reserve</b>' : ''}`;
  };
  // Fahrzeug, das ab der Übergabe weiterverlegt
  const chain = k => { const c = new Set([k]); for (let p = r.lay?.[k]?.a; T.handover(p) && !c.has(p.slice(1)); p = r.lay?.[p.slice(1)]?.a) c.add(p.slice(1)); return c; };
  const pickSecond = () => {
    const not = chain(key), cur = T.follower(r, v), l = choices(isLive(r) ? live() : [r]).filter(x => !not.has(T.vkey(x.name)));
    const s = sheet({ title: 'Wer übernimmt den Rest?', body: `${l.map((x, i) => { const t = T.vkey(x.name) !== cur && orderText(r, x); return `<button class="list ${T.vkey(x.name) === cur ? 'on' : ''}" data-i="${i}">${esc(T.vehLabel(x))}<small>${loadShort(x)}${t ? `<br><b class="warn">${t}, wird ersetzt</b>` : ''}</small></button>`; }).join('') || '<p class="empty">Kein weiteres Fahrzeug bekannt.</p>'}` });
    s.body.addEventListener('click', e => {
      const w = l[e.target.closest('[data-i]')?.dataset.i]; if (!w) return; s.close();
      const h = reported(r, v), x = orderOf(r, v); if (x && !x.part) { o.n = T.handHoses(r, v, fleet()); if (!o.n) return; keep(); }
      const end = o.b ?? (h.d > 0 ? sl.find(q => q.m > h.m + 1) : [...sl].reverse().find(q => q.m < h.m - 1))?.k; if (end == null) return;
      if (cur && cur !== T.vkey(w.name)) T.setOrder(r, { name: cur }, null, null);
      T.setOrder(r, w, null, null); unreport(r, w); T.setOrder(r, w, '@' + key, end); put(r, 'x', w); draw();
    });
  };
  draw();
  b.addEventListener('click', e => {
    const t = e.target, q = a => t.closest(`[data-${a}]`)?.dataset[a];
    if (t.closest('[data-noend]')) { delete o.a; delete o.b; fresh(); return keep(); }
    if (q('fit') != null) { o.b = q('fit'); fresh(); return keep(); }
    if (t.closest('[data-eb]')) return editVeh(fleet().find(f => T.sameVeh({ name: f.name }, { name: v.name })) || null, v, () => { draw(); X.render(); });
    if (t.closest('[data-next]')) return pickSecond();
    if (t.closest('[data-nocut]')) { const f = T.follower(r, v); if (f) T.setOrder(r, { name: f }, null, null); delete o.n; return keep(); }
    if (q('hn')) { const li = r.opt?.lines || 1, full = T.order({ ...r, lay: { ...r.lay, [key]: { a: o.a, b: o.b } } }, v)?.hoses || 0; o.n = Math.max(li, Math.min(full - li, orderOf(r, v).hoses + +q('hn') * li)); return keep(); }
    const w = q('end'); if (!w) return;
    const other = o[w === 'a' ? 'b' : 'a'], hs = w === 'a' ? crew(r).list.filter(x => T.vkey(x.name) !== key && !chain(T.vkey(x.name)).has(key) && (orderOf(r, x)?.part || reported(r, x))) : [];
    const s = sheet({ title: w === 'a' ? 'Verlegen ab' : 'Verlegen bis', body: [...sl.map(x => ({ k: x.k, name: x.name, m: x.m })), ...hs.map(x => ({ k: T.handKey(x), name: from(T.handKey(x)), m: orderOf(r, x)?.b.m ?? reported(r, x).m }))].filter(x => x.k !== other).map(x => `<button class="list ${x.k === o[w] ? 'on' : ''}" data-e="${esc(x.k)}">${x.name}<small>bei ${num(x.m)} m${reach(w, x.k)}</small></button>`).join('') });
    s.body.addEventListener('click', ev => { const k = ev.target.closest('[data-e]')?.dataset.e; if (k == null) return; o[w] = k; fresh(); s.close(); keep(); });
  });
  b.addEventListener('change', e => (e.target.checked ? put(r, e.target.value, v) : off(r, v, e.target.value)));
  sheet({ title: T.vehLabel(v), body: b, buttons: [{ label: 'Von der Strecke abziehen', cls: 'danger', onClick: () => off(r, v) }, { label: 'Fertig', cls: 'primary' }] });
}
// Fahrzeuge wählen, für die Strecke (k = 'x') oder als Betreiber einer Pumpe. Antippen schaltet um, die Liste bleibt offen
function pick(r, k) {
  const pump = k !== 'x'; let rows = [];
  const html = () => {
    const c = crew(r).list, isOn = v => c.some(x => T.sameVeh(x, v) && (!pump || x.ks.includes(k)));
    const inE = isLive(r) ? cloud.net.forces.filter(x => !x.person && x.status !== 'ab' && x.name).map(x => ({ id: x.id, name: x.name, typ: x.typ || '' })) : [];
    const groups = pump ? [['Fahrzeuge der Strecke', c]] : [];
    groups.push(['Im Einsatz', inE], ['Fahrzeuge der Einheit', fleet().map(x => ({ name: x.name, typ: x.typ || '' }))], ['Weitere', c]);
    rows = []; let h = '';
    for (const [t, l] of groups) {
      const n = l.filter(v => !rows.some(x => T.sameVeh(x, v))); if (!n.length) continue;
      h += `<h4>${t}</h4>${n.map(v => { rows.push(v); const u = c.find(x => T.sameVeh(x, v)), on = isOn(v); return `<button class="list ${on ? 'on' : ''}" data-i="${rows.length - 1}">${on ? '✓ ' : ''}${esc(T.vehLabel(v))}<small>${u && (pump || u.ks.length) ? pumpsText(r, u) + ' · ' : ''}${loadShort(v)}</small></button>`; }).join('')}`;
    }
    return h;
  };
  const s = sheet({ title: pump ? `${T.slotName(r, k)}: betrieben von` : 'Fahrzeuge der Strecke', body: `<div data-l>${html()}</div><h4>Anderes Fahrzeug</h4><form class="other"><input class="input" name="n" placeholder="Funkrufname, z. B. Florian Taufkirchen 40/1" autocomplete="off"><button class="btn">Hinzufügen</button></form>`, buttons: [{ label: 'Fertig', cls: 'primary' }] });
  const draw = () => { s.body.querySelector('[data-l]').innerHTML = html(); };
  s.body.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (!b) return; const v = rows[+b.dataset.i]; if (b.classList.contains('on')) off(r, v, pump ? k : null); else put(r, k, v); draw(); });
  s.body.querySelector('form').addEventListener('submit', e => { e.preventDefault(); const i = e.target.elements.n, n = i.value.trim().slice(0, 60); if (!n) return; put(r, k, rows.find(v => T.sameVeh({ name: v.name }, { name: n })) || { name: n }); i.value = ''; draw(); });
}
const T_pl = n => `${n} ${+n === 1 ? 'Pumpe' : 'Pumpen'}`;

const loadBtn = v => `<button class="chip add" data-load="${esc(T.vkey(v.name))}">${esc(v.name)} eintragen</button>`;
// Abgleich mit der Beladung für die Ansicht „Material“
export function loadHTML(mat) {
  const r = X.route(), l = crew(r).list; if (!l.length) return '';
  const c = T.compare(l, mat, fleet()), ed = cloud.unit()?.role !== 'guest';
  return `<h3>Dabei auf den Fahrzeugen der Strecke</h3><table><tr><th></th><th>Bedarf</th><th>Dabei</th><th>Fehlt</th></tr>${c.rows.map(x => `<tr class="${x.miss ? 'red' : ''}"><td>${x.name}</td><td>${num(x.need)}</td><td>${num(x.have)}</td><td>${x.miss ? num(x.miss) : '✓'}</td></tr>`).join('')}</table>
    <p class="fine">Bedarf mit Reserve, ohne die Pumpe an der Einsatzstelle. Als Pumpen zählen nur Tragkraftspritzen, keine eingebauten Pumpen.</p>${c.assumed.length ? `<div class="note">Angenommen nach Normbeladung: ${c.assumed.map(v => esc(T.vehLabel(v))).join(', ')}. Die tatsächliche Beladung kann abweichen.${ed ? `<div class="chips">${c.assumed.map(loadBtn).join('')}</div>` : ''}</div>` : ''}${c.unknown.length ? `<div class="note">Beladung nicht bekannt, daher nicht mitgezählt: ${c.unknown.map(v => esc(T.vehLabel(v))).join(', ')}${ed ? `<div class="chips">${c.unknown.map(loadBtn).join('')}</div>` : ''}</div>` : ''}`;
}

// ---------------------------------------------------------------- Fahrzeuge der Einheit
const loadText = f => { const l = T.loadOf(f, [f]); return l ? Object.entries(T.LOAD).filter(([k]) => l[k] > 0 || f[k] != null).map(([k, n]) => `${l[k]} ${n}`).join(' · ') + (l.norm ? ' (Normbeladung)' : '') : 'Beladung nicht bekannt'; };
export function fleetDlg() {
  const html = () => `<p>Ohne eigene Angaben nimmt die App bei gängigen Fahrzeugtypen die Normbeladung an. Trage hier ein, was davon abweicht, vor allem zusätzliche B-Schläuche und Tragkraftspritzen.</p>${cloud.list('fv').sort((a, b) => a.name.localeCompare(b.name, 'de', { numeric: true })).map(f => `<button class="list" data-id="${esc(f.id)}">${esc(T.vehLabel(f))}<small>${loadText(f)}</small></button>`).join('') || '<p class="empty">Noch kein Fahrzeug eingetragen.</p>'}`;
  const s = sheet({ title: 'Fahrzeuge und Beladung', body: html(), buttons: [{ label: '+ Fahrzeug', cls: 'primary', onClick: () => { editVeh(null, null, () => { s.body.innerHTML = html(); }); return false; } }] });
  s.body.addEventListener('click', e => { const id = e.target.closest('[data-id]')?.dataset.id; if (id) editVeh(cloud.get(id, 'fv'), null, () => { s.body.innerHTML = html(); }); });
}
function editVeh(f, pre, after = () => X.render()) {
  const v = f || pre || {}, b = document.createElement('form'); b.className = 'form'; b.onsubmit = e => e.preventDefault();
  b.innerHTML = `<label>Funkrufname<input class="input" name="name" value="${esc(v.name || '')}" placeholder="z. B. Florian Taufkirchen 40/1" autocomplete="off"></label><label>Fahrzeugtyp<input class="input" name="typ" value="${esc(v.typ || '')}" placeholder="z. B. LF 20" autocomplete="off"></label>
    <div class="g2">${Object.entries(T.LOAD).map(([k, n]) => `<label>${n}<input class="input" name="${k}" type="number" inputmode="numeric" min="0" max="999" value="${v[k] ?? ''}"></label>`).join('')}</div><p class="fine" data-norm></p><button type="button" class="btn small" data-mod hidden></button>`;
  // Leere Felder: Normbeladung des Typs als Platzhalter
  const hint = () => { const n = normOf(b.elements.typ.value); for (const k of Object.keys(T.LOAD)) b.elements[k].placeholder = n?.[k] ?? ''; b.querySelector('[data-norm]').textContent = n ? 'Graue Zahlen: Mindestausrüstung für Normfahrzeuge der Staatlichen Feuerwehrschule Regensburg. Sie gilt, solange das Feld leer ist.' : 'Für diesen Typ ist keine Normbeladung hinterlegt. Leere Felder zählen als nicht vorhanden.';
    const m = moduleOf(b.elements.typ.value), mb = b.querySelector('[data-mod]'); mb.hidden = !m; mb.textContent = m ? `${m.name} eintragen (${m.b} B)` : ''; mb.onclick = () => { for (const k of Object.keys(T.LOAD)) b.elements[k].value = m[k]; }; };
  b.elements.typ.addEventListener('input', hint); hint();
  sheet({ title: f ? 'Fahrzeug ändern' : 'Fahrzeug eintragen', body: b, buttons: [
    ...(f ? [{ label: 'Löschen', cls: 'danger', onClick: () => { cloud.remove(f); after(); } }] : []), { label: 'Abbrechen' },
    { label: 'Speichern', cls: 'primary', onClick: () => {
      const d = { name: b.elements.name.value.trim().slice(0, 60), typ: b.elements.typ.value.trim().slice(0, 30) }; if (!d.name) { toast('Bitte den Funkrufnamen eintragen'); return false; }
      for (const k of Object.keys(T.LOAD)) { const n = parseInt(b.elements[k].value, 10); d[k] = isFinite(n) ? Math.max(0, Math.min(999, n)) : null; }
      const x = f || cloud.list('fv').find(y => T.sameVeh({ name: y.name }, { name: d.name }));
      if (x) { Object.assign(x, d); cloud.save(x); } else cloud.create({ kind: 'fv', room: null, ...d });
      after();
    } }] });
}

// ---------------------------------------------------------------- Meine Pumpe
let P = null;      // { id, k }
export function mine() {
  const m = X.ui.mine, r = m && cloud.get(m.id);
  if (r && T.slots(r).some(s => s.k === m.k)) return [{ r, k: m.k }];
  const own = cloud.own(), a = cloud.net.active; if (!own || !a) return [];
  return live().flatMap(x => { const v = crew(x).list.find(y => T.sameVeh({ name: y.name }, { name: own })); return T.slots(x).filter(s => v?.ks.includes(s.k)).map(s => ({ r: x, k: s.k })); });
}
export function openPump(r, k) { P = { id: r.id, k }; document.body.dataset.screen = 'pump'; renderPump(); $('#pumpBody').scrollTop = 0; }
export function renderPump() {
  const r = P && cloud.get(P.id); if (!r) return X.home();
  if (!r.calc) return;                                          // wird gerade neu berechnet
  const s = T.slots(r).find(x => x.k === P.k); if (!s) { toast('Diese Pumpe gibt es nicht mehr'); return X.back(); }
  const mk = markOf(r), pre = s.prev && mk(s.prev.k), nxt = s.next && mk(s.next.k), is = X.ui.mine?.id === r.id && X.ui.mine.k === s.k, dest = `${s.ll[0]},${s.ll[1]}`, n = s.k === 'e' ? 1 : r.calc.perSite;
  const st = m => [m.p && 'Pumpe gesetzt', m.l && 'Leitung liegt', m.w && 'Wasser marsch'].filter(Boolean).join(', ') || 'noch nichts gemeldet';
  $('#pumpTitle').innerHTML = `<b>${s.name}</b><small>${esc(r.name)}</small>`;
  $('#pumpBody').innerHTML = `
    ${s.bad || (s.k === 'e' && s.pin < (s.tank ? TANK_MIN : PIN)) ? '<div class="note bad">Nach der Rechnung ist der Druck hier zu niedrig.</div>' : ''}
    <div class="vals">${s.pout ? `<div><small>Ausgangsdruck</small><b>${de(s.pout)}</b><span>bar</span></div>` : ''}<div><small>${s.tank ? 'Druck am Behälter' : 'Eingangsdruck'}${s.pin == null ? '' : ' etwa'}</small>${s.pin == null ? '<em>Entnahme</em>' : `<b>${de(s.pin)}</b><span>bar</span>`}</div></div>
    ${steps(r, s, true)}
    <div class="navs"><a class="btn" href="https://maps.apple.com/?daddr=${dest}&dirflg=d" target="_blank" rel="noopener">Apple Karten</a><a class="btn" href="https://www.google.com/maps/dir/?api=1&destination=${dest}&travelmode=driving" target="_blank" rel="noopener">Google Maps</a></div>
    <div class="card"><div class="kv"><span>Standort</span><b>${num(s.m)} m ab Wasserentnahme</b></div>
      ${n > 1 ? `<div class="kv"><span>Pumpen am Standort</span><b>${n} parallel</b></div>` : ''}
      ${s.tank ? `<div class="kv"><span>Behälter</span><b>${r.opt.vol ? num(r.opt.vol) + ' l' : 'vor der Pumpe'}</b></div><p class="fine">Druckbegrenzungsventil und Verteiler vor den Behälter setzen und damit den Wasserstand regeln. Die Pumpe saugt aus dem Behälter.</p>` : s.pin == null ? '' : `<div class="kv"><span>Druckbegrenzungsventil</span><b>etwa ${de(s.pin + 0.5)} bar</b></div>`}
      ${s.next ? `<div class="kv"><span>Leitung bis ${s.next.name}</span><b>${num(s.toNext)} m, ${s.hoses} B</b></div>` : ''}
      <div class="kv"><span>Fahrzeug</span><b>${vehAt(r, s.k).map(v => esc(T.vehLabel(v))).join('<br>') || 'nicht festgelegt'}</b></div></div>
    <h3>Nachbarn</h3><div class="card">${s.prev ? `<div class="kv"><span>${s.prev.name} (davor)</span><b>${st(pre)}</b></div>` : ''}${s.next ? `<div class="kv"><span>${s.next.name} (danach)</span><b>${st(nxt)}</b></div>` : ''}</div>
    ${cloud.vehicleMode() ? '' : `<button class="btn" data-lay>Schlauch verlegen mit GPS</button>
    <button class="btn" data-mine>${is ? 'Nicht mehr meine Pumpe' : 'Als meine Pumpe merken'}</button>`}
    <p class="fine">Werte aus der Berechnung nach Merkblatt 5.008. Maßgeblich sind die Manometer vor Ort.</p>`;
}
$('#pumpBody').addEventListener('click', e => {
  const r = P && cloud.get(P.id); if (!r) return;
  const st = e.target.closest('[data-st]')?.dataset.st; if (st) return toggle(r, P.k, st);
  if (e.target.closest('[data-lay]')) return startLay(r);
  if (e.target.closest('[data-mine]')) { const is = X.ui.mine?.id === r.id && X.ui.mine.k === P.k; if (is) delete X.ui.mine; else { X.ui.mine = { ...P }; toast('Steht jetzt auf der Startseite', 2500); } X.saveUi(); renderPump(); }
});

// ---------------------------------------------------------------- Fahrzeugtablet: nur der eigene Auftrag
// Im Einsatz zählen dessen Strecken, ohne Einsatz die Vorplanungen der Einheit (zum Üben)
const pool = () => (cloud.net.active ? live() : cloud.list().filter(r => !r.room));
const isOwn = v => T.sameVeh({ name: v.name }, { name: cloud.own() });
export const ownOrder = r => (cloud.vehicleMode() && cloud.own() ? orderOf(r, { name: cloud.own() }) : null);
const jobs = () => (cloud.own() ? pool().flatMap(r => { const v = crew(r).list.find(isOwn); return v && r.calc ? [{ r, v }] : []; }) : []);
function choices(rs = pool()) {
  const l = []; for (const v of [...rs.flatMap(r => crew(r).list), ...cloud.net.forces.filter(f => !f.person && f.status !== 'ab' && f.name), ...fleet()]) if (v.name && !l.some(x => T.sameVeh({ name: x.name }, { name: v.name }))) l.push({ name: v.name, typ: v.typ || '' });
  return l;
}
const jobWarn = (r, v) => { const c = fits(r, v), t = c && missText(c); return t ? `<div class="note bad">${t}.</div>` : ''; };
// Vom Fahrzeugtablet aufgezeichnete Strecken der letzten 24 Stunden
const recs = () => cloud.list().filter(r => r.rec && r.rec.by === cloud.own() && Date.now() - r.created < 24 * 3600e3).sort((a, b) => b.created - a.created);
const recHTML = () => { const l = recs(), guest = cloud.unit()?.role === 'guest'; return l.length ? `<h2>Aufgezeichnete Strecken</h2>${l.map(r => `<button class="list" data-rec="${esc(r.id)}">${esc(r.name)}<small>${r.calc ? `${num(r.calc.len)} m, ` : ''}als Datei teilen</small></button>`).join('')}<p class="fine">${guest ? 'Als Gast bleibt die Aufzeichnung auf diesem Gerät. Teile sie als Datei.' : 'Die Leitung sieht sie in ihrer Liste.'}</p>` : ''; };
export function vehicleHTML(extra = '') {
  const a = cloud.net.active, name = cloud.own(), l = jobs(), guest = cloud.unit()?.role === 'guest';
  const job = ({ r, v }, i) => { const o = orderOf(r, v), h = reported(r, v), f = o?.part && T.follower(r, v); return `<div class="job"><small>${esc(r.name)}</small>
      <b>${o ? `${o.a.name} bis ${o.b.name}` : 'Schlauch verlegen'}</b><span>${o ? `${num(o.m)} m, ${o.hoses} B-Schläuche` : 'Kein fester Abschnitt, Richtung beim Start wählen'}</span>${f ? `<span>Danach übernimmt ${esc(nameOf(r, f))}</span>` : ''}${h ? `<div class="note">Übergabe bei ${num(h.m)} m gemeldet, ${fmtTime(h.h)} Uhr.</div><button class="btn" data-unh="${i}">Meldung zurücknehmen</button>` : `${jobWarn(r, v)}<button class="btn primary" data-start="${i}">Verlegen starten</button>`}
      ${v.ks.map(k => { const s = T.slots(r).find(x => x.k === k); return s ? `<button class="btn" data-op="${i}" data-k="${k}">Deine Pumpe: ${s.name}${s.pout ? `, Ausgang ${de(s.pout)} bar` : ''}</button>` : ''; }).join('')}</div>`; };
  return `${cloud.canBack() ? '<button class="btn back" data-lead="2">‹ Zurück zur Übersicht</button>' : ''}${cloud.full ? '<div class="note bad">Der Speicher des Geräts ist voll. Änderungen werden nicht mehr gesichert.</div>' : ''}
    ${a ? `<p class="fine">Einsatz: ${esc(a.title)}${a.ort ? ', ' + esc(a.ort) : ''}</p>` : ''}
    ${name ? `<div class="vh"><span><small>Dieses Fahrzeug</small><b>${esc(name)}</b></span><button class="btn" data-own>Ändern</button></div>
      ${l.map(job).join('') || '<div class="note">Noch kein Auftrag. Sobald die Leitung dieses Fahrzeug einer Strecke zuteilt, erscheint er hier von selbst.</div>'}`
    : '<h2>Welches Fahrzeug ist das?</h2><button class="btn primary" data-own>Fahrzeug wählen</button>'}
    ${extra}${recHTML()}
    ${guest || cloud.canBack() ? '' : '<button class="btn lead" data-lead="1">Leitung übernehmen</button><p class="fine">Nur für Abschnittsleiter oder Zugführer: Strecken planen, Fahrzeuge und Pumpen zuteilen.</p>'}`;
}
function pickOwn() {
  const l = choices(), s = sheet({ title: 'Dieses Fahrzeug', body: `${l.map((v, i) => `<button class="list ${isOwn(v) ? 'on' : ''}" data-i="${i}">${esc(T.vehLabel(v))}</button>`).join('')}<h4>Anderes Fahrzeug</h4><form class="other"><input class="input" name="n" placeholder="Funkrufname, z. B. Florian Taufkirchen 40/1" autocomplete="off"><button class="btn">Übernehmen</button></form>` });
  const set = n => { cloud.setOwn(n); s.close(); X.home(); };
  s.body.addEventListener('click', e => { const i = e.target.closest('[data-i]')?.dataset.i; if (i != null) set(l[+i].name); });
  s.body.querySelector('form').addEventListener('submit', e => { e.preventDefault(); const n = e.target.elements.n.value.trim().slice(0, 60); if (n) set(n); });
}
// Strecke als Textdatei teilen, ohne Fahrzeuge und Namen
export function shareRoute(r) {
  const d = { app: 'Förderstrecke', name: r.name, opt: r.opt, pts: r.pts, fixed: r.fixed || null, dz: r.dz ?? null, calc: r.calc || null, rec: r.rec ? { t0: r.rec.t0, t1: r.rec.t1, dir: r.rec.dir, gaps: r.rec.gaps } : null };
  return shareOrDownload(new Blob([JSON.stringify(d, null, 1)], { type: 'text/plain' }), safeName(r.name.replace(':', '-')) + '.txt');
}
// Klicks der Fahrzeugansicht und Wechsel der Leitung. true = erledigt
export function homeClick(e) {
  const on = e.target.closest('[data-lead]')?.dataset.lead, q = a => e.target.closest(`[data-${a}]`)?.dataset;
  if (on) {
    (on === '1' ? confirmDlg('Leitung auf diesem Tablet übernehmen? Damit kannst du Strecken ändern und Fahrzeuge zuteilen. Das gilt bis zum Ende des Einsatzes.', 'Leitung übernehmen') : Promise.resolve(true)).then(y => { if (y) { cloud.setLead(on !== '0'); X.home(); } });
    return true;
  }
  if (!cloud.vehicleMode()) return false;
  if (q('own')) pickOwn();
  else if (q('rec')) { const r = cloud.get(q('rec').rec); if (r) shareRoute(r); }
  else if (q('start')) { const j = jobs()[+q('start').start]; if (j) startLay(j.r); }
  else if (q('unh')) { const j = jobs()[+q('unh').unh]; if (j) { unreport(j.r); X.home(); } }
  else if (q('op')) { const d = q('op'), j = jobs()[+d.op]; if (j) openPump(j.r, d.k); }
  return true;
}
