// Version und „Was ist neu“ der Verwaltung. Regeln wie in ../../js/neues.js, BUILD gleich wie VERSION in verwaltung/sw.js.
export const BUILD = 21;
export const NEUES = [
  { v: '1.11.2', d: '01.01.2027', t: [
    'Bei „Fahrzeuge“ lässt sich die neue Kachel „Gefahrgut“ ein- und ausblenden.',
  ] },
  { v: '1.11.1', d: '29.12.2026', t: [
    'Bei „Fahrzeuge“ lässt sich die neue Kachel „Rettungskarten“ ein- und ausblenden.',
  ] },
  { v: '1.11.0', d: '29.12.2026', t: [
    'Neu bei „Checklisten“: Admins stellen für die ganze Einheit ein, ob alle Listen, nur zum Stichwort passende oder gar keine angeboten werden und ob im Einsatz eigene Punkte erlaubt sind.',
  ] },
  { v: '1.10.0', d: '29.12.2026', t: [
    'Neuer Bereich „Checklisten“: Die mitgelieferten Listen für die Doku anpassen, ausblenden oder eigene anlegen. Admins und Führungskräfte mit Personenkonto können sie ändern.',
  ] },
  { v: '1.9.1', d: '27.12.2026', t: [
    'Bei „Fahrzeuge“ lässt sich die neue Kachel „Berichte“ ein- und ausblenden.',
  ] },
  { v: '1.9.0', d: '24.12.2026', t: [
    'Neu bei „Fahrzeuge“: Jedes Fahrzeug kann einen Vorrang bekommen (Stufe 1 bis 3). Beim Platzieren auf der Lagekarte stehen diese Fahrzeuge vor allen anderen.',
  ] },
  { v: '1.8.1', d: '23.12.2026', t: ['Vorbereitet, noch ausgeschaltet: Admins löschen Einträge im Flugbuch der Drohnen künftig hier.'] },
  { v: '1.8.0', d: '23.12.2026', t: [
    'Bei „Fahrzeuge“ lässt sich jetzt auch die Kachel „Flugcheck Drohne“ anhaken. Ohne Haken erscheint sie auf diesem Tablet nicht.',
  ] },
  { v: '1.7.0', d: '23.12.2026', t: [
    'Neu bei „Fahrzeuge“: Je Fahrzeug anhaken, welche Kacheln auf der Startseite seines Tablets erscheinen.',
  ] },
  { v: '1.6.0', d: '23.12.2026', t: [
    'Die QuickStart-Anleitung mit Bildern ist jetzt hier zu finden: unten auf jeder Seite „Anleitung“ antippen.',
  ] },
  { v: '1.5.0', d: '23.12.2026', t: [
    'Neu bei „Fahrzeuge“: Zu jedem Fahrzeug lässt sich ein Bild hinterlegen, am besten eine SVG-Datei. Tablets, die diesem Fahrzeug zugeordnet sind, zeigen es auf der Startseite.',
  ] },
  { v: '1.4.1', d: '23.12.2026', t: [
    'Feuerwehrpläne springen nach dem Zoomen nicht mehr zurück.',
  ] },
  { v: '1.4.0', d: '23.12.2026', t: [
    'Neu: Bereich „Übungen“ für Admins. Eigene Szenarien mit Einsatzstelle, Meldung, Fahrzeugen und Einlagen anlegen.',
    'Beim Start festlegen, welche Tablets teilnehmen und welches Fahrzeug sie haben. Die übrigen bleiben frei.',
    'Laufende Übung steuern: Pause, schneller, Einlagen einspielen, Fahrzeuge nachalarmieren, beenden. Ein echter Alarm geht immer vor.',
  ] },
  { v: '1.3.0', d: '22.12.2026', t: [
    'Die Reiter in den Feuerwehrplänen lassen sich umbenennen oder ausblenden: beim Plan auf „Daten“ tippen, ganz unten. Dort legst du auch fest, mit welcher Seite der Plan im Einsatz aufgeht.',
  ] },
  { v: '1.2.0', d: '22.12.2026', t: [
    'Feuerwehrpläne haben ein eigenes Feld für die Plan-Nummer. Nummern, die bisher im Namen standen, werden übernommen.',
    'Die Planliste ist aufgeräumter: Sicherung erstellen und einspielen steht jetzt unter Technik (nur Admins).',
  ] },
  { v: '1.1.0', d: '22.12.2026', t: [
    'Zugänge: Angemeldete Geräte stehen jetzt direkt unter ihrem Benutzerkonto, mit Fahrzeug und letztem Start. Zum Ändern antippen.',
    'Hinweise zeigen fehlende Zuordnungen, doppelte und lange nicht genutzte Anmeldungen. Fahrzeuge ohne Gerät werden aufgelistet.',
    'Alte eigene Anmeldungen lassen sich entfernen, auch als Admin.',
    'iPhone: Titel rückt aus dem verwischten Bereich, die Seite nutzt die ganze Höhe.',
  ] },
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
