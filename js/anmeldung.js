// Wofür ein Gerät angemeldet ist (prefs.guestAs), gemeinsam für den Führungsassistenten und die Verwaltung (Geräte zuordnen).
export const ROLES = ['KBR', 'KBI', 'KBM', 'Kommandant (KDT)', 'stv. Kommandant', 'Einsatzleiter', 'Verbandsführer', 'Zugführer', 'Gruppenführer', 'Fachberater', 'Örtl. Einsatzleiter (ÖEL)', 'Pressesprecher', 'Sonstige'];
export const WORK = ['Lagekartenführer', 'Melder', 'Führungsassistent', 'Führungsgehilfe', 'Dokumentation', 'Sachgebiet (S1–S6)', 'Sonstige'];
export const AS_KIND = { veh: 'Fahrzeug', person: 'Person', work: 'Nur mitarbeiten' };
export const asText = g => g ? `${AS_KIND[g.kind] || ''}: ${[g.label, g.typ].filter(Boolean).filter((x, i, a) => a.indexOf(x) === i).join(' · ')}` : 'nicht eingetragen';
