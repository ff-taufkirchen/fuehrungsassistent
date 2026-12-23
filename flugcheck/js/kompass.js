// Blickrichtung aus dem Kompass des Geräts. iPad und iPhone liefern webkitCompassHeading (Erlaubnis nur nach Antippen), Android den Drehwinkel gegen Nord.
// orient: Bildschirmdrehung in Grad, weil der Kompass immer die Oberkante im Hochformat meint
export function richtung(e, orient = 0) {
  const h = e.webkitCompassHeading != null ? (e.webkitCompassAccuracy < 0 ? null : e.webkitCompassHeading) : e.absolute && e.alpha != null ? 360 - e.alpha : null;
  return h == null || !Number.isFinite(h) ? null : (h + orient + 720) % 360;
}
// Zittern dämpfen, immer auf dem kürzeren Weg. Der Winkel läuft über 360 hinaus weiter, damit die Karte an Nord nicht zurückspringt
export const glatt = (alt, neu, k = .25) => (alt == null ? neu : alt + (((neu - alt) % 360 + 540) % 360 - 180) * k);

// Muss direkt beim Antippen aufgerufen werden. ok(Grad) bei jeder Messung, fehler(Text) einmal. Rückgabe: beenden
export function kompass(ok, fehler) {
  const D = window.DeviceOrientationEvent, art = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
  let w = null, aus = false, frist = 0;
  const hoeren = e => { const h = richtung(e, window.orientation ?? screen.orientation?.angle ?? 0); if (h == null) return; clearTimeout(frist); ok(w = glatt(w, h)); };
  const stopp = () => { aus = true; clearTimeout(frist); window.removeEventListener(art, hoeren); };
  const nein = t => { if (aus) return; stopp(); fehler(t); };
  const los = () => { if (aus) return; window.addEventListener(art, hoeren); frist = setTimeout(() => nein('Dieses Gerät liefert keine Blickrichtung.'), 4000); };
  if (!D) setTimeout(() => nein('Dieses Gerät hat keinen Kompass.'));
  else if (D.requestPermission) D.requestPermission().then(a => (a === 'granted' ? los() : nein('Der Zugriff auf den Kompass wurde nicht erlaubt.')), () => nein('Der Zugriff auf den Kompass wurde nicht erlaubt.'));
  else los();
  return stopp;
}
