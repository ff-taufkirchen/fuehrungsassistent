// Aufbau der Strecke: Fahrzeuge zuteilen, Stand abhaken, Ansicht „Meine Pumpe“, Fahrzeuge der Einheit mit Beladung.
import { $, esc, toast, sheet, confirmDlg, fmtTime } from '../../js/util.js';
import { prefs } from '../../js/state.js';
import * as T from './team.js';
import { normOf, moduleOf } from './norm.js';
import * as cloud from './cloud.js';
import { de } from './profile.js';

const num = v => Math.round(v).toLocaleString('de-DE');
export const STEPS = { p: 'Pumpe steht', l: 'Leitung liegt', w: 'Wasser marsch' };
let X = null;      // aus app.js: { route, editable, ui, saveUi, render, home, open }
export function initCrew(ctx) { X = ctx; }
export const markOf = r => k => cloud.mark(r.id, k);
// Gäste melden den Stand im laufenden Einsatz, ändern aber keine Strecke
const canMark = r => cloud.canEdit(r) || r.room === cloud.net.active?.room;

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
export const vehAt = (r, k) => crew(r).list.filter(v => v.ks.includes(k));

// ---------------------------------------------------------------- Stand abhaken
async function toggle(r, k, f) {
  const m = cloud.mark(r.id, k), s = T.slots(r).find(x => x.k === k); if (!s || !canMark(r)) return;
  if (m[f] && !(f === 'p' && T.moved(s, m))) {
    if (!await confirmDlg(`„${STEPS[f]}“ bei ${s.name} (${fmtTime(m[f])} Uhr) zurücknehmen?`, 'Zurücknehmen')) return;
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
const trainLeft = r => { const l = crew(r).list; return fleet().filter(f => f.g && !l.some(v => T.sameVeh({ name: v.name }, { name: f.name }))); };
export function teamHTML() {
  const r = X.route(), sl = T.slots(r); if (!sl.length) return '';
  const ed = X.editable(), g = T.progress(r, markOf(r)), c = crew(r), tr = trainLeft(r);
  const chips = k => c.list.filter(v => v.ks.includes(k)).map(v => `<span class="chip">${esc(v.name || v.typ)}</span>`).join('');
  return `<h3>Fahrzeuge der Strecke</h3>
    ${c.list.map((v, i) => `<button class="list" data-veh="${i}" ${ed ? '' : 'disabled'}>${esc(T.vehLabel(v))}<small>${pumpsText(r, v)}<br>${loadShort(v)}</small></button>`).join('') || '<p class="empty">Noch kein Fahrzeug zugeteilt.</p>'}
    ${ed ? `<div class="chips"><button class="chip add" data-add="x">+ Fahrzeug</button>${tr.length ? `<button class="chip add" data-train>+ Wasserzug (${tr.length})</button>` : ''}</div>` : ''}
    ${c.free.length && ed ? `<div class="note">Im Abschnitt „${T.SEC}“, aber noch keiner Strecke zugeteilt:<div class="chips">${c.free.map((v, i) => `<button class="chip add" data-free="${i}">+ ${esc(v.name || v.typ)}</button>`).join('')}</div></div>` : ''}
    ${isLive(r) ? `<p class="fine">Entspricht dem Abschnitt „${T.SEC}“ im Führungsassistenten. Du kannst die Fahrzeuge hier oder dort zuteilen.</p>` : ''}
    <h3>Aufbau</h3><p class="prog"><b>${g.p} von ${g.n}</b> Pumpen stehen · <b>${g.l} von ${g.sections}</b> Leitungen liegen · <b>${g.w} von ${g.n}</b> Wasser marsch</p>
    ${sl.map(s => `<div class="slot"><button class="sh" data-pump="${s.k}"><span class="no ${s.k === 'e' ? 'e' : ''}">${s.k === 'e' ? '' : +s.k + 1}</span><span><b>${s.name}</b><small>${num(s.m)} m${s.pout ? ` · Ausgang ${de(s.pout)} bar` : ''}${s.next ? ` · ${s.hoses} B bis ${s.next.name}` : ''}</small></span><i>›</i></button>
      <div class="chips">${chips(s.k)}${ed ? `<button class="chip add" data-add="${s.k}">Betrieben von …</button>` : ''}</div>${steps(r, s)}</div>`).join('')}
    ${ed && (g.p || g.l || g.w) ? '<button class="btn small" data-reset>Aufbaustand zurücksetzen</button>' : ''}`;
}
export async function teamClick(e) {
  const r = X.route(), t = e.target, q = a => t.closest(`[data-${a}]`)?.dataset[a];
  if (t.closest('[data-st]')) return toggle(r, q('k'), q('st'));
  if (q('load')) { const v = crew(r).list.find(x => T.vkey(x.name) === q('load')); return v && editVeh(fleet().find(f => T.sameVeh({ name: f.name }, { name: v.name })) || null, v); }
  if (q('pump')) return openPump(r, q('pump'));
  if (!X.editable()) return;
  if (q('add')) return pick(r, q('add'));
  if (q('veh')) return vehDlg(r, crew(r).list[+q('veh')]);
  if (q('free')) return put(r, 'x', crew(r).free[+q('free')]);
  if (t.closest('[data-train]')) { for (const f of trainLeft(r)) put(r, 'x', known(r, f), false); return X.render(); }
  if (t.closest('[data-reset]') && await confirmDlg('Alle Häkchen des Aufbaus löschen? Die Fahrzeuge bleiben zugeteilt.', 'Zurücksetzen', true)) { cloud.clearMarks(r); X.render(); }
}
// Eintrag aus den Kräften des Einsatzes nehmen, wenn es ihn dort gibt
function known(r, f) { const x = isLive(r) && cloud.net.forces.find(y => !y.person && y.status !== 'ab' && T.sameVeh({ name: y.name }, { name: f.name })); return x ? { id: x.id, name: x.name, typ: x.typ || f.typ || '' } : { name: f.name, typ: f.typ || '' }; }
function put(r, k, v, draw = true) { T.assign(r, k, v); r.ea = 1; cloud.save(r); queueForces(r, { add: { id: v.id || null, name: v.name } }); if (draw) X.render(); }   // ea: Kennzeichen für ältere Versionen der App
function off(r, v, k = null) { T.unassign(r, v, k); cloud.save(r); queueForces(r, k == null ? { del: { id: v.id || null, name: v.name } } : {}); X.render(); }

// Ein Fahrzeug: welche Pumpen betreibt es?
function vehDlg(r, v) {
  if (!v) return;
  const b = document.createElement('div');
  b.innerHTML = `<p>${loadShort(v)}</p><h4>Betreibt diese Pumpen</h4>${T.slots(r).map(s => `<label class="check"><input type="checkbox" value="${s.k}" ${v.ks.includes(s.k) ? 'checked' : ''}><span>${s.name}<small>bei ${num(s.m)} m</small></span></label>`).join('')}<p class="fine">Ohne Auswahl gehört das Fahrzeug zur Strecke, hat aber keine feste Pumpe.</p>`;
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
const trainTag = f => (f.g ? ' · Wasserzug' : '');
export function fleetDlg() {
  const html = () => `<p>Ohne eigene Angaben nimmt die App bei gängigen Fahrzeugtypen die Normbeladung an. Trage hier ein, was davon abweicht, vor allem zusätzliche B-Schläuche und Tragkraftspritzen.</p>${cloud.list('fv').sort((a, b) => a.name.localeCompare(b.name, 'de', { numeric: true })).map(f => `<button class="list" data-id="${esc(f.id)}">${esc(T.vehLabel(f))}<small>${loadText(f)}${trainTag(f)}</small></button>`).join('') || '<p class="empty">Noch kein Fahrzeug eingetragen.</p>'}`;
  const s = sheet({ title: 'Fahrzeuge und Beladung', body: html(), buttons: [{ label: '+ Fahrzeug', cls: 'primary', onClick: () => { editVeh(null, null, () => { s.body.innerHTML = html(); }); return false; } }] });
  s.body.addEventListener('click', e => { const id = e.target.closest('[data-id]')?.dataset.id; if (id) editVeh(cloud.get(id, 'fv'), null, () => { s.body.innerHTML = html(); }); });
}
function editVeh(f, pre, after = () => X.render()) {
  const v = f || pre || {}, b = document.createElement('form'); b.className = 'form'; b.onsubmit = e => e.preventDefault();
  b.innerHTML = `<label>Funkrufname<input class="input" name="name" value="${esc(v.name || '')}" placeholder="z. B. Florian Taufkirchen 40/1" autocomplete="off"></label><label>Fahrzeugtyp<input class="input" name="typ" value="${esc(v.typ || '')}" placeholder="z. B. LF 20" autocomplete="off"></label>
    <div class="g2">${Object.entries(T.LOAD).map(([k, n]) => `<label>${n}<input class="input" name="${k}" type="number" inputmode="numeric" min="0" max="999" value="${v[k] ?? ''}"></label>`).join('')}</div><label class="check"><input type="checkbox" name="g" ${v.g ? 'checked' : ''}><span>Gehört zum Wasserzug<small>Alle Fahrzeuge des Wasserzugs lassen sich einer Strecke mit einem Tipp zuteilen.</small></span></label><p class="fine" data-norm></p><button type="button" class="btn small" data-mod hidden></button>`;
  // Leere Felder: Normbeladung des Typs als Platzhalter
  const hint = () => { const n = normOf(b.elements.typ.value); for (const k of Object.keys(T.LOAD)) b.elements[k].placeholder = n?.[k] ?? ''; b.querySelector('[data-norm]').textContent = n ? 'Graue Zahlen: Mindestausrüstung für Normfahrzeuge der Staatlichen Feuerwehrschule Regensburg. Sie gilt, solange das Feld leer ist.' : 'Für diesen Typ ist keine Normbeladung hinterlegt. Leere Felder zählen als nicht vorhanden.';
    const m = moduleOf(b.elements.typ.value), mb = b.querySelector('[data-mod]'); mb.hidden = !m; mb.textContent = m ? `${m.name} eintragen (${m.b} B)` : ''; mb.onclick = () => { for (const k of Object.keys(T.LOAD)) b.elements[k].value = m[k]; }; };
  b.elements.typ.addEventListener('input', hint); hint();
  sheet({ title: f ? 'Fahrzeug ändern' : 'Fahrzeug eintragen', body: b, buttons: [
    ...(f ? [{ label: 'Löschen', cls: 'danger', onClick: () => { cloud.remove(f); after(); } }] : []), { label: 'Abbrechen' },
    { label: 'Speichern', cls: 'primary', onClick: () => {
      const d = { name: b.elements.name.value.trim().slice(0, 60), typ: b.elements.typ.value.trim().slice(0, 30) }; if (!d.name) { toast('Bitte den Funkrufnamen eintragen'); return false; }
      for (const k of Object.keys(T.LOAD)) { const n = parseInt(b.elements[k].value, 10); d[k] = isFinite(n) ? Math.max(0, Math.min(999, n)) : null; }
      d.g = b.elements.g.checked ? 1 : 0;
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
  const own = prefs.myVeh?.label, a = cloud.net.active; if (!own || !a) return [];
  return live().flatMap(x => { const v = crew(x).list.find(y => T.sameVeh({ name: y.name }, { name: own })); return T.slots(x).filter(s => v?.ks.includes(s.k)).map(s => ({ r: x, k: s.k })); });
}
export function openPump(r, k) { P = { id: r.id, k }; document.body.dataset.screen = 'pump'; renderPump(); $('#pumpBody').scrollTop = 0; }
export function renderPump() {
  const r = P && cloud.get(P.id); if (!r) return X.home();
  if (!r.calc) return;                                          // wird gerade neu berechnet
  const s = T.slots(r).find(x => x.k === P.k); if (!s) { toast('Diese Pumpe gibt es nicht mehr'); return X.back(); }
  const mk = markOf(r), pre = s.prev && mk(s.prev.k), nxt = s.next && mk(s.next.k), is = X.ui.mine?.id === r.id && X.ui.mine.k === s.k, dest = `${s.ll[0]},${s.ll[1]}`, n = s.k === 'e' ? 1 : r.calc.perSite;
  const st = m => [m.p && 'Pumpe steht', m.l && 'Leitung liegt', m.w && 'Wasser marsch'].filter(Boolean).join(', ') || 'noch nichts gemeldet';
  $('#pumpTitle').innerHTML = `<b>${s.name}</b><small>${esc(r.name)}</small>`;
  $('#pumpBody').innerHTML = `
    ${s.bad || (s.k === 'e' && s.pin < 1.5) ? '<div class="note bad">Nach der Rechnung ist der Eingangsdruck hier zu niedrig.</div>' : ''}
    <div class="vals">${s.pout ? `<div><small>Ausgangsdruck</small><b>${de(s.pout)}</b><span>bar</span></div>` : ''}<div><small>Eingangsdruck${s.pin == null ? '' : ' etwa'}</small>${s.pin == null ? '<em>Entnahme</em>' : `<b>${de(s.pin)}</b><span>bar</span>`}</div></div>
    ${steps(r, s, true)}
    <div class="navs"><a class="btn" href="https://maps.apple.com/?daddr=${dest}&dirflg=d" target="_blank" rel="noopener">Apple Karten</a><a class="btn" href="https://www.google.com/maps/dir/?api=1&destination=${dest}&travelmode=driving" target="_blank" rel="noopener">Google Maps</a></div>
    <div class="card"><div class="kv"><span>Standort</span><b>${num(s.m)} m ab Wasserentnahme</b></div>
      ${n > 1 ? `<div class="kv"><span>Pumpen am Standort</span><b>${n} parallel</b></div>` : ''}
      ${s.pin == null ? '' : `<div class="kv"><span>Druckbegrenzungsventil</span><b>etwa ${de(s.pin + 0.5)} bar</b></div>`}
      ${s.next ? `<div class="kv"><span>Leitung bis ${s.next.name}</span><b>${num(s.toNext)} m, ${s.hoses} B</b></div>` : ''}
      <div class="kv"><span>Fahrzeug</span><b>${vehAt(r, s.k).map(v => esc(T.vehLabel(v))).join('<br>') || 'nicht festgelegt'}</b></div></div>
    <h3>Nachbarn</h3><div class="card">${s.prev ? `<div class="kv"><span>${s.prev.name} (davor)</span><b>${st(pre)}</b></div>` : ''}${s.next ? `<div class="kv"><span>${s.next.name} (danach)</span><b>${st(nxt)}</b></div>` : ''}</div>
    <button class="btn" data-mine>${is ? 'Nicht mehr meine Pumpe' : 'Als meine Pumpe merken'}</button>
    <p class="fine">Werte aus der Berechnung nach Merkblatt 5.008. Maßgeblich sind die Manometer vor Ort.</p>`;
}
$('#pumpBody').addEventListener('click', e => {
  const r = P && cloud.get(P.id); if (!r) return;
  const st = e.target.closest('[data-st]')?.dataset.st; if (st) return toggle(r, P.k, st);
  if (e.target.closest('[data-mine]')) { const is = X.ui.mine?.id === r.id && X.ui.mine.k === P.k; if (is) delete X.ui.mine; else { X.ui.mine = { ...P }; toast('Steht jetzt auf der Startseite', 2500); } X.saveUi(); renderPump(); }
});
