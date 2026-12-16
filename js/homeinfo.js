// Startseite: Datum/Uhrzeit, Wetter am Standort der Wache (Bright Sky/DWD, Ersatz Open-Meteo)
// und Baustellen/Sperrungen im Umkreis (BayernInfo über Mobilithek, Supabase-Funktion „baustellen“)
import { prefs, savePrefs } from './state.js';
import { $, esc, fmtTime, sheet } from './util.js';
import { fetchWeather, windArrow, dirName, bft } from './wetter.js';
import { configured, api } from './sync.js';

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
  renderBau(); loadBau(false);
  setInterval(() => loadBau(false), 5 * 60e3);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) loadBau(false); });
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

// ---------------------------------------------------------------- Baustellen & Sperrungen (BayernInfo)
const BAU_R = 5;              // km um die Wache
const BAU_MAX_AGE = 30 * 60e3;
let bauLoading = false, bauErr = '';
const dShort = t => new Date(t).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' });
const bauWhen = (i, now = Date.now()) => i.from && i.from > now ? `ab ${dShort(i.from)}` : i.to ? `bis ${dShort(i.to)}` : '';
const bauIcon = i => i.closed ? '⛔' : '🚧';

async function loadBau(manual) {
  const old = prefs.homeBau;
  if (bauLoading || !configured() || navigator.onLine === false) { renderBau(); return; }
  if (!manual && (!isHome() || (old && Date.now() - old.t < BAU_MAX_AGE))) return;
  if (!manual && bauErr && old?.tried && Date.now() - old.tried < BAU_MAX_AGE) return;   // nach Fehler nicht dauernd neu versuchen
  bauLoading = true; renderBau();
  try {
    const sb = await api();
    const [lat, lon] = HOME;
    const { data, error } = await sb.functions.invoke(`baustellen?lat=${lat}&lon=${lon}&r=${BAU_R}`, { method: 'GET' });
    if (error) {
      let msg = '';
      try { msg = (await error.context?.json?.())?.error || ''; } catch { /* keine JSON-Antwort */ }
      if (!msg && /404|not found/i.test(String(error.context?.status || error.message))) msg = 'Funktion „baustellen“ ist in Supabase noch nicht angelegt';
      throw new Error(msg || error.message);
    }
    prefs.homeBau = { t: data.t || Date.now(), r: data.r, items: data.items || [], total: data.total ?? (data.items || []).length };
    bauErr = '';
  } catch (e) {
    bauErr = String(e?.message || e || 'Fehler');
    prefs.homeBau = { ...(prefs.homeBau || {}), tried: Date.now() };
  } finally { savePrefs(); bauLoading = false; renderBau(); }
}

function renderBau() {
  const el = $('#homeInfo [data-bau]'); if (!el) return;
  const b = prefs.homeBau, has = b && Array.isArray(b.items) && b.t;
  el.hidden = !configured() && !has;
  const head = `<div class="hi-bau-head"><b>Baustellen &amp; Sperrungen</b><span class="hi-muted">${BAU_R} km um die Wache${has ? ` · Stand ${fmtTime(b.t)}` : ''}${bauLoading ? ' · lädt…' : ''}</span></div>`;
  if (!has) {
    el.innerHTML = head + `<span class="hi-muted">${bauLoading ? 'Wird geladen…' : bauErr ? 'Noch nicht verfügbar: ' + esc(bauErr) : 'Antippen zum Laden'}</span>`;
    return;
  }
  const now = Date.now(), items = b.items.filter(i => !i.to || i.to > now);
  const rows = items.slice(0, 3).map(i => `<li class="${i.closed ? 'closed' : ''}"><span class="hi-bau-ic">${bauIcon(i)}</span>
      <span class="hi-bau-t"><b>${esc(i.road || i.kind)}</b> ${esc(i.tags?.[0] || i.kind)}${bauWhen(i, now) ? ` · ${bauWhen(i, now)}` : ''}</span><span class="hi-bau-km">${String(i.km).replace('.', ',')} km</span></li>`).join('');
  el.innerHTML = head + (items.length ? `<ul class="hi-bau-list">${rows}</ul>${items.length > 3 ? `<span class="hi-muted">+ ${items.length - 3} weitere – antippen</span>` : ''}`
    : `<span class="hi-muted">Keine gemeldeten Baustellen oder Sperrungen.</span>`)
    + (bauErr ? `<span class="hi-muted">Aktualisieren fehlgeschlagen: ${esc(bauErr)}</span>` : '');
}

function openBau() {
  const b = prefs.homeBau, now = Date.now();
  const items = (b?.items || []).filter(i => !i.to || i.to > now);
  if (!b?.t || !items.length) { loadBau(true); if (!b?.t) return; }
  const body = items.length ? `<ul class="bau-full">${items.map(i => `<li class="${i.closed ? 'closed' : ''}">
      <div class="bf-head"><span>${bauIcon(i)}</span><b>${esc(i.road || i.kind)}</b><span class="bf-tags">${esc([i.kind, ...(i.tags || [])].filter((v, k, a) => a.indexOf(v) === k).join(' · '))}</span><span class="bf-km">${String(i.km).replace('.', ',')} km</span></div>
      ${i.text ? `<p>${esc(i.text)}</p>` : ''}
      <div class="bf-foot">${i.from ? `von ${dShort(i.from)}` : ''}${i.to ? ` bis ${dShort(i.to)}` : ''}
        <a href="https://maps.apple.com/?ll=${i.lat},${i.lon}&q=${encodeURIComponent(i.road || 'Baustelle')}" target="_blank" rel="noopener">Auf Karte zeigen</a></div></li>`).join('')}</ul>`
    : '<p>Keine gemeldeten Baustellen oder Sperrungen.</p>';
  sheet({
    title: `Baustellen & Sperrungen (${b.r || BAU_R} km)`, wide: true,
    body: body + `<p class="hi-muted">Quelle: BayernInfo (Bayerisches Staatsministerium für Wohnen, Bau und Verkehr) über die Mobilithek · Stand ${fmtTime(b.t)}. Ohne Gewähr – kurzfristige Sperrungen fehlen evtl.</p>`,
    buttons: [{ label: 'Aktualisieren', onClick: () => { loadBau(true); } }, { label: 'Schließen', cls: 'primary' }],
  });
}
