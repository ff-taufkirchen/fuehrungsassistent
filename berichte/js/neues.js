// Version und „Was ist neu“ der Berichtsverwaltung. Regeln wie in ../../js/neues.js, BUILD gleich wie VERSION in berichte/sw.js.
export const BUILD = 1;
export const NEUES = [
  { v: '1.0.0', d: '27.12.2026', t: [
    'Alle Einsätze aus der gemeinsamen Doku an einer Stelle: Tagebuch, Fotos, Protokolle, Einsatzdaten und Logfile.',
    'Einsatzbericht als PDF: Tagebuchzeilen, Fotos und Protokolle einzeln anhaken. Der Bericht bleibt gespeichert und lässt sich später ändern.',
    'Wurden zu einem Einsatz zwei Dokus geführt, lassen sich beide in einem Bericht zusammenfassen.',
  ] },
];
export const APP_VERSION = `${NEUES[0].v} (${BUILD})`;
