# FE2-Alarme automatisch in den Führungsassistenten übernehmen

Ab Version 63 kann Alamos FE2 jeden Alarm direkt an die Tablets schicken. Das erste Stammgerät, auf dem die App offen ist, legt den Einsatz an (Stichwort, Adresse, Koordinaten, alarmierte Fahrzeuge) und bucht alle Tablets der Einheit ein. Kosten entstehen keine: Es läuft alles im Supabase-Gratistarif.

**So läuft ein Alarm:** FE2 ruft eine Internetadresse auf (Baustein „URL öffnen“). Supabase prüft den Zugangsschlüssel in der Adresse und verschlüsselt den Alarm sofort. Gespeichert wird nur der verschlüsselte Text. Lesen können ihn nur die Stammgeräte der Einheit. Sobald ein Tablet den Alarm abgeholt hat, wird er auf dem Server gelöscht. Nicht abgeholte Alarme werden nach 24 Stunden gelöscht.

---

## 1. Was der FE2-Admin tun muss

1. In der Alarmierung für die **Hausalarm-Schleife** einen Baustein **„URL öffnen“** (HTTP GET) hinzufügen.
2. Als Adresse die Vorlage aus der App eintragen (siehe Schritt 2.4). Sie sieht so aus:

   ```
   https://<projekt>.supabase.co/functions/v1/fe2-alarm?k=<Zugangsschlüssel>&stichwort=[Stichwort]&schlagwort=[Schlagwort / Meldebild]&strasse=[Straße]&hausnr=[Hausnummer]&plz=[Postleitzahl]&ort=[Ort]&ortsteil=[Ortsteil]&objekt=[Objekt]&lat=[Breitengrad]&lng=[Längengrad]&einsatzmittel=[Alarmierte Einsatzmittel]&nr=[Einsatznummer]&prio=[Priorität]&text=[Kompletter Alarmtext]
   ```

3. Jedes `[…]` durch den passenden **FE2-Platzhalter** ersetzen. Die Werte müssen URL-kodiert sein (Leerzeichen als `%20`, `#` als `%23`, Umlaute als UTF-8), wenn FE2 das nicht selbst macht.
4. Was FE2 nicht liefert, einfach weglassen (das ganze Stück `&name=[…]`). Nötig sind mindestens Stichwort und Adresse. Wenn es Koordinaten gibt: in Grad (`lat`/`lng`) oder als Gauß-Krüger/UTM (`x`/`y` statt `lat`/`lng`).
5. Wenn FE2 einen Platzhalter für den **kompletten Alarmtext** hat, gern zusätzlich als `text=` mitgeben. Die App liest ihn dann wie ein Alarmfax und ergänzt fehlende Angaben.
6. **Mitteiler** (`mitteiler=`) und **Bemerkung** (`bemerkung=`) gehen auch, sind aber freiwillig. Das sind personenbezogene Daten, deshalb stehen sie nicht in der Vorlage.

### Zusätzlich: Fahrzeugstatus und nachgebuchte Fahrzeuge

Für Statusmeldungen und Nachbuchungen gibt es zwei weitere Adressen. Sie gehen an dieselbe Funktion und werden genauso verschlüsselt. Die App zeigt alle drei Adressen fertig mit Zugangsschlüssel an.

```
Status eines eigenen Fahrzeugs (bei jedem Statuswechsel):
https://<projekt>.supabase.co/functions/v1/fe2-alarm?k=<Zugangsschlüssel>&art=status&fahrzeug=[Fahrzeug]&status=[FMS-Status]&nr=[Einsatznummer]

Fahrzeug bucht sich auf den Einsatz (ohne Status):
https://<projekt>.supabase.co/functions/v1/fe2-alarm?k=<Zugangsschlüssel>&art=fahrzeug&fahrzeug=[Fahrzeug]&nr=[Einsatznummer]
```

- `art=status` bzw. `art=fahrzeug` bleibt fest so stehen. Daran erkennt die App die Meldungsart.
- `fahrzeug` sollte der **volle Funkrufname mit Ort** sein, z. B. „Florian Taufkirchen 40/1“. Mit „40/1“ allein ist die Zuordnung mehrdeutig, sobald eine Nachbarwehr ebenfalls eine 40/1 hat. Mehrere Fahrzeuge in einer Meldung dürfen mit Komma oder Semikolon getrennt sein.
- `nr` (Einsatznummer) ist freiwillig. Wenn vorhanden, werden Meldungen zu einem anderen Einsatz verworfen.
- Schickt FE2 statt einer eigenen Nachbuchung den **ganzen Alarm noch einmal** mit gleicher Einsatznummer und erweiterter Fahrzeugliste, klappt das auch. Die App ergänzt dann die neuen Fahrzeuge im laufenden Einsatz, statt einen zweiten anzulegen.

**Was die App daraus macht (nur im laufenden Einsatz, in der Kräfteübersicht):**

| FMS | Wirkung |
|---|---|
| 3 | Fahrzeug fährt an (unbekanntes Fahrzeug wird aufgenommen) |
| 4 | „Am Einsatzort“ mit Ankunftszeit (unbekanntes Fahrzeug wird aufgenommen) |
| 1 / 2 | „Abgerückt“, aber nur wenn das Fahrzeug vorher 3 oder 4 gemeldet hatte bzw. vor Ort war |
| 5 | Hinweis „Sprechwunsch“ |
| 0 | Großer Hinweis „NOTRUF“ |
| 6, 7, 8 | Nur ein Eintrag im Einsatztagebuch |

Jede Statusmeldung steht mit Uhrzeit im Einsatztagebuch. Die letzte FMS-Ziffer erscheint in der Kräfteübersicht beim Fahrzeug. Läuft gerade kein Einsatz, werden Statusmeldungen nach 30 Minuten ungelesen gelöscht. Auch Meldungen von vor Einsatzbeginn werden verworfen.

**Kosten:** Auch viele Statusmeldungen bleiben deutlich im Gratistarif. Supabase erlaubt 500.000 Funktionsaufrufe im Monat, selbst 100 Statuswechsel am Tag sind nur rund 3.000. Gelesen werden Statusmeldungen nur von Tablets, die gerade im Einsatz sind.

**Fragen an den Admin:**
- Wie heißen die FE2-Platzhalter für die Felder oben?
- Darf der FE2-Server ins Internet, also per HTTPS (Port 443) zu `*.supabase.co`?
- Ist die Länge der Adresse begrenzt? Die Vorlage ist mit ausgefüllten Werten meist unter 1.000 Zeichen lang. Wird es zu lang, lässt man `text=` weg.
- Kodiert FE2 die Platzhalterwerte selbst für die URL?
- Status und Nachbuchung: Wie heißen die Platzhalter für Fahrzeug (Funkrufname) und FMS-Status? Kommt der volle Funkrufname mit Ort? Gibt es dort auch die Einsatznummer?
- Kommt eine Nachbuchung als eigene Meldung oder als erneuter Alarm mit erweiterter Fahrzeugliste?
- Lässt sich die Statusmeldung auf unsere eigenen Fahrzeuge beschränken? Für Fahrzeuge der Nachbarwehren nur dann mitschicken, wenn sie sich auf unseren Einsatz buchen.

**Antworten der Funktion:** `OK` heißt angekommen. `403` heißt Zugangsschlüssel falsch. `400` heißt, es wurden keine Daten übergeben. Zum Probieren kann der Admin die Adresse mit `&test=1` statt der Alarmfelder aufrufen. Auf den Tablets erscheint dann „FE2-Testalarm empfangen“, und es wird kein Einsatz angelegt.

**Prüfmodus zum Testen der Kodierung:** Hängt der Admin `&pruefen=1` an eine beliebige Adresse (Alarm oder Status), speichert die Funktion nichts und löst keinen Alarm aus. Stattdessen antwortet sie mit einer Liste, wie jeder Wert angekommen ist, und mit Hinweisen auf typische Fehler: nicht ersetzte Platzhalter, kaputte Umlaute (nicht UTF-8), verlorene Zeilenumbrüche, unbekannte Namen (meist ein nicht kodiertes `&`) oder fehlende Felder (meist ein nicht kodiertes `#`, alles dahinter kommt nie an). So kann er seine Kodierung im Browser oder direkt aus FE2 prüfen, ohne Zugang zu Supabase. Zeilenumbrüche werden in der Antwort als ⏎ angezeigt.

Heißen die Parameter in der Adresse anders (z. B. `keyword` statt `stichwort`), ist das kein Problem: In der Verwaltung unter **Technik → Zuordnung der FE2-Parameter anpassen** lassen sich die Namen ändern, ohne dass an Supabase etwas angefasst werden muss. Die englischen FE2-Namen wie `keyword`, `street`, `house`, `city`, `lat`, `lng` und `units` werden schon jetzt erkannt.

---

## 2. Was Simon einmalig einrichtet

### 2.1 App aktualisieren
Auf dem iPad die App öffnen. Unten steht die Version, zum Beispiel „2.0.0 (120)“. Die Zahl in Klammern muss mindestens **63** sein, sonst auf „App aktualisieren“ tippen.

### 2.2 SQL ausführen
1. In der Verwaltung **Technik → Verbindung und SQL anzeigen → SQL kopieren**.
2. Supabase öffnen → **SQL Editor** → einfügen → **Run**.
   Das SQL kann beliebig oft ausgeführt werden, bestehende Daten bleiben erhalten.

### 2.3 Funktion „fe2-alarm“ anlegen
1. Supabase → links **Edge Functions** → **Deploy a new function** → **Via Editor**.
2. Den Namen auf **`fe2-alarm`** setzen (genau so).
3. Den vorhandenen Beispieltext komplett löschen und den Inhalt von
   [`supabase/functions/fe2-alarm/index.ts`](functions/fe2-alarm/index.ts) einfügen
   (auf GitHub: Datei öffnen → Knopf „Copy raw file“).
4. **Deploy function** drücken.
5. In der Funktion auf **Details** bzw. **Settings** gehen und **„Verify JWT“ / „Enforce JWT verification“ ausschalten** → speichern.
   Das ist nötig, weil FE2 keine Anmeldung mitschicken kann. Geschützt ist die Funktion über den langen Zugangsschlüssel in der Adresse.

Secrets oder andere Einstellungen braucht die Funktion nicht.

### 2.4 In der App einschalten
1. Als Admin in der Verwaltung (getrennte Anwendung, https://ff-taufkirchen.github.io/fuehrungsassistent/verwaltung/): **Technik → FE2-Alarmierung → Einrichten**.
2. **Testalarm senden** antippen. Nach wenigen Sekunden sollte „FE2-Testalarm empfangen“ erscheinen.
3. **Adresse kopieren** oder **Teilen…** und dem FE2-Admin schicken. **Die Adresse enthält den Zugangsschlüssel.** Sie gehört nur zum Admin und nicht in Gruppenchats.
4. Wird die Adresse doch bekannt: **Neuen Zugangsschlüssel erzeugen**. Dann ist die alte Adresse sofort ungültig, und der Admin muss die neue eintragen.

---

## 3. Verhalten im Alltag

- **Kein Einsatz offen:** Das erste Stammgerät, auf dem die App offen ist, legt den Einsatz automatisch an und startet ihn für die Einheit. Die anderen Tablets werden wie gewohnt eingebucht.
- **Es läuft schon ein Einsatz** oder auf dem Tablet ist gerade ein Einsatz geöffnet: Der Alarm erscheint auf der Startseite als roter Kasten mit **„Als Einsatz anlegen“** bzw. **„Verwerfen“**.
- **Kein Tablet an:** Der Alarm wartet bis zu 24 Stunden. Wird die App innerhalb einer Stunde geöffnet, legt sie ihn automatisch an. Ist er älter, erscheint er nur als roter Kasten.
- Pro Tablet lässt sich „automatisch anlegen“ im Führungsassistenten unter **⋯ (Einstellungen)** ausschalten, z. B. für ein Tablet im Büro.
- Gast-Tablets bekommen keine FE2-Alarme und nie den Schlüssel.
- Mitteiler und Bemerkung werden wie beim Alarmfax nur an die Einsatzdoku weitergegeben und nicht in der Lagekarte gespeichert.
- iPads im Ruhezustand führen keine Apps aus. Der Einsatz entsteht also erst, wenn auf einem Stammgerät die App im Vordergrund ist oder geöffnet wird.
