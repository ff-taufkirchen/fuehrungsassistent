// Service Worker der Berichtsverwaltung: Programm offline vorhalten. Einsätze und Fotos kommen immer vom Server.
// Bei jeder Änderung VERSION hochzählen, gleich wie BUILD in js/neues.js (auch bei Änderungen an den mitbenutzten Dateien aus ../js).
const VERSION = 'be-v4';
const APP = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css', 'js/app.js', 'js/daten.js', 'js/bericht.js', 'js/archiv.js', 'js/neues.js', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
  '../js/state.js', '../js/logfile.js', '../js/util.js', '../js/config.js', '../js/e2e.js', '../js/sync.js', '../js/merge.js', '../js/afspdf.js', '../js/tagebuch.js', '../js/dokusync.js', '../js/archiv.js', '../js/record.js', '../js/konten.js',
  '../doku/js/core.js', '../doku/js/media.js', '../doku/vendor/pdf-lib.min.js', '../doku/icons/logo.png', '../css/app.css', '../vendor/supabase/supabase.js'];

self.addEventListener('install', e => e.waitUntil(caches.open(VERSION)
  .then(c => c.addAll(APP.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil((async () => {
  // Nur eigene alte Fassungen löschen: Führungsassistent (lk-…) und die anderen Apps liegen auf derselben Adresse
  for (const k of await caches.keys()) if (/^be-v\d+$/.test(k) && k !== VERSION) await caches.delete(k);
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
