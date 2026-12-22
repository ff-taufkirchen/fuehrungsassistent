# Lagekarte

PWA fürs iPad zum Erstellen von Lagekarten im Einsatz.

- **Lagekarte:** Satellitenbild (Esri), OSM oder basemap.de, taktische Zeichen (angelehnt an DV 102), Pfeile, Linien, Absperrungen, Bereiche, Text, Einsatzverlauf, PNG-Export.
- **Kräfteübersicht:** Einheiten mit Stärke (F/UF/M/Σ), PA-Trägern, Status, Abschnitt, Auftrag; Übernahme der Fahrzeuge von der Lagekarte; CSV-Export (`js/kraefte.js`).
- **Funkskizze & Einsatzabschnitte:** Einsatzleitung, Abschnitte mit Leiter und Funkgruppe, zugeordnete Einheiten; Bereiche auf der Karte einem Abschnitt zuordnen; PNG-Export.
- **Wetter:** DWD-Daten über Bright Sky (Ersatz Open-Meteo): Wind, Böen, Temperatur, Feuchte, Vorhersage, DWD-Warnungen; Windpfeil auf der Karte; automatische Aktualisierung alle 15 min (`js/wetter.js`).
- **Feuerwehrpläne:** Objektbibliothek (PDF/Bilder, IndexedDB, offline), Betrachter mit Zoom, FwP-Zeichen auf der Karte, Hinweis bei Einsätzen in der Nähe, Übersichtsplan als Kartenbild, Weitergabe als `.lkplaene`-Datei (`js/plaene.js`, pdf.js in `vendor/pdfjs`, Apache-2.0).
- **Aufzeichnung:** Lagekarte und Grundriss werden automatisch alle 15 Minuten (einstellbar) auf dem Gerät gesichert (IndexedDB, `js/record.js`); frühere Stände lassen sich in der Präsentation ansehen und als Bild exportieren.
- **Grundriss:** Skizze → gerade Wände, Türen, Fenster, Treppen, Zeichen; Gebäudeumriss per Lasso aus dem Luftbild; mehrere Geschosse.
- **Offline:** App und angesehene Kartenbereiche werden zwischengespeichert, Daten liegen lokal.
- **Einheit / mehrere Tablets (optional):** über ein eigenes Supabase-Projekt (anonyme Anmeldung an, Realtime „Allow public access“ aus, SQL aus der App unter ⋯ → „Supabase-Verbindung einrichten“). Stammgeräte per Stammgerät-Link ohne Freigabe, Gäste per Gast-Link mit Freigabe, Sperren und Link-Erneuerung möglich.
- **FE2-Alarmierung (Alamos):** FE2 ruft bei jedem Alarm die Supabase-Funktion `fe2-alarm` auf (`supabase/functions/fe2-alarm/index.ts`). Der Alarm wird sofort mit dem öffentlichen Schlüssel der Einheit verschlüsselt, ein Stammgerät legt den Einsatz automatisch an (`js/fe2.js`). Einrichtung: [`supabase/FE2-ANLEITUNG.md`](supabase/FE2-ANLEITUNG.md).
- **Rückmeldungen:** Fehler melden / Verbesserung vorschlagen (Einstellungen oder Link unten auf der Startseite), optional mit Bildschirmfoto und App-Version. Verschlüsselt in Supabase (`lk_feedback`), lesbar nur auf den Empfänger-Geräten (`lk_fb_readers`); ohne Verbindung wartet die Meldung auf dem Gerät (`js/feedback.js`).
- **Förderstrecke (eigene App):** `foerderstrecke/` plant lange Schlauchstrecken: Strecke auf der Karte zeichnen, Höhenprofil, Pumpenstandorte und Material nach Merkblatt 5.008 der Staatlichen Feuerwehrschulen Bayerns, offline nutzbar. Fahrzeuge zuteilen (gleichbedeutend mit dem Abschnitt „Wasserförderung“ im FA), Aufbau abhaken, Ansicht „Meine Pumpe“ für den Maschinisten, Navi fürs Schlauchverlegen mit Restmetern und Stopp-Meldung per GPS, Abgleich mit der Beladung. Gleiche Konten und Verschlüsselung; Strecken eines laufenden Einsatzes zeigt die Lagekarte an (`js/foerder.js`). Höhendaten: DGM1 der Bayerischen Vermessungsverwaltung (www.geodaten.bayern.de, CC BY 4.0), mit `tools/build-dem.py` auf 10 m gemittelt. Die Strecke folgt Straßen und Wegen aus dem ATKIS Basis-DLM (gleiche Quelle und Lizenz, `tools/build-wege.py`). Bei Änderungen dort `VERSION` in `foerderstrecke/sw.js` erhöhen, auch wenn sich eine mitbenutzte Datei aus `js/` ändert. Tests: `node --test tools/test-foerderstrecke.mjs tools/test-wege.mjs tools/test-team.mjs tools/test-lay.mjs`.
- **Ältere Browser:** `js/boot.js` lädt auf Geräten mit Chrome/WebView < 85 (z. B. Android-Großbildschirme) statt `js/app.js` das übersetzte Paket `js/app.legacy.js`. Es wird mit `sh tools/build-legacy.sh` gebaut und nach jedem Push auf main automatisch per GitHub Action aktualisiert – nicht von Hand ändern. Texterkennung (Alarmfax-Foto) läuft dort nicht.

**Tests:** `node --test tools/test-*.mjs` (Förderstrecke, Abgleich zwischen den Tablets, FE2-Alarme, Offline-Dateiliste, Versionsnummern).

Kein Build-Schritt nötig: Der Ordner wird direkt über GitHub Pages ausgeliefert.

**Versionsnummern:** Angezeigt wird zum Beispiel „2.1.0 (121)“. Beides steht in `js/neues.js` (Förderstrecke: `foerderstrecke/js/neues.js`).
- Die Nummer in Klammern (`BUILD`) bei jeder Änderung um 1 erhöhen, ebenso `VERSION` in `sw.js`. Nur daran erkennen installierte Geräte ein Update.
- Für die Mannschaft einen Eintrag oben in `NEUES` ergänzen: 1. Stelle großer Umbau, 2. Stelle neue Funktion, 3. Stelle nur Fehler behoben. Ändert sich für die Mannschaft nichts, bleibt es beim bisherigen Eintrag und nur `BUILD` steigt.
