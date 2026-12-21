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
// Änderungen werden vorgemerkt und bei der nächsten Verbindung eingetragen: { <Strecke>: { <Platz>: 1 = steht } }
let flushing = false;
export async function flushForces() {
  const q = X.ui.kr || {}; if (flushing || !Object.keys(q).length || cloud.net.state !== 'ok') return;
  const a = cloud.net.active; if (!a) { delete X.ui.kr; X.saveUi(); return; }   // Einsatz beendet
  flushing = true;
  const stands = Object.entries(q).flatMap(([rid, ks]) => Object.keys(ks).map(k => ({ rid, k })));
  try {
    delete X.ui.kr;                                             // was währenddessen dazukommt, bleibt vorgemerkt
    await cloud.patchForces((f, s) => T.toForces(f, s, cloud.list().filter(r => r.room === a.room), stands)); X.saveUi();
  } catch (err) { console.warn('Kräfte', err); const n = X.ui.kr || {}; for (const k in q) n[k] = { ...q[k], ...n[k] }; X.ui.kr = n; X.saveUi(); } finally { flushing = false; }
}
function queueForces(r, k = null) {
  if (!r.room || r.room !== cloud.net.active?.room || (!r.ea && k == null)) return;
  if (k != null && !r.ea) return;
  const q = X.ui.kr ||= {}; q[r.id] ||= {}; if (k != null) q[r.id][k] = 1; X.saveUi(); flushForces();
}

// ---------------------------------------------------------------- Stand abhaken
async function toggle(r, k, f) {
  const m = cloud.mark(r.id, k), s = T.slots(r).find(x => x.k === k); if (!s || !canMark(r)) return;
  if (m[f] && !(f === 'p' && T.moved(s, m))) {
    if (!await confirmDlg(`„${STEPS[f]}“ bei ${s.name} (${fmtTime(m[f])} Uhr) zurücknehmen?`, 'Zurücknehmen')) return;
    cloud.setMark(r, k, { [f]: null });
  } else { cloud.setMark(r, k, { [f]: Date.now(), ...(f === 'p' ? { m: s.m } : {}) }); if (f === 'p') queueForces(r, k); }
  X.render();
}
const steps = (r, s, big = false) => {
  const m = cloud.mark(r.id, s.k), mv = T.moved(s, m), dis = canMark(r) ? '' : 'disabled';
  const btn = f => { const on = m[f] && !(f === 'p' && mv); return `<button class="${on ? 'on' : ''}" data-st="${f}" data-k="${s.k}" ${dis}><b>${on ? '✓ ' : ''}${STEPS[f]}</b>${on ? `<small>${fmtTime(m[f])} Uhr</small>` : big && f === 'l' ? `<small>bis ${s.next.name}</small>` : ''}</button>`; };
  return `${mv ? `<div class="note">Der Standort wurde geändert, seit die Pumpe als aufgebaut gemeldet wurde: jetzt bei ${num(s.m)} m statt ${num(m.m)} m.</div>` : ''}<div class="steps ${big ? 'big' : ''}">${btn('p')}${s.next ? btn('l') : ''}${btn('w')}</div>`;
};

// ---------------------------------------------------------------- Ansicht „Aufbau“
const chips = (r, k, ed) => ((r.veh || {})[k] || []).map((v, i) => `<${ed ? 'button' : 'span'} class="chip" data-rm="${i}" data-k="${k}">${esc(T.vehLabel(v))}${ed ? ' ✕' : ''}</${ed ? 'button' : 'span'}>`).join('');
export function teamHTML() {
  const r = X.route(), sl = T.slots(r); if (!sl.length) return '';
  const ed = X.editable(), g = T.progress(r, markOf(r)), live = r.room && r.room === cloud.net.active?.room, add = k => (ed ? `<button class="chip add" data-add="${k}">+ Fahrzeug</button>` : '');
  return `<h3>Aufbau</h3><p class="prog"><b>${g.p} von ${g.n}</b> Pumpen stehen · <b>${g.l} von ${g.sections}</b> Leitungen liegen · <b>${g.w} von ${g.n}</b> Wasser marsch</p>
    ${sl.map(s => `<div class="slot"><button class="sh" data-pump="${s.k}"><span class="no ${s.k === 'e' ? 'e' : ''}">${s.k === 'e' ? '' : +s.k + 1}</span><span><b>${s.name}</b><small>${num(s.m)} m${s.pout ? ` · Ausgang ${de(s.pout)} bar` : ''}${s.next ? ` · ${s.hoses} B bis ${s.next.name}` : ''}</small></span><i>›</i></button>
      <div class="chips">${chips(r, s.k, ed)}${add(s.k)}</div>${steps(r, s)}</div>`).join('')}
    <div class="slot"><div class="sh"><span><b>${T.slotName(r, 'x')}</b><small>Schläuche, Leitungsbau, Reserve</small></span></div><div class="chips">${chips(r, 'x', ed)}${add('x')}</div></div>
    ${live && ed ? `<label class="check"><input type="checkbox" data-ea ${r.ea ? 'checked' : ''}><span>Zugeteilte Fahrzeuge im Führungsassistenten in den Abschnitt „${T.SEC}“ stellen<small>„Pumpe steht“ setzt das Fahrzeug dort auf „Im Einsatz“.</small></span></label>` : ''}
    ${ed && (g.p || g.l || g.w) ? '<button class="btn small" data-reset>Aufbaustand zurücksetzen</button>' : ''}`;
}
export async function teamClick(e) {
  const r = X.route(), t = e.target, q = a => t.closest(`[data-${a}]`)?.dataset[a];
  if (t.closest('[data-st]')) return toggle(r, q('k'), q('st'));
  if (q('add')) return pick(r, q('add'));
  if (q('pump')) return openPump(r, q('pump'));
  if (q('load')) { const v = T.allVeh(r).find(x => T.vkey(x.name) === q('load')); return editVeh(cloud.list('fv').find(f => T.sameVeh({ name: f.name }, v)) || null, v); }
  if (q('rm') != null && X.editable()) {
    const v = r.veh?.[q('k')]?.[+q('rm')]; if (!v || !await confirmDlg(`${T.vehLabel(v)} von „${T.slotName(r, q('k'))}“ abziehen?`, 'Abziehen')) return;
    T.unassign(r, v); saved(r);
  }
  if (t.closest('[data-reset]') && await confirmDlg('Alle Häkchen des Aufbaus löschen? Die Fahrzeuge bleiben zugeteilt.', 'Zurücksetzen', true)) { cloud.clearMarks(r); X.render(); }
}
export function teamChange(e) { if (!e.target.matches('[data-ea]')) return; const r = X.route(); r.ea = e.target.checked ? 1 : 0; cloud.save(r);
  if (r.ea) { const q = X.ui.kr ||= {}; q[r.id] = Object.fromEntries(T.slots(r).filter(s => cloud.mark(r.id, s.k).p).map(s => [s.k, 1])); } else (X.ui.kr ||= {})[r.id] ||= {};
  X.saveUi(); flushForces(); toast(r.ea ? 'Fahrzeuge werden in den Abschnitt gestellt' : 'Fahrzeuge werden aus dem Abschnitt genommen', 3000); }
function saved(r) { cloud.save(r); queueForces(r); X.render(); }

// Fahrzeug wählen: zuerst die Kräfte des Einsatzes, dann die übrigen Fahrzeuge der Einheit
function pick(r, k) {
  const live = r.room && r.room === cloud.net.active?.room, fleet = cloud.list('fv'), used = T.allVeh(r);
  const f = live ? cloud.net.forces.filter(x => !x.person && x.status !== 'ab' && x.name) : [], rest = fleet.filter(x => !f.some(y => T.sameVeh({ name: y.name }, { name: x.name })));
  const all = [...f.map(x => ({ id: x.id, name: x.name, typ: x.typ || '' })), ...rest.map(x => ({ id: null, name: x.name, typ: x.typ || '' }))];
  const row = (v, i) => { const u = used.find(x => T.sameVeh(x, v)), b = T.loadOf(v, fleet); return `<button class="list ${u?.k === k ? 'on' : ''}" data-i="${i}">${esc(T.vehLabel(v))}<small>${[u && `steht bei „${T.slotName(r, u.k)}“`, b?.b != null && `${b.b} B-Schläuche`, b?.p > 0 && T_pl(b.p), b?.norm && 'Normbeladung'].filter(Boolean).join(' · ') || 'Beladung nicht bekannt'}</small></button>`; };
  const s = sheet({ title: `Fahrzeug für „${T.slotName(r, k)}“`, body: `${f.length ? `<h4>Im Einsatz</h4>${all.slice(0, f.length).map(row).join('')}` : ''}${rest.length ? `<h4>${f.length ? 'Weitere Fahrzeuge der Einheit' : 'Fahrzeuge der Einheit'}</h4>${all.slice(f.length).map((v, i) => row(v, i + f.length)).join('')}` : ''}
    <h4>Anderes Fahrzeug</h4><form class="other"><input class="input" name="n" placeholder="Funkrufname, z. B. Florian Taufkirchen 40/1" autocomplete="off"><button class="btn primary">Zuteilen</button></form>` });
  const take = v => { T.assign(r, k, v); s.close(); saved(r); };
  s.body.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) take(all[+b.dataset.i]); });
  s.body.querySelector('form').addEventListener('submit', e => { e.preventDefault(); const n = e.target.elements.n.value.trim(); if (n) take(all.find(v => T.sameVeh({ name: v.name }, { name: n })) || { name: n.slice(0, 60) }); });
}
const T_pl = n => `${n} ${+n === 1 ? 'Pumpe' : 'Pumpen'}`;

const loadBtn = v => `<button class="chip add" data-load="${esc(T.vkey(v.name))}">${esc(v.name)} eintragen</button>`;
// Abgleich mit der Beladung für die Ansicht „Material“
export function loadHTML(mat) {
  const r = X.route(); if (!T.allVeh(r).length) return '';
  const c = T.compare(r, mat, cloud.list('fv')), ed = cloud.unit()?.role !== 'guest';
  return `<h3>Dabei auf den zugeteilten Fahrzeugen</h3><table><tr><th></th><th>Bedarf</th><th>Dabei</th><th>Fehlt</th></tr>${c.rows.map(x => `<tr class="${x.miss ? 'red' : ''}"><td>${x.name}</td><td>${num(x.need)}</td><td>${num(x.have)}</td><td>${x.miss ? num(x.miss) : '✓'}</td></tr>`).join('')}</table>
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
  if (r && T.slots(r).some(s => s.k === m.k)) return { r, k: m.k };
  const own = prefs.myVeh?.label, a = cloud.net.active; if (!own || !a) return null;
  for (const x of cloud.list().filter(y => y.room === a.room)) { const v = T.allVeh(x).find(y => y.k !== 'x' && T.sameVeh({ name: y.name }, { name: own })); if (v && T.slots(x).some(s => s.k === v.k)) return { r: x, k: v.k }; }
  return null;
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
      <div class="kv"><span>Fahrzeug</span><b>${((r.veh || {})[s.k] || []).map(v => esc(T.vehLabel(v))).join('<br>') || 'nicht zugeteilt'}</b></div></div>
    <h3>Nachbarn</h3><div class="card">${s.prev ? `<div class="kv"><span>${s.prev.name} (davor)</span><b>${st(pre)}</b></div>` : ''}${s.next ? `<div class="kv"><span>${s.next.name} (danach)</span><b>${st(nxt)}</b></div>` : ''}</div>
    <button class="btn" data-mine>${is ? 'Nicht mehr meine Pumpe' : 'Als meine Pumpe merken'}</button>
    <p class="fine">Werte aus der Berechnung nach Merkblatt 5.008. Maßgeblich sind die Manometer vor Ort.</p>`;
}
$('#pumpBody').addEventListener('click', e => {
  const r = P && cloud.get(P.id); if (!r) return;
  const st = e.target.closest('[data-st]')?.dataset.st; if (st) return toggle(r, P.k, st);
  if (e.target.closest('[data-mine]')) { const is = X.ui.mine?.id === r.id && X.ui.mine.k === P.k; if (is) delete X.ui.mine; else { X.ui.mine = { ...P }; toast('Steht jetzt auf der Startseite', 2500); } X.saveUi(); renderPump(); }
});
