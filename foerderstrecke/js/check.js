// Aufgezeichnete Strecke auf Plausibilität prüfen: GPS-Lücken, Verlauf und Länge gegen das Wegenetz, Druck an jeder Pumpe.
// Reine Rechnung (tools/test-free.mjs). Ergebnis: [{ ok, text }]
import { plan, minAt, TANK_MIN, cumLen, pointAt, PIN } from './calc.js';
import { snap, path } from './ways.js';
const num = v => Math.round(v).toLocaleString('de-DE'), bar = v => v.toFixed(1).replace('.', ',') + ' bar';
const NEAR = 15;                            // so nah am Weg gilt ein Punkt als auf dem Weg (m)

// Anteil auf Wegen und Länge entlang der Wege; null ohne Wegenetz an dieser Stelle
export function road(net, pts) {
  const cum = cumLen(pts), len = cum[cum.length - 1]; if (!net || len < 40) return null;
  const q = [], n = Math.min(120, Math.max(2, Math.round(len / 25))); for (let i = 0; i <= n; i++) { const m = len * i / n; q.push({ m, s: snap(net, pointAt(pts, cum, m)) }); }
  if (!q.some(x => x.s)) return null;
  const on = q.filter(x => x.s && x.s.d <= NEAR), k = Math.max(1, Math.round(200 / (len / n))); let rec = 0, way = 0;
  for (let i = 0; i + 1 < on.length; i += k) {
    const a = on[i], b = on[Math.min(on.length - 1, i + k)], p = path(net, a.s, b.s), l = p && cumLen(p).pop(), d = b.m - a.m;
    if (l && l < d * 1.5 + 30) { rec += d; way += l; }                       // sonst führte der Weg nicht über dieses Netz
  }
  return { share: on.length / q.length, rec, way, diff: way > 100 ? rec / way - 1 : null };
}
export function checkRide(r, K, net) {
  const out = [], add = (ok, text) => out.push({ ok, text }), gaps = r.rec?.gaps || [], w = road(net, r.pts), p = K.res.pumps;
  add(!gaps.length, gaps.length ? `GPS war ${gaps.length === 1 ? 'einmal' : gaps.length + '-mal'} weg. Rund ${num(gaps.reduce((a, b) => a + b, 0))} m Luftlinie sind nur geschätzt, wenn möglich entlang der Straßen.` : 'GPS ohne größere Lücken');
  if (w) {
    add(w.share >= 0.85, `${Math.round(w.share * 100)} % des Wegs liegen auf Straßen und Wegen`);
    if (w.diff != null) add(Math.abs(w.diff) <= 0.05, `Länge passt ${Math.abs(w.diff) <= 0.05 ? '' : 'nicht '}zum Straßenverlauf: aufgezeichnet ${num(w.rec)} m, auf der Karte ${num(w.way)} m`);
  }
  const bad = p.map((x, i) => ({ ...x, n: i + 1 })).filter(x => x.pin != null && x.bad);
  for (const x of bad) add(false, `Pumpe ${x.n} steht zu weit weg: rechnerisch nur ${bar(Math.max(0, x.pin))} am Eingang, nötig sind ${bar(PIN)}`);
  if (!bad.length && p.length > 1) add(true, `An jeder Pumpe kommen mindestens ${bar(PIN)} an`);
  const tank = K.res.free != null;
  if (K.res.end < minAt(K.res, K.res.p.length - 1) - 1e-9) add(false, tank ? `Am Behälter kommen rechnerisch nur ${bar(Math.max(0, K.res.end))} an, eingeplant sind ${bar(TANK_MIN)} als Puffer` : `An der Einsatzstelle kommen rechnerisch nur ${bar(Math.max(0, K.res.end))} an, nötig sind ${bar(PIN)}`);
  else add(true, `${tank ? 'Am Behälter' : 'An der Einsatzstelle'} kommen ${bar(K.res.end)} an`);
  const auto = plan(K.h, { ...r.opt, fixed: null }).pumps.length;
  if (auto !== p.length) add(p.length > auto, p.length > auto ? `${p.length} Pumpen gesetzt, rechnerisch reichen ${auto}` : `${p.length === 1 ? 'Nur 1 Pumpe' : `Nur ${p.length} Pumpen`} gesetzt, rechnerisch sind ${auto} nötig`);
  else add(true, `Zahl der Pumpen passt (${auto})`);
  return out;
}
