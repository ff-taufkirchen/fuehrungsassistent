// Flugbuch im Speicher des Geräts, gemeinsam für den Flugcheck und die Verwaltung.
// NUR_ADMIN = true: Der Flugcheck bietet kein Löschen mehr an, Admins löschen in der Verwaltung unter „Flugbuch“.
// In der Testphase aus (Simon, 23.12.2026). Beim Umschalten beide Apps hochzählen (flugcheck/ und verwaltung/).
export const NUR_ADMIN = false;
export const KEY = 'fc:checks';
export function laden() { try { const l = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(l) ? l : []; } catch { return []; } }
export const eintraege = () => laden().filter(x => x.ende).sort((a, b) => b.created - a.created);
// Frisch lesen: Der Flugcheck kann im selben Browser offen sein und inzwischen gespeichert haben
export function loeschen(id) { localStorage.setItem(KEY, JSON.stringify(laden().filter(x => x.id !== id || !x.ende))); }
