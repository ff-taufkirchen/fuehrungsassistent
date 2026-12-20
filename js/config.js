// Fest eingetragene Supabase-Verbindung der Wehr (Project URL + publishable Key).
// Beides ist laut Supabase öffentlich unbedenklich: Zugriff regeln die Datenbank-Regeln (nur Geräte der Einheit),
// die Einsatzdaten sind zusätzlich Ende-zu-Ende verschlüsselt. Damit können sich Geräte ohne Kamera
// (z. B. Großbildschirm) nur mit einem Zugangskonto (Name + Passwort) anmelden, ohne Link oder QR-Code.
// Auf einem Gerät eingetragene andere Zugangsdaten haben Vorrang.
export const SB_DEFAULT = {
  url: 'https://eyzmrlascnpiccwxgvrg.supabase.co',
  key: 'sb_publishable_UGhinkG9pGptMAoYhgVR7w_P7RtOREC',
};
