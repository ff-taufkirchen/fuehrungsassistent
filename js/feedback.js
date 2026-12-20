// Rückmeldungen: Fehler melden und Verbesserungen vorschlagen – direkt aus der App.
// Die Meldung wird mit dem Schlüssel der Einheit verschlüsselt und in Supabase abgelegt (Tabelle lk_feedback).
// Melden kann jedes freigegebene Gerät, lesen und abhaken nur Stammgeräte. Ohne Verbindung wartet die Meldung
// auf dem Gerät und wird automatisch gesendet, sobald die Einheit wieder verbunden ist.
import { S, prefs, savePrefs } from './state.js';
import { $, esc, sheet, toast, fmtDateTime, confirmDlg, uid } from './util.js';
import { api, sbError } from './sync.js';
import { unitReady, isFixed } from './unit.js';
import * as E2E from './e2e.js';

const QKEY = 'lk:fbq';
const KINDS = { bug: '🐞 Fehler', idea: '💡 Verbesserungsvorschlag', other: '💬 Sonstiges' };
const AREAS = { menu: 'Startmenü', map: 'Lagekarte', floor: 'Grundriss', forces: 'Kräfte', radio: 'Funkskizze', weather: 'Wetter',
  present: 'Präsentation', afs: 'AFS-Lage', afsdone: 'AFS-Lage', doku: 'Einsatzdoku' };
let version = '?';

const queue = () => { try { return JSON.parse(localStorage.getItem(QKEY)) || []; } catch { return []; } };
const setQueue = q => { try { if (q.length) localStorage.setItem(QKEY, JSON.stringify(q)); else localStorage.removeItem(QKEY); } catch {} };
const unitId = () => prefs.unit?.id;

function area() {
  if (document.body.dataset.screen !== 'editor') return 'Startseite';
  return AREAS[document.body.dataset.mode] || document.body.dataset.mode || '';
}
function device() {
  const ua = navigator.userAgent;
  const os = /iPad|Macintosh.*Mobile|Macintosh/.test(ua) && navigator.maxTouchPoints > 1 ? 'iPad' : /iPhone/.test(ua) ? 'iPhone' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac/.test(ua) ? 'Mac' : 'anderes';
  const osv = ua.match(/OS (\d+)[._](\d+)/)?.slice(1).join('.') || ua.match(/Android (\d+(\.\d+)?)/)?.[1] || '';
  const br = /CriOS|Chrome/.test(ua) ? 'Chrome' : /FxiOS|Firefox/.test(ua) ? 'Firefox' : /Safari/.test(ua) ? 'Safari' : '';
  const pwa = matchMedia('(display-mode: standalone)').matches || navigator.standalone ? 'als App' : 'im Browser';
  return `${os}${osv ? ' ' + osv : ''} · ${br} ${pwa} · ${screen.width}×${screen.height}`;
}
function myName() {
  return prefs.devName || prefs.myVeh?.label || prefs.myVeh?.text || '';
}

// Bild verkleinern (lange Seite max. 1400 px, JPEG), damit die Meldung klein bleibt
async function shrink(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const f = Math.min(1, 1400 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * f); c.height = Math.round(img.naturalHeight * f);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    let q = 0.75, d = c.toDataURL('image/jpeg', q);
    while (d.length > 350000 && q > 0.3) { q -= 0.15; d = c.toDataURL('image/jpeg', q); }
    return d;
  } finally { URL.revokeObjectURL(url); }
}

async function send(item) {
  const sb = await api();
  const { error } = await sb.rpc('lk_fb_add', { p_unit: item.unit, p_data: await E2E.seal(item.data) });
  if (error) throw error;
}
// Wartende Meldungen senden (beim Start, bei Verbindung und wenn das Gerät wieder online ist)
let flushing = false;
export async function flush() {
  if (flushing || !unitReady() || !navigator.onLine) return;
  const q = queue(); if (!q.length) return;
  flushing = true;
  const rest = [];
  let sent = 0;
  for (const it of q) {
    if (it.unit !== unitId()) { rest.push(it); continue; }
    try { await send(it); sent++; } catch { rest.push(it); }
  }
  setQueue(rest); flushing = false;
  if (sent) toast(sent === 1 ? 'Wartende Rückmeldung wurde gesendet – danke!' : `${sent} wartende Rückmeldungen gesendet – danke!`, 3500);
}

export function feedbackDlg() {
  const where = area();
  const ready = unitReady(), waiting = queue().length;
  let image = null;
  const sh = sheet({ title: 'Fehler melden / Verbesserung vorschlagen', body: `<form class="form fb-form">
      <div class="seg-row fb-kind">${Object.entries(KINDS).map(([k, l], i) => `<label class="seg-btn${i === 0 ? ' on' : ''}"><input type="radio" name="kind" value="${k}" ${i === 0 ? 'checked' : ''}>${l}</label>`).join('')}</div>
      <label>Was ist passiert bzw. was wünschst du dir?<textarea class="input" name="text" rows="6" placeholder="z. B. Beim Verschieben eines Zeichens im Grundriss springt es zurück. Schritte: …"></textarea></label>
      <label>Bereich der App<input class="input" name="area" value="${esc(where)}"></label>
      <label>Dein Name / Rückrufnummer (freiwillig)<input class="input" name="name" value="${esc(prefs.fbName || '')}" autocomplete="name"></label>
      <div class="fb-img"><label class="btn small">📷 Bildschirmfoto anhängen<input type="file" accept="image/*" hidden></label><span class="hint fb-img-name"></span></div>
      <label class="check"><input type="checkbox" name="tech" checked> Technische Angaben mitsenden <small>(Version ${esc(version)}, ${esc(device())})</small></label>
      <div class="hint">Bitte <b>keine Patienten-, Personen- oder Einsatzdaten</b> eintragen und auf Bildschirmfotos keine Namen oder Adressen zeigen. Die Meldung wird verschlüsselt und kann nur auf den Geräten des App-Betreuers gelesen werden.
      ${ready ? '' : '<br><b>Dieses Gerät ist gerade nicht mit der Einheit verbunden:</b> Die Meldung bleibt auf dem Gerät und wird automatisch gesendet, sobald die Verbindung steht.'}
      ${waiting ? `<br>${waiting} Meldung(en) warten noch auf das Senden.` : ''}</div></form>`,
    buttons: [{ label: 'Abbrechen' }, { label: 'Senden', cls: 'primary', onClick: async api => {
      const f = new FormData(api.body.querySelector('form'));
      const text = String(f.get('text') || '').trim();
      if (text.length < 5) { toast('Bitte kurz beschreiben, worum es geht'); return false; }
      const name = String(f.get('name') || '').trim();
      if (name !== (prefs.fbName || '')) { prefs.fbName = name; savePrefs(); }
      const data = { kind: f.get('kind'), text: text.slice(0, 5000), area: String(f.get('area') || '').trim().slice(0, 80),
        name: name.slice(0, 120), dev: myName().slice(0, 60), t: Date.now(), img: image };
      if (f.get('tech')) Object.assign(data, { ver: version, sys: device(), lvl: S.e?.level || '' });
      if (!unitId()) return offerShare(data);
      const item = { id: uid(), unit: unitId(), data };
      if (unitReady() && navigator.onLine) {
        try { await send(item); toast('Danke! Die Rückmeldung ist angekommen.', 3500); return; }
        catch (err) { toast('Senden nicht möglich (' + sbError(err) + ') – die Meldung wird später gesendet.', 6000); }
      } else toast('Gespeichert – wird gesendet, sobald das Gerät mit der Einheit verbunden ist.', 4500);
      setQueue([...queue(), item]);
    } }],
  });
  const form = sh.body.querySelector('form');
  form.addEventListener('change', async e => {
    if (e.target.name === 'kind') form.querySelectorAll('.fb-kind .seg-btn').forEach(l => l.classList.toggle('on', l.querySelector('input').checked));
    if (e.target.type === 'file') {
      const file = e.target.files?.[0]; if (!file) return;
      const lab = form.querySelector('.fb-img-name');
      lab.textContent = 'wird vorbereitet…';
      try { image = await shrink(file); lab.innerHTML = `<img src="${image}" alt=""> <a href="#" data-x>entfernen</a>`; }
      catch { image = null; lab.textContent = 'Bild konnte nicht gelesen werden'; }
      e.target.value = '';
    }
  });
  form.addEventListener('click', e => { if (e.target.closest('[data-x]')) { e.preventDefault(); image = null; form.querySelector('.fb-img-name').textContent = ''; } });
  setTimeout(() => form.querySelector('textarea').focus(), 60);
}

// Ohne Einheit: Meldung als Text über das Teilen-Menü (Mail, Nachrichten …) weitergeben
function asText(d) {
  return [`${KINDS[d.kind] || d.kind} – Führungsassistent`, d.area ? `Bereich: ${d.area}` : null, '', d.text, '',
    d.name ? `Von: ${d.name}` : null, d.ver ? `Version ${d.ver} · ${d.sys}` : null].filter(x => x != null).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
function offerShare(d) {
  const text = asText(d);
  setTimeout(() => {
    const sh = sheet({ title: 'Keine Einheit eingerichtet', body: `<div class="hint">Dieses Gerät gehört zu keiner Einheit, deshalb kann die App die Meldung nicht selbst übermitteln. Du kannst sie als Text per Mail oder Nachricht weitergeben${d.img ? ' (das Bild bitte separat anhängen)' : ''}.</div>
      <textarea class="input mono" rows="8" readonly>${esc(text)}</textarea>`,
      buttons: [{ label: 'Kopieren', onClick: () => { navigator.clipboard?.writeText(text).then(() => toast('Text kopiert'), () => toast('Kopieren nicht möglich – bitte markieren')); return false; } },
        ...(navigator.share ? [{ label: 'Teilen…', cls: 'primary', onClick: () => { navigator.share({ title: 'Rückmeldung Führungsassistent', text }).catch(() => {}); } }] : [])] });
    return sh;
  }, 250);
}

// ---------------------------------------------------------------- Übersicht für die Empfänger-Geräte
// Nur Geräte in lk_fb_readers lesen die Meldungen. Das erste Stammgerät legt sich selbst als Empfänger fest,
// weitere eigene Geräte gibt ein Empfänger frei. Für alle anderen bleibt die Liste unsichtbar.
let st = { reader: false, any: true, open: 0 };
export const fbState = () => st;
// st.why: warum weder „ansehen“ noch „empfangen“ angeboten wird (wird in den Einstellungen angezeigt)
export async function refreshStatus() {
  if (!isFixed()) { st = { reader: false, any: true, open: 0, why: unitId() ? 'Rückmeldungen empfangen: nur auf einem Gerät der Einheit (mit Benutzerkonto), das gerade verbunden ist.' : 'Rückmeldungen empfangen: erst eine Einheit einrichten.' }; return st; }
  try {
    const sb = await api();
    const { data, error } = await sb.rpc('lk_fb_status', { p_unit: unitId() });
    if (error) throw error;
    if (data) st = { ...data, why: data.reader || !data.any ? ''
      : data.open === undefined ? 'Rückmeldungen empfangen: Supabase führt dieses Gerät nicht als freigegebenes Stammgerät der Einheit (unter „Einheit“ prüfen).'
      : 'Rückmeldungen empfängt bereits ein anderes Gerät. Dort unter „Rückmeldungen ansehen“ › „Empfänger-Geräte“ dieses Gerät anhaken.' };
  } catch (err) {
    const m = String(err?.message || err || '');
    st = { reader: false, any: true, open: 0, why: /could not find the function|lk_fb_status|schema cache/i.test(m)
      ? 'Rückmeldungen: In Supabase fehlt das aktuelle SQL. Oben „Supabase-Verbindung einrichten…“ › „SQL kopieren“ und im Supabase SQL Editor ausführen.'
      : 'Rückmeldungen: Status nicht abrufbar – ' + sbError(err) };
  }
  return st;
}
export async function claimReader() {
  if (!(await confirmDlg('Rückmeldungen nur auf diesem Gerät empfangen? Danach kann sie niemand sonst lesen; weitere eigene Geräte kannst du hier freischalten.', 'Hier empfangen'))) return;
  try {
    const sb = await api();
    const { error } = await sb.rpc('lk_fb_grant', { p_unit: unitId(), p_uid: sb._uid, p_on: true });
    if (error) throw error;
    await refreshStatus(); toast('Dieses Gerät empfängt jetzt die Rückmeldungen'); feedbackList();
  } catch (err) { toast(sbError(err), 6000); }
}
async function readersDlg() {
  try {
    const sb = await api();
    const [{ data: rd, error: e1 }, { data: mem, error: e2 }] = await Promise.all([
      sb.rpc('lk_fb_readers_list', { p_unit: unitId() }),
      sb.from('lk_members').select('uid,name,role,status').eq('unit', unitId()).in('role', ['fixed', 'admin', 'lead']).eq('status', 'ok')]);
    if (e1 || e2) throw e1 || e2;
    const on = new Set((rd || []).map(r => r.uid));
    const sh = sheet({ title: 'Empfänger-Geräte', body: `<div class="hint">Nur angehakte Geräte sehen die Rückmeldungen. Hake nur deine eigenen Geräte an.</div>
      ${(mem || []).map(m => `<label class="check"><input type="checkbox" data-uid="${esc(m.uid)}" ${on.has(m.uid) ? 'checked' : ''}> ${esc(m.name || 'Tablet')}${m.uid === sb._uid ? ' <small>(dieses Gerät)</small>' : ''}</label>`).join('')}` });
    sh.body.addEventListener('change', async e => {
      const u = e.target.dataset.uid; if (!u) return;
      const { error } = await sb.rpc('lk_fb_grant', { p_unit: unitId(), p_uid: u, p_on: e.target.checked });
      if (error) { e.target.checked = !e.target.checked; toast(sbError(error), 5000); }
      else if (u === sb._uid && !e.target.checked) { sh.close(); await refreshStatus(); }
    });
  } catch (err) { toast(sbError(err), 5000); }
}

export async function feedbackList() {
  if (!st.reader) return toast('Rückmeldungen sind nur auf den Empfänger-Geräten sichtbar');
  let rows = [], show = 'open', bad = 0;
  const sh = sheet({ title: 'Rückmeldungen', wide: true, body: '<div class="hint">Wird geladen…</div>' });
  async function load() {
    try {
      const sb = await api();
      const { data, error } = await sb.rpc('lk_fb_list', { p_unit: unitId() });
      if (error) throw error;
      const r = await E2E.openRows(data); rows = r.rows; bad = r.bad;
      st.open = rows.filter(x => x.status === 'open').length;
      draw();
    } catch (err) { sh.body.innerHTML = `<div class="hint">Laden nicht möglich: ${esc(sbError(err))}</div>`; }
  }
  function draw() {
    const list = rows.filter(r => r.status === show);
    const n = s => rows.filter(r => r.status === s).length;
    sh.body.innerHTML = `<div class="seg-row fb-tabs"><button type="button" class="seg-btn${show === 'open' ? ' on' : ''}" data-tab="open">Offen (${n('open')})</button><button type="button" class="seg-btn${show === 'done' ? ' on' : ''}" data-tab="done">Erledigt (${n('done')})</button><button type="button" class="btn small" data-a="new">+ Neue Meldung</button><button type="button" class="btn small" data-a="readers">Empfänger-Geräte…</button></div>
      ${bad ? `<div class="hint">${bad} Meldung(en) mit altem Schlüssel können nicht gelesen werden.</div>` : ''}
      ${list.length ? list.map(r => { const d = r.data || {}; return `<div class="fb-item" data-id="${esc(r.id)}">
        <div class="fb-head"><b>${esc(KINDS[d.kind] || 'Meldung')}</b>${d.area ? ` <span class="lv-chip">${esc(d.area)}</span>` : ''}<span class="fb-time">${esc(fmtDateTime(new Date(r.created).getTime()))}</span></div>
        <div class="fb-text">${esc(d.text || '')}</div>
        ${d.img ? `<a href="${d.img}" target="_blank" rel="noopener"><img class="fb-thumb" src="${d.img}" alt="Bildschirmfoto"></a>` : ''}
        <div class="fb-meta">${esc([d.name && 'Von: ' + d.name, d.dev && 'Gerät: ' + d.dev, d.ver && 'Version ' + d.ver, d.sys].filter(Boolean).join(' · '))}</div>
        <div class="fb-act"><button type="button" class="btn small" data-a="copy">Text kopieren</button>
          <button type="button" class="btn small ${r.status === 'open' ? 'primary' : ''}" data-a="${r.status === 'open' ? 'done' : 'open'}">${r.status === 'open' ? '✓ Erledigt' : 'Wieder öffnen'}</button>
          <button type="button" class="btn small danger" data-a="delete">Löschen</button></div></div>`; }).join('')
        : `<div class="hint">${show === 'open' ? 'Keine offenen Rückmeldungen.' : 'Noch nichts erledigt.'}</div>`}`;
  }
  sh.body.addEventListener('click', async e => {
    const tab = e.target.closest('[data-tab]')?.dataset.tab; if (tab) { show = tab; return draw(); }
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'new') { sh.close(); return feedbackDlg(); }
    if (a === 'readers') { sh.close(); return readersDlg(); }
    const id = e.target.closest('[data-id]')?.dataset.id, r = rows.find(x => x.id === id); if (!r) return;
    if (a === 'copy') return navigator.clipboard?.writeText(asText(r.data || {})).then(() => toast('Text kopiert'), () => toast('Kopieren nicht möglich'));
    if (a === 'delete' && !(await confirmDlg('Rückmeldung endgültig löschen?', 'Löschen', true))) return;
    try {
      const sb = await api();
      const { error } = await sb.rpc('lk_fb_set', { p_unit: unitId(), p_id: id, p_status: a });
      if (error) throw error;
      if (a === 'delete') rows = rows.filter(x => x.id !== id); else r.status = a;
      st.open = rows.filter(x => x.status === 'open').length;
      draw();
    } catch (err) { toast(sbError(err), 5000); }
  });
  load();
}

export function initFeedback(ver) {
  version = ver;
  window.addEventListener('lk:unit', () => { flush(); refreshStatus(); });
  window.addEventListener('online', () => setTimeout(flush, 3000));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) flush(); });
  setTimeout(flush, 8000);
}
