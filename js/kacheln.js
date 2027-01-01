// Kacheln der Startseite, die sich in der Verwaltung je Fahrzeug ein- und ausblenden lassen. „Neuer Einsatz“, „Einstellungen“ und „Anmelden“
// bleiben immer. Neue Kachel: Button in index.html (.home-tiles, Klasse ht-big) und hier eine Zeile.
// def: Vorgabe für Fahrzeuge, bei denen nichts gewählt ist. Am Fahrzeug (Feld tiles) stehen nur Abweichungen davon,
// damit später hinzugekommene Kacheln bei allen Fahrzeugen nach ihrer Vorgabe erscheinen.
export const TILES = [
  { id: 'plaene', btn: 'plansBtn', name: 'Feuerwehrpläne', def: true },
  { id: 'fs', btn: 'fsBtn', name: 'Förderstrecke', def: true },
  { id: 'ueb', btn: 'uebBtn', name: 'Übung', def: true },
  { id: 'berichte', btn: 'brBtn', name: 'Berichte', def: true },
  { id: 'rk', btn: 'rkBtn', name: 'Rettungskarten (Euro Rescue)', def: true },
  { id: 'gg', btn: 'ggBtn', name: 'Gefahrgut (App Gefahrgut-Helfer)', def: true },
  { id: 'fc', btn: 'fcBtn', name: 'Flugcheck Drohne', def: false },
];
export const tileOn = (tiles, t) => (typeof tiles?.[t.id] === 'boolean' ? tiles[t.id] : t.def);
// Auswahl { id: an? } → zu speichernde Abweichungen, null = alles nach Vorgabe. old: Kacheln, die diese Fassung noch nicht kennt, bleiben erhalten
export function tilesOf(sel, old = null) {
  const out = { ...old };
  for (const t of TILES) { if (!!sel[t.id] === t.def) delete out[t.id]; else out[t.id] = !!sel[t.id]; }
  return Object.keys(out).length ? out : null;
}
// veh: Gerät gehört zu einem Fahrzeug. Ohne Fahrzeug (Handy der Führungskraft, Großbildschirm) sind alle Kacheln da
export function showTiles(tiles, veh) {
  let n = 1;
  for (const t of TILES) { const b = document.getElementById(t.btn); if (!b) continue; b.hidden = veh && !tileOn(tiles, t); if (!b.hidden) n++; }
  const box = document.getElementById('newBtn')?.parentNode; if (box) box.dataset.n = n;
}
