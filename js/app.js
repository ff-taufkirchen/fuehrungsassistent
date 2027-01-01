import { S, saveEinsatz, listEinsaetze, heimEinsaetze, loadEinsatz, createEinsatz, deleteEinsatz, importEinsatz, setCurrent, onChange, undo, redo, commit, persist, locked, refuse, closeCurrent, reopenCurrent, hooks, prefs, savePrefs } from './state.js';
import { openMap, preloadHyd, locateEinsatz, geocode, navDlg, render as renderMap, exportMap, resizeMap, timelineEntries, vehicleDlg, mapReportBlob } from './mapmode.js';
import { diary, addEntry, editEntry, removeEntry } from './tagebuch.js';
import * as DOKU from './dokusync.js';
import { listen as checklisten, angebot as clAngebot } from './checklisten.js';
import * as ARCHIV from './archiv.js';
import { initPresBlocks, presWahl, presVerlassen, raster, PICK_BTN } from './presblocks.js';
import { openFloor, render as renderFloor, exportFloorDlg, floorsReportBlob } from './floormode.js';
import { playFiveTone, einsatzOpened, ALARM_CODE } from './sound.js';
import { renderForces, renderRadio, totals as forceTotals, stText, poolCount, radioSVG, sectionsOf, STATUS, forceLabel, radioReportBlob, personRole, personFields, exportForcesCSV, exportRadio } from './kraefte.js';
import { vehFromCall } from './fahrzeuge.js';
import { renderWeather, refreshWeather, windText, windArrow, dirName, weatherLine } from './wetter.js';
import { planLibDlg, nearPlans, plans as allPlans, lib as pdfLib } from './plaene.js';
import { capture, recordDlg, recState, startRecording, viewBar, bindViewBar, leaveSnap, deleteSnaps, exportSnaps, importSnaps } from './record.js';
import { ICON } from './icons.js';
import { listRooms, resolveRoomVars, roomArea } from './rooms.js';
import * as AFS from './afs.js';
import { initPreview, refreshPreview } from './freemap.js';
import { initHomeInfo } from './homeinfo.js';
import { initSaver, SAVER_OPTS } from './saver.js';
import { initUnit, activeRoom, vorbei, uebLeitung, uebTablets, beforeNew, runningUnit, closeDialogs, startForUnit, endForAll, isHost, notHost, noteClosed, canReopen, reopenName, runsForAll, myName, pendingCount, vehAsSaved, unitReady, unitDlg, joinUnit, loginDlg, isFixed, track as unitTrack, render as unitRender } from './unit.js';
import { alarmTitle } from './fe2.js';
import { initUebung, uebungDlg, uebBalken, uebTitel, alarmVon, einrichten, dokuLoeschen } from './uebung.js';
import { initFeedback, feedbackDlg } from './feedback.js';
import { connect as syncConnect, disconnect as syncDisconnect, parseSetup, sbError } from './sync.js';
import '../doku/js/fax.js';   // Alarmfax-Leser aus der Einsatzdoku (setzt window.parseFax)
import { parseAlarmFax, mergeFax, faxQuality, faxReadable, fieldOk, readFaxImage, warmUp as warmUpFax, preload as preloadFax } from './faxocr.js';
import { $, $$, esc, fmtDateTime, sheet, confirmDlg, promptDlg, toast, shareOrDownload, safeName, uid, newsDlg, newsUnread, openLink } from './util.js';
import { anleitungDlg } from './anleitung.js';
import { APP_VERSION, NEUES } from './neues.js';
const NEWS_KEY = 'lk:neues';
const showNews = () => { newsDlg(NEWS_KEY, NEUES); $('#newsLink .badge')?.remove(); };
// Formulare werden nie abgeschickt (Enter in Feldern darf die Seite nicht neu laden)
document.addEventListener('submit', e => e.preventDefault(), true);

// ---------------------------------------------------------------- Start
function showHome() {
  document.body.dataset.screen = 'home';
  window.__lkUpdate?.();   // wartendes Update jetzt einspielen
  syncDisconnect(); AFS.stopAfs();
  S.e = null; S.view = null; document.body.classList.remove('afs'); applyLock();
  uebBalken();
  unitTrack(); unitRender(); refreshPreview();
  homeListe();
}
// Nur woran gerade gearbeitet wird. Abgeschlossene stehen in „Berichte“, alle übrigen unter „Frühere Einsätze“ (frueherDlg)
let listeAlt = '';
function homeListe() {
  const jetzt = heimEinsaetze(vorbei), da = new Set(jetzt.map(e => e.id)), n = listEinsaetze().filter(e => !e.closed && !da.has(e.id)).length;
  const html = einsatzKarten(jetzt, 'Kein laufender Einsatz auf diesem Gerät. Abgeschlossene findest du in „Berichte“.')
    + (n ? `<li class="frueher"><button class="btn small" data-act="frueher">Frühere, nicht abgeschlossene Einsätze (${n})</button></li>` : '');
  if (html !== listeAlt || !$('#einsatzList').children.length) $('#einsatzList').innerHTML = listeAlt = html;
}
window.addEventListener('lk:heim', () => { if (document.body.dataset.screen === 'home') homeListe(); });
// Übungen stehen getrennt unter den echten Einsätzen
function einsatzKarten(all, leer) {
  const list = all.filter(e => !e.ueb), ueb = all.filter(e => e.ueb);
  const card = e => `
    <li class="card" data-id="${e.id}">
      <div class="card-main"><b>${esc(e.title)}${ARCHIV.istLage(e) ? ' <span class="closed-chip">Archiv, nur lesbar</span>' : ''}</b><span><span class="lv-chip">${LEVELS[lvOf(e)].name}</span> ${esc(e.ort || '')}</span></div>
      <div class="card-meta">${fmtDateTime(e.closed || e.updated)}</div>
      <button class="icon-btn" data-act="more" aria-label="Optionen">${ICON.more}</button>
    </li>`;
  return (list.map(card).join('') || (ueb.length ? '' : `<li class="empty">${leer}</li>`))
    + (ueb.length ? `<li class="ueb-head"><b>Übungen</b><button class="btn small danger" data-act="delueb">Alle Übungen löschen</button></li>${ueb.map(card).join('')}` : '');
}
// Alle Einsätze auf diesem Gerät, die nicht auf der Startseite stehen: nicht abgeschlossene und alles, was „Berichte“ nicht hat
// (Geräte ohne Führungskraft-Konto, Einsätze ohne gemeinsame Doku, Löschen vom Gerät)
function frueherDlg() {
  const da = new Set(heimEinsaetze(vorbei).map(e => e.id)), all = listEinsaetze(), offen = all.filter(e => !e.closed && !da.has(e.id));
  const sh = sheet({ title: 'Frühere Einsätze auf diesem Gerät', wide: true, body: `${offen.length ? `<h4 class="list-head">Nicht abgeschlossen</h4><p class="hint">Zum Weiterarbeiten antippen. Nach „Einsatz abschließen“ stehen sie in „Berichte“.</p><ul class="cards">${einsatzKarten(offen, '')}</ul><h4 class="list-head">Abgeschlossen</h4>` : ''}
    <ul class="cards">${einsatzKarten(all.filter(e => e.closed), 'Keine abgeschlossenen Einsätze auf diesem Gerät.')}</ul>` });
  sh.body.addEventListener('click', e => { if (e.target.closest('[data-id], [data-act]')) { sh.close(); einsatzTipp(e); } });
}

// Übungen samt Aufzeichnungen und Doku vom Gerät entfernen
async function deleteUebungen(ids) {
  $('#dokuView').innerHTML = '';
  for (const id of ids) { deleteEinsatz(id); deleteSnaps(id); }
  showHome(); await dokuLoeschen(ids);
}
$('#uebBtn').addEventListener('click', async () => {
  const run = await runningUnit();
  if (run && !run.ueb) return toast('Es läuft ein echter Einsatz – eine Übung ist gerade nicht möglich', 5000);
  uebungDlg({ einheit: unitReady(), tablets: uebTablets, start: startUebung });
});
// alle: mit der Einheit, tablets: davon nur diese (null = alle)
async function startUebung(sc, fz, alle, tablets = null) {
  const run = alle && await runningUnit();
  if (run && !run.ueb) return toast('Es läuft ein echter Einsatz – eine Übung ist gerade nicht möglich', 5000);
  if (run && !await confirmDlg(`„${run.title}“ läuft noch. Beenden und die neue Übung starten?`, 'Neue Übung starten')) return;
  const e = createEinsatz({ title: uebTitel(sc.name), ort: `${sc.strasse}, ${sc.ort}`, stichwort: sc.stichwort, level: newLevel() });
  applyFax(e, alarmVon(sc, fz), 'Übungsalarm');
  einrichten(e, sc, fz); saveEinsatz(e);
  if (S.e) return deleteEinsatz(e.id);   // in der Zwischenzeit kam ein Einsatz herein
  openEinsatz(e.id, true);
  if (alle && !await startForUnit(S.e, tablets)) {
    if (S.e?.id === e.id) { delete S.e.sync; syncDisconnect(); showHome(); }
    deleteEinsatz(e.id);
    toast('Die Übung wurde nicht für die Einheit gestartet', 5000);
  }
}
$('#uebBar').addEventListener('click', async ev => {
  if (!ev.target.closest('[data-ueb-end]')) return;
  if (S.e.sync?.room) return endForAll();
  const id = S.e.id;
  if (!await confirmDlg('Übung beenden?', 'Beenden') || S.e?.id !== id) return;
  closeCurrent(); showHome();
});
$('#einsatzList').addEventListener('click', einsatzTipp);
async function einsatzTipp(e) {
  if (e.target.closest('[data-act=frueher]')) return frueherDlg();
  if (e.target.closest('[data-act=delueb]')) {
    const ids = listEinsaetze().filter(x => x.ueb).map(x => x.id);
    if (await confirmDlg(`${ids.length === 1 ? 'Die Übung' : `Alle ${ids.length} Übungen`} mit Fotos und Tagebuch von diesem Tablet löschen?`, 'Löschen', true)) deleteUebungen(ids);
    return;
  }
  const li = e.target.closest('[data-id]'); if (!li) return;
  const id = li.dataset.id;
  if (e.target.closest('[data-act=more]')) {
    const ein = loadEinsatz(id);
    const sh = sheet({ title: ein.title, body: `<div class="list">
      <button class="list-btn" data-a="open">Öffnen</button>
      <button class="list-btn" data-a="export">${sichernText(ein)}</button>
      <button class="list-btn danger" data-a="del">Löschen</button></div>` });
    sh.body.addEventListener('click', async ev => {
      const a = ev.target.closest('[data-a]')?.dataset.a; if (!a) return;
      sh.close();
      if (a === 'open') openEinsatz(id);
      if (a === 'export') sichern(ein);
      if (a === 'del' && await confirmDlg(`„${ein.title}“ endgültig löschen?`, 'Löschen', true)) { if (ein.ueb) deleteUebungen([id]); else { deleteEinsatz(id); deleteSnaps(id); showHome(); } }
    });
    return;
  }
  openEinsatz(id);
}

$('#newBtn').addEventListener('click', async () => {
  let fax = null;
  const mode = await beforeNew();
  if (!mode || mode === 'join') return;
  const now = new Date();
  const body = `<form class="form">
    <label>Einsatz / Stichwort<input class="input" name="title" placeholder="z. B. B3 Wohnungsbrand" autocomplete="off"></label>
    <label>Einsatzort<input class="input" name="ort" placeholder="Straße, Ort" autocomplete="off"></label>
    <div class="fax-box">
      <div class="row"><label class="btn fax-cam">📷 Alarmfax fotografieren<input type="file" accept="image/*" capture="environment" hidden data-a="faxcam"></label><label class="btn fax-pick">🖼 Bild / Screenshot wählen<input type="file" accept="image/*" hidden data-a="faxpick"></label><span class="hint fax-st">Wird auf dem iPad gelesen (offline), Foto wird nicht gespeichert.</span></div>
      <dl class="fax-res" hidden></dl>
      <details class="fax-raw" hidden><summary class="hint">Erkannten Text anzeigen</summary><pre></pre></details>
      <details><summary class="hint">Faxtext stattdessen einfügen</summary>
        <textarea class="input" name="fax" rows="4" placeholder="Faxtext einfügen…" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"></textarea>
        <button type="button" class="btn small" data-a="fax">Daten übernehmen</button></details></div>
    <div class="lv-pick"><span class="lv-pick-t">Umfang</span><div class="seg-row">${Object.entries(LEVELS).map(([k, l]) => `<label class="seg-btn${k === newLevel() ? ' on' : ''}"><input type="radio" name="level" value="${k}" ${k === newLevel() ? 'checked' : ''}>${lvBars(k)} ${l.name}</label>`).join('')}</div>
      <div class="hint lv-sub">${LEVELS[newLevel()].sub}. Weitere Module kannst du jederzeit im Einsatz zuschalten.</div></div>
    ${mode === 'new' ? `<div class="lv-pick"><span class="lv-pick-t">Einsatzart</span><div class="seg-row"><label class="seg-btn on"><input type="radio" name="art" value="einzel" checked>Einzeleinsatz</label><label class="seg-btn"><input type="radio" name="art" value="afs">AFS-Lage (viele Einsatzstellen)</label></div>
      <div class="hint">AFS-Lage: Abschnittsführungsstelle verteilt Einsatzstellen an Fahrzeuge (Unwetter, Hochwasser). Fahrzeuge sehen nur ihre Aufträge.</div></div>` : ''}
    <div class="hint">Angelegt am ${fmtDateTime(now)}${mode === 'new' ? ' · wird für alle Tablets der Einheit gestartet, dieses Tablet ist Host' : ''}</div></form>`;
  sheet({
    title: 'Neuer Einsatz', body,
    onOpen: api => {
      const st = api.body.querySelector('.fax-st'), fm = api.body.querySelector('form');
      warmUpFax();
      fm.addEventListener('change', ev => {
        if (ev.target.name === 'art') fm.querySelectorAll('[name=art]').forEach(i => i.closest('.seg-btn').classList.toggle('on', i.checked));
        if (ev.target.name !== 'level') return;
        fm.querySelectorAll('.lv-pick .seg-btn').forEach(l => l.classList.toggle('on', l.querySelector('input').checked));
        fm.querySelector('.lv-sub').textContent = LEVELS[ev.target.value].sub + '. Weitere Module kannst du jederzeit im Einsatz zuschalten.';
      });
      const use = (r, how, text = '') => {
        const raw = api.body.querySelector('.fax-raw'); raw.hidden = !text; raw.querySelector('pre').textContent = text;
        if (r?._unreadable) { fax = null; st.textContent = how === 'foto' ? 'Fax nicht sicher lesbar – nichts übernommen. Bitte erneut fotografieren: Fax flach hinlegen, gerade von oben, formatfüllend, gut ausgeleuchtet, scharf (kurz antippen zum Fokussieren).' : 'Text nicht lesbar – nichts übernommen.'; return; }
        const n = r ? Object.values(r).filter(Boolean).length : 0;
        if (n < 2) { st.textContent = how === 'foto' ? 'Fax nicht lesbar – bitte gerade, formatfüllend und ohne Schatten fotografieren.' : 'Nichts erkannt – bitte prüfen.'; return; }
        fax = r;
        const sw = String(r.schlagwort || '').replace(/^#?[A-Z]{1,3}\d{3,5}#/, '').replace(/#/g, ' ').trim();
        fm.elements.title.value = [r.stichwort, sw].filter(Boolean).join(' – ') || fm.elements.title.value;
        fm.elements.ort.value = [r.strasse, r.ort].filter(Boolean).join(', ') || fm.elements.ort.value;
        const rows = [['Einsatz-Nr.', r.nr], ['Schlagwort', sw], ['Objekt', r.objekt], ['Koordinaten', r.koord ? `${r.koord.lat.toFixed(5)}, ${r.koord.lng.toFixed(5)} (${r.koord.src})` : r.koordText ? r.koordText + ' – nicht lesbar' : ''], ['Prio', r.prio], ['Mitteiler', r.mitteiler], ['Einsatzmittel', r.einsatzmittel], ['Bemerkung', r.bemerkung]].filter(x => x[1]);
        const dl = api.body.querySelector('.fax-res'); dl.hidden = false;
        dl.innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('');
        st.textContent = `${n} Angaben erkannt – bitte kurz prüfen`;
        // Adresse nicht lesbar, aber Koordinaten: Adresse dazu nachschlagen (nur online)
        if (r.koord && !(r.strasse || r.ort) && navigator.onLine !== false) {
          st.textContent += ' · Adresse wird aus den Koordinaten gesucht…';
          fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&accept-language=de&lat=${r.koord.lat.toFixed(5)}&lon=${r.koord.lng.toFixed(5)}`).then(x => x.json()).then(g => {
            const a = g?.address || {}, str = [a.road, a.house_number].filter(Boolean).join(' '), ort = [a.postcode, a.village || a.town || a.city || a.municipality].filter(Boolean).join(' ');
            if (!fm.elements.ort.value.trim() && (str || ort)) fm.elements.ort.value = [str, ort].filter(Boolean).join(', ');
            st.textContent = `${n} Angaben erkannt – Einsatzort aus Koordinaten ergänzt, bitte prüfen`;
          }).catch(() => { st.textContent = `${n} Angaben erkannt – Einsatzort bitte eintragen`; });
        } else if (!(r.strasse || r.ort)) st.textContent = `${n} Angaben erkannt – Einsatzort nicht lesbar, bitte eintragen`;
      };
      api.body.querySelectorAll('[data-a=faxcam],[data-a=faxpick]').forEach(inp => inp.addEventListener('change', async ev => {
        const file = ev.target.files[0]; ev.target.value = ''; if (!file) return;
        st.textContent = 'Fax wird gelesen…';
        try {
          const text = await readFaxImage(file, m => { if (m.status === 'recognizing text') st.textContent = m.retry ? `Schwer lesbar – weiterer Versuch (gedreht/weicher)… ${Math.round(m.progress * 100)} %` : `Fax wird gelesen… ${Math.round(m.progress * 100)} %`; else if (/load/.test(m.status)) st.textContent = 'Texterkennung wird vorbereitet…'; });
          use(bestFax(text), 'foto', text);
        } catch (err) { st.textContent = 'Texterkennung fehlgeschlagen: ' + err.message; }
      }));
      api.body.querySelector('[data-a=fax]').addEventListener('click', () => {
        const ta = api.body.querySelector('[name=fax]'); if (!ta.value.trim()) return;
        use(bestFax(ta.value), 'text'); ta.value = '';
      });
    },
    buttons: [
      { label: 'Abbrechen' },
      { label: 'Anlegen', cls: 'primary', onClick: api => {
        const f = new FormData(api.body.querySelector('form'));
        const title = f.get('title').trim();
        const level = LEVELS[f.get('level')] ? f.get('level') : newLevel();
        prefs.level = level; savePrefs();
        const e = createEinsatz({ title: title || 'Einsatz ' + now.toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' }), ort: f.get('ort').trim(), stichwort: fax?.stichwort || '', level });
        if (fax) applyFax(e, fax);
        if (mode === 'new' && f.get('art') === 'afs') { e.afs = true; e.level = 'gross'; e.jobs = []; e.lastMode = 'afs'; saveEinsatz(e); }
        openEinsatz(e.id, true);
        if (mode === 'new') startForUnit(S.e);
      } },
    ],
  });
});

// Demo-Karte (nur im Prototyp vorhanden)
fetch('demo/karte.jpg', { method: 'HEAD' }).then(r => {
  if (!r.ok) return;
  const b = document.createElement('button');
  b.className = 'btn'; b.textContent = 'Demo: Taufkirchen';
  $('.home-foot').prepend(b);
  b.onclick = async () => {
    const blob = await (await fetch('demo/karte.jpg')).blob();
    const src = await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(blob); });
    const e = createEinsatz({ title: 'Demo – Taufkirchen (Vils)', ort: 'Hierlhof, 84416 Taufkirchen (Vils)' });
    const c = [48.3445, 12.1300], dLat = 230 / 111320 / 2, dLng = 140 / 74000 / 2;
    e.map.base = 'none';
    e.map.image = { src, w: 985, h: 1620, bounds: [[c[0] - dLat, c[1] - dLng], [c[0] + dLat, c[1] + dLng]], opacity: 1, name: 'Demo' };
    saveEinsatz(e);
    openEinsatz(e.id);
  };
}).catch(() => {});

$('#plansBtn').addEventListener('click', () => planLibDlg());
$('#fsBtn').addEventListener('click', () => {
  if (window.__lkLegacy) return toast('Die Förderstrecke läuft auf diesem Gerät nicht. Bitte am iPad oder Handy öffnen.', 5000);
  try { window.sessionStorage.setItem('lk:vonFA', '1'); } catch {}   // dort erscheint dann der Rückweg
  location.href = 'foerderstrecke/';
});
function openBerichte(doc, archiv) {
  if (window.__lkLegacy) return toast('Die Berichtsverwaltung läuft auf diesem Gerät nicht. Bitte am iPad oder PC öffnen.', 5000);
  if (S.e) persist();
  location.href = 'berichte/' + (doc ? '#e=' + encodeURIComponent(doc) + (archiv ? '&archiv=1' : '') : '');
}
$('#brBtn').addEventListener('click', () => openBerichte());
// Rettungskarten: Web-Anwendung von Euro NCAP in eigenem Fenster. Sie kennt keine Adressen für einzelne Fahrzeuge; Karten nicht übernehmen (Urheberrecht).
$('#rkBtn').addEventListener('click', () => {
  if (navigator.onLine === false) return toast('Kein Netz. Bitte die App „Euro Rescue“ auf dem Gerät öffnen, falls installiert.', 5000);
  window.open('https://rescue.euroncap.com/', '_blank', 'noopener');
});
// Gefahrgut: Die App „Gefahrgut-Helfer“ hat weder Web-Version noch bekannte Startadresse, deshalb führt die Kachel zu ihrer Seite im Store (dort „Öffnen“).
$('#ggBtn').addEventListener('click', () => {
  if (navigator.onLine === false) return toast('Kein Netz. Bitte die App „Gefahrgut-Helfer“ direkt auf dem Gerät öffnen, sie funktioniert auch ohne Netz.', 6000);
  openLink(/Android/i.test(navigator.userAgent) ? 'https://play.google.com/store/apps/details?id=es.palmer.dangerousgoods' : 'https://apps.apple.com/de/app/id1323804036');
});
$('#fcBtn').addEventListener('click', () => {
  if (window.__lkLegacy) return toast('Der Flugcheck läuft auf diesem Gerät nicht. Bitte am iPad oder Handy öffnen.', 5000);
  location.href = 'flugcheck/';
});
initPreview();
initHomeInfo();
initSaver();
window.addEventListener('lk:plans', () => renderMenu());
$('#joinBtn').addEventListener('click', () => loginDlg());   // Name + Passwort, darin auch „Einladungslink einfügen“
$('#syncBadge').addEventListener('click', () => unitDlg());
$('#importFile').addEventListener('change', async e => {
  const file = e.target.files[0]; e.target.value = '';
  if (!file) return;
  try {
    if (await ARCHIV.istDatei(file)) return await archivOeffnen(file);
    const raw = JSON.parse(await file.text()), snaps = raw?.snaps;
    if (raw) delete raw.snaps;
    const obj = importEinsatz(raw);
    await importSnaps(obj.id, snaps).catch(() => {});
    toast('Importiert: ' + obj.title + (snaps?.length ? ` (mit ${snaps.length} Aufzeichnungen)` : '')); if (document.body.dataset.screen === 'editor') persist(); showHome();
  }
  catch (err) { toast('Import fehlgeschlagen: ' + err.message, 4000); }
});

// Offener Einsatz: Lage-Datei zum Weiterarbeiten. Abgeschlossener: Archivdatei mit Fotos und Protokollen (Berichtsverwaltung).
// Ohne Anmeldung als Führungskraft oder auf alten Browsern gibt es nur die Lage-Datei
const mitArchiv = e => !!e.closed && DOKU.darf() && !window.__lkLegacy;
const sichernText = e => (ARCHIV.istLage(e) ? 'Archiv in „Berichte“ öffnen' : mitArchiv(e) ? 'Archivdatei erstellen (mit Fotos und Protokollen)…' : 'Lage als Datei sichern / teilen (.lagekarte)');
async function sichern(e) {
  if (ARCHIV.istLage(e)) return openBerichte(ARCHIV.VOR + ARCHIV.docVon(e));
  if (!mitArchiv(e)) return exportJSON(e);
  if (navigator.onLine === false) return toast('Für die Archivdatei braucht es Internet, die Fotos liegen auf dem Server', 5000);
  let doc;
  try { doc = await DOKU.docZuLage(e); } catch (err) { return toast('Server nicht erreichbar: ' + sbError(err), 6000); }
  if (doc) return openBerichte(doc, true);
  if (await confirmDlg('Zu diesem Einsatz liegt auf dem Server keine Doku. Nur die Lage dieses Tablets als Datei sichern (ohne Fotos, nicht verschlüsselt)?', 'Lage sichern')) exportJSON(e);
}
// Archivdatei: auf dieses Gerät übernehmen und in der Berichtsverwaltung zeigen
async function archivOeffnen(file) {
  if (window.__lkLegacy) return toast('Archivdateien lassen sich auf diesem Gerät nicht öffnen. Bitte am iPad oder PC öffnen.', 5000);
  if (!DOKU.darf()) return toast('Archivdateien öffnen nur Admins und Führungskräfte. Bitte zuerst anmelden.', 5000);
  toast('Archivdatei wird geöffnet…', 60000);
  const id = await ARCHIV.importieren(file, falsch => promptDlg(falsch ? 'Archivpasswort falsch, bitte noch einmal' : 'Archivpasswort eingeben', '', 'Passwort beim Erstellen der Datei'));
  if (id) openBerichte(id); else toast('Abgebrochen');
}
async function exportJSON(e) {
  const snaps = await exportSnaps(e.id);
  const blob = new Blob([JSON.stringify(snaps.length ? { ...e, snaps } : e)], { type: 'application/json' });
  shareOrDownload(blob, safeName(e.title) + '.lagekarte.json');
}

// ---------------------------------------------------------------- Editor
function openEinsatz(id, fresh = false) {
  const e = loadEinsatz(id); if (!e) return toast('Einsatz nicht gefunden');
  setCurrent(e);
  if (!ARCHIV.istLage(e)) einsatzOpened(e.id);   // Fünftonfolge beim ersten Öffnen eines neuen Einsatzes
  document.body.dataset.screen = 'editor';
  $('#eTitle').textContent = e.title;
  uebBalken(uebHost());
  applyLevel();
  // Nur Doku: gleich in die Dokumentation, sonst Übersicht
  setMode(e.afs ? 'afs' : lvOf(e) === 'doku' && !ARCHIV.istLage(e) ? 'doku' : 'menu');
  syncConnect(S.e);
  document.body.classList.toggle('afs', !!e.afs);
  if (e.afs) AFS.startAfs(e);
  startRecording();
  unitTrack(); unitRender();
  autoSearch = !!e.ort;   // ohne Kartenausschnitt: beim Öffnen der Karte Einsatzort anfahren
}

// Beenden kann eine gemeinsame Übung nur ihr Host, eine eigene jedes Tablet
const uebHost = () => !S.e?.sync?.room || isHost();
function setMode(m) {
  if (m === 'doku' && S.e && ARCHIV.istLage(S.e)) return openBerichte(ARCHIV.VOR + ARCHIV.docVon(S.e));   // Doku eines Archivs steht dort
  // Bereich gehört zu einer höheren Stufe (z. B. Aufzeichnung ansehen → Präsentation): Stufe automatisch erweitern
  if (S.e && !allowed(m) && !locked()) { setLevel(MODE_LV[m] === 2 ? 'karte' : 'gross', false); toast(`Umfang erweitert: ${LEVELS[lvOf(S.e)].name}`); }
  if (m !== 'present') { S.view = null; presVerlassen(); }
  if (m === 'map' || m === 'floor') lastMapSub = m;
  document.body.dataset.mode = m;
  // Grundriss ist eine Unterfunktion der Lagekarte
  $$('#modeSeg button').forEach(b => b.classList.toggle('on', b.dataset.mode === m || (m === 'floor' && b.dataset.mode === 'map')));
  $$('#subSeg button').forEach(b => b.classList.toggle('on', b.dataset.mode === m));
  if (S.e) { S.e.lastMode = m; }
  if (m === 'menu') renderMenu();
  else if (m === 'map') {
    // Neuer Einsatz mit Adresse: beim ersten Öffnen der Karte gleich die Suche anbieten
    const ask = autoSearch && !S.e?.map.center && !S.e?.ziel;
    openMap();
    // automatisch zum Einsatzort springen; nur wenn nichts gefunden wird, die Suche öffnen
    if (ask) locateEinsatz(S.e.ort).then(ok => { if (!ok && document.body.dataset.mode === 'map') $('#mapCtl [data-act=search]')?.click(); });
    autoSearch = false;
  }
  else if (m === 'floor') openFloor();
  else if (m === 'forces') renderForces();
  else if (m === 'afs') renderAfsView();
  else if (m === 'afsdone') { AFS.renderAfsDone(); AFS.wireAfs(geocode); }
  else if (m === 'radio') renderRadio();
  else if (m === 'doku') openDoku();
  else if (m === 'weather') { renderWeather(); if (Date.now() - (S.e?.weather?.t || 0) > 10 * 60e3) refreshWeather(false); }
  else { openMap(); openFloor(); renderPresent(); if (S.e?.afs && Date.now() - (S.e.weather?.t || 0) > 10 * 60e3) refreshWeather(false); }
}

// ---------------------------------------------------------------- Alarmfax beim Einsatzstart
// beide Leser probieren (Leitstellen-Layout und Doku-Leser), den mit mehr Treffern nehmen
function bestFax(text) {
  // Offensichtlicher Lesefehler-Müll: lieber nichts eintragen als falsche Daten
  if (!faxReadable(faxQuality(text))) return { _unreadable: true };
  const r = bestFaxRaw(text);
  for (const k of ['stichwort', 'schlagwort', 'strasse', 'ort', 'objekt', 'mitteiler', 'einsatzmittel', 'nr']) if (!fieldOk(r[k])) r[k] = '';
  return r;
}
const bestFaxRaw = text => mergeFax(parseAlarmFax(text), window.parseFax ? window.parseFax(text) : {});
// Vollständige Faxdaten (inkl. Mitteiler) nur im Arbeitsspeicher, bis die Doku sie verschlüsselt übernimmt
let pendingFax = null;
function applyFax(e, r, src = 'Alarmfax') {
  pendingFax = { id: e.id, data: r };
  e.alarm = { prio: r.prio || '', nr: r.nr || '', schlagwort: r.schlagwort || '', stichwort: r.stichwort || '', strasse: r.strasse || '', ort: r.ort || '', objekt: r.objekt || '', einsatzmittel: r.einsatzmittel || '', ...(r.zust ? { zust: r.zust } : {}), alarm: fmtDateTime(e.created) };
  // Koordinaten aus dem Fax: Karte gleich auf den Einsatzort stellen (keine Adresssuche nötig)
  if (r.koord) { e.alarm.koord = r.koordText || ''; e.map.center = [+r.koord.lat.toFixed(6), +r.koord.lng.toFixed(6)]; e.map.zoom = 18; e.ziel = [...e.map.center]; preloadHyd(e.ziel); }
  // Zusammenarbeitsfunkgruppe (z. B. „TMO BR_ED / KW = 1964 …“) → Funkskizze, nicht auf die Lagekarte
  if (r.funk) { e.el ||= {}; e.el.za ||= String(r.funk).replace(/\s*\/\s*KW\s*=\s*/i, ' · KW ').replace(/\s+/g, ' ').trim(); }
  // Alarmierte Einsatzmittel landen als „Anfahrt“ im Pool der Funkskizze
  e.forces ||= [];
  for (const name of String(r.einsatzmittel || '').split(/\s*,\s*/).filter(Boolean)) {
    const v = vehFromCall(name), pr = v.org !== 'rd' && personRole(name);   // Führungskräfte (KBM, Kater …) als Person, nicht als Fahrzeug
    e.forces.push({ id: uid(), t: Date.now(), name, ...v, status: 'anfahrt', sec: null, funk: '', auftrag: '', ...(pr ? personFields(pr) : {}) });
  }
  e.log.push({ id: uid(), t: Date.now(), text: `${src} übernommen${r.nr ? ' – Einsatz-Nr. ' + r.nr : ''}${e.forces.length ? ` · ${e.forces.length} Einsatzmittel` : ''}` });
  saveEinsatz(e);
}

// ---------------------------------------------------------------- FE2-Alarm (Alamos) → Einsatz
// auto: vom Tablet selbst ausgelöst (Alarm schon abgeholt); sonst per Knopf, claim() holt den Alarm erst nach der Rückfrage ab
async function alarmEinsatz(r0, at, auto, claim) {
  const mode = await beforeNew(true);
  if (!mode || mode === 'join') return false;
  if (claim && !await claim()) { toast('Dieser Alarm wurde schon von einem anderen Tablet übernommen', 4000); return false; }
  const r = { ...r0 }; delete r._text;
  // kompletter Alarmtext übergeben: wie ein Fax lesen und fehlende Angaben ergänzen
  if (r0._text) { const t = bestFax(r0._text); if (!t._unreadable) for (const [k, v] of Object.entries(t)) if (v && !r[k]) r[k] = v; }
  const t0 = new Date(at || Date.now());
  const e = createEinsatz({ title: alarmTitle(r) || 'FE2-Alarm ' + t0.toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' }), ort: [r.strasse, r.ort].filter(Boolean).join(', '), stichwort: r.stichwort || '', level: newLevel() });
  e.created = Math.min(e.created, t0.getTime());
  try { applyFax(e, r, 'FE2-Alarm'); }
  catch (err) { deleteEinsatz(e.id); throw err; }   // Speicher voll: nichts Halbes stehen lassen, der Alarm geht an die anderen Tablets zurück
  if (S.e?.ueb) closeDialogs();
  if (S.e) showHome();
  openEinsatz(e.id, true);
  if (mode === 'new') await startForUnit(S.e);
  if (auto) toast(`FE2-Alarm übernommen: ${e.title}`, 6000);
  return true;
}

// ---------------------------------------------------------------- Lagebericht (für das Einsatztagebuch der Doku)
async function toJpegData(blob, max = 2400) {
  if (!blob) return null;
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const k = Math.min(1, max / Math.max(img.width, img.height)), cv = document.createElement('canvas');
    cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
    const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(img, 0, 0, cv.width, cv.height);
    return { data: cv.toDataURL('image/jpeg', 0.82), w: cv.width, h: cv.height };
  } finally { URL.revokeObjectURL(url); }
}
async function buildReport() {
  const e = S.e; if (!e) return null;
  const pages = [];
  const add = async (title, p) => { try { const j = await toJpegData(await p); if (j) pages.push({ title, ...j }); } catch (err) { console.warn('Bericht', title, err); } };
  // Nur-Doku-Einsatz: leere Lagekarte/Grundriss nicht ins Tagebuch
  const slim = lvOf(e) === 'doku';
  if (!slim || e.map.objects.length || e.map.image) await add('Lagekarte', mapReportBlob());
  if (!slim || e.floors.some(f => (f.items || []).length || (f.walls || []).length)) await add('Grundriss', floorsReportBlob());
  if ((e.forces || []).length || (e.sections || []).length) await add('Funkskizze / Einsatzabschnitte', radioReportBlob());
  const secName = id => id === 'el' ? 'Einsatzleitung' : (e.sections || []).find(s => s.id === id)?.name || 'nicht zugeordnet';
  const t = forceTotals(e);
  const staerke = {
    rows: (e.forces || []).map(f => [forceLabel(f), secName(f.sec), STATUS[f.status]?.name || '', stText((f.staerke || [0, 0, 0]).map(z => +z || 0)), String(+f.pa || 0)]),
    total: `${stText(t.s)} · ${t.n} Einheiten vor Ort${t.pa ? ` · ${t.pa} PA-Träger` : ''}`,
  };
  const wx = e.weather, wetter = wx?.cur ? [['Stand', fmtDateTime(wx.obs || wx.t)], ['Wetter', weatherLine(wx)], ['Quelle', [wx.src, wx.station].filter(Boolean).join(', ')], ...(wx.alerts || []).map(a => ['Warnung', a.head || a.ev])].filter(x => x[1]) : [];
  // karte: vollständige Lagekarte für die Archivdatei, damit sie sich auch von einem Gerät erstellen lässt, das nicht dabei war
  const karte = ARCHIV.ohneAbgleich(e), klein = JSON.stringify(karte).length < 8e6;   // eine Datei darf auf dem Server höchstens 20 MB haben
  return { at: Date.now(), title: e.title, pages, staerke, wetter, ...(klein ? { karte: JSON.parse(JSON.stringify(karte)) } : {}) };
}

// ---------------------------------------------------------------- Dokumentation (Einsatzdoku, eingebettet)
function openDoku() {
  const v = $('#dokuView'); if (!S.e) return;
  let f = v.querySelector('iframe');
  if (f && f.dataset.e === S.e.id) return;
  v.innerHTML = '<iframe class="doku-frame" title="Einsatzdoku"></iframe>';
  f = v.querySelector('iframe'); f.dataset.e = S.e.id; f.src = 'doku/index.html#lk=' + S.e.id;
}

// Doku-Funktionen aus der Lagekarte heraus aufrufen (Einstellungen, Abschließen, ZIP).
// Die Doku meldet sich über Lagekarte.dokuReady(), sobald sie geladen ist.
let dokuWait = [];
async function withDoku(fn) {
  if (!S.e) return;
  setMode('doku');
  if (ARCHIV.istLage(S.e)) return;
  const get = () => $('#dokuView iframe')?.contentWindow?.EDEmbed;
  if (!get()) await new Promise(r => { dokuWait.push(r); setTimeout(r, 12000); });
  const ed = get();
  if (!ed) { toast('Die Dokumentation ist noch nicht bereit. Bitte gleich noch einmal versuchen.', 6000); return; }
  return fn(ed);
}
// „Einsatz abschließen“ läuft über die Doku: dort Abschlussdaten, Tagebuch-PDF (mit Lagekarte & Co.) und OneDrive-Upload
async function closeEinsatz() {
  const run = S.e?.afs ? AFS.jobCounts(S.e).run : 0;
  if (run && !await confirmDlg(`${run === 1 ? 'Eine Einsatzstelle ist' : `${run} Einsatzstellen sind`} noch in Arbeit. Kurzberichte, die nach dem Abschluss kommen, werden nicht mehr übernommen.`, 'Trotzdem abschließen', true)) return;
  withDoku(ed => ed.close());
}
async function onClosed(id) {
  if (!S.e || S.e.id !== id) return;
  if (!S.e.closed) {
    closeCurrent();
    if (S.e.sync?.room) noteClosed(S.e.sync.room, S.e.closed);   // gemeinsamer Einsatz: gilt für alle Tablets, auch wenn schon ein anderer läuft
    capture(true).catch(() => {});   // letzter Stand in die Aufzeichnungen
  }
  closedDlg(true);
}
// Anzeige und Werkzeuge umstellen, sobald der offene Einsatz abgeschlossen ist (hier oder auf einem anderen Tablet)
let lockId = null;
function applyLock() {
  const on = locked(), id = on ? S.e.id : null;
  document.body.classList.toggle('zu', on);
  if (id === lockId) return;
  const war = lockId; lockId = id;
  if (!on) { if (S.e?.afs && S.e.id === war) AFS.startAfs(S.e); return; }   // wieder geöffnet
  $('#zuBar').textContent = `Abgeschlossen am ${fmtDateTime(S.e.closed)} – nur noch ansehen`;
  AFS.stopAfs();
  window.dispatchEvent(new Event('lk:zu'));
}
onChange(applyLock);
async function reopen() {
  const id = S.e.id, alle = S.e.sync?.room && await runsForAll(S.e);
  if (!await confirmDlg(`Einsatz wieder öffnen? ${alle ? 'Alle Tablets können dann wieder Änderungen eintragen.' : S.e.sync?.room ? 'Er wurde schon für alle Tablets beendet und lässt sich deshalb nur noch auf diesem Tablet bearbeiten.' : 'Danach lässt er sich wieder bearbeiten.'} Beim nächsten Abschließen wird neu unterschrieben.`, 'Wieder öffnen', true)) return;
  if (S.e?.id !== id || !locked() || !canReopen()) return;
  if (alle) noteClosed(S.e.sync.room, 0);
  else if (S.e.sync) { syncDisconnect(); delete S.e.sync; }   // auf dem Server ist er gelöscht und soll dort nicht wieder entstehen
  reopenCurrent(`Einsatz wieder geöffnet (${reopenName()})`);
  toast('Der Einsatz ist wieder geöffnet', 4000);
}
function closedDlg(fresh = false) {
  if (ARCHIV.istLage(S.e)) {
    sheet({ title: 'Archiv', body: `<p>Abgeschlossen am ${fmtDateTime(S.e.closed)}. Diese Lagekarte stammt aus einer Archivdatei, ist nur lesbar und liegt nur auf diesem Gerät. Fotos, Protokolle und Berichte stehen in „Berichte“.</p>`, buttons: [{ label: 'Schließen' }, { label: 'In „Berichte“ öffnen', cls: 'primary', onClick: () => sichern(S.e) }] });
    return;
  }
  const forAll = unitReady() && isHost();
  const sh = sheet({ title: fresh ? 'Einsatz abgeschlossen' : 'Abgeschlossener Einsatz', body: `
    <div class="hint">${fresh ? 'Das Einsatztagebuch mit Lagekarte, Grundriss, Funkskizze, Stärkemeldung und Wetter ist erstellt. Ist OneDrive eingerichtet, lädt die Doku den Einsatzordner automatisch hoch.' : `Abgeschlossen am ${fmtDateTime(S.e.closed)}.`} Zusätzlich kannst du die Daten hier aufs Gerät speichern:</div>
    <div class="list">
      <button class="list-btn" data-a="zip">Einsatzordner als ZIP speichern (Tagebuch-PDF, Fotos, Protokolle)</button>
      <button class="list-btn" data-a="json">${sichernText(S.e)}</button>
      ${forAll ? '<button class="list-btn danger" data-a="end">Einsatz für alle Tablets beenden</button>' : ''}
      ${canReopen() ? '<button class="list-btn" data-a="auf">Einsatz wieder öffnen…</button>' : ''}
    </div>${canReopen() ? '' : '<div class="hint">Versehentlich abgeschlossen? Ein Admin kann den Einsatz auf seinem Tablet wieder öffnen.</div>'}`, buttons: [{ label: 'Fertig', cls: 'primary' }] });
  sh.body.addEventListener('click', ev => {
    const a = ev.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'zip') withDoku(ed => ed.zip());
    if (a === 'json') sichern(S.e);
    if (a === 'end') { sh.close(); endForAll(); }
    if (a === 'auf') { sh.close(); reopen(); }
  });
}

// ---------------------------------------------------------------- Stufen (Umfang des Einsatzes)
// Kleine Lagen: nur Doku oder Lagekarte. Bei Bedarf hochstufen – Daten bleiben immer erhalten,
// beim Zurückstufen werden die Bereiche nur ausgeblendet. Alte Einsätze ohne Stufe = „Große Lage“.
const LEVELS = {
  doku: { n: 1, name: 'Doku', sub: 'Nur Dokumentation: Fotos, Einsatztagebuch, Messprotokoll' },
  karte: { n: 2, name: 'Lagekarte', sub: 'Lagekarte mit Grundriss, Feuerwehrplänen und Doku' },
  gross: { n: 3, name: 'Große Lage', sub: 'Alles: zusätzlich Kräfte, Funkskizze, Wetter und Präsentation' },
};
const MODE_LV = { afs: 1, afsdone: 1, menu: 1, doku: 1, map: 2, floor: 2, forces: 3, radio: 3, weather: 3, present: 3 };
function lvOf(e) { return LEVELS[e?.level] ? e.level : 'gross'; }
function newLevel() { return LEVELS[prefs.level] ? prefs.level : 'karte'; }
const allowed = m => (MODE_LV[m] || 1) <= LEVELS[lvOf(S.e)].n;
const lvBars = k => `<span class="lv-bars">${[1, 2, 3].map(i => `<i class="${i <= LEVELS[k].n ? 'on' : ''}"></i>`).join('')}</span>`;

function applyLevel() {
  if (!S.e) return;
  const lv = lvOf(S.e);
  document.body.dataset.level = lv;
  $('#levelBtn').innerHTML = `${lvBars(lv)}<span>${LEVELS[lv].name}</span>${lv !== 'gross' ? '<b>+</b>' : ''}`;
  $('#levelBtn').title = lv === 'gross' ? 'Umfang ändern' : 'Weitere Module zuschalten';
  const md = document.body.dataset.mode;
  if (document.body.dataset.screen === 'editor' && md && !allowed(md)) setMode(lv === 'doku' ? 'doku' : 'menu');
}
function setLevel(lv, go = true) {
  if (!S.e || !LEVELS[lv] || lvOf(S.e) === lv || refuse()) return;
  const up = LEVELS[lv].n > LEVELS[lvOf(S.e)].n;
  commit(x => { x.level = lv; x.log.push({ id: uid(), t: Date.now(), text: `${up ? 'Lage erweitert' : 'Umfang reduziert'}: ${LEVELS[lv].name}` }); });
  applyLevel();
  if (go) setMode(lv === 'doku' ? 'doku' : 'menu');
}
function levelDlg() {
  if (!S.e || refuse()) return;
  const cur = lvOf(S.e);
  const sh = sheet({ title: 'Umfang des Einsatzes', body: `
    <div class="hint">Für kleine Einsätze reicht oft die Doku oder die Lagekarte. Bei größeren Lagen schaltest du weitere Module dazu. Es geht nichts verloren: beim Zurückstufen werden Bereiche nur ausgeblendet.</div>
    <div class="list lv-list">${Object.entries(LEVELS).map(([k, l]) => `<button class="list-btn lv-opt${k === cur ? ' on' : ''}" data-lv="${k}">${lvBars(k)}<span><b>Stufe ${l.n}: ${l.name}</b><small>${l.sub}</small></span>${k === cur ? '<em>aktuell</em>' : ''}</button>`).join('')}</div>
    ${unitReady() ? '<div class="hint">Die Stufe gilt für alle verbundenen Tablets dieses Einsatzes.</div>' : ''}` });
  sh.body.addEventListener('click', ev => {
    const k = ev.target.closest('[data-lv]')?.dataset.lv; if (!k) return;
    sh.close(); setLevel(k);
  });
}
$('#levelBtn').addEventListener('click', levelDlg);

// ---------------------------------------------------------------- Startmenü (Kacheln)
let autoSearch = false, lastMapSub = 'map';
const TI = d => `<svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const TILE_ICONS = {
  afs: TI('<path d="M4 21V4h11l-1 4 1 4H6"/><circle cx="17" cy="17" r="3"/><path d="M17 14v-2M17 22v-2M14 17h-2M22 17h-2"/>'),
  map: TI('<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z"/><path d="M9 4v14M15 6v14"/>'),
  floor: TI('<rect x="3" y="4" width="18" height="16"/><path d="M3 12h9v8M12 4v4"/>'),
  forces: TI('<rect x="2" y="7" width="15" height="9" rx="1"/><path d="M17 10h3l2 3v3h-5"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="17.5" cy="17.5" r="1.8"/>'),
  radio: TI('<rect x="9" y="3" width="6" height="5" rx="1"/><path d="M12 8v3M5 14v-3h14v3"/><rect x="2" y="14" width="6" height="5" rx="1"/><rect x="9" y="14" width="6" height="5" rx="1"/><rect x="16" y="14" width="6" height="5" rx="1"/>'),
  weather: TI('<path d="M3 8h11a3 3 0 1 0-3-3"/><path d="M3 12h16a3 3 0 1 1-3 3"/><path d="M3 16h8"/>'),
  doku: TI('<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5M8 13h8M8 17h5"/><circle cx="15.5" cy="16.5" r="0"/>'),
  present: TI('<rect x="2" y="4" width="20" height="13" rx="1"/><path d="M12 4v13M8 21h8M12 17v4"/>'),
  plans: TI('<path d="M4 3h11l5 5v13H4z"/><path d="M15 3v5h5"/><rect x="7" y="11" width="10" height="7"/><path d="M7 14h5v4"/>'),
  afsdone: TI('<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>'),
  log: TI('<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>'),
  rec: TI('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/>'),
};
function renderMenu() {
  if (!S.e || document.body.dataset.mode !== 'menu') return;
  const e = S.e, t = forceTotals(e);
  const rooms = e.floors.flatMap(f => f.items.filter(i => i.type === 'room'));
  const done = rooms.filter(r => (r.search?.n || 0) > 0).length;
  const veh = e.map.objects.filter(o => o.kind === 'symbol').length;
  const pool = poolCount(), last = e.log.reduce((a, l) => (l.m && (!a || l.t >= a.t) ? l : a), null);
  const start = e.created, dur = Math.max(0, Math.round((Date.now() - start) / 60000));
  const tiles = [
    ...(e.afs ? [['afs', 'Einsatzstellen', (() => { const c = AFS.jobCounts(e); return `${c.open} nicht bearbeitet · ${c.run} laufend · ${AFS.vehicles().length} Fahrzeuge`; })(), '#1b3360'],
      ['afsdone', 'Abgeschlossen', `${AFS.jobCounts(e).done} Einsätze mit Kurzbericht`, '#2e9e4f']] : []),
    ['map', 'Lagekarte', `${veh} Zeichen · Grundriss ${e.floors.length} Geschoss${e.floors.length === 1 ? '' : 'e'}${rooms.length ? `, ${done}/${rooms.length} Räume durchsucht` : ''}`, '#c8102e'],
    ['forces', 'Kräfte', e.afs ? `${AFS.crewTotal(e)} Einsatzkräfte · ${AFS.vehicles().length} Fahrzeuge` : t.all ? `Stärke ${stText(t.s)}${t.pa ? ` · PA ${t.pa}` : ''}` : 'Noch keine Einheiten', '#0a84ff'],
    ...(e.afs ? [] : [['radio', 'Funkskizze', `${(e.sections || []).length} Abschnitt${(e.sections || []).length === 1 ? '' : 'e'}${pool ? ` · ${pool} nicht verteilt` : ''}`, '#f5a623']]),
    ['weather', 'Wetter', e.weather?.cur ? `Wind ${windText(e.weather).replace(/ \(\d+°\)/, '').replace(/ \(Bft \d+\)/, '')}` : 'Wind, Temperatur, Warnungen', '#0057b8'],
    ['doku', 'Doku und Einsatztagebuch', last ? `${hhmm(last.t)} ${last.text}` : 'Einsatztagebuch, Fotos, Protokolle', '#5b21b6'],
    ['present', 'Präsentation', 'Alles auf einen Blick für den großen Bildschirm', '#34c759'],
    ['plans', 'Feuerwehrpläne', (() => { const n = nearPlans(e); return n.length ? `In der Nähe: ${n.map(p => p.name).join(', ')}` : `${allPlans().length} Objekt${allPlans().length === 1 ? '' : 'e'} – keiner in der Nähe`; })(), '#c2185b'],
  ];
  $('#menuView').innerHTML = `<div class="page menu-page">
    <div class="menu-head">
      <div><h2>${esc(e.title)}</h2><p>${esc([e.stichwort, e.ort].filter(Boolean).join(' · ') || 'Kein Einsatzort eingetragen')}</p>
      <p class="muted">angelegt ${fmtDateTime(start)} · seit ${dur >= 60 ? Math.floor(dur / 60) + ' h ' : ''}${dur % 60} min</p></div>
      <div class="menu-head-btns"><button class="btn" data-menu="nav">${ICON.nav} Navigation</button><button class="btn" data-menu="meta">Einsatzdaten</button>
      ${e.closed ? `<button class="btn" data-menu="closed">Abgeschlossen ${hhmm(e.closed)} · Export</button>` : (notHost() ? '' : '<button class="btn primary" data-menu="close">Einsatz abschließen</button>')}</div></div>
    <div class="tiles">${tiles.filter(([m]) => allowed(m === 'plans' ? 'map' : m)).map(([m, name, sub, c]) => `<button class="tile" ${m === 'plans' ? `data-menu="${m}"` : `data-go="${m}"`} style="--c:${c}"><span class="tile-ic">${TILE_ICONS[m]}</span><b>${name}</b><small>${esc(sub)}</small></button>`).join('')}</div>
    ${allowed('map') ? `<div class="tiles small">
      <button class="tile" data-menu="rec" style="--c:#6b7280"><span class="tile-ic">${TILE_ICONS.rec}</span><b>Aufzeichnungen</b><small>${prefs.recMin ? `automatisch alle ${prefs.recMin} min` : 'automatisch aus'}</small></button>
    </div>` : ''}
    ${lvOf(e) !== 'gross' && !e.closed ? `<button class="lv-more" data-menu="level">${lvBars(lvOf(e))}<span><b>Lage größer? Weitere Module zuschalten</b><small>${lvOf(e) === 'doku' ? 'Lagekarte mit Grundriss und Feuerwehrplänen, später Kräfte, Funkskizze, Wetter, Präsentation' : 'Kräfte, Funkskizze, Wetter und Präsentation'} – alle Daten bleiben erhalten</small></span><b class="lv-plus">+</b></button>` : ''}
    <p class="hint">Zwischen den Bereichen wechselst du jederzeit oben in der Leiste; das Kachel-Symbol ganz links bringt dich hierher zurück.</p></div>`;
}
$('#menuView').addEventListener('click', e => {
  const go = e.target.closest('[data-go]')?.dataset.go; if (go) return setMode(go);
  const a = e.target.closest('[data-menu]')?.dataset.menu;
  if (a === 'meta') editMeta();
  if (a === 'level') levelDlg();
  if (a === 'nav') navDlg();
  if (a === 'rec') recordDlg();
  if (a === 'plans') planLibDlg();
  if (a === 'close') closeEinsatz();
  if (a === 'closed') closedDlg();
});

// ---------------------------------------------------------------- Präsentation
const hhmm = t => new Date(t).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
function renderPresent() {
  if (document.body.dataset.mode !== 'present' || !S.e) return;
  const e = S.e, rows = timelineEntries('meldungen'), v = S.view;
  document.body.classList.toggle('viewing', !!v);
  const start = rows.length ? Math.min(e.created || Infinity, rows[0].t) : e.created;
  const dur = Math.max(0, Math.round((Date.now() - start) / 60000));
  $('#presBar').innerHTML = ''
    + (e.stichwort ? `<span class="pm">${esc(e.stichwort)}</span>` : '')
    + (e.ort ? `<span class="pm">${esc(e.ort)}</span>` : '')
    + (start ? `<span class="pm">seit ${hhmm(start)} (${dur >= 60 ? Math.floor(dur / 60) + ' h ' : ''}${dur % 60} min)</span>` : '')
    + (e.afs ? (() => { const c = AFS.jobCounts(e); return `<span class="pm">Einsatzstellen <b>${c.open + c.run}</b> offen · <b>${c.done}</b> abgeschlossen</span><span class="pm">Einsatzkräfte <b>${AFS.crewTotal(e)}</b></span>`; })() : '')
    + (e.afs ? '' : (() => { const t = forceTotals(e); return t.n ? `<span class="pm">Stärke <b>${stText(t.s)}</b>${t.pa ? ` · PA ${t.pa}` : ''}</span>` : ''; })())
    + (e.weather?.cur && !v ? `<span class="pm">Wind ${esc(windText(e.weather).replace(/ \(\d+°\)/, ''))}</span>` : '')
    + (v ? viewBar() : '<button class="btn small" data-rec="list">Aufzeichnungen</button>')
    + `<span class="pc">${hhmm(v ? v.t : Date.now())}</span>${PICK_BTN}`;
  if (e.afs) renderPresAfs(rows); else renderPresPanels(rows);
  const last = rows.slice(-5).reverse();
  $('#presLog').innerHTML = last.length ? `<h4>${v ? 'Meldungen bis ' + hhmm(v.t) : 'Letzte Meldungen'}</h4>` + last.map(r => `<div class="pr"><b>${hhmm(r.t)}</b><span>${esc(r.text)}</span></div>`).join('') : '';
}
setInterval(renderPresent, 20000);

// Tagebuch in der geöffneten Doku nachführen (eigene und von anderen Tablets abgeglichene Einträge)
let diaryT = null;
onChange(() => { clearTimeout(diaryT); diaryT = setTimeout(() => $('#dokuView iframe')?.contentWindow?.EDEmbed?.diary(), 300); });

// Großbild-Präsentation: Zusammenfassung aller Bereiche (für ca. 40-Zoll-Bildschirm, 16:9)
function renderPresPanels(rows) {
  const e = S.e, v = S.view, forces = ((v && v.forces) || e.forces || []).filter(f => f.status !== 'ab');
  const t = forceTotals(e), secs = sectionsOf(e);
  presLayout(e, v, forces, secs);
  const st = f => stText((f.staerke || [0, 0, 0]).map(z => +z || 0));
  const groups = [...secs.map(s => ({ name: s.name, color: s.color, funk: s.funk, units: forces.filter(f => f.sec === s.id) })),
    { name: 'Direkt Einsatzleitung', color: '#ffd500', units: forces.filter(f => f.sec === 'el') },
    { name: 'Alarmierte Mittel', color: '#8a8f98', units: forces.filter(f => !f.sec || (f.sec !== 'el' && !secs.some(s => s.id === f.sec))) }].filter(g => g.units.length);
  $('#presForces').innerHTML = `<h3>Kräfte</h3>
    <div class="pp-big"><b>${stText(t.s)}</b><span>${t.pa ? `PA ${t.pa} · ` : ''}${t.n} Einheit${t.n === 1 ? '' : 'en'} vor Ort</span></div>
    <div class="pp-scroll">${groups.map(g => `<div class="pp-sec" style="--c:${g.color}"><b>${esc(g.name)}</b>${g.funk ? `<span>📻 ${esc(g.funk)}</span>` : ''}</div>
      ${g.units.map(f => `<div class="pp-unit"><i style="background:${STATUS[f.status]?.color || '#888'}"></i><span>${esc(f.name || f.typ)}${f.name && f.typ ? ` <small>${esc(f.typ)}</small>` : ''}</span><em>${st(f)}</em></div>`).join('')}`).join('')
      || '<p class="muted">Noch keine Einheiten erfasst.</p>'}</div>`;
  const { svg } = radioSVG();
  $('#presRadio').innerHTML = `<h3>Funkskizze</h3><div class="pp-svg">${svg.replace(/ width="[\d.]+" height="[\d.]+"/, ' preserveAspectRatio="xMidYMid meet"')}</div>`;
  const wx = e.weather, c = wx?.cur;
  $('#presSide').innerHTML = `<h3>Wetter</h3>${c ? `<div class="pp-wx">${windArrow(86, c.wdir)}<div><b>${dirName(c.wdir)} ${c.wspd ?? '–'} km/h</b><span>Böen ${c.gust ?? '–'} km/h · Bft ${c.wspd != null ? [1, 6, 12, 20, 29, 39, 50, 62, 75, 89, 103, 118].findIndex(x => c.wspd < x) + 1 || 12 : '–'}</span>
      <span>${c.temp != null ? String(c.temp).replace('.', ',') + ' °C' : ''}${c.hum != null ? ' · ' + c.hum + ' %' : ''}${c.cond ? ' · ' + esc(c.cond) : ''}</span><small>Stand ${hhmm(wx.obs || wx.t)}</small></div></div>
      ${(wx.alerts || []).slice(0, 2).map(a => `<div class="pp-alert">${esc(a.head || a.ev)}</div>`).join('')}` : '<p class="muted">Noch keine Wetterdaten.</p>'}
    <h3>${v ? 'Meldungen bis ' + hhmm(v.t) : 'Letzte Meldungen'}</h3>
    <div class="pp-scroll">${rows.slice(-10).reverse().map(r => `<div class="pp-log"><b>${hhmm(r.t)}</b><span>${esc(r.text)}</span></div>`).join('')}</div>`;
}
// Leere Fenster ausblenden (kein Grundriss, keine Funkskizze, keine Kräfte) – die Lagekarte bekommt den Platz
let presKey = '';
function presLayout(e, v, forces, secs) {
  const floors = (v && v.floors) || e.floors || [];
  const hasFloor = floors.some(f => (f.walls || []).length || (f.items || []).length || (f.sketch || []).length || (f.openings || []).length) || Object.keys(e.floorBg || {}).length > 0;
  const hasRadio = secs.length > 0 || forces.some(f => f.sec === 'el');
  presGrid(['#mapView', hasFloor && '#floorView', hasRadio && '#presRadio', forces.length > 0 && '#presForces', '#presSide'].filter(Boolean), 5);
}
// da: Blöcke mit Inhalt, voll: Zahl der Blöcke, bei der die feste Aufteilung aus app.css gilt
function presGrid(da, voll) {
  const alle = ['#mapView', '#floorView', '#presRadio', '#presForces', '#presSide'];
  const sicht = presWahl(da), karte = sicht.includes('#mapView'), vis = sicht.filter(id => id !== '#mapView');
  const hid = alle.filter(id => !sicht.includes(id)), afs = !!S.e.afs, key = sicht.join() + afs;
  if (key === presKey) return;
  presKey = key;
  let css = '';
  if (sicht.length < voll) {
    const P = `body${afs ? '.afs' : ':not(.afs)'}[data-mode=present]`, n = vis.length;
    css = `${hid.map(id => `${P} ${id}`).join(', ')} { display: none !important; }\n`;
    if (karte && n) css += `@media (orientation: landscape) {
  ${P} main { grid-template-columns: ${n === 1 ? '2.6fr 1fr' : '1.8fr 1fr'}; grid-template-rows: auto repeat(${n}, minmax(0, 1fr)); }
  ${P} #mapView { grid-column: 1; grid-row: 2 / span ${n}; }
  ${vis.map((id, i) => `${P} ${id} { grid-column: 2; grid-row: ${i + 2}; }`).join('\n  ')}
}
@media (orientation: portrait) {
  ${P} main { grid-template-columns: 1fr 1fr; grid-template-rows: auto minmax(0, ${n > 2 ? 1.6 : 2.4}fr) ${n > 2 ? 'minmax(0, 1fr) minmax(0, 1fr)' : 'minmax(0, 1fr)'}; }
  ${P} #mapView { grid-column: 1 / -1; grid-row: 2; }
  ${vis.map((id, i) => `${P} ${id} { grid-column: ${n === 1 ? '1 / -1' : n === 3 && i === 2 ? '1 / -1' : (i % 2) + 1}; grid-row: ${3 + Math.floor(i / 2)}; }`).join('\n  ')}
}`;
    else {   // ohne Lagekarte, oder ein Block allein
      const [sp, ze, pos] = raster(sicht.length);
      css += `${P} main { grid-template-columns: repeat(${sp}, minmax(0, 1fr)); grid-template-rows: auto repeat(${ze}, minmax(0, 1fr)); }
${sicht.map((id, i) => `${P} ${id} { grid-column: ${pos[i][0]}; grid-row: ${pos[i][1] + 1}; }`).join('\n')}
${sicht.length === 1 ? `${P} .pres-panel { font-size: clamp(18px, 1.7vw, 40px); }` : ''}`;
    }
  }
  let st = document.getElementById('presLayout');
  if (!st) { st = document.createElement('style'); st.id = 'presLayout'; document.head.append(st); }
  st.textContent = css;
  setTimeout(resizeMap, 50);
}
// AFS-Lage: Lagekarte groß, daneben Einsatzstellen (Zahlen + offene nach Priorität), Kräfte, Wetter mit Verlauf der nächsten Stunden
function renderPresAfs(rows) {
  presGrid(['#mapView', '#presRadio', '#presForces', '#presSide'], 4);
  const e = S.e, c = AFS.jobCounts(e), vs = AFS.vehicles(), crew = AFS.crewTotal(e);
  const open = (e.jobs || []).filter(j => j.status !== 'erledigt').sort((a, b) => (a.status !== 'offen') - (b.status !== 'offen') || AFS.prioOf(a) - AFS.prioOf(b) || a.nr - b.nr);
  $('#presRadio').innerHTML = `<h3>Einsatzstellen</h3>
    <div class="pp-nums"><div><b style="color:#c8102e">${c.open}</b><span>nicht bearbeitet</span></div><div><b style="color:#f08c00">${c.run}</b><span>laufend</span></div><div><b style="color:#2e9e4f">${c.done}</b><span>abgeschlossen</span></div></div>
    <div class="pp-scroll">${open.map(j => `<div class="pp-job"><i style="background:${AFS.PRIO[AFS.prioOf(j)].c}"></i><b>${String(j.nr).padStart(3, '0')}</b><span>${esc(j.title || '')}<small>${esc(j.adr || '')}</small></span><em>${j.status === 'offen' ? 'offen' : esc(j.vehName || '')}</em></div>`).join('') || '<p class="muted">Keine offenen Einsatzstellen.</p>'}</div>`;
  const byF = n => vs.filter(v => AFS.dispFms(v) === n).length;
  $('#presForces').innerHTML = `<h3>Kräfte</h3>
    <div class="pp-big"><b>${crew}</b><span>Einsatzkräfte · ${vs.length} Fahrzeug${vs.length === 1 ? '' : 'e'}</span></div>
    <div class="pp-fms">${Object.keys(AFS.FMS).map(n => `<div style="--c:${AFS.FMS[n].c};--on:${AFS.FMS[n].on || '#fff'}"><b>${n}</b><span>${AFS.FMS[n].name}</span><em>${byF(+n)}</em></div>`).join('')}</div>`;
  const wx = e.weather, cu = wx?.cur, hrs = (wx?.hours || []).filter(h => h.t >= Date.now() - 30 * 60e3).slice(0, 8);
  $('#presSide').innerHTML = `<h3>Wetter</h3>${cu ? `<div class="pp-wx">${windArrow(86, cu.wdir)}<div><b>${dirName(cu.wdir)} ${cu.wspd ?? '–'} km/h</b><span>Böen ${cu.gust ?? '–'} km/h${cu.temp != null ? ' · ' + String(cu.temp).replace('.', ',') + ' °C' : ''}${cu.cond ? ' · ' + esc(cu.cond) : ''}</span><small>Stand ${hhmm(wx.obs || wx.t)}</small></div></div>
      ${(wx.alerts || []).slice(0, 2).map(a => `<div class="pp-alert">${esc(a.head || a.ev)}</div>`).join('')}` : '<p class="muted">Noch keine Wetterdaten – unter „Wetter“ abrufen.</p>'}
    ${hrs.length ? `<h3>Nächste Stunden</h3><table class="pp-hours"><tr>${hrs.map(h => `<th>${hhmm(h.t)}</th>`).join('')}</tr>
      <tr>${hrs.map(h => `<td><span class="mini-arrow" style="display:inline-block;transform:rotate(${(h.wdir ?? 0) + 180}deg)">↑</span> ${h.wspd ?? '–'}</td>`).join('')}</tr>
      <tr>${hrs.map(h => `<td class="gust">${h.gust ?? '–'}</td>`).join('')}</tr>
      <tr>${hrs.map(h => `<td class="rain">${String(h.prec ?? 0).replace('.', ',')}</td>`).join('')}</tr></table>
      <small class="muted">Wind / Böen in km/h · Niederschlag in mm</small>` : ''}`;
}
bindViewBar($('#presBar'));
initPresBlocks(() => { renderPresent(); renderFloor(); });
recState.onView = snap => {
  if (snap && document.body.dataset.mode !== 'present') return setMode('present');
  renderMap(); renderFloor(); renderPresent();
  if (!snap) toast('Aktuelle Lage');
};

onChange(() => {
  if (!S.e) return;
  $('#eTitle').textContent = S.e.title;
  uebBalken(uebHost());
  if (document.body.dataset.level !== lvOf(S.e)) applyLevel();
  $('#undoBtn').disabled = !S.undo.length;
  $('#redoBtn').disabled = !S.redo.length;
  const md = document.body.dataset.mode;
  if (md === 'map' || md === 'present') renderMap();
  if (md === 'floor' || md === 'present') renderFloor();
  renderForces(); renderRadio(); renderWeather(); renderMenu();
  renderPresent();
  if (md === 'afs') renderAfsView();
  if (md === 'afsdone') AFS.renderAfsDone();
});
function renderAfsView() { AFS.renderAfs(); AFS.wireAfs(geocode); }
window.addEventListener('lk:afs', () => { if (document.body.dataset.mode === 'afs') renderAfsView(); if (document.body.dataset.mode === 'afsdone') AFS.renderAfsDone(); if (document.body.dataset.mode === 'present') renderPresent(); if (document.body.dataset.mode === 'forces') renderForces(); if (document.body.dataset.mode === 'menu') renderMenu(); });
AFS.initAfs({ isHost: () => isHost(), pending: () => pendingCount(), approve: () => unitDlg(),
  faxText: bestFax, pdf: pdfLib,
  readFax: async (file, prog) => bestFax(await readFaxImage(file, m => { if (m.status === 'recognizing text') prog(`Fax wird gelesen… ${Math.round(m.progress * 100)} %`); })) });

window.addEventListener('lk:mode', e => setMode(e.detail));
$('#windBox').addEventListener('click', () => { if (document.body.dataset.mode === 'map' && allowed('weather')) setMode('weather'); });
$('#modeSeg').addEventListener('click', e => {
  const b = e.target.closest('[data-mode]'); if (!b) return;
  // „Lagekarte“ öffnet die zuletzt benutzte Unteransicht (Karte oder Grundriss)
  if (b.dataset.mode === 'map' && document.body.dataset.mode !== 'floor' && lastMapSub === 'floor') return setMode('floor');
  setMode(b.dataset.mode);
});
$('#subSeg').addEventListener('click', e => { const b = e.target.closest('[data-mode]'); if (b) setMode(b.dataset.mode); });
$('#backBtn').addEventListener('click', () => { persist(); showHome(); });
$('#undoBtn').addEventListener('click', () => undo() || toast('Nichts rückgängig zu machen'));
$('#redoBtn').addEventListener('click', () => redo());
$('#exportBtn').addEventListener('click', () => {
  const md = document.body.dataset.mode;
  if (md === 'floor') return exportFloorDlg();
  if (md === 'map') return exportMap();
  if (md === 'forces') return exportForcesCSV();
  if (md === 'radio') return exportRadio();
  if (md === 'weather') return $('#weatherView [data-a=log]')?.click();
  if (md === 'menu') return sichern(S.e);
  const sh = sheet({ title: S.view ? 'Aufzeichnung ' + fmtDateTime(S.view.t) + ' exportieren' : 'Exportieren', body: `<div class="list">
    <button class="list-btn" data-a="map">Lagekarte als Bild</button><button class="list-btn" data-a="floor">Grundriss als Bild</button></div>` });
  sh.body.addEventListener('click', e => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    sh.close(); if (a === 'map') exportMap(); else exportFloorDlg();
  });
});
$('#eTitle').addEventListener('click', editMeta);
$('#menuBtn').addEventListener('click', () => settingsDlg(true));
$('#homeMenuBtn')?.addEventListener('click', () => settingsDlg(false));
window.addEventListener('lk:unit', () => { renderMenu(); if (S.e) uebBalken(uebHost()); });
// Einstellungen: im Einsatz mit allen Punkten, auf der Startseite nur die allgemeinen
function settingsDlg(inE) {
  const E1 = inE && S.e;
  const sh = sheet({ title: 'Einstellungen', body: `
    <h4 class="list-head">${E1 ? 'Dieser Einsatz' : 'Einsätze'}</h4>
    <div class="list">
      ${E1 ? `${locked() ? '' : `<button class="list-btn" data-a="level">Umfang des Einsatzes (Stufe: ${LEVELS[lvOf(S.e)].name})…</button>`}
      <button class="list-btn" data-a="doku">Dokumentation: Fahrzeug, OneDrive, Messgerät…</button>
      <button class="list-btn" data-a="rec">Aufzeichnungen (Lagekarte + Grundriss)…</button>
      <button class="list-btn" data-a="json">${sichernText(S.e)}</button>` : ''}
      <button class="list-btn" data-a="import">Einsatz aus Datei öffnen…</button>
      ${E1 ? '' : '<button class="list-btn" data-a="zu">Frühere Einsätze auf diesem Gerät…</button>'}
    </div>
    <h4 class="list-head">Gerät und Einheit</h4>
    <div class="list">
      <button class="list-btn" data-a="veh">Mein Fahrzeug (dieses Tablet)</button>
      <button class="list-btn" data-a="unit">Einheit (Tablets automatisch verbinden)…</button>
      <label class="check"><input type="checkbox" name="penOnly" ${prefs.penOnly ? 'checked' : ''}> Nur Apple Pencil zeichnet <small>(Finger verschieben und zoomen immer)</small></label>
      <label class="check"><input type="checkbox" name="rad" ${prefs.rad ? 'checked' : ''}> Werkzeugrad auf der Lagekarte <small>(Karte gedrückt halten öffnet ein Rad statt der großen Auswahl)</small></label>
      <label class="check"><input type="checkbox" name="einsatzTon" ${prefs.einsatzTon !== false ? 'checked' : ''}> Ton bei neuem Einsatz <small>(Fünftonfolge ${ALARM_CODE})</small> <button type="button" class="btn small" data-tone>Anhören</button></label>
      ${isFixed() ? `<label class="check"><input type="checkbox" name="fe2Auto" ${prefs.fe2Auto !== false ? 'checked' : ''}> FE2-Alarme auf diesem Gerät automatisch als Einsatz anlegen</label>` : ''}
      <label class="check">Bildschirmschoner auf der Startseite <select class="input small" name="saverMin">${SAVER_OPTS.map(m => `<option value="${m}" ${(prefs.saverMin ?? 5) === m ? 'selected' : ''}>${m ? `nach ${m} min` : 'aus'}</option>`).join('')}</select></label>
    </div>
    <h4 class="list-head">Hilfe und App</h4>
    <div class="list">
      <button class="list-btn" data-a="anl">Anleitung mit Bildern (QuickStart)</button>
      <button class="list-btn" data-a="help">Kurzanleitung (nur Text)</button>
      <button class="list-btn" data-a="news">Was ist neu${newsUnread(NEWS_KEY, NEUES) ? ' <span class="badge">neu</span>' : ''}</button>
      <button class="list-btn" data-a="fb">🐞 Fehler melden / 💡 Verbesserung vorschlagen…</button>
      <button class="list-btn" data-a="dsgvo">Datenschutz</button>
      <button class="list-btn" data-a="upd">App aktualisieren (Version ${APP_VERSION})</button>
    </div>` });
  sh.body.addEventListener('change', e => { if (e.target.name === 'penOnly') { prefs.penOnly = e.target.checked; savePrefs(); } if (e.target.name === 'rad') { prefs.rad = e.target.checked; savePrefs(); } if (e.target.name === 'saverMin') { prefs.saverMin = +e.target.value; savePrefs(); } if (e.target.name === 'fe2Auto') { prefs.fe2Auto = e.target.checked; savePrefs(); } if (e.target.name === 'einsatzTon') { prefs.einsatzTon = e.target.checked; savePrefs(); } });
  sh.body.querySelector('[data-tone]').addEventListener('click', ev => { ev.preventDefault(); const on = prefs.einsatzTon; prefs.einsatzTon = true; playFiveTone(); prefs.einsatzTon = on; });
  sh.body.addEventListener('click', e => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    sh.close();
    if (a === 'level') levelDlg();
    if (a === 'rec') recordDlg();
    if (a === 'unit') unitDlg();
    if (a === 'veh') vehicleDlg(ok => { if (ok) { vehAsSaved(); unitRender(); } });
    if (a === 'json') sichern(S.e);
    if (a === 'anl') showAnleitung();
    if (a === 'help') help();
    if (a === 'news') showNews();
    if (a === 'dsgvo') privacy();
    if (a === 'doku') withDoku(ed => ed.settings());
    if (a === 'upd') hardUpdate();
    if (a === 'import') $('#importFile').click();
    if (a === 'zu') frueherDlg();
    if (a === 'fb') feedbackDlg();
  });
}

function editMeta() {
  const e = S.e;
  sheet({
    title: 'Einsatzdaten', edit: true, body: `<form class="form">
      <label>Einsatz / Stichwort<input class="input" name="title" value="${esc(e.title)}"></label>
      <label>Einsatzort<input class="input" name="ort" value="${esc(e.ort || '')}"></label>
      <label>Zusatz (z. B. Alarmstufe, Einsatznummer)<input class="input" name="stichwort" value="${esc(e.stichwort || '')}"></label></form>`,
    buttons: [{ label: 'Abbrechen' }, { label: 'Speichern', cls: 'primary', onClick: api => {
      const f = new FormData(api.body.querySelector('form'));
      commit(x => { x.title = f.get('title').trim() || x.title; if (x.ueb) x.title = uebTitel(x.title); if (x.ort !== f.get('ort').trim()) x.ziel = null; x.ort = f.get('ort').trim(); x.stichwort = f.get('stichwort').trim(); });
    } }],
  });
}

const showAnleitung = () => anleitungDlg('fa', 'QuickStart Führungsassistent');

function privacy() {
  sheet({ title: 'Datenschutz', wide: true, body: `<div class="help">
    <h4>Wo die Daten liegen</h4>
    <ul><li>Einsätze, Kräfte, Meldungen und Aufzeichnungen werden auf diesem Gerät gespeichert, bei angemeldeten Geräten zusätzlich wie unten beschrieben. Kein Tracking, keine Werbung, keine Analyse.</li>
    <li>Schutz über die Geräteverschlüsselung: Das iPad muss mit Code gesperrt sein.</li>
    <li>Mit Supabase-Verbindung werden Einsatzdaten zwischen den Tablets der Einheit über Server in Frankfurt abgeglichen. Die Inhalte sind Ende-zu-Ende-verschlüsselt: Der Schlüssel steckt nur im Einladungslink, Supabase sieht keine Einsatzinhalte, nur Gerätenamen und Zeitpunkte. Beim Beenden für alle wird die Serverkopie der Lagekarte gelöscht. Einladungslinks wie Passwörter behandeln. Ein Auftragsverarbeitungsvertrag mit Supabase ist trotzdem nötig (kostenlos). Feuerwehrpläne werden nicht hochgeladen – nur eine Planseite, die ihr auf den Grundriss legt, wird als Bild mit den Tablets geteilt.</li>
    <li><b>Feuerwehrpläne</b> der Einheit liegen Ende-zu-Ende-verschlüsselt (PDF und Objektdaten) bei Supabase in Frankfurt und offline auf den Geräten der Einheit. Anlegen, ändern und löschen dürfen nur Admins und Führungskräfte mit Personenkonto, und zwar in der Verwaltung. Gäste und Gerätekonten mit „Pläne offline“ aus bekommen nur den Plan des laufenden Einsatzes, der bei Einsatzende wieder gelöscht wird. Gesperrte oder abgemeldete Geräte löschen die Pläne beim nächsten Kontakt mit dem Server.</li>
    <li><b>Doku:</b> Einsatztagebuch, Fotos, Protokolle, Einsatzdaten (auch der Mitteiler) und Logfile liegen Ende-zu-Ende-verschlüsselt bei Supabase in Frankfurt, damit alle Admins und Führungskräfte der Einheit damit arbeiten können. Sie bleiben dort nach dem Einsatz, bis jemand den Einsatz in der Berichtsverwaltung löscht. Archivdateien sind verschlüsselt und lassen sich mit einem Gerät der Einheit oder dem Archivpasswort öffnen. Beim Abmelden werden geöffnete Archive vom Gerät gelöscht. Gäste sehen nur die Texte im Einsatztagebuch des laufenden Einsatzes, keine Fotos und Protokolle.</li>
    <li>Gelöschte Einsätze werden samt Aufzeichnungen vom Gerät entfernt.</li></ul>
    <h4>Was an externe Dienste geht</h4>
    <ul><li><b>Kartenkacheln</b> (Esri, OpenStreetMap, BKG): IP-Adresse und angezeigter Kartenausschnitt.</li>
    <li><b>Adresssuche</b> (Nominatim/OpenStreetMap): die eingegebene Adresse bzw. die Objektadresse eines Feuerwehrplans.</li>
    <li><b>Hydranten und Rettungstreffpunkte</b> (Overpass-API/OpenStreetMap, ersatzweise overpass.private.coffee): IP-Adresse und Kartenausschnitt (ca. 2 × 2 km) bzw. Einsatzort auf ca. 200 m gerundet.</li>
    <li><b>Navigation</b>: Erst beim Antippen von Navigation erhält Google Maps das Ziel.</li>
    <li><b>Wetter</b> (Bright Sky/DWD, Open-Meteo): Position auf ca. 1 km gerundet.</li>
    <li><b>AFS-Lage</b>: Fahrzeuggeräte senden ihren Standort (Ende-zu-Ende-verschlüsselt, nur an die AFS, bei Bewegung über 50 m bzw. spätestens jede Minute), solange sie angemeldet sind – erkennbar am 📍-Symbol. Die Ortung endet beim Ausbuchen oder Lageende. Auf den Fahrzeuggeräten wird nichts dauerhaft gespeichert; Kurzberichte und Fotos liegen danach nur bei der AFS.</li>
    <li><b>Rückmeldungen</b> (Fehler melden / Verbesserung vorschlagen): Text, freiwilliger Name, optional ein Bildschirmfoto und – abwählbar – App-Version und Gerätetyp. Ende-zu-Ende-verschlüsselt über Supabase, lesbar nur auf den festgelegten Empfänger-Geräten.</li>
    <li>Namen, Telefonnummern, Meldungen, Kräfte und Pläne werden an keinen dieser Dienste übertragen. Die App lässt technisch keine Verbindungen zu anderen Adressen zu.</li></ul>
    <h4>Bitte beachten</h4>
    <ul><li>In Meldungen keine Patienten- oder Gesundheitsdaten eintragen.</li>
    <li>Lage-Dateien, ZIP, PDF und exportierte Pläne sind nicht verschlüsselt: nur über dienstliche Wege weitergeben und nach Gebrauch löschen.</li>
    <li>Abgeschlossene Einsätze nach der Nachbereitung löschen (vom Server in „Berichte“, vom Gerät unter Einstellungen › Frühere Einsätze auf diesem Gerät).</li></ul>
  </div>` });
}

function help() {
  sheet({ title: 'Kurzanleitung', wide: true, body: `<div class="help">
    <h4>AFS-Lage (Abschnittsführungsstelle)</h4>
    <ul><li>Beim „Neuer Einsatz“ die Einsatzart <b>AFS-Lage</b> wählen. Die AFS legt unter <b>Einsatzstellen</b> Aufträge an (Adresse, Hinweis, auch per Fax-Foto), jede bekommt eine laufende Nummer, und weist sie einem Fahrzeug zu.</li>
    <li>Fahrzeuge treten mit dem Gast-Link bei (QR-Code unter „Einheit“), melden sich als Fahrzeug an und tragen den Gruppenführer ein. Sie sehen nur ihre Aufträge: Navigation, Status, Kurzbericht mit Fotos. Auf den Fahrzeuggeräten wird nichts dauerhaft gespeichert.</li>
    <li>Solange ein Fahrzeug angemeldet ist, geht sein Standort an die AFS (📍 auf dem Gerät). Ende beim Ausbuchen oder Lageende.</li>
    <li>„Liste Landkreis (CSV)“ und „Berichte (PDF)“ fassen alle Einsatzstellen zusammen.</li></ul>
    <h4>Übung (Planspiel)</h4>
    <ul><li>Startseite › <b>Übung</b>: Szenario und Fahrzeuge wählen, für alle Tablets, nur für ausgewählte oder nur auf diesem starten. Die Fahrzeuge fahren von selbst auf der Lagekarte an und melden Status 3 und 4.</li>
    <li>Oben steht dauerhaft <b>ÜBUNG</b>, auch auf Bildern und im Tagebuch-PDF. „Fahrzeug abstellen“ nimmt den vorgegebenen Standort statt GPS.</li>
    <li>Kommt ein echter Alarm, endet die Übung und alle Tablets wechseln in den Einsatz. Übungen stehen auf der Startseite getrennt und lassen sich zusammen löschen.</li>
    <li>Ein Admin kann in der Verwaltung unter <b>Übungen</b> eigene Szenarien anlegen, Tablets und Fahrzeuge einteilen und die Übung steuern.</li></ul>
    <h4>Umfang (Stufen)</h4>
    <ul><li>Beim Anlegen wählst du den Umfang: <b>Doku</b> (nur Dokumentation), <b>Lagekarte</b> (Karte, Grundriss, Feuerwehrpläne + Doku) oder <b>Große Lage</b> (zusätzlich Kräfte, Funkskizze, Wetter, Präsentation).</li>
    <li>Wird die Lage größer: oben auf das Stufen-Symbol neben den Bereichen tippen und erweitern. Alles bisher Erfasste bleibt erhalten; der Wechsel steht im Logfile und gilt für alle verbundenen Tablets.</li></ul>
    <h4>Lagekarte</h4>
    <ul><li>Unten: <b>Kräfte</b> (alarmierte Fahrzeuge), <b>Zeichen</b>, <b>Bereich</b>, <b>Weg / Linie</b> und <b>Mehr</b> (Text, Adresse suchen, Navigation, Fahrzeug abstellen). Zeichen oder Fahrzeug wählen, dann einmal auf die Karte tippen, oder direkt auf die Karte ziehen.</li>
    <li>Danach stehen kurz <b>Rückgängig</b>, <b>Verschieben</b> und <b>Noch einmal</b> bereit. Weiterarbeiten geht jederzeit.</li>
    <li>Bereiche, Absperrungen und Wege mit Finger oder Apple Pencil zeichnen. Die Farbe richtet sich danach, was du wählst.</li>
    <li>Karte <b>gedrückt halten</b>: „Was ist hier?“ setzt das Gewählte genau dort. In den Einstellungen gibt es dafür auch ein <b>Werkzeugrad</b>.</li>
    <li>Zeichen ziehen verschiebt es, antippen öffnet Beschriftung, Uhrzeit, Farbe und Löschen.</li>
    <li>Mit <b>zwei Fingern</b> kann man immer verschieben und zoomen. Kurz mit zwei Fingern tippen macht den letzten Schritt rückgängig.</li>
    <li><b>Tastatur</b>: K Kräfte, Z Zeichen, B Bereich, W Weg / Linie, M Mehr, F Adresse suchen, T Einsatztagebuch, 1–9 Feld der offenen Auswahl, Esc Abbrechen, Strg+Z Rückgängig, Strg+Y Wiederholen.</li>
    <li><b>Einsatztagebuch</b> (Listen-Knopf): dasselbe Tagebuch wie in der Doku. Meldungen mit Uhrzeit eintragen, alle verbundenen Tablets sehen sie. Änderungen auf der Karte und Statuswechsel stehen nicht im Tagebuch, sondern mit Uhrzeit und Tablet im <b>Logfile</b> daneben.</li>
    </ul>
    <h4>Kräfteübersicht</h4>
    <ul><li><b>+ Einheit</b>: Fahrzeugtyp wählen (Besatzung und Atemschutzgeräteträger werden vorbelegt), Funkrufname, Status, Einsatzabschnitt, Auftrag.</li>
    <li>Fahrzeuge und Einheiten, die auf der Lagekarte stehen, erscheinen automatisch in der Übersicht.</li>
    <li>Status antippen: Anfahrt, Am Einsatzort, Im Einsatz, Bereitstellung, Abgerückt. Jeder Wechsel steht mit Uhrzeit im Logfile. Oben steht die Stärke (Führer/Unterführer/Mannschaft/Gesamt) und die Zahl der PA-Träger vor Ort.</li></ul>
    <h4>Funkskizze &amp; Einsatzabschnitte</h4>
    <ul><li>Einsatzleitung und Abschnitte mit Leiter und Funkgruppe; die Einheiten erscheinen automatisch unter ihrem Abschnitt. Export als Bild über den Teilen-Knopf oben rechts.</li>
    <li>Auf der Lagekarte einen <b>Bereich</b> zeichnen, antippen und einen <b>Einsatzabschnitt</b> wählen: der Bereich bekommt Farbe und Namen des Abschnitts.</li></ul>
    <h4>Wetter</h4>
    <ul><li>Aktuelles Wetter des Deutschen Wetterdienstes für den Einsatzort (Kartenmitte): Wind mit Richtungspfeil, Böen, Temperatur, Feuchte, Niederschlag, Vorhersage der nächsten Stunden und DWD-Warnungen.</li>
    <li>Aktualisiert sich alle 15 Minuten. Der Windpfeil erscheint auch auf der Lagekarte und im Export; eine Winddrehung ab 45° wird im Logfile vermerkt.</li></ul>
    <h4>Aufzeichnung</h4>
    <ul><li>Die App sichert Lagekarte und Grundriss automatisch <b>alle 15 Minuten</b> (einstellbar: aus, 5, 10, 15, 30, 60 min), solange der Einsatz geöffnet ist. Unveränderte Stände werden übersprungen.</li>
    <li>Über die Kachel <b>Aufzeichnungen</b> in der Einsatzübersicht oder ⋯ › Aufzeichnungen: Liste aller Stände, <b>Jetzt aufzeichnen</b>, Abstand ändern.</li>
    <li>Einen Stand antippen: er erscheint in der Präsentation (Karte und Innenansicht). Mit ◀ ▶ blättern, mit dem Export-Knopf als Bild sichern, „Zur aktuellen Lage“ beendet die Ansicht.</li>
    <li>Die Aufzeichnungen sind in der Lage-Datei und in der Archivdatei enthalten.</li></ul>
    <h4>Einheit (mehrere Tablets)</h4>
    <ul><li>Eigene Geräte melden sich auf der Startseite mit <b>Anmelden</b> (Benutzerkonto: Name + Passwort) an. Konten legt ein <b>Admin</b> in der <b>Verwaltung</b> an (getrennte Anwendung mit eigener Adresse, auch am PC): Personenkonten (melden sich an und ab) oder Gerätekonten (bleiben angemeldet, Einstellungen werden im Konto gesichert).</li>
    <li>Rollen: <b>Admin</b> verwaltet Konten, Geräte, FE2 und Einladungslinks, alles in der Verwaltung. <b>Führungskraft</b> legt Einsätze an, leitet und beendet sie und gibt Gäste frei. Passwort vergessen: ein Admin vergibt ein neues.</li>
    <li>Fremde Tablets (Nachbarwehr, KBM …) bekommen den <b>Gast-Link</b>. Sie erscheinen als „wartet auf Freigabe“; eine Führungskraft gibt sie mit einem Tipp frei. Nach Einsatzende ist die Gast-Freigabe automatisch wieder weg.</li>
    <li>Bei Verlust eines Geräts sperrt ein Admin das Konto oder Gerät in der Verwaltung.</li>
    <li>Startet ein Tablet einen <b>Neuen Einsatz</b>, werden alle anderen automatisch eingebucht. Läuft schon einer, bietet die App das Beitreten an.</li>
    <li>Das startende Tablet ist <b>Host</b> (rotes Schild oben). Über das Schild: Host an ein anderes Gerät der Einheit übergeben, Host übernehmen (z. B. wenn das Tablet ausfällt) oder den Einsatz für alle beenden.</li></ul>
    <h4>Fahrzeug abstellen</h4>
    <ul><li>Unter ⋯ › <b>Mein Fahrzeug</b> einmal festlegen, zu welchem Fahrzeug dieses Tablet gehört (Zeichen, Text, Funkrufname). Fahrzeuge aus der Verwaltung lassen sich dort einfach antippen.</li>
    <li>Am Einsatzort am Fahrzeug auf der Karte <b>Mehr</b> › <b>Fahrzeug abstellen</b> drücken, Genauigkeit abwarten, <b>Hier fixieren</b>. Das Fahrzeug steht dann fest auf der Lagekarte, auch wenn das Tablet weggetragen wird. Erneut drücken versetzt es.</li></ul>
    <h4>Präsentation</h4>
    <ul><li>Zeigt Lagekarte und Innenansicht nebeneinander (iPad hochkant: untereinander), mit Einsatzdaten, Uhrzeit und den letzten Meldungen. Nur Ansehen: verschieben und zoomen geht, Bearbeiten nicht.</li>
    <li>Ideal für die Lagebesprechung oder per AirPlay auf einem Bildschirm. Mit Mehrgeräte-Sync aktualisiert sich die Präsentation live.</li>
    <li>Unten bei der Innenansicht das Geschoss wählen. Oben über <b>Aufzeichnungen</b> frühere Stände zeigen.</li></ul>
    <h4>Grundriss</h4>
    <ul><li><b>Wand</b>: grob zeichnen – Striche werden automatisch gerade, rechtwinklig und am Raster ausgerichtet. Ein Rechteck in einem Zug wird zu vier Wänden.</li>
    <li><b>Skizze</b>: frei skizzieren und danach mit <b>Umwandeln</b> in einen Grundriss verwandeln.</li>
    <li><b>Tür/Fenster</b>: auf eine Wand tippen. Antippen im Modus Bewegen zum Ändern (Breite, Anschlag) oder entlang der Wand ziehen.</li>
    <li><b>Bewegen</b>: Wand-Ecken ziehen, Wand antippen für Länge oder Löschen.</li>
    <li><b>+ Geschoss</b>: neues Stockwerk darüber oder darunter, wahlweise mit übernommenem Grundriss. Aktives Geschoss nochmal antippen für Umbenennen, Duplizieren, Löschen.</li></ul>
    <h4>Teilen</h4><ul><li>Export-Knopf oben: PNG-Bild über das iPad-Teilen-Menü (AirDrop, Mail, Drucken, In Dateien sichern).</li>
    <li><b>Lage-Datei</b>: für einen offenen Einsatz, zum Sichern oder Weiterarbeiten auf einem anderen Gerät (ohne Fotos).</li>
    <li><b>Archivdatei</b>: für einen abgeschlossenen Einsatz, verschlüsselt, mit Lagekarte, Fotos, Protokollen, Logfile und Berichten. Danach lässt er sich vom Server löschen. Öffnen über ⋯ › Einsatz aus Datei öffnen.</li>
    <li><b>ZIP</b>: PDF und Fotos für die Auswertung am PC, außerhalb der App.</li></ul></div>` });
}

// iPad: Größenänderung / Drehen
window.addEventListener('resize', () => { resizeMap(); if (document.body.dataset.mode !== 'map') renderFloor(); });
document.addEventListener('gesturestart', e => e.preventDefault());
window.addEventListener('beforeunload', () => { if (S.e) persist(); });

// Service Worker: bei jedem Öffnen und Zurückkehren in die App nach Updates suchen;
// auf der Startseite übernimmt die neue Version sofort, im Einsatz erst nach Freigabe

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  const hadController = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return;
    reloading = true;
    if (S.e) persist();
    location.reload();
  });
  // Update erst übernehmen, wenn kein Einsatz offen ist – sonst nur Hinweis mit „Jetzt aktualisieren“
  let reg0 = null, ready = false;
  const apply = () => { if (S.e) persist(); reg0?.waiting?.postMessage('skip'); };
  const onReady = () => {
    if (!hadController) return;
    ready = true;
    if (document.body.dataset.screen !== 'editor') return apply();
    if (!$('#updBanner')) {
      document.body.insertAdjacentHTML('beforeend', '<div id="updBanner" class="upd-banner">Neue Version bereit – wird beim Zurückgehen zur Startseite installiert. <button type="button" class="btn small">Jetzt</button></div>');
      $('#updBanner button').addEventListener('click', apply);
    }
  };
  window.__lkUpdate = () => { if (ready) apply(); };
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(reg => {
    reg0 = reg;
    if (reg.waiting) onReady();
    reg.addEventListener('updatefound', () => {
      const n = reg.installing;
      n?.addEventListener('statechange', () => { if (n.state === 'installed' && navigator.serviceWorker.controller) onReady(); });
    });
    const check = () => { try { reg?.update?.()?.catch?.(() => {}); } catch {} };
    document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
    setInterval(check, 30 * 60e3);
  }).catch(() => {});
}
async function hardUpdate() {
  if (S.e) persist();
  toast('App wird neu geladen…');
  try {
    for (const r of (await navigator.serviceWorker?.getRegistrations?.()) || []) await r.unregister();
    for (const k of await caches.keys()) if (!k.startsWith('lk-tiles')) await caches.delete(k);
  } catch {}
  location.reload();
}
$('.home-foot').insertAdjacentHTML('beforeend', ` · Version ${APP_VERSION} · <a href="#" id="anlLink">Anleitung</a> · <a href="#" id="newsLink">Was ist neu${newsUnread(NEWS_KEY, NEUES) ? ' <span class="badge">neu</span>' : ''}</a> · <a href="#" id="hardUpdate">App aktualisieren</a>`);
$('#anlLink').addEventListener('click', e => { e.preventDefault(); showAnleitung(); });
$('#newsLink').addEventListener('click', e => { e.preventDefault(); showNews(); });
$('#hardUpdate').addEventListener('click', e => { e.preventDefault(); hardUpdate(); });
$('.home-foot').insertAdjacentHTML('beforeend', ' · <a href="#" id="fbLink">Fehler melden / Idee</a>');
$('#fbLink').addEventListener('click', e => { e.preventDefault(); feedbackDlg(); });
initFeedback(APP_VERSION);
// Persistenten Speicher anfragen (Safari löscht sonst ggf. nach längerer Nichtnutzung)
navigator.storage?.persist?.().catch(() => {});
// Texterkennung fürs Alarmfax offline bereithalten (lädt einmalig ca. 5 MB)
setTimeout(() => preloadFax(), 15000);

showHome();
const dokuInfo = () => S.e && { id: S.e.id, created: S.e.created, ...(S.e.alarm || {}), stichwort: S.e.alarm?.stichwort || S.e.stichwort || S.e.title, strasse: S.e.alarm?.strasse || S.e.ort || '', closed: S.e.closed || null, auf: S.e.auf || null, ueb: !!S.e.ueb, titel: S.e.title, sicher: S.e.alarm || {} };
// Schnittstelle für spätere Module (z. B. Atemschutzüberwachung, Messprotokoll): Räume als Variablen
window.Lagekarte = {
  rooms: () => (S.e ? listRooms(S.e, roomArea) : []),
  // Einsatzdaten für die Doku (ohne Mitteiler/Bemerkung – die bleiben nur im Speicher, s. takeFax)
  // sicher: Angaben aus Alarmfax oder FE2, alles andere ist aus Titel und Ort abgeleitet
  einsatz: () => dokuInfo(),
  // Fahrzeug dieses Tablets – gilt für Lagekarte und Doku gemeinsam
  vehicle: () => (prefs.myVeh ? (prefs.myVeh.text || prefs.myVeh.label || '') : ''),
  setVehicle: name => { name = String(name || '').trim(); if (!name) return; prefs.myVeh = { key: prefs.myVeh?.key || Math.random().toString(36).slice(2, 10), sym: prefs.myVeh?.sym || 'fw-hlf', label: prefs.myVeh?.label || '', ...prefs.myVeh, text: name }; savePrefs(); },
  // Lagebericht für das Einsatztagebuch: Lagekarte, Grundriss, Funkskizze als Bilder, Stärkemeldung und Wetter
  report: async () => buildReport(),
  // Gemeinsames Einsatztagebuch. Schreiben geht nur im geöffneten Einsatz, sonst kommt null/false zurück
  diary: id => diary(id),
  // Gemeinsame Doku (dokusync.js): Änderung melden, sofort abgleichen, Stand, Fotos und Kartenbilder anderer Tablets
  dokuNeu: id => DOKU.anstossen(id), dokuJetzt: id => DOKU.jetzt(id), dokuStand: id => DOKU.status(id), dokuGeteilt: () => DOKU.darf(),
  dokuFoto: (id, art) => DOKU.holen(id, art), dokuLage: id => DOKU.lageVon(id), geraet: () => myName(),
  // Checklisten und Einstellung der Einheit { list, einst }; neu(…) meldet sich, wenn der Server etwas anderes hat
  checklisten: neu => checklisten(neu), clAngebot: (list, einst, text) => clAngebot(list, einst, text),
  berichte: doc => openBerichte(doc),
  diaryAdd: (id, text, bem) => (S.e?.id === id ? addEntry(text, bem) : null),
  diaryEdit: (id, entry, v, nachtrag) => S.e?.id === id && editEntry(entry, v, nachtrag),
  diaryDel: (id, entry) => S.e?.id === id && removeEntry(entry),
  // Fax-Foto lesen (für die Doku beim Abschließen)
  readFax: async file => bestFax(await readFaxImage(file)),
  takeFax: id => { const f = pendingFax && pendingFax.id === id ? pendingFax.data : null; pendingFax = null; return f; },
  resolve: text => (S.e ? resolveRoomVars(text, S.e, roomArea) : text),
  // Doku ist entsperrt und bereit für Aufrufe aus der Lagekarte
  dokuReady: () => dokuWait.splice(0).forEach(r => r()),
  // Doku hat den Einsatz abgeschlossen
  onClosed: id => onClosed(id),
  // Ein gemeinsamer Abschluss: der Knopf in der Doku läuft über denselben Weg wie Startmenü und Einstellungen
  canClose: () => !!S.e && !notHost() && !S.e.closed,
  close: () => closeEinsatz(),
};
// Beitritts-Link (#join=…)
function checkJoinHash() {
  // Lagekarte eines abgeschlossenen Einsatzes oder eines Archivs, aufgerufen aus der Berichtsverwaltung
  if (location.hash.startsWith('#lage=')) {
    const id = decodeURIComponent(location.hash.slice(6)); history.replaceState(null, '', location.pathname);
    if (listEinsaetze().some(x => x.id === id && x.closed)) openEinsatz(id);
    return;
  }
  if (location.hash.startsWith('#unit=')) { const h = location.hash; history.replaceState(null, '', location.pathname); joinUnit(h); return; }
  if (location.hash.startsWith('#sb=')) {
    const d = parseSetup(location.hash); history.replaceState(null, '', location.pathname);
    if (d) { prefs.sb = d; savePrefs(); toast('Supabase-Zugangsdaten übernommen – jetzt anmelden', 5000); }
  }
}
// Einsatz von der Einheit beendet: Die geöffnete Doku darf noch fertig abschließen (Kartenbilder), dann zur Startseite
async function endHome() {
  const id = S.e?.id, ed = $('#dokuView iframe')?.contentWindow?.EDEmbed;
  if (ed?.fertig) await Promise.race([ed.fertig().catch(() => {}), new Promise(r => setTimeout(r, 8000))]);
  if (S.e?.id === id) showHome();
}
initUnit({ open: id => openEinsatz(id), home: () => endHome(), vehicle: (after, opt) => vehicleDlg(after, opt), alarm: alarmEinsatz });
hooks.wer = myName;   // Name dieses Tablets im Logfile
DOKU.initDoku({ info: dokuInfo, rahmen: () => $('#dokuView iframe')?.contentWindow, offen: () => !!$('#dokuView iframe') }).catch(err => console.warn('Gemeinsame Doku', err));
initUebung(uebHost, () => !S.e.sync?.room || S.e.sync.room === activeRoom(), uebLeitung);
checkJoinHash();
window.addEventListener('hashchange', checkJoinHash);
window.__lkReady = true;   // Start-Wächter (js/boot.js): App ist vollständig gestartet
