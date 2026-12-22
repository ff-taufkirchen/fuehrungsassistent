// Rückmeldungen: Fehler melden und Verbesserungen vorschlagen – direkt aus der App.
// Die Meldung wird mit dem Schlüssel der Einheit verschlüsselt und in Supabase abgelegt (Tabelle lk_feedback).
// Melden kann jedes freigegebene Gerät, lesen und abhaken nur die Empfänger-Geräte in der Verwaltung. Ohne Verbindung wartet die Meldung
// auf dem Gerät und wird automatisch gesendet, sobald die Einheit wieder verbunden ist.
import { S, prefs, savePrefs } from './state.js';
import { esc, sheet, toast, uid } from './util.js';
import { api, sbError } from './sync.js';
import { unitReady } from './unit.js';
import { KINDS, asText } from './meldung.js';
import * as E2E from './e2e.js';

const QKEY = 'lk:fbq';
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

export function initFeedback(ver) {
  version = ver;
  window.addEventListener('lk:unit', () => flush());
  window.addEventListener('online', () => setTimeout(flush, 3000));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) flush(); });
  setTimeout(flush, 8000);
}
