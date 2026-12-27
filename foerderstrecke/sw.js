// Service Worker der Förderstrecken-App: App und Höhendaten offline, Kartenkacheln gemeinsam mit dem Führungsassistenten.
// Bei jeder Änderung VERSION hochzählen, gleich wie BUILD in js/neues.js (auch bei Änderungen an den mitbenutzten Dateien aus ../js).
const VERSION = 'fs-v22';
const APP = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css', 'js/app.js', 'js/neues.js', 'js/calc.js', 'js/dem.js', 'js/cloud.js', 'js/profile.js', 'js/ways.js', 'js/team.js', 'js/norm.js', 'js/crew.js', 'js/lay.js', 'js/layview.js', 'js/kit.js', 'js/free.js', 'js/check.js', 'js/freeview.js',
  'data/dgm10.bin', 'data/wege.bin', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
  '../js/state.js', '../js/logfile.js', '../js/util.js', '../js/config.js', '../js/e2e.js', '../js/hydranten.js', '../doku/icons/logo.png',
  '../js/anleitung.js', '../css/anleitung.css', '../anleitung/fs.html', '../anleitung/fs-01.webp', '../anleitung/fs-02.webp', '../anleitung/fs-03.webp', '../anleitung/fs-04.webp', '../anleitung/fs-05.webp', '../anleitung/fs-06.webp', '../anleitung/fs-07.webp', '../anleitung/fs-08.webp', '../anleitung/fs-09.webp', '../anleitung/fs-10.webp',
  '../vendor/leaflet/leaflet.js', '../vendor/leaflet/leaflet.css', '../vendor/supabase/supabase.js', '../vendor/taktische-zeichen/RobotoSlab-Bold.woff'];
const TILES = 'lk-tiles-v1', TILE_HOSTS = ['server.arcgisonline.com', 'tile.openstreetmap.org', 'sgx.geodatenzentrum.de'], MAX_TILES = 4000;

self.addEventListener('install', e => e.waitUntil(caches.open(VERSION)
  .then(c => c.addAll(APP.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil((async () => {
  // Nur eigene alte Fassungen löschen: der Zwischenspeicher des Führungsassistenten liegt auf derselben Adresse
  for (const k of await caches.keys()) if (/^fs-v\d+$/.test(k) && k !== VERSION) await caches.delete(k);
  await self.clients.claim();
})()));

let puts = 0;
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  if (TILE_HOSTS.includes(url.hostname)) return e.respondWith((async () => {
    const c = await caches.open(TILES), hit = await c.match(req.url);
    if (hit && !(hit.type === 'opaque' && req.mode === 'cors')) return hit;
    const res = await fetch(req);
    if (res.ok || res.type === 'opaque') {
      c.put(req.url, res.clone()).catch(() => {});
      if (++puts % 200 === 0) c.keys().then(ks => { for (let i = 0; i < ks.length - MAX_TILES; i++) c.delete(ks[i]); });
    }
    return res;
  })());
  if (url.origin !== self.location.origin) return;
  // Höhen und Wege ändern sich nur mit einer neuen Version: immer zuerst aus dem Speicher
  if (/\/data\/\w+\.bin$/.test(url.pathname)) return e.respondWith(caches.open(VERSION).then(async c => (await c.match(req)) || fetch(req)));
  // Übrige Dateien: zuerst Netz, nach 3,5 s oder offline aus dem Speicher
  e.respondWith((async () => {
    const c = await caches.open(VERSION);
    const nw = fetch(req, { cache: 'no-cache' }).then(res => { if (res.ok) c.put(req, res.clone()); return res; }).catch(() => null);
    const quick = await Promise.race([nw, new Promise(r => setTimeout(() => r('slow'), 3500))]);
    if (quick && quick !== 'slow') return quick;
    return (await c.match(req, { ignoreSearch: true })) || (await nw) || (req.mode === 'navigate' ? c.match('index.html') : Response.error());
  })());
});
