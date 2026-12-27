// Service Worker des Flugchecks: Programm offline vorhalten. Die Checks liegen im Speicher des Browsers (localStorage).
// Bei jeder Änderung VERSION hochzählen, gleich wie BUILD in js/neues.js (auch bei Änderungen an den mitbenutzten Dateien aus ../js).
const VERSION = 'fc-v7';
const APP = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css', 'js/app.js', 'js/liste.js', 'js/flugbuch.js', 'js/logik.js', 'js/umgebung.js', 'js/karte.js', 'js/kompass.js', 'js/pdf.js', 'js/neues.js', 'bilder/m4t.webp', 'bilder/m300.webp', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
  '../js/state.js', '../js/logfile.js', '../js/util.js', '../js/karten.js', '../vendor/leaflet/leaflet.js', '../vendor/leaflet/leaflet.css', '../js/wetter.js', '../js/afspdf.js', '../css/app.css', '../doku/icons/logo.png', '../doku/vendor/pdf-lib.min.js', '../vendor/taktische-zeichen/RobotoSlab-Bold.woff'];

self.addEventListener('install', e => e.waitUntil(caches.open(VERSION)
  .then(c => c.addAll(APP.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil((async () => {
  // Nur eigene alte Fassungen löschen: Die anderen Apps (lk-…, fs-…, vw-…) liegen auf derselben Adresse
  for (const k of await caches.keys()) if (/^fc-v\d+$/.test(k) && k !== VERSION) await caches.delete(k);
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
