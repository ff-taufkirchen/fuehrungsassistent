// Verwaltung › Zugänge: angemeldete Geräte den Benutzerkonten und Fahrzeugen zuordnen (nur Rechnung, ohne Oberfläche).
// Ein Eintrag in lk_members ist eine Anmeldung in einem Browser oder einer Home-Bildschirm-App, kein Fahrzeug. Dasselbe iPad kann
// also mehrfach vorkommen. Wofür es da ist, steht im Namen („Funkrufname · Typ“, siehe applyAs in js/unit.js).
import { ROLES, WORK, AS_KIND } from '../../js/anmeldung.js';
import { sameVeh } from '../../foerderstrecke/js/team.js';

export const OLD_DAYS = 60;
const RUFNAME = /\b\d{2}\/\d{1,2}\b/;   // zweistellige erste Kennzahl = Fahrzeug, einstellig = Person

// kind: veh (veh = Eintrag der Fahrzeugliste oder null), person, work, adm (nur in der Verwaltung angemeldet) oder null (nicht zugeordnet)
export function useOf(name, fleet) {
  const p = String(name || '').split(' · ').map(s => s.trim()).filter(Boolean);
  const veh = p.length ? fleet.find(f => sameVeh({ name: f.name }, { name: p[0] })) : null;
  if (veh) return { kind: 'veh', veh, text: [veh.typ, veh.name].filter(Boolean).join(' · ') };
  if (RUFNAME.test(p[0])) return { kind: 'veh', veh: null, text: [...p].reverse().join(' · ') };
  const last = p[p.length - 1];
  if (last === 'Verwaltung') return { kind: 'adm', text: 'Nur Verwaltung' };
  const kind = WORK.includes(last) && last !== 'Sonstige' ? 'work' : ROLES.includes(last) && last !== 'Sonstige' ? 'person' : null;
  if (kind) return { kind, text: p.join(' · ') };
  return last === 'Sonstige' ? { kind: 'work', text: p.join(' · ') } : { kind: null, text: p.join(' · ') || 'Gerät' };
}
// as: in der Verwaltung hinterlegte Zuordnung { label, typ, kind, u }. Wartet sie noch auf das Gerät?
export const waiting = (m, as) => (as && as.u > new Date(m.updated).getTime() && !String(m.name).startsWith(as.label) ? `${AS_KIND[as.kind]} ${as.label}` : null);
export const isOld = (m, now = Date.now()) => now - new Date(m.updated).getTime() > OLD_DAYS * 864e5;

// Geräte je Konto, neueste zuerst. guests und rest (alte Stammgeräte ohne Konto) stehen für sich.
export function group(dev, acc) {
  const byAcc = new Map(acc.map(a => [a.login, []])), guests = [], rest = [];
  for (const m of [...dev].sort((a, b) => new Date(b.updated) - new Date(a.updated))) (m.role === 'guest' ? guests : byAcc.get(m.acc) || rest).push(m);
  return { byAcc, guests: guests.sort((a, b) => (b.status === 'pending') - (a.status === 'pending')), rest };
}
// Fahrzeuge der Liste, für die kein freigegebenes Gerät angemeldet ist
export const without = (dev, fleet) => fleet.filter(f => !dev.some(m => m.status === 'ok' && m.role !== 'guest' && useOf(m.name, fleet).veh === f));
