// Inhalt des Flugchecks für die DJI Matrice 4T. Reiner Text, hier ändern, wenn die Wehr etwas anders macht.
// Nach jeder Änderung BUILD in neues.js und VERSION in sw.js erhöhen. Kennungen (id) nicht umbenennen: gespeicherte Checks verweisen darauf.
// must: Ohne Antwort bleibt die Ampel gesperrt; ohne must wird ein offener Punkt nur gelb. art: nur bei Einsatz oder Übung. q: Quelle, siehe QUELLEN.

export const QUELLEN = {
  dji: ['DJI Matrice 4 Series, Benutzerhandbuch', 'Vorflug-Checkliste S. 21, Akku S. 31, Rückkehr S. 36–42; dazu die Sicherheitsrichtlinien Stand 31.03.2026'],
  egred: ['EGRED: Empfehlungen für gemeinsame Regelungen zum Einsatz von Drohnen im Bevölkerungsschutz (BBK)', 'Muster-Checklisten in Anhang 3 der ersten Ausgabe. Seit Dezember 2025 ist das Luftfahrt-Bundesamt zuständig.'],
  sts: ['BOS-Standardszenarien (STS-BOS) zu den EGRED 2', 'Einsatzgebiete, Höhe und Abstände'],
  dfv: ['Fachempfehlung „Drohnen in den Feuerwehren“ (DFV/AGBF), August 2025', 'Besetzung, Rechtslage'],
  drk: ['DRK-Dienstvorschrift „Einsatz von Drohnen im Bevölkerungsschutz“', 'Kapitel 5.3, folgt den EGRED'],
  dipul: ['dipul, geografische Gebiete', 'Amtliche Flugzonen am Einsatzort. Quelle Geodaten: DFS, BKG 2026, Lizenz CC BY-ND 4.0'],
  osm: ['OpenStreetMap', 'Hindernisse und Landeplätze in der Umgebung. Gelb ab 100 m, Flugplätze ab 1,5 km (angelehnt an § 21h LuftVO)'],
  luftvo: ['§ 21k LuftVO', 'Ausnahmen für Behörden und Organisationen mit Sicherheitsaufgaben'],
  fa: ['Ergänzung ohne amtliche Quelle', 'Von uns für diese App ergänzt, bitte in der Wehr prüfen'],
};

// Nummern der vorhandenen Flugakkus (Simon, 23.12.2026: drei Stück)
export const AKKUS = [1, 2, 3];

export const GEBIETE = {
  1: ['Einsatzstelle', 'Der Bereich unter der Drohne ist abgesperrt, nur eingewiesene Einsatzkräfte halten sich dort auf (STS-BOS-01).'],
  2: ['Ländlich', 'Dünn besiedelt. Abstand zu Unbeteiligten einhalten (STS-BOS-02).'],
  3: ['Bebaut', 'Eingewiesene Kräfte mit Rettungsmittel müssen in 3 Minuten an jeder möglichen Absturzstelle sein (STS-BOS-03).'],
};

export const PHASEN = [
  { id: 'auftrag', name: 'Auftrag', punkte: [
    { id: 'auftrag', must: 1, t: 'Flugauftrag klar', h: 'Ziel und Flugbereich mit der Einsatzleitung besprochen, Flug ist genehmigt.', q: 'egred' },
    { id: 'recht', must: 1, art: 'einsatz', t: 'Flug gehört zum Einsatzauftrag', h: 'Nur dann gelten die Ausnahmen für BOS.', q: 'luftvo' },
    { id: 'rechtueb', must: 1, art: 'uebung', t: 'Übungsflug ist erlaubt', h: 'Rechtsgrundlage mit der Führung geklärt. Vorführungen und Tag der offenen Tür fallen nicht unter die BOS-Ausnahme.', q: 'dfv' },
    { id: 'fit', must: 1, t: 'Team ist fit und eingewiesen', h: 'Kein Alkohol, keine Medikamente, nicht übermüdet. Jeder kennt seine Aufgabe und das Verhalten im Notfall.', q: 'dji' },
    { id: 'funk', must: 1, t: 'Funk geprüft', h: 'Verbindung zur Einsatzleitung und im Drohnenteam steht.', q: 'egred' },
  ] },
  { id: 'luft', name: 'Umgebung', punkte: [
    { id: 'geo', must: 1, t: 'Luftraum geprüft', h: 'Kontrollzone, Flugplatz, Hubschrauberlandeplatz, Flugbeschränkung? Dann zuerst Freigabe oder Absprache.', q: 'sts', link: ['Geozonen auf dipul.bund.de', 'https://dipul.bund.de/'] },
    { id: 'heli', must: 1, t: 'Andere Luftfahrzeuge abgefragt', h: 'Leitstelle kennt den Flug. Hubschrauber oder weitere Drohnen gemeldet? Bei Annäherung sofort landen.', q: 'drk' },
    { id: 'hindernis', must: 1, t: 'Hindernisse erkundet', h: 'Leitungen, Masten, Kräne, Bäume. Höhe des höchsten Hindernisses merken, sie bestimmt die Rückkehrhöhe.', q: 'egred' },
    { id: 'menschen', must: 1, t: 'Keine Menschenansammlung im Flugbereich', h: 'Abstand zu Unbeteiligten siehe oben.', q: 'sts' },
    { id: 'platz', must: 1, t: 'Start- und Landeplatz gesichert', h: 'Eben, frei von losen Teilen, abgesperrt. Drohne rund 5 m vor dem Fernpiloten.', q: 'dji' },
  ] },
  { id: 'geraet', name: 'Gerät', punkte: [
    { id: 'sicht', must: 1, t: 'Drohne ohne Schäden', h: 'Gehäuse, Arme und Landefüße. Kein Wasser, Öl oder Sand, Lüftungsöffnungen frei.', q: 'dji' },
    { id: 'arme', must: 1, t: 'Arme ganz ausgeklappt', h: 'Motoren nie mit eingeklappten Armen starten.', q: 'dji' },
    { id: 'prop', must: 1, t: 'Propeller in Ordnung', h: 'Alle vier vom gleichen Typ, fest, ohne Risse oder Kerben, ganz ausgeklappt.', q: 'dji' },
    { id: 'akku', must: 1, t: 'Akku sitzt fest', h: 'Geladen, nicht aufgebläht, beide Verriegelungen eingerastet. Ab 200 Ladezyklen ersetzen.', q: 'dji' },
    { id: 'linsen', must: 1, t: 'Kameras und Sensoren sauber', h: 'Kameras, Sichtsensoren rundum, Infrarotsensor unten und Zusatzlicht.', q: 'dji' },
    { id: 'gimbal', must: 1, t: 'Gimbal-Schutz abgenommen', h: 'Vor dem Einschalten.', q: 'dji' },
    { id: 'sd', t: 'microSD-Karte eingelegt', h: 'Die Drohne hat keinen eigenen Speicher. Abdeckungen von Karte und E-Port schließen.', q: 'dji' },
    { id: 'reserve', t: 'Ersatzakkus und Ladegerät dabei', h: 'Bei Kälte Akkus im Fahrzeug warm halten.', q: 'dji' },
  ] },
  { id: 'ein', name: 'Einschalten', punkte: [
    { id: 'rc', must: 1, t: 'Fernsteuerung bereit', h: 'Geladen, Antennen ausgerichtet, DJI Pilot 2 läuft.', q: 'dji' },
    { id: 'modus', must: 1, t: 'Schalter auf N, Anzeige grün', h: 'Normalmodus. Die Leuchten der Drohne blinken nicht rot oder gelb.', q: 'dji' },
    { id: 'warn', must: 1, t: 'Keine Warnung in DJI Pilot 2', h: 'Vorflugprüfung in der App durchgesehen. Verlangt sie eine Kompasskalibrierung, zuerst kalibrieren.', q: 'dji' },
    { id: 'home', must: 1, t: 'GPS steht, Startpunkt gesetzt', h: 'Der Rückkehrpunkt in der Karte stimmt mit dem Startplatz überein.', q: 'egred' },
    { id: 'rth', must: 1, t: 'Rückkehrhöhe eingestellt', h: 'Höher als das höchste Hindernis. Verhalten bei Signalverlust geprüft. Im Dunkeln weicht die Drohne nicht aus.', q: 'dji' },
    { id: 'limit', must: 1, t: 'Höhenbegrenzung eingestellt', h: 'Höchstens 120 m über Grund.', q: 'sts' },
    { id: 'hw', must: 1, t: 'Hinderniserkennung an', h: 'Ausschalten nur bewusst und mit Ansage im Team.', q: 'fa' },
    { id: 'fw', t: 'Keine offenen Updates', h: 'Updates am Standort machen, nicht an der Einsatzstelle.', q: 'dji' },
  ] },
  { id: 'flug', name: 'Flug', punkte: [] },
  { id: 'nach', name: 'Nachher', punkte: [
    { id: 'aus', t: 'Drohne ausgeschaltet', h: 'Erst wenn die Propeller stehen.', q: 'dji' },
    { id: 'abmelden', t: 'Flugende gemeldet', h: 'Einsatzleitung, Leitstelle und alle, mit denen der Flug abgesprochen war.', q: 'egred' },
    { id: 'nsicht', t: 'Drohne auf Schäden geprüft', h: 'Propeller, Motoren, Arme, Gimbal, Sensoren.', q: 'egred' },
    { id: 'sauber', t: 'Gereinigt und trocken', h: 'Nach Rauch oder Staub besonders Kameras und Lüftungsöffnungen.', q: 'egred' },
    { id: 'ngimbal', t: 'Gimbal-Schutz aufgesetzt', h: '', q: 'egred' },
    { id: 'laden', t: 'Akkus abkühlen lassen, dann laden', h: 'Laden nur zwischen 5 und 40 °C.', q: 'dji' },
    { id: 'daten', t: 'Aufnahmen gesichert', h: 'An die Einsatzleitung übergeben. Speicherkarte nach Vorgabe der Wehr leeren.', q: 'fa' },
    { id: 'voll', t: 'Material vollständig verpackt', h: '', q: 'egred' },
  ] },
];

// Bei jedem Flug neu
export const NACH_START = [
  { id: 'schwebe', t: 'Schwebt ruhig auf 2 bis 4 m', h: 'Hält die Position, keine Warnung, Motoren klingen gleichmäßig. Bei Kälte kurz schweben, bis der Akku warm ist.', q: 'egred' },
  { id: 'steuer', t: 'Steuerung reagiert richtig', h: 'Drehen in beide Richtungen, vor, zurück, seitlich, steigen, sinken.', q: 'egred' },
  { id: 'kamera', t: 'Alle Kameras liefern ein Bild', h: 'Weitwinkel, Zoom und Wärmebild, Gimbal bewegt sich frei. Aufnahme läuft.', q: 'fa' },
];
export const WECHSEL = [
  { id: 'wakku', must: 1, t: 'Neuer Akku sitzt fest', h: 'Geladen, nicht aufgebläht, beide Verriegelungen eingerastet.', q: 'dji' },
  { id: 'wprop', must: 1, t: 'Propeller und Drohne ohne Schäden', h: 'Kurzer Blick rundum.', q: 'dji' },
  { id: 'wlage', must: 1, t: 'Luftraum und Lage unverändert', h: 'Kein Hubschrauber gemeldet, Startplatz weiter frei, Auftrag gilt noch.', q: 'fa' },
  { id: 'whome', must: 1, t: 'Startpunkt neu gesetzt, keine Warnung', h: 'Rückkehrhöhe passt noch.', q: 'dji' },
];

// Sofortmaßnahmen. Die Empfehlungen verlangen, dass jede Wehr sie im eigenen Betriebshandbuch festlegt; das hier ist ein Muster.
export const NOTFALL = [
  { t: 'Hubschrauber oder Flugzeug nähert sich', q: 'drk', s: ['Sofort sinken und landen.', 'Einsatzleitung über Funk informieren.', 'Erst weiterfliegen, wenn es mit der Besatzung oder über die Leitstelle abgesprochen ist.'] },
  { t: 'Verbindung oder Steuerung gestört', q: 'dji', s: ['Pause-Taste drücken, Drohne soll stehen bleiben.', 'Antennen auf die Drohne ausrichten, Sichtverbindung herstellen.', 'Rückkehr (RTH) auslösen. Bei Signalverlust macht die Drohne, was eingestellt ist.', 'Landeplatz räumen, Luftraumbeobachter behält die Drohne im Blick.'] },
  { t: 'Drohne fliegt unkontrolliert weg', q: 'fa', s: ['Pause-Taste, dann Rückkehr (RTH) versuchen.', 'Flugrichtung, Höhe, Uhrzeit und Akkustand notieren.', 'Einsatzleitung und Leitstelle sofort melden, bei Flugplatznähe auch dort.', 'Menschen unter der Drohne warnen.'] },
  { t: 'GPS fällt aus', q: 'fa', s: ['Die Drohne kann mit dem Wind abtreiben: von Hand gegensteuern.', 'Langsam von Hindernissen und Menschen wegfliegen.', 'Auf Sicht landen, nicht auf die Rückkehrfunktion verlassen.'] },
  { t: 'Akku fast leer', q: 'fa', s: ['Nicht mehr zurückfliegen, wenn es knapp ist.', 'Nächste freie Fläche ansteuern und landen.', 'Landestelle durchgeben und sichern.'] },
  { t: 'Absturz oder Zusammenstoß', q: 'egred', s: ['Verletzte versorgen, Absturzstelle sichern.', 'Einsatzleitung melden, Meldung auf dem Dienstweg.', 'Abstand halten: Propeller können anlaufen, der Akku kann brennen.', 'Fotos machen, möglichst nichts verändern.', 'Unfall oder schwere Störung der Bundesstelle für Flugunfalluntersuchung (BFU) melden.'] },
  { t: 'Akku raucht oder brennt', q: 'dji', s: ['Abstand halten, Rauch nicht einatmen, Atemschutz.', 'Mit viel Wasser löschen und kühlen, sonst Sand oder Pulverlöscher.', 'Danach im Freien lagern und beobachten.'] },
];
