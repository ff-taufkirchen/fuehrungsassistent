// Rechnen und Prüfen ohne Oberfläche (getestet in tools/test-flugcheck.mjs)
import { PHASEN, NACH_START, WECHSEL, DROHNEN, GEBIETE } from './liste.js';
import { hinweise, fundText, zoneText, wichtig } from './umgebung.js';

export const HOEHE_MAX = 120;
const SICHT_MIN = 1000;   // m. Grenzen je Drohne stehen in DROHNEN (DJI); Vorsicht ab 10 m/s: EGRED
const kmh2ms = v => (v == null ? null : Math.round(v / 3.6 * 10) / 10);
const de = v => String(v).replace('.', ',');

// Checks ohne Angabe stammen aus der Zeit, als es nur die Matrice 4T gab
export const typVon = f => (DROHNEN[f?.typ] ? f.typ : 'm4t');
export const drohne = f => DROHNEN[typVon(f)];
// Punkte in der Fassung für die Drohne
export const fassung = (l, typ) => l.filter(p => !p.nur || p.nur === typ).map(p => { const x = { ...p, ...(p[typ] || {}) }; if (typ === 'm300' && x.q === 'dji') x.q = 'dji300'; return x; });
export const punkte = (f, ph) => fassung(PHASEN.find(p => p.id === ph).punkte, typVon(f)).filter(p => !p.art || p.art === f.art);
export const wechsel = f => fassung(WECHSEL, typVon(f));
export const nachStart = f => fassung(NACH_START, typVon(f));
// Andere Drohne: Was am Gerät geprüft wurde, gilt nicht mehr. Auftrag und Umgebung bleiben
export function typWechseln(f, typ) {
  if (f.fluege.length || f.ende) return false;
  for (const p of PHASEN) if (!['auftrag', 'luft'].includes(p.id)) for (const q of p.punkte) delete f.items[q.id];
  f.typ = typ; f.akku = ''; f.von = 100;
  return true;
}
const alle = [...PHASEN.flatMap(p => p.punkte), ...NACH_START, ...WECHSEL];
export const punkt = (id, f) => fassung(alle, typVon(f)).find(p => p.id === id);
// Stand eines Punkts: ok = grün, warn = gelb (auffällig, Flug möglich), bad = rot (Mangel, kein Start), nichts = noch nicht geprüft
const wert = (f, p) => f.items[p.id]?.s;
export const inDerLuft = f => f.fluege.find(x => x.start && !x.land) || null;

// Einsätze vom Führungsassistenten auf diesem Gerät, die zum Flug passen: nicht abgeschlossen, in den letzten 24 Stunden benutzt
export const laufende = (l, art, now = Date.now()) => l.filter(e => !e.closed && !!e.ueb === (art === 'uebung') && now - e.updated < 24 * 3600e3);
// Eindeutig ist er bei nur einem Treffer oder wenn die Einheit gerade diesen Einsatz führt (room). Sonst wird nicht geraten
export const eindeutig = (l, room, raum) => (l.length === 1 ? l[0] : (room && l.find(e => raum(e) === room)) || null);

// Wetterwerte aus js/wetter.js (km/h) in m/s; für Wind zählt der höchste Wert der nächsten zwei Stunden
export function wetterAus(wx, now = Date.now()) {
  const c = wx.cur || {}, bald = (wx.hours || []).filter(h => h.t <= now + 2 * 3600e3);
  const max = l => { const z = l.filter(v => v != null); return z.length ? Math.max(...z) : null; };
  return { t: now, wind: kmh2ms(c.wspd), boe: kmh2ms(max([c.gust, c.wspd])), boeBald: kmh2ms(max(bald.flatMap(h => [h.gust, h.wspd]))), dir: c.wdir ?? null, temp: c.temp ?? null, nass: (c.prec || 0) > 0,
    nassBald: bald.some(h => (h.prec || 0) > 0), sicht: c.vis ?? null, cond: c.cond || '', warn: (wx.alerts || []).map(a => a.ev).filter(Boolean), station: wx.station || '' };
}
// { stufe: 'ok' | 'gelb' | 'rot' | null (keine Werte), rot: [...], gelb: [...] }
export function wetterPruefen(w, now = Date.now(), typ = 'm4t') {
  const rot = [], gelb = [], G = DROHNEN[typ];
  const boe = w && [w.boe, w.wind].filter(v => v != null);
  if (!w || !boe.length || w.temp == null) return { stufe: null, rot, gelb };
  const b = Math.max(...boe);
  if (b > G.wind) rot.push(`Wind bis ${de(b)} m/s, erlaubt sind ${G.wind} m/s`); else if (b >= G.windVorsicht) gelb.push(`Wind bis ${de(b)} m/s, nahe an der Grenze von ${G.wind} m/s`);
  if (w.boeBald > G.wind && b <= G.wind) gelb.push(`In den nächsten 2 Stunden Böen bis ${de(w.boeBald)} m/s`);
  if (w.temp < G.tMin || w.temp > G.tMax) rot.push(`${de(w.temp)} °C, erlaubt sind ${G.tMin} bis ${G.tMax} °C`); else if (w.temp < 5) gelb.push('Kalt: Akkus vorwärmen, kürzere Flugzeit einplanen');
  if (w.nass) { if (G.regen) gelb.push('Niederschlag: Nur leichter Regen ist erlaubt, alle Abdeckungen zu. Bei starkem Regen, Schnee oder Nebel nicht fliegen'); else rot.push('Niederschlag: Die Drohne ist nicht gegen Wasser geschützt'); } else if (w.nassBald) gelb.push('Niederschlag in den nächsten 2 Stunden');
  if (w.sicht != null && w.sicht < SICHT_MIN) rot.push(`Nebel, Sicht nur ${w.sicht} m`);
  for (const a of w.warn || []) gelb.push(`DWD-Warnung: ${a}`);
  if (now - w.t > 3600e3) gelb.push('Werte sind älter als eine Stunde, bitte neu laden');
  return { stufe: rot.length ? 'rot' : gelb.length ? 'gelb' : 'ok', rot, gelb };
}

// Waagerechter Abstand zu Unbeteiligten nach STS-BOS: fest 100 m, im Langsamflug (bis 4 m/s) 1:1 zur Höhe, mindestens 13 m
export const abstand = (hoehe, langsam) => (langsam ? Math.max(13, hoehe) : 100);

export const VOR = ['auftrag', 'luft', 'geraet', 'ein'];
const ROT = 'rot', GELB = 'gelb', OFFEN = 'offen';
// Alles, was die Ampel nicht grün sein lässt: [{ ph, farbe: rot | offen | gelb, text }]
export function gruende(f, now = Date.now()) {
  const out = [], add = (ph, farbe, text) => out.push({ ph, farbe, text });
  if (!f.pilot?.trim()) add('auftrag', OFFEN, 'Fernpilot eintragen');
  if (!f.lrb?.trim()) add('auftrag', OFFEN, 'Luftraumbeobachter eintragen');
  else if (f.lrb.trim().toLowerCase() === f.pilot?.trim().toLowerCase()) add('auftrag', ROT, 'Fernpilot und Luftraumbeobachter müssen zwei Personen sein');
  if (!f.gebiet) add('auftrag', OFFEN, 'Einsatzgebiet wählen');
  const w = wetterPruefen(f.wx, now, typVon(f));
  if (!w.stufe) add('luft', OFFEN, 'Wetter laden oder eintragen');
  for (const t of w.rot) add('luft', ROT, t);
  for (const t of [...w.gelb, ...hinweise(f, now)]) add('luft', GELB, t);
  const pruefe = (ph, l) => { for (const p of l) {
    const s = wert(f, p), n = f.items[p.id]?.n, text = p.t + (n ? `: ${n}` : '');
    if (s === 'bad') add(ph, ROT, text); else if (s === 'warn') add(ph, GELB, text);
    else if (!s && p.must) add(ph, OFFEN, p.t); else if (!s) add(ph, GELB, `${p.t}: nicht geprüft`);
  } };
  for (const ph of VOR) pruefe(ph, punkte(f, ph));
  if (f.fluege.length && !inDerLuft(f)) pruefe('flug', wechsel(f));
  return out;
}
// Ampel vor dem Start: rot = nicht starten, offen = Check nicht fertig, gelb = Start mit Vorsicht, gruen = startklar
export function ampel(f, now) {
  const g = gruende(f, now);
  return [ROT, OFFEN, GELB].find(c => g.some(x => x.farbe === c)) || 'gruen';
}
export const darfStarten = f => ['gelb', 'gruen'].includes(ampel(f));

// Farbe eines Abschnitts für die Leiste oben
export function stand(f, ph) {
  if (ph === 'nach' || ph === 'flug') {
    const l = ph === 'nach' ? punkte(f, 'nach') : [...(inDerLuft(f) ? nachStart(f) : f.fluege.length ? wechsel(f) : [])], v = l.map(p => wert(f, p));
    return v.includes('bad') ? ROT : ph === 'nach' && v.every(Boolean) ? (v.includes('warn') ? GELB : 'gruen') : OFFEN;
  }
  const g = gruende(f).filter(x => x.ph === ph);
  return [ROT, OFFEN, GELB].find(c => g.some(x => x.farbe === c)) || 'gruen';
}

export function starten(f, now = Date.now()) {
  const check = {}; for (const p of WECHSEL) if (f.items[p.id]) { check[p.id] = f.items[p.id]; delete f.items[p.id]; }
  f.fluege.push({ akku: f.akku || '', von: f.von ?? 100, start: now, check });
}
export function landen(f, rest, now = Date.now()) {
  const x = inDerLuft(f); if (!x) return;
  x.land = now; x.bis = rest;
  for (const p of NACH_START) if (f.items[p.id]) { x.check[p.id] = f.items[p.id]; delete f.items[p.id]; }
}
export const minuten = f => f.fluege.reduce((s, x) => s + (x.land ? Math.max(1, Math.round((x.land - x.start) / 60e3)) : 0), 0);
// Alle roten und gelben Punkte eines Checks, auch aus den einzelnen Flügen: [{ i: Eintrag, text, wo }]
export function maengel(f) {
  const out = [], von = (o, wo) => { for (const [id, i] of Object.entries(o)) if (i.s === 'bad' || i.s === 'warn') out.push({ i, id, text: punkt(id, f)?.t || id, wo }); };
  von(f.items, ''); f.fluege.forEach((x, n) => von(x.check || {}, `Flug ${n + 1}`));
  return out;
}

// Noch nicht behobene Mängel am Gerät aus abgeschlossenen Checks (nicht: Auftrag, Umgebung, Abmelden)
const GERAET = new Set([...PHASEN.filter(p => ['geraet', 'ein', 'nach'].includes(p.id)).flatMap(p => p.punkte), ...NACH_START, ...WECHSEL].map(p => p.id));
for (const id of ['wlage', 'abmelden', 'daten']) GERAET.delete(id);
export const offeneMaengel = list => list.filter(x => x.ende).flatMap(x => maengel(x).filter(m => !m.i.fix && GERAET.has(m.id)).map(m => ({ ...m, x })));

const zeit = t => new Date(t).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
// Flugbuch als Tabelle für Excel (Semikolon). Führende Rechenzeichen entschärfen, sonst hält Excel den Text für eine Formel
export function csv(list) {
  const q = v => { let s = String(v ?? ''); if (/^[=+\-@]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  const rows = [['Datum', 'Art', 'Anlass', 'Ort', 'Fernpilot', 'Luftraumbeobachter', 'Drohne', 'Flug', 'Akku', 'Start', 'Landung', 'Minuten', 'Akku Start %', 'Akku Landung %', 'Mängel', 'Bemerkung']];
  for (const f of [...list].sort((a, b) => a.created - b.created)) f.fluege.forEach((x, i) => { if (x.land) rows.push([new Date(x.start).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }), f.art === 'uebung' ? 'Übung' : 'Einsatz', f.titel, f.ort, f.pilot, f.lrb, drohne(f).name, i + 1, x.akku, zeit(x.start), zeit(x.land), Math.max(1, Math.round((x.land - x.start) / 60e3)), x.von, x.bis, i ? '' : maengel(f).map(m => m.text + (m.i.n ? ` (${m.i.n})` : '')).join(', '), i ? '' : f.notiz]); });
  return '\ufeff' + rows.map(r => r.map(q).join(';')).join('\r\n');
}

// ---- Kopfdaten für PDF und Flugprotokoll: [[Bezeichnung, Wert]], leere Werte fehlen
const wann = t => `${new Date(t).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })} ${zeit(t)} Uhr`;
export function kopfdaten(f) {
  const w = f.wx, p = w && wetterPruefen(w, w.t, typVon(f)), h = p ? [...p.rot, ...p.gelb] : [];
  return [['Drohne', drohne(f).name], ['Art', f.art === 'uebung' ? 'Übungsflug' : 'Einsatzflug'], ['Anlass', f.titel], ['Ort', f.ort], ['Beginn', wann(f.created)], ['Abgeschlossen', f.ende && wann(f.ende)],
    ['Fernpilot', f.pilot], ['Luftraumbeobachter', f.lrb], ['Führung / Kamera', f.leitung], ['Einsatzgebiet', GEBIETE[f.gebiet]?.[0]], ['Geplante Flughöhe', `${f.hoehe} m über Grund${f.langsam ? ', Langsamflug bis 4 m/s' : ''}`],
    ['Wetter', w && `Wind ${de(w.wind)} m/s, Böen ${de(w.boe)} m/s, ${de(w.temp)} °C, ${w.nass ? 'Niederschlag oder Nebel' : 'trocken'} (${w.hand ? 'selbst gemessen' : 'DWD'}, ${zeit(w.t)} Uhr)${h.length ? '. ' + h.join('. ') : ''}`],
    ['Flugzonen (dipul)', f.umg?.zonen && (f.umg.zonen.filter(wichtig).map(zoneText).join('; ') || 'keine wichtigen gefunden')],
    ['Umgebung (OSM)', f.umg?.funde && (f.umg.funde.map(fundText).join('; ') || 'nichts verzeichnet')]].filter(([, v]) => v);
}
export const flugText = (f, x) => `${zeit(x.start)} bis ${x.land ? zeit(x.land) : '-'} Uhr${x.akku ? `, ${drohne(f).akku} ${x.akku}` : ''}, Ladestand ${x.von} % auf ${x.bis ?? '-'} %`;
// Flugprotokoll für die Einsatzdoku des Führungsassistenten (doku/js/app.js liest es aus dem gespeicherten Check).
// Fertige Texte, damit die Doku nichts über Checkliste und Drohnen wissen muss: { ts, drohne, teile: [{ t: Überschrift, z: [[Bezeichnung, Wert]] }] }
// Nur für Einsatzflüge, die zu einem Einsatz im Führungsassistenten gehören, und erst ab der ersten Landung
export function protokoll(f) {
  const fl = f.fluege.filter(x => x.land); if (!f.lk || f.art !== 'einsatz' || !fl.length) return null;
  const m = maengel(f), z = (s, n) => m.filter(x => x.i.s === s).map(x => [n, x.text + (x.wo ? ` (${x.wo})` : '') + (x.i.n ? `: ${x.i.n}` : '')]);
  const offen = PHASEN.flatMap(p => punkte(f, p.id)).filter(p => !f.items[p.id]).length;
  return { ts: fl[0].start, drohne: drohne(f).kurz, teile: [{ t: 'Flugdaten', z: kopfdaten(f) },
    { t: 'Fluglog', z: [...f.fluege.map((x, n) => [`Flug ${n + 1}`, x.land ? flugText(f, x) : `seit ${zeit(x.start)} Uhr in der Luft`]), ['Flugzeit gesamt', `${minuten(f)} min`], ...(f.notiz?.trim() ? [['Bemerkung', f.notiz.trim()]] : [])] },
    { t: 'Checkliste', z: [...z('bad', 'Rot'), ...z('warn', 'Gelb'), ...(m.length ? [] : [['Auffälligkeiten', 'keine']]), ...(offen ? [['Nicht geprüft', `${offen} ${offen === 1 ? 'Punkt' : 'Punkte'}`]] : [])] }] };
}
