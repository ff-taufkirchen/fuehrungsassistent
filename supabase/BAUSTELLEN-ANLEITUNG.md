# Baustellen & Sperrungen auf dem Startbildschirm (BayernInfo)

Ab Version 94 zeigt der Startbildschirm eine Kachel mit Baustellen und Sperrungen. Tippen öffnet die ganze Liste.

**Eigene Einträge (sofort nutzbar):** Stammgeräte tippen auf die Kachel → „+ Eintragen“ (Art, Straße/Ort, Beschreibung, von/bis). Der Eintrag geht verschlüsselt an alle Tablets der Einheit und verschwindet nach dem „bis“-Datum von selbst. Gast-Tablets sehen die Einträge nur. Ohne Einheit bleibt ein Eintrag auf dem Gerät.

**Automatisch von BayernInfo (optional):** Sobald ein Mobilithek-Abo freigegeben ist, kommen die amtlichen Meldungen im Umkreis von 5 km dazu. Solange die Funktion unten nicht eingerichtet ist, merkt man davon nichts.

Hinweis: Ein Abo-Antrag als Privatperson wurde abgelehnt (Dezember 2026). Bessere Chancen hat ein Antrag im Namen der Gemeinde bzw. Feuerwehr, mit dienstlicher Mailadresse und kurzer Begründung (Einsatzplanung, Anfahrtswege).

**Quelle:** BayernInfo (Bayerisches Staatsministerium für Wohnen, Bau und Verkehr) über die Mobilithek, Datensatz „Baustellenmeldungen“ (alle Straßenklassen, DATEX II). Kostenlos. Es läuft alles im Supabase-Gratistarif.

**Ablauf:** Die Tablets fragen eine Supabase-Funktion („baustellen“). Diese holt die Meldungen für ganz Bayern bei der Mobilithek ab, sucht die im Umkreis heraus und schickt eine kurze Liste zurück. Gespeichert wird nichts. Die Tablets fragen höchstens alle 30 Minuten nach.

---

## 1. Mobilithek (einmalig)

1. In der Mobilithek anmelden und den Datensatz öffnen: https://mobilithek.info/offers/110000000002507001
2. **Abonnieren**. Zweck z. B. „Einsatzplanung Freiwillige Feuerwehr, Anzeige im Gerätehaus“. Übertragungsart: **Pull / Abruf durch den Datennutzer**.
3. Warten, bis BayernInfo das Abo freigibt (Mail). Danach steht beim Abo eine **Abo-Nummer (Subscription-ID)**.
4. Im eigenen Konto ein **Maschinenzertifikat** beantragen. Ergebnis: eine Datei (meist `.p12` oder `.pfx`) und ein Passwort.

Die Zertifikatsdatei ist wie ein Schlüssel: nicht per Mail verschicken, nicht ins Repo legen, nur in Supabase als Secret eintragen.

## 2. Supabase: Funktion anlegen

1. Supabase → **Edge Functions** → **Deploy a new function** → **Via Editor**.
2. Name: `baustellen`
3. Den kompletten Inhalt von `supabase/functions/baustellen/index.ts` einfügen und **Deploy**.
4. Bei den Einstellungen der Funktion **„Verify JWT“ eingeschaltet lassen** (nur Tablets der App dürfen fragen).

## 3. Supabase: Secrets eintragen

Supabase → **Edge Functions** → **Secrets** → **Add new secret**:

| Name | Wert |
|---|---|
| `MOBILITHEK_SUB_ID` | Abo-Nummer aus der Mobilithek |
| `MOBILITHEK_P12` | Zertifikatsdatei als Base64-Text (siehe unten) |
| `MOBILITHEK_P12_PASS` | Passwort der Zertifikatsdatei |

**Zertifikatsdatei in Base64-Text umwandeln (Windows):** PowerShell öffnen und eingeben (Pfad anpassen):

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("C:\Pfad\zur\mobilithek.p12")) | Set-Clipboard
```

Jetzt steht der Text in der Zwischenablage und kann bei `MOBILITHEK_P12` eingefügt werden.

**Mac:** `base64 -i ~/Downloads/mobilithek.p12 | pbcopy`

**Falls die Mobilithek statt .p12 zwei Textdateien liefert** (Zertifikat `-----BEGIN CERTIFICATE-----` und Schlüssel `-----BEGIN PRIVATE KEY-----`): stattdessen `MOBILITHEK_CERT` und `MOBILITHEK_KEY` mit dem jeweiligen Dateiinhalt anlegen.

## 4. Prüfen

Auf dem iPad den Startbildschirm öffnen und die Kachel antippen (oder „Aktualisieren“). Die Kachel zeigt bei Problemen den Grund an, z. B.:

- „Secret MOBILITHEK_SUB_ID fehlt“ → Schritt 3
- „Abo nicht freigegeben (403)“ → Freigabe in der Mobilithek abwarten oder Abo-Nummer prüfen
- „noch keine Daten im Abo (204)“ → kurz nach der Freigabe normal, später erneut versuchen
- „p12: … nicht gefunden (Passwort richtig?)“ → Passwort oder Datei prüfen
- „Funktion „baustellen“ ist in Supabase noch nicht angelegt“ → Schritt 2

Für die Fehlersuche liefert die Funktion mit `&diag=1` zusätzlich Zähler (Anzahl Meldungen, DATEX-Version, Meldungen ohne Koordinaten).

## Hinweise

- Umkreis: 5 km um Taufkirchen (Vils). Meldungen, deren Strecke den Umkreis nur berührt, sind mit dabei.
- Abgelaufene Meldungen werden ausgeblendet, geplante Baustellen erscheinen bis zu 2 Wochen vorher („ab …“).
- Kurzfristige Sperrungen (z. B. wegen eines Unfalls) stehen oft nicht in den Baustellenmeldungen. Wer die auch möchte, kann zusätzlich den Datensatz „Verkehrsmeldungen“ von BayernInfo abonnieren und dessen Abo-Nummer mit Komma bei `MOBILITHEK_SUB_ID` ergänzen.
- Ohne Gewähr: maßgeblich bleibt die Lage vor Ort.
