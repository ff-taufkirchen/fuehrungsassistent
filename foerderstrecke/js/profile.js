// Höhen- und Druckverlauf als SVG. c = Ergebnis aus app.js: { m, h, res }
import { PIN, minAt } from './calc.js';
const de = (v, n = 1) => v.toFixed(n).replace('.', ',');
const nice = (span, n) => { const r = span / n, p = 10 ** Math.floor(Math.log10(r)), f = r / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; };

export function profileSVG(c, W, cur = null) {
  const { m, h, res } = c, L = 46, R = 14, len = m[m.length - 1], pw = W - L - R, T1 = 30, H1 = 130, T2 = T1 + H1 + 40, H2 = 170, H = T2 + H2 + 38;
  const x = v => L + v / len * pw;
  const lo = Math.min(...h), hi = Math.max(...h), pad = Math.max(4, (hi - lo) * 0.15), h0 = Math.floor(lo - pad), h1 = Math.ceil(hi + pad);
  const hy = v => T1 + H1 - (v - h0) / (h1 - h0) * H1;
  const pm = Math.max(res.max, 10), pmin = Math.min(0, ...res.p), py = v => T2 + H2 - (v - pmin) / (pm - pmin) * H2;
  const line = (f, y) => m.map((v, i) => `${i ? 'L' : 'M'}${x(v).toFixed(1)} ${y(f[i]).toFixed(1)}`).join('');
  const at = new Map(res.pumps.map((p, k) => [p.i, { ...p, k }]));
  // Drucklinie: an jeder Verstärkerpumpe senkrecht hoch auf den Ausgangsdruck
  let d = '', red = '';
  m.forEach((v, i) => {
    const X = x(v).toFixed(1), Y = py(res.p[i]).toFixed(1);
    d += `${i ? 'L' : 'M'}${X} ${Y}`;
    if (i && at.has(i)) d += `L${X} ${py(at.get(i).pout).toFixed(1)}`;
    if (i && res.p[i] < minAt(res, i) - 1e-9) { const a = at.has(i - 1) ? at.get(i - 1).pout : res.p[i - 1]; red += `M${x(m[i - 1]).toFixed(1)} ${py(a).toFixed(1)}L${X} ${Y}`; }
  });
  const hs = nice(h1 - h0, 3), xs = nice(len, W > 600 ? 7 : 4), ticks = (a, b, s) => { const o = []; for (let v = Math.ceil(a / s) * s; v <= b + 1e-9; v += s) o.push(v); return o; };
  let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Höhen- und Druckverlauf der Strecke">
    <text x="${L}" y="14" class="cap">${c.src === 'hand' ? 'Höhenunterschied, m' : 'Gelände, m über Meer'}</text>
    <path d="${line(h, hy)}L${x(len)} ${T1 + H1}L${L} ${T1 + H1}Z" class="ground"/><path d="${line(h, hy)}" class="gline"/>`;
  for (const v of ticks(h0, h1, hs)) s += `<text x="${L - 14}" y="${hy(v) + 4}" class="ax" text-anchor="end">${v}</text>`;
  s += `<text x="${L}" y="${T2 - 12}" class="cap">Druck in der Leitung, bar</text>`;
  const end = res.free != null ? Math.max(x(m[res.free]), L + 110) : W - R;       // Mindestdruck gilt nur bis zur letzten Pumpe vor einem Behälter
  for (const v of ticks(pmin, pm, pm - pmin > 14 ? 5 : 2)) s += `<line x1="${L}" x2="${W - R}" y1="${py(v)}" y2="${py(v)}" class="grid"/><text x="${L - 6}" y="${py(v) + 4}" class="ax" text-anchor="end">${v}</text>`;
  if (res.free !== 0) s += `<line x1="${L}" x2="${end}" y1="${py(PIN)}" y2="${py(PIN)}" class="min"/><text x="${end}" y="${py(PIN) + 14}" class="ax" text-anchor="end">mindestens 1,5 bar</text>`;
  for (const [i, p] of at) s += `<line x1="${x(m[i])}" x2="${x(m[i])}" y1="${hy(h[i])}" y2="${T2 + H2}" class="pl"/>`;
  s += `<path d="${d}" class="press"/>${red ? `<path d="${red}" class="press bad"/>` : ''}`;
  for (const [i, p] of at) s += `<circle cx="${x(m[i])}" cy="${hy(h[i])}" r="10" class="pump ${p.bad ? 'bad' : ''}"/><text x="${x(m[i])}" y="${hy(h[i]) + 4}" class="pn" text-anchor="middle">${p.k + 1}</text>`;
  for (const v of ticks(0, len, xs)) s += `<text x="${x(v)}" y="${T2 + H2 + 16}" class="ax" text-anchor="middle">${v.toLocaleString('de-DE')}</text>`;
  s += `<text x="${L + pw / 2}" y="${H - 4}" class="ax" text-anchor="middle">Meter ab Wasserentnahme</text>`;
  if (cur != null) s += `<line x1="${x(m[cur])}" x2="${x(m[cur])}" y1="${T1}" y2="${T2 + H2}" class="cur"/><circle cx="${x(m[cur])}" cy="${py(res.p[cur])}" r="5" class="cd"/>`;
  return s + '</svg>';
}
// Kupplungspunkt zu einer Stelle im Bild
export function indexAt(c, W, px) { const len = c.m[c.m.length - 1], v = (px - 46) / (W - 60) * len; let b = 0; c.m.forEach((q, i) => { if (Math.abs(q - v) < Math.abs(c.m[b] - v)) b = i; }); return b; }
export { de };
