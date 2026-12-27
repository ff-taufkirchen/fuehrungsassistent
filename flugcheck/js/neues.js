// Version und „Was ist neu“ des Flugchecks. Regeln wie in ../../js/neues.js, BUILD gleich wie VERSION in flugcheck/sw.js.
export const BUILD = 7;
export const NEUES = [
  { v: '1.5.1', d: '27.12.2026', t: [
    'Kleine Anpassung im Hintergrund für die gemeinsame Einsatzdoku.',
  ] },
  { v: '1.5.0', d: '23.12.2026', t: ['Unter „Umgebung“ zeigt eine zweite Karte Stromleitungen, Strommasten, andere Hindernisse und Landeplätze. Vergrößert könnt ihr sie antippen und mit „Mitdrehen“ in Blickrichtung drehen lassen.', 'Die Punkte zum Abhaken stehen jetzt direkt bei der passenden Karte. Auch die anderen Schritte sind nach Arbeitsablauf geordnet.'] },
  { v: '1.4.0', d: '23.12.2026', t: ['Auf der Startseite stehen Foto und technische Daten der gewählten Drohne.'] },
  { v: '1.3.0', d: '23.12.2026', t: ['Unter „Umgebung“ zeigt eine Karte die Flugzonen rund um den Einsatzort. Vergrößert könnt ihr eine Zone antippen und seht Name und Höhe.', 'Flugzonen werden jetzt im Umkreis von 5 km gesucht statt nur direkt am Ort.', 'Gehört der Flug zu einem Einsatz im Führungsassistenten, liegt das Flugprotokoll dort auch in der Einsatzdoku.', 'Der Flugcheck kennt jetzt auch die Matrice 300 RTK. Zum Wechseln lange auf den Drohnentyp oben drücken.', 'Bei der Akku-Auswahl stehen nur noch eure drei Akkus.', 'Unter „Quellen“ steht jetzt auch bei den Notfallkarten, woher sie stammen.'] },
  { v: '1.2.0', d: '23.12.2026', t: [
    'Die App fragt die amtlichen Flugzonen der dipul für den Einsatzort ab, zum Beispiel Kontrollzonen und Flugplätze. Betrifft eine Zone eure Flughöhe, wird sie gelb.',
    'Die App sucht rund um den Einsatzort nach Stromleitungen, Masten, Türmen, Flugplätzen und Hubschrauberlandeplätzen. Was nah ist, wird gelb.',
    'Bei Dunkelheit und kurz vor Sonnenuntergang steht die Ampel auf Gelb.',
  ] },
  { v: '1.1.0', d: '23.12.2026', t: [
    'Anlass und Ort des laufenden Einsatzes stehen beim neuen Flugcheck schon drin, wenn du ihn aus dem Führungsassistenten öffnest.',
    'Das Wetter lädt von selbst für den Einsatzort, auch für eine von Hand eingetragene Adresse.',
  ] },
  { v: '1.0.0', d: '23.12.2026', t: [
    'Neu: Flugcheck für die DJI Matrice 4T, vom Flugauftrag bis zur Kontrolle nach dem Flug.',
    'Das Wetter am Einsatzort wird geladen und mit den Grenzen der Drohne verglichen. Ohne Netz lassen sich eigene Messwerte eintragen.',
    'Ampel für jeden Punkt und für den ganzen Check: Grün heißt startklar, Gelb Start mit Vorsicht, bei Rot bleibt der Start gesperrt.',
    'Mängel stehen auf der Startseite, bis sie behoben sind.',
    'Flugzeiten und Akkus werden mitgeschrieben. Jeder Check lässt sich als PDF teilen, das Flugbuch als Tabelle.',
    'Der rote Knopf „Notfall“ zeigt jederzeit die Sofortmaßnahmen.',
  ] },
];
export const APP_VERSION = `${NEUES[0].v} (${BUILD})`;
