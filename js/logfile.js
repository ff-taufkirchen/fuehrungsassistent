// Logfile des Einsatzes: hält automatisch fest, was auf Lagekarte und Grundriss geändert wurde, damit sich der Ablauf später
// nachvollziehen lässt. Es liegt wie das Tagebuch in e.log und wird mit abgeglichen; Tagebucheinträge haben m: 1, alles andere ist Logfile.
// Zusätzliche Felder: w = Tablet, k = 1 Änderung auf Karte/Grundriss, o = Zeichen, p = Koordinaten
import { uid } from './util.js';

const RUHE = 60e3;   // wird dasselbe Zeichen kurz darauf nochmals verschoben, wandert die letzte Zeile mit
const elVon = e => (e.el?.leiter || '').trim();
export const logStand = e => ({
  eid: e.id, el: elVon(e), log: new Set(e.log.map(l => l.id)),
  obj: new Map(e.map.objects.map(o => [o.id, structuredClone(o)])),
  geschosse: new Map(e.floors.map(f => [f.id, [f.name, JSON.stringify(f)]])),
});
// Der Einsatzleiter gehört ins Tagebuch (m: 1, el: Name). Der erste gilt rückwirkend ab Einsatzbeginn, jeder weitere ab dem Eintragen.
// Verglichen wird auch mit der letzten Zeile: Nach „Rückgängig“ ist sie schon weg (keepLog in state.js), dann kommt keine neue dazu
function elZeile(e, alt) {
  const was = alt.el, el = elVon(e), zeilen = e.log.filter(l => l.el !== undefined), stand = zeilen.length ? zeilen[zeilen.length - 1].el : null;
  if (was === el || el === (stand ?? '')) return;
  const erster = stand === null && !was, now = Date.now();
  e.log.push({ id: uid(), t: erster ? Math.min(e.created || now, now) : now, ...(erster ? { erf: now } : {}), m: 1, el,
    text: erster ? `Einsatzleiter: ${el}` : !el ? `Einsatzleiter ausgetragen, bisher ${was}` : was ? `Einsatzleiter gewechselt: ${was} → ${el}` : `Einsatzleiter: ${el}` });
}
const gleich = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// Unterschied zwischen dem alten Stand und e als Zeilen an e.log anhängen
export function logUnterschied(e, alt, { objText, wer } = {}) {
  const now = Date.now(), w = wer?.() || '', name = o => (objText ? objText(o) : o.kind || 'Zeichen'), da = new Set();
  const zeile = (text, o, art) => {
    const p = o?.ll ? o.ll.map(x => +(+x).toFixed(5)) : undefined, last = e.log[e.log.length - 1];
    if (o && art && last?.k && last.o === o.id && last.a === art && now - last.t < RUHE) { e.log[e.log.length - 1] = { ...last, t: now, text, ...(p ? { p } : {}) }; return; }
    e.log.push({ id: uid(), t: now, text, k: 1, ...(o ? { o: o.id } : {}), ...(art ? { a: art } : {}), ...(p ? { p } : {}) });
  };
  for (const o of e.map.objects) {
    da.add(o.id);
    const v = alt.obj.get(o.id);
    if (!v) { zeile(`Karte: ${name(o)} gesetzt`, o); continue; }
    if (name(v) !== name(o)) zeile(`Karte: ${name(v)} geändert in ${name(o)}`, o);
    if (!gleich(v.ll, o.ll)) zeile(`Karte: ${name(o)} verschoben`, o, 'v');
    if (!gleich(v.pts, o.pts)) zeile(`Karte: Verlauf von ${name(o)} geändert`, o, 'p');
  }
  for (const [id, v] of alt.obj) if (!da.has(id)) zeile(`Karte: ${name(v)} gelöscht`, v);
  for (const f of e.floors) {
    const v = alt.geschosse.get(f.id);
    if (!v) zeile(`Grundriss: ${f.name} angelegt`);
    else if (v[1] !== JSON.stringify(f)) zeile(`Grundriss: ${f.name} geändert`, { id: f.id }, 'g');
  }
  for (const [id, v] of alt.geschosse) if (!e.floors.some(f => f.id === id)) zeile(`Grundriss: ${v[0]} gelöscht`);
  elZeile(e, alt);
  // Neue Zeilen (auch Tagebucheinträge) bekommen den Namen des Tablets
  if (w) for (const l of e.log) if (!alt.log.has(l.id) && !l.w) l.w = w;
}
