// Hinweise zur Umgebung: Tageslicht (berechnet) und Hindernisse, Landeplätze aus OpenStreetMap (Overpass, wie js/hydranten.js).
// Nur eine Hilfe: OpenStreetMap ist nicht vollständig, die Erkundung vor Ort bleibt Pflicht.

// wie js/wetter.js, dort aber mit Zeitgeber und Oberfläche verbunden
const DIRS = ['N', 'NNO', 'NO', 'ONO', 'O', 'OSO', 'SO', 'SSO', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
export const dirName = d => DIRS[Math.round(d / 22.5) % 16];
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
  return `[out:json][timeout:20];(way["power"~"^(line|minor_line)$"]${h};node["power"~"^(tower|pole)$"]${h};way["aerialway"]${h};nwr["man_made"~"^(mast|tower|communications_tower|chimney|crane|water_tower)$"]${h};nwr["generator:source"="wind"]${h};nwr["aeroway"~"^(aerodrome|heliport|helipad)$"]${p};);out geom;`;
}
const ART = t => (t.aeroway ? (t.aeroway === 'aerodrome' ? 'Flugplatz' : 'Hubschrauberlandeplatz') : t.power === 'line' ? 'Hochspannungsleitung' : t.power === 'minor_line' ? 'Stromleitung' : t.power ? 'Strommast' : t.aerialway ? 'Seilbahn'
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
  const zahl = {}, max = a => (/leitung|Strommast/.test(a) ? 1 : 3);   // Leitungen bestehen aus vielen Teilstücken und Masten, das nächste genügt
  return alle.filter(x => (zahl[x.art] = (zahl[x.art] || 0) + 1) <= max(x.art));
}
// Dieselbe Antwort für die Karte: Punkte { art, name, d, platz, p } und Leitungen { art, d, l: [[Breite, Länge], …] }, auf rund 1 m gerundet
export function kartenfunde(els, ll) {
  const out = [], r = p => [+p.lat.toFixed(5), +p.lon.toFixed(5)], weit = p => Math.hypot((p.lon - ll[1]) * Math.cos(ll[0] * RAD), p.lat - ll[0]) * 111000 > 1500;
  for (const el of els) {
    const t = el.tags || {}, n = naechster(el, ll), platz = !!t.aeroway; if (!n || n[0] > (platz ? SUCHE.platz : SUCHE.hindernis + 150)) continue;
    const x = { art: ART(t), name: platz ? t.name || '' : '', platz, d: Math.round(n[0]) }, g = (el.geometry || []).filter(Boolean);
    if ((t.power || t.aerialway) && g.length > 1) {
      const i = g.findIndex(p => !weit(p)), j = g.findLastIndex(p => !weit(p));   // lange Leitungen auf die Umgebung kürzen, je ein Punkt darüber hinaus
      out.push({ ...x, l: (i < 0 ? g : g.slice(Math.max(0, i - 1), j + 2)).map(r) });
    } else {
      const q = el.type === 'node' ? [el] : g.length ? g : (el.members || []).flatMap(m => m.geometry || (m.lat != null ? [m] : [])).filter(Boolean); if (!q.length) continue;
      const a = q.map(p => p.lat), b = q.map(p => p.lon);
      out.push({ ...x, p: r({ lat: (Math.min(...a) + Math.max(...a)) / 2, lon: (Math.min(...b) + Math.max(...b)) / 2 }) });
    }
  }
  return out.sort((a, b) => a.d - b.d).slice(0, 200);
}
export const nah = x => x.d <= (x.platz ? NAH.platz : NAH.hindernis);
const meter = d => (d >= 1000 ? `${(d / 1000).toFixed(1).replace('.', ',')} km` : `${Math.round(d / 10) * 10} m`);
export const fundName = x => `${x.art}${x.name ? ` ${x.name}` : ''}, ${x.d < 10 ? 'direkt am' : meter(x.d) + ' vom'} Einsatzort`;   // Antwort beim Antippen in der Karte
export const fundText = x => `${x.art}${x.name ? ` ${x.name}` : ''}${x.d < 10 ? ' direkt am Einsatzort' : `, ${meter(x.d)} ${dirName(x.dir)}`}`;

// ---- Amtliche geografische Gebiete der dipul (DFS/BKG, CC BY-ND 4.0, nicht kommerziell), Abfrage je Punkt über WMS GetFeatureInfo
export const DIPUL = 'https://uas-betrieb.de/geoservices/dipul/wms';
// Kartenebene: [Bezeichnung, 1 = für den BOS-Flug wichtig, wird gelb]. Der Rest gilt nach § 21k LuftVO nicht für BOS im Einsatz und wird nur genannt
const ZONEN = {
  kontrollzonen: ['Kontrollzone', 1], flugbeschraenkungsgebiete: ['Flugbeschränkungsgebiet', 1], temporaere_betriebseinschraenkungen: ['Vorübergehende Flugbeschränkung', 1], flughaefen: ['Flughafen', 1], flugplaetze: ['Flugplatz', 1],
  modellflugplaetze: ['Modellflugplatz', 1], haengegleiter: ['Hängegleitergelände', 1], krankenhaeuser: ['Krankenhaus', 1], militaerische_anlagen: ['Militärische Anlage', 1], justizvollzugsanstalten: ['Justizvollzugsanstalt', 1],
  stromleitungen: ['Stromleitung', 1], umspannwerke: ['Umspannwerk', 1], kraftwerke: ['Kraftwerk', 1], windkraftanlagen: ['Windkraftanlage', 1], bahnanlagen: ['Bahnanlage', 1],
  bundesautobahnen: ['Autobahn'], bundesstrassen: ['Bundesstraße'], binnenwasserstrassen: ['Wasserstraße'], schifffahrtsanlagen: ['Schifffahrtsanlage'], industrieanlagen: ['Industrieanlage'], labore: ['Labor'], behoerden: ['Behörde'], polizei: ['Polizei'],
  sicherheitsbehoerden: ['Sicherheitsbehörde'], diplomatische_vertretungen: ['Diplomatische Vertretung'], internationale_organisationen: ['Internationale Organisation'], wohngrundstuecke: ['Wohngrundstücke'], freibaeder: ['Freibad'],
  naturschutzgebiete: ['Naturschutzgebiet'], nationalparks: ['Nationalpark'], 'ffh-gebiete': ['FFH-Gebiet'], vogelschutzgebiete: ['Vogelschutzgebiet'],
};
export const HINDERNISSE = ['stromleitungen', 'umspannwerke', 'kraftwerke', 'windkraftanlagen'];   // amtliche Zonen in der Hinderniskarte
export const WICHTIGE = Object.keys(ZONEN).filter(k => ZONEN[k][1]);
// Weiträumig gesucht wird nur, was den Luftraum betrifft; Krankenhäuser wegen der Hubschrauber
const LUFT = ['kontrollzonen', 'flugbeschraenkungsgebiete', 'temporaere_betriebseinschraenkungen', 'flughaefen', 'flugplaetze', 'modellflugplaetze', 'haengegleiter'];
const WEIT = [...LUFT, 'krankenhaeuser', 'militaerische_anlagen'];
// Alle Gebiete im Umkreis von r Metern, die Bildmitte ist der Ort. 50 Bildpunkte entsprechen r
export function zonenUrl([a, b], r, ebenen) {
  const d = 101 * r / 100 / 110574, e = d / Math.cos(a * RAD), l = ebenen.map(k => 'dipul:' + k).join(',');
  return `${DIPUL}?service=WMS&version=1.3.0&request=GetFeatureInfo&layers=${l}&query_layers=${l}&styles=&format=image/png&crs=EPSG:4326&bbox=${[a - d, b - e, a + d, b + e].map(v => v.toFixed(6))}&width=101&height=101&i=50&j=50&buffer=50&info_format=text/plain&feature_count=200`;
}
// Klartext-Antwort → [{ k: Ebene, name, ab: Untergrenze in m über Grund oder null }], null = keine gültige Antwort
export function zonenLesen(txt) {
  if (/no features were found/i.test(txt)) return [];
  if (!/^Results for FeatureType/m.test(txt)) return null;
  const out = [];
  for (const teil of txt.split(/^Results for FeatureType /m).slice(1)) {
    const k = teil.match(/^'[^']*?:?([^':]+)'/)?.[1]; if (!ZONEN[k]) continue;
    for (const b of teil.split(/^-{10,}\s*$/m).slice(1)) {
      if (!/ = /.test(b)) continue;
      const w = n => b.match(new RegExp(`^${n} = (.*)$`, 'm'))?.[1].trim() || '', ab = w('lower_limit_m_agl'), name = w('generated_name_DE') || w('name');
      const z = { k, name: name === 'null' ? '' : name, ab: ab !== '' && Number.isFinite(+ab) ? +ab : null };
      if (!out.some(x => x.k === z.k && x.name === z.name && x.ab === z.ab)) out.push(z);
    }
  }
  return out;
}
export const wichtig = z => !!ZONEN[z.k]?.[1];
export const zoneName = z => ZONEN[z.k]?.[0] || z.k;
// Gelb: direkt am Ort (r = 0) alles Wichtige, bis 1,5 km nur der Luftraum. Und nur, wenn die Flughöhe die Untergrenze erreicht; unbekannte Untergrenze zählt als erreicht
export const betroffen = (z, hoehe) => wichtig(z) && (!z.r || (z.r <= 1500 && LUFT.includes(z.k))) && (z.ab == null || hoehe >= z.ab);
export const zoneText = z => { const a = zoneName(z); return `${z.name.toLowerCase().includes(a.toLowerCase()) ? '' : a + (z.name ? ' ' : '')}${z.name}${z.ab ? `, ab ${Math.round(z.ab)} m über Grund` : ''}${z.r ? `, im Umkreis von ${meterKm(z.r)}` : ''}`; };
const meterKm = r => `${String(r / 1000).replace('.', ',')} km`;
async function abrufen(url) {
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 15000);
  try { const r = await fetch(url, { signal: ctl.signal }); return r.ok ? zonenLesen(await r.text()) : null; } catch { return null; } finally { clearTimeout(to); }
}
// Ringe von innen nach außen zusammenführen, jede Zone zählt nur im engsten Ring. Fehlt ein Ring, gilt die Suche als gescheitert
export function ringe(listen) {
  if (listen.some(l => !l)) return null;
  const out = [];
  listen.forEach((l, i) => { for (const z of l) if (!out.some(x => x.k === z.k && x.name === z.name && x.ab === z.ab)) out.push({ ...z, r: [0, 1500, 5000][i] }); });
  return out;
}
// Umkreis 5 km. Der Ort wird auf rund 100 m gerundet, dafür reicht jeder Ring entsprechend weiter
export async function zonenSuchen(ll) {
  const o = ll.map(v => +v.toFixed(3));
  return ringe(await Promise.all([abrufen(zonenUrl(o, 150, Object.keys(ZONEN))), abrufen(zonenUrl(o, 1570, WEIT)), abrufen(zonenUrl(o, 5070, WEIT))]));
}
// Angetippte Stelle in der Karte
export const zonenHier = (ll, ebenen = WICHTIGE) => abrufen(zonenUrl(ll, 10, ebenen));

export const dunkelText = typ => `${typ === 'm300' ? 'Nicht auf die Hinderniserkennung verlassen' : 'Die Drohne weicht beim Rückflug nicht aus'}, Beleuchtung einschalten`;
// Gelbe Hinweise für die Ampel. f.ll = Einsatzort oder, solange unbekannt, die Wache
export function hinweise(f, now = Date.now()) {
  const out = [];
  if (f.ll) {
    const l = licht(f.ll, now);
    if (l.dunkel) out.push('Dunkelheit: ' + dunkelText(f.typ));
    else if (l.bis) out.push(`Sonnenuntergang um ${new Date(l.bis).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr`);
  }
  for (const z of f.umg?.zonen || []) if (betroffen(z, f.hoehe)) out.push('Flugzone: ' + zoneText(z));
  for (const x of f.umg?.funde || []) if (nah(x)) out.push(fundText(x));
  return out;
}

export async function suchen(ll) {
  for (const url of APIS) {
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 20000);
    try {
      const r = await fetch(url, { method: 'POST', body: 'data=' + encodeURIComponent(abfrage(ll)), headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, signal: ctl.signal });
      // remark: Der Server hat abgebrochen, die Liste wäre unvollständig
      if (r.ok) { const j = await r.json(); if (!j.remark && Array.isArray(j.elements)) return { funde: auswerten(j.elements, ll), geo: kartenfunde(j.elements, ll) }; }
    } catch { /* nächster Server */ } finally { clearTimeout(to); }
  }
  return null;
}
