// Oberfläche und Abläufe
(function () {
  const C = window.ED, { esc, p2, p3, fD, fT, fDT, Repo, DB, Media, Cloud } = C;
  const $ = s => document.querySelector(s), app = $('#app');
  const CFG = Object.assign({ tenant: '', clientId: '', folder: 'Einsatzdoku' }, window.EINSATZDOKU_CONFIG || {});
  // Foto-Empfehlung: was an jeder Einsatzstelle fotografiert werden sollte
  const SHOTS = [
    { k: 'id', t: 'Kennzeichen / Einsatzort', h: 'Kennzeichen der beteiligten Fahrzeuge oder Hausnummer des Einsatzorts', req: true },
  ];
  // Piktogramm: Hausnummernschild + Kfz-Kennzeichen
  const PICTO = '<svg viewBox="0 0 120 92" aria-hidden="true" focusable="false"><rect x="32" y="4" width="56" height="38" rx="6" fill="#1f4fa3"/><rect x="36" y="8" width="48" height="30" rx="4" fill="none" stroke="#fff" stroke-width="2"/><text x="60" y="32" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-weight="700" font-size="22" fill="#fff">12</text><rect x="4" y="52" width="112" height="34" rx="5" fill="#fff" stroke="#111" stroke-width="2.5"/><rect x="5.25" y="53.25" width="16" height="31.5" rx="4" fill="#0a3c9c"/><text x="13.3" y="80" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-weight="700" font-size="9" fill="#fff">D</text><text x="69" y="77" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-weight="700" font-size="21" fill="#111">ED F 112</text></svg>';
  // Piktogramm: Kamera (Kachel „Foto aufnehmen“)
  const CAM = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8.5A2.5 2.5 0 0 1 5.5 6h1.8l1.4-2h6.6l1.4 2h1.8A2.5 2.5 0 0 1 21 8.5v9a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z"/><circle cx="12" cy="12.8" r="3.8"/><circle cx="17.6" cy="9" r=".6" fill="currentColor"/></svg>';
  const FIELDS = C.FIELDS;
  // Logo und Name der Feuerwehr sind fest eingebaut
  const LOGO = 'icons/logo.png', WEHR = 'Freiwillige Feuerwehr Taufkirchen (Vils)';
  const { GASE, DEF_LIM } = Media;
  let st = { fahrzeug: '', tenant: '', clientId: '', folder: '', keepDays: 0, lim: { ...DEF_LIM }, messGeraet: '', messNr: '' };
  let logoImg = null, view = { name: 'home' }, cur = null, urls = [], pending = null, busy = {};

  const cfg = () => ({ tenant: st.tenant || CFG.tenant, clientId: st.clientId || CFG.clientId, folder: st.folder || CFG.folder || 'Einsatzdoku' });
  const toast = (t, ms = 3800) => { const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = t; document.body.append(d); setTimeout(() => d.remove(), ms); };
  function modal(html, cls = '') {
    const w = document.createElement('div'); w.className = 'ov';
    w.innerHTML = `<div class="dlg ${cls}" role="dialog" aria-modal="true">${html}</div>`;
    document.body.append(w); w.addEventListener('click', ev => { if (ev.target === w || ev.target.closest('[data-x]')) w.remove(); }); return w;
  }
  const ask = (text, ok, sub = '') => new Promise(r => {
    const m = modal(`<h2>${esc(text)}</h2>${sub ? `<p class="m0 mut">${esc(sub)}</p>` : ''}<div class="row end"><button class="btn g" data-x>Abbrechen</button><button class="btn p" id="ok">${esc(ok)}</button></div>`);
    m.querySelector('#ok').onclick = () => { m.remove(); r(true); };
    m.addEventListener('click', ev => { if (ev.target === m || ev.target.closest('[data-x]')) r(false); });
  });
  const url = b => { const u = URL.createObjectURL(b); urls.push(u); return u; };
  const clean = s => String(s).replace(/[^\w\-äöüÄÖÜß]+/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '');
  // Ein Ordner pro Einsatz (Datum + Einsatznummer), darin ein Unterordner pro Fahrzeug; Übungen getrennt
  const einsatzOrdner = e => { const d = new Date(e.start); return clean(`${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}_${e.nr || p2(d.getHours()) + p2(d.getMinutes()) + '_ohne_Nr'}`); };
  const fzName = () => clean(st.fahrzeug || 'Fahrzeug');
  // Dateinamen: Einsatznummer – Datum – Fahrzeug, z. B. B_1_1_1234567_2026-12-06_HLF_20_Foto_001.jpg
  const filePrefix = e => { const d = new Date(e.start), day = `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; return clean(e.nr ? `${e.nr}_${day}_${fzName()}` : `ohne_Nr_${day}_${p2(d.getHours())}${p2(d.getMinutes())}_${fzName()}`); };
  // forts: nach dem Hochladen wieder geöffnet; eigener Ordner, damit nichts vom ersten Teil überschrieben wird
  const folderName = e => `${e.uebung ? 'Übungen/' : ''}${einsatzOrdner(e)}/${fzName()}${e.forts ? '_Fortsetzung_' + fT(e.forts).replace(':', '') : ''}`;
  // Einbindung in die Lagekarte (gleiche Adresse): Einsatzdaten und Räume aus dem Grundriss
  const LK = (() => { try { return window.parent !== window && window.parent.Lagekarte ? window.parent.Lagekarte : null; } catch (e) { return null; } })();
  const lkId = (location.hash.match(/lk=([\w-]+)/) || [])[1] || null;
  const title = e => e.stichwort || e.schlagwort || `Einsatz ab ${fT(e.start)} Uhr`;
  const statusPill = e => (e.uebung ? '<span class="pill uebung">Übung</span> ' : '') + statusPill0(e);
  // Abgeschlossene Einsätze sind nur noch lesbar. ohneInhalt: hier wurde nichts dokumentiert, es gibt nichts hochzuladen
  const zu = e => e.locked || e.status !== 'offen';
  // Auf einem anderen Tablet abgeschlossen und alles in der gemeinsamen Doku: den Einsatzordner lädt das abschließende Tablet hoch
  const wartet = e => e.status === 'abgeschlossen' && !e.ohneInhalt && !(e.mit && e.zuVon && e.fertig);
  const geteilt = () => !!(LK && LK.dokuGeteilt && LK.dokuGeteilt());
  const statusPill0 = e => e.ohneInhalt && e.status === 'abgeschlossen' ? '<span class="pill">abgeschlossen</span>' : e.status === 'offen' ? '<span class="pill">läuft</span>' : e.status === 'abgeschlossen' && !wartet(e) ? '<span class="pill done">in der gemeinsamen Doku</span>' : e.status === 'hochgeladen' ? '<span class="pill done">in OneDrive</span>' : '<span class="pill wait">wartet auf Upload</span>';

  /* ---------- Einstellungen laden (nicht vertraulich, unverschlüsselt) ---------- */
  async function loadSettings() { try { const s = await DB.get('kv', 'settings'); if (s) { delete s.logo; delete s.wehr; delete s.lockMin; st = { ...st, ...s }; } } catch (e) {} Cloud.configure(cfg()); await loadLogo(); }
  async function saveSettings() { if (LK && LK.setVehicle && st.fahrzeug) LK.setVehicle(st.fahrzeug); await DB.put('kv', st, 'settings'); Cloud.configure(cfg()); }
  async function loadLogo() {
    if (logoImg) return;
    const i = new Image(); i.src = LOGO; try { await i.decode(); logoImg = i; } catch (e) {}
  }

  /* ---------- Altbestand mit PIN ----------
     Bis Version 2.3 wurden hochgeladene Einsätze mit einer PIN versiegelt. Wer noch so einen Einsatz auf dem
     iPad hat, gibt die alte PIN einmal ein – danach braucht er sie nie wieder. */
  function openOld(id) {
    return new Promise(res => {
      let ok = false;
      const m = modal(`<h2>Einmal die alte PIN eingeben</h2><p class="m0 mut">Dieser Einsatz wurde noch mit der früheren PIN gesperrt. Nach der Eingabe sind alle Einsätze auf diesem iPad ohne PIN offen.</p>
        <input type="password" id="rp" inputmode="numeric" maxlength="4" autocomplete="off" class="pinin" aria-label="Alte PIN">
        <div class="status err" id="rpe"></div>
        <div class="row between"><button class="btn g sm" id="rpd">PIN vergessen: vom iPad löschen</button><span class="row"><button class="btn g" data-x>Abbrechen</button><button class="btn p" id="rpok">Öffnen</button></span></div>`);
      const inp = m.querySelector('#rp'), er = m.querySelector('#rpe'); let run = false;
      const go = async () => {
        if (run) return;
        if (!/^\d{4}$/.test(inp.value)) return er.textContent = 'Bitte die 4-stellige PIN eingeben.';
        run = true; er.textContent = 'Einen Moment …';
        try { await C.unlockOld(inp.value); ok = true; m.remove(); }
        catch (e) { inp.value = ''; er.textContent = e.wait ? `Zu viele Fehlversuche. Bitte ${Math.ceil(e.wait / 60000)} Min. warten.` : e.message === 'pin' ? `Falsche PIN (${e.fails}. Versuch).` : 'Fehler: ' + e.message; }
        run = false;
      };
      m.querySelector('#rpok').onclick = go;
      inp.addEventListener('input', () => { if (inp.value.length === 4) go(); });
      inp.addEventListener('keydown', ev => { if (ev.key === 'Enter') go(); });
      m.querySelector('#rpd').onclick = async () => {
        if (!(await ask('Einsatz vom iPad löschen?', 'Endgültig löschen', 'Der Einsatz liegt bereits in OneDrive und bleibt dort erhalten.'))) return;
        await Repo.deleteEinsatz(id); await C.dropVault(); m.remove(); render();
      };
      new MutationObserver((_, o) => { if (!m.isConnected) { o.disconnect(); res(ok); } }).observe(document.body, { childList: true });
      setTimeout(() => inp.focus(), 50);
    });
  }

  async function startApp() {
    try { if (navigator.storage?.persist && !(await navigator.storage.persisted())) navigator.storage.persist().catch(() => {}); } catch (e) {}
    await C.dropVault();
    if (pending) {
      const p = pending; pending = null;
      if (p.error) toast('Anmeldung: ' + p.error, 6000);
      else { try { await Cloud.redeem(p.code, p.verifier); toast('Bei OneDrive angemeldet.'); } catch (e) { toast('Anmeldung fehlgeschlagen: ' + e.message, 6000); } }
    }
    await housekeeping();
    if (LK && lkId) await openLinked();
    await render();
    runQueue();
    // Schnittstelle für die Lagekarte: Einstellungen, Abschließen und ZIP aus dem Menü der Gesamt-App
    if (LK) {
      window.EDEmbed = {
        settings: () => settings(),
        // Für den Abgleich der gemeinsamen Doku (js/dokusync.js): offener Einsatz, Neues von anderen Tablets, Stand der Übertragung
        cur: id => (cur && view.name === 'einsatz' && cur.e.id === id ? cur.e : null),
        fern: id => { if (view.name !== 'einsatz') return render(); if (cur && cur.e.id === id) return auffrischen(); },
        stand: id => { if (cur && cur.e.id === id) zeigeStand(); },
        entfernt: id => { if (view.id === id) view = { name: 'home' }; render(); },
        // Tagebuch hat sich in der Lagekarte geändert
        diary: async () => {
          if (await wiederOeffnen()) return render();
          if (await mitAbschliessen()) { await render(); return runQueue(); }
          if (view.name === 'home' && lkClosed()) return render();
          if (view.name === 'einsatz' && cur && isLive(cur.e) && JSON.stringify(allNotes(cur.e, cur.notes)) !== tlShown) renderTL(); },
        fertig: async () => { if (await mitAbschliessen()) await render(); await lageJob; },
        close: async () => {
          if (lkId && (view.name !== 'einsatz')) { await openLinked(); await render(); }
          if (view.name === 'einsatz' && cur && cur.e && cur.e.status === 'offen') { await closeFlow(); return true; }
          // Schon in der Doku abgeschlossen: Lagekarte trotzdem als abgeschlossen markieren
          if (LK.onClosed) LK.onClosed(lkId);
          return false;
        },
        zip: async () => { if (lkId && view.name !== 'einsatz') { await openLinked(); await render(); } if (view.name === 'einsatz') return zipEinsatz(view.id); },
        status: async () => { const e = view.name === 'einsatz' ? await Repo.einsatz(view.id) : null; return { status: e?.status, cloud: Cloud.ready() ? (await Cloud.status()).in : null }; },
      };
      LK.dokuReady && LK.dokuReady();
    }
  }
  // Zum Einsatz der Lagekarte gehörenden Doku-Einsatz öffnen bzw. anlegen (Daten aus Lagekarte und Alarmfax)
  async function openLinked() {
    let e = (await Repo.einsaetze()).find(x => x.lk === lkId && !x.locked);
    const info = (LK.einsatz && LK.einsatz()) || {}, fax = (LK.takeFax && LK.takeFax(lkId)) || {};
    // Abgeschlossener und bereits in OneDrive versiegelter Einsatz: keinen neuen anlegen
    if (!e && LK.einsatz && LK.einsatz()?.closed) { view = { name: 'home' }; return; }
    if (!e) {
      e = C.neuerEinsatz(lkId, info, fax);
      await Repo.saveEinsatz(e);
    } else if (e.status === 'offen' && Object.keys(fax).length) { C.angaben(e, info, fax); await Repo.saveEinsatz(e); }
    view = { name: 'einsatz', id: e.id };
    cur = { e, fotos: await Repo.fotos(e.id), notes: await Repo.notizen(e.id) };
    // Beim Mitabschließen unterbrochen (App geschlossen): Kartenbilder nachholen
    await wiederOeffnen();
    if (!await mitAbschliessen() && e.mit && !e.lage && e.status === 'abgeschlossen' && lkClosed()) holeLage(e);
  }
  const lkClosed = () => { const x = LK && lkId && LK.einsatz && LK.einsatz(); return (x && x.id === lkId && x.closed) || null; };
  // Der Einsatz wurde in der Lagekarte abgeschlossen (meist auf einem anderen Tablet): die Doku dieses Geräts ebenso
  // abschließen, mit allem, was bis dahin erfasst ist, nur ohne Unterschriften
  // Ein Admin hat den Einsatz wieder geöffnet: weiterschreiben, beim nächsten Abschluss wird neu unterschrieben und hochgeladen
  async function wiederOeffnen() {
    const x = LK && lkId && LK.einsatz && LK.einsatz(), e = cur && cur.e;
    if (!x || x.id !== lkId || x.closed || !x.auf) return false;
    if (view.name === 'home') { if (!homeZu) return false; await openLinked(); return true; }
    if (!e || e.lk !== lkId || zu(e) !== true || e.locked || e.ende >= x.auf || busy[e.id]) return false;
    // endeAlt: Zeitpunkt des früheren Abschlusses, damit er auf anderen Tablets nicht wieder gilt
    e.status = 'offen'; e.endeAlt = Math.max(e.endeAlt || 0, e.ende || 0); e.auf = x.auf;
    if (e.sig) C.entferne(e, 'sig');
    for (const k of ['ende', 'sig', 'mit', 'ohneInhalt', 'lage', 'upload', 'fertig']) delete e[k];
    await Repo.saveEinsatz(e); return true;
  }
  let lageJob = null, homeZu = false;
  async function mitAbschliessen() {
    const e = cur && cur.e, t = lkClosed();
    if (!t || !e || e.lk !== lkId || e.status !== 'offen') return false;
    const { fotos, notes } = cur;
    document.querySelectorAll('.ov').forEach(o => o.remove());
    await flugAbgleich(e);
    if (e.status !== 'offen') return false;   // inzwischen von einem zweiten Aufruf erledigt
    C.uebernimm(e, live(e)); e.status = 'abgeschlossen'; e.ende = t; e.mit = true;
    if (!fotos.length && !notes.length && !Object.keys(e.fern || {}).length && !e.mess && !(e.prots || []).length) e.ohneInhalt = true;
    await Repo.saveEinsatz(e);
    holeLage(e);
    return true;
  }
  // Die Kartenbilder können dauern: Ansicht gleich sperren, nur der Upload wartet darauf
  function holeLage(e) {
    if (LK.report && !e.ohneInhalt) lageJob = LK.report().then(l => { e.lage = l; return Repo.saveEinsatz(e); }).catch(err => console.warn('Lage nicht übernommen', err));
  }
  // Hochgeladene Einsätze nach eingestellter Frist vom iPad löschen
  async function housekeeping() {
    for (const e of await Repo.einsaetze()) if (e.status === 'hochgeladen' && e.upload && Date.now() - e.upload.at >= (st.keepDays || 0) * 864e5 && (e.fertig || !geteilt())) await Repo.deleteEinsatz(e.id);
  }

  /* ---------- Ansichten ---------- */
  // Fahrzeug dieses iPads: gemeinsam mit der Lagekarte (dort „Mein Fahrzeug“)
  function syncVehicle() {
    try {
      const lk = LK && LK.vehicle ? LK.vehicle() : (JSON.parse(localStorage.getItem('lk:prefs') || '{}').myVeh || {}).text;
      if (lk && lk !== st.fahrzeug) st.fahrzeug = lk;
      else if (!lk && st.fahrzeug && LK && LK.setVehicle) LK.setVehicle(st.fahrzeug);
    } catch (e) {}
  }
  async function render() {
    syncVehicle(); C.von = st.fahrzeug || (LK && LK.geraet ? LK.geraet() : '');
    urls.forEach(u => URL.revokeObjectURL(u)); urls = [];
    $('#back').hidden = view.name === 'home';
    $('#hsub').textContent = st.fahrzeug ? 'Fahrzeug: ' + st.fahrzeug : 'Fahrzeug in den Einstellungen festlegen';
    await cloudChip();
    if (view.name === 'home') await renderHome(); else await renderEinsatz(view.id);
  }
  async function cloudChip() {
    const c = $('#cloud'); if (!Cloud.ready()) { c.hidden = true; return; }
    const s = await Cloud.status(); c.hidden = false;
    c.className = 'chip ' + (s.in ? 'ok' : 'no'); c.textContent = s.in ? `OneDrive bis ${new Date(s.until).toDateString() === new Date().toDateString() ? '' : 'morgen '}${fT(s.until)}` : 'OneDrive abgemeldet';
  }

  async function renderHome() {
    const list = (await Repo.einsaetze()).sort((a, b) => (a.status === 'offen' ? 0 : 1) - (b.status === 'offen' ? 0 : 1) || b.start - a.start);
    const cnt = await Promise.all(list.map(async e => { const [f, n] = await Repo.counts(e.id); return [f, C.eintraege(e, await (e.locked ? [] : Repo.notizen(e.id)), live(e)).length]; }));
    const waiting = list.filter(wartet).length, lkZu = lkClosed(), tb = lkZu ? (LK.diary(lkId) || []).filter(n => n.own) : [];
    homeZu = !!lkZu;
    app.innerHTML = `${st.fahrzeug ? '' : '<div class="note"><b>Fahrzeugname fehlt.</b> Bitte unter Einstellungen festlegen – er steht im Ordnernamen.</div>'}
    ${Cloud.ready() ? '' : '<div class="note"><b>OneDrive ist noch nicht eingerichtet.</b> Einsätze bleiben verschlüsselt auf dem iPad, bis der Upload eingerichtet ist.</div>'}
    ${waiting ? `<div class="note"><b>${waiting} Einsatz${waiting > 1 ? 'e warten' : ' wartet'} auf den Upload.</b> ${(await Cloud.status()).in ? 'Wird hochgeladen, sobald Internet da ist.' : 'Bitte bei OneDrive anmelden.'}</div>` : ''}
    ${lkZu ? `<div class="hero"><div><h2>Einsatz abgeschlossen</h2><p>Abgeschlossen am ${fDT(lkZu)} Uhr. Auf diesem Gerät liegt dazu keine eigene Dokumentation.</p></div>${geteilt() ? '<button class="btn p" id="zurbv">Berichtsverwaltung öffnen</button>' : ''}</div>
    <section class="card"><h3>Einsatztagebuch</h3><ol class="tl">${tb.slice().reverse().map(n => `<li class="${n.own ? 'own' : ''}"><time>${fT(n.ts)}</time><p><span class="tx">${esc(n.text)}</span>${n.bemerkung ? `<br><span class="small mut">Bemerkung: ${esc(n.bemerkung)}</span>` : ''}</p></li>`).join('') || '<li class="mut tl-empty">Keine Einträge.</li>'}</ol></section>`
      : `<div class="hero"><div><h2>Neuer Einsatz</h2><p>Ein Tipp legt den Einsatzordner an. Fotos und Tagebucheinträge werden sofort verschlüsselt gespeichert, die Einsatzdaten kommen beim Abschließen aus dem Alarmfax.</p></div><div class="row"><button class="btn p xl" id="neu">+ Neuer Einsatz</button><button class="btn g" id="neuu">+ Übung</button></div></div>`}
    <h3>Einsätze auf diesem iPad</h3>
    ${list.length ? `<ul class="list">${list.map((e, i) => `<li><button data-open="${esc(e.id)}" data-locked="${e.locked ? 1 : ''}"><span>${statusPill(e)}</span><span class="c">${cnt[i][0]} Fotos<br>${cnt[i][1]} Einträge</span><b>${e.locked ? '🔒 Einsatz vom ' + fD(e.start) : esc(title(e))}</b><span class="mut">${fDT(e.start)} Uhr${e.locked ? ' · mit alter PIN gesperrt' : (e.ort ? ' · ' + esc(e.ort) : '') + (e.nr ? ' · Nr. ' + esc(e.nr) : '')}</span></button></li>`).join('')}</ul>`
      : '<div class="empty">Keine Einsätze auf diesem iPad. Hochgeladene Einsätze werden automatisch entfernt.</div>'}`;
    if ($('#zurbv')) $('#zurbv').onclick = () => LK.berichte();
    if (!lkZu) $('#neuu').onclick = async () => { const e = { id: C.uid(), start: Date.now(), status: 'offen', uebung: true }; await Repo.saveEinsatz(e); view = { name: 'einsatz', id: e.id }; render(); };
    if (!lkZu) $('#neu').onclick = async () => { const e = { id: C.uid(), start: Date.now(), status: 'offen' }; await Repo.saveEinsatz(e); view = { name: 'einsatz', id: e.id }; render(); };
    app.querySelectorAll('[data-open]').forEach(b => b.onclick = async () => { if (b.dataset.locked && !(await openOld(b.dataset.open))) return; view = { name: 'einsatz', id: b.dataset.open }; render(); });
  }

  async function renderEinsatz(id) {
    const fotos = await Repo.fotos(id).catch(() => []), notes = await Repo.notizen(id).catch(() => []);
    const e = await Repo.einsatz(id); if (!e) { view = { name: 'home' }; return renderHome(); }
    cur = { e, fotos, notes }; await flugAbgleich(e); const open = e.status === 'offen';
    cur.gez = e.status;
    app.innerHTML = `<div class="ehead"><div>${statusPill(e)}<h2>${esc(title(e))}</h2><div class="mut">Beginn ${fDT(e.start)} Uhr${e.ende ? ' · Ende ' + fT(e.ende) + ' Uhr' : ''}<br>Ordner: ${esc(folderName(e))}</div><div class="stand" id="stand" role="status"></div></div>
      <div class="row">${open && !(LK && e.lk && LK.canClose && !LK.canClose()) ? '<button class="btn p" id="close">Einsatz abschließen</button>' : ''}<button class="btn g" id="del">Löschen</button></div></div>
    <div class="stack"><section class="card"><div class="cardh"><h3>Fotos (<span id="fotozahl">${fotos.length}</span>)</h3></div>
      <div class="grid" id="grid"></div></section>
      <section class="card"><h3>Einsatztagebuch</h3>
        ${open ? `<div class="tlin"><textarea id="nt" rows="3" placeholder="Eintrag: Lagemeldung, Maßnahme, Funkspruch … tippen oder diktieren"></textarea>
        <div class="tlside"><input type="text" id="nb" placeholder="Bemerkung (optional)" autocomplete="off">
        <div class="row"><button class="btn n" id="nsave">Mit Uhrzeit speichern</button></div>
        <p class="small mut m0">Diktieren: Mikrofon-Taste auf der iPad-Tastatur.</p></div></div>` : ''}
        <ol class="tl" id="tl"></ol>
        <details class="logf" id="logf"><summary>Logfile: Karte, Kräfte und Status</summary><div id="logl"></div></details></section>
      <section class="card" id="clcard"></section>
      <section class="card" id="protcard"></section>
      <section class="card" id="messcard" hidden></section>
      <div class="stack" id="protlist"></div>
      <section class="card edata"><div class="cardh m0"><h3>Einsatzdaten</h3>${open ? '<button class="btn sm" id="edit">Bearbeiten</button>' : ''}</div><div id="edata"></div></section>
      <section class="card" id="upcard"></section></div>`;
    holeListen(); renderGrid(); renderTL(); renderCL(); renderProtCard(); renderMess(); renderProts(); renderUpload(); zeigeStand(); renderDaten();
    $('#logf').ontoggle = renderLogf;
    const take = async (ev, shot) => {
      const files = [...ev.target.files]; ev.target.value = ''; if (!files.length) return;
      busy.cam = 1; toast('Foto wird gespeichert …', 1500);
      try { for (const file of files) { const { full, thumb } = await Media.prepare(file); await Repo.addFoto(id, 0, Date.now(), full, thumb, shot ? shot.k : '', shot ? shot.t : '', C.von); } }
      catch (err) { toast('Foto konnte nicht gespeichert werden: ' + err.message, 6000); }
      delete busy.cam; render();
    };
    if (open) $('#cam').onchange = ev => take(ev, null);
    app.querySelectorAll('[data-shot]').forEach(i => i.onchange = ev => take(ev, SHOTS.find(s => s.k === i.dataset.shot)));
    if (open) $('#nsave').onclick = async () => { const t = $('#nt').value.trim(); if (!t) return toast('Erst einen Eintrag eingeben oder diktieren.'); await addNote(t, $('#nb').value.trim()); $('#nt').value = ''; $('#nb').value = ''; renderTL(); };
    if (open) $('#edit').onclick = () => dataDialog(false);
    // In der Gesamt-App läuft der Knopf über denselben Abschluss wie Startmenü/Einstellungen der Lagekarte
    if ($('#close')) $('#close').onclick = () => (LK && e.lk && LK.close ? LK.close() : closeFlow());
    $('#del').onclick = async () => {
      const sub = e.status === 'hochgeladen' ? 'Der Einsatz liegt bereits in OneDrive.' : e.fertig || (geteilt() && e.sy && stand().st === 'ok' && !stand().offen) ? 'In der Berichtsverwaltung bleibt der Einsatz erhalten.' : 'Achtung: Dieser Einsatz ist bisher nur auf diesem iPad gespeichert!';
      if (!(await ask('Einsatz vom iPad löschen?', 'Endgültig löschen', sub))) return;
      await Repo.deleteEinsatz(id); view = { name: 'home' }; render();
    };
  }

  function renderDaten() {
    const el = $('#edata'), e = cur.e, data = FIELDS.filter(([k]) => e[k]); if (!el) return;
    el.innerHTML = data.length ? `<div class="dgrid">${data.map(([k, l, w]) => `<div class="di${w ? ' w' : ''}"><dt>${l}</dt><dd>${esc(e[k])}</dd></div>`).join('')}</div>` : '<p class="mut">Noch leer – wird beim Abschließen aus dem Alarmfax übernommen.</p>';
  }
  async function renderGrid() {
    const g = $('#grid'), ro = zu(cur.e), sh = SHOTS[0], has = cur.fotos.some(f => f.tag === sh.k);
    g.innerHTML = (has || ro ? '' : `<label class="ph shotph"><input type="file" accept="image/*" capture="environment" hidden data-shot="${sh.k}"><span class="pic">${PICTO}</span><span class="pm"><b>${esc(sh.t)} fotografieren</b> <span class="pill">Pflicht</span><span class="small mut">${esc(sh.h)}</span></span></label>`)
      + (ro ? (cur.fotos.length ? '' : '<p class="mut m0">Keine Fotos.</p>') : `<label class="ph camph"><input type="file" accept="image/*" capture="environment" hidden id="cam"><span class="pic">${CAM}</span><span class="pm"><b>Foto aufnehmen</b><span class="small mut">${cur.fotos.length ? 'Weiteres Foto vom Einsatz' : 'Noch kein Foto – antippen, um die Kamera zu öffnen'}</span></span></label>`)
      + cur.fotos.map(f => `<article class="ph" data-id="${esc(f.id)}"><button class="thumb" data-a="big" aria-label="Foto ${f.nr} groß anzeigen"><img alt=""><span class="nr">${p3(f.nr)}</span>${f.tag === sh.k ? `<span class="tagb" title="${esc(sh.t)}">${PICTO}</span>` : ''}</button>
      <div class="pm"><small class="mut">${fDT(f.ts)} Uhr${f.von ? ' · ' + esc(f.von) : ''}</small>${ro ? `<p class="m0">${esc(f.kommentar)}</p>` : `<textarea rows="2" placeholder="Kommentar zum Foto …">${esc(f.kommentar)}</textarea><div class="row"><button class="btn sm g" data-a="delf">Löschen</button></div>`}</div></article>`).join('');
    for (const el of g.querySelectorAll('article.ph')) {
      const f = cur.fotos.find(x => x.id === el.dataset.id), ta = el.querySelector('textarea'); let tm;
      if (!ro) ta.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(() => { f.kommentar = ta.value; Repo.saveFotoMeta(f); }, 400); });
      el.querySelector('[data-a=big]').onclick = async () => modal(`<img src="${url(await Repo.full(f.id))}" alt="Foto ${f.nr}"><div class="row between"><b>Foto ${p3(f.nr)} · ${fDT(f.ts)} Uhr</b><button class="btn" data-x>Schließen</button></div>${f.kommentar ? `<p class="m0">${esc(f.kommentar)}</p>` : ''}`, 'big');
      if (!ro) el.querySelector('[data-a=delf]').onclick = async () => { if (!(await ask(`Foto ${p3(f.nr)} löschen?`, 'Löschen', geteilt() ? 'Es verschwindet auf allen Geräten.' : ''))) return; C.entferne(cur.e, 'f:' + f.id); await DB.del('fotos', f.id); await Repo.saveEinsatz(cur.e); render(); };
    }
    for (const el of g.querySelectorAll('article.ph')) { try { el.querySelector('img').src = url(await Repo.thumb(el.dataset.id)); } catch (e) {} }
  }
  /* ---------- Einsatztagebuch ----------
     In der Lagekarte gibt es ein gemeinsames Tagebuch für alle Tablets (LK.diary). Die Doku zeigt es zusammen mit den
     Einträgen, die nur auf diesem Gerät liegen (ohne Lagekarte oder aus älteren Versionen), und hebt eine Kopie davon
     im verschlüsselten Einsatz auf (e.verlauf), damit nichts fehlt, wenn der Einsatz in der Lagekarte gelöscht ist.
     Was die Lagekarte selbst festhält (Zeichen, Status), steht nicht im Tagebuch, sondern im Logfile. */
  const isLive = e => !!(LK && LK.diary && e.lk && e.status === 'offen');
  const live = e => (isLive(e) ? LK.diary(e.lk) : null);
  const allNotes = (e, notes) => C.eintraege(e, notes, live(e));
  async function addNote(text, bem = '') {
    const e = cur.e, x = isLive(e) ? LK.diaryAdd(e.lk, text, bem) : null;
    if (x) return x.id;
    const n = await Repo.addNotiz(e.id, text, bem); cur.notes.push(n); return n.id;
  }
  async function editNote(id, v, nachtrag) {
    const n = cur.notes.find(x => x.id === id);
    if (!n && isLive(cur.e) && LK.diaryEdit(cur.e.lk, id, { t: v.ts, text: v.text, bem: v.bemerkung }, nachtrag)) return true;
    const alt = allNotes(cur.e, cur.notes).find(x => x.id === id); if (!alt) return false;
    const neu = { ...alt, ...v, ed: Math.max(Date.now(), alt.ed + 1) };
    if (nachtrag && v.ts !== alt.ts && !alt.erfasst) neu.erfasst = alt.ts;
    if (!n) { const { id: _, own: _o, ...x } = neu; (cur.e.fern || (cur.e.fern = {}))[id] = x; await Repo.saveEinsatz(cur.e); return true; }   // auf einem anderen Gerät geschrieben
    Object.assign(n, neu); await Repo.saveNotiz(cur.e.id, n); return true;
  }
  async function delNote(id) {
    C.entferne(cur.e, 'l:' + id);
    if (cur.notes.some(n => n.id === id)) { await DB.del('notizen', id); cur.notes = cur.notes.filter(n => n.id !== id); }
    else if (isLive(cur.e)) LK.diaryDel(cur.e.lk, id);
    await Repo.saveEinsatz(cur.e); return true;
  }
  let keepT = null, tlShown = '';
  function keepDiary() {
    clearTimeout(keepT);
    keepT = setTimeout(async () => {
      const e = cur && cur.e; if (!e || !isLive(e)) return;
      if (C.uebernimm(e, live(e))) await Repo.saveEinsatz(e);
    }, 1000);
  }
  function renderTL() {
    const tl = $('#tl'); if (!tl) return;
    const e = cur.e, list = allNotes(e, cur.notes), can = () => !zu(e);
    tlShown = JSON.stringify(list); keepDiary();
    tl.innerHTML = list.length ? list.slice().reverse().map(n => `<li class="own"><time>${fT(n.ts)}</time><p><span class="tx">${esc(n.text)}</span>${n.von ? ` <span class="small mut">${esc(n.von)}</span>` : ''}${n.bemerkung ? `<br><span class="small mut">Bemerkung: ${esc(n.bemerkung)}</span>` : ''}${n.erfasst ? `<br><span class="small mut">nachgetragen, erfasst ${fT(n.erfasst)} Uhr</span>` : ''}${can(n) ? `<br><button class="lnk" data-t="${esc(n.id)}">Uhrzeit ändern</button>` : ''}</p>${can(n) ? `<button class="x" data-n="${esc(n.id)}" aria-label="Eintrag löschen">✕</button>` : ''}</li>`).join('') : zu(e) ? '<li class="mut tl-empty">Keine Einträge.</li>' : '<li class="mut tl-empty">Noch keine Einträge. Jeder Eintrag bekommt beim Speichern Datum und Uhrzeit.</li>';
    tl.querySelectorAll('[data-t]').forEach(b => b.onclick = () => timeDialog(list.find(n => n.id === b.dataset.t)));
    tl.querySelectorAll('[data-n]').forEach(b => b.onclick = async () => { if (!(await ask('Eintrag löschen?', 'Löschen', isLive(e) || geteilt() ? 'Er verschwindet auf allen Tablets dieses Einsatzes.' : ''))) return; await delNote(b.dataset.n); renderTL(); });
    renderLogf();
  }
  function renderLogf() {
    const d = $('#logf'); if (!d) return;
    const l = C.logzeilen(cur.e, live(cur.e)); d.hidden = !l.length;
    if (d.open) $('#logl').innerHTML = `<ol class="tl">${l.reverse().map(n => `<li><time>${fT(n.ts)}</time><p>${esc(n.text)}${n.von ? ` <span class="small mut">${esc(n.von)}</span>` : ''}</p></li>`).join('')}</ol>`;
  }

  /* ---------- Gemeinsame Doku: Stand der Übertragung, Neues von anderen Tablets ---------- */
  C.onNeu = id => { if (geteilt()) LK.dokuNeu(id); };
  C.holen = LK && LK.dokuFoto ? (id, art) => LK.dokuFoto(id, art) : null;
  const stand = () => (LK && LK.dokuStand && cur ? LK.dokuStand(cur.e.id) : { st: 'lokal', offen: 0 });
  function zeigeStand() {
    const el = $('#stand'); if (!el || !cur) return;
    const s = stand(), wart = s.offen ? `${s.offen} Foto${s.offen > 1 ? 's' : ''} noch nicht übertragen` : '';
    const [art, text] = !LK ? ['', ''] : s.st === 'lokal' ? ['warn', cur.e.zentralWeg ? 'In der Berichtsverwaltung gelöscht, nur noch auf diesem Gerät' : 'Fotos und Protokolle bleiben auf diesem Gerät (nicht mit einem Konto der Einheit angemeldet)']
      : s.st === 'offline' ? ['warn', `Kein Netz, wird nachgeholt${wart ? ': ' + wart : ''}`] : s.st === 'err' ? ['err', `Gemeinsame Doku: ${s.msg || 'Fehler'}`]
      : s.st === 'busy' ? ['', wart ? `Wird übertragen: ${wart}` : 'Gemeinsame Doku wird abgeglichen …'] : ['ok', 'Gemeinsame Doku: alle Führungskräfte sehen denselben Stand'];
    el.className = 'stand ' + art; el.textContent = text;
  }
  // Nur Abschnitte neu zeichnen, in denen gerade niemand tippt; die übrigen folgen, sobald das Feld verlassen wird
  const offenT = new Set();
  async function auffrischen() {
    const c = cur; if (!c) return;
    if (c.e.status !== c.gez) return document.querySelector('.ov') ? null : render();   // inzwischen abgeschlossen
    c.fotos = await Repo.fotos(c.e.id); c.notes = await Repo.notizen(c.e.id);
    if (cur !== c || view.name !== 'einsatz') return;
    if (Date.now() - clZeit > 6e4) holeListen();
    for (const [sel, fn] of [['#grid', renderGrid], ['#tl', renderTL], ['#clcard', () => renderCL()], ['#protcard', renderProtCard], ['#messcard', renderMess], ['#protlist', () => renderProts()], ['#edata', renderDaten]]) {
      const el = $(sel); if (!el) continue;
      if (el.contains(document.activeElement) && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) offenT.add(sel); else { offenT.delete(sel); fn(); }
    }
    const h = $('#fotozahl'); if (h) h.textContent = c.fotos.length;
  }
  document.addEventListener('focusout', () => { if (offenT.size) setTimeout(auffrischen, 600); });

  /* ---------- Messprotokoll Mehrgasmessgerät ---------- */
  const num = v => { const x = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(x) ? x : null; };
  const fmtN = v => v == null ? '–' : v.toLocaleString('de-DE', { maximumFractionDigits: 2 });
  const lim = () => ({ ...DEF_LIM, ...(st.lim || {}) });
  const level = (k, v) => { const L = lim(); if (v == null) return 0; if (k === 'o2') return (L.o2min != null && v < L.o2min) || (L.o2max != null && v > L.o2max) ? 2 : 0; return L[k + 'A2'] != null && v >= L[k + 'A2'] ? 2 : L[k + 'A1'] != null && v >= L[k + 'A1'] ? 1 : 0; };
  const alarmText = v => GASE.map(g => { const l = level(g.k, v[g.k]); return l ? `${g.n} ${g.k === 'o2' ? 'außerhalb Grenzwert' : 'A' + l}` : ''; }).filter(Boolean).join(', ');
  // Im Einsatztagebuch steht nur ein Eintrag „Letzte Messung“, der mit jeder Messung mitwandert
  async function syncLastNote() {
    const e = cur.e, M = e.mess, last = M.list[M.list.length - 1];
    if (!last) { if (M.lastNote) { await delNote(M.lastNote); M.lastNote = null; } return; }
    const text = `Letzte Messung (Messprotokoll Mehrgasmessgerät): ${last.ort}`, bemerkung = `${M.list.length} Messung${M.list.length > 1 ? 'en' : ''} – Werte im separaten Messprotokoll`;
    if (!M.lastNote || !(await editNote(M.lastNote, { ts: last.ts, text, bemerkung }, false))) M.lastNote = await addNote(text, bemerkung);
  }
  async function renderMess() {
    const c = $('#messcard'), e = cur.e; if (!c) return;
    c.hidden = !e.mess;
    if (!e.mess) { c.innerHTML = ''; return; }
    const M = e.mess, L = lim(), orte = [...new Set(M.list.slice().reverse().map(r => r.ort))];
    // Räume aus dem Grundriss der Lagekarte (nur wenn die Doku dort geöffnet ist)
    let rooms = []; try { rooms = (LK && LK.rooms ? LK.rooms() : []).map(r => ({ ort: `${r.label || r.nr} (${r.floor})`, search: r.search })); } catch (err) {}
    c.innerHTML = `<div class="cardh"><h3>Messprotokoll</h3><span class="small mut">Mehrgasmessgerät</span></div>
      <div class="fg">
        <label>Gerät<input type="text" id="mg" value="${esc(M.geraet)}" placeholder="z. B. Dräger X-am 2500"></label>
        <label>Gerätenummer<input type="text" id="mn" value="${esc(M.nr)}"></label>
        <label>Anzeigetest (Bump-Test)<input type="text" id="mt" value="${esc(M.test)}" placeholder="z. B. heute 21:05, bestanden"></label>
        <label>Messender<input type="text" id="mm" value="${esc(M.messender)}" placeholder="Name"></label>
      </div>
      <div class="step mt"><b>Messung erfassen</b>
        <div class="fg">${orte.length ? `<label class="w">Bereits gemessen an<select id="mos"><option value="">– Messort wählen –</option>${orte.map(o => `<option>${esc(o)}</option>`).join('')}</select></label>` : ''}
        ${rooms.length ? `<label class="w">Raum aus dem Grundriss<select id="mraum"><option value="">– Raum wählen –</option>${rooms.map(r => `<option value="${esc(r.ort)}">${esc(r.ort)}${r.search ? ' · ' + ['', '1× durchsucht', '2× durchsucht'][r.search] : ''}</option>`).join('')}</select></label>` : ''}
        <label class="w">Messort<input type="text" id="mo" list="mol" autocomplete="off" placeholder="z. B. Keller, Treppenraum EG, Eingang"><datalist id="mol">${[...new Set([...orte, ...rooms.map(r => r.ort)])].map(o => `<option value="${esc(o)}">`).join('')}</datalist></label>
        <div class="gasrow">${GASE.map(g => `<label><span>${g.n} <span class="mut small">${g.u}</span></span><input type="text" inputmode="decimal" id="mv_${g.k}" autocomplete="off"></label>`).join('')}</div>
        <label class="w">Bemerkung<input type="text" id="mb" placeholder="optional"></label></div>
        <div class="row"><button class="btn n" id="msave">Messung mit Uhrzeit speichern</button><span class="small mut">Ins Einsatztagebuch kommen nur Beginn und letzte Messung.</span></div></div>
      ${M.list.length ? `<div class="scroll mt"><table class="mtab"><thead><tr><th>Nr.</th><th>Zeit</th><th>Messort</th>${GASE.map(g => `<th>${g.n}<br><span class="mut">${g.u}</span></th>`).join('')}<th>Bemerkung</th><th></th></tr></thead><tbody>
        ${M.list.map((r, i) => `<tr><td>${i + 1}</td><td>${fT(r.ts)}</td><td>${esc(r.ort)}</td>${GASE.map(g => `<td class="lv${level(g.k, r.v[g.k])}">${fmtN(r.v[g.k])}</td>`).join('')}<td>${esc(r.bem)}</td><td><button class="x" data-m="${esc(r.id)}" aria-label="Messung löschen">✕</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="small mut">Noch keine Messungen.</p>'}
      <p class="small mut m0 mt">Alarmschwellen: O2 &lt; ${fmtN(L.o2min)} bzw. &gt; ${fmtN(L.o2max)} Vol-% · CO A1 ${fmtN(L.coA1)} / A2 ${fmtN(L.coA2)} ppm · H2S A1 ${fmtN(L.h2sA1)} / A2 ${fmtN(L.h2sA2)} ppm · Ex A1 ${fmtN(L.exA1)} / A2 ${fmtN(L.exA2)} %UEG (Einstellungen). Gelb = A1, Rot = A2.</p>`;
    if (zu(e)) {
      c.querySelector('.step').remove(); c.querySelectorAll('.x').forEach(b => b.remove()); c.querySelectorAll('input').forEach(i => { i.disabled = true; });
      return;
    }
    if ($('#mraum')) $('#mraum').onchange = ev => { if (ev.target.value) { $('#mo').value = ev.target.value; $('#mv_o2').focus(); } };
    if ($('#mos')) $('#mos').onchange = ev => { if (ev.target.value) { $('#mo').value = ev.target.value; $('#mv_o2').focus(); } };
    for (const [id, k] of [['#mg', 'geraet'], ['#mn', 'nr'], ['#mt', 'test'], ['#mm', 'messender']]) $(id).onchange = async ev => { M[k] = ev.target.value.trim(); await Repo.saveEinsatz(e); };
    $('#msave').onclick = async () => {
      const v = {}; let any = false; for (const g of GASE) { v[g.k] = num($('#mv_' + g.k).value); if (v[g.k] != null) any = true; }
      const ort = $('#mo').value.trim(); if (!any) return toast('Bitte mindestens einen Messwert eintragen.'); if (!ort) return toast('Bitte den Messort angeben.');
      const bem = $('#mb').value.trim(), al = alarmText(v);
      const txt = `Messung ${ort}: ` + GASE.filter(g => v[g.k] != null).map(g => `${g.n} ${fmtN(v[g.k])} ${g.u}`).join(' · ');
      M.lim = lim(); M.list.push({ id: C.uid(), ts: Date.now(), ort, v, bem }); await syncLastNote(); await Repo.saveEinsatz(e);
      renderTL(); renderMess(); if (al) toast('Achtung: ' + al, 6000);
    };
    c.querySelectorAll('[data-m]').forEach(b => b.onclick = async () => {
      if (!(await ask('Messung löschen?', 'Löschen'))) return;
      M.list = M.list.filter(x => x.id !== b.dataset.m);
      await syncLastNote(); await Repo.saveEinsatz(e); renderTL(); renderMess();
    });
  }

  // Abschluss: Pflichtfoto prüfen, dann Abschlussdialog (Fax, Daten, Unterschriften)
  async function closeFlow() {
    const miss = SHOTS.filter(s => s.req && !cur.fotos.some(f => f.tag === s.k));
    if (miss.length && !(await ask('Pflichtfoto fehlt', 'Trotzdem abschließen', `Es gibt noch kein Foto: ${miss.map(s => s.t).join(', ')}.`))) return;
    dataDialog(true);
  }
  /* ---------- Protokoll einfügen: Messprotokoll, Lagebesprechung, Hochvoltspeicher ---------- */
  const PROT = Media.PROT;
  const PCHOICE = [
    ['mess', 'Messprotokoll', 'Mehrgasmessgerät: O2, CO, H2S, Ex – Messungen mit Uhrzeit und Messort'],
    ['lb', 'Lagebesprechung', 'Teilnehmer, Lage, Beurteilung, Entschluss, Aufträge, nächste Besprechung'],
    ['hv', 'Hochvoltspeicher', 'Elektro-/Hybridfahrzeug: Sicherung, Zustand Akku, Temperaturmessungen, Übergabe'],
  ];
  /* Flugprotokolle aus dem Flugcheck (gleiches Gerät, localStorage fc:checks): Einsatzflüge dieses Einsatzes, sobald gelandet wurde.
     Die Doku behält eine Kopie. e.flugWeg merkt sich hier gelöschte, damit sie nicht wiederkommen. Übungen bleiben außen vor. */
  async function flugAbgleich(e) {
    if (!e.lk || e.status !== 'offen' || e.uebung) return false;
    let l = []; try { l = JSON.parse(localStorage.getItem('fc:checks')) || []; } catch (err) { return false; }
    let neu = false;
    for (const c of l) {
      if (c.lk !== e.lk || c.art !== 'einsatz' || !c.prot || (e.flugWeg || []).includes(c.id)) continue;
      const alt = (e.prots || []).find(x => x.fc === c.id);
      if (alt) { if (JSON.stringify(alt.teile) !== JSON.stringify(c.prot.teile)) { alt.teile = c.prot.teile; neu = true; } continue; }
      const pr = { id: C.uid(), type: 'flug', fc: c.id, ts: c.prot.ts, teile: c.prot.teile, v: {}, rows: {} };
      (e.prots || (e.prots = [])).push(pr); neu = true;
      const text = `Drohnenflug ${c.prot.drohne}`, bem = 'Details im separaten Flugprotokoll';
      pr.note = await addNote(text, bem); await editNote(pr.note, { ts: pr.ts, text, bemerkung: bem }, false);
    }
    if (neu) await Repo.saveEinsatz(e);
    return neu;
  }
  // Flugcheck in einem zweiten Fenster offen
  window.addEventListener('storage', async ev => { if (ev.key === 'fc:checks' && view.name === 'einsatz' && cur && await flugAbgleich(cur.e)) { renderTL(); renderProtCard(); renderProts(); } });
  /* ---------- Checklisten ----------
     Vorlagen kommen aus der Lagekarte (js/checklisten.js). Eine begonnene Liste ist ein Protokoll der Art „cl“ mit eigener Kopie der Punkte,
     damit spätere Änderungen der Vorlage sie nicht verändern. Aufbau siehe Media.PROT.cl. */
  const ohneCl = e => (e.prots || []).filter(p => p.type !== 'cl');
  let cl = { list: [], einst: { art: 'alle', eigene: true } }, clZeit = 0, clOffen = null;   // clOffen: Kennung der aufgeklappten Liste
  function holeListen() {
    if (!LK || !LK.checklisten) return;
    clZeit = Date.now();
    cl = LK.checklisten(n => { cl = n; const c = $('#clcard'); if (!c || !cur) return; if (c.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') offenT.add('#clcard'); else renderCL(); });
  }
  // Einstellung der Einheit kann sich im Einsatz ändern (Verwaltung › Checklisten)
  document.addEventListener('visibilitychange', () => { if (!document.hidden && view.name === 'einsatz' && cur) { holeListen(); auffrischen(); } });
  function renderCL() {
    const c = $('#clcard'), e = cur.e; if (!c) return;
    const ro = zu(e), da = (e.prots || []).filter(p => p.type === 'cl'), text = [e.stichwort, e.schlagwort].filter(Boolean).join(' ');
    const aus = cl.einst.art === 'aus', eigene = cl.einst.eigene;   // ausgeschaltet: begonnene Listen bleiben bedienbar, neue gibt es nicht
    const frei = LK && LK.clAngebot ? LK.clAngebot(cl.list, cl.einst, text).filter(l => !da.some(p => p.v.src === l.id)) : [];
    c.hidden = !da.length && (ro || aus || !(frei.length || eigene)); if (c.hidden) { c.innerHTML = ''; return; }
    c.innerHTML = `<div class="cardh m0"><h3>Checklisten</h3></div>
      ${ro || aus || !(frei.length || eigene) ? '' : `<div class="clneu mt">${frei.map(l => `<button class="btn${l.passt ? ' n' : ''}" data-neu="${esc(l.id)}">${esc(l.name)}</button>`).join('')}${eigene ? '<button class="btn g" data-neu="">Leere Liste</button>' : ''}</div>
      <p class="small mut m0 mt">${frei.some(l => l.passt) ? 'Dunkel: passt zum Einsatzstichwort. ' : ''}Antippen beginnt die Liste, sie erscheint auf den Tablets aller Führungskräfte.</p>`}
      ${da.map(p => {
        const { n, ok } = Media.clStand(p), fertig = n && ok === n;
        return `<details class="prot cl mt" data-cl="${esc(p.id)}" ${p.id === clOffen ? 'open' : ''}><summary><h3>${esc(p.v.name || 'Checkliste')}</h3><span class="pill ${fertig ? 'done' : 'wait'}">${fertig ? 'fertig' : `${ok} von ${n}`}</span></summary>
        ${(p.rows.punkte || []).map(x => {
          if (x.k) return `<h4 class="ph4">${esc(x.t)}</h4>`;
          const h = p.v['p_' + x.id];
          return `<div class="clz${h ? ' ' + h.s : ''}"><button class="clp" data-p="${esc(x.id)}" role="checkbox" aria-checked="${h ? 'true' : 'false'}" ${ro ? 'disabled' : ''}><i>${h ? (h.s === 'n' ? '–' : '✓') : ''}</i><span>${esc(x.t)}${h ? `<small>${h.s === 'n' ? 'entfällt, ' : ''}${fT(h.ts)} Uhr${h.von ? ' · ' + esc(h.von) : ''}</small>` : ''}</span></button>
            ${ro || h ? '' : `<button class="btn sm g" data-n="${esc(x.id)}">Entfällt</button>`}</div>`;
        }).join('')}
        ${ro ? '' : `${eigene ? `<div class="cladd"><input type="text" placeholder="Eigener Punkt" autocomplete="off" aria-label="Eigener Punkt"><button class="btn sm" data-add>Hinzufügen</button></div>` : ''}
        <div class="row end mt"><button class="btn sm g" data-weg>Checkliste löschen</button></div>`}</details>`;
      }).join('')}`;
    c.querySelectorAll('[data-neu]').forEach(b => b.onclick = () => neueCL(cl.list.find(l => l.id === b.dataset.neu)));
    for (const d of c.querySelectorAll('[data-cl]')) {
      const id = d.dataset.cl, hol = () => e.prots.find(x => x.id === id);   // der Abgleich kann den Eintrag inzwischen ersetzt haben
      const sichern = async () => { clOffen = id; await Repo.saveEinsatz(e); renderCL(); };
      const setze = (p, s) => { hol().v['p_' + p] = s ? { s, ts: Date.now(), von: C.von || '' } : ''; return sichern(); };
      d.ontoggle = () => { if (d.open) clOffen = id; else if (clOffen === id) clOffen = null; };
      d.querySelectorAll('[data-p]').forEach(b => b.onclick = async () => {
        const h = hol()?.v['p_' + b.dataset.p];
        if (h && !(await ask('Haken entfernen?', 'Entfernen', `Die Uhrzeit ${fT(h.ts)} Uhr geht dabei verloren.`))) return;
        if (hol()) await setze(b.dataset.p, h ? '' : 'ok');
      });
      d.querySelectorAll('[data-n]').forEach(b => b.onclick = () => setze(b.dataset.n, 'n'));
      if (ro) continue;
      const inp = d.querySelector('.cladd input'), dazu = async () => {
        const t = inp.value.trim(); if (!t) return toast('Erst einen Punkt eintragen.');
        const r = hol().rows; r.punkte = [...(r.punkte || []), { id: C.uid(), t }]; await sichern();
        document.querySelector(`[data-cl="${id}"] .cladd input`)?.focus();
      };
      if (inp) { d.querySelector('[data-add]').onclick = dazu; inp.onkeydown = ev => { if (ev.key === 'Enter') dazu(); }; }
      d.querySelector('[data-weg]').onclick = async () => {
        const p = hol(); if (!p || !(await ask(`Checkliste „${p.v.name}“ löschen?`, 'Löschen', 'Alle Haken dieser Liste gehen verloren.'))) return;
        e.prots = e.prots.filter(x => x.id !== id); C.entferne(e, 'p:' + id);
        if (p.note) await delNote(p.note);
        await Repo.saveEinsatz(e); renderTL(); renderCL();
      };
    }
  }
  async function neueCL(l) {
    const e = cur.e, name = l ? l.name : 'Eigene Liste';
    const nid = await addNote(`Checkliste „${name}“ begonnen`, 'Punkte mit Uhrzeit in der separaten Checkliste');
    const pr = { id: C.uid(), type: 'cl', ts: Date.now(), v: { name, src: l ? l.id : '' }, rows: { punkte: (l ? l.p : []).map(x => ({ id: C.uid(), ...x })) }, note: nid };
    (e.prots || (e.prots = [])).push(pr); clOffen = pr.id; await Repo.saveEinsatz(e);
    renderTL(); renderCL(); document.querySelector(`[data-cl="${pr.id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function renderProtCard() {
    const c = $('#protcard'), e = cur.e; if (!c) return;
    const n = (e.mess ? 1 : 0) + ohneCl(e).length;
    c.innerHTML = `<div class="cardh m0"><h3>Protokolle${n ? ` (${n})` : ''}</h3>${zu(e) ? '' : '<button class="btn n" id="pnew">Protokoll einfügen</button>'}</div>
      <p class="small mut m0 mt">Messprotokoll, Lagebesprechung oder Hochvoltspeicher. Das Flugprotokoll der Drohne kommt von selbst aus dem Flugcheck dieses Geräts. Jedes Protokoll wird als eigene PDF-Datei im Einsatzordner abgelegt; im Einsatztagebuch steht ein Hinweis.</p>`;
    if ($('#pnew')) $('#pnew').onclick = () => {
      const m = modal(`<h2>Protokoll einfügen</h2><div class="pchoice">${PCHOICE.map(([k, t, h]) => `<button class="pch" data-p="${k}" ${k === 'mess' && e.mess ? 'disabled' : ''}><b>${t}</b><span class="small mut">${k === 'mess' && e.mess ? 'schon angelegt – siehe unten' : h}</span></button>`).join('')}</div><div class="row end"><button class="btn g" data-x>Abbrechen</button></div>`);
      m.querySelectorAll('[data-p]').forEach(b => b.onclick = async () => { m.remove(); await addProt(b.dataset.p); });
    };
  }
  async function addProt(k) {
    const e = cur.e;
    if (k === 'mess') {
      const nid = await addNote('Messprotokoll Mehrgasmessgerät begonnen', 'Messwerte im separaten Messprotokoll');
      e.mess = { geraet: st.messGeraet || '', nr: st.messNr || '', test: '', messender: '', list: [], startNote: nid, lastNote: null }; await Repo.saveEinsatz(e);
      renderTL(); renderProtCard(); renderMess(); $('#messcard').scrollIntoView({ behavior: 'smooth', block: 'start' }); return;
    }
    const P = PROT[k], ts = Date.now();
    const nid = await addNote(k === 'lb' ? 'Lagebesprechung' : 'Protokoll Hochvoltspeicher begonnen', `Details im separaten Protokoll ${P.name}`);
    const pr = { id: C.uid(), type: k, ts, v: {}, rows: {}, note: nid };
    (e.prots || (e.prots = [])).push(pr); await Repo.saveEinsatz(e);
    renderTL(); renderProtCard(); renderProts(pr.id);
    document.querySelector(`[data-prot="${pr.id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function renderProts(openId) {
    const box = $('#protlist'), e = cur.e; if (!box) return;
    const was = new Set([...box.querySelectorAll('details[open]')].map(d => d.dataset.prot));
    const list = ohneCl(e);
    box.innerHTML = list.map(pr => {
      const P = PROT[pr.type]; if (!P) return '';
      const V = pr.v || {}, ro = zu(e) ? 'disabled' : '';
      const f = P.fields.map(([k, l, kind, opt]) => {
        if (kind === 'head') return `<h4 class="ph4 w">${esc(l)}</h4>`;
        if (kind === 'text') return `<label>${esc(l)}<input type="text" data-k="${k}" value="${esc(V[k] || '')}" placeholder="${esc(opt || '')}" autocomplete="off" ${ro}></label>`;
        if (kind === 'area') return `<label class="w">${esc(l)}<textarea rows="2" data-k="${k}" placeholder="${esc(opt || '')}" ${ro}>${esc(V[k] || '')}</textarea></label>`;
        if (kind === 'select') return `<label>${esc(l)}<select data-k="${k}" ${ro}>${opt.map(o => `<option value="${esc(o)}" ${V[k] === o ? 'selected' : ''}>${esc(o || '– wählen –')}</option>`).join('')}</select></label>`;
        if (kind === 'check') return `<label class="pchk"><input type="checkbox" data-k="${k}" ${V[k] ? 'checked' : ''} ${ro}> ${esc(l)}</label>`;
        if (kind === 'table') { const list = (pr.rows || {})[k] || [];
          return `<div class="step w"><b>${esc(l)}</b>
            ${ro ? '' : `<div class="fg">${opt.map(([ck, cl]) => `<label>${esc(cl)}<input type="text" data-tc="${ck}" ${ck === 'c' ? 'inputmode="decimal"' : ''} autocomplete="off"></label>`).join('')}</div>
            <div class="row"><button class="btn n" data-tadd="${k}">Messung mit Uhrzeit speichern</button></div>`}
            ${list.length ? `<div class="scroll"><table class="mtab"><thead><tr><th>Zeit</th>${opt.map(([, cl]) => `<th>${esc(cl)}</th>`).join('')}<th></th></tr></thead><tbody>${list.map(r => `<tr><td>${fT(r.ts)}</td>${opt.map(([ck]) => `<td>${esc(r[ck] || '')}</td>`).join('')}<td>${ro ? '' : `<button class="x" data-tdel="${k}:${esc(r.id)}" aria-label="Messung löschen">✕</button>`}</td></tr>`).join('')}</tbody></table></div>` : '<p class="small mut m0">Noch keine Messungen.</p>'}</div>`; }
        return '';
      }).join('') + (pr.teile || []).map(t => `<h4 class="ph4 w">${esc(t.t)}</h4><div class="dgrid w">${t.z.map(([k, v]) => `<div class="di${String(v).length > 40 ? ' w' : ''}"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</div>`).join('');
      const open = pr.id === openId || was.has(pr.id) || (!openId && !was.size && pr === list[list.length - 1]);
      return `<details class="card prot" data-prot="${pr.id}" ${open ? 'open' : ''}><summary class="cardh m0"><h3>${esc(P.name)} <span class="small mut">${fT(pr.ts)} Uhr</span></h3><span class="small mut">${esc(P.sub)}</span></summary>
        <div class="fg mt">${f}</div>${ro ? '' : `<div class="row end mt"><button class="btn sm g" data-pdel="${pr.id}">Protokoll löschen</button></div>`}</details>`;
    }).join('');
    box.hidden = !list.length;
    for (const d of box.querySelectorAll('[data-prot]')) {
      const pr = e.prots.find(x => x.id === d.dataset.prot); let tm;
      const save = () => { clearTimeout(tm); tm = setTimeout(() => Repo.saveEinsatz(e), 300); };
      d.querySelectorAll('[data-k]').forEach(i => i.addEventListener(i.type === 'checkbox' || i.tagName === 'SELECT' ? 'change' : 'input', () => { pr.v[i.dataset.k] = i.type === 'checkbox' ? i.checked : i.value; save(); }));
      d.querySelectorAll('[data-tadd]').forEach(b => b.onclick = async () => {
        const k = b.dataset.tadd, st0 = b.closest('.step'), r = { id: C.uid(), ts: Date.now() }; let any = false;
        st0.querySelectorAll('[data-tc]').forEach(i => { r[i.dataset.tc] = i.value.trim(); if (r[i.dataset.tc]) any = true; });
        if (!any) return toast('Bitte mindestens einen Wert eintragen.');
        { const rw = pr.rows || (pr.rows = {}); (rw[k] || (rw[k] = [])).push(r); } await Repo.saveEinsatz(e); renderProts(pr.id);
      });
      d.querySelectorAll('[data-tdel]').forEach(b => b.onclick = async () => {
        if (!(await ask('Messung löschen?', 'Löschen'))) return;
        const [k, id] = b.dataset.tdel.split(':'); pr.rows[k] = pr.rows[k].filter(x => x.id !== id); await Repo.saveEinsatz(e); renderProts(pr.id);
      });
      const del = d.querySelector('[data-pdel]');
      if (del) del.onclick = async () => {
        if (!(await ask(`Protokoll ${PROT[pr.type].name} löschen?`, 'Löschen', pr.fc ? 'Im Flugcheck bleibt der Flug erhalten.' : 'Alle Eingaben dieses Protokolls gehen verloren.'))) return;
        if (pr.fc) (e.flugWeg || (e.flugWeg = [])).push(pr.fc);
        e.prots = e.prots.filter(x => x.id !== pr.id); C.entferne(e, 'p:' + pr.id);
        if (pr.note) { await delNote(pr.note); }
        await Repo.saveEinsatz(e); renderTL(); renderProtCard(); renderProts();
      };
    }
  }
  const protFiles = async (e, settings, logoPng) => {
    const out = [];
    for (const pr of e.prots || []) { const P = PROT[pr.type]; if (!P) continue;
      out.push({ name: `${filePrefix(e)}_${Media.protName(pr).replace(/[^\wäöüÄÖÜß\-]+/g, '_')}_${fT(pr.ts).replace(':', '')}.pdf`, blob: await Media.report({ e, fotos: [], notes: [], settings, logoPng, images: {}, mode: 'prot', prot: pr }) }); }
    return out;
  };

  // Logfile als Tabelle neben dem Einsatztagebuch
  const logDatei = e => { const l = C.logzeilen(e, live(e)); return l.length ? { name: `${filePrefix(e)}_Logfile.csv`, blob: new Blob([C.logCsv(l)], { type: 'text/csv' }) } : null; };

  const localInput = t => { const d = new Date(t); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}`; };
  function timeDialog(n) {
    const m = modal(`<h2>Uhrzeit ändern</h2><p class="m0">${esc(n.text)}</p>
      <div class="fg"><label class="w">Tatsächlicher Zeitpunkt<input type="datetime-local" id="tts" value="${localInput(n.ts)}"></label></div>
      <p class="small mut m0">Der Eintrag wird im Einsatztagebuch als „nachgetragen“ gekennzeichnet. Die ursprüngliche Erfassungszeit (${fT(n.erfasst || n.ts)} Uhr) bleibt vermerkt.</p>
      <div class="status err" id="tte"></div><div class="row end"><button class="btn g" data-x>Abbrechen</button><button class="btn p" id="tok">Übernehmen</button></div>`);
    m.querySelector('#tok').onclick = async () => {
      const v = m.querySelector('#tts').value, t = v ? new Date(v).getTime() : NaN;
      if (!isFinite(t)) return m.querySelector('#tte').textContent = 'Bitte Datum und Uhrzeit angeben.';
      if (t > Date.now() + 60e3) return m.querySelector('#tte').textContent = 'Der Zeitpunkt darf nicht in der Zukunft liegen.';
      await editNote(n.id, { ts: t, text: n.text, bemerkung: n.bemerkung }, true); m.remove(); renderTL();
    };
  }

  /* ---------- Unterschrift ---------- */
  function signPad(cv) {
    const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
    const x = cv.getContext('2d'); x.scale(dpr, dpr); x.lineWidth = 2.4; x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#0f1c2e';
    let draw = false, ink = false, last = null;
    const pos = ev => { const b = cv.getBoundingClientRect(); return [ev.clientX - b.left, ev.clientY - b.top]; };
    cv.addEventListener('pointerdown', ev => { draw = true; last = pos(ev); cv.setPointerCapture(ev.pointerId); ev.preventDefault(); });
    cv.addEventListener('pointermove', ev => { if (!draw) return; const p = pos(ev); x.beginPath(); x.moveTo(...last); x.lineTo(...p); x.stroke(); last = p; ink = true; ev.preventDefault(); });
    const up = () => { draw = false; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    return { clear: () => { x.clearRect(0, 0, cv.width, cv.height); ink = false; }, png: () => ink ? cv.toDataURL('image/png') : null };
  }

  /* ---------- Einsatzdaten + Alarmfax (lokal per „Text scannen“) ---------- */
  function dataDialog(closing) {
    const e = cur.e;
    const m = modal(`<h2>${closing ? 'Einsatz abschließen' : 'Einsatzdaten'}</h2>
      ${closing ? `<div class="step"><b>1. Alarmfax einlesen</b>
        <p class="small m0"><b>Weg A:</b> Ins Feld tippen → „Text scannen“ → Kamera aufs Fax → „Einfügen“.<br><b>Weg B</b> (falls sich die Kamera nicht öffnet): „Fax fotografieren“ → im Foto lange auf den Text drücken → „Alles auswählen“ → „Kopieren“ → ins Feld tippen → „Einfügen“.</p>
        <div class="row"><label class="btn">Fax fotografieren<input type="file" accept="image/*" capture="environment" hidden id="faxcam"></label><button class="btn g sm" id="faxclr" hidden>Foto entfernen</button></div>
        <img id="faximg" alt="Alarmfax – lange auf den Text drücken zum Kopieren" hidden>
        <textarea id="faxt" rows="4" placeholder="Hier den Faxtext scannen …" autocomplete="off" autocorrect="off" spellcheck="false"></textarea>
        <div class="row"><button class="btn n" id="faxgo">Daten übernehmen</button><span class="small mut" id="faxst">Der Text wird nur auf diesem iPad ausgewertet und nicht gespeichert.</span></div></div>
        <b>2. Daten prüfen</b>` : ''}
      <form class="fg" id="ef">${FIELDS.map(([k, l, w]) => `<label class="${w || ''}">${l}${k === 'bemerkung' ? `<textarea name="${k}" rows="3">${esc(e[k])}</textarea>` : `<input type="text" name="${k}" value="${esc(e[k])}" autocomplete="off">`}</label>`).join('')}</form>
      ${closing ? `<b>3. Unterschriften</b><p class="small mut m0">Einheitsführer (oder Einsatzleiter) und Tagebuchführer bestätigen das Einsatztagebuch auf Richtigkeit. Mit dem Finger unterschreiben.</p>
      <div class="sigs">${[['el', 'Unterzeichner'], ['etb', 'Tagebuchführer']].map(([k, l]) => `<div class="sig">${k === 'el' ? `<div class="sigr" role="radiogroup" aria-label="Wer unterschreibt?">${C.ROLLEN.map((r, i) => `<label><input type="radio" name="rolle" value="${r}" ${r === C.sigRolle({ zust: e.zust }) ? 'checked' : ''}>${r}</label>`).join('')}</div>` : `<div class="sigr"><b>${l}</b></div>`}<label class="small"><input type="text" id="sn_${k}" placeholder="Name" aria-label="Name ${l}" autocomplete="off"></label><canvas id="sc_${k}" aria-label="Unterschrift ${l}"></canvas><button class="btn g sm" data-clr="${k}">Unterschrift löschen</button></div>`).join('')}</div>` : ''}
      <div class="row end"><button class="btn g" data-x>Abbrechen</button><button class="btn p" id="ok">${closing ? 'Abschließen und hochladen' : 'Speichern'}</button></div>`);
    const pads = {};
    if (closing) requestAnimationFrame(() => { for (const k of ['el', 'etb']) { pads[k] = signPad(m.querySelector('#sc_' + k)); m.querySelector(`[data-clr=${k}]`).onclick = () => pads[k].clear(); } });
    // Unterschreibt der Einsatzleiter, steht sein Name schon im Tagebuch. Beim Einheitsführer bleibt das Feld leer
    const elName = closing ? (allNotes(e, cur && cur.e.id === e.id ? cur.notes : []).filter(n => n.el !== undefined).pop() || {}).el || '' : '';
    let zust = e.zust, selbst = false;   // selbst: von Hand gewählt, das Fax ändert dann nichts mehr
    const elFeld = rolle => { const n = m.querySelector('#sn_el'); if (rolle === C.ROLLEN[1]) n.value = n.value || elName; else if (n.value === elName) n.value = ''; };
    m.querySelectorAll('[name=rolle]').forEach(r => { r.onchange = () => { selbst = true; elFeld(r.value); }; if (r.checked) elFeld(r.value); });
    const faxZust = r => { if (!r.zust) return; zust = r.zust; if (!selbst) { m.querySelector(`[name=rolle][value=${C.ROLLEN[1]}]`).checked = true; elFeld(C.ROLLEN[1]); } };
    const form = m.querySelector('#ef');
    form.addEventListener('submit', ev => ev.preventDefault());
    // Fax-Foto nur zur Anzeige (Live Text), wird nicht gespeichert
    let faxUrl = null;
    const clearFax = () => { if (faxUrl) URL.revokeObjectURL(faxUrl); faxUrl = null; const i = m.querySelector('#faximg'); if (i) { i.removeAttribute('src'); i.hidden = true; m.querySelector('#faxclr').hidden = true; } };
    new MutationObserver((_, o) => { if (!m.isConnected) { clearFax(); o.disconnect(); } }).observe(document.body, { childList: true });
    if (closing) {
      m.querySelector('#faxcam').onchange = async ev => { const f = ev.target.files[0]; ev.target.value = ''; if (!f) return; clearFax();
        // In der Lagekarte: Fax direkt per Texterkennung auslesen (offline, auf dem iPad)
        if (LK && LK.readFax) {
          const stx = m.querySelector('#faxst'); stx.textContent = 'Fax wird gelesen…';
          try { const r = await LK.readFax(f); let n = 0; faxZust(r); for (const [k] of FIELDS) if (r[k]) { form.elements[k].value = r[k]; n++; } if (!form.elements.alarm.value) form.elements.alarm.value = fDT(e.start); stx.textContent = n ? `${n} Felder aus dem Foto übernommen – bitte prüfen.` : 'Nichts erkannt – Fax gerade und formatfüllend fotografieren.'; if (n) return; }
          catch (err) { stx.textContent = 'Texterkennung fehlgeschlagen: ' + err.message; }
        } faxUrl = URL.createObjectURL(f); const i = m.querySelector('#faximg'); i.src = faxUrl; i.hidden = false; m.querySelector('#faxclr').hidden = false; };
      m.querySelector('#faxclr').onclick = clearFax;
    }
    if (closing) m.querySelector('#faxgo').onclick = () => {
      const r = parseFax(m.querySelector('#faxt').value); let n = 0; faxZust(r);
      for (const [k] of FIELDS) if (r[k]) { form.elements[k].value = r[k]; n++; }
      if (!form.elements.alarm.value) form.elements.alarm.value = fDT(e.start);
      m.querySelector('#faxt').value = ''; if (n) clearFax();
      m.querySelector('#faxst').textContent = n ? `${n} Felder übernommen – bitte prüfen.` : 'Nichts erkannt – bitte erneut scannen oder von Hand ausfüllen.';
    };
    m.querySelector('#ok').onclick = async () => {
      for (const [k] of FIELDS) { const v = form.elements[k].value.trim(); if (closing || v !== (e[k] || '')) { e[k] = v; if (e.auto) delete e.auto[k]; } }
      if (closing) {
        if (zust) e.zust = zust;
        await flugAbgleich(e);
        const sig = { rolle: m.querySelector('[name=rolle]:checked').value }; for (const k of ['el', 'etb']) { const png = pads[k] && pads[k].png(), name = m.querySelector('#sn_' + k).value.trim(); if (png || name) sig[k] = { name, png }; }
        if (!(sig.el && sig.el.png) || !(sig.etb && sig.etb.png)) { if (!(await ask('Unterschriften unvollständig', 'Trotzdem abschließen', 'Im Einsatztagebuch bleibt dann ein leeres Unterschriftenfeld zum späteren Unterschreiben auf Papier.'))) return; }
        C.uebernimm(e, live(e)); e.sig = sig; e.weg = (e.weg || []).filter(k => k !== 'sig'); e.zuVon = C.von || 'Doku'; delete e.mit; e.status = 'abgeschlossen'; e.ende = Math.max(Date.now(), ((LK && e.lk && LK.einsatz && LK.einsatz()?.auf) || 0) + 1);
        // Lage aus der Lagekarte ins Einsatztagebuch übernehmen (Lagekarte, Grundriss, Funkskizze, Stärke, Wetter)
        if (LK && LK.report && e.lk) { const okb = m.querySelector('#ok'); okb.disabled = true; okb.textContent = 'Lage wird übernommen …'; try { e.lage = await LK.report(); } catch (err) { toast('Lagekarte konnte nicht übernommen werden: ' + err.message, 5000); } }
      }
      await Repo.saveEinsatz(e); m.remove(); await render();
      if (closing && LK && LK.onClosed && e.lk) LK.onClosed(e.lk);
      if (closing) runQueue();
    };
  }

  /* ---------- Upload ---------- */
  async function renderUpload() {
    const c = $('#upcard'); if (!c) return; const e = cur.e, s = await Cloud.status();
    let body;
    if (e.status === 'offen') body = '<p class="mut m0">Nach dem Abschließen wird der Einsatzordner automatisch in OneDrive hochgeladen: Fotos mit Wasserzeichen und Kommentar, Einsatztagebuch als PDF.</p>';
    else if (e.status === 'hochgeladen') body = `<p class="m0"><b>In OneDrive gespeichert</b> am ${fDT(e.upload.at)} Uhr.</p><p class="mut small">Ordner: ${esc(cfg().folder)}/${esc(folderName(e))}</p><button class="btn" id="dellocal">Jetzt vom iPad löschen</button>`;
    else if (!Cloud.ready()) body = '<p class="m0">OneDrive ist noch nicht eingerichtet (Einstellungen).</p>';
    else if (!s.in) body = '<p class="m0">Für den Upload bitte bei OneDrive anmelden.</p><button class="btn p mt" id="login">Bei OneDrive anmelden</button>';
    else body = `<p class="m0 mut">Ziel: ${esc(cfg().folder)}/${esc(folderName(e))}</p><button class="btn p mt" id="upnow" ${busy[e.id] ? 'disabled' : ''}>Jetzt hochladen</button>`;
    if (!e.locked) body += `<div class="row mt"><button class="btn" id="zipnow" ${busy['zip' + e.id] ? 'disabled' : ''}>${e.status === 'offen' ? 'Zwischenstand als ZIP speichern' : 'Einsatzordner als ZIP speichern'}</button></div><p class="small mut m0">Gleicher Ordner wie in OneDrive (Fotos mit Wasserzeichen, Einsatztagebuch, Protokolle, Logfile) – zum Speichern auf dem iPad, z. B. in „Dateien“.</p>`;
    c.innerHTML = `<h3>OneDrive</h3><div class="mt">${body}</div><div class="bar" ${busy[e.id] ? '' : 'hidden'}><i id="upbar"></i></div><div class="status" id="upst"></div>${e.upload && e.upload.error && e.status !== 'hochgeladen' ? `<div class="status err">Letzter Versuch: ${esc(e.upload.error)}</div>` : ''}`;
    if ($('#login')) $('#login').onclick = () => Cloud.login();
    if ($('#upnow')) $('#upnow').onclick = () => uploadEinsatz(e.id);
    if ($('#zipnow')) $('#zipnow').onclick = () => zipEinsatz(e.id);
    if ($('#dellocal')) $('#dellocal').onclick = async () => { await Repo.deleteEinsatz(e.id); view = { name: 'home' }; render(); };
  }
  const prog = (id, txt, frac) => { if (!cur || cur.e.id !== id) return; const s = $('#upst'), b = $('#upbar'); if (s) s.textContent = txt; if (b) { b.parentNode.hidden = false; b.style.width = Math.round(frac * 100) + '%'; } };
  async function runQueue() {
    await lageJob;
    if (!Cloud.ready() || !navigator.onLine) return;
    if (!(await Cloud.status()).in) return;
    for (let e of await Repo.einsaetze()) {
      if (e.mit && wartet(e) && geteilt()) { await LK.dokuJetzt(e.id); e = await Repo.einsatz(e.id); }   // hat ein anderes Tablet abgeschlossen?
      if (e && wartet(e) && !busy[e.id]) await uploadEinsatz(e.id);
    }
  }
  window.addEventListener('online', runQueue);

  // Einsatzordner als ZIP auf dem Gerät speichern (Inhalt wie beim OneDrive-Upload)
  async function zipEinsatz(id) {
    const key = 'zip' + id; if (busy[key]) return; busy[key] = 1;
    try {
      if (cur && cur.e.id === id && await flugAbgleich(cur.e)) { renderTL(); renderProtCard(); renderProts(); }
      const e = await Repo.einsatz(id), fotos = await Repo.fotos(id), notes = allNotes(e, await Repo.notizen(id));
      if (cur && cur.e.id === id && e.status === 'offen' && e.lk && LK && LK.report) { prog(id, 'Lage aus der Lagekarte wird übernommen …', 0); try { e.lage = await LK.report(); } catch (err) {} }
      if (!e.lage && LK && LK.dokuLage) e.lage = await LK.dokuLage(id).catch(() => null);
      const root = folderName(e), files = [], pdfImgs = {}, total = fotos.length + 2; let step = 0;
      for (const f of fotos) {
        prog(id, `Foto ${f.nr} von ${fotos.length} wird vorbereitet …`, step++ / total);
        const info = { nr: e.nr, fotoNr: f.nr, ts: f.ts, kommentar: f.kommentar, fahrzeug: f.von || st.fahrzeug, uebung: e.uebung }, full = await Repo.full(f.id);
        pdfImgs[f.id] = await Media.watermark(full, info, logoImg, 1400, .78);
        files.push({ name: `${root}/Fotos/${filePrefix(e)}_Foto_${p3(f.nr)}.jpg`, blob: await Media.withExif(await Media.watermark(full, info, logoImg), info) });
      }
      prog(id, 'Einsatztagebuch (PDF) wird erstellt …', step++ / total);
      const settings = { ...st, wehr: WEHR, lim: lim(), gase: GASE }, logoPng = await (await fetch(LOGO)).arrayBuffer();
      files.push({ name: `${root}/${filePrefix(e)}_Einsatztagebuch.pdf`, blob: await Media.report({ e, fotos, notes, settings, logoPng, images: pdfImgs }) });
      if (e.mess && e.mess.list.length) files.push({ name: `${root}/${filePrefix(e)}_Messprotokoll.pdf`, blob: await Media.report({ e, fotos: [], notes: [], settings, logoPng, images: {}, mode: 'mess' }) });
      const lf = logDatei(e); if (lf) files.push({ name: `${root}/${lf.name}`, blob: lf.blob });
      for (const pf of await protFiles(e, settings, logoPng)) files.push({ name: `${root}/${pf.name}`, blob: pf.blob });
      prog(id, 'ZIP wird erstellt …', step / total);
      const zip = await Media.zip(files), fname = `${clean(root.split('/').filter(Boolean).slice(-2).join('_'))}.zip`;
      const file = new File([zip], fname, { type: 'application/zip' });
      prog(id, 'Fertig.', 1);
      if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: fname }); } catch (err) { if (err.name !== 'AbortError') throw err; } }
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(zip); a.download = fname; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
    } catch (err) { toast('ZIP konnte nicht erstellt werden: ' + err.message, 6000); }
    finally { delete busy[key]; if (cur && cur.e.id === id) renderUpload(); }
  }

  async function uploadEinsatz(id) {
    if (busy[id]) return; busy[id] = 1;
    await lageJob;
    let e = await Repo.einsatz(id);
    try {
      if (cur && cur.e.id === id) renderUpload();
      const folder = folderName(e), fotos = await Repo.fotos(id), notes = allNotes(e, await Repo.notizen(id));
      e.upload = { ...(e.upload || {}), done: (e.upload && e.upload.done) || {} }; delete e.upload.error;
      const total = fotos.length * 2 + 1; let step = 0;
      const pdfImgs = {};
      for (const f of fotos) {
        const name = `Fotos/${filePrefix(e)}_Foto_${p3(f.nr)}.jpg`, info = { nr: e.nr, fotoNr: f.nr, ts: f.ts, kommentar: f.kommentar, fahrzeug: f.von || st.fahrzeug, uebung: e.uebung };
        const full = await Repo.full(f.id);
        prog(id, `Foto ${f.nr} von ${fotos.length} wird vorbereitet …`, step++ / total);
        pdfImgs[f.id] = await Media.watermark(full, info, logoImg, 1400, .78);
        if (!e.upload.done[name]) {
          const jpg = await Media.withExif(await Media.watermark(full, info, logoImg), info);
          prog(id, `Foto ${f.nr} von ${fotos.length} wird hochgeladen …`, step / total);
          await Cloud.upload(folder, name, jpg); e.upload.done[name] = jpg.size; await Repo.saveEinsatz(e);
        }
        step++;
      }
      prog(id, 'Einsatztagebuch (PDF) wird erstellt …', step++ / total);
      const pdf = await Media.report({ e, fotos, notes, settings: { ...st, wehr: WEHR, lim: lim(), gase: GASE }, logoPng: await (await fetch(LOGO)).arrayBuffer(), images: pdfImgs });
      const pdfName = `${filePrefix(e)}_Einsatztagebuch.pdf`;
      await Cloud.upload(folder, pdfName, pdf); e.upload.done[pdfName] = pdf.size;
      if (e.mess && e.mess.list.length) {
        const mp = await Media.report({ e, fotos: [], notes: [], settings: { ...st, wehr: WEHR, lim: lim(), gase: GASE }, logoPng: await (await fetch(LOGO)).arrayBuffer(), images: {}, mode: 'mess' });
        const mpName = `${filePrefix(e)}_Messprotokoll.pdf`; await Cloud.upload(folder, mpName, mp); e.upload.done[mpName] = mp.size;
      }
      for (const pf of await protFiles(e, { ...st, wehr: WEHR }, await (await fetch(LOGO)).arrayBuffer())) { await Cloud.upload(folder, pf.name, pf.blob); e.upload.done[pf.name] = pf.blob.size; }
      const lf = logDatei(e); if (lf) { await Cloud.upload(folder, lf.name, lf.blob); e.upload.done[lf.name] = lf.blob.size; }
      // Gegenprüfung: Liegt alles vollständig in OneDrive?
      prog(id, 'Upload wird geprüft …', step / total);
      const top = await Cloud.list(folder), pics = fotos.length ? await Cloud.list(folder + '/Fotos') : {};
      const missing = Object.entries(e.upload.done).filter(([n, size]) => { const got = n.startsWith('Fotos/') ? pics[n.slice(6)] : top[n]; return got !== size; });
      if (missing.length) throw new Error(`${missing.length} Datei(en) nicht vollständig in OneDrive`);
      e.status = 'hochgeladen'; e.upload.at = Date.now();
      await Repo.saveEinsatz(e); prog(id, 'Fertig.', 1);
      if (geteilt() && !e.fertig) await LK.dokuJetzt(id);
      const da = !geteilt() || ((await Repo.einsatz(id)) || {}).fertig;   // erst löschen, wenn auch die gemeinsame Doku alles hat
      if (!st.keepDays && da) { await Repo.deleteEinsatz(id); toast('Einsatz liegt vollständig in OneDrive und wurde vom iPad gelöscht.', 6000); if (cur && cur.e.id === id) view = { name: 'home' }; }
      else toast('Einsatz liegt vollständig in OneDrive.', 6000);
    } catch (err) {
      console.error(err); e.upload = { ...(e.upload || {}), error: err.auth ? 'Anmeldung abgelaufen – bitte neu anmelden.' : err.message };
      try { await Repo.saveEinsatz(e); } catch (x) {}
      toast('Upload nicht abgeschlossen: ' + e.upload.error, 6000);
    } finally { delete busy[id]; render(); }
  }

  /* ---------- Einstellungen ---------- */
  async function settings() {
    const s = await Cloud.status(), c = cfg();
    const m = modal(`<h2>Einstellungen</h2>
      <div class="fg"><label class="w">Fahrzeug (Name dieses iPads)<input type="text" id="sfz" value="${esc(st.fahrzeug)}" placeholder="z. B. HLF 20"></label></div>
      <div class="step"><b>OneDrive</b>
        ${s.in ? `<span>Angemeldet als <b>${esc(s.name || '')}</b>, gültig bis ${fDT(s.until)} Uhr.</span>` : '<span class="mut">Nicht angemeldet.</span>'}
        <div class="fg"><label>Mandant (Tenant-ID oder Domain)<input type="text" id="sten" value="${esc(st.tenant)}" placeholder="${esc(CFG.tenant || 'z. B. ff-taufkirchen.de')}"></label>
        <label>Anwendungs-ID (Client-ID)<input type="text" id="scid" value="${esc(st.clientId)}" placeholder="${esc(CFG.clientId || '00000000-0000-…')}"></label>
        <label class="w">Zielordner in OneDrive<input type="text" id="sfo" value="${esc(st.folder)}" placeholder="${esc(CFG.folder || 'Einsatzdoku')}"></label></div>
        <div class="row">${s.in ? '<button class="btn" id="slogout">Abmelden</button>' : ''}<button class="btn n" id="slogin" ${c.tenant && c.clientId ? '' : 'disabled'}>${s.in ? 'Neu anmelden' : 'Anmelden'}</button></div></div>
      <div class="step"><b>Messprotokoll</b>
        <div class="fg"><label>Standard-Messgerät<input type="text" id="smg" value="${esc(st.messGeraet)}" placeholder="z. B. Dräger X-am 2500"></label><label>Gerätenummer<input type="text" id="smn" value="${esc(st.messNr)}"></label></div>
        <span class="small"><b>Alarmschwellen</b> – bitte mit den Einstellungen eures Geräts abgleichen. Leere Felder = keine Markierung.</span>
        <div class="fg lims">${[['o2min', 'O2 unten (Vol-%)'], ['o2max', 'O2 oben (Vol-%)'], ['coA1', 'CO A1 (ppm)'], ['coA2', 'CO A2 (ppm)'], ['h2sA1', 'H2S A1 (ppm)'], ['h2sA2', 'H2S A2 (ppm)'], ['exA1', 'Ex A1 (%UEG)'], ['exA2', 'Ex A2 (%UEG)']].map(([k, l]) => `<label>${l}<input type="text" inputmode="decimal" id="sl_${k}" value="${lim()[k] == null ? '' : String(lim()[k]).replace('.', ',')}"></label>`).join('')}</div></div>
      <div class="step"><b>Datenschutz</b>
        <div class="fg"><label>Nach dem Upload vom iPad löschen<select id="skd">${[[0, 'sofort'], [1, 'nach 1 Tag'], [3, 'nach 3 Tagen'], [7, 'nach 7 Tagen']].map(([v, l]) => `<option value="${v}" ${st.keepDays == v ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
        <div class="row"><button class="btn g" id="swipe">Alle Daten auf diesem iPad löschen</button></div></div>
      <div class="row end"><button class="btn g" data-x>Abbrechen</button><button class="btn p" id="ssv">Speichern</button></div>`);
    const q = s => m.querySelector(s);
    const collect = () => { Object.assign(st, { fahrzeug: q('#sfz').value.trim(), tenant: q('#sten').value.trim(), clientId: q('#scid').value.trim(), folder: q('#sfo').value.trim().replace(/^\/+|\/+$/g, ''), keepDays: +q('#skd').value, messGeraet: q('#smg').value.trim(), messNr: q('#smn').value.trim(), lim: Object.fromEntries(Object.keys(DEF_LIM).map(k => [k, num(q('#sl_' + k).value)])) }); };
    q('#ssv').onclick = async () => { collect(); await saveSettings(); m.remove(); render(); };
    q('#slogin').onclick = async () => { collect(); await saveSettings(); Cloud.login(); };
    if (q('#slogout')) q('#slogout').onclick = async () => { await Cloud.logout(); m.remove(); render(); };
    q('#swipe').onclick = async () => { if (!(await ask('Alle Daten auf diesem iPad löschen?', 'Alles löschen', 'Auch nicht hochgeladene Einsätze und die Anmeldung werden gelöscht.'))) return; await DB.wipe(); localStorage.clear(); location.reload(); };
  }
  $('#setb').onclick = () => settings();
  $('#back').onclick = () => { view = { name: 'home' }; render(); };

  /* ---------- Start ---------- */
  // Offline-Fähigkeit übernimmt der Service Worker der Lagekarte (eine gemeinsame App)
  if (!LK) { const b = document.createElement('a'); b.className = 'btn'; b.href = '../'; b.textContent = '‹ Führungsassistent'; document.querySelector('header.top').prepend(b); }
  else document.body.classList.add('in-lk');
  (async () => {
    pending = Cloud.takeRedirect();
    await loadSettings();
    $('#appwrap').hidden = false; await startApp();
  })();
})();
