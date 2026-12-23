// Startseite: Datum/Uhrzeit und Wetter am Standort der Wache (Bright Sky/DWD, Ersatz Open-Meteo), Anzahl der Feuerwehrpläne
import { prefs, savePrefs } from './state.js';
import { $, esc, fmtTime } from './util.js';
import { fetchWeather, windArrow, dirName, bft } from './wetter.js';
import { plans, planStale } from './plaene.js';

const HOME = [48.3445, 12.13];   // Taufkirchen (Vils)
const SEV_COL = { minor: '#ffd500', moderate: '#ff9500', severe: '#c8102e', extreme: '#8b008b' };
const isHome = () => document.body.dataset.screen === 'home';
let loading = false;

export function initHomeInfo() {
  const box = $('#homeInfo'); if (!box) return;
  box.innerHTML = `<div class="hi-tile hi-clock"><b data-time></b><span data-date></span></div>
    <button class="hi-tile hi-wx" data-wx aria-label="Wetter aktualisieren"></button>`;
  box.querySelector('[data-wx]').addEventListener('click', () => loadWx(true));
  renderPlans(); window.addEventListener('lk:plans', renderPlans);
  tick(); setInterval(tick, 1000);
  renderWx(); loadWx(false);
  setInterval(() => loadWx(false), 60e3);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) loadWx(false); });
}

function renderPlans() {
  const b = $('#plansBtn'), n = plans().length;
  b.querySelector('[data-n]').textContent = n;
  b.querySelector('em').hidden = !planStale();
  b.setAttribute('aria-label', `Feuerwehrpläne, ${n} auf diesem Gerät${planStale() ? ', nicht aktuell' : ''}`);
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
