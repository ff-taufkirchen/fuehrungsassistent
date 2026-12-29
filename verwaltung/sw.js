// Service Worker der Verwaltung: Programm offline vorhalten. Daten kommen immer vom Server, Feuerwehrpläne liegen in IndexedDB.
// Bei jeder Änderung VERSION hochzählen, gleich wie BUILD in js/neues.js (auch bei Änderungen an den mitbenutzten Dateien aus ../js).
const VERSION = 'vw-v20';
const APP = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css', 'js/app.js', 'js/neues.js', 'js/technik.js', 'js/meldungen.js', 'js/zuordnen.js', 'js/geraete.js', 'js/uebungen.js', 'js/checklisten.js', 'js/flugbuch.js', '../flugcheck/js/flugbuch.js', '../flugcheck/js/logik.js', '../flugcheck/js/liste.js', '../flugcheck/js/umgebung.js', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
  '../js/state.js', '../js/logfile.js', '../js/util.js', '../js/config.js', '../js/e2e.js', '../js/sync.js', '../js/merge.js', '../js/qr.js', '../js/afspdf.js', '../js/plaene.js', '../js/planort.js', '../js/plannotizen.js', '../js/icons.js', '../js/gestures.js', '../js/konten.js', '../js/karten.js', '../js/fahrzeuge.js', '../js/fahrzeugbild.js', '../js/kacheln.js', '../js/checklisten.js', '../js/ueblauf.js', '../js/uebwege.js', '../js/szenarien.js', '../js/fe2conf.js', '../js/meldung.js', '../js/anmeldung.js',
  '../foerderstrecke/js/team.js', '../foerderstrecke/js/norm.js', '../foerderstrecke/js/calc.js', '../foerderstrecke/js/ways.js', '../foerderstrecke/data/wege.bin', '../css/app.css', '../doku/icons/logo.png',
  '../js/anleitung.js', '../css/anleitung.css', '../anleitung/adm.html', '../anleitung/adm-01.webp', '../anleitung/adm-02.webp', '../anleitung/adm-03.webp', '../anleitung/adm-04.webp', '../anleitung/adm-05.webp', '../anleitung/adm-06.webp', '../anleitung/adm-07.webp', '../anleitung/adm-08.webp', '../anleitung/adm-09.webp', '../anleitung/adm-10.webp', '../anleitung/adm-11.webp',
  '../vendor/leaflet/leaflet.js', '../vendor/leaflet/leaflet.css', '../vendor/supabase/supabase.js', '../vendor/qr/qrcode.mjs', '../vendor/pdfjs/pdf.min.mjs', '../vendor/pdfjs/pdf.worker.min.mjs', '../vendor/taktische-zeichen/RobotoSlab-Bold.woff'];

self.addEventListener('install', e => e.waitUntil(caches.open(VERSION)
  .then(c => c.addAll(APP.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil((async () => {
  // Nur eigene alte Fassungen löschen: Führungsassistent (lk-…) und Förderstrecke (fs-…) liegen auf derselben Adresse
  for (const k of await caches.keys()) if (/^vw-v\d+$/.test(k) && k !== VERSION) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  // Zuerst Netz, nach 3,5 s oder offline aus dem Speicher
  e.respondWith((async () => {
    const c = await caches.open(VERSION);
    const nw = fetch(req, { cache: 'no-cache' }).then(res => { if (res.ok) c.put(req, res.clone()); return res; }).catch(() => null);
    const quick = await Promise.race([nw, new Promise(r => setTimeout(() => r('slow'), 3500))]);
    if (quick && quick !== 'slow') return quick;
    return (await c.match(req, { ignoreSearch: true })) || (await nw) || (req.mode === 'navigate' ? c.match('index.html') : Response.error());
  })());
});
