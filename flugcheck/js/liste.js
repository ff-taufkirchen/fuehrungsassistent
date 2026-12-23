// Inhalt des Flugchecks für die DJI Matrice 4T und die Matrice 300 RTK. Reiner Text, hier ändern, wenn die Wehr etwas anders macht.
// Nach jeder Änderung BUILD in neues.js und VERSION in sw.js erhöhen. Kennungen (id) nicht umbenennen: gespeicherte Checks verweisen darauf.
// must: Ohne Antwort bleibt die Ampel gesperrt; ohne must wird ein offener Punkt nur gelb. art: nur bei Einsatz oder Übung. q: Quelle, siehe QUELLEN.
// m300: abweichender Text für die Matrice 300 RTK, nur: Punkt gibt es nur bei dieser Drohne (Fassung je Drohne: fassung() in logik.js).

export const QUELLEN = {
  dji: ['DJI Matrice 4 Series, Benutzerhandbuch', 'Vorflug-Checkliste S. 21, Akku S. 31, Rückkehr S. 36–42; dazu die Sicherheitsrichtlinien Stand 31.03.2026'],
  dji300: ['DJI Matrice 300 RTK, Haftungsausschluss und Sicherheitsrichtlinien', 'Ausgabe 2020.05, Vorflug-Checkliste S. 4, Wetter und Regen S. 2 und 7, Akku S. 6; dazu Wartungshandbuch und Produktseite von DJI'],
  egred: ['EGRED: Empfehlungen für gemeinsame Regelungen zum Einsatz von Drohnen im Bevölkerungsschutz (BBK)', 'Muster-Checklisten in Anhang 3 der ersten Ausgabe. Seit Dezember 2025 ist das Luftfahrt-Bundesamt zuständig.'],
  sts: ['BOS-Standardszenarien (STS-BOS) zu den EGRED 2', 'Einsatzgebiete, Höhe und Abstände'],
  dfv: ['Fachempfehlung „Drohnen in den Feuerwehren“ (DFV/AGBF), August 2025', 'Besetzung, Rechtslage'],
  drk: ['DRK-Dienstvorschrift „Einsatz von Drohnen im Bevölkerungsschutz“', 'Kapitel 5.3, folgt den EGRED'],
  dipul: ['dipul, geografische Gebiete', 'Amtliche Flugzonen am Einsatzort. Quelle Geodaten: DFS, BKG 2026, Lizenz CC BY-ND 4.0'],
  osm: ['OpenStreetMap', 'Hindernisse und Landeplätze in der Umgebung. Gelb ab 100 m, Flugplätze ab 1,5 km (angelehnt an § 21h LuftVO)'],
  luftvo: ['§ 21k LuftVO', 'Ausnahmen für Behörden und Organisationen mit Sicherheitsaufgaben'],
  fa: ['Ergänzung ohne amtliche Quelle', 'Von uns für diese App ergänzt, bitte in der Wehr prüfen'],
};

// akkus: Nummern zur Auswahl. Matrice 4T: drei Stück (Simon, 23.12.2026). Matrice 300: fliegt mit zwei Akkus als Paar, zwei Paare (Simon, 23.12.2026)
// Grenzen in m/s und °C laut DJI; regen: leichter Regen ist erlaubt (IP45)
// bild: Foto auf der Startseite (Datei in flugcheck/bilder/, auch in sw.js eintragen), null = noch keins. daten: laut DJI, abgerufen am 23.12.2026
export const DROHNEN = {
  m4t: { name: 'DJI Matrice 4T', kurz: 'Matrice 4T', akku: 'Akku', akkus: [1, 2, 3], wind: 12, windVorsicht: 10, tMin: -10, tMax: 40, regen: false, bild: 'bilder/m4t.webp',
    daten: [['Flugzeit', 'bis 49 min'], ['Gewicht', '1,2 kg'], ['Größe ohne Propeller', '31 × 39 × 15 cm'], ['Geschwindigkeit', 'bis 21 m/s (76 km/h)'], ['Wind', 'bis 12 m/s'], ['Temperatur', '−10 bis 40 °C'], ['Regen', 'nicht geschützt'], ['Funkreichweite', 'bis 12 km'],
      ['Kameras', '3 × 48 MP: Weitwinkel, Tele 70 und 168 mm'], ['Wärmebild', '640 × 512'], ['Entfernungsmesser', 'bis 1800 m']] },
  m300: { name: 'DJI Matrice 300 RTK', kurz: 'Matrice 300 RTK', akku: 'Akkupaar', akkus: [1, 2], wind: 12, windVorsicht: 10, tMin: -20, tMax: 50, regen: true, bild: 'bilder/m300.webp',
    daten: [['Flugzeit', 'bis 55 min'], ['Gewicht mit Akkus', '6,3 kg, max. 9 kg'], ['Größe ohne Propeller', '81 × 67 × 43 cm'], ['Geschwindigkeit', 'bis 23 m/s (83 km/h)'], ['Wind', 'bis 12 m/s'], ['Temperatur', '−20 bis 50 °C'], ['Regen', 'leichter Regen (IP45)'], ['Funkreichweite', 'bis 8 km'],
      ['Kameras', 'je nach angebauter Kamera'], ['Akkus', '2 × TB60 als Paar']] },
};

export const GEBIETE = {
  1: ['Einsatzstelle', 'Der Bereich unter der Drohne ist abgesperrt, nur eingewiesene Einsatzkräfte halten sich dort auf (STS-BOS-01).'],
  2: ['Ländlich', 'Dünn besiedelt. Abstand zu Unbeteiligten einhalten (STS-BOS-02).'],
  3: ['Bebaut', 'Eingewiesene Kräfte mit Rettungsmittel müssen in 3 Minuten an jeder möglichen Absturzstelle sein (STS-BOS-03).'],
};

// g: Gruppe, Punkte einer Gruppe stehen hintereinander. Unter „Umgebung“ ist g die Karte, bei der die Punkte stehen (SEITE.luft in app.js)
export const PHASEN = [
  { id: 'auftrag', name: 'Auftrag', punkte: [
    { id: 'auftrag', must: 1, t: 'Flugauftrag klar', h: 'Ziel und Flugbereich mit der Einsatzleitung besprochen, Flug ist genehmigt.', q: 'egred' },
    { id: 'recht', must: 1, art: 'einsatz', t: 'Flug gehört zum Einsatzauftrag', h: 'Nur dann gelten die Ausnahmen für BOS.', q: 'luftvo' },
    { id: 'rechtueb', must: 1, art: 'uebung', t: 'Übungsflug ist erlaubt', h: 'Rechtsgrundlage mit der Führung geklärt. Vorführungen und Tag der offenen Tür fallen nicht unter die BOS-Ausnahme.', q: 'dfv' },
    { id: 'fit', must: 1, t: 'Team ist fit und eingewiesen', h: 'Kein Alkohol, keine Medikamente, nicht übermüdet. Jeder kennt seine Aufgabe und das Verhalten im Notfall.', q: 'dji' },
    { id: 'funk', must: 1, t: 'Funk geprüft', h: 'Verbindung zur Einsatzleitung und im Drohnenteam steht.', q: 'egred' },
  ] },
  { id: 'luft', name: 'Umgebung', punkte: [
    { id: 'geo', g: 'zonen', must: 1, t: 'Luftraum geprüft', h: 'Kontrollzone, Flugplatz, Hubschrauberlandeplatz, Flugbeschränkung? Dann zuerst Freigabe oder Absprache.', q: 'sts', link: ['Geozonen auf dipul.bund.de', 'https://dipul.bund.de/'] },
    { id: 'heli', g: 'zonen', must: 1, t: 'Andere Luftfahrzeuge abgefragt', h: 'Leitstelle kennt den Flug. Hubschrauber gemeldet? Bei Annäherung sofort landen. Im Landkreis gibt es eine zweite BOS-Drohne (Matrice 300 RTK): Ist sie auch alarmiert, Flugbereiche und Höhen absprechen.', q: 'drk',
      m300: { h: 'Leitstelle kennt den Flug. Hubschrauber gemeldet? Bei Annäherung sofort landen. Im Landkreis gibt es eine zweite BOS-Drohne (Matrice 4T): Ist sie auch alarmiert, Flugbereiche und Höhen absprechen.' } },
    { id: 'hindernis', g: 'hind', must: 1, t: 'Hindernisse erkundet', h: 'Leitungen, Masten, Kräne, Bäume. Höhe des höchsten Hindernisses merken, sie bestimmt die Rückkehrhöhe.', q: 'egred' },
    { id: 'menschen', g: 'abstand', must: 1, t: 'Keine Menschenansammlung im Flugbereich', h: 'Abstand zu Unbeteiligten siehe oben.', q: 'sts' },
    { id: 'platz', g: 'platz', must: 1, t: 'Start- und Landeplatz gesichert', h: 'Eben, frei von losen Teilen, abgesperrt. Drohne rund 5 m vor dem Fernpiloten.', q: 'dji', m300: { h: 'Eben, frei von losen Teilen, abgesperrt. Mehr Abstand als bei kleinen Drohnen.', q: 'fa' } },
  ] },
  { id: 'geraet', name: 'Gerät', punkte: [
    { id: 'arme', g: 'Aufbauen', must: 1, t: 'Arme ganz ausgeklappt', h: 'Motoren nie mit eingeklappten Armen starten.', q: 'dji', m300: { t: 'Arme und Landegestell verriegelt', h: 'Arme ganz ausgeklappt, Arme und Landegestell fest eingerastet.' } },
    { id: 'gimbal', g: 'Aufbauen', must: 1, t: 'Gimbal-Schutz abgenommen', h: 'Vor dem Einschalten.', q: 'dji', m300: { t: 'Kamera fest, Gimbal bewegt sich frei', h: 'Schutz abgenommen. Startgewicht mit Kamera und Zubehör höchstens 9 kg.' } },
    { id: 'sicht', g: 'Rundum prüfen', must: 1, t: 'Drohne ohne Schäden', h: 'Gehäuse, Arme und Landefüße. Kein Wasser, Öl oder Sand, Lüftungsöffnungen frei.', q: 'dji', m300: { h: 'Gehäuse, Arme und Landegestell. Lüfter und Lüftungsöffnungen frei.' } },
    { id: 'prop', g: 'Rundum prüfen', must: 1, t: 'Propeller in Ordnung', h: 'Alle vier vom gleichen Typ, fest, ohne Risse oder Kerben, ganz ausgeklappt.', q: 'dji', m300: { h: 'Propeller und Schrauben fest, ohne Risse oder Kerben, ganz ausgeklappt.' } },
    { id: 'linsen', g: 'Rundum prüfen', must: 1, t: 'Kameras und Sensoren sauber', h: 'Kameras, Sichtsensoren rundum, Infrarotsensor unten und Zusatzlicht.', q: 'dji', m300: { h: 'Kamera, FPV-Kamera, Sicht- und Infrarotsensoren, Zusatzlichter.' } },
    { id: 'akku', g: 'Akku und Speicher', must: 1, t: 'Akku sitzt fest', h: 'Geladen, nicht aufgebläht, beide Verriegelungen eingerastet. Ab 200 Ladezyklen ersetzen.', q: 'dji', m300: { t: 'Beide Akkus sitzen fest', h: 'Zwei TB60, die immer als Paar geladen und geflogen werden. Voll, nicht aufgebläht, Kontakte trocken. Ab 200 Ladezyklen ersetzen.' } },
    { id: 'sd', g: 'Akku und Speicher', t: 'microSD-Karte eingelegt', h: 'Die Drohne hat keinen eigenen Speicher. Abdeckungen von Karte und E-Port schließen.', q: 'dji', m300: { h: 'In der Kamera.' } },
    { id: 'ports', g: 'Akku und Speicher', nur: 'm300', must: 1, t: 'Alle Abdeckungen geschlossen', h: 'Stopfen in den freien Anschlüssen, Abdeckung oben fest. Sonst ist die Drohne nicht gegen Regen geschützt.', q: 'dji' },
    { id: 'reserve', g: 'Akku und Speicher', t: 'Ersatzakkus und Ladegerät dabei', h: 'Bei Kälte Akkus im Fahrzeug warm halten.', q: 'dji', m300: { h: 'Immer als Paar mitnehmen und wechseln.' } },
  ] },
  { id: 'ein', name: 'Einschalten', punkte: [
    { id: 'rc', g: 'Fernsteuerung', must: 1, t: 'Fernsteuerung bereit', h: 'Geladen, Antennen ausgerichtet, DJI Pilot 2 läuft.', q: 'dji', m300: { h: 'Geladen, Antennen ausgerichtet, DJI Pilot läuft.' } },
    { id: 'modus', g: 'Fernsteuerung', must: 1, t: 'Schalter auf N, Anzeige grün', h: 'Normalmodus. Die Leuchten der Drohne blinken nicht rot oder gelb.', q: 'dji', m300: { t: 'Schalter auf P', h: 'Positionsmodus, keine Fehlermeldung.' } },
    { id: 'fw', g: 'Meldungen und Position', t: 'Keine offenen Updates', h: 'Updates am Standort machen, nicht an der Einsatzstelle.', q: 'dji' },
    { id: 'warn', g: 'Meldungen und Position', must: 1, t: 'Keine Warnung in DJI Pilot 2', h: 'Vorflugprüfung in der App durchgesehen. Verlangt sie eine Kompasskalibrierung, zuerst kalibrieren.', q: 'dji', m300: { t: 'Keine Warnung in DJI Pilot' } },
    { id: 'home', g: 'Meldungen und Position', must: 1, t: 'GPS steht, Startpunkt gesetzt', h: 'Der Rückkehrpunkt in der Karte stimmt mit dem Startplatz überein.', q: 'egred' },
    { id: 'limit', g: 'Flugeinstellungen', must: 1, t: 'Höhenbegrenzung eingestellt', h: 'Höchstens 120 m über Grund.', q: 'sts' },
    { id: 'rth', g: 'Flugeinstellungen', must: 1, t: 'Rückkehrhöhe eingestellt', h: 'Höher als das höchste Hindernis. Verhalten bei Signalverlust geprüft. Im Dunkeln weicht die Drohne nicht aus.', q: 'dji', m300: { h: 'Höher als das höchste Hindernis. Verhalten bei Signalverlust geprüft. Im Dunkeln nicht auf die Hinderniserkennung verlassen.', q: 'fa' } },
    { id: 'hw', g: 'Flugeinstellungen', must: 1, t: 'Hinderniserkennung an', h: 'Ausschalten nur bewusst und mit Ansage im Team.', q: 'fa' },
  ] },
  { id: 'flug', name: 'Flug', punkte: [] },
  { id: 'nach', name: 'Nachher', punkte: [
    { id: 'aus', g: 'Direkt nach der Landung', t: 'Drohne ausgeschaltet', h: 'Erst wenn die Propeller stehen.', q: 'dji', m300: { h: 'Erst Motoren aus, dann die Akkus, zuletzt die Fernsteuerung.' } },
    { id: 'abmelden', g: 'Direkt nach der Landung', t: 'Flugende gemeldet', h: 'Einsatzleitung, Leitstelle und alle, mit denen der Flug abgesprochen war.', q: 'egred' },
    { id: 'nsicht', g: 'Prüfen und reinigen', t: 'Drohne auf Schäden geprüft', h: 'Propeller, Motoren, Arme, Gimbal, Sensoren.', q: 'egred' },
    { id: 'sauber', g: 'Prüfen und reinigen', t: 'Gereinigt und trocken', h: 'Nach Rauch oder Staub besonders Kameras und Lüftungsöffnungen.', q: 'egred', m300: { h: 'Nach Rauch oder Staub besonders Kameras und Lüfter. Bei Regen die Arme erst im Trockenen einklappen.' } },
    { id: 'daten', g: 'Aufnahmen und Akkus', t: 'Aufnahmen gesichert', h: 'An die Einsatzleitung übergeben. Speicherkarte nach Vorgabe der Wehr leeren.', q: 'fa' },
    { id: 'laden', g: 'Aufnahmen und Akkus', t: 'Akkus abkühlen lassen, dann laden', h: 'Laden nur zwischen 5 und 40 °C.', q: 'dji', m300: { h: 'Beide Akkus eines Paars zusammen laden, nicht über 40 °C.' } },
    { id: 'ngimbal', g: 'Verpacken', t: 'Gimbal-Schutz aufgesetzt', h: '', q: 'egred' },
    { id: 'voll', g: 'Verpacken', t: 'Material vollständig verpackt', h: '', q: 'egred' },
  ] },
];

// Bei jedem Flug neu
export const NACH_START = [
  { id: 'schwebe', t: 'Schwebt ruhig auf 2 bis 4 m', h: 'Hält die Position, keine Warnung, Motoren klingen gleichmäßig. Bei Kälte kurz schweben, bis der Akku warm ist.', q: 'egred' },
  { id: 'steuer', t: 'Steuerung reagiert richtig', h: 'Drehen in beide Richtungen, vor, zurück, seitlich, steigen, sinken.', q: 'egred' },
  { id: 'kamera', t: 'Alle Kameras liefern ein Bild', h: 'Weitwinkel, Zoom und Wärmebild, Gimbal bewegt sich frei. Aufnahme läuft.', q: 'fa' },
];
export const WECHSEL = [
  { id: 'wakku', must: 1, t: 'Neuer Akku sitzt fest', h: 'Geladen, nicht aufgebläht, beide Verriegelungen eingerastet.', q: 'dji', m300: { t: 'Beide neuen Akkus sitzen fest', h: 'Zusammengehörendes Paar, voll, nicht aufgebläht, Kontakte trocken.' } },
  { id: 'wprop', must: 1, t: 'Propeller und Drohne ohne Schäden', h: 'Kurzer Blick rundum.', q: 'dji' },
  { id: 'wlage', must: 1, t: 'Luftraum und Lage unverändert', h: 'Kein Hubschrauber und keine weitere Drohne gemeldet, Startplatz weiter frei, Auftrag gilt noch.', q: 'fa' },
  { id: 'whome', must: 1, t: 'Startpunkt neu gesetzt, keine Warnung', h: 'Rückkehrhöhe passt noch.', q: 'dji', m300: { q: 'fa' } },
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
