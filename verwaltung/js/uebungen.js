// Verwaltung › Übungen (nur Admins): eigene Szenarien pflegen, eine Übung mit ausgewählten Tablets starten und sie steuern.
// Dieses Gerät tritt der Übung nicht bei. Es schreibt drei Dinge auf den Server, die Tablets rechnen den Rest selbst (js/ueblauf.js):
// - Zeile „active“ im Raum der Einheit: welche Übung läuft, teil = { Gerät: Fahrzeug } (wie js/unit.js)
// - Zeile „ueb“ daneben: Übungsuhr { room, st }
// - Fahrzeuge und Einlagen als gewöhnliche Zeilen im Raum der Übung (wie js/sync.js)
// Ein echter Einsatz geht vor: „active“ wird nur geändert, wenn dort noch der gelesene Stand steht.
import { prefs, blankEinsatz } from '../../js/state.js';
import { esc, uid, toast, sheet, confirmDlg } from '../../js/util.js';
import { api, sbError, allRows, items, newRoom, dropChannel } from '../../js/sync.js';
import * as E2E from '../../js/e2e.js';
import { BASES } from '../../js/karten.js';
import { SZENARIEN, STARTORTE, EIGENER_WEG } from '../../js/szenarien.js';
import { vorschlag, einrichten, neueKraft, parkplatz, stand, uhr, tempo, umstellen, uebTitel, alarmVon, abstand, ladeSzenarien, speichereSzenario } from '../../js/ueblauf.js';
import { TYPES, loadFleet } from '../../js/fahrzeuge.js';
import { snap, path, loadRoads } from '../../foerderstrecke/js/ways.js';
import { sameVeh } from '../../foerderstrecke/js/team.js';
import { useOf } from './geraete.js';

const U = () => prefs.unit, RAUM = () => U().id + ':unit';
const FARBE = { 2: '#2e9e4f', 3: '#f08c00', 4: '#c8102e' }, STATUS = { 2: 'auf Wache', 3: 'auf Anfahrt', 4: 'am Einsatzort' };
const UMFANG = { doku: 'Doku', karte: 'Lagekarte', gross: 'Große Lage' };
const zeit = ms => { const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), z = n => String(n).padStart(2, '0'); return (h ? h + ':' : '') + z(Math.floor(s / 60) % 60) + ':' + z(s % 60); };
const WEITER = 'Es läuft inzwischen ein anderer Einsatz oder eine andere Übung. Nichts geändert.';

// ---------------------------------------------------------------- Server
async function leseLage() {
  const { data, error } = await (await api()).from('lk_items').select('id,data,u,deleted').eq('room', RAUM()).in('id', ['active', 'ueb']);
  if (error) throw error;
  const a = data.find(r => r.id === 'active'), x = data.find(r => r.id === 'ueb'), auf = r => (r && !r.deleted ? E2E.open(r.data) : null);
  const active = await auf(a), ueb = await Promise.resolve(auf(x)).catch(() => null);
  return { a: active, u: a?.u ?? null, st: ueb && active && ueb.room === active.room ? ueb.st : null, stU: x?.u || 0 };
}
// Nur schreiben, wenn seit dem Lesen niemand etwas geändert hat, z. B. ein Tablet einen Alarm angelegt
async function schreibeActive(a, u0, tell) {
  const sb = await api(), u = Math.max(Date.now(), (u0 || 0) + 1), data = await E2E.seal(a), row = { data, u, deleted: !a };
  if (u0 == null) { const { error } = await sb.from('lk_items').insert([{ unit: U().id, room: RAUM(), id: 'active', kind: 'unit', ...row }]); if (error) return false; }
  else { const { data: r, error } = await sb.from('lk_items').update(row).eq('unit', U().id).eq('room', RAUM()).eq('id', 'active').eq('u', u0).select('id'); if (error) throw error; if (!r?.length) return false; }
  tell({ type: 'active', data, u }); return true;
}
async function schreibeUhr(room, st, u0, tell) {
  const u = Math.max(Date.now(), u0 + 1), data = await E2E.seal({ room, st });
  const { error } = await (await api()).from('lk_items').upsert([{ unit: U().id, room: RAUM(), id: 'ueb', kind: 'unit', data, u, deleted: false }]);
  if (error) throw error;
  tell({ type: 'ueb', data, u });
}
async function schreibeZeilen(room, list) {
  const sb = await api(), u = Date.now(), rows = await Promise.all(list.map(async ([id, kind, d]) => ({ id, kind, data: await E2E.seal(d), u, deleted: false })));
  const { error } = await sb.from('lk_items').upsert(rows.map(r => ({ unit: U().id, room, ...r })));
  if (error) throw error;
  return async () => { let ch; try { ch = sb.channel(`lk:${U().id}:${room}`, { config: { private: true, broadcast: { self: false } } }); await ch.httpSend('rows', { rows }); } catch { /* kommt mit dem nächsten Abgleich */ } finally { dropChannel(ch); } };
}
const loescheRaum = async room => (await api()).from('lk_items').delete().eq('unit', U().id).in('room', [room, room + ':fs']);

// ---------------------------------------------------------------- Anfahrtswege
let strassen = null;
const netz = () => (strassen ||= loadRoads('../foerderstrecke/data/wege.bin').catch(err => { strassen = null; throw err; }));
// Punkte auf fast gerader Linie weglassen (Douglas-Peucker, 4 m)
function glatt(p) {
  if (p.length < 3) return p;
  const [a, b] = [p[0], p[p.length - 1]], L = abstand(a, b); let k = 0, dm = 0;
  for (let i = 1; i < p.length - 1; i++) {
    const s = (abstand(a, p[i]) + abstand(b, p[i]) + L) / 2, d = L ? 2 * Math.sqrt(Math.max(0, s * (s - L) * (s - abstand(a, p[i])) * (s - abstand(b, p[i])))) / L : abstand(a, p[i]);
    if (d > dm) { dm = d; k = i; }
  }
  return dm < 4 ? [a, b] : [...glatt(p.slice(0, k + 1)).slice(0, -1), ...glatt(p.slice(k))];
}
// Weg vom Startort zur Einsatzstelle; außerhalb des Straßennetzes (20 × 20 km) Luftlinie
export async function anfahrt(start, ziel) {
  const von = STARTORTE[start].ll, net = await netz(), a = snap(net, von, 500), b = snap(net, ziel, 500), p = a && b && path(net, a, b);
  return { p: (p ? glatt(p) : [von, ziel]).map(q => q.map(x => +x.toFixed(5))), luft: !p };
}

// ---------------------------------------------------------------- Seite
export async function exercisePage(box, here, tell) {
  box.innerHTML = `<h2>Übungen</h2><p class="hint">Planspiele mit simulierter Anfahrt. Hier legst du Szenarien an, teilst Tablets ein und steuerst die laufende Übung. Kommt ein echter Alarm, endet die Übung von selbst.</p>
    <div data-lauf></div><h3>Szenarien</h3><div class="vw-bar"><button class="btn primary" data-neu>+ Eigenes Szenario anlegen</button></div><div data-l><p class="hint">Wird geladen…</p></div>`;
  const lauf = box.querySelector('[data-lauf]'), el = box.querySelector('[data-l]');
  let eigene = [], flotte = [], geraete = [], lage = null, e = null, gelesen = '';

  const laden = async () => {
    try {
      const sb = await api(), [s, f, m] = await Promise.all([ladeSzenarien(), loadFleet(), sb.from('lk_members').select('uid,name,role,status,updated').eq('unit', U().id)]);
      if (m.error) throw m.error;
      eigene = s; flotte = f.list; geraete = m.data.filter(x => x.status === 'ok');
      await holeLauf();
    } catch (err) { if (here()) el.innerHTML = `<div class="vw-note"><span>${esc(sbError(err))}</span></div>`; return; }
    if (here()) zeigeListe();
  };
  const karte = (s, own) => `<button class="vw-row" data-sz="${esc(s.id)}"><span class="t"><b>${esc(s.name)}</b> <span class="role-chip">${own ? 'eigenes' : 'fest eingebaut'}</span><small>${esc([s.stichwort, s.strasse, s.ort].filter(Boolean).join(' · '))}</small></span></button>`;
  const zeigeListe = () => { el.innerHTML = eigene.map(s => karte(s, true)).join('') + SZENARIEN.map(s => karte(s)).join(''); };

  // ---- Laufende Übung
  async function holeLauf() {
    lage = await leseLage();
    if (lage.a?.ueb) {
      const sb = await api();
      const { data, error } = await allRows(() => sb.from('lk_items').select('id,data,u,deleted').eq('room', lage.a.room));
      if (error) throw error;
      const { rows } = await E2E.openRows(data.filter(r => !r.deleted && /^(meta$|k:|l:uein-)/.test(r.id)));
      const meta = rows.find(r => r.id === 'meta')?.data, von = p => rows.filter(r => r.id.startsWith(p)).map(r => r.data);
      e = meta?.ueb ? { ueb: meta.ueb, ziel: meta.ziel, forces: von('k:'), ein: von('l:').sort((a, b) => a.t - b.t), uebst: lage.st ? { st: lage.st } : null } : null;
    } else e = null;
    if (here()) zeigeLauf();
  }
  const szenario = () => [...eigene, ...SZENARIEN].find(s => s.id === e?.ueb.sc);
  const fzListe = () => e.forces.map(f => {
    const s = f.ueb && stand(e, f), n = Object.entries(lage.a.teil || {}).filter(([, v]) => v === f.name).map(([k]) => geraete.find(m => m.uid === k)?.name).filter(Boolean);
    return `<div class="ue-fz"><i style="background:${FARBE[s?.s] || '#5f6368'}">${s?.s || '–'}</i><span>${esc(f.name)} <small>${esc(f.typ || '')}${n.length ? ' · Tablet: ' + esc(n.join(', ')) : ''}</small></span><small>${s ? STATUS[s.s] + (s.s === 3 ? `, noch ${s.min} min` : '') : ''}</small></div>`;
  }).join('');
  function zeigeLauf() {
    if (!lage?.a) { lauf.innerHTML = ''; gelesen = ''; return; }
    if (!lage.a.ueb) { gelesen = ''; lauf.innerHTML = `<div class="vw-note"><span>Es läuft ein echter Einsatz. Übungen sind erst danach wieder möglich.</span></div>`; return; }
    if (!e) { gelesen = ''; lauf.innerHTML = `<div class="vw-note"><span>„${esc(lage.a.title)}“ läuft, die Daten sind noch nicht vollständig.</span></div>`; return; }
    const f = tempo(e), sc = szenario(), min = uhr(e) / 60e3, plan = (sc?.einlagen || []).map((x, i) => ({ ...x, i, weg: e.ein.some(l => l.text === 'Einlage: ' + x.text) }));
    const neu = JSON.stringify([lage.a.room, f, e.ein.length, plan.map(x => x.weg || min >= x.min), e.forces.length]);
    if (neu !== gelesen) {
      gelesen = neu;
      lauf.innerHTML = `<div class="ue-lauf"><div class="ue-kopf"><b>${esc(lage.a.title)}</b><span class="ue-uhr"></span></div><div class="ue-inn">
        <div class="ue-knopf"><button class="btn ${f ? '' : 'on'}" data-t="0">Pause</button>${[1, 2, 5, 10].map(n => `<button class="btn ${f === n ? 'on' : ''}" data-t="${n}">${n === 1 ? 'Echte Zeit' : n + '-fach'}</button>`).join('')}<button class="btn danger" data-x="ende">Übung beenden</button></div>
        <h3>Fahrzeuge</h3><div data-fz></div><div class="ue-knopf"><button class="btn" data-x="nach">Fahrzeug nachalarmieren</button></div>
        <h3>Einlagen</h3>${plan.map(x => `<div class="ue-fz"><small>ab ${x.min} min</small><span>${esc(x.text)}</span>${x.weg ? '<small>eingespielt</small>' : `<button class="btn small ${min >= x.min ? 'primary' : ''}" data-ein="${x.i}">Einspielen</button>`}</div>`).join('')}
        ${e.ein.filter(l => !plan.some(x => l.text === 'Einlage: ' + x.text)).map(l => `<div class="ue-fz"><span>${esc(l.text.replace(/^Einlage: /, ''))}</span><small>eingespielt</small></div>`).join('')}
        <div class="ue-knopf"><button class="btn" data-x="frei">Freie Einlage schreiben</button></div></div></div>`;
    }
    lauf.querySelector('.ue-uhr').textContent = zeit(uhr(e)) + (f ? '' : ' Pause');
    const h = fzListe(), z = lauf.querySelector('[data-fz]'); if (z._h !== h) { z._h = h; z.innerHTML = h; }
  }
  // Vor jedem Eingriff prüfen, ob noch dieselbe Übung läuft
  const eingriff = async fn => {
    const room = lage.a.room;
    try {
      await holeLauf();
      if (lage.a?.room !== room || !e) { toast(WEITER, 5000); return false; }
      const r = await fn(room); await holeLauf(); return r;
    } catch (err) { toast(sbError(err), 6000); return false; }
  };
  const einspielen = text => eingriff(async room => { const id = 'uein-' + uid(); (await schreibeZeilen(room, [['l:' + id, 'log', { id, t: Date.now(), text: 'Einlage: ' + text }]]))(); toast('Einlage eingespielt', 3000); });
  const beenden = async () => {
    if (!await confirmDlg(`„${lage.a.title}“ für alle Tablets beenden? Die Tablets behalten ihre Aufzeichnung für die Nachbesprechung.`, 'Beenden', true)) return;
    await eingriff(async room => {
      if (!await schreibeActive(null, lage.u, tell)) return toast(WEITER, 5000);
      await (await api()).rpc('lk_end_guests', { p_unit: U().id }); await loescheRaum(room); tell({ type: 'members' }); toast('Übung beendet', 3500);
    });
  };
  lauf.addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b) return;
    const { t, x, ein } = b.dataset;
    if (t) { b.disabled = true; eingriff(room => schreibeUhr(room, umstellen(e, +t), lage.stU, tell)); }
    if (ein) { b.disabled = true; einspielen(szenario().einlagen[+ein].text); }
    if (x === 'ende') beenden();
    if (x === 'frei') freieEinlage(einspielen);
    if (x === 'nach') nachalarm();
  });
  function nachalarm() {
    const b = document.createElement('form'); b.className = 'form'; b.onsubmit = ev => ev.preventDefault();
    const frei = flotte.filter(v => v.name && !e.forces.some(f => sameVeh({ name: f.name }, { name: v.name })));
    b.innerHTML = `<label>Eigenes Fahrzeug<select class="input" name="pick"><option value="">Von Hand eintragen</option>${frei.map(v => `<option value="${esc(v.id)}">${esc([v.name, v.typ].filter(Boolean).join(' · '))}</option>`).join('')}</select></label><div class="grid2 form">${fzFelder()}</div>`;
    const E = b.elements; E.pick.addEventListener('change', () => { const v = flotte.find(x => x.id === E.pick.value); if (v) { E.name.value = v.name; E.typ.value = v.typ || ''; E.org.value = 'fw'; E.weg.value = 'tk'; } });
    sheet({ title: 'Fahrzeug nachalarmieren', body: b, buttons: [{ label: 'Abbrechen' }, { label: 'Alarmieren', cls: 'primary', onClick: async () => {
      const v = leseFz(E); if (!v) return false;
      if (e.forces.some(f => f.name === v.name)) { toast('Dieses Fahrzeug ist schon alarmiert', 4000); return false; }
      return eingriff(async room => {
        const { p, luft } = await anfahrt(v.weg, e.ziel), id = uid();
        const f = { ...neueKraft(v), ueb: { p, ab: Math.round(uhr(e) / 1000) + v.ab, v: v.v, stop: parkplatz(e.forces.length), s: 2 } };
        (await schreibeZeilen(room, [['k:' + f.id, 'force', f], ['l:' + id, 'log', { id, t: Date.now(), text: `Nachalarmiert: ${v.name}` }]]))();
        toast(`${v.name} ist alarmiert${luft ? ' (Anfahrt in Luftlinie, außerhalb des Straßennetzes)' : ''}`, 4000);
      });
    } }] });
  }

  // ---- Szenarien
  box.querySelector('[data-neu]').onclick = () => szenarioDlg(null, flotte, laden);
  el.addEventListener('click', ev => {
    const id = ev.target.closest('[data-sz]')?.dataset.sz, own = eigene.find(s => s.id === id), s = own || SZENARIEN.find(x => x.id === id); if (!s) return;
    const sh = sheet({ title: s.name, body: `<p><b>${esc([s.stichwort, s.schlagwort].filter(Boolean).join(' – '))}</b><br>${esc([s.strasse, s.ort].filter(Boolean).join(', '))}</p><p>${esc(s.meldung || '')}</p><div class="list">
      <button class="list-btn" data-x="start">Übung starten …</button>${own ? '<button class="list-btn" data-x="edit">Ändern</button>' : ''}<button class="list-btn" data-x="copy">Als Vorlage für ein eigenes Szenario nehmen</button>${own ? '<button class="list-btn danger" data-x="del">Löschen</button>' : ''}</div>` });
    sh.body.addEventListener('click', async e2 => {
      const x = e2.target.closest('[data-x]')?.dataset.x; if (!x) return; sh.close();
      if (x === 'start') startDlg(s);
      if (x === 'edit') szenarioDlg(s, flotte, laden);
      if (x === 'copy') szenarioDlg({ ...s, id: undefined, u: 0, name: s.name + ' (eigene Fassung)', fahrzeuge: s.fahrzeuge || vorschlag(s, flotte).filter(v => v.an).map(({ an: _a, ...v }) => v) }, flotte, laden);
      if (x === 'del' && await confirmDlg(`Szenario „${s.name}“ löschen?`, 'Löschen', true)) { try { await speichereSzenario(s, true); } catch (err) { toast(sbError(err), 6000); } laden(); }
    });
  });

  // ---- Starten: Fahrzeuge wählen, Tablets einteilen
  function startDlg(sc) {
    if (lage?.a && !lage.a.ueb) return toast('Es läuft ein echter Einsatz – eine Übung ist gerade nicht möglich', 5000);
    const fz = vorschlag(sc, flotte), wahl = {}, mit = {};
    const leute = geraete.filter(m => m.role !== 'guest').map(m => ({ ...m, use: useOf(m.name, flotte) })).filter(m => m.use.kind !== 'adm').sort((a, b) => new Date(b.updated) - new Date(a.updated));
    for (const m of leute) { const v = m.use.veh && fz.find(x => sameVeh({ name: x.name }, { name: m.use.veh.name })); wahl[m.uid] = v?.name || ''; mit[m.uid] = !!v?.an; }
    const b = document.createElement('div');
    b.innerHTML = `<h4 class="list-head">Alarmierte Fahrzeuge</h4><div data-f>${fz.map((v, i) => `<label class="check"><input type="checkbox" data-fz="${i}" ${v.an ? 'checked' : ''}> ${esc(v.name)} <small>${esc(v.typ || '')}</small></label>`).join('')}</div>
      <h4 class="list-head">Teilnehmer</h4><p class="hint">Nur angehakte Tablets kommen in die Übung. Die übrigen bleiben frei und können von Hand beitreten.</p><div data-m></div>
      <label class="form">Umfang<select class="input" data-lv>${Object.entries(UMFANG).map(([k, n]) => `<option value="${k}" ${k === 'gross' ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`;
    const zeig = () => { b.querySelector('[data-m]').innerHTML = leute.map(m => `<div class="ue-tab"><label class="check"><input type="checkbox" data-mit="${esc(m.uid)}" ${mit[m.uid] ? 'checked' : ''}> ${esc(m.name || 'Gerät')}</label>
      <select class="input" data-veh="${esc(m.uid)}" aria-label="Fahrzeug für ${esc(m.name || 'Gerät')}"><option value="">Nur mitarbeiten, ohne Fahrzeug</option>${fz.filter(v => v.an).map(v => `<option ${v.name === wahl[m.uid] ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select></div>`).join('') || '<p class="hint">Noch kein Tablet angemeldet.</p>'; };
    zeig();
    b.addEventListener('change', ev => {
      const d = ev.target.dataset;
      if (d.fz) { fz[+d.fz].an = ev.target.checked; for (const k of Object.keys(wahl)) if (wahl[k] && !fz.some(v => v.an && v.name === wahl[k])) wahl[k] = ''; zeig(); }
      if (d.mit) mit[d.mit] = ev.target.checked;
      if (d.veh) { wahl[d.veh] = ev.target.value; mit[d.veh] = true; b.querySelector(`[data-mit="${window.CSS.escape(d.veh)}"]`).checked = true; }
    });
    sheet({ title: `Übung starten: ${sc.name}`, body: b, wide: true, buttons: [{ label: 'Abbrechen' }, { label: 'Übung starten', cls: 'primary', onClick: async () => {
      const teil = Object.fromEntries(leute.filter(m => mit[m.uid]).map(m => [m.uid, wahl[m.uid]])), an = fz.filter(v => v.an);
      if (!an.length) { toast('Bitte mindestens ein Fahrzeug auswählen', 4000); return false; }
      if (!Object.keys(teil).length) { toast('Bitte mindestens ein Tablet als Teilnehmer auswählen', 4000); return false; }
      try { return await starten(sc, an, teil, b.querySelector('[data-lv]').value); } catch (err) { toast(sbError(err), 6000); return false; }
    } }] });
  }
  async function starten(sc, fz, teil, level) {
    const l = await leseLage();
    if (l.a && !l.a.ueb) { toast('Es läuft ein echter Einsatz – eine Übung ist gerade nicht möglich', 5000); return; }
    if (l.a && !await confirmDlg(`„${l.a.title}“ läuft noch. Beenden und die neue Übung starten?`, 'Neue Übung starten')) return false;
    const ort = [sc.strasse, sc.ort].filter(Boolean).join(', '), n = blankEinsatz({ title: uebTitel(sc.name), ort, stichwort: sc.stichwort, level });
    const { koord: _k, bemerkung: _b, ...alarm } = alarmVon(sc, fz);
    Object.assign(n, { alarm: { prio: '', objekt: '', ...alarm }, ziel: sc.ll, forces: fz.map(neueKraft) });
    einrichten(n, sc, fz);
    const room = U().id + ':' + newRoom();
    await schreibeZeilen(room, [...items(n)].map(([id, x]) => [id, x.kind, x.data]));
    await schreibeUhr(room, [[n.created, 0, 1]], l.stU, tell);
    if (!await schreibeActive({ room, title: n.title, ort, started: n.created, host: null, hostName: 'Übungsleitung', ueb: true, teil }, l.u, tell)) { await loescheRaum(room); toast(WEITER, 5000); return; }
    if (l.a) { await (await api()).rpc('lk_end_guests', { p_unit: U().id }); await loescheRaum(l.a.room); tell({ type: 'members' }); }   // Gäste und Daten der abgelösten Übung
    toast('Übung gestartet, die eingeteilten Tablets werden eingebucht', 4500);
    await holeLauf(); window.scrollTo(0, 0);
  }

  await laden();
  let n = 0;
  const T = setInterval(() => {
    if (!here()) return clearInterval(T);
    if (e) zeigeLauf();
    // Eigene Eingriffe erscheinen sofort, Änderungen der Tablets und ein echter Alarm nach spätestens 15 s
    if (++n % 15 === 0 && document.visibilityState === 'visible') holeLauf().catch(() => {});
  }, 1000);
}
function freieEinlage(einspielen) {
  const b = document.createElement('div'); b.innerHTML = '<label class="form">Text für alle Teilnehmer<textarea class="input" rows="4" maxlength="400" placeholder="z. B. Eine Person wird noch im Dachgeschoss vermisst."></textarea></label>';
  sheet({ title: 'Einlage schreiben', body: b, buttons: [{ label: 'Abbrechen' }, { label: 'Einspielen', cls: 'primary', onClick: () => { const t = b.querySelector('textarea').value.trim(); if (!t) { toast('Bitte einen Text eintragen', 3000); return false; } return einspielen(t); } }] });
}

// ---------------------------------------------------------------- Formular: Fahrzeug und Szenario
const ORG = { fw: 'Feuerwehr', rd: 'Rettungsdienst', thw: 'THW', pol: 'Polizei', sonst: 'Sonstige' };
const TEMPO = { fw: 17, rd: 19 };   // mittlere Geschwindigkeit auswärtiger Fahrzeuge in m/s
const wahl = (o, v) => Object.entries(o).map(([k, n]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${esc(n.name || n)}</option>`).join('');
const fzFelder = (v = {}) => `<label>Funkrufname<input class="input" name="name" maxlength="60" value="${esc(v.name || '')}" autocomplete="off"></label><label>Typ<input class="input" name="typ" maxlength="30" list="ueTypen" value="${esc(v.typ || '')}" autocomplete="off"></label>
  <label>Organisation<select class="input" name="org">${wahl(ORG, v.org || 'fw')}</select></label><label>Kommt von<select class="input" name="weg">${wahl(STARTORTE, v.weg || 'tk')}</select></label>
  <label>Rückt aus nach (min)<input class="input" name="ab" type="number" min="0" max="120" step="0.5" value="${v.ab != null ? v.ab / 60 : 2}"></label><datalist id="ueTypen">${Object.keys(TYPES).map(t => `<option>${esc(t)}</option>`).join('')}</datalist>`;
function leseFz(E) {
  const name = E.name.value.trim().replace(/\s*,\s*/g, ' ').replace(/\s+/g, ' '), org = E.org.value, weg = E.weg.value;
  if (!name) { toast('Bitte den Funkrufnamen eintragen', 3500); return null; }
  return { name, typ: E.typ.value.trim(), weg, ab: Math.round((parseFloat(E.ab.value) || 0) * 60), v: weg === 'tk' ? EIGENER_WEG.v : TEMPO[org] || 17, ...(org !== 'fw' ? { org } : {}) };
}
function fahrzeugDlg(v, fertig) {
  const b = document.createElement('form'); b.className = 'form grid2'; b.onsubmit = e => e.preventDefault(); b.innerHTML = fzFelder(v || {});
  sheet({ title: v ? 'Fahrzeug ändern' : 'Fahrzeug hinzufügen', body: b, buttons: [{ label: 'Abbrechen' }, { label: 'Übernehmen', cls: 'primary', onClick: () => { const n = leseFz(b.elements); return n ? fertig(n) : false; } }] });
}
function szenarioDlg(s, flotte, fertig) {
  const v = s || {}, b = document.createElement('form'); b.className = 'form'; b.onsubmit = e => e.preventDefault();
  let ll = v.ll || null, fz = structuredClone(v.fahrzeuge || []), ein = structuredClone(v.einlagen || []), m = null, mk = null;
  const feld = (k, n, x = '') => `<label>${n}<input class="input" name="${k}" maxlength="120" value="${esc(v[k] || '')}" autocomplete="off" ${x}></label>`;
  b.innerHTML = `${feld('name', 'Name des Szenarios', 'placeholder="z. B. Kellerbrand Mehrfamilienhaus"')}<div class="grid2 form">${feld('stichwort', 'Stichwort', 'placeholder="z. B. B 3"')}${feld('schlagwort', 'Schlagwort', 'placeholder="z. B. Kellerbrand"')}${feld('strasse', 'Straße')}${feld('ort', 'Ort', v.ort ? '' : 'placeholder="84416 Taufkirchen (Vils)"')}</div>
    <div><b>Einsatzstelle</b><p class="hint">Auf der Karte antippen. Echte Namen von Bewohnern oder Betrieben gehören nicht in eine Übung.</p><div class="ue-karte"></div></div>
    <label>Meldung an die Teilnehmer<textarea class="input" name="meldung" rows="3" maxlength="600">${esc(v.meldung || '')}</textarea></label>
    <div><b>Fahrzeuge</b><div data-fz></div><div class="ue-knopf"><select class="input" data-flotte aria-label="Eigenes Fahrzeug hinzufügen" style="flex:1 1 220px;width:auto"></select><button type="button" class="btn" data-neufz>+ Anderes Fahrzeug</button></div></div>
    <div><b>Einlagen</b><p class="hint">Vorbereitete Meldungen. Du spielst sie während der Übung selbst ein, die Minute ist nur deine Merkhilfe.</p><div data-ein></div><button type="button" class="btn" data-neuein>+ Einlage</button></div>`;
  const E = b.elements, q = x => b.querySelector(x);
  const zeig = () => {
    q('[data-fz]').innerHTML = fz.map((x, i) => `<div class="ue-fz"><span>${esc(x.name)} <small>${esc([x.typ, STARTORTE[x.weg]?.name, `nach ${x.ab / 60 % 1 ? (x.ab / 60).toFixed(1).replace('.', ',') : x.ab / 60} min`].filter(Boolean).join(' · '))}</small></span><button type="button" class="btn small" data-edit="${i}">Ändern</button><button type="button" class="btn small" data-weg="${i}">Entfernen</button></div>`).join('') || '<p class="hint">Noch kein Fahrzeug.</p>';
    const frei = flotte.filter(x => !fz.some(y => y.name === x.name.replace(/\s*,\s*/g, ' ')));
    q('[data-flotte]').innerHTML = `<option value="">Eigenes Fahrzeug hinzufügen …</option>${frei.map(x => `<option value="${esc(x.id)}">${esc([x.name, x.typ].filter(Boolean).join(' · '))}</option>`).join('')}`;
    q('[data-ein]').innerHTML = ein.map((x, i) => `<div class="ue-zeile ein"><input class="input" type="number" min="0" max="600" data-min="${i}" value="${x.min}" aria-label="Minute"><input class="input" maxlength="400" data-text="${i}" value="${esc(x.text)}" aria-label="Text der Einlage"><button type="button" class="btn small" data-einweg="${i}" aria-label="Einlage entfernen">✕</button></div>`).join('');
  };
  zeig();
  b.addEventListener('input', ev => { const d = ev.target.dataset; if (d.min) ein[+d.min].min = Math.max(0, +ev.target.value || 0); if (d.text) ein[+d.text].text = ev.target.value; });
  q('[data-flotte]').addEventListener('change', ev => { const x = flotte.find(y => y.id === ev.target.value); if (x) { fz.push({ name: x.name.replace(/\s*,\s*/g, ' '), typ: x.typ || '', ab: 90 + 30 * fz.filter(y => y.weg === 'tk').length, ...EIGENER_WEG }); zeig(); } });
  const doppelt = (n, i) => fz.some((x, j) => j !== i && x.name === n.name) && (toast('Dieses Fahrzeug ist schon in der Liste', 3500), true);
  b.addEventListener('click', ev => {
    const d = ev.target.closest('button')?.dataset; if (!d) return;
    if (d.neufz != null) fahrzeugDlg(null, n => (doppelt(n, -1) ? false : (fz.push(n), zeig())));
    if (d.edit) fahrzeugDlg(fz[+d.edit], n => (doppelt(n, +d.edit) ? false : (fz[+d.edit] = n, zeig())));
    if (d.weg) { fz.splice(+d.weg, 1); zeig(); }
    if (d.neuein != null) { ein.push({ min: (ein[ein.length - 1]?.min || 0) + 5, text: '' }); zeig(); q('[data-ein]').lastElementChild.querySelector('[data-text]').focus(); }
    if (d.einweg) { ein.splice(+d.einweg, 1); zeig(); }
  });
  const sh = sheet({ title: v.id ? 'Szenario ändern' : 'Eigenes Szenario anlegen', body: b, wide: true, buttons: [{ label: 'Abbrechen' }, { label: 'Speichern', cls: 'primary', onClick: async () => {
    const t = n => E[n].value.trim(), n = { name: t('name'), stichwort: t('stichwort'), schlagwort: t('schlagwort'), strasse: t('strasse'), ort: t('ort'), meldung: t('meldung') };
    if (!n.name) { toast('Bitte einen Namen eintragen', 3500); return false; }
    if (!ll) { toast('Bitte die Einsatzstelle auf der Karte antippen', 4000); return false; }
    if (!fz.length) { toast('Bitte mindestens ein Fahrzeug hinzufügen', 4000); return false; }
    try {
      const wege = {}, luft = [];
      for (const w of new Set(['tk', ...fz.map(x => x.weg)])) { const a = await anfahrt(w, ll); wege[w] = a.p; if (a.luft) luft.push(STARTORTE[w].name); }
      await speichereSzenario({ ...(v.id ? { id: v.id, u: v.u } : {}), ...n, ll, wege, fahrzeuge: fz, einlagen: ein.filter(x => x.text.trim()).map(x => ({ min: x.min, text: x.text.trim() })).sort((a, c) => a.min - c.min) });
      toast(luft.length ? `Gespeichert. Ohne Straßenweg, Anfahrt in Luftlinie: ${luft.join(', ')}` : 'Szenario gespeichert', luft.length ? 6000 : 3000);
    } catch (err) { toast(sbError(err), 6000); return false; }
    fertig();
  } }] });
  setTimeout(() => {
    m = L.map(q('.ue-karte'), { attributionControl: false }).setView(ll || STARTORTE.tk.ll, ll ? 16 : 14);
    for (const d of BASES.hybrid.layers) L.tileLayer(d.url, { maxNativeZoom: d.maxNativeZoom, maxZoom: 21 }).addTo(m);
    const setz = () => { if (mk) mk.setLatLng(ll); else mk = L.circleMarker(ll, { radius: 9, color: '#fff', weight: 3, fillColor: '#c8102e', fillOpacity: 1 }).addTo(m); };
    if (ll) setz();
    m.on('click', ev => { ll = [+ev.latlng.lat.toFixed(5), +ev.latlng.lng.toFixed(5)]; setz(); });
  }, 250);
  sh.onClose = () => m?.remove();
}
