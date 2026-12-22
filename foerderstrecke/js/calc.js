// Rechenkern der Förderstrecke. Grundlage: Merkblatt 5.008 „Wasserförderung über lange Schlauchstrecken“
// der Staatlichen Feuerwehrschulen Bayerns (Version 5.0), nur B-Schläuche. Geschlossene Schaltreihe, auf Wunsch offen mit Behälter vor der Einsatzstelle.
// Keine Zugriffe auf Seite oder Netz, damit alles einzeln prüfbar bleibt (tools/test-foerderstrecke.mjs).
export const HOSE = 20;                 // Länge eines B-Schlauchs in m
export const PIN = 1.5;                 // Mindestdruck am Pumpeneingang in bar
export const TANK_MIN = 1;              // Restdruck am Behälter in bar: eigener Sicherheitspuffer, das Merkblatt nennt keinen Wert
export const PUMP_Q = 1000;             // PFPN 10-1000: Nennförderstrom in l/min
export const ONE_LINE_MAX = 1000;       // darüber empfiehlt das Merkblatt zwei Leitungen
export const LINE_MAX = 1200;           // höchster Tabellenwert je Leitung
export const FLOWS = [600, 800, 1000, 1200, 1600, 2000];
// Reibungsverlust in bar je 100 m B-Leitung (Merkblatt, Tabelle 3)
const LOSS = [[600, 0.7], [800, 1.2], [1000, 1.7], [1200, 2.4]];
const EPS = 1e-9;

// Unter 600 l/min nennt das Merkblatt keinen Wert: mit dem Wert für 600 l/min rechnen (sichere Seite)
export function loss100(q) {
  if (q <= LOSS[0][0]) return LOSS[0][1];
  for (let i = 1; i < LOSS.length; i++) if (q <= LOSS[i][0]) {
    const [q0, v0] = LOSS[i - 1], [q1, v1] = LOSS[i];
    return v0 + (v1 - v0) * (q - q0) / (q1 - q0);
  }
  return null;                          // über 1.200 l/min je Leitung: keine Angabe
}
export const DEFAULTS = { q: 800, lines: 1, pout: 10, extra: 0, bridges: 0, open: 0, vol: 5000 };   // open: Behälter vor der Einsatzstelle, vol: sein Inhalt in l
// Sinnvolle Zahl der Leitungen für eine Wassermenge
export const linesFor = q => (q > ONE_LINE_MAX ? 2 : 1);

const R = 6371008.8, rad = d => d * Math.PI / 180;
export function meters(a, b) {
  const s = Math.sin(rad(b[0] - a[0]) / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(rad(b[1] - a[1]) / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
}
export function cumLen(pts) { const c = [0]; for (let i = 1; i < pts.length; i++) c.push(c[i - 1] + meters(pts[i - 1], pts[i])); return c; }
export function pointAt(pts, cum, m) {
  if (m <= 0) return pts[0];
  for (let i = 1; i < pts.length; i++) if (m <= cum[i]) {
    const t = (m - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1);
    return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t];
  }
  return pts[pts.length - 1];
}
// Kartenmeter je Schlauch: Zuschlag für Bögen (in %) verkürzt, was ein Schlauch auf der Karte überbrückt
export const stepLen = extra => HOSE / (1 + (extra || 0) / 100);
// Kupplungspunkte der Strecke: alle 20 m Schlauch einer, dazu das Ende
export function stations(pts, extra = 0) {
  if (pts.length < 2) return { len: 0, step: stepLen(extra), m: [], ll: [] };
  const cum = cumLen(pts), len = cum[cum.length - 1], step = stepLen(extra), m = [];
  const n = Math.max(1, Math.ceil(len / step - 1e-6));
  for (let i = 0; i < n; i++) m.push(i * step);
  m.push(len);
  return { len, step, m, ll: m.map(x => pointAt(pts, cum, x)) };
}

// Teilstück des Verlaufs von Meter a bis Meter b
export function slice(pts, a, b) { const c = cumLen(pts); return [pointAt(pts, c, a), ...pts.filter((_, i) => c[i] > a && c[i] < b), pointAt(pts, c, b)]; }

// h: Höhe je Kupplungspunkt (m). fixed: von Hand gesetzte Verstärkerpumpen als Nummern der Kupplungspunkte, sonst null.
// Offene Schaltreihe: Das Wasser läuft in einen Behälter, die Leitung ab der letzten Pumpe braucht am Ende keinen Eingangsdruck, nur den Puffer TANK_MIN.
// Ergebnis: pumps [{ i, pin, pout, bad }] (erste = an der Wasserentnahme, pin null), p = Druck je Punkt
// (an Pumpen der Eingangsdruck), end = Druck am Ende, issues = Hinweise.
export function plan(h, opt) {
  const o = { ...DEFAULTS, ...opt }, qLine = o.q / o.lines, l100 = loss100(qLine), n = h.length - 1;
  if (n < 1) return null;
  const perSite = Math.max(1, Math.ceil(o.q / PUMP_Q - EPS));
  const res = { ok: true, qLine, loss: l100, perSite, pumps: [], p: [], max: o.pout, end: 0, issues: [] };
  if (l100 == null) { res.ok = false; res.issues.push('flow'); return res; }
  const fric = l100 * HOSE / 100, d = i => fric + (h[i] - h[i - 1]) / 10;   // Verlust des Schlauchs vor Punkt i
  const fixed = opt.fixed ? new Set(opt.fixed.filter(i => i > 0 && i < n)) : null;
  // Kommt das Wasser ab Punkt i ohne weitere Pumpe mit Puffer bis zum Behälter?
  const fills = i => { if (!o.open) return false; let c = o.pout; for (let j = i + 1; j <= n; j++) if ((c -= d(j)) < TANK_MIN - EPS) return false; return true; };
  let cur = o.pout, last = !fixed && fills(0);
  res.pumps.push({ i: 0, pin: null, pout: o.pout, bad: false }); res.p.push(cur);
  for (let i = 1; i <= n; i++) {
    if (!fixed && !last && cur - d(i) < PIN - EPS) {
      if (res.pumps[res.pumps.length - 1].i === i - 1) { res.ok = false; res.issues.push('steep'); }   // schon ein Schlauch ist zu steil
      else { res.pumps.push({ i: i - 1, pin: cur, pout: o.pout, bad: false }); cur = o.pout; last = fills(i - 1); }
    }
    cur -= d(i);
    res.p.push(cur);
    if (fixed?.has(i)) { const bad = cur < PIN - EPS; res.pumps.push({ i, pin: cur, pout: o.pout, bad }); if (bad) res.ok = false; cur = o.pout; }
    if (cur > res.max) res.max = cur;
  }
  res.end = res.p[n];
  if (o.open) res.free = res.pumps[res.pumps.length - 1].i;
  res.low = res.p.map((v, i) => (v < minAt(res, i) - EPS ? i : -1)).filter(i => i >= 0);
  if (res.low.length) { res.ok = false; if (!res.issues.includes('steep')) res.issues.push('low'); }
  return res;
}

// Mindestdruck an einem Kupplungspunkt: hinter der letzten Pumpe vor einem Behälter genügt der Puffer
export const minAt = (res, i) => (res.free != null && i > res.free ? TANK_MIN : PIN);
// Zeit in Minuten, die der Behälter bei einer Unterbrechung überbrückt
export const bufferMin = o => (o.open && o.vol ? o.vol / o.q : 0);

// Material nach Merkblatt: je Pumpe 2 B-Schläuche Reserve, je 3 Pumpen 1 Reservepumpe, dazu ein Löschfahrzeug.
// Druckbegrenzungsventil vor jeder Pumpe, die Wasser aus der Leitung bekommt (auch vor der an der Einsatzstelle).
// Offene Schaltreihe: Behälter, davor Druckbegrenzungsventil und Verteiler zum Regeln des Wasserstands.
export function material(res, hoses, opt) {
  const o = { ...DEFAULTS, ...opt }, sites = res.pumps.length, pumps = sites * res.perSite;
  return {
    sites, pumps, sparePumps: Math.ceil(pumps / 3),
    hoses: hoses * o.lines, spareHoses: pumps * 2,
    valves: (sites - 1) * res.perSite + 1, bridges: (o.bridges || 0) * o.lines, tanks: o.open ? 1 : 0,
    water: Math.round(Math.PI * 0.0375 ** 2 * hoses * HOSE * o.lines * 1000),   // Liter in der gefüllten Leitung (75 mm)
  };
}
