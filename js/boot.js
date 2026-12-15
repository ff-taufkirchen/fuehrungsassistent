// Start-Wächter (klassisches Skript, läuft auch wenn die App-Module nicht laden).
// Passen nach einem Update alte und neue Dateien nicht zusammen (z. B. eine Datei kam bei schlechtem Netz noch aus dem
// alten Zwischenspeicher), startet die App nicht. Dann einmal automatisch reparieren: Service Worker abmelden,
// App-Zwischenspeicher leeren (Kartenkacheln bleiben), neu laden. Einsätze und Einstellungen bleiben erhalten.
(function () {
  var KEY = 'lk:repairAt', done = false;
  function repair() {
    if (done) return; done = true;
    try { localStorage.setItem(KEY, String(Date.now())); } catch (e) {}
    var tasks = [];
    try { if (navigator.serviceWorker) tasks.push(navigator.serviceWorker.getRegistrations().then(function (rs) { return Promise.all(rs.map(function (r) { return r.unregister(); })); })); } catch (e) {}
    try { if (window.caches) tasks.push(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf('lk-tiles') !== 0; }).map(function (k) { return caches.delete(k); })); })); } catch (e) {}
    Promise.all(tasks).catch(function () {}).then(function () { location.reload(); });
  }
  // Automatisch höchstens alle 2 Minuten (keine Neuladeschleife), sonst Knopf anbieten
  function recent() { try { return Date.now() - (+localStorage.getItem(KEY) || 0) < 120e3; } catch (e) { return true; } }
  function offer() {
    if (window.__lkReady || document.getElementById('bootFix')) return;
    var d = document.createElement('div'); d.id = 'bootFix'; d.className = 'boot-fix';
    d.innerHTML = '<b>Die App ist nicht richtig gestartet.</b><span>Einsätze und Einstellungen bleiben erhalten.</span><button type="button" class="btn primary">App reparieren und neu laden</button>';
    d.querySelector('button').addEventListener('click', function () { done = false; repair(); });
    (document.body || document.documentElement).appendChild(d);
  }
  function failed() { if (window.__lkReady) return; if (!recent()) repair(); else offer(); }
  window.addEventListener('error', function (ev) {
    // Fehler beim Laden/Verknüpfen der Module (z. B. „Importing binding name … not found“)
    var t = ev && ev.target;
    if (t && t.tagName === 'SCRIPT') return setTimeout(failed, 300);
    var m = String((ev && ev.message) || '');
    if (/import|export|module|binding|SyntaxError/i.test(m)) setTimeout(failed, 300);
  }, true);
  setTimeout(function () { if (!window.__lkReady) failed(); }, 15000);
})();
