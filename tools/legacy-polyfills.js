// Kleine Nachrüstungen für ältere Browser (nur im Kompatibilitäts-Paket js/app.legacy.js)
if (!Object.fromEntries) Object.fromEntries = function (it) { var o = {}; for (var p of it) o[p[0]] = p[1]; return o; };
if (!Array.prototype.flat) Object.defineProperty(Array.prototype, 'flat', { configurable: true, writable: true, value: function (d) { d = d === undefined ? 1 : +d; return d < 1 ? this.slice() : this.reduce(function (a, v) { return a.concat(Array.isArray(v) ? v.flat(d - 1) : v); }, []); } });
if (!Array.prototype.flatMap) Object.defineProperty(Array.prototype, 'flatMap', { configurable: true, writable: true, value: function (f, t) { return this.map(f, t).flat(1); } });
if (!Promise.allSettled) Promise.allSettled = function (ps) { return Promise.all(Array.from(ps, function (p) { return Promise.resolve(p).then(function (value) { return { status: 'fulfilled', value: value }; }, function (reason) { return { status: 'rejected', reason: reason }; }); })); };
if (!String.prototype.replaceAll) Object.defineProperty(String.prototype, 'replaceAll', { configurable: true, writable: true, value: function (s, r) { return s instanceof RegExp ? this.replace(s, r) : this.split(s).join(r); } });
if (typeof globalThis === 'undefined') window.globalThis = window;
