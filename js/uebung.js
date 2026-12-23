// Übungsmodus für Planspiele: ein normaler Einsatz mit Kennzeichen e.ueb = { sc: Szenario, t0: Alarmzeit }.
// Die Fahrzeuge fahren auf vorgegebenen Wegen an. Übertragen werden dafür keine Standorte: Jedes Tablet rechnet sie aus
// der Alarmzeit und den Angaben am Fahrzeug aus, f.ueb = { w: Weg, ab: Ausrücken in s, v: m/s, stop: m vor dem Ziel, s: Status }.
// Echte Alarme haben Vorrang, siehe fe2.js (automatisch anlegen) und unit.js (Übung ablösen).
import { S, prefs, hooks, persist, emit } from './state.js';
import { $, esc, uid, sheet } from './util.js';
import { FMS } from './afs.js';
import { TYPES, forceLabel, funkKey } from './kraefte.js';
import { loadFleet, symForType } from './fahrzeuge.js';
import { SZENARIEN, EIGENE, EIGENER_WEG } from './szenarien.js';
import { WEGE } from './uebwege.js';

const PRE = 'ÜBUNG: ';
// Der Titel trägt die Kennzeichnung in alle Listen, Dateinamen, Ausdrucke und Hinweise
export const uebTitel = t => (/^übung/i.test(t) ? t : PRE + t);

// ---------------------------------------------------------------- Weg und Zeit
const KY = 111195, KX = KY * Math.cos(48.35 * Math.PI / 180);
const abstand = (a, b) => Math.hypot((a[0] - b[0]) * KY, (a[1] - b[1]) * KX);
const laengen = new Map();
const wegVon = (e, f) => WEGE[e.ueb?.sc]?.[f.ueb?.w] || null;
function laenge(w) {
  if (!laengen.has(w)) laengen.set(w, w.slice(1).reduce((s, p, i) => s + abstand(w[i], p), 0));
  return laengen.get(w);
}
function punkt(w, m) {
  for (let i = 1; i < w.length; i++) {
    const d = abstand(w[i - 1], w[i]);
    if (m <= d && d) { const t = Math.max(0, m) / d; return [w[i - 1][0] + (w[i][0] - w[i - 1][0]) * t, w[i - 1][1] + (w[i][1] - w[i - 1][1]) * t]; }
    m -= d;
  }
  return w[w.length - 1];
}
// Zeiten (ms) für Ausrücken und Ankunft
export function zeiten(e, f) {
  const w = wegVon(e, f); if (!w) return null;
  const ab = e.ueb.t0 + f.ueb.ab * 1000;
  return { ab, an: ab + Math.max(0, laenge(w) - f.ueb.stop) / f.ueb.v * 1000 };
}
// Standort und Funkstatus eines Fahrzeugs: 2 auf Wache, 3 unterwegs, 4 am Einsatzort
export function stand(e, f, now = Date.now()) {
  const z = zeiten(e, f); if (!z) return null;
  const w = wegVon(e, f), m = Math.min(laenge(w) - f.ueb.stop, Math.max(0, (now - z.ab) / 1000 * f.ueb.v));
  return { ll: punkt(w, m), s: now >= z.an ? 4 : now >= z.ab ? 3 : 2, z };
}

// ---------------------------------------------------------------- Übung anlegen
const kopf = v => String(v || '').trim().toUpperCase();
// Fahrzeuge zur Auswahl: { typ, name, org, weg, ab, v, an: vorausgewählt }. flotte = Fahrzeuge der Einheit aus der Verwaltung
export function vorschlag(sc, flotte = []) {
  const frei = flotte.filter(v => v.name && !/^(AB|FWA|ANH)/.test(kopf(v.typ))), out = [];
  const eigen = (typ, name, ab, an) => out.push({ typ, name: name.replace(/\s*,\s*/g, ' '), ab, an, ...EIGENER_WEG });
  const treffer = sc.eigene.map(k => { const i = frei.findIndex(v => EIGENE[k].rx.test(kopf(v.typ))); return i < 0 ? null : [frei.splice(i, 1)[0], EIGENE[k].ab]; }).filter(Boolean);
  if (treffer.length) {
    for (const [v, ab] of treffer) eigen(v.typ, v.name, ab, true);
    frei.forEach((v, i) => eigen(v.typ || '', v.name, 210 + i * 20, false));
  } else for (const k of sc.eigene) if (EIGENE[k].ersatz) eigen(...EIGENE[k].ersatz, EIGENE[k].ab, true);
  return [...out, ...sc.fremde.map(v => ({ ...v, an: true }))];
}
// Alarm wie aus Fax oder FE2, damit der Einsatz auf demselben Weg entsteht
export const alarmVon = (sc, fz) => ({ nr: 'ÜBUNG', stichwort: sc.stichwort, schlagwort: sc.schlagwort, strasse: sc.strasse, ort: sc.ort, bemerkung: sc.meldung,
  koord: { lat: sc.ll[0], lng: sc.ll[1], src: 'Übung' }, einsatzmittel: fz.map(v => v.name).join(', ') });
// Nach dem Übernehmen des Alarms: Fahrzeuge mit Typ und Anfahrt versehen
export function einrichten(e, sc, fz) {
  e.ueb = { sc: sc.id, t0: e.created };
  e.title = uebTitel(sc.name);
  if (e.map) e.map.zoom = 15;   // etwas weiter weg als sonst, damit die Anfahrt zu sehen ist
  const da = [];
  for (const v of fz) {
    const f = e.forces.find(x => x.name === v.name && !x.ueb); if (!f) continue;
    const d = TYPES[v.typ], sym = v.org ? null : symForType(v.typ);
    Object.assign(f, { typ: v.typ, org: v.org || 'fw', ...(d ? { staerke: d.slice(0, 3), pa: d[3] } : {}), ...(sym ? { sym } : {}), ueb: { w: v.weg, ab: v.ab, v: v.v, stop: 0, s: 2 } });
    if (f.person) { delete f.person; if (!sym) delete f.sym; }   // gewählt sind nur Fahrzeuge
    da.push(f);
  }
  // Wer später kommt, stellt sich hinter die anderen
  da.sort((a, b) => zeiten(e, a).an - zeiten(e, b).an).forEach((f, i) => { f.ueb.stop = 15 + 14 * i; });
  e.log.push({ id: uid(), t: e.created, text: `Übungslage: ${sc.meldung}` });
}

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
let hosted = () => true, laeuft = () => true;
const NACHRUECKEN = 15e3;
function takt() {
  const e = S.e; if (!e?.ueb || e.closed || !laeuft()) return;
  // Ohne Rückgängig-Schritt: „Rückgängig“ soll die eigene letzte Eingabe zurücknehmen, nicht die Anfahrt
  if (fortschreiben(e, Date.now() - (hosted() ? 0 : NACHRUECKEN))) { hooks.reconcile?.(e); try { persist(); } catch { /* Speicher voll: state.js meldet es */ } emit(); }
}
// isWriter: dieses Tablet schreibt den Ablauf; running: Übung läuft noch (später geöffnete Kopien bleiben unverändert)
export function initUebung(isWriter, running) { hosted = isWriter; laeuft = running; hooks.stempel = stempel; setInterval(takt, 1000); }

// ---------------------------------------------------------------- Karte
// Fahrzeuge ohne eigenes Zeichen auf der Lagekarte; ist ein Fahrzeug platziert, gilt das Zeichen
const marken = new Map();
export function drawUebung(L, layer) {
  const e = S.e, da = new Set();
  if (e?.ueb && !S.view && !e.closed) for (const f of e.forces || []) {
    if (f.obj || f.status === 'ab') continue;
    const st = stand(e, f); if (!st) continue;
    const k = e.id + f.id, min = Math.ceil((st.z.an - Date.now()) / 60e3);
    const html = `<span><i class="fms-n" style="--c:${FMS[st.s].c};--on:${FMS[st.s].on || '#fff'}">${st.s}</i> ${esc(String(f.name || f.typ).replace(/^(Florian|FL)\s+/i, ''))}${st.s === 3 ? ` <small>${min} min</small>` : ''}</span>`;
    da.add(k);
    let m = marken.get(k);
    if (!m) marken.set(k, m = { mk: L.marker(st.ll, { pane: 'hyd', interactive: false, keyboard: false }).addTo(layer) });
    m.mk.setLatLng(st.ll);
    if (m.html !== html) { m.html = html; m.mk.setIcon(L.divIcon({ className: 'afs-car ueb-car', html, iconSize: [150, 22], iconAnchor: [10, 11] })); }
  }
  for (const [k, m] of marken) if (!da.has(k)) { layer.removeLayer(m.mk); marken.delete(k); }
}
// Vorgegebener Standort dieses Tablets statt GPS (am Tisch stehen alle Tablets im Gerätehaus): { ll, da } oder null
export function uebStandort(e = S.e) {
  const v = prefs.myVeh, k = funkKey(v?.label);
  const f = v && (e.forces || []).find(x => x.ueb && (x.vehKey === v.key || x.guestKey === v.key || (k && (y => y?.nr === k.nr && y.place === k.place)(funkKey(x.name)))));
  const st = f && stand(e, f);
  return st ? { ll: st.ll.map(x => +x.toFixed(7)), da: st.s === 4 } : null;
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
  b.innerHTML = S.e?.ueb ? `<b>ÜBUNG</b><span>kein echter Einsatz</span>${host && !S.e.closed ? '<button class="btn small" data-ueb-end>Übung beenden</button>' : ''}` : '';
}

// ---------------------------------------------------------------- Übung starten
const frist = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms))]);
// start(sc, fahrzeuge, fuerAlle) legt an; einheit: Tablet ist mit der Einheit verbunden
export async function uebungDlg({ einheit, start }) {
  const flotte = einheit ? (await frist(loadFleet().catch(() => null), 3000))?.list || [] : [];
  let sc = SZENARIEN[0], fz = vorschlag(sc, flotte);
  const body = document.createElement('div');
  const draw = () => {
    body.innerHTML = `<div class="seg-row">${SZENARIEN.map(s => `<label class="seg-btn${s === sc ? ' on' : ''}"><input type="radio" name="sc" value="${s.id}" ${s === sc ? 'checked' : ''}>${esc(s.name)}</label>`).join('')}</div>
      <p><b>${esc(sc.stichwort)} – ${esc(sc.schlagwort)}</b><br>${esc(sc.strasse)}, ${esc(sc.ort)}</p><p>${esc(sc.meldung)}</p>
      <h4 class="sub">Alarmierte Fahrzeuge</h4><div class="list ueb-fz">${fz.map((v, i) => `<label class="check"><input type="checkbox" name="fz" value="${i}" ${v.an ? 'checked' : ''}> ${esc(v.name)} <small>${esc(v.typ)}</small></label>`).join('')}</div>
      <div class="hint">Die Fahrzeuge fahren in echter Zeit auf der Lagekarte an und melden Status 3 und 4. „Fahrzeug abstellen“ und „Mein Standort“ nehmen den vorgegebenen Standort statt GPS. Kommt ein echter Alarm, bricht die Übung ab.</div>
      <small class="muted">Anfahrtswege: Bayerische Vermessungsverwaltung – www.geodaten.bayern.de (CC BY 4.0)</small>`;
  };
  draw();
  body.addEventListener('change', ev => {
    if (ev.target.name === 'sc') { sc = SZENARIEN.find(s => s.id === ev.target.value); fz = vorschlag(sc, flotte); draw(); }
    if (ev.target.name === 'fz') fz[+ev.target.value].an = ev.target.checked;
  });
  const los = alle => () => { start(sc, fz.filter(v => v.an), alle); };
  sheet({ title: 'Übung starten', body, wide: true, buttons: [{ label: 'Abbrechen' },
    { label: einheit ? 'Nur dieses Tablet' : 'Übung starten', cls: einheit ? '' : 'primary', onClick: los(false) },
    ...(einheit ? [{ label: 'Für alle Tablets starten', cls: 'primary', onClick: los(true) }] : [])] });
}

// Doku einer Übung mitlöschen (eigene, verschlüsselte Ablage der Einsatzdoku)
export async function dokuLoeschen(ids) {
  try {
    await import('../doku/js/core.js');
    for (const d of await window.ED.Repo.einsaetze()) if (d.uebung && ids.includes(d.lk)) await window.ED.Repo.deleteEinsatz(d.id);
  } catch (err) { console.warn('Doku der Übung', err); }
}
