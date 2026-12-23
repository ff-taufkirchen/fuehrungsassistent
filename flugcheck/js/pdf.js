// Flugcheck als PDF (pdf-lib aus doku/vendor): Kopfdaten, Flüge, alle Punkte mit Ampelfarbe, Unterschrift
import { fmtDate, fmtTime, fmtDateTime } from '../../js/util.js';
import { PHASEN, GEBIETE } from './liste.js';
import { fundText, zoneText, wichtig } from './umgebung.js';
import { punkte, drohne, typVon, wechsel, nachStart, minuten, wetterPruefen } from './logik.js';

let libP = null;
const lib = () => (window.PDFLib ? Promise.resolve(window.PDFLib) : libP ||= new Promise((res, rej) => {
  const s = document.createElement('script'); s.src = '../doku/vendor/pdf-lib.min.js';
  s.onload = () => res(window.PDFLib); s.onerror = () => { libP = null; rej(new Error('PDF-Baustein fehlt')); }; document.head.append(s);
}));
// Die Standardschrift kennt nur WinAnsi
const safe = s => String(s ?? '').replace(/−/g, '-').replace(/\s+/g, ' ').replace(/[^\x20-\x7e\xa0-\xff€„“”‚‘’–—…•]/gu, '');
const de = v => (v == null ? '-' : String(v).replace('.', ','));

export async function bericht(f) {
  const { PDFDocument, StandardFonts, rgb } = await lib(), doc = await PDFDocument.create();
  doc.setTitle(`Flugcheck ${drohne(f).name}`); doc.setCreator('Flugcheck – Führungsassistent');
  const R = await doc.embedFont(StandardFonts.Helvetica), B = await doc.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(.08, .1, .14), mut = rgb(.38, .42, .5), navy = rgb(.106, .2, .376), red = rgb(.784, .063, .18), line = rgb(.84, .86, .9);
  const FARBE = { ok: [rgb(.1, .55, .25), 'Grün'], warn: [rgb(.95, .7, 0), 'Gelb'], bad: [red, 'Rot'] };
  const W = 595.28, H = 841.89, X = 42, CW = W - 2 * X; let p, y;
  const seite = () => { p = doc.addPage([W, H]); p.drawRectangle({ x: 0, y: H - 6, width: W, height: 6, color: red }); y = H - 40; };
  const platz = h => { if (y - h < 50) seite(); };
  const zeilen = (t, font, size, w) => { const out = []; let l = ''; for (let wd of safe(t).split(' ')) { while (font.widthOfTextAtSize(wd, size) > w) { let n = wd.length; while (font.widthOfTextAtSize(wd.slice(0, n), size) > w) n--; if (l) { out.push(l); l = ''; } out.push(wd.slice(0, n)); wd = wd.slice(n); } const n = l ? l + ' ' + wd : wd; if (font.widthOfTextAtSize(n, size) > w) { out.push(l); l = wd; } else l = n; } out.push(l); return out; };
  const text = (t, { x = X, w = CW, size = 10, font = R, color = ink } = {}) => { for (const l of zeilen(t, font, size, w)) { platz(size + 4); p.drawText(l, { x, y, size, font, color }); y -= size + 4; } };
  const kopf = t => { platz(50); y -= 10; p.drawText(safe(t), { x: X, y, size: 12, font: B, color: navy }); y -= 6; p.drawLine({ start: { x: X, y }, end: { x: W - X, y }, thickness: .7, color: line }); y -= 14; };
  const paar = (k, v) => { if (v == null || v === '') return; platz(14); p.drawText(safe(k), { x: X, y, size: 10, font: R, color: mut }); text(v, { x: X + 130, w: CW - 130 }); };
  const punktZeile = (pt, i) => { const [c, n] = FARBE[i?.s] || [mut, 'offen']; platz(14); p.drawCircle({ x: X + 4, y: y + 3.5, size: 3.6, color: c }); p.drawText(n, { x: X + 14, y, size: 9, font: R, color: mut }); text(pt.t + (i?.n ? `: ${i.n}` : '') + (i?.fix ? ` (behoben am ${fmtDate(i.fix)})` : ''), { x: X + 48, w: CW - 48, font: i?.s === 'bad' ? B : R }); };

  seite();
  text(`Flugcheck ${drohne(f).name}`, { size: 18, font: B, color: navy }); y -= 4;
  paar('Art', f.art === 'uebung' ? 'Übungsflug' : 'Einsatzflug'); paar('Anlass', f.titel); paar('Ort', f.ort); paar('Beginn', fmtDateTime(f.created)); if (f.ende) paar('Abgeschlossen', fmtDateTime(f.ende));
  paar('Fernpilot', f.pilot); paar('Luftraumbeobachter', f.lrb); paar('Führung / Kamera', f.leitung);
  paar('Einsatzgebiet', GEBIETE[f.gebiet]?.[0]); paar('Geplante Flughöhe', `${f.hoehe} m über Grund${f.langsam ? ', Langsamflug bis 4 m/s' : ''}`);
  const w = f.wx, wp = wetterPruefen(w, w?.t, typVon(f));
  if (w) paar('Wetter', `Wind ${de(w.wind)} m/s, Böen ${de(w.boe)} m/s, ${de(w.temp)} °C, ${w.nass ? 'Niederschlag oder Nebel' : 'trocken'} (${w.hand ? 'selbst gemessen' : 'DWD'}, ${fmtTime(w.t)} Uhr)${[...wp.rot, ...wp.gelb].length ? '. ' + [...wp.rot, ...wp.gelb].join('. ') : ''}`);
  if (f.umg?.zonen) paar('Flugzonen (dipul)', f.umg.zonen.filter(wichtig).map(zoneText).join('; ') || 'keine wichtigen gefunden');
  if (f.umg?.funde) paar('Umgebung (OSM)', f.umg.funde.map(fundText).join('; ') || 'nichts verzeichnet');

  kopf('Flüge');
  if (!f.fluege.length) text('Kein Flug eingetragen.');
  f.fluege.forEach((x, n) => text(`Flug ${n + 1}: ${fmtTime(x.start)} bis ${x.land ? fmtTime(x.land) : '-'} Uhr${x.akku ? `, ${drohne(f).akku} ${x.akku}` : ''}, Ladestand ${x.von} % auf ${x.bis ?? '-'} %`));
  if (f.fluege.length) text(`Flugzeit gesamt: ${minuten(f)} min`, { font: B });
  for (const ph of PHASEN) if (ph.id !== 'flug') { kopf(ph.name); for (const q of punkte(f, ph.id)) punktZeile(q, f.items[q.id]); }
  f.fluege.forEach((x, n) => { kopf(`Prüfung zu Flug ${n + 1}`); for (const q of [...(n ? wechsel(f) : []), ...nachStart(f)]) punktZeile(q, x.check?.[q.id]); });
  if (f.notiz) { kopf('Bemerkung'); text(f.notiz); }
  platz(70); y -= 44; p.drawLine({ start: { x: X, y }, end: { x: X + 220, y }, thickness: .8, color: ink }); y -= 12; p.drawText('Unterschrift Fernpilot', { x: X, y, size: 9, font: R, color: mut });
  const alle = doc.getPages(); alle.forEach((s, i) => s.drawText(`Seite ${i + 1} von ${alle.length}`, { x: W - X - 60, y: 26, size: 8, font: R, color: mut }));
  return new Blob([await doc.save()], { type: 'application/pdf' });
}
