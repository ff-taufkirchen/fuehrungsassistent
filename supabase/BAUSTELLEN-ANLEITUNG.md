# Baustellen & Sperrungen auf dem Startbildschirm

Ab Version 94 zeigt der Startbildschirm eine Kachel mit Baustellen und Sperrungen. Tippen öffnet die ganze Liste.

**Eigene Einträge (sofort nutzbar):** Stammgeräte tippen auf die Kachel und dann auf „+ Eintragen“ (Art, Straße/Ort, Beschreibung, von/bis). Der Eintrag geht verschlüsselt an alle Tablets der Einheit und verschwindet nach dem „bis“-Datum von selbst. Gast-Tablets sehen die Einträge nur. Ohne Einheit bleibt ein Eintrag auf dem Gerät.

**Automatische Meldungen (optional):** Eine Supabase-Funktion („baustellen“) holt Baustellen, Vollsperrungen und gesperrte Fahrstreifen im Umkreis von 5 km um die Wache. Staus und Unfälle werden bewusst weggelassen. Quelle ist **TomTom** (Gratis-Tarif). Später kann zusätzlich **BayernInfo** (amtlich, über die Mobilithek) dazukommen, falls ein Abo freigegeben wird. Solange nichts eingerichtet ist, zeigt die Kachel nur die eigenen Einträge.

**Kosten:** keine. TomTom gibt im Gratis-Tarif 2.500 Abrufe pro Monat, ohne Kreditkarte. Die Funktion fragt höchstens alle 30 Minuten bei TomTom nach (ca. 1.450 Abrufe im Monat), egal wie viele Tablets laufen. Ohne hinterlegte Kreditkarte kann TomTom nichts abbuchen. Wird das Kontingent doch einmal erreicht, zeigt die Kachel den letzten Stand.

---

## 1. TomTom: kostenloses Konto und Schlüssel (ca. 5 Minuten)

1. https://my.tomtom.com öffnen und **registrieren** (am besten mit der Feuerwehr-Mailadresse). **Keine Kreditkarte** eintragen, auch wenn ein Bezahltarif angeboten wird.
2. Die Bestätigungsmail öffnen und den Link antippen.
3. Im Portal den Bereich **„API Keys“** öffnen (evtl. unter „Dashboard“ oder „Keys“). Meist gibt es schon einen Schlüssel (z. B. „My first API Key“). Sonst **„Create key“** wählen, Name z. B. „Führungsassistent Baustellen“.
4. Falls beim Schlüssel Produkte bzw. APIs ausgewählt werden können: **Traffic API** (bzw. „Traffic Incidents“) muss angehakt sein.
5. Den Schlüssel (lange Buchstaben-/Zahlenfolge) **kopieren**. Nicht per Mail verschicken und nicht in die App oder ins Repo schreiben, nur in Supabase eintragen (Schritt 3).

## 2. Supabase: Zwischenspeicher-Tabelle anlegen (einmalig)

Supabase → **SQL Editor** → neues Fenster → einfügen und **Run**:

```sql
create table if not exists public.lk_bau_cache (k text primary key, t bigint not null, data jsonb);
alter table public.lk_bau_cache enable row level security;
revoke all on public.lk_bau_cache from anon, authenticated;
```

Die Tabelle merkt sich den letzten TomTom-Abruf, damit das Gratis-Kontingent sicher reicht. Die Tablets können sie nicht lesen, nur die Funktion. (Das Gleiche steckt auch im großen SQL der App. Wer das ohnehin neu ausführt, braucht diesen Schritt nicht.)

## 3. Supabase: Funktion anlegen

1. Supabase → **Edge Functions** → **Deploy a new function** → **Via Editor**.
2. Name: `baustellen`
3. Den kompletten Inhalt von `supabase/functions/baustellen/index.ts` einfügen und **Deploy**.
4. **„Verify JWT“ eingeschaltet lassen** (nur Tablets der App dürfen fragen).
5. Supabase → **Edge Functions** → **Secrets** → **Add new secret**: Name `TOMTOM_KEY`, Wert = der Schlüssel aus Schritt 1 → **Save**.

## 4. Prüfen

Auf dem iPad die App aktualisieren, Startbildschirm öffnen, Kachel antippen → **„Aktualisieren“**. Oben in der Kachel steht dann z. B. „5 km um die Wache · TomTom 07:30“. Gibt es gerade keine Meldungen, steht dort „Keine Baustellen oder Sperrungen bekannt“.

Mögliche Hinweise in der Kachel:

- „TomTom: Schlüssel ungültig oder nicht freigeschaltet“ → Schlüssel neu kopieren bzw. Traffic API beim Schlüssel freischalten
- „TomTom: Kontingent erreicht“ → es wird der letzte Stand gezeigt, im nächsten Monat geht es weiter
- Nichts Automatisches zu sehen → Funktion heißt nicht genau `baustellen` oder `TOMTOM_KEY` fehlt

## Später: BayernInfo dazunehmen (optional)

Ein Abo-Antrag als Privatperson wurde abgelehnt (Dezember 2026). Bessere Chancen hat ein Antrag im Namen der Gemeinde bzw. Feuerwehr, mit dienstlicher Mailadresse und kurzer Begründung (Einsatzplanung, Anfahrtswege). Datensatz: https://mobilithek.info/offers/110000000002507001 („Baustellenmeldungen in Bayern (basic)“, DATEX II V2).

Wenn es klappt, in Supabase zusätzlich diese Secrets anlegen. Die Funktion nimmt dann beide Quellen:

| Name | Wert |
|---|---|
| `MOBILITHEK_SUB_ID` | Abo-Nummer aus der Mobilithek |
| `MOBILITHEK_P12` | Maschinenzertifikat (.p12) als Base64-Text |
| `MOBILITHEK_P12_PASS` | Passwort des Zertifikats |

Zertifikat in Base64-Text umwandeln, Windows PowerShell (Pfad anpassen):

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("C:\Pfad\zur\mobilithek.p12")) | Set-Clipboard
```

Mac: `base64 -i ~/Downloads/mobilithek.p12 | pbcopy`. Liefert die Mobilithek stattdessen zwei Textdateien (Zertifikat und Schlüssel): `MOBILITHEK_CERT` und `MOBILITHEK_KEY` mit dem jeweiligen Inhalt anlegen.

## Hinweise

- Umkreis: 5 km um Taufkirchen (Vils). Meldungen, deren Strecke den Umkreis nur berührt, sind dabei.
- Abgelaufene Meldungen werden ausgeblendet, angekündigte erscheinen mit „ab …“.
- Kleine örtliche Baustellen fehlen bei TomTom oft. Dafür gibt es die eigenen Einträge.
- Ohne Gewähr: maßgeblich bleibt die Lage vor Ort.
