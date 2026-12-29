// Maße auf der Lagekarte: Kreis um einen Punkt, Länge einer Strecke, Größe einer Fläche. Punkte sind [Breite, Länge], Ergebnisse in Metern.
const R = 6371008.8, RAD = Math.PI / 180;

export function abstand(a, b) {
  const h = Math.sin((b[0] - a[0]) * RAD / 2) ** 2 + Math.cos(a[0] * RAD) * Math.cos(b[0] * RAD) * Math.sin((b[1] - a[1]) * RAD / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}
export const laenge = pts => pts.reduce((s, p, i) => (i ? s + abstand(pts[i - 1], p) : 0), 0);
// Fläche des geschlossenen Vielecks. Eben gerechnet, das genügt für Einsatzstellen
export function flaeche(pts) {
  if (pts.length < 3) return 0;
  const [b0, l0] = pts[0], k = Math.cos(b0 * RAD), P = pts.map(([b, l]) => [(l - l0) * RAD * R * k, (b - b0) * RAD * R]);
  return Math.abs(P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
}
// Kreis als Vieleck: So kennen ihn auch ältere App-Fassungen und alles, was mit Bereichen rechnet (Abschnitte, Export, Bericht)
export function kreis([b, l], r, n = 72) {
  const db = r / R / RAD, dl = db / Math.cos(b * RAD);
  return Array.from({ length: n }, (_, i) => { const w = 2 * Math.PI * i / n; return [+(b + db * Math.cos(w)).toFixed(7), +(l + dl * Math.sin(w)).toFixed(7)]; });
}
const zahl = (x, s = 0) => x.toLocaleString('de-DE', { maximumFractionDigits: s });
export const fmtStrecke = m => (m < 1000 ? `${zahl(m)} m` : `${zahl(m / 1000, 2)} km`);
export const fmtFlaeche = q => (q < 10000 ? `${zahl(q)} m²` : `${zahl(q / 10000, 2)} ha`);
// Eingabe „50“, „1.000“, „75 m“ → Meter; null, wenn unbrauchbar
export function leseRadius(s) {
  const m = String(s ?? '').trim().match(/^(\d{1,3}(?:\.\d{3})+|\d+)(?:,\d+)?\s*(?:m|Meter)?$/i), r = m ? +m[1].replace(/\./g, '') : 0;
  return r >= 1 && r <= 20000 ? r : null;
}
