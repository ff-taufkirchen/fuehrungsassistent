// Verwaltung › Rückmeldungen: Fehler und Verbesserungsvorschläge aus den Apps lesen und abhaken.
// Lesen können sie nur die Empfänger-Geräte (lk_fb_readers): Der erste legt sich selbst fest, weitere gibt ein Empfänger frei.
// Wer mit Benutzerkonto Empfänger ist, bleibt es auf allen Geräten dieses Kontos (lk_fb_reader in js/sync.js).
import { prefs } from '../../js/state.js';
import { esc, toast, sheet, confirmDlg, fmtDateTime } from '../../js/util.js';
import { api } from '../../js/sync.js';
import { sqlHint } from '../../js/konten.js';
import { KINDS, asText } from '../../js/meldung.js';
import * as E2E from '../../js/e2e.js';

const unitId = () => prefs.unit.id;
const rpc = async (n, p) => { const { data, error } = await (await api()).rpc(n, { p_unit: unitId(), ...p }); if (error) throw error; return data; };
// { reader: dieses Gerät liest mit, any: es gibt schon einen Empfänger, open: Zahl der offenen Meldungen }
export const fbStatus = async () => (await rpc('lk_fb_status')) || { reader: false, any: true, open: 0 };

export async function feedbackPage(box, here, st, changed) {
  box.innerHTML = '<h2>Rückmeldungen</h2><p class="hint">Gemeldete Fehler und Vorschläge aus dem Führungsassistenten, verschlüsselt übertragen.</p><div data-l><p class="hint">Wird geladen…</p></div>';
  const el = box.querySelector('[data-l]'); let rows = [], show = 'open', bad = 0;
  const load = async () => {
    try { const r = await E2E.openRows(await rpc('lk_fb_list') || []); rows = r.rows; bad = r.bad; }
    catch (err) { if (here()) el.innerHTML = `<div class="vw-note"><span>${esc(sqlHint(err))}</span></div>`; return; }
    if (here()) draw();
  };
  const count = s => rows.filter(r => r.status === s).length;
  const draw = () => {
    if (st.open !== count('open')) { st.open = count('open'); changed(); }
    const list = rows.filter(r => r.status === show);
    el.innerHTML = `<div class="seg-row fb-tabs">${[['open', 'Offen'], ['done', 'Erledigt']].map(([k, n]) => `<button type="button" class="seg-btn${show === k ? ' on' : ''}" data-tab="${k}">${n} (${count(k)})</button>`).join('')}<button type="button" class="btn small" data-a="readers">Empfänger-Geräte…</button></div>
      ${bad ? `<p class="hint">${bad} Meldungen mit altem Schlüssel können nicht gelesen werden.</p>` : ''}
      ${list.map(r => { const d = r.data || {}; return `<div class="fb-item" data-id="${esc(r.id)}">
        <div class="fb-head"><b>${esc(KINDS[d.kind] || 'Meldung')}</b>${d.area ? ` <span class="lv-chip">${esc(d.area)}</span>` : ''}<span class="fb-time">${esc(fmtDateTime(new Date(r.created).getTime()))}</span></div>
        <div class="fb-text">${esc(d.text || '')}</div>
        ${/^data:image\/(jpeg|png);base64,[\w+/=]+$/.test(d.img || '') ? `<img class="fb-thumb" src="${d.img}" alt="Bildschirmfoto, antippen zum Vergrößern" data-a="img">` : ''}
        <div class="fb-meta">${esc([d.name && 'Von: ' + d.name, d.dev && 'Gerät: ' + d.dev, d.ver && 'Version ' + d.ver, d.sys].filter(Boolean).join(' · '))}</div>
        <div class="fb-act"><button type="button" class="btn small" data-a="copy">Text kopieren</button>
          <button type="button" class="btn small ${r.status === 'open' ? 'primary' : ''}" data-a="${r.status === 'open' ? 'done' : 'open'}">${r.status === 'open' ? '✓ Erledigt' : 'Wieder öffnen'}</button>
          <button type="button" class="btn small danger" data-a="delete">Löschen</button></div></div>`; }).join('') || `<p class="hint">${show === 'open' ? 'Keine offenen Rückmeldungen.' : 'Noch nichts erledigt.'}</p>`}`;
  };
  el.addEventListener('click', async e => {
    const tab = e.target.closest('[data-tab]')?.dataset.tab; if (tab) { show = tab; return draw(); }
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'claim') return claim();
    if (a === 'readers') return readersDlg();
    const r = rows.find(x => x.id === e.target.closest('[data-id]')?.dataset.id); if (!r) return;
    if (a === 'img') return sheet({ title: 'Bildschirmfoto', wide: true, body: `<img src="${r.data.img}" alt="Bildschirmfoto" class="fb-full">` });
    if (a === 'copy') return navigator.clipboard?.writeText(asText(r.data || {})).then(() => toast('Text kopiert'), () => toast('Kopieren nicht möglich'));
    if (a === 'delete' && !await confirmDlg('Rückmeldung endgültig löschen?', 'Löschen', true)) return;
    try { await rpc('lk_fb_set', { p_id: r.id, p_status: a }); } catch (err) { return toast(sqlHint(err), 5000); }
    if (a === 'delete') rows = rows.filter(x => x !== r); else r.status = a;
    if (here()) draw();
  });
  const claim = async () => {
    if (!await confirmDlg('Rückmeldungen nur hier empfangen? Danach kann sie niemand sonst lesen. Weitere eigene Geräte lassen sich hier freischalten.', 'Hier empfangen')) return;
    try { await rpc('lk_fb_grant', { p_uid: (await api())._uid, p_on: true }); } catch (err) { return toast(sqlHint(err), 6000); }
    st.reader = st.any = true; load();
  };
  if (st.reader) return load();
  el.innerHTML = st.any ? `<div class="vw-note"><span>Die Rückmeldungen empfängt schon ein anderes Gerät. Dort diese Seite öffnen und unter „Empfänger-Geräte“ das Gerät <b>${esc(prefs.devName || prefs.unit.accName || '')}</b> anhaken.</span></div>`
    : '<p>Bisher empfängt noch kein Gerät die Rückmeldungen.</p><button class="btn primary" data-a="claim">Rückmeldungen hier empfangen</button>';
}
async function readersDlg() {
  try {
    const sb = await api(), [rd, m] = await Promise.all([rpc('lk_fb_readers_list'),
      sb.from('lk_members').select('uid,name,role,status').eq('unit', unitId()).in('role', ['fixed', 'admin', 'lead']).eq('status', 'ok')]);
    if (m.error) throw m.error;
    const on = new Set((rd || []).map(r => r.uid));
    const sh = sheet({ title: 'Empfänger-Geräte', body: `<div class="hint">Nur angehakte Geräte und ihre Benutzerkonten sehen die Rückmeldungen. Hake nur deine eigenen Geräte an.</div>
      ${(m.data || []).map(x => `<label class="check"><input type="checkbox" data-uid="${esc(x.uid)}" ${on.has(x.uid) ? 'checked' : ''}> ${esc(x.name || 'Gerät')}${x.uid === sb._uid ? ' <small>(dieses Gerät)</small>' : ''}</label>`).join('')}` });
    sh.body.addEventListener('change', async e => {
      const u = e.target.dataset.uid; if (!u) return;
      try { await rpc('lk_fb_grant', { p_uid: u, p_on: e.target.checked }); } catch (err) { e.target.checked = !e.target.checked; toast(sqlHint(err), 5000); }
    });
  } catch (err) { toast(sqlHint(err), 5000); }
}
