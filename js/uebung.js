// Übungsmodus für Planspiele im Führungsassistenten: Anzeige, Kennzeichnung und Start. Ablauf und Übungsuhr: js/ueblauf.js.
// Die Fahrzeuge fahren auf vorgegebenen Wegen an. Übertragen werden dafür keine Standorte, jedes Tablet rechnet sie aus.
// Szenarien anlegen, Tablets zuweisen und steuern: Verwaltung › Übungen (verwaltung/js/uebungen.js).
// Echte Alarme haben Vorrang, siehe fe2.js (automatisch anlegen) und unit.js (Übung ablösen).
import { S, prefs, hooks, persist, emit } from './state.js';
import { $, esc, sheet, toast } from './util.js';
import { FMS } from './afs.js';
import { forceLabel, forceSym, funkKey } from './kraefte.js';
import { SZENARIEN } from './szenarien.js';
import { stand, tempo, vorschlag, ladeSzenarien, loadFleet } from './ueblauf.js';
export { uebTitel, zeiten, stand, vorschlag, alarmVon, einrichten } from './ueblauf.js';

// ---------------------------------------------------------------- Ablauf: Status 3 und 4 zur richtigen Zeit
// Es schreibt das Host-Tablet. Fällt es aus, springen die anderen nach ein paar Sekunden ein. Kennung, Zeit und Text der
// Einträge stehen vorher fest, deshalb gibt es auch dann nichts doppelt.
export function fortschreiben(e, now = Date.now()) {
  let n = 0;
  for (const f of e.forces || []) {
    const st = f.ueb && stand(e, f, now); if (!st) continue;
    for (const s of [3, 4]) {
      if (st.s < s || f.ueb.s >= s) continue;
      const t = Math.round(s === 3 ? st.z.ab : st.z.an);
      f.ueb = { ...f.ueb, s }; n++;
      if (f.status !== 'anfahrt') continue;   // schon von Hand weitergeführt
      f.fms = { s, t };
      if (s === 4) { f.status = 'vorort'; f.ankunft ||= t; }
      const id = `ueb${s}-${f.id}`;
      if (!e.log.some(l => l.id === id)) e.log.push({ id, t, text: `${forceLabel(f)}: Status ${s} – ${s === 3 ? 'Einsatz übernommen' : 'Am Einsatzort'}` });
    }
  }
  return n;
}
let hosted = () => true, laeuft = () => true, leitung = () => null, balken = '';
const NACHRUECKEN = 15e3, VERSATZ = Math.random() * 5e3;   // mit Übungsleitung gibt es kein Host-Tablet: eines ist zufällig das erste
const gesehen = new Set();
function takt() {
  const e = S.e; if (!e?.ueb || e.closed || !laeuft()) return;
  const l = leitung(); if (l) { if (l.st) e.uebst = { st: l.st }; if (l.ich !== undefined) e.uebIch = l.ich; }
  const b = tempo(e) + '|' + e.uebIch; if (b !== balken) { balken = b; uebBalken(hosted()); }
  einlagen(e);
  // Ohne Rückgängig-Schritt: „Rückgängig“ soll die eigene letzte Eingabe zurücknehmen, nicht die Anfahrt
  if (fortschreiben(e, Date.now() - (hosted() ? 0 : e.uebst ? VERSATZ : NACHRUECKEN))) { hooks.reconcile?.(e); try { persist(); } catch { /* Speicher voll: state.js meldet es */ } emit(); }
}
// Einlagen der Übungsleitung stehen im Tagebuch und erscheinen einmal groß
function einlagen(e) {
  for (const l of e.log) if (String(l.id).startsWith('uein-') && !gesehen.has(l.id)) {
    gesehen.add(l.id);
    if (Date.now() - l.t < 5 * 60e3) sheet({ title: 'Einlage der Übungsleitung', body: `<p class="ueb-ein">${esc(l.text.replace(/^Einlage: /, ''))}</p>`, buttons: [{ label: 'Verstanden', cls: 'primary' }] });
  }
}
// isWriter: dieses Tablet schreibt den Ablauf; running: Übung läuft noch (später geöffnete Kopien bleiben unverändert)
// control: Vorgaben der Übungsleitung { st: Übungsuhr, ich: Fahrzeug dieses Tablets } oder null
export function initUebung(isWriter, running, control) { hosted = isWriter; laeuft = running; leitung = control; hooks.stempel = stempel; setInterval(takt, 1000); }

// ---------------------------------------------------------------- Karte
// Fahrzeuge ohne eigenes Zeichen auf der Lagekarte; ist ein Fahrzeug platziert, gilt das Zeichen
const marken = new Map();
export function drawUebung(L, layer) {
  const e = S.e, da = new Set();
  if (e?.ueb && !S.view && !e.closed) for (const f of e.forces || []) {
    if (f.obj || f.status === 'ab') continue;
    const st = stand(e, f); if (!st) continue;
    const k = e.id + f.id;
    const html = `<span><i class="fms-n" style="--c:${FMS[st.s].c};--on:${FMS[st.s].on || '#fff'}">${st.s}</i> ${esc(String(f.name || f.typ).replace(/^(Florian|FL)\s+/i, ''))}${st.s === 3 ? ` <small>${st.min} min</small>` : ''}</span>`;
    da.add(k);
    let m = marken.get(k);
    if (!m) marken.set(k, m = { mk: L.marker(st.ll, { pane: 'hyd', interactive: false, keyboard: false }).addTo(layer) });
    m.mk.setLatLng(st.ll);
    if (m.html !== html) { m.html = html; m.mk.setIcon(L.divIcon({ className: 'afs-car ueb-car', html, iconSize: [150, 22], iconAnchor: [10, 11] })); }
  }
  for (const [k, m] of marken) if (!da.has(k)) { layer.removeLayer(m.mk); marken.delete(k); }
}
// Vorgegebener Standort dieses Tablets statt GPS (am Tisch stehen alle Tablets im Gerätehaus): { ll, da, veh } oder null.
// Maßgeblich ist das Fahrzeug, das die Übungsleitung zugewiesen hat, sonst „Mein Fahrzeug“
export function uebStandort(e = S.e) {
  const v = prefs.myVeh, k = funkKey(v?.label), fz = (e.forces || []).filter(x => x.ueb);
  const f = e.uebIch !== undefined ? fz.find(x => x.name === e.uebIch) : v && fz.find(x => x.vehKey === v.key || x.guestKey === v.key || (k && (y => y?.nr === k.nr && y.place === k.place)(funkKey(x.name))));
  const st = f && stand(e, f); if (!st) return null;
  return { ll: st.ll.map(x => +x.toFixed(7)), da: st.s === 4, veh: e.uebIch !== undefined ? { key: 'ueb-' + f.id, sym: forceSym(f), text: f.typ, label: f.name } : v };
}

// ---------------------------------------------------------------- Kennzeichnung
export function stempel(ctx, W, H) {
  if (!S.e?.ueb) return;
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(-Math.atan2(H, W));
  ctx.font = `800 ${Math.round(Math.min(W, H) * 0.24)}px Helvetica, Arial, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(200,16,46,.22)'; ctx.fillText('ÜBUNG', 0, 0, Math.hypot(W, H) * 0.8); ctx.restore();
}
export function uebBalken(host) {
  document.body.classList.toggle('ueb', !!S.e?.ueb);
  const b = $('#uebBar'); if (!b) return;
  const f = S.e?.ueb && !S.e.closed ? tempo(S.e) : 1;
  b.innerHTML = S.e?.ueb ? `<b>ÜBUNG</b><span>kein echter Einsatz${S.e.uebIch ? ` · Dein Fahrzeug: ${esc(S.e.uebIch)}` : ''}${f === 1 ? '' : f ? ` · Zeit ${f}-fach` : ' · <strong>PAUSE</strong>'}</span>${host && !S.e.closed ? '<button class="btn small" data-ueb-end>Übung beenden</button>' : ''}` : '';
}

// ---------------------------------------------------------------- Übung starten
const frist = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms))]);
// Tablets für die Übung auswählen, fertig(Kennungen)
function tabletsDlg(tablets, fertig) {
  const b = document.createElement('div');
  b.innerHTML = `<p class="hint">Nur angehakte Tablets kommen in die Übung. Die übrigen bleiben im normalen Betrieb und können von Hand beitreten.</p>
    <div class="list ueb-fz">${tablets.map((t, i) => `<label class="check"><input type="checkbox" value="${i}" ${t.ich ? 'checked disabled' : ''}> ${esc(t.name)} <small>${t.ich ? 'dieses Tablet' : t.on ? 'verbunden' : 'gerade nicht verbunden'}</small></label>`).join('')}</div>`;
  sheet({ title: 'Tablets für die Übung', body: b, buttons: [{ label: 'Abbrechen' }, { label: 'Übung starten', cls: 'primary', onClick: () => {
    const w = [...b.querySelectorAll('input:checked')].map(x => tablets[+x.value].uid);
    if (w.length < 2) { toast('Bitte mindestens ein weiteres Tablet auswählen', 4000); return false; }
    fertig(w);
  } }] });
}
// start(sc, fahrzeuge, fuerEinheit, tablets) legt an; einheit: Tablet ist mit der Einheit verbunden; tablets(): Geräte der Einheit zur Auswahl
export async function uebungDlg({ einheit, tablets, start }) {
  const flotte = einheit ? (await frist(loadFleet().catch(() => null), 3000))?.list || [] : [];
  const alle = [...SZENARIEN, ...(einheit ? await frist(ladeSzenarien().catch(() => []), 3000) || [] : [])];
  const geraete = einheit ? await frist(tablets().catch(() => []), 3000) || [] : [], mehr = geraete.length > 1;
  let sc = alle[0], fz = vorschlag(sc, flotte);
  const body = document.createElement('div');
  const draw = () => {
    body.innerHTML = `<div class="seg-row">${alle.map(s => `<label class="seg-btn${s === sc ? ' on' : ''}"><input type="radio" name="sc" value="${s.id}" ${s === sc ? 'checked' : ''}>${esc(s.name)}</label>`).join('')}</div>
      <p><b>${esc(sc.stichwort)} – ${esc(sc.schlagwort)}</b><br>${esc(sc.strasse)}, ${esc(sc.ort)}</p><p>${esc(sc.meldung)}</p>
      <h4 class="sub">Alarmierte Fahrzeuge</h4><div class="list ueb-fz">${fz.map((v, i) => `<label class="check"><input type="checkbox" name="fz" value="${i}" ${v.an ? 'checked' : ''}> ${esc(v.name)} <small>${esc(v.typ)}</small></label>`).join('')}</div>
      <div class="hint">Die Fahrzeuge fahren in echter Zeit auf der Lagekarte an und melden Status 3 und 4. „Fahrzeug abstellen“ und „Mein Standort“ nehmen den vorgegebenen Standort statt GPS. Kommt ein echter Alarm, bricht die Übung ab.</div>
      <small class="muted">Anfahrtswege: Bayerische Vermessungsverwaltung – www.geodaten.bayern.de (CC BY 4.0)</small>`;
  };
  draw();
  body.addEventListener('change', ev => {
    if (ev.target.name === 'sc') { sc = alle.find(s => s.id === ev.target.value); fz = vorschlag(sc, flotte); draw(); }
    if (ev.target.name === 'fz') fz[+ev.target.value].an = ev.target.checked;
  });
  const los = fuerAlle => () => { start(sc, fz.filter(v => v.an), fuerAlle); };
  sheet({ title: 'Übung starten', body, wide: true, buttons: [{ label: 'Abbrechen' },
    { label: einheit ? 'Nur dieses Tablet' : 'Übung starten', cls: einheit ? '' : 'primary', onClick: los(false) },
    ...(mehr ? [{ label: 'Tablets auswählen…', onClick: () => { tabletsDlg(geraete, w => start(sc, fz.filter(v => v.an), true, w)); } }] : []),
    ...(einheit ? [{ label: 'Für alle Tablets starten', cls: 'primary', onClick: los(true) }] : [])] });
}

// Doku einer Übung mitlöschen (eigene, verschlüsselte Ablage der Einsatzdoku)
export async function dokuLoeschen(ids) {
  try {
    await import('../doku/js/core.js');
    for (const d of await window.ED.Repo.einsaetze()) if (d.uebung && ids.includes(d.lk)) await window.ED.Repo.deleteEinsatz(d.id);
  } catch (err) { console.warn('Doku der Übung', err); }
}
