// Benutzerkonten der Einheit (Name + Passwort), gemeinsam für den Führungsassistenten (unit.js) und die Verwaltung (verwaltung/).
import { prefs, savePrefs } from './state.js';
import { toast, sheet, esc } from './util.js';
import { api, sbError } from './sync.js';
import * as E2E from './e2e.js';

const U = () => prefs.unit;
// Gerätekonten: diese Einstellungen liegen verschlüsselt im Konto (siehe pushAccPrefs in unit.js)
export const ACC_PREFS = ['myVeh', 'guestAs', 'asU', 'devName', 'saverMin', 'recMin', 'einsatzTon', 'hydrants', 'homeWx', 'level'];
async function restoreAccPrefs(blob) {
  if (!blob) return;
  try { const o = await E2E.open(blob); for (const k of ACC_PREFS) if (o[k] !== undefined) prefs[k] = o[k]; prefs.accPrefsSent = JSON.stringify(o); savePrefs(); } catch {}
}
const RN = { admin: 'Admin', lead: 'Führungskraft', fixed: 'Stammgerät (alt)', guest: 'Gast' };
export const roleName = r => RN[r] || 'Gerät';
// Admins legen Konten an: Personenkonten (z. B. „Simon“) oder Gerätekonten (z. B. „HLF iPad“, „Großbildschirm“), je mit
// Rolle Admin oder Führungskraft. Das Passwort verschlüsselt den Einheitsschlüssel auf dem Gerät (Ende-zu-Ende bleibt).
// Passwort vergessen: Ein Admin vergibt ein neues (er hat den Einheitsschlüssel). Konto sperren/löschen wirkt sofort.
export const sqlHint = e => /lk_acc_|lk_info|lk_links|lk_plan|function .* does not exist|could not find the function/i.test(e?.message || '') ? 'Das SQL der App ist noch nicht aktuell – bitte unter Einstellungen › Supabase-Verbindung das SQL kopieren und im Supabase SQL Editor erneut ausführen.' : sbError(e);
export const KIND = { person: 'Person', device: 'Gerät' };
// Passwortfelder prüfen; gibt das Passwort zurück oder null (mit Hinweis)
function pwOk(f, n1 = 'pw', n2 = 'pw2') {
  const pw = String(f.get(n1) || '');
  if (pw.length < 10) { toast('Das Passwort braucht mindestens 10 Zeichen', 4000); return null; }
  if (pw !== String(f.get(n2) || '')) { toast('Die Passwörter stimmen nicht überein', 4000); return null; }
  return pw;
}
const blobFor = k => E2E.sealWith(k.key, { unit: U().id, ek: U().ek, name: U().name });
// opt.bootstrap: erstes Admin-Konto auf einem alten Stammgerät. opt.done(name, pw, k) nach dem Anlegen
export function newAccountDlg(opt = {}) {
  const boot = !!opt.bootstrap;
  const body = document.createElement('form'); body.className = 'form'; body.onsubmit = e => e.preventDefault();
  body.innerHTML = `<div class="hint">${boot ? 'Dein persönliches <b>Admin-Konto</b>. Dieses Gerät wird anschließend damit angemeldet. ' : ''}Das Passwort schützt den Schlüssel der Einheit – bitte mindestens 10 Zeichen. Es wird nirgends gespeichert. Vergisst jemand sein Passwort, vergibt ein Admin ein neues.</div>
    ${boot ? '' : `<label>Kontoart<select class="input" name="kind"><option value="person">Person (meldet sich an und ab)</option><option value="device">Gerät (bleibt angemeldet, z. B. HLF-iPad, Großbildschirm)</option></select></label>
    <label>Rolle<select class="input" name="role"><option value="lead">Führungskraft</option><option value="admin">Admin</option></select></label>`}
    <label>Kontoname<input class="input" name="name" placeholder="${boot ? 'z. B. Simon' : 'z. B. Kommandant oder HLF iPad'}" autocomplete="off"></label>
    <label>${boot ? 'Passwort' : 'Startpasswort'}<input class="input" name="pw" type="password" autocomplete="new-password"></label>
    <label>${boot ? 'Passwort' : 'Startpasswort'} wiederholen<input class="input" name="pw2" type="password" autocomplete="new-password"></label>
    ${boot ? '' : `<label class="check"><input type="checkbox" name="temp" checked> Beim ersten Anmelden ein eigenes Passwort verlangen</label>
    <label class="check"><input type="checkbox" name="std" ${prefs.accStartPw ? 'checked' : ''}> Als Standard-Startpasswort für neue Konten merken (nur auf diesem Gerät)</label>`}`;
  if (!boot) {
    if (prefs.accStartPw) for (const n of ['pw', 'pw2']) body.querySelector(`[name="${n}"]`).value = prefs.accStartPw;
    // Gerätekonten (Großbildschirm, Fahrzeug-iPad) richtet meist der Admin selbst ein: dort standardmäßig kein Wechsel
    body.querySelector('[name="kind"]').addEventListener('change', e => { body.querySelector('[name="temp"]').checked = e.target.value === 'person'; });
  }
  sheet({ title: boot ? 'Admin-Konto anlegen' : 'Benutzerkonto anlegen', body, buttons: [{ label: 'Abbrechen' }, { label: 'Anlegen', cls: 'primary', onClick: async dlg => {
    const f = new FormData(body), name = String(f.get('name')).trim().replace(/\s+/g, ' ');
    const role = boot ? 'admin' : String(f.get('role')), kind = boot ? 'person' : String(f.get('kind'));
    if (E2E.accLogin(name).length < 3) { toast('Bitte einen Kontonamen mit mindestens 3 Zeichen eingeben', 4000); return false; }
    const pw = pwOk(f); if (!pw) return false;
    const btn = dlg.el?.querySelector('.btn.primary'); if (btn) { btn.disabled = true; btn.textContent = 'Wird angelegt…'; }
    const reset = () => { if (btn) { btn.disabled = false; btn.textContent = 'Anlegen'; } };
    try {
      const k = await E2E.accKeys(name, pw);
      const { error } = await (await api()).rpc('lk_acc_create', { p_unit: U().id, p_login: E2E.accLogin(name), p_name: name, p_proof: k.proof, p_blob: await blobFor(k), p_role: role, p_kind: kind, p_temp: !boot && !!f.get('temp') });
      if (error) { toast(sqlHint(error), 6000); reset(); return false; }
      if (!boot) { if (f.get('std')) prefs.accStartPw = pw; else delete prefs.accStartPw; savePrefs(); }
      dlg.close?.();
      if (!boot) toast(`Benutzerkonto „${name}“ angelegt`, 4000);
      await opt.done?.(name, pw, k);
    } catch (err) { toast('Fehler: ' + (err?.message || err), 6000); reset(); }
    return false;
  } }] });
}
// Admin vergibt ein neues Passwort
export function resetDlg(a, done) {
  const body = document.createElement('form'); body.className = 'form'; body.onsubmit = e => e.preventDefault();
  body.innerHTML = `<div class="hint">Neues Passwort für <b>${esc(a.name)}</b> (mindestens 10 Zeichen). Das alte Passwort gilt danach nicht mehr.</div>
    <label>Neues Passwort<input class="input" name="pw" type="password" autocomplete="new-password"></label>
    <label>Passwort wiederholen<input class="input" name="pw2" type="password" autocomplete="new-password"></label>
    ${a.mine ? '' : `<label class="check"><input type="checkbox" name="temp" ${a.kind === 'person' ? 'checked' : ''}> Beim nächsten Anmelden ein eigenes Passwort verlangen</label>
    <label class="check"><input type="checkbox" name="out"> Alle Geräte dieses Kontos abmelden (z. B. wenn das Passwort bekannt wurde)</label>`}`;
  sheet({ title: 'Neues Passwort', body, buttons: [{ label: 'Abbrechen' }, { label: 'Speichern', cls: 'primary', onClick: async dlg => {
    const f = new FormData(body), pw = pwOk(f); if (!pw) return false;
    try {
      const k = await E2E.accKeys(a.login, pw);
      const { error } = await (await api()).rpc('lk_acc_reset', { p_unit: U().id, p_login: a.login, p_proof: k.proof, p_blob: await blobFor(k), p_logout: !!f.get('out') || !!f.get('temp'), p_temp: !!f.get('temp') });
      if (error) { toast(sqlHint(error), 6000); return false; }
            toast(`Neues Passwort für „${a.name}“ gespeichert`, 4000); dlg.close?.(); done?.(!!f.get('out') || !!f.get('temp'));
    } catch (err) { toast('Fehler: ' + (err?.message || err), 6000); }
    return false;
  } }] });
}
// Eigenes Passwort ändern
export function passwdDlg() {
  const body = document.createElement('form'); body.className = 'form'; body.onsubmit = e => e.preventDefault();
  body.innerHTML = `<label>Bisheriges Passwort<input class="input" name="old" type="password" autocomplete="current-password"></label>
    <label>Neues Passwort (mind. 10 Zeichen)<input class="input" name="pw" type="password" autocomplete="new-password"></label>
    <label>Neues Passwort wiederholen<input class="input" name="pw2" type="password" autocomplete="new-password"></label>`;
  sheet({ title: 'Passwort ändern', body, buttons: [{ label: 'Abbrechen' }, { label: 'Ändern', cls: 'primary', onClick: async dlg => {
    const f = new FormData(body), pw = pwOk(f); if (!pw) return false;
    try {
      const old = await E2E.accKeys(U().acc, String(f.get('old'))), k = await E2E.accKeys(U().acc, pw);
      const { error } = await (await api()).rpc('lk_acc_passwd', { p_login: U().acc, p_old: old.proof, p_proof: k.proof, p_blob: await blobFor(k) });
      if (error) { toast(sqlHint(error), 6000); return false; }
      toast('Passwort geändert', 3500); dlg.close?.();
    } catch (err) { toast('Fehler: ' + (err?.message || err), 6000); }
    return false;
  } }] });
}
// Anmelden (wirft bei Fehler). k: schon abgeleitete Schlüssel (spart die zweite PBKDF2-Runde).
// before(unit): wird vor dem Wechsel der Einheit aufgerufen, damit die App die alte Verbindung lösen kann
export async function signIn(name, pw, k, before, dev = prefs.devName || name) {
  const sb = await api();
  k ||= await E2E.accKeys(name, pw);
  const { data, error } = await sb.rpc('lk_acc_login', { p_login: E2E.accLogin(name), p_proof: k.proof, p_dev: dev });
  if (error) throw new Error(sqlHint(error));
  if (data?.error) throw new Error(data.error);
  const inner = await E2E.openWith(k.key, data.blob);
  before?.(data.unit);
  prefs.unit = { id: data.unit, key: 'konto', ek: inner.ek, name: data.unit_name || inner.name || 'Einheit', role: data.role || 'lead', acc: E2E.accLogin(name), accName: data.name || name, kind: data.kind || 'device' };
  savePrefs();
  await restoreAccPrefs(data.prefs);
  return { mustChange: !!data.must_change, k };
}
// Erstes Anmelden mit Startpasswort: eigenes Passwort festlegen (Pflicht – vorher gibt der Server keinen Zugriff)
export function firstPwDlg(old) {
  return new Promise(res => {
    let done = false;
    const body = document.createElement('form'); body.className = 'form'; body.onsubmit = e => e.preventDefault();
    body.innerHTML = `<div class="hint">Du hast dich mit einem <b>Startpasswort</b> angemeldet. Bitte lege jetzt dein eigenes Passwort fest (mindestens 10 Zeichen). Nur du kennst es danach.</div>
      <label>Neues Passwort<input class="input" name="pw" type="password" autocomplete="new-password"></label>
      <label>Neues Passwort wiederholen<input class="input" name="pw2" type="password" autocomplete="new-password"></label>`;
    const sh = sheet({ title: 'Eigenes Passwort festlegen', body, buttons: [{ label: 'Abbrechen' }, { label: 'Speichern', cls: 'primary', onClick: async dlg => {
      const f = new FormData(body), pw = pwOk(f); if (!pw) return false;
      try {
        const k = await E2E.accKeys(U().acc, pw);
        if (k.proof === old.proof) { toast('Bitte ein anderes Passwort als das Startpasswort wählen', 4000); return false; }
        const { error } = await (await api()).rpc('lk_acc_passwd', { p_login: U().acc, p_old: old.proof, p_proof: k.proof, p_blob: await blobFor(k) });
        if (error) { toast(sqlHint(error), 6000); return false; }
        done = true; toast('Passwort gespeichert', 3000); res(true);
      } catch (err) { toast('Fehler: ' + (err?.message || err), 6000); return false; }
    } }] });
    sh.onClose = () => { if (!done) res(false); };
  });
}
