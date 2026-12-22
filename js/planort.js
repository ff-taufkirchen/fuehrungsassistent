// Feuerwehrpläne: Welcher gehört zum Einsatzort, und welche Plan-Nummer steckt im Namen? Reine Rechnung ohne Oberfläche (tools/test-planort.mjs).
// Der Plan eines Nachbargebäudes darf nicht erscheinen: Entscheidend ist die Adresse, nicht die Entfernung.
export function distM(a, b) {
  const R = 6371000, r = Math.PI / 180, dLat = (b[0] - a[0]) * r, dLng = (b[1] - a[1]) * r;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}
const HIER_M = 40;     // ohne Hausnummer: so nah muss der Plan am Einsatzort liegen
const FERN_M = 2000;   // gleiche Straße in einem anderen Ort
const norm = s => String(s || '').normalize('NFC').toLowerCase().replace(/ß/g, 'ss').replace(/strasse\b|str\.?(?=\s|\d|$)/g, 'str').replace(/[^a-z0-9äöü]+/g, '');
// „Hauptstr. 12-16, 84416 Taufkirchen“ → Straße, Hausnummer von/bis, Zusatz, Ort; null ohne Hausnummer
export function parseAddr(a) {
  const [str, ...rest] = String(a || '').split(',');
  const m = str.match(/^(.*?\D)\s*(\d+)(?:\s*([a-z])\b)?(?:\s*[-–/]\s*(\d+)(?:\s*[a-z]\b)?)?/i); if (!m || !norm(m[1])) return null;
  const von = +m[2], bis = m[4] ? +m[4] : von;
  return { str: norm(m[1]), von, bis: bis > von ? bis : von, zus: (m[3] || '').toLowerCase(), ort: norm(rest.join(' ').replace(/\([^)]*\)|\d{5}/g, ' ')) };
}
// Gleiche Straße und Hausnummer. Ein Bereich (12-16) gilt für seine Straßenseite: 12, 14 und 16, aber nicht 13
export function sameAddr(a, b) {
  if (!a || !b || a.str !== b.str) return false;
  if (a.von === a.bis && b.von === b.bis) return a.von === b.von && a.zus === b.zus;
  if (a.von > b.bis || b.von > a.bis) return false;
  const seite = x => ((x.bis - x.von) % 2 ? -1 : x.von % 2), sa = seite(a), sb = seite(b);
  return sa < 0 || sb < 0 || sa === sb;
}
const andererOrt = (a, b) => a.ort && b.ort && !a.ort.includes(b.ort) && !b.ort.includes(a.ort);

export function planForEinsatz(plans, e) {
  if (!e) return null;
  const al = e.alarm || {}, adr = [al.strasse && `${al.strasse}, ${al.ort || ''}`, e.ort].map(parseAddr).filter(Boolean);
  const weit = p => (e.ziel && p.ll ? distM(e.ziel, p.ll) : null);
  const list = plans.map(p => ({ p, a: parseAddr(p.adresse), d: weit(p) }));
  const hit = list.filter(x => adr.some(a => sameAddr(a, x.a) && !(x.d > FERN_M && andererOrt(a, x.a)))).sort((x, y) => (x.d ?? 1e9) - (y.d ?? 1e9))[0];
  if (hit) return hit.p;
  // Hausnummer fehlt beim Einsatz oder beim Plan (Weiler, Gewerbegebiet): nur der Plan direkt am Einsatzort
  return list.filter(x => x.d != null && x.d <= HIER_M && !(adr.length && x.a)).sort((x, y) => x.d - y.d)[0]?.p || null;
}

// Plan-Nummer der Kreisbrandinspektion aus Name oder Dateiname lösen: „(ED 61-440) Wohnhaus“ → ED 61-440 und Wohnhaus
const NR = '([A-ZÄÖÜ]{1,3})[ _]?(\\d{1,3})\\s?-\\s?(\\d{1,4})(?!\\d)';
export function splitNr(name) {
  const s = String(name || ''), m = s.match(new RegExp(`\\(\\s*${NR}\\s*\\)`)) || s.match(new RegExp(`^\\s*${NR}(?=\\s|_|$)`));
  if (!m) return { nr: '', name: s };
  return { nr: `${m[1]} ${m[2]}-${m[3]}`, name: s.replace(m[0], ' ').replace(/\s+/g, ' ').replace(/^[\s_,:–-]+|[\s_,:–-]+$/g, '') || s };
}
// Einmal je Plan ohne eigenes Feld: Nummer übernehmen und aus dem Namen nehmen (ein geleertes Feld bleibt leer)
export function fillNr(p) {
  if (p.nr !== undefined) return p;
  const n = splitNr(p.name);
  p.nr = n.nr || splitNr(p.fname).nr; if (n.nr) p.name = n.name;
  return p;
}
