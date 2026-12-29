// Berichtsverwaltung: gespeicherte Einsätze aus der gemeinsamen Doku ansehen, Einsatzberichte zusammenstellen, Einsätze löschen
// (eigene App unter berichte/). Gleiche Datenbank, Konten und Verschlüsselung wie der FA, im selben Browser gilt dessen Anmeldung mit.
// Zugriff haben Admins und Führungskräfte (auch Gerätekonten), keine Gäste. Löschen: Admins und Führungskräfte mit Personenkonto.
// Die Einsätze selbst sind hier nur lesbar, geändert wird in der Doku des FA.
import { prefs, savePrefs } from '../../js/state.js';
import { $, $$, esc, uid, fmtDate, fmtTime, fmtDateTime, toast, sheet, confirmDlg, shareOrDownload, newsDlg, newsUnread } from '../../js/util.js';
import { api, configured, sbError } from '../../js/sync.js';
import { roleName, signIn, firstPwDlg } from '../../js/konten.js';
import * as DOKU from '../../js/dokusync.js';
import * as D from './daten.js';
import * as B from './bericht.js';
import { APP_VERSION, NEUES } from './neues.js';

const page = $('#page'), U = () => prefs.unit, NEWS_KEY = 'be:news', FELDER = window.ED.FIELDS;
let st = 'busy', msg = '', gen = 0;                 // st: busy | login | ok | offline | err | lost | denied
let liste = null, suche = '', art = 'alle', loeschbar = false, belegt = null;
const offen = new Map();                            // schon geladene Einsätze dieser Sitzung, damit „Zurück“ sofort da ist

// Statusleiste auf dem iPad/iPhone: siehe verwaltung/js/app.js
const fitIos = () => document.documentElement.classList.toggle('short', !!navigator.standalone && innerHeight > innerWidth && innerWidth === screen.width && screen.height - innerHeight >= 30);
fitIos(); window.addEventListener('resize', fitIos);

// Anmeldung im FA (selber Browser) geändert: übernehmen
window.addEventListener('storage', ev => {
  if (ev.key !== 'lk:prefs') return;
  const wer = () => U()?.id + '|' + U()?.acc, alt = wer(); let p; try { p = JSON.parse(ev.newValue) || {}; } catch { return; }
  for (const k of Object.keys(prefs)) if (!(k in p)) delete prefs[k];
  Object.assign(prefs, p);
  if (alt !== wer()) { vergessen(); start(); }
});
function vergessen() { liste = null; offen.clear(); }

// ---------------------------------------------------------------- Zugang
async function start() {
  if (!U()?.id) { st = 'login'; return render(); }
  if (st !== 'ok') { st = 'busy'; render(); }
  try {
    if (!configured()) throw new Error('Keine Supabase-Verbindung eingerichtet');
    const sb = await api(), { data, error } = await sb.from('lk_members').select('status,role').eq('unit', U().id).eq('uid', sb._uid);
    if (error) throw error;
    const me = data?.[0], war = st;
    if (me?.status !== 'ok') { st = 'lost'; return render(); }
    if (me.role && me.role !== U().role) { prefs.unit = { ...U(), role: me.role }; savePrefs(); }
    st = DOKU.darf() ? 'ok' : 'denied'; msg = '';
    if (war !== st) render();
    if (st === 'ok') {
      D.darfLoeschen().then(x => { if (x !== loeschbar) { loeschbar = x; if (!tippt()) render(); } if (x) D.aufraeumen().catch(() => {}); }, () => {});
      DOKU.alle();   // Was auf diesem Gerät noch nicht übertragen ist
    }
  } catch (err) { st = navigator.onLine === false ? 'offline' : 'err'; msg = sbError(err); render(); }
}
const tippt = () => !!document.querySelector('.sheet-wrap') || route().ansicht === 'bericht' || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName);
window.addEventListener('online', () => { if (st !== 'ok') start(); });
window.addEventListener('hashchange', () => render());

async function login(name, pw) {
  if (!configured()) throw new Error('Keine Supabase-Verbindung eingerichtet');
  const r = await signIn(name, pw, null, unit => { if (U()?.id && U().id !== unit) { delete prefs.unitActive; delete prefs.unitFollowed; } }, prefs.devName || `${name} · Berichte`);
  if (r.mustChange && !await firstPwDlg(r.k)) { await logout(); toast('Anmeldung abgebrochen – ohne eigenes Passwort ist kein Zugriff möglich', 5000); return; }
  vergessen(); await start();
}
async function logout() {
  const u = U(); if (!u) return;
  try { await (await api()).rpc('lk_leave', { p_unit: u.id }); } catch { /* offline: Gerät bleibt beim Server gelistet */ }
  for (const k of ['unit', 'unitActive', 'unitFollowed', 'accPrefsSent']) delete prefs[k];
  savePrefs(); window.dispatchEvent(new Event('lk:unitlost')); vergessen(); location.hash = '';
  st = 'login'; render();
}
async function askLogout() {
  if (await confirmDlg('Abmelden? Der Führungsassistent wird in diesem Browser mit abgemeldet, die Feuerwehrpläne werden hier gelöscht.', 'Abmelden', true)) logout();
}

// ---------------------------------------------------------------- Seiten: #  Übersicht, #e=<Einsatz>, #e=<Einsatz>&b=<Bericht | neu>
function route() {
  const p = new URLSearchParams(location.hash.slice(1)), doc = p.get('e');
  return doc ? { ansicht: p.get('b') ? 'bericht' : 'einsatz', doc, b: p.get('b') } : { ansicht: 'liste' };
}
const zu = (doc, b) => { location.hash = doc ? `e=${encodeURIComponent(doc)}${b ? '&b=' + encodeURIComponent(b) : ''}` : ''; };
let zuletzt = '';
function render() {
  const g = ++gen, r = route(), hier = () => g === gen, wo = location.hash;
  $('#who').textContent = U()?.id && st !== 'login' ? `${U().accName || U().acc || 'Dieses Gerät'} · ${roleName(U().role)}` : 'Gespeicherte Einsätze und Einsatzberichte';
  if (wo !== zuletzt) window.scrollTo(0, 0); zuletzt = wo;
  page.innerHTML = '';
  if (st !== 'ok') return gate();
  const box = document.createElement('div'); page.append(box);
  ({ liste: uebersicht, einsatz: einsatzSeite, bericht: berichtSeite })[r.ansicht](box, hier, r);
  const f = document.createElement('p'); f.className = 'be-foot';
  f.innerHTML = `Version ${APP_VERSION} · <a href="#" data-f="news">Was ist neu${newsUnread(NEWS_KEY, NEUES) ? ' <span class="badge">neu</span>' : ''}</a> · <a href="#" data-f="out">Abmelden</a>`;
  f.addEventListener('click', e => {
    const a = e.target.closest('[data-f]')?.dataset.f; if (!a) return; e.preventDefault();
    if (a === 'news') { newsDlg(NEWS_KEY, NEUES); f.querySelector('.badge')?.remove(); } else askLogout();
  });
  page.append(f);
}
function gate() {
  const c = document.createElement('div'); c.className = 'be-card be-gate'; page.append(c);
  if (st === 'busy') { c.innerHTML = '<p class="hint">Wird geladen…</p>'; return; }
  if (st === 'denied') {
    c.innerHTML = '<h2>Kein Zugriff</h2><p>Einsätze und Berichte sehen nur Admins und Führungskräfte der Einheit.</p><button class="btn">Mit anderem Konto anmelden</button>';
    c.querySelector('button').onclick = askLogout; return;
  }
  if (st === 'offline' || st === 'err') { c.innerHTML = `<h2>Keine Verbindung</h2><p>${esc(st === 'offline' ? 'Die Berichtsverwaltung braucht Internet.' : msg || 'Server nicht erreichbar.')}</p><button class="btn primary">Erneut versuchen</button>`; c.querySelector('button').onclick = () => start(); return; }
  c.innerHTML = `<h2>Anmelden</h2>${st === 'lost' ? '<p class="hint warn-box">Dieses Gerät hat keinen Zugriff mehr auf die Einheit. Bitte neu anmelden.</p>' : '<p class="hint">Mit demselben Benutzerkonto wie im Führungsassistenten.</p>'}
    <form class="form"><label>Kontoname<input class="input" name="name" autocomplete="username" autocapitalize="off" required></label>
    <label>Passwort<input class="input" name="pw" type="password" autocomplete="current-password" required></label><button class="btn primary">Anmelden</button></form>`;
  c.querySelector('form').addEventListener('submit', async e => {
    e.preventDefault(); const f = e.target.elements, b = c.querySelector('.btn.primary'), name = f.name.value.trim(); if (!name || !f.pw.value) return;
    b.disabled = true; b.textContent = 'Anmelden…';
    try { await login(name, f.pw.value); } catch (err) { toast('Anmeldung fehlgeschlagen: ' + (err?.message || err), 6000); }
    b.disabled = false; b.textContent = 'Anmelden';
  });
}
const klar = err => (/lk_doku|schema cache/i.test(err?.message || '') ? 'Die Datenbank kennt die gemeinsame Doku noch nicht. Bitte später erneut versuchen.' : navigator.onLine === false ? 'Keine Internetverbindung.' : sbError(err));
function fehler(box, err, nochmal) {
  box.innerHTML = `<div class="be-note"><span>${esc(klar(err))}</span><button class="btn small">Erneut versuchen</button></div>`;
  box.querySelector('button').onclick = nochmal;
}
const titel = h => h.stichwort || h.schlagwort || h.titel || 'Einsatz';
const chips = h => `${h.uebung ? '<span class="be-chip ueb">Übung</span>' : ''}${D.laeuft(h) ? '<span class="be-chip an">läuft</span>' : ''}`;
const ortVon = h => [h.strasse, h.ort].filter(Boolean).join(', ');

// ---------------------------------------------------------------- Übersicht
function uebersicht(box, hier) {
  box.innerHTML = `<h2>Einsätze</h2>
    <div class="be-bar"><input class="input" type="search" placeholder="Stichwort, Ort, Einsatznummer oder Datum" aria-label="Einsatz suchen" value="${esc(suche)}">
    <div class="be-seg" role="group" aria-label="Anzeigen">${[['alle', 'Alle'], ['einsatz', 'Einsätze'], ['uebung', 'Übungen']].map(([k, n]) => `<button data-a="${k}" aria-pressed="${art === k}">${n}</button>`).join('')}</div></div>
    <div data-l><p class="hint">Wird geladen…</p></div><p class="hint" data-platz></p>`;
  const l = box.querySelector('[data-l]');
  const zeichne = () => {
    if (!liste) return;
    const q = suche.trim().toLowerCase(), t = liste.filter(h => (art === 'alle' || (art === 'uebung') === !!h.uebung) && (!q || [titel(h), h.titel, h.schlagwort, ortVon(h), h.objekt, h.nr, fmtDate(h.start)].join(' ').toLowerCase().includes(q)));
    let jahr = 0;
    l.innerHTML = t.map(h => {
      const j = new Date(h.start).getFullYear(), kopf = j !== jahr ? `<h3>${jahr = j}</h3>` : '';
      return `${kopf}<button class="be-row" data-doc="${esc(h.doc)}"><span class="d"><b>${fmtDate(h.start).slice(0, 6)}</b><small>${fmtTime(h.start)} Uhr</small></span><span class="t"><b>${esc(titel(h))}</b> ${chips(h)}<small>${esc([ortVon(h), h.nr && 'Nr. ' + h.nr].filter(Boolean).join(' · '))}</small></span></button>`;
    }).join('') || `<p class="be-leer">${liste.length ? 'Kein Einsatz passt zur Suche.' : 'Noch keine Einsätze. Sobald auf einem angemeldeten Tablet die Doku benutzt wird, erscheint der Einsatz hier.'}</p>`;
  };
  const lade = () => D.einsaetze().then(x => { liste = x; if (hier()) zeichne(); }, err => { if (!hier()) return; if (liste) toast(klar(err), 5000); else fehler(l, err, () => render()); });
  l.addEventListener('click', e => { const b = e.target.closest('[data-doc]'); if (b) zu(b.dataset.doc); });
  box.querySelector('input').addEventListener('input', e => { suche = e.target.value; zeichne(); });
  box.querySelector('.be-seg').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; art = b.dataset.a; $$('[data-a]', box).forEach(x => x.setAttribute('aria-pressed', x === b)); zeichne(); });
  const platz = () => { if (belegt === null || !hier()) return; const p = box.querySelector('[data-platz]'), mb = Math.round(belegt / 1048576), voll = belegt > DOKU.VOLL * .8;
    p.textContent = `Gemeinsamer Speicher: ${mb.toLocaleString('de-DE')} von 1.024 MB belegt (Fotos und Feuerwehrpläne).${voll ? ' Bitte alte Einsätze sichern und löschen, sonst lassen sich bald keine Fotos mehr übertragen.' : ''}`; p.classList.toggle('warn-box', voll); };
  zeichne(); platz(); lade();
  api().then(DOKU.belegt).then(b => { belegt = b; platz(); }, () => {});
}

// ---------------------------------------------------------------- Ein Einsatz
// Bilder erst laden, wenn sie in Sicht kommen
const beob = new IntersectionObserver(l => { for (const x of l) if (x.isIntersecting) { beob.unobserve(x.target); zeigeBild(x.target, x.target._foto, 't'); } }, { rootMargin: '300px' });
async function zeigeBild(img, f, a) {
  try { const u = URL.createObjectURL(await D.foto(f, a)); img.onload = img.onerror = () => URL.revokeObjectURL(u); img.src = u; }
  catch { img.alt = 'Foto nicht erreichbar'; img.classList.add('fehlt'); }
}
const bilderIn = (box, fotos) => $$('img[data-f]', box).forEach(i => { i._foto = fotos.find(f => f.id === i.dataset.f); beob.observe(i); });
function fotoDlg(f) {
  sheet({ title: `Foto ${f.nr} · ${fmtDateTime(f.ts)} Uhr`, wide: true, body: `<img class="be-voll" alt="Foto ${f.nr}"><p>${esc(f.kommentar || 'Ohne Kommentar')}</p>${f.von ? `<p class="hint">Aufgenommen von ${esc(f.von)}</p>` : ''}`, onOpen: s => zeigeBild(s.body.querySelector('img'), f, 'b') });
}
const zeileHtml = n => `<time>${fmtTime(n.ts)}</time><span class="x">${esc(n.text)}${n.bemerkung ? `<small>${esc(n.bemerkung)}</small>` : ''}</span>${n.von ? `<span class="v">${esc(n.von)}</span>` : ''}`;
// Tageswechsel als Zwischenzeile, sonst sind Uhrzeiten bei langen Einsätzen nicht eindeutig
const mitTag = (l, fn) => { let tag = l.length ? fmtDate(l[0].ts) : ''; return l.map(n => { const t = fmtDate(n.ts), k = t !== tag ? `<li class="tag">${tag = t}</li>` : ''; return k + fn(n); }).join(''); };

async function hole(doc, box, hier) {
  const frisch = D.einsatz(doc).then(x => { if (x) offen.set(doc, x); else offen.delete(doc); return x; });
  try { return await frisch; } catch (err) { if (hier()) fehler(box, err, () => render()); return undefined; }
}
const zurueck = (box, text, fn) => { const b = document.createElement('button'); b.className = 'be-back'; b.textContent = '‹ ' + text; b.onclick = fn; box.prepend(b); };

async function einsatzSeite(box, hier, { doc }) {
  const da = offen.get(doc);
  if (da) zeichneEinsatz(box, da); else { box.innerHTML = '<p class="hint">Wird geladen…</p>'; zurueck(box, 'Einsätze', () => zu()); }
  const x = await hole(doc, box, hier); if (!hier() || x === undefined) return;
  if (!x) { box.innerHTML = '<p class="be-leer">Diesen Einsatz gibt es nicht mehr. Er wurde gelöscht.</p>'; zurueck(box, 'Einsätze', () => zu()); return; }
  if (!da || JSON.stringify(da) !== JSON.stringify(x)) zeichneEinsatz(box, x);
}
function zeichneEinsatz(box, x) {
  const e = x.e, a = B.angebot([x]), leitung = window.ED.leitung(x.notizen), daten = [...(leitung ? [['leitung', 'Einsatzleiter']] : []), ...FELDER.filter(([k]) => e[k])];
  box.innerHTML = `<div class="be-kopf"><div><h2>${esc(titel(e))} ${chips(e)}</h2><p>${fmtDateTime(e.start)}${D.laeuft(e) ? '' : ` bis ${fmtDate(e.start) === fmtDate(e.ende) ? '' : fmtDate(e.ende) + ' '}${fmtTime(e.ende)}`} Uhr${ortVon(e) ? ' · ' + esc(ortVon(e)) : ''}</p></div>
      <button class="btn primary" data-k="neu">Bericht erstellen</button></div>
    ${D.laeuft(e) ? '<p class="hint warn-box">Der Einsatz läuft noch, es können weitere Einträge und Fotos dazukommen.</p>' : ''}
    <section class="be-card" data-berichte><h3>Berichte</h3>${x.berichte.map(b => `<div class="be-ber"><button data-b="${esc(b.id)}"><b>${esc(b.name)}</b><small>${fmtDateTime(b.ts)} Uhr${b.von ? ' · ' + esc(b.von) : ''}</small></button><button class="icon-btn" data-bx="${esc(b.id)}" aria-label="Bericht ${esc(b.name)} löschen">✕</button></div>`).join('') || '<p class="hint">Noch kein Bericht. Mit „Bericht erstellen“ wählst du aus, was hineinkommt.</p>'}</section>
    <section class="be-card"><h3>Einsatztagebuch (${x.notizen.length})</h3>${x.notizen.length ? `<ol class="be-tl">${mitTag(x.notizen, n => `<li>${zeileHtml(n)}</li>`)}</ol>` : '<p class="hint">Keine Einträge.</p>'}</section>
    <section class="be-card"><h3>Fotos (${x.fotos.length})</h3>${x.fotos.length ? `<div class="be-fotos">${x.fotos.map(f => `<button data-foto="${esc(f.id)}"><img data-f="${esc(f.id)}" alt="Foto ${f.nr}"><span><b>${f.nr}</b> ${fmtTime(f.ts)}${f.von ? ' · ' + esc(f.von) : ''}</span><small>${esc(f.kommentar || '')}</small></button>`).join('')}</div>` : '<p class="hint">Keine Fotos.</p>'}</section>
    ${a.prots.length ? `<section class="be-card"><h3>Protokolle</h3>${a.prots.map(p => `<div class="be-ber"><button data-prot="${esc(p.id)}"><b>${esc(B.protName(p))}</b><small>${fmtDateTime(p.ts)} Uhr</small></button></div>`).join('')}</section>` : ''}
    <section class="be-card"><h3>Einsatzdaten</h3>${daten.length ? `<dl class="be-dl">${daten.map(([k, l]) => `<dt>${l}</dt><dd>${esc(k === 'leitung' ? leitung : e[k])}</dd>`).join('')}</dl>` : '<p class="hint">Noch leer.</p>'}</section>
    <details class="be-card"><summary><h3>Logfile (${x.log.length})</h3></summary><p class="hint">Automatisch festgehalten: Änderungen auf Karte und Grundriss, Kräfte und Status, jeweils mit Uhrzeit und Tablet.</p>
      ${x.log.length ? `<button class="btn small" data-k="csv">Als Tabelle speichern (CSV)</button><ol class="be-tl klein">${mitTag(x.log, n => `<li>${zeileHtml(n)}</li>`)}</ol>` : ''}</details>
    <div class="be-ende"><button class="btn" data-k="zip">Alles als ZIP speichern</button>${loeschbar && !D.laeuft(e) ? '<button class="btn danger" data-k="weg">Einsatz löschen</button>' : ''}</div>`;
  zurueck(box, 'Einsätze', () => zu());
  bilderIn(box, x.fotos);
  box.onclick = async ev => {
    const d = ev.target.closest('button')?.dataset; if (!d) return;
    if (d.k === 'neu') zu(x.doc, 'neu');
    if (d.b) zu(x.doc, d.b);
    if (d.foto) fotoDlg(x.fotos.find(f => f.id === d.foto));
    if (d.k === 'csv') shareOrDownload(B.csv(x), B.dateiName(e, 'Logfile', 'csv'));
    if (d.k === 'zip') machen('ZIP wird erstellt', p => B.ordner(x, quelle, p), B.dateiName(e, 'Einsatz', 'zip'));
    if (d.prot) { const pr = a.prots.find(p => p.id === d.prot); machen('Protokoll wird erstellt', () => B.nurProtokoll(pr), B.dateiName(e, B.protName(pr), 'pdf')); }
    if (d.bx && await confirmDlg('Diesen Bericht löschen? Der Einsatz selbst bleibt erhalten.', 'Löschen', true)) {
      try { await D.berichtLoeschen(x.doc, d.bx); render(); } catch (err) { toast(klar(err), 6000); }
    }
    if (d.k === 'weg') loeschDlg(x);
  };
}
const quelle = { foto: (f, a) => D.foto(f, a), lage: x => D.lage(x) };
async function loeschDlg(x) {
  const e = x.e;
  if (!await confirmDlg(`„${titel(e)}“ vom ${fmtDate(e.start)} endgültig löschen? Tagebuch, ${x.fotos.length === 1 ? '1 Foto' : x.fotos.length + ' Fotos'}, Protokolle, Logfile und Berichte sind dann für alle weg, auch auf den Tablets. Ordner in OneDrive bleiben erhalten.`, 'Endgültig löschen', true)) return;
  try { await D.loeschen(x.doc); } catch (err) { toast('Löschen nicht abgeschlossen: ' + klar(err), 6000); return render(); }
  offen.delete(x.doc); liste = liste?.filter(h => h.doc !== x.doc); toast('Einsatz gelöscht', 3000); zu();
}
// Datei erstellen und danach anbieten. Das Teilen-Menü von iOS öffnet sich nur direkt nach einem Tipp, deshalb zwei Schritte
let arbeitet = false;
async function machen(text, fn, datei) {
  if (arbeitet) return; arbeitet = true;
  const s = sheet({ title: text, body: '<p data-p>Bitte warten…</p><div class="be-lauf"><i></i></div>' }); let ab = false; s.onClose = () => { ab = true; };
  try {
    const blob = await fn((t, n) => { s.body.querySelector('[data-p]').textContent = t; s.body.querySelector('i').style.width = Math.round(n * 100) + '%'; });
    s.onClose = null; s.close(); if (ab) return;
    const pdf = blob.type === 'application/pdf';
    sheet({ title: 'Fertig', body: `<p><b>${esc(datei)}</b><br>${(blob.size / 1048576).toLocaleString('de-DE', { maximumFractionDigits: 1 })} MB</p>`, buttons: [{ label: 'Schließen' },
      ...(pdf ? [{ label: 'Ansehen', onClick: () => { const u = URL.createObjectURL(blob); window.open(u, '_blank'); setTimeout(() => URL.revokeObjectURL(u), 600e3); return false; } }] : []),
      { label: 'Teilen / Speichern', cls: 'primary', onClick: () => { shareOrDownload(blob, datei); return false; } }] });
  } catch (err) { console.error(err); s.onClose = null; s.close(); if (!ab) toast('Nicht erstellt: ' + klar(err), 6000); }
  finally { arbeitet = false; }
}

// ---------------------------------------------------------------- Bericht zusammenstellen
async function berichtSeite(box, hier, { doc, b: bid }) {
  box.innerHTML = '<p class="hint">Wird geladen…</p>';
  const x = offen.get(doc) || await hole(doc, box, hier); if (!hier() || x === undefined) return;
  const alt = bid === 'neu' ? null : x?.berichte.find(b => b.id === bid);
  if (!x || (bid !== 'neu' && !alt)) { box.innerHTML = '<p class="be-leer">Diesen Bericht gibt es nicht mehr.</p>'; zurueck(box, x ? 'Einsatz' : 'Einsätze', () => zu(x && doc)); return; }
  let teile = [x];
  if (alt?.zweit) { const y = await D.einsatz(alt.zweit).catch(() => null); if (!hier()) return; if (y) teile.push(y); else toast('Der zweite Einsatz dieses Berichts ist nicht mehr vorhanden', 5000); }
  let a = B.angebot(teile);
  const b = alt ? { ...B.vorgabe(a), ...structuredClone(alt) } : { ...B.vorgabe(a), id: uid() }, neu = alt ? B.neueTeile(a, alt) : [];
  let gespeichert = JSON.stringify(b);
  const wahl = { l: new Set(b.l), f: new Set(b.f), p: new Set(b.p), log: new Set(b.log) };
  const stand = () => ({ ...b, ...Object.fromEntries(Object.entries(wahl).map(([k, s]) => [k, [...s]])) });
  const kopf = (n, k, l) => `<div class="be-wkopf"><h3>${n} <span data-n="${k}"></span></h3>${l ? `<button class="btn small" data-alle="${k}">Alle</button><button class="btn small" data-keine="${k}">Keine</button>` : ''}</div>`;
  const hak = (k, id) => `<input type="checkbox" data-w="${k}" value="${esc(id)}" ${wahl[k].has(id) ? 'checked' : ''}>`, frisch = id => (neu.includes(id) ? ' <em class="be-chip an">neu</em>' : '');
  const zeichne = () => {
    box.innerHTML = `<div class="be-kopf"><div><h2>Bericht zusammenstellen</h2><p>${esc(titel(x.e))} · ${fmtDate(x.e.start)}</p></div></div>
      ${neu.length ? `<p class="hint warn-box">Seit dem Speichern ${neu.length === 1 ? 'ist 1 Eintrag' : `sind ${neu.length} Einträge`} dazugekommen, unten mit „neu“ gekennzeichnet und noch nicht angehakt.</p>` : ''}
      <section class="be-card form"><label>Überschrift<input class="input" name="name" value="${esc(b.name)}" maxlength="60"></label>
        <div class="be-opt">${[['daten', 'Einsatzdaten'], ['mitteiler', 'Mitteiler nennen (Personendaten)'], ...(a.lage ? [['lage', 'Karte, Grundriss, Stärke und Wetter']] : []), ['sig', 'Unterschriften']].map(([k, n]) => `<label class="check"><input type="checkbox" data-o="${k}" ${b[k] ? 'checked' : ''}> ${n}</label>`).join('')}</div>
        <label>Mit dem Tagebuchführer unterschreibt<select class="input" name="rolle">${window.ED.ROLLEN.map(r => `<option ${r === b.rolle ? 'selected' : ''}>${r}</option>`).join('')}</select></label>${x.e.sig?.el?.png ? `<p class="hint">In der Doku hat der ${window.ED.sigRolle(x.e.sig)} unterschrieben. Bei anderer Auswahl bleibt das Feld zum Unterschreiben leer.</p>` : ''}</section>
      <section class="be-card">${kopf('Einsatztagebuch', 'l', a.notizen.length)}${a.notizen.length ? `<ol class="be-tl wahl">${mitTag(a.notizen, n => `<li><label>${hak('l', n.id)}${zeileHtml(n)}${frisch(n.id)}</label></li>`)}</ol>` : '<p class="hint">Keine Einträge.</p>'}</section>
      <section class="be-card">${kopf('Fotos', 'f', a.fotos.length)}${a.fotos.length ? `<div class="be-fotos wahl">${a.fotos.map(f => `<label>${hak('f', f.id)}<img data-f="${esc(f.id)}" alt="Foto ${f.nr}"><span><b>${f.nr}</b> ${fmtTime(f.ts)}${f.von ? ' · ' + esc(f.von) : ''}${frisch(f.id)}</span><small>${esc(f.kommentar || '')}</small></label>`).join('')}</div>` : '<p class="hint">Keine Fotos.</p>'}</section>
      ${a.prots.length ? `<section class="be-card">${kopf('Protokolle', 'p', a.prots.length)}<p class="hint">Kommen als Anlage hinter den Bericht.</p>${a.prots.map(p => `<label class="check">${hak('p', p.id)} ${esc(B.protName(p))}, ${fmtTime(p.ts)} Uhr${frisch(p.id)}</label>`).join('')}</section>` : ''}
      ${a.log.length ? `<details class="be-card" ${wahl.log.size ? 'open' : ''}><summary>${kopf('Aus dem Logfile', 'log', 0)}</summary><p class="hint">Nur was du anhakst, kommt in den Bericht, zum Beispiel ein Wechsel der Abschnittsleitung.</p><ol class="be-tl wahl klein">${mitTag(a.log, n => `<li><label>${hak('log', n.id)}${zeileHtml(n)}</label></li>`)}</ol></details>` : ''}
      <section class="be-card"><h3>Zweite Doku zum selben Einsatz</h3>${teile[1] ? `<div class="be-ber"><span><b>${esc(titel(teile[1].e))}</b><small>${fmtDateTime(teile[1].e.start)} Uhr</small></span><button class="btn small" data-k="ohne">Entfernen</button></div>` : '<p class="hint">Haben zwei Fahrzeuge getrennt dokumentiert, lassen sich beide in einem Bericht zusammenfassen.</p><button class="btn small" data-k="zweit">Einsatz dazunehmen</button>'}</section>
      <div class="be-fuss"><button class="btn" data-k="sichern">Speichern</button><button class="btn primary" data-k="pdf">PDF erstellen</button></div>`;
    zurueck(box, 'Einsatz', async () => { if (JSON.stringify(stand()) === gespeichert || await confirmDlg('Die Auswahl ist noch nicht gespeichert. Trotzdem zurück?', 'Verwerfen', true)) zu(doc); });
    bilderIn(box, a.fotos); zaehle();
  };
  const zaehle = () => { for (const [k, l] of [['l', a.notizen], ['f', a.fotos], ['p', a.prots], ['log', a.log]]) { const n = box.querySelector(`[data-n="${k}"]`); if (n) n.textContent = `${l.filter(y => wahl[k].has(y.id)).length} von ${l.length}`; } };
  const sichern = async () => {
    const d = { ...stand(), ts: Date.now(), von: U().accName || U().acc || '', bekannt: B.kennungen(a) };
    await D.berichtSpeichern(doc, d); const i = x.berichte.findIndex(y => y.id === d.id); if (i >= 0) x.berichte.splice(i, 1); x.berichte.unshift(d);
    gespeichert = JSON.stringify(stand());
    if (bid === 'neu') { bid = d.id; history.replaceState(null, '', `#e=${encodeURIComponent(doc)}&b=${encodeURIComponent(d.id)}`); }   // Neuladen öffnet denselben Bericht
  };
  const mitZweitem = (y, an) => { teile = y ? [x, y] : [x]; a = B.angebot(teile); b.zweit = y?.doc || ''; const da = new Set([...B.kennungen(a), ...a.log.map(n => n.id)]);
    for (const s of Object.values(wahl)) for (const id of s) if (!da.has(id)) s.delete(id);
    if (an) { const v = B.vorgabe(B.angebot([y])); for (const k of ['l', 'f', 'p']) v[k].forEach(id => wahl[k].add(id)); b.lage ||= a.lage; }
    zeichne(); };
  zeichne();
  box.addEventListener('change', ev => {
    const t = ev.target;
    if (t.dataset.w) { if (t.checked) wahl[t.dataset.w].add(t.value); else wahl[t.dataset.w].delete(t.value); zaehle(); }
    if (t.dataset.o) b[t.dataset.o] = t.checked;
    if (t.name === 'rolle') b.rolle = t.value;
    if (t.name === 'name') b.name = t.value.trim() || 'Einsatzbericht';
  });
  box.addEventListener('click', async ev => {
    const k = ev.target.closest('button')?.dataset; if (!k) return;
    for (const w of [k.alle, k.keine].filter(Boolean)) { $$(`[data-w="${w}"]`, box).forEach(i => { i.checked = !!k.alle; if (i.checked) wahl[w].add(i.value); else wahl[w].delete(i.value); }); zaehle(); }
    if (k.k === 'ohne') mitZweitem(null);
    if (k.k === 'zweit') zweitDlg(x, y => { if (hier()) mitZweitem(y, true); });
    if (k.k === 'sichern') { try { await sichern(); toast('Bericht gespeichert', 2500); } catch (err) { toast('Nicht gespeichert: ' + klar(err), 6000); } }
    if (k.k === 'pdf') {
      const s = stand(); sichern().catch(err => toast('Auswahl nicht gespeichert: ' + klar(err), 6000));
      machen('Bericht wird erstellt', p => B.erstellen(teile, s, quelle, p), B.dateiName(x.e, s.name, 'pdf'));
    }
  });
}
async function zweitDlg(x, fertig) {
  try { liste ||= await D.einsaetze(); } catch (err) { return toast(klar(err), 6000); }
  const nah = liste.filter(h => h.doc !== x.doc).sort((p, q) => Math.abs(p.start - x.e.start) - Math.abs(q.start - x.e.start)).slice(0, 12);
  const s = sheet({ title: 'Einsatz dazunehmen', body: `<p class="hint">Zeitlich nächste zuerst.</p>${nah.map(h => `<button class="list-btn" data-doc="${esc(h.doc)}"><b>${esc(titel(h))}</b> ${chips(h)}<br><small>${fmtDateTime(h.start)} Uhr${ortVon(h) ? ' · ' + esc(ortVon(h)) : ''}</small></button>`).join('') || '<p>Es gibt keinen weiteren Einsatz.</p>'}` });
  s.body.addEventListener('click', async e => {
    const doc = e.target.closest('[data-doc]')?.dataset.doc; if (!doc) return; s.close();
    try { const y = await D.einsatz(doc); if (y) fertig(y); else toast('Diesen Einsatz gibt es nicht mehr', 4000); } catch (err) { toast(klar(err), 6000); }
  });
}

DOKU.initDoku({ info: () => ({}), rahmen: () => null, offen: () => true }).catch(err => console.warn('Gemeinsame Doku', err));
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
start();
