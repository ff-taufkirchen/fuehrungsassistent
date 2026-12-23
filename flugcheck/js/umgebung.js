// Hinweise zur Umgebung: Tageslicht (berechnet) und Hindernisse, Landeplätze aus OpenStreetMap (Overpass, wie js/hydranten.js).
// Nur eine Hilfe: OpenStreetMap ist nicht vollständig, die Erkundung vor Ort bleibt Pflicht.

// wie js/wetter.js, dort aber mit Zeitgeber und Oberfläche verbunden
const DIRS = ['N', 'NNO', 'NO', 'ONO', 'O', 'OSO', 'SO', 'SSO', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'], dirName = d => DIRS[Math.round(d / 22.5) % 16];
const RAD = Math.PI / 180;
export const NAH = { hindernis: 100, platz: 1500 };      // ab hier gelb: fester Abstand nach STS-BOS; Flugplätze wie § 21h Abs. 3 Nr. 1 LuftVO
const SUCHE = { hindernis: 500, platz: 5000 };           // so weit wird gesucht und angezeigt
const APIS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];

// Höhe der Sonne über dem Horizont in Grad (Näherung, auf wenige Zehntelgrad genau)
export function sonne([lat, lon], t) {
  const n = t / 864e5 - 10957.5, L = 280.46 + .9856474 * n, g = (357.528 + .9856003 * n) * RAD, l = (L + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * RAD, e = 23.439 * RAD;
  const ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)), dec = Math.asin(Math.sin(e) * Math.sin(l)), st = (18.697374558 + 24.06570982441908 * n) * 15 * RAD + lon * RAD;
  return Math.asin(Math.sin(lat * RAD) * Math.sin(dec) + Math.cos(lat * RAD) * Math.cos(dec) * Math.cos(st - ra)) / RAD;
}
// { dunkel, bis: Sonnenuntergang innerhalb der nächsten Stunde oder null }
export function licht(ll, now = Date.now()) {
  const auf = t => sonne(ll, t) > -.833;
  if (!auf(now)) return { dunkel: true, bis: null };
  for (let m = 1; m <= 60; m++) if (!auf(now + m * 60e3)) return { dunkel: false, bis: now + m * 60e3 };
  return { dunkel: false, bis: null };
}

// Position auf rund 200 m gerundet, der Dienst erfährt nicht die genaue Einsatzadresse. Dafür wird etwas weiter gesucht
export function abfrage(ll) {
  const [a, b] = ll.map(v => (Math.round(v / .002) * .002).toFixed(3)), h = `(around:${SUCHE.hindernis + 150},${a},${b})`, p = `(around:${SUCHE.platz + 150},${a},${b})`;
  return `[out:json][timeout:20];(way["power"~"^(line|minor_line)$"]${h};way["aerialway"]${h};nwr["man_made"~"^(mast|tower|communications_tower|chimney|crane|water_tower)$"]${h};nwr["generator:source"="wind"]${h};nwr["aeroway"~"^(aerodrome|heliport|helipad)$"]${p};);out geom;`;
}
const ART = t => (t.aeroway ? (t.aeroway === 'aerodrome' ? 'Flugplatz' : 'Hubschrauberlandeplatz') : t.power === 'line' ? 'Hochspannungsleitung' : t.power === 'minor_line' ? 'Stromleitung' : t.aerialway ? 'Seilbahn'
  : t['generator:source'] === 'wind' ? 'Windrad' : { chimney: 'Schornstein', crane: 'Kran', water_tower: 'Wasserturm', tower: 'Turm' }[t.man_made] || 'Mast');
// Nächster Punkt eines Objekts: [Meter, Ost, Nord]
function naechster(el, [lat, lon]) {
  const kx = 111320 * Math.cos(lat * RAD), xy = p => [(p.lon - lon) * kx, (p.lat - lat) * 110574];
  const wege = el.type === 'node' ? [[el]] : el.type === 'way' ? [el.geometry] : (el.members || []).map(m => m.geometry || (m.lat != null ? [m] : null));
  let best = null, drin = false;
  for (const w of wege) {
    const pts = (w || []).filter(Boolean).map(xy);
    pts.forEach((b, i) => {
      const a = pts[i - 1] || b, dx = b[0] - a[0], dy = b[1] - a[1], q = dx * dx + dy * dy, s = q ? Math.min(1, Math.max(0, -(a[0] * dx + a[1] * dy) / q)) : 0, x = a[0] + s * dx, y = a[1] + s * dy, d = Math.hypot(x, y);
      if (!best || d < best[0]) best = [d, x, y];
      if (el.tags?.aeroway && i && (a[1] > 0) !== (b[1] > 0) && a[0] - a[1] * dx / dy > 0) drin = !drin;   // Standort liegt auf dem Gelände
    });
  }
  return drin ? [0, 0, 0] : best;
}
// Antwort von OpenStreetMap → [{ art, name, platz, d, dir }], nächste zuerst, je Art höchstens drei
export function auswerten(els, ll) {
  const alle = [];
  for (const el of els) {
    const t = el.tags || {}, n = naechster(el, ll), platz = !!t.aeroway; if (!n || n[0] > (platz ? SUCHE.platz : SUCHE.hindernis)) continue;
    alle.push({ art: ART(t), name: platz ? t.name || '' : '', platz, d: Math.round(n[0]), dir: Math.round((Math.atan2(n[1], n[2]) / RAD + 360) % 360) });
  }
  alle.sort((a, b) => a.d - b.d);
  const zahl = {}, max = a => (/leitung/.test(a) ? 1 : 3);   // Leitungen bestehen aus vielen Teilstücken, die nächste genügt
  return alle.filter(x => (zahl[x.art] = (zahl[x.art] || 0) + 1) <= max(x.art));
}
export const nah = x => x.d <= (x.platz ? NAH.platz : NAH.hindernis);
const meter = d => (d >= 1000 ? `${(d / 1000).toFixed(1).replace('.', ',')} km` : `${Math.round(d / 10) * 10} m`);
export const fundText = x => `${x.art}${x.name ? ` ${x.name}` : ''}${x.d < 10 ? ' direkt am Einsatzort' : `, ${meter(x.d)} ${dirName(x.dir)}`}`;

// Gelbe Hinweise für die Ampel. f.ll = Einsatzort oder, solange unbekannt, die Wache
export function hinweise(f, now = Date.now()) {
  const out = [];
  if (f.ll) {
    const l = licht(f.ll, now);
    if (l.dunkel) out.push('Dunkelheit: Die Drohne weicht beim Rückflug nicht aus, Beleuchtung einschalten');
    else if (l.bis) out.push(`Sonnenuntergang um ${new Date(l.bis).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr`);
  }
  for (const x of f.umg?.funde || []) if (nah(x)) out.push(fundText(x));
  return out;
}

export async function suchen(ll) {
  for (const url of APIS) {
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 20000);
    try {
      const r = await fetch(url, { method: 'POST', body: 'data=' + encodeURIComponent(abfrage(ll)), headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, signal: ctl.signal });
      // remark: Der Server hat abgebrochen, die Liste wäre unvollständig
      if (r.ok) { const j = await r.json(); if (!j.remark && Array.isArray(j.elements)) return auswerten(j.elements, ll); }
    } catch { /* nächster Server */ } finally { clearTimeout(to); }
  }
  return null;
}
