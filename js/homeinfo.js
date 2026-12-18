// Startseite: Datum/Uhrzeit, Wetter am Standort der Wache (Bright Sky/DWD, Ersatz Open-Meteo)
// und Baustellen/Sperrungen im Umkreis (BayernInfo über Mobilithek, Supabase-Funktion „baustellen“)
import { prefs, savePrefs } from './state.js';
import { $, esc, fmtTime, sheet, uid, toast, confirmDlg } from './util.js';
import { fetchWeather, windArrow, dirName, bft } from './wetter.js';
import { configured, api } from './sync.js';
import { unitReady, isFixed, sharedGet, sharedPut } from './unit.js';

const HOME = [48.3445, 12.13];   // Taufkirchen (Vils)
const SEV_COL = { minor: '#ffd500', moderate: '#ff9500', severe: '#c8102e', extreme: '#8b008b' };
const isHome = () => document.body.dataset.screen === 'home';
let loading = false;

export function initHomeInfo() {
  const box = $('#homeInfo'); if (!box) return;
  box.innerHTML = `<div class="hi-tile hi-clock"><b data-time></b><span data-date></span></div>
    <button class="hi-tile hi-wx" data-wx aria-label="Wetter aktualisieren"></button>
    <button class="hi-tile hi-bau" data-bau aria-label="Baustellen und Sperrungen anzeigen"></button>`;
  box.querySelector('[data-wx]').addEventListener('click', () => loadWx(true));
  box.querySelector('[data-bau]').addEventListener('click', openBau);
  renderBau(); loadBau(false); loadOwn();
  setInterval(() => { loadBau(false); loadOwn(); }, 5 * 60e3);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { loadBau(false); loadOwn(); } });
  window.addEventListener('lk:shared', e => { if (e.detail === 'bau') loadOwn(); });
  window.addEventListener('lk:unit', () => { if (!ownLoaded) loadOwn(); });
  tick(); setInterval(tick, 1000);
  renderWx(); loadWx(false);
  setInterval(() => loadWx(false), 60e3);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) loadWx(false); });
}

function tick() {
  if (!isHome()) return;
  const d = new Date(), box = $('#homeInfo');
  box.querySelector('[data-time]').textContent = d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  box.querySelector('[data-date]').textContent = d.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

async function loadWx(manual) {
  const old = prefs.homeWx;
  if (loading || navigator.onLine === false || (!manual && (!isHome() || (old && Date.now() - old.t < 15 * 60e3)))) return;
  loading = true; renderWx();
  try {
    const wx = await fetchWeather(...HOME);
    prefs.homeWx = { t: wx.t, obs: wx.obs, cur: wx.cur, hours: (wx.hours || []).slice(0, 6), alerts: (wx.alerts || []).map(a => ({ ev: a.ev, sev: a.sev })), station: wx.station };
    savePrefs();
  } catch { /* letzter Stand bleibt */ } finally { loading = false; renderWx(); }
}

function renderWx() {
  const el = $('#homeInfo [data-wx]'); if (!el) return;
  const wx = prefs.homeWx, c = wx?.cur;
  if (!c) { el.innerHTML = `<span class="hi-muted">${loading ? 'Wetter wird geladen…' : 'Wetter nicht verfügbar – antippen zum Laden'}</span>`; return; }
  const num = v => String(v).replace('.', ',');
  const al = wx.alerts?.[0];
  const next = (wx.hours || []).find(h => h.t > Date.now() + 2 * 3600e3);
  el.innerHTML = `${windArrow(52, c.wdir)}
    <div class="hi-wx-main"><b>${c.temp != null ? num(c.temp) + ' °C' : '–'}${c.cond ? ` <small>${esc(c.cond)}</small>` : ''}</b>
      <span>Wind aus ${dirName(c.wdir)} ${c.wspd ?? '–'} km/h (Bft ${bft(c.wspd) ?? '–'})${c.gust ? `, Böen ${c.gust}` : ''}</span>
      <span class="hi-muted">${c.hum != null ? `Feuchte ${c.hum} % · ` : ''}${next ? `um ${fmtTime(next.t)} ${next.temp != null ? num(next.temp) + ' °C' : ''}${next.pp ? `, Regen ${next.pp} %` : ''} · ` : ''}Stand ${fmtTime(wx.obs || wx.t)}${loading ? ' · lädt…' : ''}</span>
      ${al ? `<span class="hi-alert" style="--c:${SEV_COL[al.sev] || '#ff9500'}">⚠ ${esc(al.ev)}${wx.alerts.length > 1 ? ` (+${wx.alerts.length - 1})` : ''}</span>` : ''}</div>`;
}


// ---------------------------------------------------------------- Baustellen & Sperrungen
// Zwei Quellen: (1) selbst eingetragene Meldungen der Einheit (Stammgeräte tragen ein, alle Tablets sehen sie;
// ohne Einheit nur auf diesem Gerät), (2) automatisch über die Supabase-Funktion „baustellen“ (TomTom und/oder
// BayernInfo/Mobilithek). Solange die Funktion nicht eingerichtet ist, bleibt das unsichtbar.
const BAU_R = 5;              // km um die Wache
const BAU_MAX_AGE = 30 * 60e3, BAU_OFF_RETRY = 6 * 3600e3;
const OWN_KINDS = ['Vollsperrung', 'Baustelle', 'Einspurig/Ampel', 'Halbseitige Sperrung', 'Umleitung', 'Gewichts-/Höhenbeschränkung'];
let bauLoading = false, bauErr = '', ownLoaded = false;
const dShort = t => new Date(t).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' });
const bauWhen = (i, now = Date.now()) => i.from && i.from > now ? `ab ${dShort(i.from)}` : i.to ? `bis ${dShort(i.to)}` : '';
const bauIcon = i => i.closed ? '⛔' : '🚧';
const canEdit = () => !unitReady() || isFixed();
const ownList = () => (prefs.bauOwn?.items || []).filter(i => !i.to || i.to > Date.now());
const ownAsItem = o => ({ ...o, own: true, kind: o.kind, tags: [o.kind], closed: o.kind === 'Vollsperrung', km: null });

async function loadOwn() {
  if (!unitReady()) return;
  const r = await sharedGet('bau').catch(() => undefined);
  if (r === undefined) return;
  ownLoaded = true;
  const cur = prefs.bauOwn || { items: [], u: 0 };
  if (r === null) {   // noch nichts in der Einheit: eigene Einträge dieses Geräts einmalig hochladen
    if (cur.items?.length && isFixed()) saveOwn(cur.items).catch(() => {});
    return;
  }
  if (r.u <= (cur.u || 0)) return;
  prefs.bauOwn = { items: Array.isArray(r.data) ? r.data : [], u: r.u }; savePrefs(); renderBau();
}
async function saveOwn(items) {
  items = items.filter(i => !i.to || i.to > Date.now());          // Abgelaufenes räumt sich selbst auf
  let u = Date.now();
  if (unitReady()) u = await sharedPut('bau', items);
  prefs.bauOwn = { items, u }; savePrefs(); renderBau();
}

async function loadBau(manual) {
  const old = prefs.homeBau;
  if (bauLoading || !configured() || navigator.onLine === false) { renderBau(); return; }
  if (!manual && (!isHome() || (old?.t && Date.now() - old.t < BAU_MAX_AGE))) return;
  if (!manual && old?.tried && Date.now() - old.tried < (old.off ? BAU_OFF_RETRY : BAU_MAX_AGE)) return;
  bauLoading = true; renderBau();
  try {
    const sb = await api();
    const [lat, lon] = HOME;
    const { data, error } = await sb.functions.invoke(`baustellen?lat=${lat}&lon=${lon}&r=${BAU_R}`, { method: 'GET' });
    if (error) {
      const st = error.context?.status;
      if (st === 404 || st === 503) { prefs.homeBau = { off: true, tried: Date.now() }; bauErr = ''; return; }   // nicht eingerichtet: still bleiben
      let msg = '';
      try { msg = (await error.context?.json?.())?.error || ''; } catch { /* keine JSON-Antwort */ }
      throw new Error(msg || error.message);
    }
    prefs.homeBau = { t: data.t || Date.now(), r: data.r, src: data.src || [], items: data.items || [], total: data.total ?? (data.items || []).length };
    bauErr = data.warn || '';
  } catch (e) {
    bauErr = String(e?.message || e || 'Fehler');
    prefs.homeBau = { ...(prefs.homeBau || {}), tried: Date.now() };
  } finally { savePrefs(); bauLoading = false; renderBau(); }
}

function allItems() {
  const now = Date.now(), b = prefs.homeBau;
  const auto = b?.t && !b.off ? (b.items || []).filter(i => !i.to || i.to > now) : [];
  const own = ownList().map(ownAsItem);
  const rank = i => (i.from && i.from > now ? 2 : 0) + (i.closed ? 0 : 1);
  return [...own, ...auto].sort((a, b2) => rank(a) - rank(b2) || (a.km ?? 0) - (b2.km ?? 0));
}

function renderBau() {
  const el = $('#homeInfo [data-bau]'); if (!el) return;
  const b = prefs.homeBau, auto = b?.t && !b.off, items = allItems(), now = Date.now();
  const srcName = () => (b.src?.length ? b.src.join(' + ') : 'automatisch');
  const sub = auto ? `${BAU_R} km um die Wache · ${srcName()} ${fmtTime(b.t)}` : 'eigene Einträge';
  const head = `<div class="hi-bau-head"><b>Baustellen &amp; Sperrungen</b><span class="hi-muted">${sub}${bauLoading ? ' · lädt…' : ''}</span></div>`;
  const rows = items.slice(0, 3).map(i => `<li class="${i.closed ? 'closed' : ''}"><span class="hi-bau-ic">${bauIcon(i)}</span>
      <span class="hi-bau-t"><b>${esc(i.road || i.kind)}</b> ${esc(i.tags?.[0] || i.kind)}${bauWhen(i, now) ? ` · ${bauWhen(i, now)}` : ''}</span><span class="hi-bau-km">${i.own ? '' : String(i.km).replace('.', ',') + ' km'}</span></li>`).join('');
  el.innerHTML = head + (items.length ? `<ul class="hi-bau-list">${rows}</ul>${items.length > 3 ? `<span class="hi-muted">+ ${items.length - 3} weitere – antippen</span>` : ''}`
    : `<span class="hi-muted">${canEdit() ? 'Keine Baustellen oder Sperrungen bekannt – antippen zum Eintragen' : 'Keine Baustellen oder Sperrungen bekannt'}</span>`)
    + (bauErr && auto ? `<span class="hi-muted">Nicht aktualisiert: ${esc(bauErr)}</span>` : '');
}

function openBau() {
  const s = sheet({ title: 'Baustellen & Sperrungen', wide: true, body: '', buttons: [
    ...(prefs.homeBau?.t && !prefs.homeBau.off ? [{ label: 'Aktualisieren', onClick: () => { loadBau(true).then(draw); return false; } }] : []),
    ...(canEdit() ? [{ label: '+ Eintragen', onClick: () => { editOwn(null, draw); return false; } }] : []),
    { label: 'Schließen', cls: 'primary' },
  ] });
  function draw() {
    const b = prefs.homeBau, items = allItems();
    s.body.innerHTML = (items.length ? `<ul class="bau-full">${items.map(i => `<li class="${i.closed ? 'closed' : ''}">
      <div class="bf-head"><span>${bauIcon(i)}</span><b>${esc(i.road || i.kind)}</b><span class="bf-tags">${esc([i.kind, ...(i.tags || [])].filter((v, k, a) => v && a.indexOf(v) === k).join(' · '))}</span>
        <span class="bf-km">${i.own ? 'eigener Eintrag' : `${String(i.km).replace('.', ',')} km${i.src ? ' · ' + esc(i.src) : ''}`}</span></div>
      ${i.text ? `<p>${esc(i.text)}</p>` : ''}
      <div class="bf-foot">${i.from ? `von ${dShort(i.from)}` : ''}${i.to ? ` bis ${dShort(i.to)}` : ''}${i.own && i.by ? ` · ${esc(i.by)}` : ''}
        ${i.own ? (canEdit() ? `<a href="#" data-edit="${esc(i.id)}">Bearbeiten</a>` : '')
        : `<a href="https://maps.apple.com/?ll=${i.lat},${i.lon}&q=${encodeURIComponent(i.road || 'Baustelle')}" target="_blank" rel="noopener">Auf Karte zeigen</a>`}</div></li>`).join('')}</ul>`
      : `<p>Keine Baustellen oder Sperrungen bekannt.${canEdit() ? ' Mit „+ Eintragen“ selbst erfassen – alle Tablets der Einheit sehen den Eintrag.' : ''}</p>`)
      + `<p class="hi-muted">${b?.t && !b.off ? `Automatische Meldungen (${BAU_R} km): ${(b.src || []).map(x => x === 'TomTom' ? '© TomTom' : x === 'BayernInfo' ? 'BayernInfo (Bayerische Straßenbauverwaltung)' : x).join(', ') || '–'}, Stand ${fmtTime(b.t)}. Kleine örtliche Baustellen können fehlen. ` : ''}Eigene Einträge machen die Stammgeräte, sie verschwinden nach dem „bis“-Datum von selbst. Ohne Gewähr.</p>`;
  }
  s.body.addEventListener('click', e => {
    const a = e.target.closest('[data-edit]'); if (!a) return;
    e.preventDefault(); editOwn(prefs.bauOwn?.items?.find(x => x.id === a.dataset.edit), draw);
  });
  draw();
  if (!prefs.homeBau?.off) loadBau(false).then(draw);
  loadOwn().then(draw);
}

function editOwn(cur, after) {
  const d = cur || { kind: 'Baustelle' };
  const day = t => t ? new Date(t - new Date(t).getTimezoneOffset() * 60e3).toISOString().slice(0, 10) : '';
  const body = document.createElement('div'); body.className = 'bau-form';
  body.innerHTML = `<label>Art<select class="input" name="kind">${OWN_KINDS.map(k => `<option ${k === d.kind ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select></label>
    <label>Straße / Ort<input class="input" name="road" value="${esc(d.road || '')}" placeholder="z. B. ED 20 Hörlkofener Straße"></label>
    <label>Beschreibung (freiwillig)<input class="input" name="text" value="${esc(d.text || '')}" placeholder="z. B. Umleitung über Moosen, Durchfahrt für Feuerwehr möglich"></label>
    <div class="bau-dates"><label>von (freiwillig)<input class="input" type="date" name="from" value="${day(d.from)}"></label>
    <label>bis<input class="input" type="date" name="to" value="${day(d.to)}"></label></div>`;
  const val = n => body.querySelector(`[name=${n}]`).value.trim();
  sheet({ title: cur ? 'Eintrag bearbeiten' : 'Baustelle / Sperrung eintragen', body, buttons: [
    ...(cur ? [{ label: 'Löschen', cls: 'danger', onClick: async () => {
      if (!await confirmDlg(`„${cur.road || cur.kind}“ löschen?`, 'Löschen', true)) return false;
      try { await saveOwn((prefs.bauOwn?.items || []).filter(x => x.id !== cur.id)); } catch (err) { toast(err.message, 5000); return false; }
      after?.();
    } }] : []),
    { label: 'Abbrechen' },
    { label: 'Speichern', cls: 'primary', onClick: async () => {
      if (!val('road')) { toast('Bitte Straße oder Ort angeben'); return false; }
      const dt = (v, end) => v ? new Date(v + (end ? 'T23:59:59' : 'T00:00:00')).getTime() : null;
      const to = dt(val('to'), true), from = dt(val('from'), false);
      if (to && to < Date.now()) { toast('Das „bis“-Datum liegt in der Vergangenheit'); return false; }
      const item = { id: cur?.id || uid(), kind: val('kind'), road: val('road'), text: val('text'), from, to,
        by: prefs.devName || prefs.myVeh?.label || '', t: Date.now() };
      const list = (prefs.bauOwn?.items || []).filter(x => x.id !== item.id);
      try { await saveOwn([...list, item]); } catch (err) { toast(err.message, 5000); return false; }
      toast(unitReady() ? 'Gespeichert – alle Tablets der Einheit sehen den Eintrag' : 'Gespeichert (nur auf diesem Gerät)');
      after?.();
    } },
  ] });
}
