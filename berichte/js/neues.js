// Version und „Was ist neu“ der Berichtsverwaltung. Regeln wie in ../../js/neues.js, BUILD gleich wie VERSION in berichte/sw.js.
export const BUILD = 4;
export const NEUES = [
  { v: '1.2.1', d: '29.12.2026', t: [
    'Alte Einsätze, die für die Einheit längst beendet sind, stehen nicht mehr als „läuft“ in der Liste und lassen sich als Archivdatei sichern.',
    'Läuft ein alter Einsatz hier trotzdem noch, kannst du ihn mit „Einsatz abschließen“ beenden.',
  ] },
  { v: '1.2.0', d: '29.12.2026', t: ['Checklisten aus der Doku stehen bei den Protokollen und lassen sich als PDF an den Bericht hängen.'] },
  { v: '1.1.0', d: '27.12.2026', t: [
    'Archivdatei: Ein abgeschlossener Einsatz lässt sich mit Lagekarte, Fotos, Protokollen, Logfile und Berichten in einer verschlüsselten Datei sichern. Die App prüft die gespeicherte Datei und bietet danach an, den Einsatz vom Server zu löschen.',
    'Archivdateien lassen sich hier wieder öffnen, auch ohne Netz: nur zum Lesen und nur auf diesem Gerät.',
    'Bei abgeschlossenen Einsätzen lässt sich die Lagekarte öffnen, wenn dieses Gerät im Einsatz war. Einsätze, die nur auf diesem Gerät liegen, stehen darunter.',
  ] },
  { v: '1.0.0', d: '27.12.2026', t: [
    'Alle Einsätze aus der gemeinsamen Doku an einer Stelle: Tagebuch, Fotos, Protokolle, Einsatzdaten und Logfile.',
    'Einsatzbericht als PDF: Tagebuchzeilen, Fotos und Protokolle einzeln anhaken. Der Bericht bleibt gespeichert und lässt sich später ändern.',
    'Wurden zu einem Einsatz zwei Dokus geführt, lassen sich beide in einem Bericht zusammenfassen.',
  ] },
];
export const APP_VERSION = `${NEUES[0].v} (${BUILD})`;
