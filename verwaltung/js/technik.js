// Verwaltung › Technik (nur Admins): FE2-Alarmierung einrichten, Supabase-Verbindung samt SQL, neue Einheit anlegen.
import { prefs, savePrefs } from '../../js/state.js';
import { esc, toast, sheet, confirmDlg, promptDlg } from '../../js/util.js';
import { api, configured, sbError, SQL, normUrl, parseSetup } from '../../js/sync.js';
import { FIELDS, names, EC, readCfg } from '../../js/fe2conf.js';
import { showQR, scanQR } from '../../js/qr.js';
import * as E2E from '../../js/e2e.js';
import { plans, exportBundle, importBundle, syncPlans } from '../../js/plaene.js';

const UID = () => prefs.unit.id;
const copy = (text, done) => navigator.clipboard?.writeText(text).then(() => toast(done), () => toast('Kopieren nicht möglich – bitte markieren', 4000));

export function techPage(box, here) {
  box.innerHTML = `<h2>Technik</h2><p class="hint">Alarme aus FE2 übernehmen, Pläne sichern und Verbindung zum Server.</p>
    <h3>FE2-Alarmierung (Alamos)</h3><div data-fe2><p class="hint">Wird geladen…</p></div>
    <h3>Sicherung der Feuerwehrpläne</h3><div data-bak></div>
    <h3>Server (Supabase)</h3><p class="hint">Fest eingetragen, für neue Geräte ist nichts zu tun. Nur nötig bei einem Umzug auf ein anderes Projekt oder wenn das SQL von Hand auszuführen ist.</p>
    <button class="btn" data-sb>Verbindung und SQL anzeigen</button>`;
  box.querySelector('[data-sb]').onclick = () => setupDlg();
  backup(box.querySelector('[data-bak]'), here);
  return fe2(box.querySelector('[data-fe2]'), here);
}

// ---------------------------------------------------------------- Sicherung der Pläne
function backup(el, here) {
  const draw = () => {
    if (!here()) return window.removeEventListener('lk:plans', draw);
    const n = plans().length;
    el.innerHTML = `<p class="hint">Alle Pläne mit Adressen und Objektdaten in einer Datei, falls einmal etwas versehentlich gelöscht wird. Die Datei ist <b>nicht verschlüsselt</b> und enthält auch Ansprechpartner: nur dienstlich ablegen. Beim Einspielen kommen fehlende und neuere Pläne dazu, vorhandene bleiben erhalten.</p>
      <div class="vw-bar"><button class="btn" data-b="out" ${n ? '' : 'disabled'}>Sicherung erstellen${n ? ` (${n} ${n === 1 ? 'Plan' : 'Pläne'})` : ''}</button><button class="btn" data-b="in">Sicherung einspielen</button></div>`;
  };
  el.addEventListener('click', ev => {
    const b = ev.target.closest('[data-b]')?.dataset.b;
    if (b === 'out') exportBundle();
    if (b === 'in') {
      const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.lkplaene,application/octet-stream';
      inp.onchange = async () => { if (!inp.files.length) return; toast('Wird geladen…'); await importBundle(inp.files[0]); draw(); };
      inp.click();
    }
  });
  window.addEventListener('lk:plans', draw);
  draw(); syncPlans();
}

// ---------------------------------------------------------------- FE2
// Vorlagen für den FE2-Admin: Felder, die in die jeweilige Adresse sollen ([art, Wert] wird fest eingetragen)
const TPL = {
  alarm: ['stichwort', 'schlagwort', 'strasse', 'hausnr', 'plz', 'ort', 'ortsteil', 'objekt', 'lat', 'lng', 'einsatzmittel', 'nr', 'prio', 'text'],
  status: [['art', 'status'], 'fz', 'status', 'nr'],
  fahrzeug: [['art', 'fahrzeug'], 'fz', 'nr'],
};
const fnUrl = () => `${prefs.sb.url.replace(/\/+$/, '')}/functions/v1/fe2-alarm`;
const adminUrl = (c, kind) => `${fnUrl()}?k=${c.token}` + TPL[kind].map(f => Array.isArray(f) ? `&${names(c, f[0])[0] || f[0]}=${f[1]}`
  : `&${names(c, f)[0] || f}=[${FIELDS.find(x => x[0] === f)[1].replace(/\s*\(.*\)$/, '').replace(/ bei Status.*$/, '')}]`).join('');
const allUrls = c => `1) Alarm (Hausalarm-Schleife):\n${adminUrl(c, 'alarm')}\n\n2) Statusmeldung eines eigenen Fahrzeugs (bei jedem Statuswechsel):\n${adminUrl(c, 'status')}\n\n3) Fahrzeug bucht sich auf den Einsatz (ohne Status):\n${adminUrl(c, 'fahrzeug')}`;
const b64url = u8 => btoa(String.fromCharCode(...u8)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const sha256 = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
const sqlOld = e => /lk_fe2|schema cache|does not exist/i.test(e?.message || '') ? 'Das SQL der App ist noch nicht aktuell. Bitte unten „Verbindung und SQL anzeigen“ öffnen, das SQL kopieren und im Supabase SQL Editor ausführen.' : sbError(e);

async function saveCfg(c) {
  const pub = c ? { kty: c.priv.kty, crv: c.priv.crv, x: c.priv.x, y: c.priv.y } : null;
  const { error } = await (await api()).rpc('lk_fe2_setup', { p_unit: UID(), p_hash: c ? await sha256(c.token) : null, p_pub: pub, p_cfg: c ? await E2E.seal(c) : null });
  if (error) throw error;
}
async function newCfg(old) {
  const kp = await crypto.subtle.generateKey(EC, true, ['deriveBits']);
  const priv = await crypto.subtle.exportKey('jwk', kp.privateKey);
  return { priv, token: b64url(crypto.getRandomValues(new Uint8Array(32))), map: old?.map || {}, since: Date.now() };
}
async function fe2(el, here) {
  let c;
  const draw = () => {
    el.innerHTML = !c ? `<p class="hint">Alamos FE2 kann bei jedem Alarm eine Adresse aufrufen (Baustein <b>„URL öffnen“</b>). Dann legt das erste Gerät der Einheit, auf dem der Führungsassistent offen ist, den Einsatz an und bucht alle Tablets ein. Der Alarm wird auf dem Server sofort verschlüsselt, lesen können ihn nur Geräte der Einheit. Vorher muss die Funktion <b>fe2-alarm</b> in Supabase angelegt sein.</p>
        <button class="btn primary" data-a="setup">Einrichten</button>`
      : `<p class="hint">Eingerichtet seit ${new Date(c.since || Date.now()).toLocaleDateString('de-DE')}. Diese Adressen bekommt der FE2-Admin (Baustein „URL öffnen“): eine für den Alarm, eine für Statusmeldungen der eigenen Fahrzeuge, eine für Fahrzeuge, die sich auf den Einsatz buchen. Die Teile in [eckigen Klammern] ersetzt er durch die passenden FE2-Platzhalter, nicht benötigte Teile darf er weglassen. <b>Die Adressen enthalten den Zugangsschlüssel, also nur an den FE2-Admin weitergeben.</b></p>
        <textarea class="input mono fe2-url" rows="12" readonly aria-label="Adressen für FE2">${esc(allUrls(c))}</textarea>
        <div class="vw-bar"><button class="btn" data-a="copy">Adressen kopieren</button>${navigator.share ? '<button class="btn" data-a="share">Teilen…</button>' : ''}<button class="btn" data-a="test">Testalarm senden</button></div>
        <div class="list"><button class="list-btn" data-a="map">Zuordnung der FE2-Parameter anpassen</button>
        <button class="list-btn" data-a="renew">Neuen Zugangsschlüssel erzeugen (alte Adressen werden ungültig)</button>
        <button class="list-btn danger" data-a="off">FE2-Anbindung ausschalten</button></div>`;
  };
  const load = async () => {
    try { c = await readCfg(await api()); } catch (err) { if (here()) el.innerHTML = `<div class="vw-note"><span>${esc(sqlOld(err))}</span></div>`; return; }
    if (here()) draw();
  };
  const save = async (n, text) => { try { await saveCfg(n); } catch (err) { toast(sqlOld(err), 8000); return false; } toast(text, 3500); await load(); return true; };
  el.addEventListener('click', async ev => {
    const b = ev.target.closest('[data-a]'), a = b?.dataset.a; if (!a) return;
    if (a === 'setup') { b.disabled = true; if (!await save(await newCfg(), 'FE2-Anbindung eingerichtet')) b.disabled = false; }
    if (a === 'copy') copy(allUrls(c), 'Adressen kopiert');
    if (a === 'share') navigator.share({ title: 'FE2 → Führungsassistent', text: allUrls(c) }).catch(() => {});
    if (a === 'test') sendTest(c);
    if (a === 'map') mapDlg(c, save);
    if (a === 'renew' && await confirmDlg('Neuen Zugangsschlüssel erzeugen? Die bisherigen Adressen in FE2 funktionieren dann nicht mehr, der FE2-Admin muss die neuen eintragen.', 'Erzeugen', true)) save(await newCfg(c), 'Neuer Zugangsschlüssel erzeugt');
    if (a === 'off' && await confirmDlg('FE2-Anbindung ausschalten? Alarme aus FE2 werden dann abgewiesen, offene Alarme gelöscht.', 'Ausschalten', true)) save(null, 'FE2-Anbindung ausgeschaltet');
  });
  await load();
}
async function sendTest(c) {
  try {
    const r = await fetch(`${fnUrl()}?k=${encodeURIComponent(c.token)}&test=1`, { cache: 'no-store' });
    if (r.ok) toast('Testalarm gesendet. Auf einem Gerät mit offenem Führungsassistenten erscheint gleich „FE2-Testalarm empfangen“.', 7000);
    else if (r.status === 404) toast('Funktion „fe2-alarm“ nicht gefunden – bitte in Supabase anlegen (siehe Anleitung)', 8000);
    else if (r.status === 401) toast('Supabase verlangt eine Anmeldung: bei der Funktion „fe2-alarm“ „Verify JWT“ ausschalten', 9000);
    else toast(`Testalarm fehlgeschlagen (Fehler ${r.status})`, 6000);
  } catch { toast('Funktion nicht erreichbar – Internet oder Supabase prüfen', 6000); }
}
function mapDlg(c, save) {
  const body = document.createElement('form'); body.className = 'form'; body.onsubmit = e => e.preventDefault();
  body.innerHTML = `<div class="hint">Je Feld die Namen der Parameter in der FE2-Adresse, durch Komma getrennt (der erste Name wird in der Vorlage verwendet). Gilt für alle Geräte der Einheit, spätestens nach 5 Minuten.</div>`
    + FIELDS.map(([f, l, d]) => `<label>${esc(l)}<input class="input mono" name="${f}" value="${esc(c.map?.[f] ?? d)}" autocomplete="off" autocapitalize="off" spellcheck="false"></label>`).join('');
  sheet({ title: 'Zuordnung der FE2-Parameter', body, wide: true, buttons: [
    { label: 'Abbrechen' },
    { label: 'Standard', onClick: () => save({ ...c, map: {} }, 'Standard-Zuordnung gespeichert') },
    { label: 'Speichern', cls: 'primary', onClick: () => {
      const f = new FormData(body), map = {};
      for (const [k, , d] of FIELDS) { const v = String(f.get(k) || '').trim(); if (v && v !== d) map[k] = v; }
      return save({ ...c, map }, 'Zuordnung gespeichert');
    } }] });
}

// ---------------------------------------------------------------- Server
// Zugangsdaten als Link/QR-Code (#sb=…): nur Project URL + publishable Key, beides ist öffentlich unbedenklich. Öffnet den Führungsassistenten.
const setupLink = (url, key) => `${new URL('../', location.href.split('#')[0]).href}#sb=${encodeURIComponent(btoa(url + '|' + key))}`;
export function setupDlg(after) {
  const body = document.createElement('form'); body.className = 'form'; body.onsubmit = e => e.preventDefault();
  body.innerHTML = `<div class="row qr-row"><button type="button" class="btn" data-scan>📷 Zugangsdaten per QR-Code übernehmen</button><button type="button" class="btn" data-show>QR-Code zeigen</button></div>
    <div class="hint">Neues Projekt einrichten:<br>
      1. Supabase-Projekt anlegen (Region Frankfurt).<br>
      2. <b>Authentication › Sign In / Providers</b>: „Allow anonymous sign-ins“ einschalten.<br>
      3. <b>Realtime › Settings</b>: „Allow public access“ ausschalten.<br>
      4. Das SQL unten im <b>SQL Editor</b> ausführen.<br>
      5. Unter <b>Project Settings › API</b> Project URL und „anon“/„publishable“ Key hier eintragen.</div>
    <label>Project URL<input class="input" name="url" placeholder="https://xxxx.supabase.co" value="${esc(prefs.sb?.url || '')}" autocomplete="off"></label>
    <label>Anon / Publishable Key<input class="input" name="key" placeholder="eyJ… oder sb_publishable_…" value="${esc(prefs.sb?.key || '')}" autocomplete="off"></label>
    <label>SQL für den SQL Editor<textarea class="input mono" rows="7" readonly>${esc(SQL)}</textarea></label>
    <button type="button" class="btn" data-copy>SQL kopieren</button>`;
  const E = body.elements, read = () => ({ url: normUrl(E.url.value), key: E.key.value.trim().replace(/\s+/g, '') });
  body.querySelector('[data-scan]').onclick = async () => {
    const d = parseSetup(await scanQR('Zugangsdaten scannen', x => !!parseSetup(x))); if (!d) return;
    E.url.value = d.url; E.key.value = d.key; toast('Zugangsdaten übernommen – jetzt „Speichern“');
  };
  body.querySelector('[data-show]').onclick = () => {
    const { url, key } = read();
    if (!url || key.length < 20 || /^sb_secret_/.test(key)) return toast('Erst Project URL und publishable Key eintragen', 4000);
    showQR('Zugangsdaten', setupLink(url, key), 'Auf dem anderen Gerät scannen. Enthält nur Project URL und publishable Key, keinen Zugang zu Einsatzdaten.');
  };
  body.querySelector('[data-copy]').onclick = () => copy(SQL, 'SQL kopiert');
  sheet({ title: 'Supabase-Verbindung', body, wide: true, buttons: [
    { label: 'Abbrechen' },
    { label: 'Speichern', cls: 'primary', onClick: () => {
      const { url, key } = read();
      if (!url) { toast('Project URL nicht erkannt – Form https://xxxx.supabase.co (Project Settings › Data API)', 6000); return false; }
      if (/^sb_secret_/.test(key)) { toast('Das ist der geheime Key – bitte den „publishable“ Key (sb_publishable_…) verwenden', 6000); return false; }
      if (key.length < 20) { toast('Key zu kurz – bitte vollständig kopieren', 4000); return false; }
      prefs.sb = { url, key }; savePrefs(); toast('Verbindung gespeichert'); after?.();
    } }] });
}

// ---------------------------------------------------------------- Neue Einheit (einmalig, danach folgt das erste Admin-Konto)
export async function createUnit(done) {
  if (!configured()) return setupDlg(() => createUnit(done));
  const name = await promptDlg('Neue Einheit', '', 'Name, z. B. FF Taufkirchen'); if (!name) return;
  try {
    const { data, error } = await (await api()).rpc('lk_create_unit', { p_name: name, p_dev: prefs.devName || 'Verwaltung' });
    if (error) throw error;
    prefs.unit = { id: data.id, key: data.fixed_key, ek: E2E.newKey(), name, role: 'fixed' };
    delete prefs.unitActive; delete prefs.unitFollowed; savePrefs();
  } catch (err) { return toast('Einheit nicht angelegt: ' + sbError(err), 8000); }
  done();
}
