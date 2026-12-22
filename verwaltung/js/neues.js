// Version und „Was ist neu“ der Verwaltung. Regeln wie in ../../js/neues.js, BUILD gleich wie VERSION in verwaltung/sw.js.
export const BUILD = 1;
export const NEUES = [
  { v: '1.0.0', d: '22.12.2026', t: [
    'Feuerwehrpläne hochladen, Objektdaten ändern und löschen, auch bequem am PC.',
    'Benutzerkonten anlegen, Rollen vergeben, Passwörter zurücksetzen und angemeldete Geräte entfernen (nur Admins).',
    'Geräte einem Fahrzeug oder einer Person zuordnen und Einladungslinks erneuern (nur Admins).',
    'Fahrzeuge der Einheit mit Typ und Beladung an einer Stelle pflegen.',
    'Rückmeldungen aus der Mannschaft lesen und abhaken, auf den dafür freigeschalteten Geräten.',
    'FE2-Alarmierung und Server-Verbindung einrichten (nur Admins).',
  ] },
];
export const APP_VERSION = `${NEUES[0].v} (${BUILD})`;
