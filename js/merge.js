// Zusammenführen, wenn ein Teil (Fahrzeug, Abschnitt, Geschoss …) hier und auf einem anderen Gerät geändert wurde.
// Zu jedem abgeglichenen Teil merkt sich sync.js je Feld eine Prüfsumme. Damit lässt sich ohne Kopie des alten
// Inhalts erkennen, welche Felder seitdem hier und welche auf dem anderen Gerät geändert wurden.

export function cyrb(str) {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(36) + (h1 >>> 0).toString(36);
}
export const H = d => cyrb(JSON.stringify(d));

// Bilder und Wetter werden als Ganzes ersetzt, Verlaufseinträge ändern sich nicht
const WHOLE = new Set(['img', 'fbg', 'wx', 'log']);
export const mergeable = kind => !WHOLE.has(kind);

const isList = v => Array.isArray(v) && v.every(x => x && typeof x === 'object' && x.id != null);
// Prüfsumme eines Feldes; Listen mit Kennungen (Wände, Türen …) je Element
const mark = v => (isList(v) ? { l: Object.fromEntries(v.map(x => [x.id, H(x)])) } : H(v));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export function fieldMarks(data) {
  const out = {};
  for (const [k, v] of Object.entries(data || {})) if (v !== undefined) out[k] = mark(v);
  return out;
}

// base: Ergebnis von fieldMarks() beim letzten gemeinsamen Stand. Wurde dasselbe Feld auf beiden Seiten verschieden
// geändert, gilt der Stand des anderen Geräts (liegt schon in der Datenbank); das Feld steht dann in conflicts.
export function merge(base, local, remote) {
  const data = { ...remote }, conflicts = [];
  for (const k of new Set([...Object.keys(base), ...Object.keys(local)])) {
    const l = local[k] === undefined ? undefined : mark(local[k]);
    const r = remote[k] === undefined ? undefined : mark(remote[k]);
    if (same(l, base[k]) || same(l, r)) continue;
    if (same(r, base[k])) { if (l === undefined) delete data[k]; else data[k] = local[k]; continue; }
    if (l?.l && r?.l && base[k]?.l) data[k] = mergeList(base[k].l, local[k], remote[k], () => conflicts.push(k));
    else conflicts.push(k);
  }
  return { data, conflicts: [...new Set(conflicts)] };
}

function mergeList(base, local, remote, conflict) {
  const mine = new Map(local.map(x => [x.id, x])), theirs = new Set(remote.map(x => x.id)), out = [];
  for (const r of remote) {
    const l = mine.get(r.id), b = base[r.id], rh = H(r);
    if (!l) {
      if (b === undefined) out.push(r);                    // dort neu
      else if (rh !== b) { out.push(r); conflict(); }      // hier gelöscht, dort geändert
      continue;
    }
    const lh = H(l);
    if (lh === rh || lh === b) out.push(r);
    else if (rh === b) out.push(l);
    else { out.push(r); conflict(); }
  }
  for (const l of local) {
    if (theirs.has(l.id)) continue;
    if (base[l.id] === undefined) out.push(l);             // hier neu
    else if (H(l) !== base[l.id]) conflict();              // dort gelöscht, hier geändert
  }
  return out;
}
