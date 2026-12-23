// Start-Wächter (klassisches Skript, läuft auch wenn die App-Module nicht laden).
// Passen nach einem Update alte und neue Dateien nicht zusammen (z. B. eine Datei kam bei schlechtem Netz noch aus dem
// alten Zwischenspeicher), startet die App nicht. Dann einmal automatisch reparieren: Service Worker abmelden,
// App-Zwischenspeicher leeren (Kartenkacheln bleiben), neu laden. Einsätze und Einstellungen bleiben erhalten.
// Außerdem lädt er die App: moderne Browser js/app.js, ältere (z. B. Android-Großbildschirme mit Chrome < 85)
// das übersetzte Paket js/app.legacy.js (tools/build-legacy.sh).
(function () {
  var KEY = 'lk:repairAt', done = false, legacy = false, lastErr = '';
  function load(src) {
    var s = document.createElement('script'); s.type = 'module'; s.src = src;
    document.body.appendChild(s);
  }
  function modern() {
    try { return typeof ''.replaceAll === 'function' && typeof window.WeakRef === 'function'; } catch (e) { return false; }
  }
  function useLegacy() { if (legacy) return; legacy = window.__lkLegacy = true; load('js/app.legacy.js'); }
  function repair() {
    if (done) return; done = true;
    try { localStorage.setItem(KEY, String(Date.now())); } catch (e) {}
    var tasks = [];
    try { if (navigator.serviceWorker) tasks.push(navigator.serviceWorker.getRegistrations().then(function (rs) { return Promise.all(rs.map(function (r) { return r.unregister(); })); })); } catch (e) {}
    try { if (window.caches) tasks.push(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf('lk-tiles') !== 0 && k.indexOf('fs-') !== 0 && k.indexOf('vw-') !== 0 && k.indexOf('fc-') !== 0; }).map(function (k) { return caches.delete(k); })); })); } catch (e) {}
    Promise.all(tasks).catch(function () {}).then(function () { location.reload(); });
  }
  // Automatisch höchstens alle 2 Minuten (keine Neuladeschleife), sonst Knopf anbieten
  function recent() { try { return Date.now() - (+localStorage.getItem(KEY) || 0) < 120e3; } catch (e) { return true; } }
  function offer() {
    if (window.__lkReady || document.getElementById('bootFix')) return;
    var d = document.createElement('div'); d.id = 'bootFix'; d.className = 'boot-fix';
    var ua = navigator.userAgent.match(/(Chrome|Version|Firefox)\/[\d.]+/);
    var info = (ua ? ua[0].replace('Version', 'Safari') : 'Browser unbekannt') + (legacy ? ' · Kompatibilitätsmodus' : '') + (lastErr ? ' · ' + lastErr : '');
    d.innerHTML = '<b>Die App ist nicht richtig gestartet.</b><span>Einsätze und Einstellungen bleiben erhalten.</span><small></small><button type="button" class="btn primary">App reparieren und neu laden</button>';
    d.querySelector('small').textContent = info.slice(0, 160);
    d.querySelector('button').addEventListener('click', function () { done = false; repair(); });
    (document.body || document.documentElement).appendChild(d);
  }
  function failed() { if (window.__lkReady) return; if (!recent()) repair(); else offer(); }
  window.addEventListener('error', function (ev) {
    // Fehler beim Laden/Verknüpfen der Module (z. B. „Importing binding name … not found“)
    var t = ev && ev.target;
    if (t && t.tagName === 'SCRIPT') { lastErr = 'Datei fehlt: ' + String(t.src || '').split('/').pop(); return setTimeout(failed, 300); }
    var m = String((ev && ev.message) || '');
    if (m) lastErr = m + (ev.filename ? ' (' + String(ev.filename).split('/').pop() + ':' + ev.lineno + ')' : '');
    // Browser kennt neuere Schreibweisen nicht → einmal das übersetzte Paket versuchen
    if (!legacy && !window.__lkReady && /SyntaxError|Unexpected token|Unexpected identifier|Invalid regular/i.test(m)) return useLegacy();
    if (/import|export|module|binding|SyntaxError/i.test(m)) setTimeout(failed, 300);
  }, true);
  // Ältere Browser (Chrome < 84) kennen „gap“ in Flex-Zeilen nicht → Knöpfe kleben aneinander; Ersatzabstände per CSS
  try {
    var f = document.createElement('div'); f.style.cssText = 'display:flex;flex-direction:column;row-gap:1px;position:absolute;visibility:hidden';
    f.appendChild(document.createElement('div')); f.appendChild(document.createElement('div'));
    document.body.appendChild(f); if (f.scrollHeight !== 1) document.documentElement.classList.add('no-flexgap'); f.remove();
  } catch (e) {}
  if (modern()) load('js/app.js'); else useLegacy();
  setTimeout(function () { if (!window.__lkReady) failed(); }, 15000);
})();
