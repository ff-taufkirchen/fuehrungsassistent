// Einsatzbericht: Auswahl (welche Zeilen, Fotos, Protokolle) und PDF daraus. Die PDF-Seiten zeichnet doku/js/media.js
const ED = window.ED, M = ED.Media, WEHR = 'Freiwillige Feuerwehr Taufkirchen (Vils)', LOGO = '../doku/icons/logo.png';
export const MESS = 'mess';

// Alles, was zur Auswahl steht. teile: ein oder zwei Einsätze (getrennt geführte Dokus zum selben Einsatz)
export function angebot(teile) {
  const zwei = teile.length > 1, nach = (a, b) => a.ts - b.ts;
  const fotos = teile.flatMap(x => x.fotos).sort(nach).map((f, i) => ({ ...f, nr: i + 1 }));   // durchgehend nummeriert
  return {
    fotos, notizen: teile.flatMap(x => x.notizen).sort(nach), log: teile.flatMap(x => x.log).sort(nach),
    prots: teile.flatMap(x => [...(x.e.mess?.list?.length ? [{ id: MESS + ':' + x.doc, type: MESS, ts: x.e.mess.list[0].ts, e: x.e }] : []), ...(x.e.prots || []).filter(p => M.PROT[p.type]).map(p => ({ id: p.id, type: p.type, ts: p.ts, p, e: x.e }))]).sort(nach),
    lage: teile.some(x => x.e.lageF), zwei, rolle: ED.sigRolle(teile[0].e.sig),
  };
}
// Vorgabe für einen neuen Bericht: alles aus Tagebuch, Fotos und Protokollen, Logfile und Mitteiler nicht (Personendaten)
export function vorgabe(a) {
  return { name: 'Einsatzbericht', daten: true, mitteiler: false, lage: a.lage, sig: true, rolle: a.rolle, l: a.notizen.map(n => n.id), f: a.fotos.map(f => f.id), p: a.prots.map(p => p.id), log: [], zweit: '' };
}
export function auswahl(a, b) {
  const aus = (liste, ids) => { const s = new Set(ids); return liste.filter(x => s.has(x.id)); };
  return { notizen: aus(a.notizen, b.l), fotos: aus(a.fotos, b.f), prots: aus(a.prots, b.p), log: aus(a.log, b.log) };
}
// Was seit dem Speichern des Berichts dazukam. bekannt: alle Kennungen, die damals zur Auswahl standen
export function neueTeile(a, b) { const s = new Set(b.bekannt || []); return b.bekannt ? [...a.notizen, ...a.fotos, ...a.prots].filter(x => !s.has(x.id)).map(x => x.id) : []; }
export const kennungen = a => [...a.notizen, ...a.fotos, ...a.prots].map(x => x.id);
export const protName = p => (p.type === MESS ? 'Messprotokoll' : M.PROT[p.type].name);
export const dateiName = (e, art, end) => [e.nr || ED.fD(e.start).split('.').reverse().join('-'), e.stichwort || e.schlagwort || e.titel, art].filter(Boolean).join('_').replace(/[^\wäöüÄÖÜß\-]+/g, '_').slice(0, 90) + '.' + end;

let logoImg = null;
async function logo() {
  const b = await (await fetch(LOGO)).blob();
  if (!logoImg) { const i = new Image(); i.src = URL.createObjectURL(b); await i.decode(); logoImg = i; }
  return { png: await b.arrayBuffer(), img: logoImg };
}
const angaben = (e, f) => ({ nr: e.nr, fotoNr: f.nr, ts: f.ts, kommentar: f.kommentar, fahrzeug: f.von, uebung: e.uebung });
const messEinst = e => ({ wehr: WEHR, gase: M.GASE, lim: { ...M.DEF_LIM, ...(e.mess?.lim || {}) } });

// PDF erstellen. holen: { foto(f, art), lage(x) }, prog(text, anteil)
export async function erstellen(teile, b, holen, prog = () => {}) {
  const a = angebot(teile), w = auswahl(a, b), { png, img } = await logo(), images = {}, haupt = teile[0].e;
  let n = 0;
  for (const f of w.fotos) { prog(`Foto ${++n} von ${w.fotos.length}`, n / (w.fotos.length + 2)); images[f.id] = await M.watermark(await holen.foto(f, 'b'), angaben(haupt, f), img, 1400, .78); }
  prog('Bericht wird zusammengestellt', .9);
  let lage = null;
  if (b.lage) for (const x of teile) { const l = await holen.lage(x); if (l) lage = lage ? { ...lage, pages: [...lage.pages || [], ...l.pages || []] } : l; }
  const e = { ...haupt, lage, leitung: ED.leitung(a.notizen), ...(b.mitteiler ? {} : { mitteiler: '' }), start: Math.min(...teile.map(x => x.e.start)), ende: teile.every(x => x.e.ende) ? Math.max(...teile.map(x => x.e.ende)) : undefined };
  const teil = { name: b.name || 'Einsatzbericht', daten: b.daten, lage: b.lage, sig: b.sig, rolle: b.rolle, log: w.log };
  const pdfs = [await M.report({ e, fotos: w.fotos, notes: w.notizen, settings: { wehr: WEHR }, logoPng: png, images, teil })];
  for (const p of w.prots) pdfs.push(await protokoll(p, png, b.mitteiler));
  if (pdfs.length === 1) return pdfs[0];
  // Protokolle als Anlage dahinter
  const { PDFDocument } = window.PDFLib, doc = await PDFDocument.load(await pdfs[0].arrayBuffer());
  for (const x of pdfs.slice(1)) { const q = await PDFDocument.load(await x.arrayBuffer()); for (const s of await doc.copyPages(q, q.getPageIndices())) doc.addPage(s); }
  return new Blob([await doc.save()], { type: 'application/pdf' });
}
const protokoll = (p, png, mitteiler) => M.report({ e: mitteiler ? p.e : { ...p.e, mitteiler: '' }, fotos: [], notes: [], settings: messEinst(p.e), logoPng: png, images: {}, mode: p.type === MESS ? 'mess' : 'prot', prot: p.p || null });

export const nurProtokoll = async p => protokoll(p, (await logo()).png, true);

export const csv = x => new Blob([ED.logCsv(x.log)], { type: 'text/csv' });
// Einsatzordner als ZIP: Fotos mit Wasserzeichen, vollständiges Tagebuch, Protokolle, Logfile
export async function ordner(x, holen, prog = () => {}) {
  const { png, img } = await logo(), files = [], images = {}, a = angebot([x]), e = { ...x.e, lage: await holen.lage(x) }, root = dateiName(e, '', 'x').slice(0, -2);
  for (const f of a.fotos) {
    prog(`Foto ${f.nr} von ${a.fotos.length}`, f.nr / (a.fotos.length + 2));
    const b = await holen.foto(f, 'b'), info = angaben(e, f);
    images[f.id] = await M.watermark(b, info, img, 1400, .78);
    files.push({ name: `${root}/Fotos/Foto_${ED.p3(f.nr)}.jpg`, blob: await M.withExif(await M.watermark(b, info, img), info) });
  }
  prog('Ordner wird gepackt', .95);
  files.push({ name: `${root}/${dateiName(e, 'Einsatztagebuch', 'pdf')}`, blob: await M.report({ e, fotos: a.fotos, notes: a.notizen, settings: { wehr: WEHR }, logoPng: png, images }) });
  for (const p of a.prots) files.push({ name: `${root}/${dateiName(e, `${protName(p)}_${ED.fT(p.ts).replace(':', '')}`, 'pdf')}`, blob: await protokoll(p, png, true) });
  if (x.log.length) files.push({ name: `${root}/${dateiName(e, 'Logfile', 'csv')}`, blob: csv(x) });
  return M.zip(files);
}
