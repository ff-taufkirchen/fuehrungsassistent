// Version und „Was ist neu“ des Führungsassistenten.
// BUILD: fortlaufende Nummer, bei JEDER Änderung +1 und gleich wie VERSION in sw.js (daran erkennen die Geräte ein Update).
// NEUES[0].v: Version für die Mannschaft – 1. Stelle großer Umbau, 2. Stelle neue Funktion, 3. Stelle nur Fehler behoben.
// Neuester Eintrag oben. Kurz und ohne Fachbegriffe schreiben: Was hat die Mannschaft davon?
export const BUILD = 154;
export const NEUES = [
  { v: '2.25.0', d: '01.01.2027', t: [
    'Neue Kachel „Gefahrgut“ auf der Startseite: Sie führt zur App „Gefahrgut-Helfer“ im App Store, dort auf „Öffnen“ tippen. Ist die App installiert, funktioniert sie auch ohne Netz, dann bitte direkt auf dem Gerät öffnen.',
  ] },
  { v: '2.24.0', d: '01.01.2027', t: [
    'AFS-Lage: Einsatzfaxe lassen sich als PDF oder Bild einfach ins Fenster ziehen, auch viele auf einmal. Der Führungsassistent liest sie, du prüfst die Liste und legst alle Einsatzstellen mit einem Tipp an. Ohne Ziehen geht es über den Knopf „Einsatzfaxe übernehmen“.',
  ] },
  { v: '2.23.0', d: '29.12.2026', t: [
    'Neu im Grundriss: Mit „Stift“ zeichnest du frei in Rot, Blau, Grün oder Schwarz, zum Beispiel auf einer Rettungskarte. Die Striche erscheinen auch in der Präsentation, löschen geht mit dem Radierer.',
    'Neu in der Präsentation: Über das kleine Zeichen neben der Uhr hakst du an, welche Infoblöcke zu sehen sind. Tippst du einen Block oder ein Geschoss an, wird es groß, nochmal tippen führt zurück.',
  ] },
  { v: '2.22.0', d: '29.12.2026', t: [
    'Neu im Grundriss: Mit „PDF“ in der Werkzeugleiste legst du ein PDF oder Bild vom Gerät auf die Grundrissseite, als eigenes Blatt oder unter ein Geschoss, zum Beispiel eine Rettungskarte. Bei mehreren Seiten wählst du eine aus. In einem gemeinsamen Einsatz sehen es alle Tablets.',
  ] },
  { v: '2.21.0', d: '29.12.2026', t: [
    'Neue Kachel „Rettungskarten“ auf der Startseite: Sie öffnet Euro Rescue mit den Rettungskarten der Fahrzeuge. Marke und Modell wählst du dort aus. Dafür braucht das Gerät Netz, ohne Netz hilft die App „Euro Rescue“, wenn sie installiert ist.',
  ] },
  { v: '2.20.0', d: '29.12.2026', t: [
    'Checklisten in der Doku: Ein Admin legt jetzt für die ganze Einheit fest, ob und wie sie verwendet werden. Alle Tablets richten sich danach.',
  ] },
  { v: '2.19.2', d: '29.12.2026', t: [
    'Ist die Lagekarte abgeschlossen oder vom Tablet gelöscht, wird auch die Doku dazu abgeschlossen. Bisher blieb sie manchmal in „Berichte“ als laufend stehen.',
  ] },
  { v: '2.19.1', d: '29.12.2026', t: [
    'Auf der Startseite steht nur noch, woran gerade gearbeitet wird. Ältere Einsätze, die nie abgeschlossen wurden, findest du über den Knopf „Frühere, nicht abgeschlossene Einsätze“ darunter.',
    'Es genügt, einen gemeinsamen Einsatz auf einem Tablet abzuschließen. Tablets, die den Abschluss bisher verpasst haben, holen ihn nach, auch bei älteren Einsätzen.',
  ] },
  { v: '2.19.0', d: '29.12.2026', t: [
    'Neu in der Doku: Checklisten zum Abhaken, jeder Haken mit Uhrzeit. Listen, die zum Einsatzstichwort passen, sind dunkel hervorgehoben. Alle Führungskräfte sehen denselben Stand und können gleichzeitig abhaken.',
    'Eigene Punkte lassen sich im Einsatz ergänzen, nicht nötige als „Entfällt“ markieren. Die Checkliste liegt als PDF bei den Protokollen.',
    'Lagekarte › Bereich › „Kreis mit Radius“: Radius wählen, Mitte antippen, fertig. Der Kreis lässt sich später verschieben und in der Größe ändern.',
    'Lagekarte › Mehr › „Messen“: Punkte antippen und die Strecke ablesen, ab drei Punkten auch die Fläche. Gemessenes wird nicht gespeichert.',
    'Beim Antippen von Schlauchleitungen, Wegen und Bereichen steht jetzt ihre Länge oder Fläche dabei.',
  ] },
  { v: '2.18.0', d: '27.12.2026', t: [
    'Die App bietet beim Sichern die passende Datei an: für einen offenen Einsatz die Lage-Datei zum Weiterarbeiten, für einen abgeschlossenen die Archivdatei mit Fotos, Protokollen und Berichten.',
    'Archivdateien lassen sich über „Einsatz aus Datei öffnen“ ansehen, nur zum Lesen und nur auf diesem Gerät. Auch die Lagekarte mit Grundriss und Kräften ist dabei.',
    'Auf der Startseite stehen nur noch offene Einsätze. Abgeschlossene findest du in „Berichte“, dort öffnest du auch ihre Lagekarte.',
    'Die Kacheln der Startseite sind immer gleich groß, egal wie viele angezeigt werden.',
    'Die Karte auf der Startseite zeigt immer Taufkirchen und nicht mehr den Ort, der zuletzt angesehen wurde.',
    'Übung: Mit „Tablets auswählen“ bestimmst du, welche Tablets mitmachen. Die übrigen bleiben im normalen Betrieb.',
  ] },
  { v: '2.17.0', d: '27.12.2026', t: [
    'Gemeinsame Doku: Fotos, Protokolle, Messungen und Einsatzdaten erscheinen jetzt auf den Tablets aller Führungskräfte. Was das HLF fotografiert, sieht der Einsatzleiter im MZF. Gäste sehen keine Fotos.',
    'Beim Abschließen unterschreibt der Einsatzleiter, wenn unsere Wehr laut Alarmfax örtlich zuständig ist, sonst der Einheitsführer. Beides lässt sich umstellen.',
    'Neue Kachel „Berichte“: gespeicherte Einsätze ansehen und einen Einsatzbericht als PDF erstellen. Tagebuchzeilen und Fotos für den Bericht einzeln anhaken.',
    'Im Einsatztagebuch stehen nur noch Einträge aus der Doku. Der Einsatzleiter wird aus der Funkskizze übernommen, der erste ab Einsatzbeginn. Änderungen auf der Karte, Statuswechsel und Wechsel der Abschnittsleitung stehen mit Uhrzeit und Tablet im neuen Logfile.',
  ] },
  { v: '2.16.1', d: '26.12.2026', t: [
    'Alarmfax fotografieren: Liegt ein Schatten auf dem Blatt, liest die App jetzt auch den dunkleren Teil. Bisher konnten dadurch Straße, Schlagwort und Koordinaten fehlen.',
    'Die Einsatznummer oben rechts auf dem Fax wird übernommen.',
    'Straße und Koordinaten landen nicht mehr im Feld Objekt. Bei Landstraßen ohne Straßennamen übernimmt die App den Abschnitt, zum Beispiel „ED12 A-Dorf - B-Dorf“.',
  ] },
  { v: '2.16.0', d: '23.12.2026', t: [
    'Die Lagekarte hat statt der schmalen Seitenleiste fünf große Knöpfe unten: Kräfte, Zeichen, Bereich, Weg / Linie und Mehr. Sie lassen sich auch mit Handschuhen treffen.',
    'Beim Zeichnen wählst du, was es ist, zum Beispiel Gefahrenbereich, Absperrung oder Schlauchleitung. Die Farbe kommt von selbst.',
    'Zeichen landen nicht mehr mehrfach auf der Karte: Einmal gesetzt ist fertig. Danach stehen unten kurz Rückgängig, Verschieben und Noch einmal.',
    'Karte gedrückt halten öffnet die Auswahl „Was ist hier?“ genau an dieser Stelle. In den Einstellungen lässt sich stattdessen ein Werkzeugrad einschalten.',
    'Mit zwei Fingern kurz auf die Karte tippen macht den letzten Schritt rückgängig.',
    'Am PC lässt sich die Lagekarte mit Tasten bedienen. Der Buchstabe steht klein auf dem Knopf, zum Beispiel B für Bereich.',
    'Beim Platzieren alarmierter Kräfte können bestimmte Fahrzeuge vorne stehen. Welche das sind, legen Admins und Führungskräfte in der Verwaltung mit dem Vorrang fest.',
  ] },
  { v: '2.15.0', d: '23.12.2026', t: [
    'Die Verwaltung ist jetzt ganz vom Führungsassistenten getrennt: Kachel und Menüpunkt gibt es hier nicht mehr. Admins und Führungskräfte öffnen sie über ihre eigene Adresse oder ein eigenes Symbol auf dem Home-Bildschirm.',
  ] },
  { v: '2.14.0', d: '23.12.2026', t: [
    'Abgeschlossene Einsätze lassen sich nicht mehr ändern. Lagekarte, Grundriss, Kräfte, Funkskizze, Einsatztagebuch und Doku sind dann nur noch zum Ansehen da, und zwar auf allen Tablets. Das gilt auch, wenn der Einsatz nur für alle Tablets beendet wurde. PDF und Export gehen weiterhin.',
    'War ein Tablet beim Abschluss ohne Netz, sperrt es den Einsatz, sobald es wieder verbunden ist.',
    'Versehentlich abgeschlossen? Ein Admin kann den Einsatz unter „Abgeschlossen · Export“ wieder öffnen. Das steht dann im Einsatztagebuch.',
  ] },
  { v: '2.13.1', d: '23.12.2026', t: [
    'Alarmierte Fahrzeuge aus Alarmfax und FE2 stehen nicht mehr alle als LF 20 da. Steht das Fahrzeug mit Funkrufname und Typ in der Verwaltung, übernimmt die App diesen Typ. Sonst richtet sie sich nach der Zahl im Funkrufnamen, zum Beispiel 40 = HLF 20, 42 = HLF 10, 21 = TLF 3000.',
    'Auch Rüst- und Gerätewagen, Dekon, Messfahrzeuge und andere seltene Fahrzeuge werden am Funkrufnamen erkannt.',
    'THW-Einheiten („Heros“) aus dem Alarmfax erscheinen nicht mehr als Rettungswagen.',
  ] },
  { v: '2.13.0', d: '23.12.2026', t: [
    'Drohnenflüge aus dem Flugcheck liegen jetzt als Flugprotokoll in der Einsatzdoku, neben Messprotokoll und Lagebesprechung. Das gilt nur für Einsätze und auf dem Gerät, auf dem der Flugcheck geführt wurde.',
  ] },
  { v: '2.12.0', d: '23.12.2026', t: [
    'Neue Kachel „Flugcheck“ für die Drohne DJI Matrice 4T: Checkliste mit Ampel, Wetterprüfung und Flugbuch, auch ohne Netz.',
    'Auf Fahrzeug-Tablets erscheint die Kachel erst, wenn sie in der Verwaltung beim Fahrzeug angehakt ist.',
  ] },
  { v: '2.11.0', d: '23.12.2026', t: [
    'In der Verwaltung lässt sich je Fahrzeug wählen, welche Kacheln auf der Startseite seines Tablets stehen. „Neuer Einsatz“ ist immer da.',
  ] },
  { v: '2.10.0', d: '23.12.2026', t: [
    'Die QuickStart-Anleitung mit Bildern ist jetzt in der App: auf der Startseite unten „Anleitung“ oder im Einsatz über die Einstellungen. Sie geht auch ohne Netz.',
    'Ein Bild in der Anleitung antippen vergrößert es.',
  ] },
  { v: '2.9.0', d: '23.12.2026', t: [
    'Ist in der Verwaltung ein Bild zu deinem Fahrzeug hinterlegt, zeigt das Tablet es auf der Startseite, auch ohne Netz.',
  ] },
  { v: '2.8.0', d: '23.12.2026', t: [
    'Neue Startseite mit großen Kacheln: Neuer Einsatz, Feuerwehrpläne, Förderstrecke und Übung lassen sich auch mit Handschuhen treffen. Die Karte steht rechts über die ganze Höhe, hochkant unter dem Wetter.',
    'Die Kachel „Feuerwehrpläne“ zeigt, wie viele Pläne auf dem Gerät liegen. Förderstrecke und Verwaltung öffnen sich direkt von der Startseite.',
  ] },
  { v: '2.7.1', d: '23.12.2026', t: [
    'Der weiße Streifen oben auf dem iPad (Uhrzeit, Akku) ist jetzt blau wie in der Förderstrecke.',
  ] },
  { v: '2.7.0', d: '23.12.2026', t: [
    'Feuerwehrplan: Der Plan bleibt nach dem Zoomen so stehen, wie du ihn eingestellt hast. Doppeltippen zeigt wieder die ganze Seite.',
    'Neu im Feuerwehrplan: Mit „Notizen“ kannst du in den Plan zeichnen. Die Notizen bleiben nur auf diesem Gerät und verschwinden mit dem Einsatzende, ohne Einsatz beim Schließen des Plans.',
  ] },
  { v: '2.6.0', d: '23.12.2026', t: [
    'Übungen lassen sich jetzt leiten: In der Verwaltung teilt ein Admin Tablets und Fahrzeuge ein, hält die Zeit an oder lässt sie schneller laufen, spielt Einlagen ein und alarmiert Fahrzeuge nach.',
    'Eigene Szenarien aus der Verwaltung stehen auch auf der Startseite unter „Übung“.',
    'Der gelbe Balken zeigt dein zugewiesenes Fahrzeug und ob die Übung pausiert.',
  ] },
  { v: '2.5.1', d: '23.12.2026', t: [
    'In Lagekarte und Grundriss ist der Knopf ⋯ oben rechts wieder auf jedem iPad zu sehen. Hochkant stehen die Bereiche in einer eigenen Zeile.',
  ] },
  { v: '2.5.0', d: '23.12.2026', t: [
    'Neu: Übungsmodus für Planspiele. Auf der Startseite „Übung“ antippen und Zimmerbrand, Verkehrsunfall oder kleine Gefahrgutlage wählen. Die alarmierten Fahrzeuge fahren von selbst auf der Lagekarte an.',
    'Übungen sind überall deutlich als ÜBUNG gekennzeichnet, stehen getrennt von den Einsätzen und lassen sich zusammen löschen.',
    'Kommt während einer Übung ein echter Alarm, geht er vor und die Übung endet.',
  ] },
  { v: '2.4.0', d: '22.12.2026', t: [
    'Einsatzverlauf und Doku sind zusammengelegt: Es gibt nur noch ein Einsatztagebuch. Statusmeldungen, Zeichen der Lagekarte und eigene Einträge stehen in einer Liste und zusammen im PDF.',
    'Was du in der Doku einträgst, sehen jetzt alle Tablets des Einsatzes. Der Listen-Knopf auf der Lagekarte öffnet dasselbe Tagebuch.',
    '„Rückgängig“ löscht keine selbst geschriebenen Tagebucheinträge mehr.',
  ] },
  { v: '2.3.2', d: '22.12.2026', t: [
    'Die Doku braucht keine PIN mehr, auch nicht für Einstellungen, zum Löschen oder für hochgeladene Einsätze. Nur wer noch einen alten, gesperrten Einsatz auf dem Tablet hat, gibt die bisherige PIN dort ein letztes Mal ein.',
  ] },
  { v: '2.3.1', d: '22.12.2026', t: [
    'Die Reiter in den Feuerwehrplänen zeigen die Namen, die in der Verwaltung vergeben wurden.',
  ] },
  { v: '2.3.0', d: '22.12.2026', t: [
    'Feuerwehrplan auf der Lagekarte: Die Karte mit den Objektdaten erscheint nur noch, wenn die Adresse des Einsatzes genau passt, nicht mehr beim Nachbargebäude. Andere Pläne öffnest du wie bisher über das FwP-Zeichen und kannst sie dort „Zum Einsatz nehmen“.',
    'Feuerwehrpläne zeigen ihre Plan-Nummer und lassen sich danach suchen.',
    'Kleine Anpassung für die Sicherung der Feuerwehrpläne in der Verwaltung.',
  ] },
  { v: '2.2.0', d: '22.12.2026', t: [
    'Der Grundriss sieht jetzt aus wie eine Blaupause: helle Linien auf blauem Grund, auch in der Präsentation und beim Teilen als Bild. Über einem Feuerwehrplan und in der Doku bleibt er weiß.',
    'Kleine Anpassung für die neue Geräteliste in der Verwaltung.',
  ] },
  { v: '2.1.0', d: '22.12.2026', t: [
    'Neue Verwaltung für Admins und Führungskräfte: Feuerwehrpläne, Zugänge, Fahrzeuge, Rückmeldungen und FE2 an einer Stelle pflegen, auch am PC. Zu finden unter ⋯ › Verwaltung.',
    'Im Führungsassistenten bleibt nur, was im Einsatz gebraucht wird: Pläne ansehen, Gäste freigeben, Host übergeben. Alles Administrative ist in die Verwaltung umgezogen.',
    'Bei „Mein Fahrzeug“ lassen sich die Fahrzeuge der Einheit einfach antippen.',
  ] },
  { v: '2.0.0', d: '22.12.2026', t: [
    'Neue Versionsnummern: Die erste Stelle steht für einen großen Umbau, die zweite für eine neue Funktion, die dritte für behobene Fehler.',
    'Diese Liste „Was ist neu“ zeigt ab jetzt, was sich geändert hat.',
    'Lagekarte: Ein gezeichneter Bereich lässt sich direkt einem Einsatzabschnitt zuordnen (Stufe „Große Lage“). Fahrzeuge ohne Abschnitt, die darin stehen, kommen automatisch dazu.',
    'Förderstrecken aus der eigenen App erscheinen im Einsatz auf der Lagekarte.',
    'Feuerwehrpläne liegen zentral bei der Einheit. Der Gasschieberplan öffnet sich bei Gaseinsätzen von selbst.',
    'Rettungstreffpunkte im Wald stehen als grüne Schilder auf der Karte.',
    'Anmeldung mit eigenem Benutzerkonto.',
    'Navigation öffnet direkt Google Maps, doppelte Knöpfe sind entfernt.',
    'Behoben: Beim Abgleich zwischen Tablets und bei der Übernahme von Alarmen konnten Daten verloren gehen.',
  ] },
];
export const APP_VERSION = `${NEUES[0].v} (${BUILD})`;
