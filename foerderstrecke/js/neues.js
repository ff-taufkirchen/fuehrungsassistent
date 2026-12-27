// Version und „Was ist neu“ der Förderstrecken-App. Regeln wie in ../../js/neues.js, BUILD gleich wie VERSION in foerderstrecke/sw.js.
export const BUILD = 22;
export const NEUES = [
  { v: '1.3.1', d: '27.12.2026', t: [
    'Kleine Anpassung im Hintergrund für die gemeinsame Einsatzdoku.',
  ] },
  { v: '1.3.0', d: '23.12.2026', t: [
    'Die QuickStart-Anleitung mit Bildern ist jetzt in der App: auf der Startseite „Anleitung“ antippen. Sie geht auch ohne Netz.',
  ] },
  { v: '1.2.0', d: '23.12.2026', t: [
    'Wer die Förderstrecke von der Startseite des Führungsassistenten öffnet, kommt oben mit „Zurück“ wieder dorthin.',
  ] },
  { v: '1.1.0', d: '22.12.2026', t: [
    'Die Fahrzeugliste mit Beladung wird jetzt in der Verwaltung gepflegt. An einer Strecke lässt sich die Beladung eines Fahrzeugs weiterhin eintragen.',
  ] },
  { v: '1.0.0', d: '22.12.2026', t: [
    'Neue Versionsnummern: Die erste Stelle steht für einen großen Umbau, die zweite für eine neue Funktion, die dritte für behobene Fehler.',
    'Diese Liste „Was ist neu“ zeigt ab jetzt, was sich geändert hat.',
    'Strecke auf der Karte planen: Pumpenstandorte, Drücke und Schläuche werden berechnet, der Verlauf folgt Straßen und Wegen.',
    'Navi fürs Schlauchverlegen mit Restmetern, Stoppschild und Schlauchzähler.',
    'Freie Fahrt: aus der Karte heraus ohne geplante Strecke verlegen und danach als Strecke speichern.',
    'Fahrzeugtablets sehen nur ihren eigenen Auftrag, geplant wird bei der Leitung.',
    'Behälter vor der Einsatzstelle (offene Schaltreihe) lässt sich einrechnen.',
  ] },
];
export const APP_VERSION = `${NEUES[0].v} (${BUILD})`;
