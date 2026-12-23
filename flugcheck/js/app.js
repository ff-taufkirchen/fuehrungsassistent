// Flugcheck für DJI Matrice 4T und Matrice 300 RTK: Checkliste mit Ampel, Flugzeiten, Flugbuch (eigene App unter flugcheck/).
// Alles bleibt auf diesem Gerät (localStorage fc:checks). Inhalt der Checkliste: liste.js, Regeln: logik.js, Bericht: pdf.js.
import { $, esc, uid, toast, sheet, confirmDlg, newsDlg, newsUnread, shareOrDownload, safeName, fmtDate, fmtTime } from '../../js/util.js';
import { listEinsaetze, loadEinsatz, prefs } from '../../js/state.js';
import { fetchWeather, dirName } from '../../js/wetter.js';
import { PHASEN, NACH_START, WECHSEL, GEBIETE, NOTFALL, QUELLEN, DROHNEN } from './liste.js';
import { HOEHE_MAX, protokoll, typVon, drohne, fassung, wechsel, nachStart, typWechseln, laufende, eindeutig, punkte, gruende, ampel, darfStarten, stand, wetterAus, wetterPruefen, abstand, inDerLuft, starten, landen, minuten, maengel, offeneMaengel, csv } from './logik.js';
import { suchen, zonenSuchen, fundText, zoneText, zoneName, wichtig, betroffen, nah, licht, dunkelText } from './umgebung.js';
import { vorschau, gross } from './karte.js';
import { KEY, NUR_ADMIN, laden as flugbuch } from './flugbuch.js';
import { bericht } from './pdf.js';
import { APP_VERSION, NEUES } from './neues.js';

const NEWS_KEY = 'fc:news', WACHE = [48.3445, 12.13];   // Wetter ohne Standort: Taufkirchen (Vils)
const page = $('#page'), foot = $('#foot'), steps = $('#steps');
let list = flugbuch();
let f = null, ph = 'auftrag', neuTyp = 'm4t', wxBusy = false, umgBusy = false, wake = null;
function save() {
  if (f) { const p = protokoll(f); if (p) f.prot = p; else delete f.prot; }   // für die Einsatzdoku
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { toast('Speichern fehlgeschlagen, der Speicher ist voll. Bitte alte Checks löschen.', 6000); } }
// Ein zweites Fenster (z. B. aus dem Führungsassistenten geöffnet) hat gespeichert: dessen Stand übernehmen
window.addEventListener('storage', e => { if (e.key !== KEY) return; try { list = JSON.parse(e.newValue) || []; } catch { return; } f = f && list.find(x => x.id === f.id) || null; render(); });

const FARBE = { gruen: ['Startklar', '✓'], gelb: ['Start mit Vorsicht', '!'], rot: ['Nicht starten', '✕'], offen: ['Check noch nicht fertig', '…'] };
const LICHT = { ok: ['gruen', '✓', 'In Ordnung'], warn: ['gelb', '!', 'Auffällig, Flug möglich'], bad: ['rot', '✕', 'Mangel, nicht starten'] };
const de = v => (v == null ? '–' : String(v).replace('.', ','));
const uhr = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const artName = x => (x.art === 'uebung' ? 'Übung' : 'Einsatz');

// ---------------------------------------------------------------- Bausteine
const reihe = p => {
  const i = f.items[p.id] || {};
  return `<div class="fc-item" data-id="${p.id}" data-s="${i.s || ''}"><div class="t"><b>${esc(p.t)}</b>${p.h ? `<span>${esc(p.h)}</span>` : ''}
    ${p.link ? `<a href="${esc(p.link[1])}" target="_blank" rel="noopener">${esc(p.link[0])}</a>` : ''}${i.n ? `<button class="fc-note" data-note>Notiz: ${esc(i.n)}</button>` : ''}</div>
    <div class="fc-licht" role="group" aria-label="${esc(p.t)}">${Object.entries(LICHT).map(([s, [c, z, n]]) => `<button data-s="${s}" class="${c}${i.s === s ? ' on' : ''}" aria-pressed="${i.s === s}" aria-label="${n}">${z}</button>`).join('')}</div></div>`;
};
const ampelBild = c => `<i class="fc-ampel ${c}" aria-hidden="true"><s></s><s></s><s></s></i>`;
const plusMinus = (k, text) => `<div class="fc-pm"><button data-pm="${k}" data-d="-1" aria-label="weniger">−</button><b>${text}</b><button data-pm="${k}" data-d="1" aria-label="mehr">+</button></div>`;
const wahl = (k, o) => `<div class="fc-wahl">${o.map(([v, t]) => `<button data-w="${k}" data-v="${v}" class="${String(f[k]) === String(v) ? 'on' : ''}" aria-pressed="${String(f[k]) === String(v)}">${esc(t)}</button>`).join('')}</div>`;

// ---------------------------------------------------------------- Seiten
function render() {
  const top = window.scrollY, same = page.dataset.v === (f ? f.id + ph : 'home');
  page.dataset.v = f ? f.id + ph : 'home';
  $('#back').textContent = f ? '‹ Übersicht' : '‹ FA'; $('#back').setAttribute('aria-label', f ? 'Zur Übersicht' : 'Zum Führungsassistenten');
  $('#title').textContent = f ? f.titel || artName(f) : 'Flugcheck';
  const typ = f ? typVon(f) : neuTyp;
  $('#typ').textContent = DROHNEN[typ].kurz; $('#typ').classList.toggle('andere', typ !== 'm4t');
  $('#sub').textContent = f ? `${artName(f)} · ${fmtDate(f.created)}${f.ort ? ' · ' + f.ort : ''}` : '';
  steps.hidden = foot.hidden = !f;
  if (!f) home(); else { drawSteps(); f.ende ? fertig() : SEITE[ph](); drawFoot(); }
  window.scrollTo(0, same ? top : 0);
  wachBleiben();
}
function drawSteps() {
  steps.innerHTML = f.ende ? '' : PHASEN.map(p => `<button data-ph="${p.id}" class="${stand(f, p.id)}${p.id === ph ? ' on' : ''}" ${p.id === ph ? 'aria-current="step"' : ''}><i></i>${p.name}</button>`).join('');
  steps.hidden = !!f.ende;
  const on = steps.querySelector('.on'); if (on) steps.scrollLeft = on.offsetLeft - (steps.clientWidth - on.offsetWidth) / 2;
}
function drawFoot() {
  if (f.ende) { foot.innerHTML = '<button class="fc-go" data-a="pdf">Als PDF teilen</button>'; return; }
  const n = PHASEN.findIndex(p => p.id === ph), next = PHASEN[n + 1], fliegt = inDerLuft(f), c = ampel(f);
  // Nachher zählt die Startampel nicht mehr
  const links = fliegt ? `<button class="fc-lage" data-ph="flug"><b data-uhr>${uhr(Date.now() - fliegt.start)}</b><span>in der Luft</span></button>`
    : ph === 'nach' ? '<span></span>' : `<button class="fc-lage" data-a="gruende">${ampelBild(c)}<span><b>${FARBE[c][0]}</b></span></button>`;
  foot.innerHTML = links + (next ? `<button class="fc-go" data-ph="${next.id}" ${next.id === 'nach' && fliegt ? 'disabled' : ''}>Weiter: ${next.name}</button>` : '<button class="fc-go" data-a="ende">Check abschließen</button>');
}

// Reichweite und Flugzeit sind Bestwerte von DJI ohne Wind und Hindernisse
const drohnenKachel = d => `<section class="fc-drohne${d.bild ? '' : ' ohne'}">${d.bild ? `<img src="${d.bild}" alt="Foto der ${d.name}">` : ''}
  <div><h2>${d.name}</h2><dl>${d.daten.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl><p class="hint">Höchstwerte laut DJI, im Einsatz meist weniger.</p></div></section>`;
function home() {
  const lauf = list.filter(x => !x.ende), alt = list.filter(x => x.ende), offen = offeneMaengel(list);
  const zeile = x => `<button class="fc-row" data-open="${x.id}"><span><b>${esc(x.titel || artName(x))}</b><small>${fmtDate(x.created)} · ${typVon(x) === 'm4t' ? '' : drohne(x).kurz + ' · '}${artName(x)}${x.ort ? ' · ' + esc(x.ort) : ''}${x.fluege.length ? ` · ${x.fluege.length === 1 ? '1 Flug' : x.fluege.length + ' Flüge'}, ${minuten(x)} min` : ''}</small></span></button>`;
  page.innerHTML = `<div class="fc-start"><button class="rot" data-neu="einsatz">Einsatzflug</button><button data-neu="uebung">Übungsflug</button></div>
    ${drohnenKachel(DROHNEN[neuTyp])}
    ${lauf.length ? `<h2>Läuft gerade</h2>${lauf.map(zeile).join('')}` : ''}
    ${offen.length ? `<h2>Offene Mängel</h2>${offen.map((m, n) => `<div class="fc-row mangel ${m.i.s === 'bad' ? 'rot' : 'gelb'}"><span><b>${esc(m.text)}</b><small>${typVon(m.x) === 'm4t' ? '' : drohne(m.x).kurz + ' · '}${m.i.n ? esc(m.i.n) + ' · ' : ''}${fmtDate(m.i.t || m.x.created)}</small></span><button class="btn" data-fix="${n}">Behoben</button></div>`).join('')}` : ''}
    <h2>Flugbuch</h2>${alt.map(zeile).join('') || '<p class="hint">Abgeschlossene Checks stehen hier. Sie bleiben auf diesem Gerät.</p>'}
    ${list.some(x => x.fluege.some(y => y.land)) ? '<button class="btn fc-csv" data-a="csv">Flugbuch als Tabelle teilen</button>' : ''}
    <p class="fc-info">Die Checkliste ist ein Muster. Es gilt das Betriebshandbuch eurer Wehr. <a href="#" data-a="quellen">Quellen</a><br>Version ${APP_VERSION} · <a href="#" data-a="news">Was ist neu${newsUnread(NEWS_KEY, NEUES) ? ' <span class="badge">neu</span>' : ''}</a></p>`;
  home.offen = offen;
}
const LEGENDE = l => (l.some(p => !f.items[p.id]?.s) && l.length > 1 ? '<p class="hint fc-leg">Grün: in Ordnung. Gelb: auffällig, Flug möglich. Rot: Mangel, kein Start.</p>' : '');
const liste = l => l.map(reihe).join('') + LEGENDE(l);
// Punkte eines Schritts unter ihren Zwischenüberschriften
const gruppen = l => [...new Set(l.map(p => p.g))].map(g => `<h2>${esc(g)}</h2>${l.filter(p => p.g === g).map(reihe).join('')}`).join('') + LEGENDE(l);
const feld = (k, t, x = '') => `<label>${t}<input class="input" data-f="${k}" value="${esc(f[k] || '')}" autocomplete="off" ${x}></label>`;

const SEITE = {
  auftrag() {
    const namen = [...new Set(list.flatMap(x => [x.pilot, x.lrb, x.leitung]).map(n => n?.trim()).filter(Boolean))];
    const lk = laufende(listEinsaetze(), f.art).filter(e => e.id !== f.lk).slice(0, 3);
    page.innerHTML = `${f.lk ? `<div class="fc-tip fc-von"><span>Anlass und Ort stammen aus dem ${f.art === 'uebung' ? 'Übungseinsatz' : 'laufenden Einsatz'} im Führungsassistenten.</span><button class="btn" data-a="lkweg">Leeren</button></div>` : ''}${lk.length ? `<div class="fc-lk">${lk.map(e => `<button class="btn" data-lk="${esc(e.id)}">Daten übernehmen: ${esc(e.title)}</button>`).join('')}</div>` : ''}
      <div class="form fc-form">${feld('titel', 'Anlass', 'placeholder="z. B. Personensuche"')}${feld('ort', 'Ort', 'placeholder="Straße, Ort"')}
      ${feld('pilot', 'Fernpilot', 'list="namen"')}${feld('lrb', 'Luftraumbeobachter', 'list="namen"')}${feld('leitung', 'Führung oder Kamera (wenn besetzt)', 'list="namen"')}<datalist id="namen">${namen.map(n => `<option value="${esc(n)}">`).join('')}</datalist></div>
      <h2>Einsatzgebiet</h2>${wahl('gebiet', Object.entries(GEBIETE).map(([k, [n]]) => [k, n]))}${f.gebiet ? `<p class="fc-tip">${esc(GEBIETE[f.gebiet][1])}</p>` : ''}
      <h2>Prüfen</h2>${liste(punkte(f, 'auftrag'))}`;
  },
  luft() {
    const a = abstand(f.hoehe, f.langsam), l = punkte(f, 'luft'), bei = g => l.filter(p => p.g === g).map(reihe).join('');
    page.innerHTML = `<h2>Wetter und Licht</h2>${wetterKarte()}
      <h2>Flugzonen und Luftverkehr</h2>${zonenKarte()}${bei('zonen')}
      <h2>Hindernisse und Landeplätze</h2>${umgebungKarte()}${bei('hind')}
      <h2>Abstand zu Unbeteiligten</h2><div class="fc-karte"><div class="fc-zwei"><div><small>Flughöhe über Grund</small>${plusMinus('hoehe', f.hoehe + ' m')}</div>
      <div><small>Geschwindigkeit</small>${wahl('langsam', [['', 'Normal'], ['1', 'Bis 4 m/s']])}</div></div>
      <p class="fc-gross">Mindestens <b>${a} m</b> waagerecht</p><p class="hint">${f.langsam ? 'Im Langsamflug gilt 1:1: Abstand gleich Flughöhe, nie unter 13 m.' : 'Fester Wert für alle Höhen bis 120 m.'} Gilt nicht für eingewiesene Einsatzkräfte.</p></div>${bei('abstand')}
      <h2>Startplatz</h2>${bei('platz')}${LEGENDE(l)}`;
    for (const b of page.querySelectorAll('.fc-mapknopf')) vorschau(b, b.dataset.k, f.ll, f.umg.geo);
  },
  geraet() {
    const o = offeneMaengel(list.filter(x => typVon(x) === typVon(f)));
    page.innerHTML = `${o.length ? `<div class="fc-tip warn"><b>Vom letzten Flug noch offen</b>${o.map(m => `<br>${esc(m.text)}${m.i.n ? ': ' + esc(m.i.n) : ''}`).join('')}</div>` : ''}${gruppen(punkte(f, 'geraet'))}`;
  },
  ein() { page.innerHTML = gruppen(punkte(f, 'ein')); },
  flug() {
    const x = inDerLuft(f), n = f.fluege.length, c = ampel(f);
    const bisher = f.fluege.filter(y => y.land).map(y => `<li>Flug ${f.fluege.indexOf(y) + 1}: ${fmtTime(y.start)} bis ${fmtTime(y.land)}${y.akku ? `, ${drohne(f).akku} ${esc(y.akku)}` : ''}, ${y.von} auf ${y.bis} %</li>`).join('');
    page.innerHTML = x ? `<div class="fc-karte fc-luft"><small>Flug ${n}${x.akku ? ' · Akku ' + esc(x.akku) : ''} · Start ${fmtTime(x.start)}</small><b data-uhr>${uhr(Date.now() - x.start)}</b><button class="fc-land" data-a="land">Gelandet</button></div>
      <h2>Direkt nach dem Start</h2>${liste(nachStart(f))}`
      : `${n ? `<h2>Vor dem nächsten Flug</h2>${liste(wechsel(f))}` : ''}
      <div class="fc-frei ${c}">${ampelBild(c)}<div><h2>${FARBE[c][0]}</h2>${grundListe()}</div></div>
      <h2>${drohne(f).akku}</h2><div class="fc-karte">${wahl('akku', drohne(f).akkus.map(k => [k, k]))}<small>Ladestand beim Start</small>${plusMinus('von', f.von + ' %')}</div>
      <button class="fc-los ${c}" data-a="los" ${darfStarten(f) ? '' : 'disabled'}>${n ? `Flug ${n + 1} gestartet` : 'Gestartet'}</button>`;
    if (bisher) page.innerHTML += `<h2>Bisherige Flüge</h2><ul class="fc-fl">${bisher}</ul>`;
  },
  nach() {
    page.innerHTML = `${f.fluege.length ? '' : '<p class="fc-tip">Es wurde noch kein Flug eingetragen.</p>'}${gruppen(punkte(f, 'nach'))}
      <h2>Bemerkung</h2><textarea class="input" rows="3" data-f="notiz" placeholder="Besonderheiten, Schäden, Ergebnis">${esc(f.notiz || '')}</textarea>`;
  },
};
function grundListe() {
  const g = gruende(f), r = { rot: 0, offen: 1, gelb: 2 };
  if (!g.length) return '<p>Alle Punkte sind grün.</p>';
  return `<ul>${g.sort((a, b) => r[a.farbe] - r[b.farbe]).map(x => `<li><button data-ph="${x.ph}" class="${x.farbe}"><i></i>${esc(x.text)}</button></li>`).join('')}</ul>`;
}
function wetterKarte() {
  const w = f.wx, G = drohne(f), p = wetterPruefen(w, undefined, typVon(f)), c = p.stufe === 'ok' ? 'gruen' : p.stufe || 'offen';
  return `<div class="fc-karte fc-wx ${c}">${w ? `<div class="fc-werte"><div><small>Wind${w.dir != null ? ' aus ' + dirName(w.dir) : ''}</small><b>${de(w.wind)} m/s</b></div><div><small>Böen</small><b>${de(w.boe)} m/s</b></div><div><small>Temperatur</small><b>${de(w.temp)} °C</b></div><div><small>Niederschlag</small><b>${w.nass ? 'ja' : 'nein'}</b></div></div>
    <ul>${[...p.rot.map(t => ['rot', t]), ...p.gelb.map(t => ['gelb', t])].map(([k, t]) => `<li class="${k}"><i></i>${esc(t)}</li>`).join('') || '<li class="gruen"><i></i>Innerhalb der Grenzen der Drohne</li>'}${lichtPunkt()}</ul>
    <p class="hint">${w.hand ? 'Selbst gemessen' : esc(w.wo || '')} · ${fmtTime(w.t)}${w.hand ? '' : ' · Deutscher Wetterdienst. In der Höhe weht es meist stärker als am Boden.'}</p>` : `<p>Noch keine Werte. Erlaubt sind Wind bis ${G.wind} m/s und −${-G.tMin} bis ${G.tMax} °C, ${G.regen ? 'höchstens leichter Regen, kein Schnee oder Nebel' : 'kein Regen, Schnee oder Nebel'}.</p><ul>${lichtPunkt()}</ul>`}
    <div class="fc-knopf"><button class="btn primary" data-a="wx" ${wxBusy ? 'disabled' : ''}>${wxBusy ? 'Wird geladen…' : w ? 'Neu laden' : 'Wetter laden'}</button><button class="btn" data-a="wxhand">Selbst eintragen</button></div></div>`;
}
function lichtPunkt() {
  const l = licht(f.ll || WACHE);
  return l.dunkel ? punkt('gelb', 'Es ist dunkel: ' + dunkelText(typVon(f))) : l.bis ? punkt('gelb', `Sonnenuntergang um ${fmtTime(l.bis)} Uhr`) : punkt('gruen', 'Tageslicht für mindestens eine Stunde');
}
const punkt = (c, t) => `<li class="${c}"><i></i>${esc(t)}</li>`;
// Stand einer Suche in Worten: l = Ergebnis (Liste) oder leer
const suchStand = (l, leer) => (umgBusy ? 'Wird gesucht…' : l ? (l.length ? '' : leer) : f.umg?.fehler ? 'Der Ort ist nicht bekannt. Bitte im Schritt „Auftrag“ eintragen.' : f.umg ? 'Gerade nicht erreichbar. Bitte selbst prüfen.' : 'Noch nicht gesucht.');
const suchFuss = (quelle, l) => `<p class="hint">${l ? `${esc(f.umg.wo)} · ${fmtTime(f.umg.t)} · ` : ''}${quelle}</p>${umgBusy ? '' : `<div class="fc-knopf"><button class="btn" data-a="wx" ${wxBusy ? 'disabled' : ''}>${f.umg ? 'Neu suchen' : 'Suchen'}</button></div>`}`;
const ortBekannt = () => !!(f.ll && f.umg && f.umg.fehler !== 'ort');
const kartenKnopf = (k, name) => (ortBekannt() ? `<button class="fc-mapknopf" data-a="karte" data-k="${k}" aria-label="Karte ${name} vergrößern"><span>Vergrößern</span></button>` : '');
function zonenKarte() {
  const z = f.umg?.zonen, w = (z || []).filter(wichtig), rest = [...new Set((z || []).filter(x => !wichtig(x)).map(zoneName))];
  return `<div class="fc-karte fc-umg">${kartenKnopf('zonen', 'der Flugzonen')}<p class="fc-tip warn"><b>Nur ein Hinweis:</b> Gesucht wird im Umkreis von 5 km. Gelb wird, was direkt am Ort liegt, beim Luftraum alles bis 1,5 km. Das ersetzt keine Freigabe, vor dem Start in der dipul-Karte prüfen.</p>
    <ul>${w.map(x => punkt(betroffen(x, f.hoehe) ? 'gelb' : '', zoneText(x))).join('')}</ul><p>${suchStand(z && w, 'Im Umkreis von 5 km keine Kontrollzone, kein Flugplatz und keine Flugbeschränkung gefunden.')}</p>
    ${rest.length ? `<p class="hint">Außerdem direkt am Ort: ${esc(rest.join(', '))}</p>` : ''}${suchFuss('Quelle Geodaten: DFS, BKG 2026 (dipul)', z)}</div>`;
}
function umgebungKarte() {
  const u = f.umg?.funde;
  return `<div class="fc-karte fc-umg">${kartenKnopf('hind', 'der Hindernisse')}${ortBekannt() ? `<p class="hint fc-leg2">${f.umg.geo ? '<i class="ltg"></i>Leitung <i class="mast"></i>Strommast <i class="hind"></i>anderes Hindernis <i class="heli"></i>Landeplatz <i class="amt"></i>amtliche Zone um Leitungen und Anlagen' : '<i class="amt"></i>amtliche Zone um Leitungen und Anlagen. Einzelne Masten und Leitungen erscheinen nach „Neu suchen“.'}. Kreise: 100 und 500 m.</p>` : ''}<p class="fc-tip warn"><b>Nur ein Hinweis:</b> In der Karte können Leitungen, Masten und Landeplätze fehlen. Hindernisse immer selbst vor Ort erkunden.</p>
    <ul>${(u || []).map(x => punkt(nah(x) ? 'gelb' : '', fundText(x))).join('')}</ul><p>${suchStand(u, 'In der Karte ist in der Nähe nichts verzeichnet.')}</p>${suchFuss('© OpenStreetMap-Mitwirkende', u)}</div>`;
}
function fertig() {
  const m = maengel(f);
  page.innerHTML = `<div class="fc-karte"><dl class="fc-dl">${[['Fernpilot', f.pilot], ['Luftraumbeobachter', f.lrb], ['Führung / Kamera', f.leitung], ['Einsatzgebiet', GEBIETE[f.gebiet]?.[0]], ['Flüge', f.fluege.length], ['Flugzeit', f.fluege.length ? minuten(f) + ' min' : '–'], ['Bemerkung', f.notiz]].filter(r => r[1] || r[1] === 0).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl></div>
    ${f.fluege.length ? `<h2>Flüge</h2><ul class="fc-fl">${f.fluege.map((y, i) => `<li>Flug ${i + 1}: ${fmtTime(y.start)} bis ${fmtTime(y.land)}${y.akku ? `, ${drohne(f).akku} ${esc(y.akku)}` : ''}, ${y.von} auf ${y.bis} %</li>`).join('')}</ul>` : ''}
    ${m.length ? `<h2>Auffälligkeiten</h2><ul class="fc-fl">${m.map(x => `<li>${x.i.s === 'bad' ? 'Rot' : 'Gelb'}: ${esc(x.text)}${x.wo ? ` (${x.wo})` : ''}${x.i.n ? `, ${esc(x.i.n)}` : ''}${x.i.fix ? `, behoben am ${fmtDate(x.i.fix)}` : ''}</li>`).join('')}</ul>` : ''}
    <div class="fc-knopf"><button class="btn" data-a="auf">Wieder öffnen</button>${NUR_ADMIN ? '' : '<button class="btn danger" data-a="del">Löschen</button>'}</div>${NUR_ADMIN ? '<p class="hint">Löschen kann diesen Eintrag nur ein Admin in der Verwaltung.</p>' : ''}`;
}

// ---------------------------------------------------------------- Aktionen
function neu(art) {
  f = { id: uid(), created: Date.now(), typ: neuTyp, art, titel: '', ort: '', pilot: '', lrb: '', leitung: '', gebiet: '', hoehe: 50, langsam: '', akku: '', von: 100, items: {}, wx: null, umg: null, ll: WACHE, fluege: [], notiz: '' };
  const l = laufende(listEinsaetze(), art), e = eindeutig(l, prefs.unitActive?.a?.room, x => loadEinsatz(x.id)?.sync?.room);
  if (e) uebernehmen(e.id);
  list.unshift(f); ph = 'auftrag'; save(); render();
}
// Neuer Ort: Wetter und Umgebung gelten nicht mehr, selbst gemessene Werte schon
function ortNeu() { if (!f.wx?.hand) f.wx = null; f.umg = null; f.ll = WACHE; }
function uebernehmen(id) {
  const e = loadEinsatz(id); if (!e) return false;
  f.lk = id; f.titel = e.title || ''; f.ort = e.ort || [e.alarm?.strasse, e.alarm?.ort].filter(Boolean).join(', '); f.lkOrt = f.ort; ortNeu();
  return true;
}
function ausEinsatz(id) { if (!uebernehmen(id)) return toast('Einsatz nicht gefunden'); save(); render(); toast('Anlass und Ort übernommen'); }
// Koordinaten aus dem Einsatz gelten nur, solange der Ort nicht von Hand geändert wurde
const einsatzZiel = x => (x.lk && x.ort === x.lkOrt && loadEinsatz(x.lk)?.ziel) || null;
async function adresse(q) {
  if (!q?.trim()) return null;
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 8000);
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=de&accept-language=de&viewbox=11.6,48.7,12.7,48.0&q=${encodeURIComponent(q.trim())}`, { signal: ctl.signal }), x = (await r.json())[0];
    return x ? [+x.lat, +x.lon] : null;
  } catch { return null; } finally { clearTimeout(to); }
}
// Ort für Wetter und Umgebung: Einsatz, Adresse, Standort, zuletzt die Wache (genau = false)
async function ortBestimmen(c) {
  let ll = einsatzZiel(c); if (ll) return { ll, wo: 'Am Einsatzort', genau: true };
  ll = await adresse(c.ort); if (ll) return { ll, wo: `Adresse: ${c.ort.trim()}`, genau: true };
  ll = await new Promise(ok => { if (!navigator.geolocation) return ok(null); navigator.geolocation.getCurrentPosition(p => ok([p.coords.latitude, p.coords.longitude]), () => ok(null), { timeout: 8000, maximumAge: 600e3 }); });
  return ll ? { ll, wo: 'An deinem Standort', genau: true } : { ll: WACHE, wo: 'Taufkirchen (Vils), Standort nicht verfügbar', genau: false };
}
async function laden() {
  const c = f, ort = c.ort; if (wxBusy) return; wxBusy = umgBusy = true; render();
  const o = await ortBestimmen(c), gilt = () => c.ort === ort;   // Ort inzwischen geändert: Ergebnis verwerfen
  if (gilt()) { c.ll = o.ll; save(); }
  const wetter = async () => {
    try {
      const w = wetterAus(await fetchWeather(...o.ll));
      if (w.wind == null || w.temp == null) throw new Error('keine Werte');
      if (gilt()) { c.wx = { ...w, wo: o.wo }; save(); }
    } catch { toast(c.wx ? 'Wetter nicht erreichbar, die alten Werte bleiben stehen' : 'Wetter nicht erreichbar. Bitte selbst messen und eintragen.', 5000); } finally { wxBusy = false; if (f) render(); }
  };
  // Beide Suchen laufen getrennt: Was da ist, wird gleich angezeigt. Fällt eine aus, bleibt ihr letztes Ergebnis für diesen Ort stehen
  const umgebung = async () => {
    const alt = c.umg || {}, teil = async p => { const l = await p; if (l && gilt()) { c.umg = { ...(c.umg || alt), t: Date.now(), wo: o.wo, fehler: undefined, ...l }; save(); if (f) render(); } };
    if (o.genau) await Promise.all([teil(zonenSuchen(o.ll).then(zonen => zonen && { zonen })), teil(suchen(o.ll))]);
    if (gilt() && !c.umg) c.umg = { t: Date.now(), wo: o.wo, fehler: o.genau ? undefined : 'ort' };
    save(); umgBusy = false; if (f) render();
  };
  await Promise.all([wetter(), umgebung()]);
}
function wetterHand() {
  const w = f.wx || {}, c = f; let nass = !!w.nass;
  const s = sheet({ title: 'Wetter eintragen', body: `<div class="form"><label>Stärkste Böe in m/s<input class="input" name="b" inputmode="decimal" value="${w.boe != null ? de(w.boe) : ''}"></label><label>Temperatur in °C<input class="input" name="t" value="${w.temp != null ? de(w.temp) : ''}"></label>
    <div class="fc-wahl"><button data-n="" class="${nass ? '' : 'on'}">Trocken, klare Sicht</button><button data-n="1" class="${nass ? 'on' : ''}">Regen, Schnee, Nebel</button></div></div>`,
    buttons: [{ label: 'Abbrechen' }, { label: 'Übernehmen', cls: 'primary', onClick: a => {
      const zahl = n => { const v = a.body.querySelector(`[name=${n}]`).value.trim().replace(',', '.').replace('−', '-'); return v === '' || !Number.isFinite(+v) ? null : +v; }, b = zahl('b'), t = zahl('t');
      if (b == null || b < 0 || t == null) { toast('Bitte Böe und Temperatur als Zahl eintragen'); return false; }
      c.wx = { t: Date.now(), hand: true, wind: b, boe: b, temp: t, nass, dir: null, warn: [] }; save(); render();
    } }] });
  s.body.addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (!b) return; nass = !!b.dataset.n; s.body.querySelectorAll('[data-n]').forEach(x => x.classList.toggle('on', x === b)); });
}
function setze(id, s) {
  const alt = f.items[id];
  if (alt?.s === s) delete f.items[id]; else f.items[id] = { s, t: Date.now() };
  save(); render();
  if (f.items[id] && s !== 'ok') notiz(id);
}
function notiz(id) {
  const i = f.items[id]; if (!i) return;
  sheet({ title: i.s === 'bad' ? 'Was ist der Mangel?' : 'Was ist auffällig?', body: `<textarea class="input" rows="3" placeholder="Kurz beschreiben">${esc(i.n || '')}</textarea>`,
    buttons: [{ label: 'Ohne Notiz', onClick: () => { delete i.n; save(); render(); } }, { label: 'Speichern', cls: 'primary', onClick: a => { const n = a.body.querySelector('textarea').value.trim(); if (n) i.n = n; else delete i.n; save(); render(); } }] });
}
async function los() {
  if (!darfStarten(f)) return;
  if (ampel(f) === 'gelb' && !await confirmDlg('Die Ampel steht auf Gelb. Trotzdem starten?', 'Ja, starten')) return;
  if (!darfStarten(f) || inDerLuft(f)) return;
  starten(f); save(); render();
}
function gelandet() {
  let p = 30; const x = inDerLuft(f), c = f, t = Date.now(); if (!x) return;
  const zeig = () => `<p>Akkustand bei der Landung</p><div class="fc-pm"><button data-d="-5" aria-label="weniger">−</button><b>${p} %</b><button data-d="5" aria-label="mehr">+</button></div>`;
  const s = sheet({ title: `Gelandet um ${fmtTime(t)}`, body: `<div>${zeig()}</div>`, buttons: [{ label: 'Doch noch in der Luft' }, { label: 'Speichern', cls: 'primary', onClick: () => { landen(c, p, t); c.akku = ''; c.von = 100; save(); render(); } }] });
  s.body.addEventListener('click', e => { const d = e.target.closest('[data-d]')?.dataset.d; if (!d) return; p = Math.min(100, Math.max(0, p + +d)); s.body.firstElementChild.innerHTML = zeig(); });
}
async function abschliessen() {
  const o = punkte(f, 'nach').filter(p => !f.items[p.id]).length;
  if (o && !await confirmDlg(o === 1 ? 'Ein Punkt ist noch offen. Trotzdem abschließen?' : `${o} Punkte sind noch offen. Trotzdem abschließen?`, 'Abschließen')) return;
  f.ende = Date.now(); delete f.umg?.geo; save();   // Kartendaten nur während des Checks, spart Speicher
  render(); toast('Im Flugbuch gespeichert');
}
const notfall = () => sheet({ title: 'Notfall', wide: true, body: `<div class="fc-not">${NOTFALL.map((n, i) => `<details name="not" ${i ? '' : 'open'}><summary>${esc(n.t)}</summary><ol>${n.s.map(t => `<li>${esc(t)}</li>`).join('')}</ol></details>`).join('')}</div><p class="hint">Muster, es gilt das Betriebshandbuch eurer Wehr.</p>` });
const quellen = () => sheet({ title: 'Quellen', wide: true, body: `<p>Grundlage der Checkliste, Stand 23.12.2026, ${DROHNEN[f ? typVon(f) : neuTyp].name}:</p><dl class="fc-q">${Object.entries(QUELLEN).filter(([k]) => k !== ((f ? typVon(f) : neuTyp) === 'm4t' ? 'dji300' : 'dji')).map(([k, [n, z]]) => `<dt>${esc(n)}</dt><dd>${esc(z)}<br><small>${fassung([...PHASEN.flatMap(p => p.punkte), ...NACH_START, ...WECHSEL, ...NOTFALL.map(n => ({ q: n.q, t: `Notfall: ${n.t}` }))], f ? typVon(f) : neuTyp).filter(p => p.q === k).map(p => esc(p.t)).join(' · ')}</small></dd>`).join('')}</dl>` });

// Drohne wechseln: lange auf den Drohnentyp in der Kopfleiste drücken. Kurzes Tippen erklärt das nur, damit es nicht aus Versehen passiert
async function drohneWechseln() {
  const c = f, ziel = (f ? typVon(f) : neuTyp) === 'm4t' ? 'm300' : 'm4t', n = DROHNEN[ziel].kurz;
  if (c && (c.fluege.length || c.ende)) return toast('Nach dem ersten Flug lässt sich die Drohne nicht mehr wechseln. Bitte einen neuen Check beginnen.', 5000);
  if (!await confirmDlg(c ? `Auf ${n} wechseln? Die Punkte zu Gerät und Einschalten werden geleert.` : `Neue Checks für die ${n} beginnen?`, 'Wechseln')) return;
  if (c) { if (!typWechseln(c, ziel)) return; save(); } else neuTyp = ziel;
  render(); toast(`Checkliste für die ${n}`);
}
{
  const k = $('#kopf'); let t = 0, x = 0, y = 0, lang = false; const aus = () => { clearTimeout(t); t = 0; };
  k.addEventListener('pointerdown', e => { aus(); lang = false; x = e.clientX; y = e.clientY; t = setTimeout(() => { lang = true; drohneWechseln(); }, 600); });
  k.addEventListener('pointermove', e => { if (Math.hypot(e.clientX - x, e.clientY - y) > 12) aus(); });
  for (const n of ['pointerup', 'pointercancel', 'pointerleave']) k.addEventListener(n, aus);
  k.addEventListener('contextmenu', e => e.preventDefault());
  k.addEventListener('click', () => { if (!lang) toast('Zum Wechseln der Drohne lange auf den Drohnentyp drücken'); lang = false; });
}

document.addEventListener('click', async e => {
  const b = e.target.closest('button, a'); if (!b || b.closest('#sheets')) return;
  const d = b.dataset;
  if (b.id === 'back') { if (f) { e.preventDefault(); f = null; render(); } return; }
  if (b.id === 'sos') return notfall();
  if (b.getAttribute('href') === '#') e.preventDefault();
  if (d.neu) return neu(d.neu);
  if (d.open) { f = list.find(x => x.id === d.open); ph = f && !f.ende ? (inDerLuft(f) || f.fluege.length ? 'flug' : PHASEN.find(p => stand(f, p.id) === 'offen')?.id || 'flug') : 'auftrag'; return render(); }
  if (d.fix) { home.offen[+d.fix].i.fix = Date.now(); save(); return render(); }
  if (d.lk) return ausEinsatz(d.lk);
  if (d.ph) { ph = d.ph; if (ph === 'luft' && (!f.wx || !f.umg) && !wxBusy && !umgBusy && f.ort.trim() && navigator.onLine !== false) return laden(); return render(); }
  if (d.w) { f[d.w] = f[d.w] === d.v && d.w === 'akku' ? '' : d.v; save(); return render(); }
  if (d.pm) { f[d.pm] = d.pm === 'hoehe' ? Math.min(HOEHE_MAX, Math.max(10, f.hoehe + 10 * d.d)) : Math.min(100, Math.max(5, f.von + 5 * d.d)); save(); return render(); }
  const it = b.closest('.fc-item')?.dataset.id;
  if (it && d.s) return setze(it, d.s);
  if (it && 'note' in d) return notiz(it);
  const A = { wx: laden, wxhand: wetterHand, karte: () => gross(d.k, f.ll, f.umg?.geo), los, land: gelandet, ende: abschliessen, quellen, gruende: () => { ph = 'flug'; render(); },
    news: () => { newsDlg(NEWS_KEY, NEUES); render(); },
    csv: () => shareOrDownload(new Blob([csv(list)], { type: 'text/csv' }), `Flugbuch_${new Date().toLocaleDateString('sv')}.csv`),
    pdf: async () => { b.disabled = true; try { const x = f; await shareOrDownload(await bericht(x), `Flugcheck_${new Date(x.created).toLocaleDateString('sv')}_${safeName(x.titel || artName(x))}.pdf`); } catch (err) { console.warn(err); toast('Das PDF konnte nicht erstellt werden', 4000); } b.disabled = false; },
    lkweg: () => { delete f.lk; delete f.lkOrt; f.titel = f.ort = ''; ortNeu(); save(); render(); },
    auf: () => { delete f.ende; ph = 'nach'; save(); render(); },
    del: async () => { const x = f; if (NUR_ADMIN || !await confirmDlg('Diesen Check samt Flugzeiten endgültig löschen?', 'Löschen', true)) return; f = null; list = list.filter(y => y !== x); save(); render(); } }[d.a];
  A?.();
});
// Beim Tippen nur speichern und die Farben nachziehen, sonst verliert das Feld den Cursor
document.addEventListener('input', e => { const k = e.target.dataset?.f; if (!k || !f) return; f[k] = e.target.value; if (k === 'ort') ortNeu(); save(); if (k === 'titel') $('#title').textContent = f.titel || artName(f); drawSteps(); drawFoot(); });

setInterval(() => { const x = f && inDerLuft(f); if (x) document.querySelectorAll('[data-uhr]').forEach(el => { el.textContent = uhr(Date.now() - x.start); }); }, 1000);
// Während des Flugs bleibt der Bildschirm an (wo das Gerät es zulässt)
async function wachBleiben() {
  const an = !!(f && inDerLuft(f)) && document.visibilityState === 'visible';
  try { if (an && !wake) { wake = 'neu'; wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => { wake = null; }); } else if (!an && wake?.release) { await wake.release(); wake = null; } } catch { wake = null; }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') wachBleiben(); });

// iOS-Fehler bei Home-Bildschirm-Apps (WebKit 313800), siehe verwaltung/js/app.js
const fitIos = () => document.documentElement.classList.toggle('short', !!navigator.standalone && innerHeight > innerWidth && innerWidth === screen.width && screen.height - innerHeight >= 30);
fitIos(); window.addEventListener('resize', fitIos);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
navigator.storage?.persist?.().catch(() => {});
{ const x = list.find(y => !y.ende && inDerLuft(y)); if (x) { f = x; ph = 'flug'; } }   // App mitten im Flug neu gestartet
render();
