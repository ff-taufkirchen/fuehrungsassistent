// AUTOMATISCH ERZEUGT aus js/*.js (tools/build-legacy.sh) – nicht von Hand ändern.
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __defNormalProp = (obj, key3, value) => key3 in obj ? __defProp(obj, key3, { enumerable: true, configurable: true, writable: true, value }) : obj[key3] = value;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __commonJS = (cb, mod) => function __require() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key3 of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key3) && key3 !== except)
        __defProp(to, key3, { get: () => from[key3], enumerable: !(desc = __getOwnPropDesc(from, key3)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __publicField = (obj, key3, value) => __defNormalProp(obj, typeof key3 !== "symbol" ? key3 + "" : key3, value);

// js/util.js
function toLocalInput(t) {
  const d = new Date(t), p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
function rdp(pts, eps) {
  if (pts.length < 3) return pts.slice();
  const [a, b] = [pts[0], pts[pts.length - 1]];
  let idx = -1, max = 0;
  for (let i2 = 1; i2 < pts.length - 1; i2++) {
    const d = segDist(pts[i2], a, b);
    if (d > max) {
      max = d;
      idx = i2;
    }
  }
  if (max > eps) {
    const l = rdp(pts.slice(0, idx + 1), eps), r = rdp(pts.slice(idx), eps);
    return l.slice(0, -1).concat(r);
  }
  return [a, b];
}
function segDist(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
  if (!l2) return dist(p, a);
  const t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2, 0, 1);
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}
function segProj(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
  if (!l2) return { t: 0, pt: a.slice(), d: dist(p, a) };
  const t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2;
  const tc = clamp(t, 0, 1), pt = [a[0] + tc * dx, a[1] + tc * dy];
  return { t, tc, pt, d: dist(p, pt) };
}
function pathLen(pts) {
  let l = 0;
  for (let i2 = 1; i2 < pts.length; i2++) l += dist(pts[i2 - 1], pts[i2]);
  return l;
}
function toast(msg, ms = 2200) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), ms);
}
function sheet({ title, body = "", buttons = [], onOpen, wide = false, edit = false }) {
  const ro = edit && sheetLock.on();
  if (ro) {
    buttons = [{ label: "Schließen", cls: "primary" }];
    onOpen = null;
  }
  const root = $("#sheets");
  const wrap = document.createElement("div");
  wrap.className = "sheet-wrap";
  wrap.innerHTML = `<div class="sheet ${wide ? "wide" : ""}" role="dialog">
    <div class="sheet-head"><h2>${esc(title || "")}</h2><button class="icon-btn close" aria-label="Schließen">✕</button></div>
    <div class="sheet-body"></div><div class="sheet-foot"></div></div>`;
  const bodyEl = wrap.querySelector(".sheet-body");
  if (typeof body === "string") bodyEl.innerHTML = body;
  else bodyEl.append(body);
  if (ro) for (const x of bodyEl.querySelectorAll("input, select, textarea, button")) x.disabled = true;
  const foot = wrap.querySelector(".sheet-foot");
  let closed = false;
  const api2 = {
    el: wrap,
    body: bodyEl,
    close() {
      var _a7;
      if (closed) return;
      closed = true;
      wrap.classList.remove("open");
      setTimeout(() => wrap.remove(), 200);
      (_a7 = api2.onClose) == null ? void 0 : _a7.call(api2);
    }
  };
  for (const b of buttons) {
    const btn = document.createElement("button");
    btn.className = "btn " + (b.cls || "");
    btn.textContent = b.label;
    btn.onclick = async () => {
      var _a7;
      const r = await ((_a7 = b.onClick) == null ? void 0 : _a7.call(b, api2));
      if (r !== false) api2.close();
    };
    foot.append(btn);
  }
  if (!buttons.length) foot.remove();
  wrap.querySelector(".close").onclick = () => api2.close();
  wrap.addEventListener("pointerdown", (e) => {
    if (e.target === wrap) api2.close();
  });
  root.append(wrap);
  requestAnimationFrame(() => wrap.classList.add("open"));
  onOpen == null ? void 0 : onOpen(api2);
  return api2;
}
function newsUnread(key3, list) {
  try {
    return localStorage.getItem(key3) !== mainVer(list[0].v);
  } catch (e) {
    return false;
  }
}
function newsDlg(key3, list) {
  try {
    localStorage.setItem(key3, mainVer(list[0].v));
  } catch (e) {
  }
  return sheet({ title: "Was ist neu", body: list.map((n) => `<h4>Version ${esc(n.v)} <small>vom ${esc(n.d)}</small></h4><ul class="news">${n.t.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>`).join("") });
}
function confirmDlg(msg, okLabel = "OK", danger2 = false) {
  return new Promise((res) => {
    const s = sheet({
      title: msg,
      body: "",
      buttons: [
        { label: "Abbrechen", onClick: () => res(false) },
        { label: okLabel, cls: danger2 ? "danger" : "primary", onClick: () => {
          res(true);
        } }
      ]
    });
    s.onClose = () => res(false);
  });
}
function promptDlg(title, value = "", placeholder = "", multiline = false) {
  return new Promise((res) => {
    const input = multiline ? `<textarea class="input" rows="3" placeholder="${esc(placeholder)}">${esc(value)}</textarea>` : `<input class="input" value="${esc(value)}" placeholder="${esc(placeholder)}" autocomplete="off">`;
    const s = sheet({
      title,
      body: input,
      buttons: [
        { label: "Abbrechen", onClick: () => res(null) },
        { label: "OK", cls: "primary", onClick: (api2) => res(api2.body.querySelector(".input").value.trim()) }
      ],
      onOpen: (api2) => {
        const i2 = api2.body.querySelector(".input");
        setTimeout(() => i2.focus(), 50);
        if (!multiline) i2.addEventListener("keydown", (e) => {
          if (e.key === "Enter") {
            res(i2.value.trim());
            api2.close();
          }
        });
      }
    });
    s.onClose = () => res(null);
  });
}
function inFrame() {
  try {
    return window.self !== window.top;
  } catch (e) {
    return true;
  }
}
async function shareOrDownload(blob, filename) {
  var _a7;
  if (inFrame() && blob.type.startsWith("image/")) {
    const url = URL.createObjectURL(blob);
    sheet({ title: filename, wide: true, body: `<img src="${url}" alt="" style="width:100%;border:1px solid #ddd;border-radius:8px;-webkit-touch-callout:default;user-select:auto"><div class="hint">In der Vorschau ist kein Download möglich. Bild gedrückt halten (iPad) oder Rechtsklick, um es zu sichern. In der installierten App öffnet sich hier das Teilen-Menü.</div>` });
    return;
  }
  const file = new File([blob], filename, { type: blob.type });
  if ((_a7 = navigator.canShare) == null ? void 0 : _a7.call(navigator, { files: [file] })) {
    try {
      await navigator.share({ files: [file], title: filename });
      return;
    } catch (e) {
      if (e.name === "AbortError") return;
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4e3);
}
function loadImage(src, cors = false) {
  return new Promise((res, rej) => {
    const img = new Image();
    if (cors) img.crossOrigin = "anonymous";
    img.onload = () => res(img);
    img.onerror = rej;
    img.src = src;
  });
}
async function preloadTzFont() {
  if (tzFont) return;
  try {
    const b = new Uint8Array(await (await fetch(new URL("../vendor/taktische-zeichen/RobotoSlab-Bold.woff", import.meta.url))).arrayBuffer());
    let s = "";
    for (const c of b) s += String.fromCharCode(c);
    tzFont = `<style>@font-face{font-family:"Roboto Slab";font-weight:bold;src:url(data:font/woff;base64,${btoa(s)}) format("woff")}</style>`;
  } catch (e) {
  }
}
function safeName(s) {
  return String(s || "Lagekarte").replace(/[^\wäöüÄÖÜß\- ]+/g, "").trim().replace(/\s+/g, "_") || "Lagekarte";
}
function openNav(dest) {
  const a = document.createElement("a");
  a.href = googleNavUrl(dest);
  a.target = "_blank";
  a.rel = "noopener";
  document.body.append(a);
  a.click();
  a.remove();
}
var $, $$, uid, esc, fmtTime, fmtDate, fmtDateTime, clamp, dist, toastTimer, sheetLock, mainVer, tzFont, svgDataUrl, googleNavUrl;
var init_util = __esm({
  "js/util.js"() {
    $ = (s, r = document) => r.querySelector(s);
    $$ = (s, r = document) => [...r.querySelectorAll(s)];
    uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
    esc = (s) => String(s != null ? s : "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
    fmtTime = (t) => new Date(t).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
    fmtDate = (t) => new Date(t).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" });
    fmtDateTime = (t) => fmtDate(t) + " " + fmtTime(t);
    clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    sheetLock = { on: () => false };
    mainVer = (v) => v.split(".").slice(0, 2).join(".");
    tzFont = null;
    preloadTzFont();
    svgDataUrl = (svg) => {
      if (tzFont && svg.includes("Roboto Slab")) svg = svg.replace(/<svg\b[^>]*>/, (m) => m + tzFont);
      return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
    };
    googleNavUrl = (dest) => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest)}&travelmode=driving`;
  }
});

// js/logfile.js
function elZeile(e, alt) {
  const was = alt.el, el2 = elVon(e), zeilen2 = e.log.filter((l) => l.el !== void 0), stand3 = zeilen2.length ? zeilen2[zeilen2.length - 1].el : null;
  if (was === el2 || el2 === (stand3 != null ? stand3 : "")) return;
  const erster = stand3 === null && !was, now = Date.now();
  e.log.push({
    id: uid(),
    t: erster ? Math.min(e.created || now, now) : now,
    ...erster ? { erf: now } : {},
    m: 1,
    el: el2,
    text: erster ? `Einsatzleiter: ${el2}` : !el2 ? `Einsatzleiter ausgetragen, bisher ${was}` : was ? `Einsatzleiter gewechselt: ${was} → ${el2}` : `Einsatzleiter: ${el2}`
  });
}
function logUnterschied(e, alt, { objText: objText2, wer } = {}) {
  const now = Date.now(), w = (wer == null ? void 0 : wer()) || "", name = (o) => objText2 ? objText2(o) : o.kind || "Zeichen", da = /* @__PURE__ */ new Set();
  const zeile2 = (text, o, art) => {
    const p = (o == null ? void 0 : o.ll) ? o.ll.map((x) => +(+x).toFixed(5)) : void 0, last2 = e.log[e.log.length - 1];
    if (o && art && (last2 == null ? void 0 : last2.k) && last2.o === o.id && last2.a === art && now - last2.t < RUHE) {
      e.log[e.log.length - 1] = { ...last2, t: now, text, ...p ? { p } : {} };
      return;
    }
    e.log.push({ id: uid(), t: now, text, k: 1, ...o ? { o: o.id } : {}, ...art ? { a: art } : {}, ...p ? { p } : {} });
  };
  for (const o of e.map.objects) {
    da.add(o.id);
    const v = alt.obj.get(o.id);
    if (!v) {
      zeile2(`Karte: ${name(o)} gesetzt`, o);
      continue;
    }
    if (name(v) !== name(o)) zeile2(`Karte: ${name(v)} geändert in ${name(o)}`, o);
    if (!gleich(v.ll, o.ll)) zeile2(`Karte: ${name(o)} verschoben`, o, "v");
    if (!gleich(v.pts, o.pts)) zeile2(`Karte: Verlauf von ${name(o)} geändert`, o, "p");
  }
  for (const [id, v] of alt.obj) if (!da.has(id)) zeile2(`Karte: ${name(v)} gelöscht`, v);
  for (const f of e.floors) {
    const v = alt.geschosse.get(f.id);
    if (!v) zeile2(`Grundriss: ${f.name} angelegt`);
    else if (v[1] !== JSON.stringify(f)) zeile2(`Grundriss: ${f.name} geändert`, { id: f.id }, "g");
  }
  for (const [id, v] of alt.geschosse) if (!e.floors.some((f) => f.id === id)) zeile2(`Grundriss: ${v[0]} gelöscht`);
  elZeile(e, alt);
  if (w) {
    for (const l of e.log) if (!alt.log.has(l.id) && !l.w) l.w = w;
  }
}
var RUHE, elVon, logStand, gleich;
var init_logfile = __esm({
  "js/logfile.js"() {
    init_util();
    RUHE = 6e4;
    elVon = (e) => {
      var _a7;
      return (((_a7 = e.el) == null ? void 0 : _a7.leiter) || "").trim();
    };
    logStand = (e) => ({
      eid: e.id,
      el: elVon(e),
      log: new Set(e.log.map((l) => l.id)),
      obj: new Map(e.map.objects.map((o) => [o.id, structuredClone(o)])),
      geschosse: new Map(e.floors.map((f) => [f.id, [f.name, JSON.stringify(f)]]))
    });
    gleich = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  }
});

// js/state.js
var state_exports = {};
__export(state_exports, {
  NOTES: () => NOTES,
  S: () => S,
  blankEinsatz: () => blankEinsatz,
  blankFloor: () => blankFloor,
  closeByRoom: () => closeByRoom,
  closeCurrent: () => closeCurrent,
  commit: () => commit,
  createEinsatz: () => createEinsatz,
  deleteEinsatz: () => deleteEinsatz,
  emit: () => emit,
  heimEinsaetze: () => heimEinsaetze,
  hooks: () => hooks,
  importEinsatz: () => importEinsatz,
  listEinsaetze: () => listEinsaetze,
  loadEinsatz: () => loadEinsatz,
  locked: () => locked,
  logNeu: () => logNeu,
  offeneGemeinsame: () => offeneGemeinsame,
  onChange: () => onChange,
  persist: () => persist,
  prefs: () => prefs,
  redo: () => redo,
  refuse: () => refuse,
  reopenCurrent: () => reopenCurrent,
  saveEinsatz: () => saveEinsatz,
  savePrefs: () => savePrefs,
  setCurrent: () => setCurrent,
  snapshot: () => snapshot,
  undo: () => undo,
  unsaved: () => unsaved
});
function blankFloor(name) {
  return { id: uid(), name, walls: [], openings: [], items: [], sketch: [] };
}
function listEinsaetze() {
  try {
    return JSON.parse(localStorage.getItem(IDX)) || [];
  } catch (e) {
    return [];
  }
}
function writeIndex(list) {
  localStorage.setItem(IDX, JSON.stringify(list));
}
function loadEinsatz(id) {
  try {
    return migrate(JSON.parse(localStorage.getItem(PRE + id)));
  } catch (e) {
    return null;
  }
}
function migrate(e) {
  if (!e) return e;
  e.map || (e.map = { center: null, zoom: null, base: "hybrid", objects: [] });
  e.log || (e.log = []);
  e.floors || (e.floors = [blankFloor("EG")]);
  e.forces || (e.forces = []);
  e.sections || (e.sections = []);
  e.el || (e.el = {});
  return e;
}
function warnFull() {
  clearTimeout(warnT);
  warnT = setTimeout(() => alert("Speichern fehlgeschlagen – Speicher voll? Bitte alte Einsätze exportieren und löschen."), 1500);
}
function saveEinsatz(e, quiet = false) {
  e.updated = Date.now();
  try {
    localStorage.setItem(PRE + e.id, JSON.stringify(e));
  } catch (err) {
    unsaved.add(e.id);
    if (!quiet) warnFull();
    throw err;
  }
  unsaved.delete(e.id);
  if (e.closed) localStorage.removeItem(NOTES + e.id);
  const list = listEinsaetze().filter((x) => x.id !== e.id);
  list.unshift({ id: e.id, title: e.title, ort: e.ort, created: e.created, updated: e.updated, closed: e.closed || null, level: e.level || "gross", ...e.ueb ? { ueb: true } : {} });
  writeIndex(list);
}
function heimStand(x) {
  var _a7;
  const e = loadEinsatz(x.id);
  let t = Math.max((e == null ? void 0 : e.created) || 0, (e == null ? void 0 : e.auf) || 0, (e == null ? void 0 : e.geladen) || 0);
  for (const l of (e == null ? void 0 : e.log) || []) if (l.t > t && l.t <= x.updated) t = l.t;
  return { u: x.updated, t, room: ((_a7 = e == null ? void 0 : e.sync) == null ? void 0 : _a7.room) || null };
}
function heimEinsaetze(vorbei2 = () => false, now = Date.now()) {
  return listEinsaetze().filter((x) => {
    var _a7;
    if (x.closed || now - x.updated > FRISCH) return false;
    if (((_a7 = stand[x.id]) == null ? void 0 : _a7.u) !== x.updated) stand[x.id] = heimStand(x);
    return now - stand[x.id].t <= FRISCH && !vorbei2(stand[x.id].room);
  });
}
function deleteEinsatz(id) {
  localStorage.removeItem(PRE + id);
  localStorage.removeItem("lk:sync:" + id);
  localStorage.removeItem(NOTES + id);
  writeIndex(listEinsaetze().filter((x) => x.id !== id));
}
function blankEinsatz({ title, ort = "", stichwort = "", level = "karte" }) {
  const now = Date.now();
  return {
    v: 1,
    id: uid(),
    title: title || "Einsatz " + new Date(now).toLocaleString("de-DE"),
    ort,
    stichwort,
    created: now,
    updated: now,
    level,
    map: { center: null, zoom: null, base: "hybrid", objects: [] },
    log: [{ id: uid(), t: now, text: "Einsatz angelegt" + (stichwort ? " – " + stichwort : "") }],
    floors: [blankFloor("EG")],
    forces: [],
    sections: [],
    el: {}
  };
}
function createEinsatz(opt2) {
  const e = blankEinsatz(opt2);
  saveEinsatz(e);
  return e;
}
function importEinsatz(obj) {
  if (!obj || !obj.map || !obj.floors) throw new Error("Keine gültige Lagekarten-Datei");
  const exists = loadEinsatz(obj.id);
  if (exists) obj.id = uid();
  obj.geladen = Date.now();
  saveEinsatz(migrate(obj));
  return obj;
}
function setCurrent(e) {
  S.e = e;
  S.undo = [];
  S.redo = [];
  logNeu();
  emit();
}
function onChange(fn) {
  S.listeners.add(fn);
}
function emit() {
  for (const fn of S.listeners) fn();
}
function refuse() {
  if (locked()) toast("Der Einsatz ist abgeschlossen und kann nur noch angesehen werden", 3500);
  return locked();
}
function closeCurrent(text = "Einsatz abgeschlossen") {
  if (!S.e || locked()) return;
  commit((e) => {
    e.closed = Math.max(Date.now(), (e.auf || 0) + 1);
    e.log.push({ id: uid(), t: e.closed, text });
  });
}
function reopenCurrent(text) {
  if (!locked()) return;
  S.e.auf = Math.max(Date.now(), S.e.closed + 1);
  delete S.e.closed;
  S.undo = [];
  S.redo = [];
  commit((e) => e.log.push({ id: uid(), t: Date.now(), text }));
}
function closeByRoom(rooms) {
  var _a7, _b2;
  for (const x of listEinsaetze()) {
    if (x.closed) continue;
    const cur = ((_a7 = S.e) == null ? void 0 : _a7.id) === x.id, e = cur ? S.e : loadEinsatz(x.id), t = e && !e.closed && rooms[(_b2 = e.sync) == null ? void 0 : _b2.room], auf2 = (e == null ? void 0 : e.auf) || 0;
    if (!t || t !== true && t <= auf2) continue;
    e.closed = t === true ? Math.max(Date.now(), auf2 + 1) : t;
    try {
      saveEinsatz(e, true);
    } catch (e2) {
    }
    if (cur) emit();
    else window.dispatchEvent(new Event("lk:heim"));
  }
}
function snapshot() {
  if (locked()) return;
  S.undo.push(JSON.stringify(S.e));
  if (S.undo.length > 80) S.undo.shift();
  S.redo = [];
}
function store() {
  var _a7;
  if (logAlt && S.e.id === logAlt.eid) logUnterschied(S.e, logAlt, hooks);
  saveEinsatz(S.e);
  logNeu();
  (_a7 = hooks.afterPersist) == null ? void 0 : _a7.call(hooks);
}
function persist() {
  if (!locked()) store();
}
function commit(fn) {
  var _a7;
  if (refuse()) return;
  snapshot();
  fn(S.e);
  (_a7 = hooks.reconcile) == null ? void 0 : _a7.call(hooks, S.e);
  store();
  emit();
}
function keepLog(now, back, text) {
  var _a7, _b2;
  const vorher = new Set(back.log.map((l) => l.id)), z = now.log.filter((l) => l.el !== void 0).pop();
  const weg = z && !vorher.has(z.id) && z.el === (((_a7 = now.el) == null ? void 0 : _a7.leiter) || "").trim() && z.el !== (((_b2 = back.el) == null ? void 0 : _b2.leiter) || "").trim();
  back.log = [...weg ? now.log.filter((l) => l !== z) : now.log, { id: uid(), t: Date.now(), text }];
  return back;
}
function undo() {
  if (locked() || !S.undo.length) return false;
  S.redo.push(JSON.stringify(S.e));
  S.e = keepLog(S.e, JSON.parse(S.undo.pop()), "Rückgängig: letzten Schritt zurückgenommen");
  persist();
  emit();
  return true;
}
function redo() {
  if (locked() || !S.redo.length) return false;
  S.undo.push(JSON.stringify(S.e));
  S.e = keepLog(S.e, JSON.parse(S.redo.pop()), "Wiederholt: zurückgenommener Schritt gilt wieder");
  persist();
  emit();
  return true;
}
function savePrefs() {
  localStorage.setItem(PREFS, JSON.stringify(prefs));
}
var IDX, PRE, PREFS, NOTES, unsaved, warnT, FRISCH, stand, S, logAlt, logNeu, locked, offeneGemeinsame, hooks, prefs;
var init_state = __esm({
  "js/state.js"() {
    init_util();
    init_logfile();
    IDX = "lk:index";
    PRE = "lk:e:";
    PREFS = "lk:prefs";
    NOTES = "lk:pn:";
    unsaved = /* @__PURE__ */ new Set();
    warnT = null;
    FRISCH = 12 * 36e5;
    stand = {};
    S = { e: null, view: null, undo: [], redo: [], listeners: /* @__PURE__ */ new Set() };
    logAlt = null;
    logNeu = () => {
      logAlt = S.e ? logStand(S.e) : null;
    };
    locked = () => {
      var _a7;
      return !!((_a7 = S.e) == null ? void 0 : _a7.closed);
    };
    sheetLock.on = locked;
    offeneGemeinsame = (unit3) => listEinsaetze().filter((x) => {
      var _a7;
      return !x.closed && x.id !== ((_a7 = S.e) == null ? void 0 : _a7.id);
    }).map((x) => loadEinsatz(x.id)).filter((e) => {
      var _a7, _b2;
      return (_b2 = (_a7 = e == null ? void 0 : e.sync) == null ? void 0 : _a7.room) == null ? void 0 : _b2.startsWith(unit3 + ":");
    }).map((e) => ({ id: e.id, room: e.sync.room, auf: e.auf || 0, abgeglichen: /"meta":/.test(localStorage.getItem("lk:sync:" + e.id) || ""), stand: e.updated }));
    hooks = { afterPersist: null, reconcile: null, stempel: null, objText: null, wer: null };
    prefs = Object.assign(
      { penOnly: false, showTimes: true, showLabels: true, color: "#c8102e", symSize: "m", dims: true, ghost: true, lastCat: "fzg", recMin: 15 },
      (() => {
        try {
          return JSON.parse(localStorage.getItem(PREFS)) || {};
        } catch (e) {
          return {};
        }
      })()
    );
  }
});

// doku/js/core.js
var require_core = __commonJS({
  "doku/js/core.js"() {
    (function() {
      const C2 = window.ED = {};
      const enc3 = new TextEncoder(), dec2 = new TextDecoder();
      C2.esc = (s) => String(s != null ? s : "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
      C2.uid = () => {
        const a = crypto.getRandomValues(new Uint8Array(10));
        return Date.now().toString(36) + [...a].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 10);
      };
      C2.p2 = (n) => String(n).padStart(2, "0");
      C2.p3 = (n) => String(n).padStart(3, "0");
      C2.fD = (t) => new Date(t).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" });
      C2.fT = (t) => new Date(t).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
      C2.fDT = (t) => C2.fD(t) + " " + C2.fT(t);
      C2.FIELDS = [["nr", "Einsatznummer"], ["alarm", "Alarmzeit"], ["schlagwort", "Schlagwort"], ["stichwort", "Stichwort"], ["strasse", "Straße"], ["ort", "Ort"], ["objekt", "Abschnitt / Objekt"], ["mitteiler", "Mitteiler"], ["einsatzmittel", "Einsatzmittel", "w"], ["bemerkung", "Bemerkung", "w"]];
      C2.eintraege = (e, notizen, live) => {
        const weg = new Set(e.weg || []), m = /* @__PURE__ */ new Map();
        const nimm2 = (id, n) => {
          const a = m.get(id);
          if (!weg.has("l:" + id) && (!a || (n.ed || 0) > a.ed)) m.set(id, { id, ts: n.ts, text: n.text, bemerkung: n.bemerkung || "", erfasst: n.erfasst || null, ed: n.ed || 0, von: n.von || "", ...n.el !== void 0 ? { el: n.el } : {} });
        };
        for (const [id, n] of Object.entries(e.fern || {})) nimm2(id, n);
        for (const n of notizen) nimm2(n.id, n);
        for (const n of live || e.verlauf || []) if (n.own) nimm2(n.id, n);
        return [...m.values()].sort((a, b) => a.ts - b.ts);
      };
      C2.ROLLEN = ["Einheitsführer", "Einsatzleiter"];
      C2.sigRolle = ({ sig, zust }) => sig && (sig.rolle || sig.el && C2.ROLLEN[1]) || C2.ROLLEN[zust ? 1 : 0];
      C2.leitung = (notes) => {
        const l = notes.filter((n) => n.el !== void 0).sort((a, b) => a.ts - b.ts), da = l.map((n, i2) => ({ el: n.el, ab: n.ts, bis: l[i2 + 1] && l[i2 + 1].ts })).filter((x) => x.el);
        return l.length === 1 ? l[0].el : da.map((x) => `${x.el} (${x.bis ? `${C2.fT(x.ab)} – ${C2.fT(x.bis)}` : `ab ${C2.fT(x.ab)}`} Uhr)`).join(", ");
      };
      C2.logzeilen = (e, live) => {
        const m = /* @__PURE__ */ new Map();
        for (const n of [...e.logF || [], ...live || e.verlauf || []]) if (!n.own) m.set(n.id, { id: n.id, ts: n.ts, text: n.text, ...n.von ? { von: n.von } : {}, ...n.pos ? { pos: n.pos } : {} });
        return [...m.values()].sort((a, b) => a.ts - b.ts || (a.id < b.id ? -1 : 1));
      };
      C2.uebernimm = (e, live) => {
        if (!live || JSON.stringify(live) === JSON.stringify(e.verlauf || [])) return false;
        const da = new Set(live.map((n) => n.id));
        for (const n of e.verlauf || []) if (n.own && !da.has(n.id)) C2.entferne(e, "l:" + n.id);
        e.verlauf = live;
        return true;
      };
      const feld = (v) => {
        v = String(v != null ? v : "");
        if (/^[=+\-@\t]/.test(v)) v = "'" + v;
        return /[;"\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
      };
      C2.logCsv = (liste) => {
        const z = liste.map((l) => {
          const d = new Date(l.ts);
          return [d.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" }), d.toLocaleTimeString("de-DE"), l.von || "", l.text, l.pos ? l.pos.join(", ") : ""].map(feld).join(";");
        });
        return "\uFEFF" + ["Datum;Uhrzeit;Tablet;Ereignis;Koordinaten", ...z].join("\r\n") + "\r\n";
      };
      C2.entferne = (e, teil) => {
        if (!(e.weg || (e.weg = [])).includes(teil)) e.weg.push(teil);
      };
      C2.neuerEinsatz = (lkId, info, fax2) => {
        const e = { id: "lk-" + lkId, start: info.created || Date.now(), status: "offen", lk: lkId, titel: info.titel || "", ...info.ueb ? { uebung: true } : {}, ...info.auf ? { forts: info.auf, auf: info.auf } : {} };
        C2.angaben(e, info, fax2);
        if (!e.alarm) {
          e.alarm = C2.fDT(e.start);
          e.auto.alarm = e.alarm;
        }
        return e;
      };
      C2.angaben = (e, info, fax2) => {
        e.auto = e.auto || {};
        if (fax2.zust || (info.sicher || {}).zust) e.zust = "1";
        for (const [k] of C2.FIELDS) {
          const sicher = fax2[k] || (info.sicher || {})[k], v = sicher || info[k];
          if (!v || e[k] && !(sicher && e.auto[k] === e[k])) continue;
          e[k] = v;
          if (sicher) delete e.auto[k];
          else e.auto[k] = v;
        }
      };
      let dbp4;
      function open2() {
        return dbp4 || (dbp4 = new Promise((res, rej) => {
          const r = indexedDB.open("einsatzdoku-v2", 1);
          r.onupgradeneeded = () => {
            const d = r.result;
            d.createObjectStore("einsaetze", { keyPath: "id" });
            d.createObjectStore("fotos", { keyPath: "id" }).createIndex("e", "einsatzId");
            d.createObjectStore("notizen", { keyPath: "id" }).createIndex("e", "einsatzId");
            d.createObjectStore("kv");
          };
          r.onsuccess = () => res(r.result);
          r.onerror = () => rej(r.error);
        }));
      }
      async function tx4(store2, mode, fn) {
        const d = await open2();
        return new Promise((res, rej) => {
          const t = d.transaction(store2, mode);
          let out;
          const r = fn(t.objectStore(store2));
          if (r) r.onsuccess = () => {
            out = r.result;
          };
          t.oncomplete = () => res(out);
          t.onerror = () => rej(t.error);
          t.onabort = () => rej(t.error);
        });
      }
      const DB3 = C2.DB = {
        get: (s, k) => tx4(s, "readonly", (o) => o.get(k)),
        put: (s, v, k) => tx4(s, "readwrite", (o) => o.put(v, k)),
        del: (s, k) => tx4(s, "readwrite", (o) => o.delete(k)),
        all: (s) => tx4(s, "readonly", (o) => o.getAll()),
        byE: (s, id) => tx4(s, "readonly", (o) => o.index("e").getAll(id)),
        keysByE: (s, id) => tx4(s, "readonly", (o) => o.index("e").getAllKeys(id)),
        count: (s, id) => tx4(s, "readonly", (o) => o.index("e").count(id)),
        async wipe() {
          const d = await open2();
          d.close();
          dbp4 = null;
          await new Promise((r) => {
            const q = indexedDB.deleteDatabase("einsatzdoku-v2");
            q.onsuccess = q.onerror = q.onblocked = () => r();
          });
        }
      };
      const RSA = { name: "RSA-OAEP", hash: "SHA-256" }, AES = { name: "AES-GCM", length: 256 };
      const cache6 = /* @__PURE__ */ new Map();
      async function devKey() {
        let k = await DB3.get("kv", "devkey");
        if (!k) {
          k = await crypto.subtle.generateKey(AES, false, ["encrypt", "decrypt", "wrapKey", "unwrapKey"]);
          await DB3.put("kv", k, "devkey");
        }
        return k;
      }
      async function kek(pin, salt, iter) {
        const base2 = await crypto.subtle.importKey("raw", enc3.encode(pin), "PBKDF2", false, ["deriveKey"]);
        return crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: iter, hash: "SHA-256" }, base2, AES, false, ["wrapKey", "unwrapKey"]);
      }
      const wrapDek = async (dek) => {
        const iv = crypto.getRandomValues(new Uint8Array(12));
        return { iv, ct: await crypto.subtle.wrapKey("raw", dek, await devKey(), { name: "AES-GCM", iv }) };
      };
      C2.unlockOld = async (pin) => {
        const v = await DB3.get("kv", "vault");
        if (!v) throw new Error("Der Schlüssel zu diesem Einsatz fehlt auf diesem iPad.");
        if (v.until && Date.now() < v.until) throw Object.assign(new Error("wait"), { wait: v.until - Date.now() });
        let priv;
        try {
          priv = await crypto.subtle.unwrapKey("pkcs8", v.wrapped, await kek(pin, v.salt, v.iter), { name: "AES-GCM", iv: v.iv }, RSA, false, ["unwrapKey"]);
        } catch (e) {
          v.fails = (v.fails || 0) + 1;
          if (v.fails >= 5) v.until = Date.now() + Math.min(30 * 6e4, 3e4 * 2 ** (v.fails - 5));
          await DB3.put("kv", v, "vault");
          throw Object.assign(new Error("pin"), { fails: v.fails, wait: v.until ? v.until - Date.now() : 0 });
        }
        for (const r of await DB3.all("einsaetze")) if (!r.kd) {
          r.kd = await wrapDek(await crypto.subtle.unwrapKey("raw", r.kp, priv, RSA, AES, true, ["encrypt", "decrypt"]));
          await DB3.put("einsaetze", r);
        }
        await C2.dropVault();
      };
      C2.dropVault = async () => {
        if ((await DB3.all("einsaetze")).every((r) => r.kd)) await DB3.del("kv", "vault");
      };
      async function keyOf(r) {
        const c = cache6.get(r.id);
        if (c) return c;
        if (!r.kd) throw Object.assign(new Error("locked"), { locked: true });
        const key3 = await crypto.subtle.unwrapKey("raw", r.kd.ct, await devKey(), { name: "AES-GCM", iv: r.kd.iv }, AES, false, ["encrypt", "decrypt"]);
        cache6.set(r.id, key3);
        return key3;
      }
      async function newEinsatzKeys(id) {
        const dek = await crypto.subtle.generateKey(AES, true, ["encrypt", "decrypt"]), kd = await wrapDek(dek);
        cache6.set(id, dek);
        return { kd };
      }
      async function sealWith2(key3, buf) {
        const iv = crypto.getRandomValues(new Uint8Array(12));
        return { iv, ct: await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key3, buf) };
      }
      const openWith2 = (key3, s) => crypto.subtle.decrypt({ name: "AES-GCM", iv: s.iv }, key3, s.ct);
      const sealObj = (k, o) => sealWith2(k, enc3.encode(JSON.stringify(o)));
      const openObj = async (k, s) => JSON.parse(dec2.decode(await openWith2(k, s)));
      const sealBlob = async (k, b) => ({ ...await sealWith2(k, await b.arrayBuffer()), type: b.type });
      const openBlob = async (k, s) => new Blob([await openWith2(k, s)], { type: s.type || "image/jpeg" });
      const keyFor = async (eid2) => {
        const r = await DB3.get("einsaetze", eid2);
        if (!r) throw new Error("Einsatz fehlt");
        return keyOf(r);
      };
      C2.seal = async (o) => sealWith2(await devKey(), enc3.encode(JSON.stringify(o)));
      C2.unseal = async (s) => JSON.parse(dec2.decode(await openWith2(await devKey(), s)));
      const PLAIN = ["start", "status", "uebung"];
      const neu = (eid2) => {
        if (C2.onNeu) C2.onNeu(eid2);
      };
      async function bild(id, art) {
        const r = await DB3.get("fotos", id);
        if (!r) throw new Error("Foto fehlt");
        if (r[art]) return openBlob(await keyFor(r.einsatzId), r[art]);
        if (!C2.holen) throw new Error("Foto ist noch nicht auf diesem Gerät");
        return C2.holen(id, art);
      }
      C2.Repo = {
        async einsaetze() {
          return Promise.all((await DB3.all("einsaetze")).map(async (r) => {
            const base2 = { id: r.id, start: r.start, status: r.status, uebung: !!r.uebung, locked: !r.kd };
            if (base2.locked) return base2;
            try {
              return { ...await openObj(await keyOf(r), r.s), ...base2 };
            } catch (e) {
              return { ...base2, locked: true };
            }
          }));
        },
        async einsatz(id) {
          const r = await DB3.get("einsaetze", id);
          if (!r) return null;
          return { ...await openObj(await keyOf(r), r.s), id, start: r.start, status: r.status, uebung: !!r.uebung };
        },
        async saveEinsatz(e) {
          const { id, ...rest } = e;
          let r = await DB3.get("einsaetze", id);
          if (!r) r = { id, ...await newEinsatzKeys(id) };
          for (const k of PLAIN) {
            r[k] = rest[k];
            delete rest[k];
          }
          delete rest.locked;
          r.s = await sealObj(await keyOf(r), rest);
          await DB3.put("einsaetze", r);
          neu(id);
        },
        async fotos(eid2) {
          const k = await keyFor(eid2);
          return (await Promise.all((await DB3.byE("fotos", eid2)).map(async (r) => ({ id: r.id, einsatzId: eid2, up: !!r.up, da: !!r.b, ...await openObj(k, r.m) })))).sort((a, b) => a.ts - b.ts || (a.id < b.id ? -1 : 1)).map((f, i2) => ({ ...f, nr: i2 + 1 }));
        },
        async addFoto(eid2, nr, ts, full, thumb, tag = "", kommentar = "", von = "") {
          const k = await keyFor(eid2), id = C2.uid();
          await DB3.put("fotos", { id, einsatzId: eid2, nr, m: await sealObj(k, { ts, kommentar, tag, von }), t: await sealBlob(k, thumb), b: await sealBlob(k, full) });
          neu(eid2);
          return id;
        },
        async saveFotoMeta(f) {
          const m = async (r2) => sealObj(await keyFor(r2.einsatzId), { ts: f.ts, kommentar: f.kommentar || "", tag: f.tag || "", von: f.von || "" });
          const r02 = await DB3.get("fotos", f.id);
          if (!r02) return;
          const s = await m(r02), r = await DB3.get("fotos", f.id);
          if (!r) return;
          r.m = s;
          await DB3.put("fotos", r);
          neu(r.einsatzId);
        },
        // Foto von einem anderen Tablet: zuerst nur die Angaben, Bild und Vorschau kommen mit setFoto() nach
        async fernFoto(eid2, id, m) {
          await DB3.put("fotos", { id, einsatzId: eid2, up: 1, m: await sealObj(await keyFor(eid2), { ts: m.ts, kommentar: m.kommentar || "", tag: m.tag || "", von: m.von || "" }) });
        },
        // x: { t: Vorschau, b: Bild, up: 1 = liegt in der gemeinsamen Doku }
        async setFoto(id, x) {
          const r02 = await DB3.get("fotos", id);
          if (!r02) return;
          const k = await keyFor(r02.einsatzId), s = {};
          for (const f of ["t", "b"]) if (x[f]) s[f] = await sealBlob(k, x[f]);
          if (x.up) s.up = 1;
          const r = await DB3.get("fotos", id);
          if (r) await DB3.put("fotos", { ...r, ...s });
        },
        async thumb(id) {
          return bild(id, "t");
        },
        async full(id) {
          return bild(id, "b");
        },
        async notizen(eid2) {
          const k = await keyFor(eid2);
          return (await Promise.all((await DB3.byE("notizen", eid2)).map(async (r) => ({ id: r.id, ...await openObj(k, r.s) })))).sort((a, b) => a.ts - b.ts);
        },
        async addNotiz(eid2, text, bemerkung = "") {
          const n = { id: C2.uid(), ts: Date.now(), text, bemerkung, von: C2.von || "" };
          await DB3.put("notizen", { id: n.id, einsatzId: eid2, s: await sealObj(await keyFor(eid2), { ts: n.ts, text, bemerkung, von: n.von }) });
          neu(eid2);
          return n;
        },
        async saveNotiz(eid2, n) {
          await DB3.put("notizen", { id: n.id, einsatzId: eid2, s: await sealObj(await keyFor(eid2), { ts: n.ts, text: n.text, bemerkung: n.bemerkung || "", erfasst: n.erfasst || null, ed: n.ed || 0, von: n.von || "" }) });
          neu(eid2);
        },
        async counts(eid2) {
          return [await DB3.count("fotos", eid2), await DB3.count("notizen", eid2)];
        },
        async deleteEinsatz(eid2) {
          for (const k of await DB3.keysByE("fotos", eid2)) await DB3.del("fotos", k);
          for (const k of await DB3.keysByE("notizen", eid2)) await DB3.del("notizen", k);
          await DB3.del("einsaetze", eid2);
          cache6.delete(eid2);
        }
      };
    })();
  }
});

// doku/js/fax.js
var require_fax = __commonJS({
  "doku/js/fax.js"(exports, module) {
    (function(root) {
      const SECTIONS2 = [
        ["ende", /ENDE\s*FAX/i],
        ["mitteiler", /MITTEILER/i],
        ["ort", /EINSATZ\s*ORT/i],
        ["grund", /EINSATZ\s*GRUND/i],
        ["mittel", /EINSATZ\s*MITTEL/i],
        ["bemerkung", /BEMERKUNG/i],
        ["fax", /(^|[-–—\s])FAX([-–—\s]|$)/i]
      ];
      const LABELS2 = [
        ["absender", /^absender/i],
        ["faxnr", /^fax\b/i],
        ["nr", /^einsatz\s*-?\s*n[ur]m+er|^einsatz\s*nr/i],
        ["name", /^name\b/i],
        ["ruf", /^ruf\s*-?\s*nu?m+er|^telefon/i],
        ["strasse", /^stra(ß|ss|b)e/i],
        ["abschnitt", /^abschnitt/i],
        ["kreuzung", /^kreuzung/i],
        ["objekt", /^objekt/i],
        ["koord", /^koordinaten/i],
        ["hausnr", /^h(au)?s[.,]?[\s-]*nr/i],
        ["ortname", /^ort\b/i],
        ["plan", /^einsatz\s*plan/i],
        ["station", /^station/i],
        ["schlagwort", /^schlag\s*wort/i],
        ["stichwort", /^stich\s*wort/i],
        ["geraete", /^gef\.?\s*ger/i]
      ];
      const clean3 = (s) => s.replace(/\s+/g, " ").trim();
      function sectionOf2(line) {
        const dashy = /[-–—_]{3,}/.test(line);
        const bare = line.replace(/[-–—_\s]/g, "");
        for (const [k, re] of SECTIONS2) {
          if (!re.test(line)) continue;
          if (dashy || bare.length <= 14) return k;
        }
        return null;
      }
      const EIGENE2 = /ta[uo]fk[il1]r[co]hen(?!\s*\(\s*[^v\s])/i;
      const WEHR = /^(FF|FFW|Freiw|Feuerw|Florian|FL|[A-ZÄÖÜ]{2,3}\s?-\s?[A-ZÄÖÜ])\b|\d\s*\/\s*\d/i;
      function ortZust(text) {
        const lines = String(text || "").split(/\r?\n/).filter((l) => l.trim());
        const i2 = lines.findIndex((l) => /rt\S{0,3}ch\w*\s*zust/i.test(l));
        if (i2 < 0) return "";
        const rest = lines[i2].replace(/^.*rt\S{0,3}ch\w*\s*zust[a-zäöü]*[\s.:;,]*(FF\b)?[\s.:;,|]*/i, "");
        if (new RegExp("\\p{L}{3}", "u").test(rest)) return EIGENE2.test(rest) ? "1" : "";
        for (const l of lines.slice(i2 + 1, i2 + 5)) {
          const sp = l.trim().split(/\s{6,}|\s+[|]\s+/), v = sp[sp.length - 1];
          if (sp.length === 1 && !/^\s{6}/.test(l) && !WEHR.test(v)) continue;
          if (/^(TMO|DMO)\b/i.test(v)) continue;
          return !/:\s*$/.test(v) && EIGENE2.test(v) ? "1" : "";
        }
        return "";
      }
      function parseFax(text) {
        const out = { zust: ortZust(text), nr: "", schlagwort: "", stichwort: "", strasse: "", ort: "", objekt: "", mitteiler: "", einsatzmittel: "", bemerkung: "" };
        const sec = {};
        let cur = "fax";
        for (let raw of String(text || "").split(/\r?\n/)) {
          const line = clean3(raw);
          if (!line) continue;
          const s = sectionOf2(line);
          if (s) {
            cur = s;
            continue;
          }
          if (/^[-–—_=\s]+$/.test(line)) continue;
          (sec[cur] = sec[cur] || []).push(line);
        }
        function fields(lines) {
          const got = [], values = [];
          for (const line of lines || []) {
            let hit = null;
            let m = null;
            for (const [k, re] of LABELS2) {
              m = line.match(re);
              if (m) {
                hit = k;
                break;
              }
            }
            if (hit) {
              const rest = line.slice(m[0].length).replace(/^\S*?[.:]+|^[^\s:.]*/, "").replace(/^[\s.:]+/, "");
              got.push([hit, clean3(rest)]);
            } else values.push(line);
          }
          return { got, values };
        }
        const take2 = (got, k) => got.filter((g) => g[0] === k).map((g) => g[1]).filter(Boolean);
        {
          const { got, values } = fields(sec.fax);
          out.nr = take2(got, "nr")[0] || ((sec.fax || []).join("\n").match(/(?:^|\s)([A-Z]{1,3}\s?\d[\d.]*\s+\d{4,}(?:\s+\d{1,5})?)\s*$/m) || [])[1] || "";
        }
        {
          const { got, values } = fields(sec.mitteiler);
          let name = take2(got, "name")[0] || "", ruf = take2(got, "ruf")[0] || "";
          for (const v of values) {
            if (!ruf && /^[+\d][\d\s/()-]{5,}$/.test(v)) ruf = v;
            else if (!name) name = v;
          }
          out.mitteiler = [name, ruf].filter(Boolean).join(", ");
        }
        {
          const { got, values } = fields(sec.ort);
          let str = take2(got, "strasse")[0] || "", ort = take2(got, "ortname")[0] || "";
          const extra = [...take2(got, "objekt"), ...take2(got, "abschnitt").filter((v) => !str.startsWith(v)), ...take2(got, "kreuzung").map((v) => "Kreuzung " + v), ...take2(got, "plan").map((v) => "Plan " + v), ...take2(got, "station").map((v) => "Station " + v)];
          for (const v of values) {
            if (/\d{6,}[.,]?\d*\s*[/ ]\s*\d{6,}/.test(v)) continue;
            else if (!ort && /^\d{5}\b/.test(v)) ort = v;
            else if (!str) str = v;
            else extra.push(v);
          }
          out.strasse = str;
          out.ort = ort;
          out.objekt = extra.join(", ");
        }
        {
          const { got, values } = fields(sec.grund);
          let sw = take2(got, "schlagwort")[0] || "", st = take2(got, "stichwort")[0] || "";
          for (const v of values) {
            if (!st && /^[A-Z]{1,4}\s?\d{1,2}\b.{0,12}$/.test(v) && !v.includes("#")) st = v;
            else if (!sw) sw = v;
          }
          out.schlagwort = sw;
          out.stichwort = st;
        }
        {
          const { got, values } = fields(sec.mittel);
          const names2 = take2(got, "name");
          for (const v of values) if (/\d+\/\d+(\/\d+)?/.test(v) && !/gruppe|staffel|trupp|dispo/i.test(v)) names2.push(v);
          out.einsatzmittel = [...new Set(names2)].join(", ");
        }
        out.bemerkung = (sec.bemerkung || []).join(" ");
        return out;
      }
      root.parseFax = parseFax;
      if (typeof module !== "undefined") module.exports = parseFax;
    })(typeof window !== "undefined" ? window : globalThis);
  }
});

// tools/legacy-polyfills.js
if (!Object.fromEntries) Object.fromEntries = function(it) {
  var o = {};
  for (var p of it) o[p[0]] = p[1];
  return o;
};
if (!Array.prototype.flat) Object.defineProperty(Array.prototype, "flat", { configurable: true, writable: true, value: function(d) {
  d = d === void 0 ? 1 : +d;
  return d < 1 ? this.slice() : this.reduce(function(a, v) {
    return a.concat(Array.isArray(v) ? v.flat(d - 1) : v);
  }, []);
} });
if (!Array.prototype.flatMap) Object.defineProperty(Array.prototype, "flatMap", { configurable: true, writable: true, value: function(f, t) {
  return this.map(f, t).flat(1);
} });
if (!Promise.allSettled) Promise.allSettled = function(ps) {
  return Promise.all(Array.from(ps, function(p) {
    return Promise.resolve(p).then(function(value) {
      return { status: "fulfilled", value };
    }, function(reason) {
      return { status: "rejected", reason };
    });
  }));
};
if (!String.prototype.replaceAll) Object.defineProperty(String.prototype, "replaceAll", { configurable: true, writable: true, value: function(s, r) {
  return s instanceof RegExp ? this.replace(s, r) : this.split(s).join(r);
} });
if (typeof globalThis === "undefined") window.globalThis = window;

// js/app.js
init_state();

// js/afs.js
init_state();
init_util();

// js/afspdf.js
init_state();
init_util();
var hooks2 = {};
var initAfsPdf = (h) => {
  hooks2 = h;
};
var libP = null;
function lib() {
  if (window.PDFLib) return Promise.resolve(window.PDFLib);
  return libP || (libP = new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = "doku/vendor/pdf-lib.min.js";
    s.onload = () => window.PDFLib ? res(window.PDFLib) : rej(new Error("pdf-lib fehlt"));
    s.onerror = () => {
      libP = null;
      rej(new Error("PDF-Baustein konnte nicht geladen werden"));
    };
    document.head.append(s);
  }));
}
var WIN = "€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ";
var safe = (s) => String(s != null ? s : "").replace(/[\u2028\u2029\t\r]/g, " ").replace(/./gsu, (ch) => {
  const c = ch.codePointAt(0);
  return c === 10 || c >= 32 && c < 127 || c >= 160 && c <= 255 || WIN.includes(ch) ? ch : ch === "→" ? "->" : "";
});
var nr3 = (n) => String(n || 0).padStart(3, "0");
var hm = (t) => t ? fmtTime(t) : "–";
var dt = (t) => t ? fmtDateTime(t) : "–";
var PRIO = { 1: "Sofort", 2: "Dringend", 3: "Normal" };
var prioOf = (j) => (j == null ? void 0 : j.prio) === "dringend" ? 2 : PRIO[+(j == null ? void 0 : j.prio)] ? +j.prio : 3;
var TOOLS = { ms: "Motorsäge", ws: "Wassersauger", tp: "Tauchpumpe" };
var STAT = { offen: "offen", zugewiesen: "zugewiesen", uebernommen: "übernommen", vorort: "an Einsatzstelle", erledigt: "erledigt" };
var DIRS = ["N", "NNO", "NO", "ONO", "O", "OSO", "SO", "SSO", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
var dirName = (d) => d == null ? "–" : DIRS[Math.round((d % 360 + 360) % 360 / 22.5) % 16];
async function makeDoc(title, { landscape = false } = {}) {
  const { PDFDocument, StandardFonts, rgb } = await lib();
  const doc = await PDFDocument.create();
  doc.setTitle(safe(title));
  doc.setCreator("Führungsassistent");
  doc.setProducer("Führungsassistent");
  const R3 = await doc.embedFont(StandardFonts.Helvetica), B = await doc.embedFont(StandardFonts.HelveticaBold);
  const C2 = { ink: rgb(0.06, 0.11, 0.18), mut: rgb(0.38, 0.43, 0.5), line: rgb(0.82, 0.85, 0.89), navy: rgb(27 / 255, 51 / 255, 96 / 255), red: rgb(200 / 255, 16 / 255, 46 / 255), zebra: rgb(0.96, 0.97, 0.98), white: rgb(1, 1, 1) };
  const PW = landscape ? 841.89 : 595.28, PH = landscape ? 595.28 : 841.89, ML = 36, MR = 36, CW = PW - ML - MR, TOP = PH - 70, BOT = 46;
  const e = S.e;
  const D = { doc, R: R3, B, C: C2, PW, PH, ML, CW, page: null, y: 0, pages: [] };
  D.newPage = () => {
    D.page = doc.addPage([PW, PH]);
    D.pages.push(D.page);
    D.page.drawRectangle({ x: 0, y: PH - 6, width: PW, height: 6, color: C2.red });
    D.page.drawText(safe(title), { x: ML, y: PH - 34, size: 15, font: B, color: C2.navy });
    D.page.drawText(safe(`${e.title || ""}${e.ort ? " · " + e.ort : ""}`), { x: ML, y: PH - 50, size: 9.5, font: R3, color: C2.mut });
    D.page.drawLine({ start: { x: ML, y: PH - 58 }, end: { x: PW - MR, y: PH - 58 }, thickness: 0.7, color: C2.line });
    D.y = TOP;
  };
  D.need = (h) => {
    if (D.y - h < BOT) D.newPage();
  };
  D.wrap = (text, font2, size, width) => {
    const out = [];
    for (const para of safe(text).split("\n")) {
      let line = "";
      for (const w of para.split(" ")) {
        const t = line ? line + " " + w : w;
        if (font2.widthOfTextAtSize(t, size) <= width) {
          line = t;
          continue;
        }
        if (line) out.push(line);
        line = w;
        while (font2.widthOfTextAtSize(line, size) > width && line.length > 1) {
          let k = line.length;
          while (k > 1 && font2.widthOfTextAtSize(line.slice(0, k), size) > width) k--;
          out.push(line.slice(0, k));
          line = line.slice(k);
        }
      }
      out.push(line);
    }
    return out;
  };
  D.h = (text) => {
    D.need(30);
    D.y -= 8;
    D.page.drawText(safe(text), { x: ML, y: D.y - 12, size: 12, font: B, color: C2.navy });
    D.y -= 20;
  };
  D.p = (text, { size = 9.5, font: font2 = R3, color = C2.ink, gap = 3 } = {}) => {
    for (const l of D.wrap(text, font2, size, CW)) {
      D.need(size + gap);
      D.page.drawText(l, { x: ML, y: D.y - size, size, font: font2, color });
      D.y -= size + gap;
    }
  };
  D.kv = (rows, kw = 130) => {
    for (const [k, v] of rows) {
      const lines = D.wrap(v || "–", R3, 9.5, CW - kw);
      D.need(lines.length * 12.5 + 2);
      D.page.drawText(safe(k), { x: ML, y: D.y - 9.5, size: 9.5, font: B, color: C2.mut });
      lines.forEach((l, i2) => D.page.drawText(l, { x: ML + kw, y: D.y - 9.5 - i2 * 12.5, size: 9.5, font: R3, color: C2.ink }));
      D.y -= lines.length * 12.5 + 3;
    }
  };
  D.table = (cols, rows, { size = 8.5 } = {}) => {
    const tot = cols.reduce((a, c) => a + c.w, 0), ws = cols.map((c) => c.w / tot * CW), pad = 3, lh = size + 2.5;
    const head = () => {
      const hl = cols.map((c, i2) => D.wrap(c.t, B, size, ws[i2] - 2 * pad)), hh = Math.max(...hl.map((l) => l.length)) * lh + 2 * pad;
      D.need(hh + lh + 2 * pad);
      D.page.drawRectangle({ x: ML, y: D.y - hh, width: CW, height: hh, color: C2.navy });
      let x = ML;
      hl.forEach((ls, i2) => {
        ls.forEach((l, k) => D.page.drawText(l, { x: x + pad, y: D.y - pad - size - k * lh + 1, size, font: B, color: C2.white }));
        x += ws[i2];
      });
      D.y -= hh;
    };
    head();
    rows.forEach((r, ri) => {
      const cl = r.map((v, i2) => D.wrap(v != null ? v : "", i2 === 0 ? B : R3, size, ws[i2] - 2 * pad)), rh = Math.max(1, ...cl.map((l) => l.length)) * lh + 2 * pad;
      if (D.y - rh < BOT) {
        D.newPage();
        head();
      }
      if (ri % 2) D.page.drawRectangle({ x: ML, y: D.y - rh, width: CW, height: rh, color: C2.zebra });
      let x = ML;
      cl.forEach((ls, i2) => {
        ls.forEach((l, k) => D.page.drawText(l, { x: x + pad, y: D.y - pad - size - k * lh + 1, size, font: i2 === 0 ? B : R3, color: C2.ink }));
        x += ws[i2];
      });
      D.page.drawLine({ start: { x: ML, y: D.y - rh }, end: { x: ML + CW, y: D.y - rh }, thickness: 0.4, color: C2.line });
      D.y -= rh;
    });
    D.y -= 6;
  };
  D.image = async (dataUrl, maxH = 300) => {
    try {
      const bytes = Uint8Array.from(atob(dataUrl.split(",")[1]), (c) => c.charCodeAt(0));
      const img = /^data:image\/png/.test(dataUrl) ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
      const s = Math.min(CW / img.width, maxH / img.height, 1), w = img.width * s, h = img.height * s;
      D.need(h + 8);
      D.page.drawImage(img, { x: ML, y: D.y - h, width: w, height: h });
      D.y -= h + 8;
    } catch (e2) {
    }
  };
  D.finish = async () => {
    const n = D.pages.length;
    D.pages.forEach((p, i2) => {
      p.drawText(safe(`Erstellt ${fmtDateTime(Date.now())} · Führungsassistent`), { x: ML, y: 24, size: 8, font: R3, color: C2.mut });
      const s = `Seite ${i2 + 1} von ${n}`;
      p.drawText(s, { x: PW - MR - R3.widthOfTextAtSize(s, 8), y: 24, size: 8, font: R3, color: C2.mut });
    });
    return new Blob([await doc.save()], { type: "application/pdf" });
  };
  D.newPage();
  return D;
}
var jobsOf = (e) => (e.jobs || []).slice().sort((a, b) => a.nr - b.nr);
var gfOf = (j) => {
  var _a7;
  return ((_a7 = j.report) == null ? void 0 : _a7.gf) || j.gf || "";
};
function unitsOf(e) {
  var _a7;
  const m = /* @__PURE__ */ new Map();
  for (const u of Object.values(e.afsUnits || {})) m.set(u.label, { ...u, gfs: new Set(u.gf ? [u.gf] : []) });
  for (const v of ((_a7 = hooks2.vehicles) == null ? void 0 : _a7.call(hooks2)) || []) {
    const x = m.get(v.label) || { ...v, gfs: /* @__PURE__ */ new Set() };
    if (v.gf) x.gfs.add(v.gf);
    Object.assign(x, { typ: v.typ, staerke: v.staerke, tools: v.tools });
    m.set(v.label, x);
  }
  for (const j of e.jobs || []) if (j.vehName) {
    const x = m.get(j.vehName) || { label: j.vehName, gfs: /* @__PURE__ */ new Set() };
    if (gfOf(j)) x.gfs.add(gfOf(j));
    m.set(j.vehName, x);
  }
  return [...m.values()].sort((a, b) => String(a.label).localeCompare(String(b.label), "de"));
}
var jobRow = (j) => {
  var _a7, _b2, _c, _d;
  return [nr3(j.nr), [j.title, j.lnr ? "Leitst.-Nr. " + j.lnr : ""].filter(Boolean).join("\n"), j.adr || "", PRIO[prioOf(j)], hm(j.t), hm((_a7 = j.ts) == null ? void 0 : _a7.zugewiesen), hm((_b2 = j.ts) == null ? void 0 : _b2.uebernommen), hm((_c = j.ts) == null ? void 0 : _c.vorort), hm((_d = j.ts) == null ? void 0 : _d.erledigt), j.vehName || "", gfOf(j), STAT[j.status] || j.status];
};
var JOB_COLS = [{ t: "Nr.", w: 4 }, { t: "Stichwort", w: 15 }, { t: "Einsatzort", w: 16 }, { t: "Prio", w: 6 }, { t: "Meldung", w: 5.5 }, { t: "Zugew.", w: 5.5 }, { t: "Übern. (3)", w: 5.5 }, { t: "An ESt (4)", w: 5.5 }, { t: "Erledigt", w: 5.5 }, { t: "Fahrzeug", w: 12 }, { t: "Gruppenführer", w: 11 }, { t: "Status", w: 7 }];
async function reportPages(D, j) {
  var _a7, _b2, _c, _d;
  const r = j.report || {};
  D.h(`Einsatzstelle ${nr3(j.nr)} – ${j.title || ""}`);
  D.kv([
    ["Einsatzort", j.adr],
    ["Priorität", PRIO[prioOf(j)]],
    ["Benötigtes Gerät", (j.tools || []).map((k) => TOOLS[k]).join(", ")],
    ["Leitstellen-Nr.", j.lnr],
    ["Fahrzeug", j.vehName],
    ["Gruppenführer", gfOf(j)],
    ["Einsatzkräfte", r.kraefte],
    ["Meldung", dt(j.t)],
    ["Zugewiesen", dt((_a7 = j.ts) == null ? void 0 : _a7.zugewiesen)],
    ["Übernommen (3)", dt((_b2 = j.ts) == null ? void 0 : _b2.uebernommen)],
    ["An Einsatzstelle (4)", dt((_c = j.ts) == null ? void 0 : _c.vorort)],
    ["Erledigt", dt((_d = j.ts) == null ? void 0 : _d.erledigt)],
    ["Tätigkeit vor Ort", [r.beginn, r.ende].filter(Boolean).join(" – ")],
    ["Maßnahmen", (r.mass || []).join(", ")],
    ["Bemerkung", r.text],
    ["Hinweis der AFS", j.hint]
  ].filter(([, v]) => v));
  const photos = (await Promise.all((r.photos || []).map((id) => {
    var _a8;
    return (_a8 = hooks2.photo) == null ? void 0 : _a8.call(hooks2, id);
  }))).filter(Boolean);
  if (photos.length) {
    D.h(`Fotos (${photos.length})`);
    for (const p of photos) await D.image(p, 330);
  }
}
async function reportPdf(j) {
  const D = await makeDoc(`Kurzbericht ESt ${nr3(j.nr)}`);
  await reportPages(D, j);
  return D.finish();
}
async function listPdf(e = S.e) {
  const D = await makeDoc("Einsatzliste", { landscape: true });
  const js = jobsOf(e);
  D.p(`${js.length} Einsatzstellen · Stand ${fmtDateTime(Date.now())}`, { color: D.C.mut });
  D.table(JOB_COLS, js.map(jobRow));
  return D.finish();
}
async function totalPdf(e = S.e) {
  var _a7, _b2;
  const D = await makeDoc("Gesamtbericht Abschnittsführungsstelle", { landscape: true });
  const js = jobsOf(e), done2 = js.filter((j) => j.status === "erledigt"), units = unitsOf(e);
  const crew2 = units.reduce((a, u) => a + (+u.staerke || 0), 0);
  D.h("Lage");
  D.kv([
    ["Bezeichnung", e.title],
    ["Stichwort", e.stichwort],
    ["Bereich / Ort", e.ort],
    ["Beginn", dt(e.created)],
    ["Ende", dt(e.closed || ((_a7 = e.afsSign) == null ? void 0 : _a7.t) || Date.now())],
    ["Einsatzstellen", `${js.length} gesamt · ${done2.length} abgeschlossen · ${js.length - done2.length} offen`],
    ["Fahrzeuge", `${units.length}${crew2 ? ` · ${crew2} Einsatzkräfte` : ""}`]
  ], 150);
  D.h("Wetter im Verlauf");
  const wl = (e.wxlog || []).slice();
  if (!wl.length && ((_b2 = e.weather) == null ? void 0 : _b2.cur)) wl.push({ t: e.weather.obs || e.weather.t, ...e.weather.cur });
  if (wl.length) D.table(
    [{ t: "Zeit", w: 9 }, { t: "Wind", w: 12 }, { t: "Böen", w: 8 }, { t: "Temperatur", w: 9 }, { t: "Niederschlag", w: 10 }, { t: "Wetter", w: 18 }, { t: "Warnungen", w: 34 }],
    wl.map((w) => {
      var _a8;
      return [dt(w.t), `${dirName(w.wdir)} ${(_a8 = w.wspd) != null ? _a8 : "–"} km/h`, w.gust != null ? w.gust + " km/h" : "–", w.temp != null ? String(w.temp).replace(".", ",") + " °C" : "–", w.prec != null ? String(w.prec).replace(".", ",") + " mm" : "–", w.cond || "", (w.alerts || []).join("; ")];
    })
  );
  else D.p("Keine Wetterdaten aufgezeichnet.", { color: D.C.mut });
  D.h("Einsatzstellen (Zeiten)");
  D.table(JOB_COLS, js.map(jobRow));
  D.h("Fahrzeuge und Gruppenführer");
  D.table(
    [{ t: "Fahrzeug", w: 18 }, { t: "Typ", w: 9 }, { t: "Gruppenführer", w: 22 }, { t: "Stärke", w: 7 }, { t: "Gerät", w: 20 }, { t: "Einsatzstellen", w: 24 }],
    units.map((u) => [u.label, u.typ || "", [...u.gfs].join(", "), u.staerke ? String(u.staerke) : "", (u.tools || []).map((k) => TOOLS[k]).join(", "), js.filter((j) => j.vehName === u.label).map((j) => nr3(j.nr)).join(", ")])
  );
  const sg = e.afsSign;
  D.need(130);
  D.y -= 14;
  D.page.drawText(safe("Leiter Abschnittsführungsstelle"), { x: D.ML, y: D.y - 10, size: 10, font: D.B, color: D.C.navy });
  D.y -= 18;
  if (sg == null ? void 0 : sg.png) await D.image(sg.png, 70);
  else D.y -= 50;
  D.page.drawLine({ start: { x: D.ML, y: D.y }, end: { x: D.ML + 260, y: D.y }, thickness: 0.8, color: D.C.ink });
  D.page.drawText(safe(`${(sg == null ? void 0 : sg.name) || "Name"} · ${(sg == null ? void 0 : sg.t) ? fmtDateTime(sg.t) : "Datum, Uhrzeit"}`), { x: D.ML, y: D.y - 12, size: 9, font: D.R, color: D.C.mut });
  D.y -= 20;
  return D.finish();
}
function signDlg() {
  return new Promise((res) => {
    var _a7;
    const e = S.e, body = document.createElement("div");
    body.innerHTML = `<div class="form"><label>Name Leiter AFS<input class="input" name="n" value="${esc(((_a7 = e.afsSign) == null ? void 0 : _a7.name) || "")}" placeholder="Vor- und Nachname"></label>
      <div class="sig-wrap"><canvas class="sig-pad" width="900" height="260"></canvas><span class="sig-hint">Hier mit Finger oder Stift unterschreiben</span></div>
      <div class="row"><button class="btn small" type="button" data-clr>Löschen</button><span class="hint">Die Unterschrift wird nur im Gesamtbericht verwendet.</span></div></div>`;
    const cv = body.querySelector("canvas"), cx = cv.getContext("2d");
    let drawn = false, last2 = null;
    cx.lineWidth = 4;
    cx.lineCap = "round";
    cx.lineJoin = "round";
    cx.strokeStyle = "#0b1f44";
    const pt = (ev) => {
      const b = cv.getBoundingClientRect();
      return [(ev.clientX - b.left) * cv.width / b.width, (ev.clientY - b.top) * cv.height / b.height];
    };
    cv.addEventListener("pointerdown", (ev) => {
      ev.preventDefault();
      cv.setPointerCapture(ev.pointerId);
      last2 = pt(ev);
      drawn = true;
      body.querySelector(".sig-hint").style.display = "none";
    });
    cv.addEventListener("pointermove", (ev) => {
      if (!last2) return;
      ev.preventDefault();
      const p = pt(ev);
      cx.beginPath();
      cx.moveTo(...last2);
      cx.lineTo(...p);
      cx.stroke();
      last2 = p;
    });
    const up = () => {
      last2 = null;
    };
    cv.addEventListener("pointerup", up);
    cv.addEventListener("pointercancel", up);
    cv.style.touchAction = "none";
    body.querySelector("[data-clr]").onclick = () => {
      cx.clearRect(0, 0, cv.width, cv.height);
      drawn = false;
      body.querySelector(".sig-hint").style.display = "";
    };
    let ok2 = false;
    const sh = sheet({ title: "Gesamtbericht unterschreiben", body, buttons: [{ label: "Abbrechen" }, { label: "Unterschreiben und erstellen", cls: "primary", onClick: () => {
      const name = body.querySelector("[name=n]").value.trim();
      if (!name) {
        toast("Bitte den Namen des Leiters AFS eintragen", 3e3);
        return false;
      }
      if (!drawn) {
        toast("Bitte unterschreiben", 3e3);
        return false;
      }
      const sign = { name, png: cv.toDataURL("image/png"), t: Date.now() };
      if (S.e.closed) {
        S.e.afsSign = sign;
        saveEinsatz(S.e);
      } else commit((ev) => {
        ev.afsSign = sign;
        ev.log.push({ id: Math.random().toString(36).slice(2), t: sign.t, text: `Gesamtbericht AFS unterschrieben (${name})` });
      });
      ok2 = true;
    } }] });
    const close2 = sh.onClose;
    sh.onClose = () => {
      close2 == null ? void 0 : close2();
      res(ok2);
    };
  });
}
var fileBase = (e) => safeName(e.title || "AFS");
async function busy(label, fn) {
  toast(label + " …", 2500);
  try {
    return await fn();
  } catch (err) {
    toast("PDF nicht erstellt: " + err.message, 5e3);
  }
}
async function exportTotal() {
  if (!await signDlg()) return;
  await busy("Gesamtbericht wird erstellt", async () => shareOrDownload(await totalPdf(), fileBase(S.e) + "_Gesamtbericht.pdf"));
}
var exportList = () => busy("Einsatzliste wird erstellt", async () => shareOrDownload(await listPdf(), fileBase(S.e) + "_Einsatzliste.pdf"));
var exportReport = (j) => busy("Kurzbericht wird erstellt", async () => shareOrDownload(await reportPdf(j), `${fileBase(S.e)}_ESt_${nr3(j.nr)}_Kurzbericht.pdf`));
async function exportFolder() {
  const e = S.e;
  if (!e.afsSign && !await signDlg()) return;
  await busy("Berichtsmappe wird erstellt", async () => {
    const b = fileBase(e), files = [{ name: `${b}_Gesamtbericht.pdf`, blob: await totalPdf(e) }, { name: `${b}_Einsatzliste.pdf`, blob: await listPdf(e) }];
    if (hooks2.csv) files.push({ name: `${b}_Einsatzliste.csv`, blob: hooks2.csv(e) });
    for (const j of jobsOf(e).filter((x) => x.report)) files.push({ name: `Kurzberichte/ESt_${nr3(j.nr)}_${safeName(j.title || "").slice(0, 40)}.pdf`, blob: await reportPdf(j) });
    shareOrDownload(await zip(files), `${b}_Berichtsmappe.zip`);
  });
}
function logWeather(ev, wx) {
  var _a7, _b2;
  const c = wx == null ? void 0 : wx.cur;
  if (!(ev == null ? void 0 : ev.afs) || !c) return;
  ev.wxlog || (ev.wxlog = []);
  const last2 = ev.wxlog[ev.wxlog.length - 1], now = Date.now();
  const turn = last2 && c.wdir != null && last2.wdir != null ? Math.abs((c.wdir - last2.wdir + 540) % 360 - 180) : 0;
  if (last2 && now - last2.t < 30 * 6e4 && turn < 45 && Math.abs((c.wspd || 0) - (last2.wspd || 0)) < 15 && (wx.alerts || []).length === (last2.alerts || []).length) return;
  const h = (wx.hours || [])[0];
  ev.wxlog.push({ t: now, wdir: c.wdir, wspd: c.wspd, gust: c.gust, temp: c.temp, prec: (_b2 = (_a7 = c.prec) != null ? _a7 : h == null ? void 0 : h.prec) != null ? _b2 : null, cond: c.cond || "", alerts: (wx.alerts || []).map((a) => a.head || a.ev).filter(Boolean) });
}
var CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
var crc32 = (u8) => {
  let c = 4294967295;
  for (let i2 = 0; i2 < u8.length; i2++) c = CRC[(c ^ u8[i2]) & 255] ^ c >>> 8;
  return (c ^ 4294967295) >>> 0;
};
async function zip(files) {
  const parts = [], central = [];
  let off = 0;
  const d = /* @__PURE__ */ new Date(), tm = d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1, dd = d.getFullYear() - 1980 << 9 | d.getMonth() + 1 << 5 | d.getDate();
  for (const f of files) {
    const name = new TextEncoder().encode(f.name), data = new Uint8Array(await f.blob.arrayBuffer()), crc = crc32(data);
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 67324752, true);
    h.setUint16(4, 20, true);
    h.setUint16(6, 2048, true);
    h.setUint16(10, tm, true);
    h.setUint16(12, dd, true);
    h.setUint32(14, crc, true);
    h.setUint32(18, data.length, true);
    h.setUint32(22, data.length, true);
    h.setUint16(26, name.length, true);
    parts.push(h.buffer, name, data);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 33639248, true);
    c.setUint16(4, 20, true);
    c.setUint16(6, 20, true);
    c.setUint16(8, 2048, true);
    c.setUint16(12, tm, true);
    c.setUint16(14, dd, true);
    c.setUint32(16, crc, true);
    c.setUint32(20, data.length, true);
    c.setUint32(24, data.length, true);
    c.setUint16(28, name.length, true);
    c.setUint32(42, off, true);
    central.push(c.buffer, name);
    off += 30 + name.length + data.length;
  }
  const cs = central.reduce((s, b) => s + b.byteLength, 0), end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 101010256, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, cs, true);
  end.setUint32(16, off, true);
  return new Blob([...parts, ...central, end.buffer], { type: "application/zip" });
}

// js/config.js
var SB_DEFAULT = {
  url: "https://eyzmrlascnpiccwxgvrg.supabase.co",
  key: "sb_publishable_UGhinkG9pGptMAoYhgVR7w_P7RtOREC"
};

// js/sync.js
init_state();

// js/merge.js
function cyrb(str) {
  let h1 = 3735928559, h2 = 1103547991;
  for (let i2 = 0; i2 < str.length; i2++) {
    const c = str.charCodeAt(i2);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ h1 >>> 16, 2246822507) ^ Math.imul(h2 ^ h2 >>> 13, 3266489909);
  h2 = Math.imul(h2 ^ h2 >>> 16, 2246822507) ^ Math.imul(h1 ^ h1 >>> 13, 3266489909);
  return (h2 >>> 0).toString(36) + (h1 >>> 0).toString(36);
}
var H = (d) => cyrb(JSON.stringify(d));
var WHOLE = /* @__PURE__ */ new Set(["img", "fbg", "wx", "log"]);
var mergeable = (kind) => !WHOLE.has(kind);
var isList = (v) => Array.isArray(v) && v.every((x) => x && typeof x === "object" && x.id != null);
var mark = (v) => isList(v) ? { l: Object.fromEntries(v.map((x) => [x.id, H(x)])) } : H(v);
var same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function fieldMarks(data) {
  const out = {};
  for (const [k, v] of Object.entries(data || {})) if (v !== void 0) out[k] = mark(v);
  return out;
}
function merge(base2, local, remote) {
  var _a7;
  const data = { ...remote }, conflicts = [];
  for (const k of /* @__PURE__ */ new Set([...Object.keys(base2), ...Object.keys(local)])) {
    const l = local[k] === void 0 ? void 0 : mark(local[k]);
    const r = remote[k] === void 0 ? void 0 : mark(remote[k]);
    if (same(l, base2[k]) || same(l, r)) continue;
    if (same(r, base2[k])) {
      if (l === void 0) delete data[k];
      else data[k] = local[k];
      continue;
    }
    if ((l == null ? void 0 : l.l) && (r == null ? void 0 : r.l) && ((_a7 = base2[k]) == null ? void 0 : _a7.l)) data[k] = mergeList(base2[k].l, local[k], remote[k], () => conflicts.push(k));
    else conflicts.push(k);
  }
  return { data, conflicts: [...new Set(conflicts)] };
}
function mergeList(base2, local, remote, conflict) {
  const mine2 = new Map(local.map((x) => [x.id, x])), theirs = new Set(remote.map((x) => x.id)), out = [];
  for (const r of remote) {
    const l = mine2.get(r.id), b = base2[r.id], rh = H(r);
    if (!l) {
      if (b === void 0) out.push(r);
      else if (rh !== b) {
        out.push(r);
        conflict();
      }
      continue;
    }
    const lh = H(l);
    if (lh === rh || lh === b) out.push(r);
    else if (rh === b) out.push(l);
    else {
      out.push(r);
      conflict();
    }
  }
  for (const l of local) {
    if (theirs.has(l.id)) continue;
    if (base2[l.id] === void 0) out.push(l);
    else if (H(l) !== base2[l.id]) conflict();
  }
  return out;
}

// js/sync.js
init_util();

// js/e2e.js
init_state();
var b64 = (u8) => btoa(String.fromCharCode(...u8)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
var unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
var cache = { raw: null, key: null };
var hasKey = () => {
  var _a7;
  return !!((_a7 = prefs.unit) == null ? void 0 : _a7.ek);
};
async function key() {
  var _a7;
  const raw = (_a7 = prefs.unit) == null ? void 0 : _a7.ek;
  if (!raw) throw new Error("Kein Schlüssel für die Einheit – bitte über einen aktuellen Einladungslink neu beitreten");
  if (cache.raw !== raw) cache = { raw, key: await crypto.subtle.importKey("raw", unb64(raw), "AES-GCM", false, ["encrypt", "decrypt"]) };
  return cache.key;
}
var toB64 = (u8) => {
  let s = "";
  for (let i2 = 0; i2 < u8.length; i2 += 32768) s += String.fromCharCode(...u8.subarray(i2, i2 + 32768));
  return btoa(s);
};
var fromB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function seal(data) {
  if (data == null) return null;
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const c = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await key(), new TextEncoder().encode(JSON.stringify(data)));
  return { e2e: 1, iv: toB64(iv), c: toB64(new Uint8Array(c)) };
}
async function open(d) {
  if (!d || d.e2e !== 1) return d;
  const p = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB64(d.iv) }, await key(), fromB64(d.c));
  return JSON.parse(new TextDecoder().decode(p));
}
async function openRows(rows) {
  const out = [];
  let bad = 0;
  for (const r of rows || []) {
    if (r.ref || r.data == null) {
      out.push(r);
      continue;
    }
    try {
      out.push({ ...r, data: await open(r.data) });
    } catch (e) {
      bad++;
    }
  }
  return { rows: out, bad };
}
var accLogin = (name) => String(name || "").trim().toLowerCase().replace(/\s+/g, " ");
async function accKeys(name, pw) {
  const enc3 = new TextEncoder();
  const base2 = await crypto.subtle.importKey("raw", enc3.encode(String(pw)), "PBKDF2", false, ["deriveBits"]);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc3.encode("lagekarte-konto:" + accLogin(name)), iterations: 31e4 }, base2, 512));
  return { proof: b64(bits.subarray(0, 32)), key: await crypto.subtle.importKey("raw", bits.subarray(32, 64), "AES-GCM", false, ["encrypt", "decrypt"]) };
}
async function sealWith(k, data) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const c = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, k, new TextEncoder().encode(JSON.stringify(data)));
  return { iv: toB64(iv), c: toB64(new Uint8Array(c)) };
}
async function openWith(k, d) {
  const p = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB64(d.iv) }, k, fromB64(d.c));
  return JSON.parse(new TextDecoder().decode(p));
}
async function sealBytes(u8) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const c = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await key(), u8));
  const out = new Uint8Array(12 + c.length);
  out.set(iv);
  out.set(c, 12);
  return out;
}
async function openBytes(u8) {
  return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: u8.subarray(0, 12) }, await key(), u8.subarray(12)));
}

// js/sync.js
var BROADCAST_MAX = 12e4;
var sb = null;
var chan = null;
var room = null;
var unit = null;
var eid = null;
var hashes = {};
var timer = null;
var retry = null;
var peers = 0;
var state = "off";
var gen = 0;
var sending = /* @__PURE__ */ new Map();
var PAGE = 500;
var loadHashes = (id) => {
  try {
    return JSON.parse(localStorage.getItem("lk:sync:" + id)) || {};
  } catch (e) {
    return {};
  }
};
var saveHashes = () => {
  if (!eid || unsaved.has(eid)) return;
  try {
    localStorage.setItem("lk:sync:" + eid, JSON.stringify(hashes));
  } catch (e) {
    setState("err", FULL);
  }
};
var FULL = "Speicher voll – bitte alte Einsätze exportieren und löschen";
var entry = (kind, data, u, h = H(data)) => mergeable(kind) ? [h, u, fieldMarks(data)] : [h, u];
async function allRows(query2) {
  const out = [];
  for (; ; ) {
    const q = query2();
    if (out.length) q.gt("id", out[out.length - 1].id);
    const { data, error } = await q.order("id").limit(PAGE);
    if (error) return { data: null, error };
    out.push(...data);
    if (data.length < PAGE) return { data: out, error: null };
  }
}
var configured = () => {
  if (!(prefs.sb && prefs.sb.url && prefs.sb.key) && SB_DEFAULT.url && SB_DEFAULT.key) prefs.sb = { ...SB_DEFAULT };
  return !!(prefs.sb && prefs.sb.url && prefs.sb.key);
};
async function lib2() {
  var _a7;
  if ((_a7 = window.supabase) == null ? void 0 : _a7.createClient) return window.supabase;
  await new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = window.__lkLegacy ? "vendor/supabase/supabase.legacy.js" : "vendor/supabase/supabase.js";
    s.onload = res;
    s.onerror = rej;
    document.head.append(s);
  });
  return window.supabase;
}
var shared = null;
var authP = null;
function sbError(err) {
  const m = String((err == null ? void 0 : err.message) || err || "");
  if (/anonymous sign-ins are disabled/i.test(m)) return "Anonyme Anmeldungen sind in Supabase aus (Authentication › Sign In / Providers › „Allow anonymous sign-ins“ einschalten und speichern).";
  if (/invalid api key|no api key|apikey|jwt|401/i.test(m)) return "Der Key passt nicht – bitte den „publishable“ Key (sb_publishable_…) neu kopieren.";
  if (/load failed|failed to fetch|networkerror|network request failed|content security/i.test(m) || !m)
    return navigator.onLine === false ? "Keine Internetverbindung." : "Supabase nicht erreichbar – bitte die Project URL prüfen (Form https://xxxx.supabase.co).";
  if (/permissions to (read|write)|unauthorized/i.test(m)) return "Keine Berechtigung für den Live-Kanal – das SQL der App im Supabase SQL Editor erneut ausführen (Verwaltung › Technik).";
  if (/rate limit|too many/i.test(m)) return "Zu viele Anmeldungen in kurzer Zeit – bitte in einer Stunde erneut versuchen.";
  return m;
}
function normUrl(v) {
  var _a7, _b2, _c;
  v = String(v || "").trim();
  const ref = ((_a7 = v.match(/dashboard\/project\/([a-z0-9]{15,30})/i)) == null ? void 0 : _a7[1]) || ((_b2 = v.match(/^https?:\/\/([a-z0-9]{15,30})\.supabase\.co/i)) == null ? void 0 : _b2[1]) || ((_c = v.match(/^([a-z0-9]{15,30})$/i)) == null ? void 0 : _c[1]);
  return ref ? `https://${ref.toLowerCase()}.supabase.co` : null;
}
function parseSetup(text) {
  const m = String(text || "").match(/[#&?]sb=([^&\s]+)/);
  if (!m) return null;
  try {
    const [u, key3] = atob(decodeURIComponent(m[1])).split("|");
    const url = normUrl(u);
    return url && key3 ? { url, key: key3 } : null;
  } catch (e) {
    return null;
  }
}
async function api() {
  await lib2();
  const cfg2 = prefs.sb.url + "|" + prefs.sb.key;
  if (!shared || shared._cfg !== cfg2) {
    shared = window.supabase.createClient(prefs.sb.url, prefs.sb.key, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: "lk-auth" },
      realtime: { params: { eventsPerSecond: 10 } }
    });
    shared._cfg = cfg2;
    authP = null;
  }
  if (!authP) authP = (async () => {
    var _a7;
    let s = (_a7 = (await shared.auth.getSession()).data) == null ? void 0 : _a7.session;
    if (!s) {
      const r = await shared.auth.signInAnonymously();
      if (r.error) throw r.error;
      s = r.data.session;
    }
    try {
      await shared.realtime.setAuth(s.access_token);
    } catch (e) {
    }
    shared.auth.onAuthStateChange((_e, ss) => {
      if (ss) try {
        shared.realtime.setAuth(ss.access_token);
      } catch (e) {
      }
    });
    return s.user.id;
  })().catch((e) => {
    authP = null;
    throw e;
  });
  shared._uid = await authP;
  return shared;
}
function dropChannel(c) {
  var _a7;
  if (!c) return;
  try {
    c.unsubscribe().catch(() => {
    });
  } catch (e) {
  }
  try {
    c.teardown();
  } catch (e) {
  }
  try {
    if ((_a7 = shared == null ? void 0 : shared.realtime) == null ? void 0 : _a7.channels) shared.realtime.channels = shared.realtime.channels.filter((x) => x !== c);
  } catch (e) {
  }
}
function newRoom() {
  const a = "abcdefghjkmnpqrstuvwxyz23456789", b = crypto.getRandomValues(new Uint8Array(24));
  return [...b].map((x) => a[x % a.length]).join("").replace(/(.{6})(?=.)/g, "$1-");
}
function items(e) {
  const m = /* @__PURE__ */ new Map();
  m.set("meta", { kind: "meta", data: { title: e.title, ort: e.ort || "", stichwort: e.stichwort || "", created: e.created, base: e.map.base, floors: e.floors.map((f) => f.id), north: e.north || 0, objPlan: e.objPlan || null, level: e.level || "gross", ziel: e.ziel || null, afs: !!e.afs, ...e.ueb ? { ueb: e.ueb } : {}, ...e.closed ? { closed: e.closed } : {}, ...e.auf ? { auf: e.auf } : {} } });
  for (const j of e.jobs || []) m.set("j:" + j.id, { kind: "job", data: j });
  for (const f of e.forces || []) m.set("k:" + f.id, { kind: "force", data: f });
  for (const s of e.sections || []) m.set("s:" + s.id, { kind: "section", data: s });
  if (e.el && Object.keys(e.el).length) m.set("el", { kind: "el", data: e.el });
  if (e.weather) m.set("wx", { kind: "wx", data: e.weather });
  for (const o of e.map.objects) m.set("o:" + o.id, { kind: "obj", data: o });
  for (const l of e.log) m.set("l:" + l.id, { kind: "log", data: l });
  for (const f of e.floors) m.set("f:" + f.id, { kind: "floor", data: f });
  if (e.map.image) m.set("img", { kind: "img", data: e.map.image });
  for (const [fid, bg] of Object.entries(e.floorBg || {})) m.set("fb:" + fid, { kind: "fbg", data: bg });
  return m;
}
function put(arr, id, r) {
  const i2 = arr.findIndex((x) => x.id === id);
  if (r.deleted) {
    if (i2 >= 0) arr.splice(i2, 1);
  } else if (i2 >= 0) arr[i2] = r.data;
  else arr.push(r.data);
}
function applyRow(e, r) {
  const c = r.id.indexOf(":"), p = c < 0 ? r.id : r.id.slice(0, c), id = c < 0 ? null : r.id.slice(c + 1);
  if (p === "meta" && !r.deleted) {
    const d = r.data;
    Object.assign(e, { title: d.title, ort: d.ort, stichwort: d.stichwort, created: d.created });
    e.map.base = d.base || e.map.base;
    e._order = d.floors;
    if (d.north != null) e.north = d.north;
    if (d.objPlan !== void 0) e.objPlan = d.objPlan;
    if (d.level) e.level = d.level;
    if (d.ziel) e.ziel = d.ziel;
    if (d.afs) e.afs = true;
    if (d.ueb) e.ueb = d.ueb;
    if (d.auf > (e.auf || 0)) e.auf = d.auf;
    const zu = Math.max(e.closed || 0, d.closed || 0);
    if (zu > (e.auf || 0)) e.closed = zu;
    else delete e.closed;
  } else if (p === "o") put(e.map.objects, id, r);
  else if (p === "l") put(e.log, id, r);
  else if (p === "f") put(e.floors, id, r);
  else if (p === "k") put(e.forces || (e.forces = []), id, r);
  else if (p === "j") put(e.jobs || (e.jobs = []), id, r);
  else if (p === "s") put(e.sections || (e.sections = []), id, r);
  else if (p === "el") e.el = r.deleted ? {} : r.data;
  else if (p === "wx") {
    if (r.deleted) delete e.weather;
    else {
      e.weather = r.data;
      logWeather(e, r.data);
    }
  } else if (p === "fb") {
    e.floorBg || (e.floorBg = {});
    if (r.deleted) delete e.floorBg[id];
    else e.floorBg[id] = r.data;
  } else if (p === "img") {
    if (r.deleted) delete e.map.image;
    else e.map.image = r.data;
  }
}
function finish(e) {
  const o = e._order;
  delete e._order;
  if (o) e.floors.sort((a, b) => (o.indexOf(a.id) + 1 || 999) - (o.indexOf(b.id) + 1 || 999));
  if (!e.floors.length) e.floors.push(blankFloor("EG"));
}
async function connect(e) {
  var _a7;
  disconnect();
  if (!((_a7 = e == null ? void 0 : e.sync) == null ? void 0 : _a7.room) || !e.sync.unit || !configured()) return setState("off");
  eid = e.id;
  room = e.sync.room;
  unit = e.sync.unit;
  hashes = loadHashes(eid);
  setState("busy");
  const g = gen;
  let c;
  try {
    c = await api();
  } catch (err) {
    if (g === gen) setState("err", sbError(err));
    return;
  }
  if (g !== gen) return;
  sb = c;
  chan = sb.channel(`lk:${unit}:${room}`, { config: { private: true, broadcast: { self: false }, presence: { key: uid() } } });
  chan.on("broadcast", { event: "rows" }, ({ payload }) => {
    if (g === gen) receiveSealed(payload.rows);
  });
  chan.on("broadcast", { event: "doku" }, () => {
    if (g === gen) window.dispatchEvent(new Event("lk:doku"));
  });
  chan.on("presence", { event: "sync" }, () => {
    peers = Object.keys(chan.presenceState()).length;
    badge();
  });
  const ch = chan;
  let first = true;
  chan.subscribe((st) => {
    if (st !== "SUBSCRIBED" || ch !== chan) return;
    chan.track({ t: Date.now() }).catch(() => {
    });
    if (first) first = false;
    else catchUp();
  });
  if (await pull()) await push();
}
var checking = false;
var dokuHint = (r) => {
  if (chan && room === r) chan.send({ type: "broadcast", event: "doku", payload: {} }).catch(() => {
  });
};
async function catchUp() {
  if (!sb || !S.e || S.e.id !== eid || checking) return;
  checking = true;
  const g = gen, c = sb, rm = room;
  try {
    const { data, error } = await allRows(() => c.from("lk_items").select("id,u").eq("room", rm));
    if (error || g !== gen) return;
    const ids = data.filter((r) => !hashes[r.id] || hashes[r.id][1] !== r.u).map((r) => r.id);
    for (let i2 = 0; i2 < ids.length; i2 += 80) if (!await pull(ids.slice(i2, i2 + 80))) return;
    await push();
  } finally {
    checking = false;
  }
}
setInterval(() => {
  if (document.visibilityState === "visible") catchUp();
}, 3e4);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") catchUp();
});
function disconnect() {
  gen++;
  sending = /* @__PURE__ */ new Map();
  clearTimeout(timer);
  clearTimeout(retry);
  dropChannel(chan);
  sb = chan = room = unit = eid = null;
  peers = 0;
  setState("off");
}
async function pull(ids) {
  if (!sb) return false;
  const g = gen, c = sb, rm = room;
  const { data, error } = await allRows(() => {
    const q = c.from("lk_items").select("id,kind,data,u,deleted").eq("room", rm);
    return ids ? q.in("id", ids) : q;
  });
  if (g !== gen) return false;
  if (error) {
    setState("err", error.message);
    scheduleRetry();
    return false;
  }
  return receiveSealed(data, true);
}
async function receiveSealed(rows, fromDb = false) {
  const g = gen;
  const { rows: plain, bad } = await openRows(rows);
  if (g !== gen) return false;
  if (bad) setState("err", "Daten nicht lesbar – Schlüssel der Einheit passt nicht");
  receive(plain, fromDb);
  return true;
}
function receive(rows, fromDb = false) {
  if (!S.e || S.e.id !== eid || !(rows == null ? void 0 : rows.length)) return;
  const refs = [];
  let changed2 = false, merged = false;
  const war = S.e.closed;
  const applied = [], lost = [], local = items(S.e);
  for (const r of rows) {
    if (r.ref && !fromDb) {
      if (!hashes[r.id] || hashes[r.id][1] < r.u) refs.push(r.id);
      continue;
    }
    const k = hashes[r.id];
    if (k && (fromDb ? k[1] === r.u : k[1] >= r.u)) continue;
    if (sending.get(r.id) === r.u) continue;
    let row = r;
    const mine2 = local.get(r.id);
    if (mine2 && k && k[0] !== "x" && H(mine2.data) !== k[0] && (r.deleted || H(mine2.data) !== H(r.data))) {
      if (!r.deleted && k[2] && mergeable(mine2.kind)) {
        const m = merge(k[2], mine2.data, r.data);
        row = { ...r, data: m.data };
        merged = true;
        if (m.conflicts.length) lost.push([mine2, m.conflicts]);
      } else lost.push([mine2, null]);
    }
    applyRow(S.e, row);
    applied.push(row);
    hashes[r.id] = r.deleted ? ["x", r.u] : entry(r.kind, r.data, r.u);
    changed2 = true;
  }
  if (applied.length) {
    const rebase = (list) => list.slice(-30).map((str) => {
      const x = JSON.parse(str);
      for (const r of applied) applyRow(x, r);
      finish(x);
      return JSON.stringify(x);
    });
    S.undo = rebase(S.undo);
    S.redo = rebase(S.redo);
  }
  if (refs.length) pull(refs);
  if (!changed2) return;
  finish(S.e);
  logNeu();
  try {
    saveEinsatz(S.e, true);
    saveHashes();
  } catch (e) {
    setState("err", FULL);
    toast(FULL, 8e3);
  }
  emit();
  if (!!S.e.closed !== !!war) {
    S.undo = [];
    S.redo = [];
    lateHint.delete(eid);
  }
  if (war && !S.e.closed) toast("Der Einsatz wurde wieder geöffnet und kann bearbeitet werden.", 6e3);
  if (S.e.closed && !war) toast("Der Einsatz wurde abgeschlossen. Er kann nur noch angesehen werden.", 6e3);
  if (lost.length) lostHint(lost);
  if (merged) schedule();
}
var FIELD_NAMES = {
  name: "Name",
  status: "Status",
  auftrag: "Auftrag",
  funk: "Funk",
  sec: "Abschnitt",
  staerke: "Stärke",
  pa: "PA",
  leiter: "Leiter",
  walls: "Wände",
  openings: "Türen/Fenster",
  items: "Zeichen",
  title: "Titel",
  ort: "Ort",
  label: "Beschriftung",
  text: "Text"
};
function lostHint(list) {
  const parts = list.map(([it, fields]) => {
    var _a7, _b2, _c;
    const f = fields == null ? void 0 : fields.map((x) => FIELD_NAMES[x]).filter(Boolean);
    if (fields && !f.length) return "";
    const what = ((_a7 = it.data) == null ? void 0 : _a7.name) || ((_b2 = it.data) == null ? void 0 : _b2.label) || ((_c = it.data) == null ? void 0 : _c.title) || { el: "Einsatzleitung", meta: "Einsatzdaten", job: "Auftrag" }[it.kind] || "Eintrag";
    return what + (f ? ` (${f.join(", ")})` : "");
  }).filter(Boolean);
  if (parts.length) toast(`Gleichzeitig auf einem anderen Tablet geändert, dessen Stand gilt: ${parts.slice(0, 3).join(", ")}${parts.length > 3 ? " …" : ""} – bitte prüfen`, 9e3);
}
function schedule() {
  if (!sb) return;
  clearTimeout(timer);
  timer = setTimeout(() => push(), 500);
  setState("busy");
}
async function flushed(ms = 5e3) {
  for (const t = Date.now(); state === "busy" && Date.now() - t < ms; ) await new Promise((r) => setTimeout(r, 100));
}
var sealed = () => {
  var _a7, _b2;
  return !!(S.e.closed && ((_b2 = (_a7 = hashes.meta) == null ? void 0 : _a7[2]) == null ? void 0 : _b2.closed));
};
var lateHint = /* @__PURE__ */ new Set();
async function push(checked = false) {
  var _a7;
  if (!sb || !S.e || S.e.id !== eid) return;
  const g = gen, c = sb, its = items(S.e), rows = [], now = Date.now();
  for (const [k, v] of its) {
    const h = H(v.data);
    if (!hashes[k] || hashes[k][0] !== h) rows.push({ unit, room, id: k, kind: v.kind, data: v.data, u: now, deleted: false, _e: entry(v.kind, v.data, now, h) });
    else if (!hashes[k][2] && mergeable(v.kind)) hashes[k][2] = fieldMarks(v.data);
  }
  for (const k of Object.keys(hashes)) if (!its.has(k) && hashes[k][0] !== "x") rows.push({ unit, room, id: k, kind: "del", data: null, u: now, deleted: true, _e: ["x", now] });
  if (!rows.length) return setState("ok");
  if (sealed()) {
    if (rows.some((r) => r.kind !== "wx") && !lateHint.has(eid)) {
      lateHint.add(eid);
      toast("Der Einsatz war schon abgeschlossen. Was noch nicht übertragen war, steht nur auf diesem Tablet.", 9e3);
    }
    return setState("ok");
  }
  if (!checked) {
    const { data, error: error2 } = await c.from("lk_items").select("id,u").eq("room", room).eq("id", "meta");
    if (g !== gen) return;
    if (error2) {
      setState(navigator.onLine === false ? "offline" : "err", error2.message);
      scheduleRetry();
      return;
    }
    if (S.e.closed && !data.length && hashes.meta) return setState("ok");
    if (data[0] && data[0].u !== ((_a7 = hashes.meta) == null ? void 0 : _a7[1]) && !await pull(["meta"])) return;
    return g === gen ? push(true) : void 0;
  }
  let enc3;
  try {
    enc3 = await Promise.all(rows.map(async ({ _e, ...r }) => ({ ...r, data: await seal(r.data) })));
  } catch (err) {
    if (g === gen) setState("err", err.message);
    return;
  }
  if (g !== gen) return;
  for (const r of rows) sending.set(r.id, now);
  const { error } = await c.from("lk_items").upsert(enc3);
  if (g !== gen) return;
  for (const r of rows) if (sending.get(r.id) === now) sending.delete(r.id);
  if (error) {
    setState(navigator.onLine === false ? "offline" : "err", error.message);
    scheduleRetry();
    return;
  }
  for (const r of rows) hashes[r.id] = r._e;
  saveHashes();
  const live = enc3.map(({ room: _r, unit: _u, ...r }) => JSON.stringify(r.data || "").length > BROADCAST_MAX ? { id: r.id, u: r.u, ref: true } : r);
  for (let i2 = 0; i2 < live.length; i2 += 20) chan == null ? void 0 : chan.send({ type: "broadcast", event: "rows", payload: { rows: live.slice(i2, i2 + 20) } }).catch(() => {
  });
  setState("ok");
}
function scheduleRetry() {
  clearTimeout(retry);
  retry = setTimeout(() => {
    pull().then((ok2) => ok2 && push());
  }, 15e3);
}
window.addEventListener("online", () => {
  if (sb) catchUp();
});
hooks.afterPersist = schedule;
var stateMsg = "";
function setState(s, msg = "") {
  state = s;
  stateMsg = msg;
  badge();
}
function badge() {
  const b = $("#syncBadge");
  if (!b) return;
  b.hidden = state === "off";
  b.dataset.state = state;
  b.innerHTML = `<span class="sdot"></span>${peers > 1 ? peers : ""}`;
  b.title = { ok: "Synchronisiert", busy: "Wird übertragen…", err: "Fehler: " + stateMsg, offline: "Offline – wird nachgeholt" }[state] || "";
}
async function join(code, unitId3, openFn) {
  var _a7;
  const { listEinsaetze: listEinsaetze2, loadEinsatz: loadEinsatz2 } = await Promise.resolve().then(() => (init_state(), state_exports));
  for (const x of listEinsaetze2()) {
    const ex = loadEinsatz2(x.id);
    if (((_a7 = ex == null ? void 0 : ex.sync) == null ? void 0 : _a7.room) === code) return openFn(ex.id);
  }
  let c;
  try {
    c = await api();
  } catch (err) {
    return toast("Anmeldung fehlgeschlagen: " + sbError(err), 7e3);
  }
  const { data, error } = await allRows(() => c.from("lk_items").select("id,kind,data,u,deleted").eq("room", code));
  if (error) return toast("Fehler: " + error.message, 5e3);
  if (!data.length) return toast("Einsatz noch nicht verfügbar – bitte gleich erneut versuchen", 4e3);
  const { rows: plain, bad } = await openRows(data);
  if (bad || !plain.length) return toast("Einsatzdaten nicht lesbar – bitte über einen aktuellen Einladungslink neu beitreten", 6e3);
  const e = {
    v: 1,
    id: uid(),
    title: "Einsatz",
    ort: "",
    stichwort: "",
    created: Date.now(),
    updated: Date.now(),
    map: { center: null, zoom: null, base: "hybrid", objects: [] },
    log: [],
    floors: [],
    sync: { room: code, unit: unitId3 }
  };
  const hs = {};
  for (const r of plain) {
    applyRow(e, r);
    hs[r.id] = r.deleted ? ["x", r.u] : entry(r.kind, r.data, r.u);
  }
  finish(e);
  saveEinsatz(e);
  localStorage.setItem("lk:sync:" + e.id, JSON.stringify(hs));
  openFn(e.id);
}

// js/afs.js
var STATUS = {
  offen: { name: "offen", c: "#c8102e" },
  zugewiesen: { name: "zugewiesen", c: "#f5a623" },
  uebernommen: { name: "übernommen", c: "#0a84ff" },
  vorort: { name: "an Einsatzstelle", c: "#5b21b6" },
  erledigt: { name: "erledigt", c: "#34c759" }
};
var FMS = {
  1: { name: "Einsatzbereit Funk", c: "#f5c400", tc: "#7a5d00", on: "#1b1b1b" },
  2: { name: "Auf Wache", c: "#2e9e4f" },
  3: { name: "Einsatz übernommen", c: "#f08c00" },
  4: { name: "Einsatzstelle an", c: "#c8102e" },
  5: { name: "Sprechwunsch", c: "#0a84ff" },
  6: { name: "Außer Dienst", c: "#5f6368" }
};
var TOOLS2 = { ms: "Motorsäge", ws: "Wassersauger", tp: "Tauchpumpe" };
var toolTags = (t = []) => t.filter((k) => TOOLS2[k]).map((k) => `<span class="tool-tag">${TOOLS2[k]}</span>`).join("");
var fmsTag = (n, sm = "") => FMS[n] ? `<span class="fms-tag ${sm}" style="--c:${FMS[n].c};--on:${FMS[n].on || "#fff"}"><b>${n}</b>${FMS[n].name}</span>` : "";
var PRIO2 = { 1: { name: "Sofort", c: "#c8102e" }, 2: { name: "Dringend", c: "#f08c00" }, 3: { name: "Normal", c: "#2e9e4f" } };
var prioOf2 = (j) => (j == null ? void 0 : j.prio) === "dringend" ? 2 : PRIO2[+(j == null ? void 0 : j.prio)] ? +j.prio : 3;
var prioTag = (j) => {
  const p = prioOf2(j);
  return `<span class="prio-tag p${p}" style="--pc:${PRIO2[p].c}">${PRIO2[p].name}</span>`;
};
var MASS = [
  "Erkundung ohne Befund",
  "Baum/Äste beseitigt",
  "Wasser abgepumpt",
  "Keller ausgepumpt",
  "Sandsäcke verbaut",
  "Straße gesperrt",
  "Verkehrsabsicherung",
  "Dach/Gebäude gesichert",
  "Gefahrenstelle abgesperrt",
  "Ölspur abgestreut",
  "Personen betreut",
  "Übergabe an Bauhof/Gemeinde",
  "Nachforderung nötig"
];
var GPS_MOVE = 50;
var GPS_MAX = 6e4;
var nr32 = (n) => String(n).padStart(3, "0");
var hhmm = (t) => t ? fmtTime(t) : "–";
var XR = (room4) => room4 + ":x";
var dbP = null;
function db() {
  return dbP || (dbP = new Promise((res, rej) => {
    const r = indexedDB.open("lagekarte-afs", 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore("p");
      r.result.createObjectStore("out");
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  }));
}
async function idb(store2, mode, fn) {
  const d = await db();
  return new Promise((res, rej) => {
    const tx4 = d.transaction(store2, mode), st = tx4.objectStore(store2);
    const r = fn(st);
    tx4.oncomplete = () => res(r == null ? void 0 : r.result);
    tx4.onerror = () => rej(tx4.error);
  });
}
var idbGet = (s, k) => idb(s, "readonly", (st) => st.get(k));
var idbPut = (s, k, v) => idb(s, "readwrite", (st) => st.put(v, k));
var idbDel = (s, k) => idb(s, "readwrite", (st) => st.delete(k));
var idbAll = (s) => idb(s, "readonly", (st) => st.getAll());
var photo = (id) => idbGet("p", id).catch(() => null);
var sb2 = null;
async function client() {
  return sb2 || (sb2 = await api());
}
function chan2(topic) {
  return sb2.channel(topic, { config: { private: true, broadcast: { self: false } } });
}
async function notify(topic, payload) {
  const c = chan2(topic);
  try {
    const r = await c.httpSend("m", payload);
    if (r && r.success === false) throw new Error(r.error);
  } catch (e) {
    try {
      await c.send({ type: "broadcast", event: "m", payload });
    } catch (e2) {
    }
  } finally {
    try {
      sb2.removeChannel(c);
    } catch (e) {
    }
  }
}
async function putRows(room4, rows) {
  const sealed2 = [];
  for (const r of rows) sealed2.push({ unit: prefs.unit.id, room: room4, id: r.id, kind: "afs", data: await seal(r.data), u: Date.now(), deleted: false });
  const { error } = await sb2.from("lk_items").upsert(sealed2);
  if (error) throw error;
}
async function getRows(room4, q = (x) => x) {
  const { data, error } = await allRows(() => q(sb2.from("lk_items").select("id,data,u,deleted").eq("room", room4)));
  if (error) throw error;
  const out = [];
  for (const r of data || []) {
    if (r.deleted) continue;
    try {
      out.push({ id: r.id, u: r.u, data: await open(r.data) });
    } catch (e) {
    }
  }
  return out;
}
var A = null;
var hooks3 = { isHost: () => false, readFax: null, approve: null, pending: () => 0 };
initAfsPdf({ vehicles: () => vehicles(), photo: (id) => photo(id), csv: (e) => csvBlob(e) });
function initAfs(h) {
  hooks3 = { ...hooks3, ...h };
}
var redraw = () => window.dispatchEvent(new Event("lk:afs"));
var fmsOf = (v) => FMS[v == null ? void 0 : v.fms] && +v.fms !== 5 ? +v.fms : 1;
var swOn = (v) => !!((v == null ? void 0 : v.sw) && !((A == null ? void 0 : A.q.get(v.uid)) >= v.sw));
var dispFms = (v) => swOn(v) ? 5 : fmsOf(v);
var vehicles = () => A ? [...A.veh.values()].sort((a, b) => dispFms(a) - dispFms(b) || String(a.label).localeCompare(String(b.label), "de")) : [];
var vehOf = (vuid) => (A == null ? void 0 : A.veh.get(vuid)) || null;
var canTake = (v) => fmsOf(v) <= 2;
var lacks = (v, tools = []) => tools.filter((k) => !(v.tools || []).includes(k));
var vehOpts = (vs, j, tools = j.tools || []) => vs.filter((v) => v.uid === j.veh || canTake(v) && !lacks(v, tools).length).map((v) => `<option value="${esc(v.uid)}" ${v.uid === j.veh ? "selected" : ""}>${dispFms(v)} · ${esc(v.label)}${v.typ ? " · " + esc(v.typ) : ""}${busy2(v.uid, j.id) ? " (hat Auftrag)" : ""}</option>`).join("");
var hidden = (vs, j, tools = j.tools || []) => {
  const n = vs.filter((v) => v.uid !== j.veh && !(canTake(v) && !lacks(v, tools).length)).length;
  return n ? `${n} Fahrzeug${n > 1 ? "e" : ""} ausgeblendet (Status 3–6${tools.length ? " oder Werkzeug fehlt" : ""})` : "";
};
async function startAfs(e) {
  var _a7;
  stopAfs();
  if (!(e == null ? void 0 : e.afs) || e.closed || !((_a7 = e.sync) == null ? void 0 : _a7.room)) return;
  const room4 = e.sync.room;
  A = { room: room4, veh: /* @__PURE__ */ new Map(), q: /* @__PURE__ */ new Map(), sw: /* @__PURE__ */ new Map(), lastU: 0, timer: null };
  try {
    await client();
  } catch (e2) {
    return;
  }
  if (!A || A.room !== room4) return;
  A.chIn = chan2(`lk:${room4}:in`).on("broadcast", { event: "m" }, () => pullAfs()).subscribe();
  A.chGps = chan2(`lk:${room4}:gps`).on("broadcast", { event: "m" }, ({ payload }) => onPos(payload)).subscribe();
  A.timer = setInterval(pullAfs, 3e4);
  await pullAfs(true);
}
function stopAfs() {
  if (!A) return;
  for (const sh of A.sw.values()) try {
    sh.close();
  } catch (e) {
  }
  clearInterval(A.timer);
  for (const c of [A.chIn, A.chGps]) try {
    sb2 == null ? void 0 : sb2.removeChannel(c);
  } catch (e) {
  }
  A = null;
  redraw();
}
async function onPos(p) {
  if (!A) return;
  try {
    const d = await open(p.d);
    const v = A.veh.get(d.uid);
    if (!v) return;
    v.pos = { ll: d.ll, acc: d.acc, t: d.t };
    redraw();
  } catch (e) {
  }
}
var pulling = false;
async function pullAfs(full = false) {
  var _a7, _b2;
  if (!A || pulling) return;
  pulling = true;
  try {
    const room4 = A.room;
    const rows = await getRows(XR(room4), (q) => (full ? q : q.gt("u", A.lastU - 5e3)).not("id", "like", "p:%"));
    if (!A || A.room !== room4) return;
    const vRows = full ? rows.filter((r) => r.id.startsWith("v:")) : await getRows(XR(room4), (q) => q.like("id", "v:%"));
    const seen2 = /* @__PURE__ */ new Set(), chg = [];
    for (const r of rows) if (r.id.startsWith("q:")) A.q.set(r.id.slice(2), r.data.t);
    for (const r of vRows) {
      const old = A.veh.get(r.data.uid);
      if (r.data.sw && r.data.sw !== (old == null ? void 0 : old.sw) && !(A.q.get(r.data.uid) >= r.data.sw)) chg.push({ t: r.data.sw, text: `${r.data.label}: Status 5 – Sprechwunsch` });
      if (old && r.data.fms && old.fms !== r.data.fms) chg.push({ t: r.data.fmsT || Date.now(), text: `${r.data.label}: Status ${r.data.fms} – ${((_a7 = FMS[r.data.fms]) == null ? void 0 : _a7.name) || ""}` });
      seen2.add(r.data.uid);
      A.veh.set(r.data.uid, { ...r.data, pos: (old == null ? void 0 : old.pos) || null });
    }
    if (chg.length && hooks3.isHost() && ((_b2 = S.e) == null ? void 0 : _b2.afs)) commit((e) => {
      for (const c of chg) e.log.push({ id: uid(), ...c });
    });
    for (const id of [...A.veh.keys()]) if (!seen2.has(id)) A.veh.delete(id);
    swPopups();
    for (const r of rows) A.lastU = Math.max(A.lastU, r.u);
    ingest(rows);
    ensureForces();
    redraw();
  } catch (e) {
  } finally {
    pulling = false;
  }
}
function swPopups() {
  var _a7;
  if (!A) return;
  for (const [id, sh] of A.sw) if (!swOn(A.veh.get(id))) {
    A.sw.delete(id);
    try {
      sh.close();
    } catch (e) {
    }
  }
  for (const v of A.veh.values()) {
    if (!swOn(v) || A.sw.has(v.uid)) continue;
    const j = (((_a7 = S.e) == null ? void 0 : _a7.jobs) || []).find((x) => x.veh === v.uid && ["zugewiesen", "uebernommen", "vorort"].includes(x.status));
    const sh = sheet({
      title: "Sprechwunsch",
      body: `<div class="sw-pop"><span class="fms-tag" style="--c:${FMS[5].c}"><b>5</b>Sprechwunsch</span>
        <div class="sw-name">${esc(v.label)}</div><div class="hint">${esc([v.typ, v.gf ? "GF " + v.gf : ""].filter(Boolean).join(" · "))}</div>
        <div>seit ${fmtTime(v.sw)} · Status dahinter: ${fmsOf(v)} ${FMS[fmsOf(v)].name}${j ? ` · ESt ${nr32(j.nr)} ${esc(j.title || "")}` : ""}</div>
        <div class="hint">Fahrzeug über Funk ansprechen, dann quittieren.</div></div>`,
      buttons: [{ label: "Später" }, { label: "Quittieren", cls: "primary", onClick: () => {
        quitSw(v);
      } }]
    });
    sh.el.classList.add("sw-alert");
    A.sw.set(v.uid, sh);
    const close2 = sh.onClose;
    sh.onClose = () => {
      if ((A == null ? void 0 : A.sw.get(v.uid)) === sh && !swOn(A.veh.get(v.uid))) A.sw.delete(v.uid);
      close2 == null ? void 0 : close2();
    };
  }
}
async function quitSw(v) {
  if (!A) return;
  const t = Date.now();
  A.q.set(v.uid, t);
  try {
    await putRows(XR(A.room), [{ id: "q:" + v.uid, data: { uid: v.uid, t } }]);
    notify(`lk:${A.room}:x`, { type: "q", uid: v.uid });
  } catch (err) {
    toast("Quittung nicht gesendet: " + err.message, 4e3);
  }
  if (hooks3.isHost()) commit((e) => {
    e.log.push({ id: uid(), t, text: `${v.label}: Sprechwunsch quittiert` });
  });
  redraw();
}
function ingest(rows) {
  var _a7;
  const e = S.e;
  if (!(e == null ? void 0 : e.afs)) return;
  const changes = [];
  for (const r of rows) {
    const [p, id] = [r.id.slice(0, r.id.indexOf(":")), r.id.slice(r.id.indexOf(":") + 1)];
    const j = (e.jobs || []).find((x) => x.id === id);
    if (!j) continue;
    if (p === "st" && (((_a7 = j.ts) == null ? void 0 : _a7[r.data.status]) || 0) < r.data.t && j.veh === r.data.uid) changes.push(["st", j.id, r.data]);
    if (p === "r" && (!j.report || j.report.t < r.data.t)) changes.push(["r", j.id, r.data]);
  }
  if (!changes.length) return;
  const host = hooks3.isHost();
  commit((e2) => {
    var _a8, _b2;
    for (const [k, id, d] of changes) {
      const j = e2.jobs.find((x) => x.id === id);
      if (!j) continue;
      j.ts || (j.ts = {});
      if (k === "st") {
        j.ts[d.status] = d.t;
        for (const [k2, t] of Object.entries(d.ts || {})) if (STATUS[k2] && !j.ts[k2]) j.ts[k2] = t;
        if (ORDER.indexOf(d.status) > ORDER.indexOf(j.status)) j.status = d.status;
        if (host) e2.log.push({ id: uid(), t: d.t, text: `ESt ${nr32(j.nr)}: ${j.vehName || "Fahrzeug"} – ${STATUS[d.status].name}` });
      } else {
        j.report = d;
        j.status = "erledigt";
        (_a8 = j.ts).erledigt || (_a8.erledigt = d.t);
        if (host) e2.log.push({ id: uid(), t: d.t, text: `ESt ${nr32(j.nr)} erledigt – Kurzbericht von ${j.vehName || "Fahrzeug"}${((_b2 = d.photos) == null ? void 0 : _b2.length) ? ` (${d.photos.length} Foto${d.photos.length > 1 ? "s" : ""})` : ""}` });
      }
    }
  });
  for (const [k, , d] of changes) if (k === "r") fetchPhotos(d.photos || []);
}
var ORDER = ["offen", "zugewiesen", "uebernommen", "vorort", "erledigt"];
async function fetchPhotos(ids) {
  if (!A) return;
  for (const pid of ids) {
    if (await photo(pid)) continue;
    try {
      const [r] = await getRows(XR(A.room), (q) => q.eq("id", "p:" + pid));
      if (r) await idbPut("p", pid, r.data.data);
    } catch (e) {
    }
  }
  redraw();
}
function ensureForces() {
  const e = S.e;
  if (!(e == null ? void 0 : e.afs) || !hooks3.isHost()) return;
  const st = (v) => {
    const n = Math.max(0, +v.staerke || 0);
    return n ? [0, 1, n - 1] : [0, 1, 8];
  };
  const key3 = (v) => JSON.stringify([v.label, v.typ, v.gf, v.staerke, v.tools]);
  const reg = vehicles().filter((v) => {
    var _a7;
    return key3(v) !== key3(((_a7 = e.afsUnits) == null ? void 0 : _a7[v.uid]) || {});
  });
  if (reg.length) commit((e2) => {
    var _a7;
    e2.afsUnits || (e2.afsUnits = {});
    for (const v of reg) e2.afsUnits[v.uid] = { label: v.label, typ: v.typ || "", gf: v.gf || "", staerke: +v.staerke || 0, tools: v.tools || [], t: ((_a7 = e2.afsUnits[v.uid]) == null ? void 0 : _a7.t) || v.t || Date.now() };
  });
  const add = vehicles().filter((v) => !(e.forces || []).some((f) => f.afsUid === v.uid));
  const upd = vehicles().filter((v) => +v.staerke && (e.forces || []).some((f) => f.afsUid === v.uid && String(f.staerke) !== String(st(v))));
  if (!add.length && !upd.length) return;
  commit((e2) => {
    e2.forces || (e2.forces = []);
    for (const v of upd) {
      const f = e2.forces.find((x) => x.afsUid === v.uid);
      if (f) f.staerke = st(v);
    }
    for (const v of add) {
      e2.forces.push({ id: uid(), t: Date.now(), typ: v.typ || "", name: v.label, org: "fw", staerke: st(v), pa: 0, status: "vorort", sec: null, funk: "", auftrag: "", afsUid: v.uid });
      e2.log.push({ id: uid(), t: Date.now(), text: `Fahrzeug angemeldet: ${v.label}${v.typ ? " (" + v.typ + ")" : ""}` });
    }
  });
}
async function beforeEnd(room4) {
  var _a7;
  if (!((_a7 = S.e) == null ? void 0 : _a7.afs)) return;
  try {
    await client();
    const photos = (S.e.jobs || []).flatMap((j) => {
      var _a8;
      return ((_a8 = j.report) == null ? void 0 : _a8.photos) || [];
    });
    await fetchPhotos(photos);
    await sb2.from("lk_items").delete().eq("unit", prefs.unit.id).eq("room", XR(room4));
  } catch (e) {
  }
}
async function sendJob(j) {
  if (!A) return;
  await putRows(XR(A.room), [{ id: "a:" + j.id, data: { id: j.id, nr: j.nr, title: j.title, adr: j.adr, ll: j.ll || null, prio: prioOf2(j), hint: j.hint || "", tools: j.tools || [], veh: j.veh || null, t: Date.now() } }]);
  notify(`lk:${A.room}:x`, { type: "job" });
}
function jobDlg(j0 = null, geocode3 = null) {
  const e = S.e;
  if (!(e == null ? void 0 : e.afs) || !j0 && refuse()) return;
  const j = j0 || {};
  const vs = vehicles();
  const body = document.createElement("form");
  body.className = "form";
  body.onsubmit = (ev) => ev.preventDefault();
  body.innerHTML = `${!j0 && hooks3.readFax ? `<div class="row"><label class="btn">📷 Fax fotografieren<input type="file" accept="image/*" capture="environment" hidden data-fax></label><label class="btn">🖼 Bild wählen<input type="file" accept="image/*" hidden data-fax></label><span class="hint fax-st"></span></div>` : ""}
    <label>Stichwort / Meldebild<input class="input" name="title" value="${esc(j.title || "")}" placeholder="z. B. THL Baum auf Straße" autocomplete="off"></label>
    <label>Adresse<input class="input" name="adr" value="${esc(j.adr || "")}" placeholder="Straße Hausnummer, Ort" autocomplete="off"></label>
    <label>Hinweis an das Fahrzeug<textarea class="input" name="hint" rows="2" placeholder="z. B. Anrufer wartet vor Ort, Tel. über AFS">${esc(j.hint || "")}</textarea></label>
    <div class="lv-pick"><span class="lv-pick-t">Priorität</span><div class="seg-row prio-pick">${[1, 2, 3].map((p) => `<label class="seg-btn${prioOf2(j) === p ? " on" : ""}" style="--pc:${PRIO2[p].c}"><input type="radio" name="prio" value="${p}" ${prioOf2(j) === p ? "checked" : ""}>${PRIO2[p].name}</label>`).join("")}</div></div>
    <div class="lv-pick"><span class="lv-pick-t">Benötigtes Gerät</span><div class="tool-pick">${Object.entries(TOOLS2).map(([k, n]) => `<label class="check"><input type="checkbox" name="tools" value="${k}" ${(j.tools || []).includes(k) ? "checked" : ""}> ${n}</label>`).join("")}</div></div>
    <label>Fahrzeug<select class="input" name="veh"><option value="">– noch nicht zuweisen –</option>${vehOpts(vs, j)}</select></label>
    <div class="hint veh-hid">${hidden(vs, j)}</div><div class="hint">Aufträge gehen nur an Fahrzeuge auf Status 1 oder 2, die das benötigte Gerät haben.</div>`;
  let faxNr = j.lnr || "";
  body.addEventListener("change", (ev) => {
    if (ev.target.name === "tools") {
      const tl = new FormData(body).getAll("tools"), sel = body.elements.veh, cur = sel.value;
      sel.innerHTML = `<option value="">– noch nicht zuweisen –</option>${vehOpts(vs, { ...j, veh: cur || j.veh }, tl)}`;
      if (![...sel.options].some((o) => o.value === cur && cur && !lacks(vs.find((v) => v.uid === cur) || {}, tl).length)) sel.value = "";
      body.querySelector(".veh-hid").textContent = hidden(vs, { ...j, veh: sel.value || null }, tl);
    }
    if (ev.target.name === "prio") body.querySelectorAll(".prio-pick .seg-btn").forEach((l) => l.classList.toggle("on", l.querySelector("input").checked));
  });
  body.querySelectorAll("[data-fax]").forEach((inp) => inp.addEventListener("change", async (ev) => {
    const f = ev.target.files[0];
    ev.target.value = "";
    if (!f) return;
    const st = body.querySelector(".fax-st");
    st.textContent = "Fax wird gelesen…";
    try {
      const r = await hooks3.readFax(f, (t) => {
        st.textContent = t;
      });
      if (!r || r._unreadable) {
        st.textContent = "Fax nicht sicher lesbar – bitte von Hand eintragen.";
        return;
      }
      const sw = String(r.schlagwort || "").replace(/^#?[A-Z]{1,3}\d{3,5}#/, "").replace(/#/g, " ").trim();
      body.elements.title.value = [r.stichwort, sw].filter(Boolean).join(" – ") || body.elements.title.value;
      body.elements.adr.value = [r.strasse, r.ort].filter(Boolean).join(", ") || body.elements.adr.value;
      if (r.bemerkung && !body.elements.hint.value) body.elements.hint.value = r.bemerkung.slice(0, 300);
      faxNr = r.nr || faxNr;
      if (r.koord) j.ll = [+r.koord.lat.toFixed(6), +r.koord.lng.toFixed(6)];
      st.textContent = "Übernommen – bitte prüfen";
    } catch (err) {
      st.textContent = "Texterkennung fehlgeschlagen: " + err.message;
    }
  }));
  sheet({ title: j0 ? `Einsatzstelle ${nr32(j.nr)}` : "Neue Einsatzstelle", body, wide: true, edit: true, buttons: [
    ...j0 ? [{ label: "Löschen", cls: "danger", onClick: async () => {
      if (!await confirmDlg(`Einsatzstelle ${nr32(j.nr)} löschen?`, "Löschen", true)) return false;
      commit((e2) => {
        e2.jobs = e2.jobs.filter((x) => x.id !== j.id);
        e2.log.push({ id: uid(), t: Date.now(), text: `ESt ${nr32(j.nr)} gelöscht` });
      });
      if (A) {
        await sb2.from("lk_items").delete().eq("unit", prefs.unit.id).eq("room", XR(A.room)).eq("id", "a:" + j.id);
        notify(`lk:${A.room}:x`, { type: "job" });
      }
    } }] : [],
    { label: "Abbrechen" },
    { label: j0 ? "Speichern" : "Anlegen", cls: "primary", onClick: () => {
      const f = new FormData(body), title = f.get("title").trim(), adr = f.get("adr").trim(), veh = f.get("veh") || null;
      if (!title && !adr) {
        toast("Bitte Stichwort oder Adresse eintragen", 3e3);
        return false;
      }
      const v = vs.find((x2) => x2.uid === veh);
      if (v && veh !== (j.veh || null) && !canTake(v)) {
        toast(`${v.label} ist auf Status ${dispFms(v)} – Aufträge nur an Fahrzeuge auf Status 1 oder 2`, 4500);
        return false;
      }
      if (v && veh !== (j.veh || null) && lacks(v, f.getAll("tools")).length) {
        toast(`${v.label} hat kein(e) ${lacks(v, f.getAll("tools")).map((k) => TOOLS2[k]).join(", ")}`, 4500);
        return false;
      }
      let id = j.id, nr = j.nr;
      commit((e2) => {
        e2.jobs || (e2.jobs = []);
        let x2 = e2.jobs.find((y) => y.id === id);
        if (!x2) {
          nr = Math.max(0, ...e2.jobs.map((y) => y.nr || 0)) + 1;
          id = uid();
          x2 = { id, nr, t: Date.now(), status: "offen", ts: {}, ll: j.ll || null };
          e2.jobs.push(x2);
          e2.log.push({ id: uid(), t: Date.now(), text: `ESt ${nr32(nr)} angelegt: ${[title, adr].filter(Boolean).join(" – ")}` });
        }
        const adrChanged = x2.adr !== adr;
        Object.assign(x2, { title, adr, hint: f.get("hint").trim(), prio: +f.get("prio") || 3, tools: f.getAll("tools"), lnr: faxNr || x2.lnr || "" });
        if (adrChanged && !j.ll) x2.ll = null;
        if (veh !== (x2.veh || null)) {
          x2.veh = veh;
          x2.vehName = v ? v.label : "";
          x2.gf = (v == null ? void 0 : v.gf) || "";
          if (veh) {
            x2.status = "zugewiesen";
            x2.ts.zugewiesen = Date.now();
            e2.log.push({ id: uid(), t: Date.now(), text: `ESt ${nr32(x2.nr)} an ${v.label}` });
          } else if (x2.status !== "erledigt") x2.status = "offen";
        }
      });
      const done2 = () => {
        const x2 = S.e.jobs.find((y) => y.id === id);
        if (x2 && (x2.veh || (j0 == null ? void 0 : j0.veh))) sendJob(x2).catch((err) => toast("Auftrag nicht gesendet: " + err.message, 5e3));
      };
      const x = S.e.jobs.find((y) => y.id === id);
      if (x && !x.ll && x.adr && geocode3) geocode3(x.adr).then((ll) => {
        if (ll) commit((e2) => {
          const y = e2.jobs.find((z) => z.id === id);
          if (y) y.ll = ll;
        });
        done2();
      }, done2);
      else done2();
    } }
  ] });
}
function assign(jobId, vehUid) {
  if (refuse()) return redraw();
  const v = vehicles().find((x2) => x2.uid === vehUid);
  const j0 = S.e.jobs.find((y) => y.id === jobId);
  if (v && (j0 == null ? void 0 : j0.veh) !== vehUid && !canTake(v)) {
    toast(`${v.label} ist auf Status ${dispFms(v)} – Aufträge nur an Fahrzeuge auf Status 1 oder 2`, 4500);
    redraw();
    return;
  }
  if (v && (j0 == null ? void 0 : j0.veh) !== vehUid && lacks(v, j0 == null ? void 0 : j0.tools).length) {
    toast(`${v.label} hat kein(e) ${lacks(v, j0.tools).map((k) => TOOLS2[k]).join(", ")}`, 4500);
    redraw();
    return;
  }
  commit((e) => {
    const x2 = e.jobs.find((y) => y.id === jobId);
    if (!x2) return;
    x2.veh = vehUid || null;
    x2.vehName = (v == null ? void 0 : v.label) || "";
    x2.gf = (v == null ? void 0 : v.gf) || "";
    if (vehUid) {
      x2.status = "zugewiesen";
      (x2.ts || (x2.ts = {})).zugewiesen = Date.now();
      e.log.push({ id: uid(), t: Date.now(), text: `ESt ${nr32(x2.nr)} an ${(v == null ? void 0 : v.label) || "Fahrzeug"}` });
    } else if (x2.status !== "erledigt") x2.status = "offen";
  });
  const x = S.e.jobs.find((y) => y.id === jobId);
  if (x) sendJob(x).catch((err) => toast("Auftrag nicht gesendet: " + err.message, 5e3));
}
var busy2 = (vuid, except) => {
  var _a7;
  return (((_a7 = S.e) == null ? void 0 : _a7.jobs) || []).some((j) => j.veh === vuid && j.id !== except && ["zugewiesen", "uebernommen", "vorort"].includes(j.status));
};
async function kick(v) {
  if (refuse() || !A || !await confirmDlg(`${v.label} aus der Lage ausbuchen? Die Ortung auf dem Gerät endet sofort, offene Aufträge werden wieder frei.`, "Ausbuchen", true)) return;
  await sb2.from("lk_items").delete().eq("unit", prefs.unit.id).eq("room", XR(A.room)).eq("id", "v:" + v.uid);
  notify(`lk:${A.room}:x`, { type: "kick", uid: v.uid });
  commit((e) => {
    for (const j of e.jobs || []) if (j.veh === v.uid && j.status !== "erledigt") {
      j.veh = null;
      j.vehName = "";
      j.status = "offen";
    }
    e.log.push({ id: uid(), t: Date.now(), text: `${v.label} ausgebucht (AFS)` });
  });
  A.veh.delete(v.uid);
  redraw();
  for (const j of S.e.jobs || []) if (!j.veh && j.status === "offen") sendJob(j).catch(() => {
  });
}
var ACTIVE = ["zugewiesen", "uebernommen", "vorort"];
var byPrio = (a, b) => prioOf2(a) - prioOf2(b) || a.nr - b.nr;
var jobCounts = (e = S.e) => {
  const j = (e == null ? void 0 : e.jobs) || [];
  return { open: j.filter((x) => x.status === "offen").length, run: j.filter((x) => ACTIVE.includes(x.status)).length, done: j.filter((x) => x.status === "erledigt").length, all: j.length };
};
var crewTotal = (e = S.e) => {
  const vs = vehicles(), sum2 = (a) => a.reduce((x, y) => x + (+y || 0), 0);
  const fBy = new Map(((e == null ? void 0 : e.forces) || []).filter((f) => f.afsUid).map((f) => [f.afsUid, f]));
  return sum2(vs.map((v) => {
    var _a7;
    return +v.staerke || sum2(((_a7 = fBy.get(v.uid)) == null ? void 0 : _a7.staerke) || []);
  })) + sum2(((e == null ? void 0 : e.forces) || []).filter((f) => (!f.afsUid || !vs.some((v) => v.uid === f.afsUid)) && f.status !== "ab").map((f) => sum2(f.staerke || [])));
};
var jobCard = (j, vs) => {
  var _a7, _b2;
  return `<div class="afs-job ${j.status}" data-job="${j.id}" style="--c:${STATUS[j.status].c}">
    <div class="afs-jh"><b class="afs-nr">${nr32(j.nr)}</b><b>${esc(j.title || "Einsatzstelle")}</b>${prioTag(j)}${toolTags(j.tools)}<span class="afs-st">${STATUS[j.status].name}</span></div>
    <div class="afs-adr">${esc(j.adr || "")}${j.ll ? "" : j.adr ? ' <small class="warn">(Adresse nicht gefunden)</small>' : ""}</div>
    <div class="afs-jf"><select class="input small" data-assign><option value="">– Fahrzeug –</option>${vehOpts(vs, j)}${j.veh && !vs.some((v) => v.uid === j.veh) ? `<option value="${esc(j.veh)}" selected>${esc(j.vehName)} (abgemeldet)</option>` : ""}</select>
      <small>${((_a7 = j.ts) == null ? void 0 : _a7.zugewiesen) ? "zugew. " + hhmm(j.ts.zugewiesen) : "eingegangen " + hhmm(j.t)}${((_b2 = j.ts) == null ? void 0 : _b2.vorort) ? " · vor Ort " + hhmm(j.ts.vorort) : ""}</small></div></div>`;
};
function renderAfs() {
  const el2 = $("#afsView");
  const e = S.e;
  if (!el2 || !(e == null ? void 0 : e.afs)) return;
  const all = e.jobs || [], open2 = all.filter((j) => j.status === "offen").sort(byPrio), run = all.filter((j) => ACTIVE.includes(j.status)).sort(byPrio);
  const vs = vehicles(), pend = hooks3.pending(), c = jobCounts(e);
  const age = (t) => {
    const m = Math.round((Date.now() - t) / 6e4);
    return m < 1 ? "gerade" : `vor ${m} min`;
  };
  el2.innerHTML = `<div class="page afs-page">
    <div class="afs-bar"><button class="btn primary" data-afs="new">+ Einsatzstelle</button>
      ${pend ? `<button class="btn warn-btn" data-afs="approve">${pend} Freigabe${pend > 1 ? "n" : ""} offen</button>` : ""}
      <span class="afs-sum"><span class="st-dot" style="--c:${STATUS.offen.c}"></span>${c.open} nicht bearbeitet · <span class="st-dot" style="--c:${STATUS.uebernommen.c}"></span>${c.run} laufend · <span class="st-dot" style="--c:${STATUS.erledigt.c}"></span>${c.done} abgeschlossen</span></div>
    <div class="afs-cols"><div class="afs-jobs">
      <h4 class="sub">Nicht bearbeitet (${open2.length}) <small>nach Priorität</small></h4>${open2.map((j) => jobCard(j, vs)).join("") || '<div class="hint">Keine offenen Einsatzstellen. Mit „+ Einsatzstelle“ anlegen (auch per Fax-Foto).</div>'}
      <h4 class="sub">Laufend (${run.length})</h4>${run.map((j) => jobCard(j, vs)).join("") || '<div class="hint">Kein Fahrzeug im Auftrag.</div>'}
      ${c.done ? `<button class="btn afs-done-link" data-afs="done">${c.done} abgeschlossene Einsätze ansehen</button>` : ""}</div>
      <aside class="afs-veh"><h4 class="sub">Fahrzeuge (${vs.length})</h4>${vs.map((v) => {
    var _a7;
    const j = all.find((x) => x.veh === v.uid && ACTIVE.includes(x.status));
    return `<div class="afs-v ${j ? "busy" : "free"}"><div><b>${esc(v.label)}</b><small>${esc([v.typ, v.gf ? "GF " + v.gf : "", +v.staerke ? v.staerke + " Kräfte" : ""].filter(Boolean).join(" · "))}</small>${((_a7 = v.tools) == null ? void 0 : _a7.length) ? `<span>${toolTags(v.tools)}</span>` : ""}
          ${fmsTag(dispFms(v), "sm")}${swOn(v) ? `<button class="btn small sw-btn" data-sw="${esc(v.uid)}">Sprechwunsch quittieren</button>` : ""}${j ? `<span class="av-stat sm" style="--c:${STATUS[j.status].c}">ESt ${nr32(j.nr)} · ${STATUS[j.status].name}</span>` : ""}<small>${v.pos ? "📍 " + age(v.pos.t) : "kein Standort"}</small></div><button class="btn small" data-kick="${esc(v.uid)}">Ausbuchen</button></div>`;
  }).join("") || '<div class="hint">Noch kein Fahrzeug angemeldet. Fahrzeuge treten mit dem Gast-Link (QR-Code unter „Einheit“) bei und melden sich als Fahrzeug mit Gruppenführer an.</div>'}</aside></div></div>`;
}
function renderAfsDone() {
  const el2 = $("#afsDoneView");
  const e = S.e;
  if (!el2 || !(e == null ? void 0 : e.afs)) return;
  const done2 = (e.jobs || []).filter((j) => j.status === "erledigt").sort((a, b) => {
    var _a7, _b2;
    return (((_a7 = b.ts) == null ? void 0 : _a7.erledigt) || 0) - (((_b2 = a.ts) == null ? void 0 : _b2.erledigt) || 0) || b.nr - a.nr;
  });
  el2.innerHTML = `<div class="page afs-page">
    <div class="afs-bar"><h2>Abgeschlossene Einsätze (${done2.length})</h2><span class="spacer"></span><button class="btn primary" data-afs="total">Gesamtbericht (PDF)</button><button class="btn" data-afs="listpdf">Einsatzliste (PDF)</button><button class="btn" data-afs="csv">Liste Landkreis (CSV)</button><button class="btn" data-afs="folder">Berichtsmappe (ZIP)</button></div>
    <p class="hint">Gesamtbericht mit Wetterverlauf, allen Einsatzstellen und Zeiten, Fahrzeugen mit Gruppenführer und Unterschrift Leiter AFS. Die Berichtsmappe enthält zusätzlich jeden Kurzbericht als eigene PDF-Datei und die Einsatzliste.${S.e.afsSign ? ` Unterschrieben von ${esc(S.e.afsSign.name)} um ${hhmm(S.e.afsSign.t)}.` : ""}</p>
    ${done2.length ? `<div class="tbl-wrap"><table class="ftable afs-done"><thead><tr><th>Nr.</th><th>Stichwort</th><th>Einsatzort</th><th>Prio</th><th>Fahrzeug</th><th>Gruppenführer</th><th>Zugewiesen</th><th>Erledigt</th><th>Bericht</th></tr></thead><tbody>
      ${done2.map((j) => {
    var _a7, _b2, _c, _d;
    return `<tr data-rep="${j.id}"><td class="num"><b>${nr32(j.nr)}</b></td><td>${esc(j.title || "")}${toolTags(j.tools)}</td><td>${esc(j.adr || "")}</td><td>${prioTag(j)}</td><td>${esc(j.vehName || "")}</td><td>${esc(((_a7 = j.report) == null ? void 0 : _a7.gf) || j.gf || "")}</td>
        <td class="num">${hhmm((_b2 = j.ts) == null ? void 0 : _b2.zugewiesen)}</td><td class="num">${hhmm((_c = j.ts) == null ? void 0 : _c.erledigt)}</td><td>${j.report ? `<button class="btn small" data-rep="${j.id}">Bericht${((_d = j.report.photos) == null ? void 0 : _d.length) ? ` · ${j.report.photos.length} 📷` : ""}</button> <button class="btn small" data-rpdf="${j.id}">PDF</button>` : "–"}</td></tr>`;
  }).join("")}
    </tbody></table></div>` : '<div class="empty-state"><p>Noch keine abgeschlossenen Einsätze.</p><p class="hint">Sobald ein Fahrzeug seinen Kurzbericht schickt, erscheint die Einsatzstelle hier.</p></div>'}
  </div>`;
}
function wireAfs(geocode3) {
  for (const el2 of [$("#afsView"), $("#afsDoneView")]) {
    if (!el2 || el2._wired) continue;
    el2._wired = true;
    el2.addEventListener("click", (ev) => {
      var _a7, _b2;
      const a = (_a7 = ev.target.closest("[data-afs]")) == null ? void 0 : _a7.dataset.afs;
      if (a === "new") return jobDlg(null, geocode3);
      if (a === "approve") return (_b2 = hooks3.approve) == null ? void 0 : _b2.call(hooks3);
      if (a === "csv") return exportCsv();
      if (a === "print") return printReports();
      if (a === "total") return exportTotal();
      if (a === "listpdf") return exportList();
      if (a === "folder") return exportFolder();
      const rp = ev.target.closest("[data-rpdf]");
      if (rp) {
        const j = S.e.jobs.find((x) => x.id === rp.dataset.rpdf);
        if (j) exportReport(j);
        return;
      }
      if (a === "done") return window.dispatchEvent(new CustomEvent("lk:mode", { detail: "afsdone" }));
      const sw = ev.target.closest("[data-sw]");
      if (sw) {
        const v = vehOf(sw.dataset.sw);
        if (v) quitSw(v);
        return;
      }
      const rep = ev.target.closest("[data-rep]");
      if (rep) return reportDlg(rep.dataset.rep);
      const k = ev.target.closest("[data-kick]");
      if (k) {
        const v = vehicles().find((x) => x.uid === k.dataset.kick);
        if (v) kick(v);
        return;
      }
      if (ev.target.closest("select,button")) return;
      const jb = ev.target.closest("[data-job]");
      if (jb) jobDlg(S.e.jobs.find((x) => x.id === jb.dataset.job), geocode3);
    });
    el2.addEventListener("change", (ev) => {
      const s = ev.target.closest("[data-assign]");
      if (!s) return;
      assign(s.closest("[data-job]").dataset.job, s.value || null);
    });
  }
}
async function reportDlg(id) {
  const j = S.e.jobs.find((x) => x.id === id);
  if (!(j == null ? void 0 : j.report)) return;
  const r = j.report;
  const imgs = await Promise.all((r.photos || []).map(photo));
  sheet({
    title: `Kurzbericht ESt ${nr32(j.nr)}`,
    wide: true,
    body: `<div class="afs-kv">
    <div><b>Einsatzstelle</b><span>${esc(j.title)} · ${esc(j.adr)}</span></div>
    <div><b>Fahrzeug</b><span>${esc(j.vehName || "")}</span></div><div><b>Gruppenführer</b><span>${esc(r.gf || "")}</span></div>
    <div><b>Zeit</b><span>${esc(r.beginn || "")} – ${esc(r.ende || "")}</span></div><div><b>Einsatzkräfte</b><span>${esc(r.kraefte || "")}</span></div>
    <div><b>Maßnahmen</b><span>${esc((r.mass || []).join(", "))}</span></div><div><b>Bemerkung</b><span>${esc(r.text || "")}</span></div></div>
    <div class="afs-photos">${imgs.map((s) => s ? `<img src="${s}" alt="">` : '<div class="hint">Foto wird geladen…</div>').join("")}</div>`,
    buttons: [{ label: "Schließen" }, { label: "Als PDF", cls: "primary", onClick: () => {
      exportReport(j);
    } }]
  });
}
function exportCsv(e = S.e) {
  shareOrDownload(csvBlob(e), safeName(e.title) + "_Einsatzliste.csv");
}
function csvBlob(e = S.e) {
  const cols = ["Lfd. Nr.", "Datum", "Eingang", "Leitstellen-Nr.", "Stichwort", "Einsatzort", "Fahrzeug", "Gruppenführer", "Zugewiesen", "Übernommen", "An Einsatzstelle", "Erledigt", "Beginn", "Ende", "Einsatzkräfte", "Maßnahmen", "Bemerkung", "Fotos", "Status"];
  const q = (v) => {
    v = String(v != null ? v : "");
    return /[;"\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  };
  const rows = (e.jobs || []).slice().sort((a, b) => a.nr - b.nr).map((j) => {
    var _a7, _b2, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l;
    return [
      nr32(j.nr),
      new Date(j.t).toLocaleDateString("de-DE"),
      hhmm(j.t),
      j.lnr || "",
      j.title,
      j.adr,
      j.vehName || "",
      ((_a7 = j.report) == null ? void 0 : _a7.gf) || j.gf || "",
      hhmm((_b2 = j.ts) == null ? void 0 : _b2.zugewiesen),
      hhmm((_c = j.ts) == null ? void 0 : _c.uebernommen),
      hhmm((_d = j.ts) == null ? void 0 : _d.vorort),
      hhmm((_e = j.ts) == null ? void 0 : _e.erledigt),
      ((_f = j.report) == null ? void 0 : _f.beginn) || "",
      ((_g = j.report) == null ? void 0 : _g.ende) || "",
      ((_h = j.report) == null ? void 0 : _h.kraefte) || "",
      (((_i = j.report) == null ? void 0 : _i.mass) || []).join(", "),
      ((_j = j.report) == null ? void 0 : _j.text) || "",
      ((_l = (_k = j.report) == null ? void 0 : _k.photos) == null ? void 0 : _l.length) || 0,
      STATUS[j.status].name
    ];
  });
  const csv = "\uFEFF" + [cols, ...rows].map((r) => r.map(q).join(";")).join("\r\n");
  return new Blob([csv], { type: "text/csv;charset=utf-8" });
}
async function printReports(e = S.e) {
  var _a7, _b2;
  const jobs = (e.jobs || []).slice().sort((a, b) => a.nr - b.nr);
  const parts = [];
  for (const j of jobs) {
    const r = j.report || {};
    const imgs = (await Promise.all((r.photos || []).map(photo))).filter(Boolean);
    parts.push(`<section class="pr-job"><h3>ESt ${nr32(j.nr)} – ${esc(j.title)}</h3>
      <table><tr><th>Einsatzort</th><td>${esc(j.adr)}</td><th>Status</th><td>${STATUS[j.status].name}</td></tr>
      <tr><th>Fahrzeug</th><td>${esc(j.vehName || "")}</td><th>Gruppenführer</th><td>${esc(r.gf || j.gf || "")}</td></tr>
      <tr><th>Eingang</th><td>${hhmm(j.t)}</td><th>Zeit vor Ort</th><td>${esc(r.beginn || hhmm((_a7 = j.ts) == null ? void 0 : _a7.vorort))} – ${esc(r.ende || hhmm((_b2 = j.ts) == null ? void 0 : _b2.erledigt))}</td></tr>
      <tr><th>Maßnahmen</th><td colspan="3">${esc((r.mass || []).join(", "))}</td></tr><tr><th>Bemerkung</th><td colspan="3">${esc(r.text || "")}</td></tr></table>
      ${imgs.length ? `<div class="pr-img">${imgs.map((s) => `<img src="${s}">`).join("")}</div>` : ""}</section>`);
  }
  let pa = $("#printArea");
  if (!pa) {
    pa = document.createElement("div");
    pa.id = "printArea";
    document.body.append(pa);
  }
  pa.innerHTML = `<h2>${esc(e.title)} – Einsatzstellen (${jobs.length})</h2><p>Stand ${fmtDateTime(Date.now())}</p>${parts.join("")}`;
  document.body.classList.add("printing");
  const done2 = () => {
    document.body.classList.remove("printing");
    window.removeEventListener("afterprint", done2);
  };
  window.addEventListener("afterprint", done2);
  setTimeout(() => {
    window.print();
    setTimeout(done2, 1500);
  }, 300);
}
function drawAfs(L3, layer) {
  layer.clearLayers();
  const e = S.e;
  if (!(e == null ? void 0 : e.afs)) return;
  for (const j of e.jobs || []) {
    if (!j.ll) continue;
    const ic = L3.divIcon({ className: "afs-pin", html: `<span class="p${prioOf2(j)}" style="--c:${STATUS[j.status].c};--pc:${PRIO2[prioOf2(j)].c}">${nr32(j.nr)}</span>`, iconSize: [40, 24], iconAnchor: [20, 12] });
    L3.marker(j.ll, { icon: ic, pane: "hyd" }).bindPopup(`<b>ESt ${nr32(j.nr)}</b> ${esc(j.title)}<br>${esc(j.adr)}<br>${STATUS[j.status].name}${j.vehName ? " · " + esc(j.vehName) : ""}`).addTo(layer);
  }
  for (const v of vehicles()) {
    if (!v.pos) continue;
    const old = Date.now() - v.pos.t > 5 * 6e4;
    const ic = L3.divIcon({ className: "afs-car" + (old ? " old" : ""), html: `<span>${((n) => `<i class="fms-n" style="--c:${FMS[n].c};--on:${FMS[n].on || "#fff"}">${n}</i>`)(dispFms(v))} ${esc(v.label.replace(/^(Florian|FL)\s+/i, ""))}</span>`, iconSize: [150, 22], iconAnchor: [10, 11] });
    L3.marker(v.pos.ll, { icon: ic, pane: "hyd" }).bindPopup(`<b>${esc(v.label)}</b><br>${esc(v.typ || "")}<br>Status ${dispFms(v)} – ${FMS[dispFms(v)].name}${v.gf ? "<br>GF " + esc(v.gf) : ""}<br>Standort ${fmtTime(v.pos.t)} (± ${Math.round(v.pos.acc)} m)`).addTo(layer);
  }
}
var V = null;
var vehicleActive = () => !!V;
async function openVehicle({ room: room4, title, as, myUid: myUid2, onEnd, onWork }) {
  if ((V == null ? void 0 : V.room) === room4) return showVeh();
  stopVehicle();
  V = { room: room4, title, as, myUid: myUid2, onEnd, onWork, jobs: /* @__PURE__ */ new Map(), done: /* @__PURE__ */ new Set(), maps: [], reg: null, pos: null, sent: null, sentT: 0 };
  document.body.dataset.screen = "afsveh";
  renderVeh("Verbinde mit der AFS…");
  try {
    await client();
  } catch (err) {
    renderVeh("Keine Verbindung: " + err.message);
    return;
  }
  if (!V) return;
  V.chX = chan2(`lk:${room4}:x`).on("broadcast", { event: "m" }, ({ payload }) => {
    if ((payload == null ? void 0 : payload.type) === "kick" && payload.uid === (V == null ? void 0 : V.myUid)) return ended("Die AFS hat dieses Fahrzeug aus der Lage ausgebucht.");
    pullVeh();
  }).subscribe();
  try {
    const [r] = await getRows(XR(room4), (q) => q.eq("id", "v:" + myUid2));
    if (r) V.reg = r.data;
  } catch (e) {
  }
  if (V.reg) startGps();
  V.timer = setInterval(() => {
    pullVeh();
    flushOut();
  }, 3e4);
  await pullVeh();
  flushOut();
  showVeh();
}
function showVeh() {
  if (V) {
    document.body.dataset.screen = "afsveh";
    renderVeh();
  }
}
function stopVehicle(msg) {
  if (!V) return;
  stopGps();
  clearInterval(V.timer);
  try {
    sb2 == null ? void 0 : sb2.removeChannel(V.chX);
  } catch (e) {
  }
  const onEnd = V.onEnd;
  V = null;
  $("#afsVeh") && ($("#afsVeh").innerHTML = "");
  if (msg) {
    toast(msg, 6e3);
    onEnd == null ? void 0 : onEnd();
  }
}
function ended(msg) {
  stopVehicle(msg);
}
async function pullVeh() {
  var _a7, _b2;
  if (!V) return;
  try {
    const rows = await getRows(XR(V.room), (q) => q.or(`id.like."a:%",id.eq."v:${V.myUid}",id.eq."q:${V.myUid}"`));
    if (!V) return;
    const me = rows.find((r) => r.id === "v:" + V.myUid);
    if (V.reg && !me) return ended("Dieses Fahrzeug wurde aus der Lage ausgebucht.");
    const qt = ((_a7 = rows.find((r) => r.id === "q:" + V.myUid)) == null ? void 0 : _a7.data.t) || 0;
    if (((_b2 = V.reg) == null ? void 0 : _b2.sw) && qt >= V.reg.sw) {
      V.reg = { ...V.reg, sw: 0 };
      signal.ok();
      toast("Sprechwunsch von der AFS quittiert", 4e3);
    }
    const { data: reps } = await allRows(() => sb2.from("lk_items").select("id").eq("room", XR(V.room)).like("id", "r:%"));
    for (const r of reps || []) V.done.add(r.id.slice(2));
    const mine2 = rows.filter((r) => r.id.startsWith("a:") && r.data.veh === V.myUid && !V.done.has(r.data.id)).map((r) => r.data);
    const fresh = mine2.filter((j) => !V.jobs.has(j.id));
    for (const [id, j] of V.jobs) if (!mine2.some((m) => m.id === id) && !j.done) V.jobs.delete(id);
    for (const j of mine2) V.jobs.set(j.id, { ...V.jobs.get(j.id), ...j });
    renderVeh();
    if (fresh.length && V.reg) for (const j of fresh) popJob(V.jobs.get(j.id));
  } catch (e) {
  }
}
var crewFields = (r = {}) => `<label>Mannstärke (Einsatzkräfte inkl. Gruppenführer)<input class="input" type="number" inputmode="numeric" min="1" max="60" name="staerke" value="${+r.staerke || ""}" placeholder="z. B. 9"></label>
  <div class="lv-pick"><span class="lv-pick-t">Gerät an Bord</span><div class="tool-pick">${Object.entries(TOOLS2).map(([k, n]) => `<label class="check"><input type="checkbox" name="tools" value="${k}" ${(r.tools || []).includes(k) ? "checked" : ""}> ${n}</label>`).join("")}</div></div>`;
function editCrew() {
  const body = document.createElement("form");
  body.className = "form";
  body.onsubmit = (ev) => ev.preventDefault();
  body.innerHTML = `<label>Gruppenführer<input class="input" name="gf" value="${esc(V.reg.gf || "")}"></label>${crewFields(V.reg)}`;
  sheet({ title: "Angaben ändern", body, buttons: [{ label: "Abbrechen" }, { label: "Senden", cls: "primary", onClick: async () => {
    const fd = new FormData(body), gf = fd.get("gf").trim(), staerke = +fd.get("staerke") || 0;
    if (!gf || !staerke) {
      toast("Gruppenführer und Mannstärke angeben", 3e3);
      return false;
    }
    const reg = { ...V.reg, gf, staerke, tools: fd.getAll("tools") };
    try {
      await putRows(XR(V.room), [{ id: "v:" + V.myUid, data: reg }]);
    } catch (err) {
      signal.err();
      toast("Nicht gesendet: " + err.message, 4e3);
      return false;
    }
    V.reg = reg;
    notify(`lk:${V.room}:in`, { type: "v" });
    signal.ok();
    renderVeh();
  } }] });
}
function renderVeh(msg = "") {
  var _a7, _b2, _c, _d, _e, _f;
  const el2 = $("#afsVeh");
  if (!el2 || !V) return;
  const gps = !!V.watch;
  const head = `<header class="av-head"><div><b>AFS-Lage: ${esc(V.title)}</b><small>${esc(((_a7 = V.as) == null ? void 0 : _a7.label) || "Fahrzeug")}${((_b2 = V.reg) == null ? void 0 : _b2.gf) ? " · GF " + esc(V.reg.gf) : ""}</small></div>
    ${gps ? `<span class="gps-on" title="Standort wird an die AFS übertragen">📍 Ortung aktiv</span>` : ""}</header>`;
  if (msg) {
    el2.innerHTML = head + `<div class="av-body"><div class="hint">${esc(msg)}</div></div>`;
    return;
  }
  if (!V.reg) {
    el2.innerHTML = head + `<div class="av-body"><form class="form av-reg"><div class="hint">Anmeldung bei der Abschnittsführungsstelle. Fahrzeug: <b>${esc(((_c = V.as) == null ? void 0 : _c.label) || "")}</b>${((_d = V.as) == null ? void 0 : _d.typ) ? " · " + esc(V.as.typ) : ""}</div>
      <label>Name des Gruppenführers<input class="input" name="gf" autocomplete="name" placeholder="Vor- und Nachname"></label>
      ${crewFields()}
      <div class="hint">Dieses Gerät ist als <b>Fahrzeug</b> eingetragen und sieht in der AFS-Lage nur seine Aufträge. Für einen AFS-Arbeitsplatz (Lagekarte, Kräfte, Funkskizze) vorher unter Einheit › „Anmeldung dieses Tablets“ auf Person oder „Nur mitarbeiten“ umstellen.</div>
      <div class="hint">Nach der Anmeldung wird der Standort dieses Geräts an die AFS übertragen (📍 oben), bis ihr euch ausbucht oder die AFS die Lage beendet. App dafür geöffnet lassen, Gerät am Ladekabel. Auf diesem Gerät wird nichts dauerhaft gespeichert.</div>
      <button class="btn primary big" type="submit">Bei der AFS anmelden</button>
      ${V.onWork ? '<button class="btn" type="button" data-v="work">Stattdessen als AFS-Arbeitsplatz öffnen</button>' : ""}</form></div>`;
    el2.querySelector("form").onsubmit = async (ev) => {
      var _a8, _b3, _c2;
      ev.preventDefault();
      const fd = new FormData(ev.target), gf = fd.get("gf").trim(), staerke = +fd.get("staerke") || 0;
      if (!gf) return toast("Bitte den Namen des Gruppenführers eintragen", 3500);
      if (!staerke) return toast("Bitte die Mannstärke (Anzahl Einsatzkräfte inkl. GF) eintragen", 3500);
      const reg = { uid: V.myUid, label: ((_a8 = V.as) == null ? void 0 : _a8.label) || "Fahrzeug", typ: ((_b3 = V.as) == null ? void 0 : _b3.typ) || "", sym: ((_c2 = V.as) == null ? void 0 : _c2.sym) || "", gf, staerke, tools: fd.getAll("tools"), t: Date.now(), fms: 1, fmsT: Date.now() };
      try {
        await putRows(XR(V.room), [{ id: "v:" + V.myUid, data: reg }]);
      } catch (err) {
        return toast("Anmeldung fehlgeschlagen: " + err.message, 5e3);
      }
      V.reg = reg;
      notify(`lk:${V.room}:in`, { type: "v" });
      startGps();
      renderVeh();
      toast("Bei der AFS angemeldet");
    };
    (_e = el2.querySelector("[data-v=work]")) == null ? void 0 : _e.addEventListener("click", () => {
      const w = V.onWork;
      stopVehicle();
      w();
    });
    return;
  }
  const jobs = [...V.jobs.values()].sort((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0) || prioOf2(a) - prioOf2(b) || b.t - a.t);
  const step = (j) => j.status || "zugewiesen";
  for (const m of V.maps) try {
    m.remove();
  } catch (e) {
  }
  V.maps = [];
  const fms = V.reg.fms || 1, sw = !!V.reg.sw;
  el2.innerHTML = head + `<div class="av-fms">${Object.keys(FMS).map((n) => `<button type="button" class="${+n === fms || +n === 5 && sw ? "on" : ""}${+n === 5 && sw ? " blink" : ""}" data-fms="${n}" style="--c:${FMS[n].c};--tc:${FMS[n].tc || FMS[n].c};--on:${FMS[n].on || "#fff"}"><b>${n}</b><span>${FMS[n].name}</span></button>`).join("")}</div>
    <div class="av-body">${jobs.map((j) => {
    var _a8;
    const st = step(j), p = prioOf2(j);
    return `<div class="av-job ${j.done ? "done" : ""}" data-j="${esc(j.id)}" style="--c:${STATUS[st].c};--pc:${PRIO2[p].c}">
      <div class="av-prio p${p}">${p === 1 ? "🚨 " : ""}Priorität: ${PRIO2[p].name}</div>
      <div class="av-jh"><b class="afs-nr">${nr32(j.nr)}</b><b>${esc(j.title || "Einsatzstelle")}</b></div>${((_a8 = j.tools) == null ? void 0 : _a8.length) ? `<div class="av-tools">Benötigt: ${toolTags(j.tools)}</div>` : ""}
      <div class="av-adr">${esc(j.adr || "")}</div>${j.hint ? `<div class="av-hint">${esc(j.hint)}</div>` : ""}
      ${j.ll && !j.done ? `<div class="av-map" data-a="nav" data-ll="${j.ll.join(",")}"></div>` : ""}
      ${j.done ? `<div class="hint">📤 Kurzbericht im Postausgang – wird gesendet, sobald Netz da ist</div>` : `
      <div class="av-track">${["uebernommen", "vorort", "erledigt"].map((k) => `<span class="${ORDER.indexOf(st) >= ORDER.indexOf(k) ? "on" : ""}" style="--c:${STATUS[k].c}">${STATUS[k].name}</span>`).join("")}</div>
      ${st === "zugewiesen" ? '<div class="hint">Übernehmen mit <b>Status 3</b> oben, bei Ankunft <b>Status 4</b>.</div>' : st === "uebernommen" ? '<div class="hint">Bei Ankunft an der Einsatzstelle <b>Status 4</b> drücken.</div>' : ""}
      <div class="av-btns">${st === "vorort" ? `<button class="btn big av-next" data-st="erledigt" style="--c:${STATUS.erledigt.c}">Erledigt – Kurzbericht schreiben</button>` : ""}<button class="btn big" data-a="nav">🧭 Navigation</button></div>`}</div>`;
  }).join("") || '<div class="av-wait"><b>Bereit – warte auf Auftrag</b><span>Neue Aufträge der AFS erscheinen hier automatisch.</span></div>'}
    <div class="av-crew">${+V.reg.staerke || "?"} Einsatzkräfte${((_f = V.reg.tools) == null ? void 0 : _f.length) ? " · " + toolTags(V.reg.tools) : ""} <button class="btn small" data-a="crew">Angaben ändern</button></div>
    <button class="btn av-out" data-a="out">Aus der Lage ausbuchen</button></div>`;
  for (const d of $$(".av-map", el2)) {
    const m = miniMap(d, d.dataset.ll.split(",").map(Number));
    if (m) V.maps.push(m);
  }
  el2.onclick = async (ev) => {
    var _a8, _b3, _c2;
    const a = (_a8 = ev.target.closest("[data-a]")) == null ? void 0 : _a8.dataset.a, jb = ev.target.closest("[data-j]"), j = jb && V.jobs.get(jb.dataset.j);
    if (a === "out") return checkout();
    if (a === "crew") return editCrew();
    const n = (_b3 = ev.target.closest("[data-fms]")) == null ? void 0 : _b3.dataset.fms;
    if (n) {
      haptic();
      return pressFms(+n);
    }
    if (a === "nav" && j) return navTo(j);
    const st = (_c2 = ev.target.closest("[data-st]")) == null ? void 0 : _c2.dataset.st;
    if (st && j) {
      if (st === "erledigt") return reportForm(j);
      setStatus(j, st);
    }
  };
}
function miniMap(el2, ll) {
  if (!window.L || !ll || ll.some(isNaN)) return null;
  const m = L.map(el2, { zoomControl: false, dragging: false, touchZoom: false, scrollWheelZoom: false, doubleClickZoom: false, boxZoom: false, keyboard: false, tap: false, attributionControl: true }).setView(ll, 16);
  m.attributionControl.setPrefix("");
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(m);
  L.circleMarker(ll, { radius: 10, color: "#fff", weight: 3, fillColor: "#c8102e", fillOpacity: 1, interactive: false }).addTo(m);
  setTimeout(() => {
    var _a7;
    if ((_a7 = m._container) == null ? void 0 : _a7.isConnected) try {
      m.invalidateSize();
    } catch (e) {
    }
  }, 60);
  return m;
}
var AC = null;
function audio() {
  try {
    AC || (AC = new (window.AudioContext || window.webkitAudioContext)());
    if (AC.state !== "running") AC.resume().catch(() => {
    });
  } catch (e) {
    AC = null;
  }
  return AC;
}
function unlockAudio() {
  try {
    if (navigator.audioSession && navigator.audioSession.type !== "playback") navigator.audioSession.type = "playback";
  } catch (e) {
  }
  const ac2 = audio();
  if (!ac2) return;
  try {
    const b = ac2.createBuffer(1, 1, 22050), src = ac2.createBufferSource();
    src.buffer = b;
    src.connect(ac2.destination);
    src.start(0);
  } catch (e) {
  }
}
for (const t of ["pointerdown", "touchend", "click"]) document.addEventListener(t, unlockAudio, { capture: true, passive: true });
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && AC) AC.resume().catch(() => {
  });
});
function tones(list, vol = 0.35, type = "square") {
  const ac2 = audio();
  if (!ac2) return;
  try {
    const t = ac2.currentTime + 0.03;
    for (const [f, t0, d] of list) {
      const o = ac2.createOscillator(), g = ac2.createGain();
      o.type = type;
      o.frequency.value = f;
      o.connect(g);
      g.connect(ac2.destination);
      g.gain.setValueAtTime(1e-4, t + t0);
      g.gain.exponentialRampToValueAtTime(vol, t + t0 + 0.01);
      g.gain.setValueAtTime(vol, t + t0 + d - 0.02);
      g.gain.exponentialRampToValueAtTime(1e-4, t + t0 + d);
      o.start(t + t0);
      o.stop(t + t0 + d + 0.02);
    }
  } catch (e) {
  }
}
var hapEl = null;
function haptic(pattern = 40) {
  try {
    if (navigator.vibrate) {
      navigator.vibrate(pattern);
      return;
    }
  } catch (e) {
  }
  try {
    if (!hapEl) {
      hapEl = document.createElement("label");
      hapEl.setAttribute("aria-hidden", "true");
      hapEl.style.cssText = "position:fixed;left:-99px;top:0;width:1px;height:1px;overflow:hidden;opacity:0";
      hapEl.innerHTML = '<input type="checkbox" switch>';
      document.body.appendChild(hapEl);
    }
    hapEl.click();
  } catch (e) {
  }
}
var signal = {
  job: () => {
    var _a7;
    tones([[880, 0, 0.25], [660, 0.3, 0.25], [880, 0.6, 0.25], [660, 0.9, 0.25]]);
    try {
      (_a7 = navigator.vibrate) == null ? void 0 : _a7.call(navigator, [300, 150, 300]);
    } catch (e) {
    }
  },
  // Töne nach Simons Aufnahme eines BOS-Funkgeräts (2026-12-15): kurzer Piep 1500 Hz / 0,11 s und Ton 770 Hz / 0,5 s,
  // beide nahezu reine Sinustöne
  // Simon: beide Töne mit etwa 1 s Abstand als eine Folge, sobald der Status bei der AFS angekommen ist
  ok: () => tones([[1500, 0, 0.11], [770, 1.1, 0.5]], 0.5, "sine"),
  err: () => {
    var _a7;
    tones([[300, 0, 0.22], [300, 0.3, 0.22]]);
    try {
      (_a7 = navigator.vibrate) == null ? void 0 : _a7.call(navigator, [200, 100, 200]);
    } catch (e) {
    }
  }
};
function popJob(j) {
  var _a7;
  if (!j || !V) return;
  signal.job();
  const p = prioOf2(j);
  let mm = null;
  const sh = sheet({
    title: "Neuer Einsatzauftrag",
    body: `<div class="av-pop" style="--pc:${PRIO2[p].c}">
      <div class="av-prio p${p}">${p === 1 ? "🚨 " : ""}Priorität: ${PRIO2[p].name}</div>
      <div class="av-jh"><b class="afs-nr">${nr32(j.nr)}</b><b>${esc(j.title || "Einsatzstelle")}</b></div>${((_a7 = j.tools) == null ? void 0 : _a7.length) ? `<div class="av-tools">Benötigt: ${toolTags(j.tools)}</div>` : ""}
      <div class="av-adr">${esc(j.adr || "")}</div>${j.hint ? `<div class="av-hint">${esc(j.hint)}</div>` : ""}
      ${j.ll ? '<div class="av-map big"></div>' : '<div class="hint">Kein Kartenausschnitt (Adresse nicht verortet).</div>'}</div>`,
    buttons: [{ label: "🧭 Navigation", onClick: () => {
      navTo(j);
    } }, { label: "Auftrag übernehmen", cls: "primary", onClick: () => {
      if ((V == null ? void 0 : V.jobs.has(j.id)) && (j.status || "zugewiesen") === "zugewiesen") setStatus(V.jobs.get(j.id), "uebernommen");
    } }]
  });
  sh.el.classList.add("av-alert");
  if (j.ll) setTimeout(() => {
    mm = miniMap(sh.body.querySelector(".av-map"), j.ll);
  }, 50);
  const close2 = sh.onClose;
  sh.onClose = () => {
    try {
      mm == null ? void 0 : mm.remove();
    } catch (e) {
    }
    close2 == null ? void 0 : close2();
  };
}
function navTo(j) {
  const dest = j.ll ? `${j.ll[0]},${j.ll[1]}` : j.adr;
  if (!dest) return toast("Keine Adresse");
  openNav(dest);
}
var curJob = () => [...V.jobs.values()].filter((j) => !j.done).sort((a, b) => prioOf2(a) - prioOf2(b) || b.t - a.t)[0];
async function pressFms(n) {
  if (!(V == null ? void 0 : V.reg)) return;
  if (n === 5) return sendSw();
  const j = curJob(), st = j && (j.status || "zugewiesen");
  if (n === 3 && j && st === "zugewiesen") return setStatus(j, "uebernommen");
  if (n === 4 && j && (st === "zugewiesen" || st === "uebernommen")) return setStatus(j, "vorort");
  if ((n === 1 || n === 2 || n === 6) && j && !await confirmDlg(`Auftrag ESt ${nr32(j.nr)} ist noch offen (Kurzbericht fehlt). Trotzdem Status ${n} „${FMS[n].name}“ setzen?`, `Status ${n}`)) return;
  setFms(n);
}
async function sendSw() {
  const reg = { ...V.reg, sw: Date.now() };
  try {
    await putRows(XR(V.room), [{ id: "v:" + V.myUid, data: reg }]);
    V.reg = reg;
    notify(`lk:${V.room}:in`, { type: "v" });
    signal.ok();
    renderVeh();
  } catch (e) {
    signal.err();
    toast("Sprechwunsch nicht gesendet (kein Netz?) – bitte erneut drücken", 4e3);
  }
}
async function setFms(n) {
  if (!(V == null ? void 0 : V.reg)) return;
  if (V.reg.fms === n) return signal.ok();
  V.reg = { ...V.reg, fms: n, fmsT: Date.now() };
  renderVeh();
  try {
    await putRows(XR(V.room), [{ id: "v:" + V.myUid, data: V.reg }]);
    notify(`lk:${V.room}:in`, { type: "v" });
    signal.ok();
  } catch (e) {
    signal.err();
    toast("Status konnte nicht gesendet werden (kein Netz?) – bitte erneut drücken", 4e3);
  }
}
async function setStatus(j, status2) {
  var _a7;
  j.status = status2;
  if (status2 === "vorort") j.vorortT = Date.now();
  (j.tsv || (j.tsv = {}))[status2] = Date.now();
  renderVeh();
  if (status2 === "uebernommen" && (((_a7 = V.reg) == null ? void 0 : _a7.fms) || 1) !== 4) setFms(3);
  if (status2 === "vorort") setFms(4);
  await queue([{ id: "st:" + j.id, data: { id: j.id, status: status2, t: Date.now(), uid: V.myUid, ts: { ...j.tsv } } }]);
}
async function checkout() {
  if (!V || !await confirmDlg("Aus der AFS-Lage ausbuchen? Die Ortung endet, offene Aufträge gehen an die AFS zurück.", "Ausbuchen", true)) return;
  stopGps();
  await flushOut();
  try {
    await sb2.from("lk_items").delete().eq("unit", prefs.unit.id).eq("room", XR(V.room)).eq("id", "v:" + V.myUid);
    notify(`lk:${V.room}:in`, { type: "v" });
  } catch (e) {
  }
  ended("Aus der Lage ausgebucht");
}
function reportForm(j) {
  var _a7;
  const now = /* @__PURE__ */ new Date(), t = (d) => d.toTimeString().slice(0, 5);
  const photos = [];
  const body = document.createElement("form");
  body.className = "form";
  body.onsubmit = (ev) => ev.preventDefault();
  body.innerHTML = `<div class="hint"><b>${nr32(j.nr)} ${esc(j.title)}</b> · ${esc(j.adr || "")}</div>
    <div class="row"><label>Beginn<input class="input" type="time" name="beginn" value="${j.vorortT ? t(new Date(j.vorortT)) : ""}"></label><label>Ende<input class="input" type="time" name="ende" value="${t(now)}"></label><label>Einsatzkräfte<input class="input" type="number" min="0" max="99" name="kraefte" value="" style="width:6em"></label></div>
    <div class="mass">${MASS.map((m) => `<label class="check"><input type="checkbox" name="mass" value="${esc(m)}"> ${esc(m)}</label>`).join("")}</div>
    <label>Weitere Maßnahmen / Bemerkung<textarea class="input" name="text" rows="3"></textarea></label>
    <label>Gruppenführer<input class="input" name="gf" value="${esc(((_a7 = V.reg) == null ? void 0 : _a7.gf) || "")}"></label>
    <div class="row"><label class="btn">📷 Foto aufnehmen<input type="file" accept="image/*" capture="environment" hidden data-ph></label><span class="hint">Fotos gehen nur an die AFS und werden nicht in der Fotomediathek gespeichert.</span></div>
    <div class="av-thumbs"></div>`;
  const thumbs = body.querySelector(".av-thumbs");
  const drawThumbs = () => {
    thumbs.innerHTML = photos.map((p, i2) => `<span><img src="${p}"><button type="button" class="icon-btn" data-rm="${i2}">✕</button></span>`).join("");
  };
  body.querySelector("[data-ph]").addEventListener("change", async (ev) => {
    const f = ev.target.files[0];
    ev.target.value = "";
    if (!f) return;
    try {
      photos.push(await shrink(f));
      drawThumbs();
    } catch (e) {
      toast("Foto konnte nicht gelesen werden");
    }
  });
  thumbs.addEventListener("click", (ev) => {
    var _a8;
    const i2 = (_a8 = ev.target.closest("[data-rm]")) == null ? void 0 : _a8.dataset.rm;
    if (i2 != null) {
      photos.splice(+i2, 1);
      drawThumbs();
    }
  });
  sheet({ title: "Kurzbericht", body, wide: true, buttons: [{ label: "Abbrechen" }, { label: "An AFS senden", cls: "primary", onClick: async () => {
    const f = new FormData(body);
    const mass = f.getAll("mass");
    if (!mass.length && !f.get("text").trim()) {
      toast("Bitte Maßnahmen ankreuzen oder eine Bemerkung schreiben", 3500);
      return false;
    }
    if (!f.get("gf").trim()) {
      toast("Bitte den Gruppenführer eintragen", 3e3);
      return false;
    }
    const ids = photos.map(() => uid());
    const rep = { id: j.id, beginn: f.get("beginn"), ende: f.get("ende"), kraefte: f.get("kraefte"), mass, text: f.get("text").trim(), gf: f.get("gf").trim(), photos: ids, t: Date.now(), uid: V.myUid };
    await queue([...photos.map((d, i2) => ({ id: "p:" + ids[i2], data: { id: ids[i2], job: j.id, data: d } })), { id: "r:" + j.id, data: rep }], j.id);
    j.done = true;
    j.status = "erledigt";
    photos.length = 0;
    renderVeh();
    if (!curJob()) setFms(1);
  } }] });
}
async function shrink(file) {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => null);
  const img = bmp || await new Promise((res, rej) => {
    const i2 = new Image();
    i2.onload = () => res(i2);
    i2.onerror = rej;
    i2.src = URL.createObjectURL(file);
  });
  const w = img.width, h = img.height, s = Math.min(1, 1600 / Math.max(w, h));
  const c = document.createElement("canvas");
  c.width = Math.round(w * s);
  c.height = Math.round(h * s);
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  let q = 0.72, d = c.toDataURL("image/jpeg", q);
  while (d.length > 27e4 && q > 0.4) {
    q -= 0.08;
    d = c.toDataURL("image/jpeg", q);
  }
  return d;
}
async function queue(rows, jobId = null) {
  const item = { k: uid(), room: XR(V.room), inRoom: V.room, jobId, rows: [] };
  for (const r of rows) item.rows.push({ id: r.id, data: await seal(r.data) });
  try {
    await idbPut("out", item.k, item);
  } catch (e) {
  }
  await flushOut();
}
var flushing = false;
async function flushOut() {
  var _a7;
  if (flushing || !((_a7 = prefs.unit) == null ? void 0 : _a7.id)) return;
  flushing = true;
  try {
    const items2 = await idbAll("out").catch(() => []);
    if (!items2.length) return;
    await client();
    for (const it of items2) {
      let ok2 = true;
      for (const r of it.rows) {
        const { error } = await sb2.from("lk_items").upsert([{ unit: prefs.unit.id, room: it.room, id: r.id, kind: "afs", data: r.data, u: Date.now(), deleted: false }]);
        if (error) {
          ok2 = false;
          break;
        }
      }
      if (!ok2) break;
      await idbDel("out", it.k);
      notify(`lk:${it.inRoom}:in`, { type: "st" });
      if (it.jobId && V) {
        V.done.add(it.jobId);
        if (V.jobs.delete(it.jobId)) {
          toast("Kurzbericht übertragen – Auftrag abgeschlossen", 4e3);
          renderVeh();
        }
      }
    }
  } catch (e) {
  } finally {
    flushing = false;
  }
}
window.addEventListener("online", () => flushOut());
function startGps() {
  if (!V || V.watch || !navigator.geolocation) return;
  V.watch = navigator.geolocation.watchPosition((p) => {
    if (!V) return;
    V.pos = { ll: [+p.coords.latitude.toFixed(6), +p.coords.longitude.toFixed(6)], acc: Math.round(p.coords.accuracy), t: Date.now() };
    maybeSend();
  }, (err) => {
    if (err.code === 1) toast("Standortzugriff verweigert – die AFS sieht dieses Fahrzeug nicht auf der Karte", 6e3);
  }, { enableHighAccuracy: true, maximumAge: 1e4, timeout: 6e4 });
  V.gpsT = setInterval(() => maybeSend(true), GPS_MAX);
  wake();
  document.addEventListener("visibilitychange", wake);
  renderVeh();
}
function stopGps() {
  var _a7;
  if (!V) return;
  if (V.watch != null) navigator.geolocation.clearWatch(V.watch);
  V.watch = null;
  clearInterval(V.gpsT);
  try {
    (_a7 = V.wake) == null ? void 0 : _a7.release();
  } catch (e) {
  }
  V.wake = null;
  document.removeEventListener("visibilitychange", wake);
}
async function wake() {
  if (!(V == null ? void 0 : V.watch) || document.visibilityState !== "visible" || !navigator.wakeLock) return;
  try {
    V.wake = await navigator.wakeLock.request("screen");
  } catch (e) {
  }
}
function meters(a, b) {
  const k = 111320;
  return Math.hypot((a[0] - b[0]) * k, (a[1] - b[1]) * k * Math.cos(a[0] * Math.PI / 180));
}
async function maybeSend(tick3 = false) {
  if (!(V == null ? void 0 : V.pos) || !V.reg) return;
  const now = Date.now();
  if (V.sent && meters(V.sent, V.pos.ll) < GPS_MOVE && now - V.sentT < GPS_MAX - 2e3) return;
  if (tick3 && now - V.pos.t > 5 * 6e4) return;
  V.sent = V.pos.ll;
  V.sentT = now;
  try {
    notify(`lk:${V.room}:gps`, { d: await seal({ uid: V.myUid, ...V.pos }) });
  } catch (e) {
  }
}

// js/uebung.js
init_state();
init_util();

// js/kraefte.js
init_state();

// vendor/taktische-zeichen/einheiten.js
var einheiten = [
  {
    id: "trupp",
    label: "Trupp",
    size: [6, 7],
    render: (svg) => svg.circle([3, 3], 2).attr("fill", "black")
  },
  {
    id: "staffel",
    label: "Staffel",
    size: [6, 14],
    render: (svg) => svg.g().attr("fill", "black").push(svg.circle([3, 3], 2)).push(svg.circle([3, 10], 2))
  },
  {
    id: "gruppe",
    label: "Gruppe",
    size: [13, 7],
    render: (svg) => svg.g().attr("fill", "black").push(svg.circle([3, 3], 2)).push(svg.circle([10, 3], 2))
  },
  {
    id: "zug",
    label: "Zug",
    size: [20, 7],
    render: (svg) => svg.g().attr("fill", "black").push(svg.circle([3, 3], 2)).push(svg.circle([10, 3], 2)).push(svg.circle([17, 3], 2))
  },
  {
    id: "zugtrupp",
    label: "Zugtrupp",
    size: [16, 7],
    render: (svg) => svg.g().attr("fill", "black").push(svg.circle([8, 3], 2)).push(svg.g().attr("stroke", "currentColor").attr("fill", "currentColor").push(svg.circle([2, 12], 1.5)).push(svg.circle([8, 12], 1.5)).push(svg.circle([14, 12], 1.5)))
  },
  {
    id: "bereitschaft",
    label: "Bereitschaft (Verband I)",
    size: [5, 9],
    render: (svg) => svg.path("M1,1 h3 v7 h-3 Z").attr("fill", "black")
  },
  {
    id: "abteilung",
    label: "Abteilung (Verband II)",
    size: [12, 9],
    render: (svg) => svg.path("M1,1 h3 v7 h-3 Z m7,0 h3 v7 h-3 Z").attr("fill", "black")
  },
  {
    id: "grossverband",
    label: "Großverband (Verband III)",
    size: [19, 9],
    render: (svg) => svg.path("M1,1 h3 v7 h-3 Z m7,0 h3 v7 h-3 Z m7,0 h3 v7 h-3 Z").attr("fill", "black")
  }
];

// vendor/taktische-zeichen/font-widths.js
var letterSpacing = 1;
var widths = {
  "0": 16,
  "1": 12,
  "2": 16,
  "3": 15,
  "4": 16,
  "5": 15,
  "6": 16,
  "7": 15,
  "8": 15,
  "9": 16,
  a: 15,
  b: 16,
  c: 15,
  d: 17,
  e: 15,
  f: 10,
  g: 16,
  h: 18,
  i: 9,
  j: 8,
  k: 17,
  l: 9,
  m: 27,
  n: 18,
  o: 16,
  p: 17,
  q: 16,
  r: 12,
  s: 14,
  t: 10,
  u: 18,
  v: 16,
  w: 23,
  x: 16,
  y: 17,
  z: 15,
  A: 21,
  B: 19,
  C: 18,
  D: 20,
  E: 18,
  F: 18,
  G: 19,
  H: 22,
  I: 9,
  J: 16,
  K: 20,
  L: 17,
  M: 27,
  N: 22,
  O: 20,
  P: 18,
  Q: 20,
  R: 20,
  S: 17,
  T: 19,
  U: 22,
  V: 21,
  W: 28,
  X: 20,
  Y: 19,
  Z: 17,
  "/": 10,
  "-": 11,
  _: 15,
  "(": 9,
  ")": 9,
  "?": 13,
  "!": 6,
  " ": 6
};
var styles = {
  "font-family": "Roboto Slab",
  "font-weight": "bold",
  "font-size": "30px",
  "letter-spacing": "-1px"
};

// vendor/taktische-zeichen/font.js
function createFontStyle(svg) {
  return svg.textNode("style", `@font-face {
  font-family: "Roboto Slab";
  font-weight: bold;
  font-style: normal;
  src: url("data:application/font-woff;charset=utf-8;base64,d09GRgABAAAAAEn8ABMAAAAAeVAAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAABGRlRNAAABqAAAABwAAAAcbjQqjkdERUYAAAHEAAAAHQAAAB4AJwCeR1BPUwAAAeQAAAW0AAANkOWx0l1HU1VCAAAHmAAAACAAAAAgRHZMdU9TLzIAAAe4AAAAUgAAAGC6blA8Y21hcAAACAwAAAGGAAACSkmFlBpjdnQgAAAJlAAAADAAAAAwD4ESiWZwZ20AAAnEAAABsQAAAmVTtC+nZ2FzcAAAC3gAAAAIAAAACAAAABBnbHlmAAALgAAANu4AAFmI0Plbh2hlYWQAAEJwAAAANQAAADYAuNwSaGhlYQAAQqgAAAAgAAAAJA/aBYlobXR4AABCyAAAAe4AAAJgWO0hbmxvY2EAAES4AAABIAAAATIxWxuibWF4cAAARdgAAAAgAAAAIAG1Aa5uYW1lAABF+AAAAgwAAARsTQugTHBvc3QAAEgEAAABZQAAAhFS8OxwcHJlcAAASWwAAACIAAAAuU8EIzR3ZWJmAABJ9AAAAAYAAAAG0CZY+QAAAAEAAAAA1CSYugAAAADE8BEuAAAAANUfgKV42mNgZGBg4AFiMSBmYmAEwulAzALmMQAAChsAxgAAAHjanVdpbFRVFP7eTLfpPp1p6UIHg1hLW9ZCpVCBEC2F1kTpZhdAMRJtK5SmJZEYww8lKFUqiYkxJP7QSGJixaAkRgmSoFEEtARjTUSgbAM8taz6Q9/xe6ftLF1o4Z2c23vPcu853zv3zSkMALHwoQDGI6UVVYhBBCUQga0xmp9t20AZBlbUOfg3AonGesdSxxEYhk/ts7CUVIoK1OM5bEA7tmArtuEdfISvcBEmbuNfI9ZIN9JpY6q1TQYaEcfRa3XDiWnyPOpkBxqlkqtEuYhlchPr5C/bTq5wrKXMnh/S8SjHOiQyglo5yHUPmqQFG2WDHSG8WAY3NX1YB49K7qcknpKrlCQy6zjqbLsk+ZGaFJRLN7W9jOGK+jRxvVGO6VkXmPlyOUPdXvtU+dqOEHPVz7Z1opw71SGdGblpUY4EjlmI5ole5CAXecjHbMzBfBRjEUqwGEuI2Apa1qIBa9BK1F7HDryBN+l5RHGNQhqmYRd2o5s4OunnpWcOfdO4t9v6CR5yjnUSuYy7gDxLZmMe/xaRi2ldKr+jjBmvIK8kV5CryDXkeubZIH6sIbdyj030aad9B3Wbqevk3jvJXWQHcmQrWskRKJbTWCTnUSJ/YrGcYlzFcpySD7nazdUsyheS28gGc0hg5oUowkP6xrcEMisgehWoQQsiGaOfMfoZo58x+hmfX6UmpSalJqUmpSYjqeLYMTjr46yPlm55BR5yJ3knuYtsR2IyEpORmBpJOR7HE3xLjXgKjtgCO5KYGFcmpvIGgHuclpuyTA7LAjIsvzTJW9bf0sIqnPDDuCHfky8EJDfGcXEHbUP2OW9rxj3tbGB2hfxz6LmcH5bL0ifbJhz7OdzFI3/wNgYfL+/pCItR/X6Ql+RT6WaGyVwq8/6C9/BlaitsG8uSPYx+H8fPrH7pl4+lRH13Sbysl6flAG8WBtj2QqQkUVuovkVSLdukietmyyc9sjbkbHPUiHpD5sfHyPZ9uSC98naI5PIImwAekjZC96pcsv6R/dZl66gUynV7xwlgvFHrJ2kUzR6yV36TY1ZLeIXJLSmbwM67x7U4wZ1uDKvIgdk0HafLyYDkGbXPH6znHrkqZ/XrOqS/OqAZFauSYeceFJOVmMJpiu7265Cn2EOCZNCij5W9V76VAtbGIatv5H3QJzFYgVKt46aQG0MEeOObgzHyDV+8U/UOZjFceoSxHAjUw1DctuZLVuMprckX5FGVvCsnrP/495OwHa4FZvvIZ3BPj3xx1x63QqtpcHY9PLJgbOH3J1gZsv8uT70dMq8fz2KELojV9sCsP8yiP/w9DcUclklkQPtLYFY37B5dC9sjJbCIGiWqyvBqsc8MfknkO9zjE/plGsPCHFPTP67vmBZh38z3wjSDqMs3A6fLB3f6alrn7ilrVgW/+PfZJ8ulkTfP/n0d7bdLPg+sXhxz7+F32IEZ/B2JZgcQT/LxS+PGFHZ0Ho4Pkgz2brnsFKaTnOzi8lg7MzCTfrNI8ezpZsPFvm4OO8q57HMcmEdyss+bz962mBSFhaR4dm+L2AuVkJLxMCmRfdxiftuXkNzsBUt55nJSKspIXqwkpeEx0iSsQiXHKlI6qkmp7Bprkcl+u56dYAMpA6tJk9lJruF8LSkbm0hOtJHi2V22c/8OUjo2k7K02/ShkzRFu04fdqKL8yFEXIqISxHxsP5TuK9HKYeUrLhEsosr4GhjMVkzj2SnV8RxASlT84/V/KM1/yjNP0HzT9H8Y0Lyz2LeK5l5BcmrmWdrx5Ydkr9T85/EvrGGNk+S0hWFOEUhQlFIUxQiFIVUdtatjNbGIlKxiFYsshQLp2IRh+14jdnZiLgUEY8i4lJEPETErYhAETEUEYci4SQSeTxpBt+2i7kuYValzCJD397kwRxWMWKfvrGpjLSB/4msZmQPMK42YtjOCPJ5dhdm/g+dfI/cAAEAAAAKABwAHgABREZMVAAIAAQAAAAA//8AAAAAAAB42mNgZmFm2sPAysDCOovVmIGBUR5CM19kSGNiQAYPGJj+BzAoRAOZCiB+QWVRMZDFpPqHLe1fGgMDRxJTnwID43x/RgYGFivWDWB1TACCMw6oAAB42mNgYGBmgGAZBkYgycDoAuQxgvksjBpA2o3BgYGVgY2BiYGTgZehjmEBw2KGpQwrGVYzrGPYwrCDYTfDEYZrDHcY7jM8YfjG8IfpGNMtpjsKXAoiClIKcgpqCvoKVgrxCmsUlVT//P8PNA9ijgLQnEVAc1YAzVmLxxwGBQEFCQUZsDmWSOYw/v/9/+v/p/+P/D/8/9D/A//3/9/3f+f/bf+3/F/zf/b/af+n/J/wv/5/1d+Nf+f9nfug6kHpg6IHhQ+yHiQ9iHxgev/l/ZJbsyH+pQZgZANicCACaRawH9EUMDCwsrFzcHJx8/Dy8QsICgmLiIqJS0hKScvIyskrKCopq6iqqWtoamnr6OrpGxgaGZuYmplbWFpZ29ja2Ts4Ojm7uLq5e3h6efv4+vkHBAYFh4SGhUdERkXHxMbFJyQmJTMUgOwpLAISJWiWl4KIMgaG1DQgXZyTOS03AyqTjumVrPwJKWBGR2dvX1c3mDl10mQQ1dOPqby8EkhU5AEJAF9yhBQAAAAABDoFsADhALABJADZAOABCAEXAR4BJAIvALUA4wDlALsA3gEiAOgA7wC+AEQFEXjaXVG7TltBEN0NDwOBxNggOdoUs5mQxnuhBQnE1Y1iZDuF5QhpN3KRi3EBH0CBRA3arxmgoaRImwYhF0h8Qj4hEjNriKI0Ozuzc86ZM0vKkap36WvPU+ckkMLdBs02/U5ItbMA96Tr642MtIMHWmxm9Mp1+/4LBpvRlDtqAOU9bykPGU07gVq0p/7R/AqG+/wf8zsYtDTT9NQ6CekhBOabcUuD7xnNussP+oLV4WIwMKSYpuIuP6ZS/rc052rLsLWR0byDMxH5yTRAU2ttBJr+1CHV83EUS5DLprE2mJiy/iQTwYXJdFVTtcz42sFdsrPoYIMqzYEH2MNWeQweDg8mFNK3JMosDRH2YqvECBGTHAo55dzJ/qRA+UgSxrxJSjvjhrUGxpHXwKA2T7P/PJtNbW8dwvhZHMF3vxlLOvjIhtoYEWI7YimACURCRlX5hhrPvSwG5FL7z0CUgOXxj3+dCLTu2EQ8l7V1DjFWCHp+29zyy4q7VrnOi0J3b6pqqNIpzftezr7HA54eC8NBY8Gbz/v+SoH6PCyuNGgOBEN6N3r/orXqiKu8Fz6yJ9O/sVoAAAAAAQAB//8AD3japXwJfBRFFndVd0/PffScySSZZDITkhDCkJmEMBwCgrAgN3IfIgiiiIogIp6Irhcqy8riCoruqqvLunQP47FeIOp6327w5FDZ3YgHKp6Q4nuvqicHsu5+3we/menp6XTXu//v1asiEhlKiHS6ZRKRiZX0NChJ9c9ZlfDnaUO1fNA/J0twSAwZT1vwdM6qRo70z1E8n9HiWlVciw+VKliS3soWWib9tGWo8gqBW5ILCaEbLTq/b2+Sg3N1eSqTGqUuZ5FIHdVtKZ206ErakC2tupo2rJZWw07riGGhml9Xsr0a8P4UXhfSJPuAJik5Suh38qNHhuH91yhe6U61iCjETvoTnaR0SwYfYFPq4G5Ud+DtDVltzSsqccJJ2Qd3rjNscMbOzxhOeFqvhoCW0awZfFvz6ui/vzIa7mtnB3/kb/CcakKU1UBHCSmnC0guCnTkQuHiTCaTswIdOZvTBcd5QqNWd902SSstS0YyBlFatwUjRSXJSDpvUfhPsi9Wjj9Z4CfV7nDDT1SvSOnRlnyxGGGxzwjTunyIf4OHOOq2DQoF7HXbbKGwrS5vFVdZU3mbuMJqwyusir1OD/mQmrxLEBandXrv6KMDbYc+JaE6x6MD7YcO4oEe9W2TotYADIa/q/gOj91mL7bBQdi3zRF2BvBu29whF1zg4+8afw/iO14T4dfAXxXxv4J7lhTuU1q4Txlesy1WuLIcz8uDfJKMlPs0ZE1pWay85zH/9EFRlEhTPJCAV0bO4CuU4K9EAF/NmUCimpLMv6hl5MMjdox4ZOQHP2U+Ovqrh3+141eP/OofOzI76G3308ot9E42B19b2O772QJ6G77gPKghoaTpaHdFU28l9WQD0bun8haZOICzpam8nx9RvWdK97QY5aCZpKJFMyRHq17uMzRgcVBIoTuczteK46DPsAHHi9NGFfxBJG2kQM8kD2ixK2vUapp/m9NSWpmMZI0qG5xMZEHHu2t+o6Yum9VLtQcJ9USKquB33e83tGAWVD/QHA+GM+neTY3dqnvSpsbezU2ZUIx6abyxW6JSDQXDkRgNBVVrKNHUk2YlWnrJ7BmnzVqyu2XXQ5u3viDJ7JO5EydPmnbhhy27Ht782CH6lOXXy06bMH5Bj/HPPXjfrsCu96JfPWVZfsW8CWNOS035e+6BNwJ/fzbwMbGQhqOfWeZZniVu1HjgUD9yB8nVgdYbDUprTgGVN4qU1nyfZJ3irjP6wKHm5Iea0kr1/mh1eY9KTgC+eHxGEDgG2toE32w+owK+9RS/9fQZjfCthn8zBgDDgh5klFJajoxq7AlfypJ1MfhCjIY6YFt5Vu+j6aVZowg4qseyuqLpZcgq4E4mHS6jQTVR2a2Zs20AFWwK0Ait+oXfG/60fsO9967/3X07B/XvO2hwv34DB0vP3dSWpdX3rf/dn+CH+3ee1Gdwn0H9+g9UTh696i9brhy96s9/XtV37Ni+o/uOH9/3SIVy/smHb9oy+oq/bFk1+so/b1mVHX/ywNHZ8eOzBDxf/dEDFhfwMk56kCy5heRK0HuUIzOr5NacHZnZLAPb+nJnVQnaU+nT61HjVBs4xZRRb8NTyCrDZW3VXZyjRkhtNfrBZ6UKnJCBW/WaP28vr6r1oRK5tJxWWpMF3Qr69ZKsHtL0ImBiVQlcXJrVm0HhVFdRbS+4FrgHqsUVDFgE+uSl9ATalAHFiljj1R6aqExWcY41U6uHBkDtmuF3zrz6K68eOuSdBzc/N3fSLBpM1rw3dNjrEnt89KT8Ge8xRpPnTGs6q4G9HchUnVZXN7lP9Yh+g4fRa5dvmTXz1rEPvPbsmrl/GHAie7L/mjHX/3v6Icu05ub9z01bWlJCZ7p7zZCuqZvR3Cc5qj49ZgrY6w3yQTqB+/oa9PSmm6e6peDjO/l5Q2336vINzw2TD0o17Bu2n9v9NHaCdJU6imgkQKju53/tsLUaAfEnTT7SnImokhby+SPWRDcyjfbaoTatzuVWN6k72OtS3zC9VkqMXzeXjWJ/jbIH2Oj5N4+XKvm9B8C9L+x8b7nFcHfcu7dfa/JJ1c2ZMIHbE2tiwKr8Q5f3VnfS/uyZnSp7ZS59iE6M0nH0b/NuGtf2JrsyzFa1vTWO37tSGiJfADHIA3eHkIzR05syfOLOzRY5I1dFLAGrk1YHKrO01v94kCb6sFef37D1gVtfV8qNi+kMtnlFfhr7/hxayf51FvUJP9hA1ikR5SHiJJN4BLXyCNoA5mlJ5wjF6EIc9rocJXhIZTs82JXSHS26lDbs9laI3jm7A3+zW+Eyhx0PHcReZ7hNjgI60OIhfG+gZ9EQPYP9nh2Qeh2h17PlR9hcegcfR192C/0N+QYieRXR7am8AqAB5evgXARTwOBmqDIosD2L9z2BDqBxK2hp3+ruVKVLJ7KPhq2f+d7LCz4ZgfdbTZn0sLQHLLAc6TKo3Iovqispg8CdZFcrYgExwtBqqZGyffvg71bBH99N0XJTXRFLp2O8Cdc6gCv4EvdBqLKKJhCiEHq09ehqaRfHPiAvyuUFTxZXWmmGRqTwO22fXqrW//gWx0qnHT2g9DV9bl+Sc6KD0OSCt8WBl/JnesBBCKdq2ODRZabXNJxKlrNF85FMmhSDeBOVhIoAoglPdxq1f/wRdbLvP/qEfUcTZ5w+d8HCufMWSM10MK2g9ewttpdtZ3vYP2gdteh33qnTix+4686/Cj05AVgyDuixk9Ekp+LorAoXvoQDpJKvYkcKIQ+XmI3zJidzcCJbQC9sMh7aUC8QchnEyt0Wcr9Ki4TiTc3aCVLpd0e++k7505/mHi6Lbd0ak9+D59YD9qoDvpSSm0nOh891AlfwIO+WiQsEI5scyhXxZxSVooqWpfTSFqMEYnaJzwih5sB4QiqHUz4AS6pP96CPdYNHdacMj7XViKFXBQeZk50O9JxuDWI3MZw+GKnGvzqyepEfiA9leXzuBpxWMADTSLwZpN9EC34xFE9bqPuTfVT6zX2sTaIrXbuPxOiuBZPnzZh/JvtE/vJZqn369FV782y/ZS1bu53+eMFdJ8284LrzBa8bQRdqgObuZCXJ1SDNFiDPUoOjt1DgZimSHIRzwVI8FyyyAzdcNaUQgt2oKnVcBIhENCQSMExOK8crNRcIoAcQWo4opBLIc1lAeUiVoLcS44VRXH4M/KiDcMAPOGnV3ZIm3Qg/FAgPgD1KVsycf8HS8+6+e+Hpp5864Ty2X1Kp/6WPqHvFmRddzj78+CX2If21esri8+YsXfT+4tOmnjVnjLpl9zvPn7qlV11u+fP7d6ENJEHWo7iPC5C5JOfg0gYts6W5BeU9Xgd1A4rPGB44awHsHEzprhbdxzMHcEg5q4vDYTtIGFTTZcVvLnBfqALE8CIeI1mdarofKaRxDVBliKtfUxzSmGprUppFu91zz8a2eze1/ZXKdKxaRA/Izx45Z+fNqJI375TcUnduDyAjL4w1TqYTEc5RRj4UTMg8yAdk4lbq8sXOch9IphglU8klUwqWmwAplIIUONoDNQM55Ink8ZZi/C7W9DCXQVVBBsB6a1UgriWq4/IJtLm3PxSUgPVDJFp0zrQFcxeeMXFagLFT5GH5KFtRW3v+SW/+s+2L59lH9NcWz2mL1y277NYTmjS5juXnMj1WTWV25N9vsk/f575nBtAyBvQtCpnOuSRXhNTECr4HzC3vTxYhvPMjBTXcDZWgG0qjccXRbICeWviMl3D85i9CGkKaYbMiackYsD0EyFYzPF5QNKdft3HoZs0KhxVPhyPWnhRJjJxAM2mgrZP3ErTPoMMpnXDDsMzAs0668nYqN2yY9fRu9sW7/2S7aeLShdMXnzNz/PnlUpYS2kSnlMf+EY48+TdLpi87sOsD4EKWeh549J4LLvpdY30h7hGlN9e1iSRnQ0yGKobmI3SNcOeCQZZ7XSv3ugDxUdMKWRcEQ4zAhg31yg2UuknBq0HEc1DZGm+O0ua4tUGxfLqlysM+8FTufbrtqFMZSJfsY1+wbsy45RY6WCretxYjzhCQQwLkECEJiD43kVwIJVFSgIn1IInqeMgOkqhGSfTiQyvC1BmtPAkHRT7uxvxw6PfpLjzdHY67p8DOW40G+KnIxIvdkyAqe0k8hFDbhRLyAgEoQMNPQEjVmuGV4bPeb7jUbFeU2MX4O2tooNPxkKuXLTifvf46JcvmL/s1++LD3exzmjxv1owlS2fMOK9y+vixM2aNHTeN3rT8wYbUfYt3/uMfOxffl2p46IIX33139+lLl82bu3y5VDZj0aIZUxedSbieDgT+lJl6utj0DxgjeQQANJ0vijlktxkuO/S0hIdLPS7qC6inJSAnw+1BeKxtc2hyEU8xNAcXo16k6Z6sHuM6W6WBw0DiO6Jqt+rmGOUJBGJjycTGguiBNPT2HhpmL30z6q6h8SGXjb1gbcO1Y17+N03Omz1iccV5c6aeKz/xIa1jr7BP2TNsP/t7eeyt4si2beGBg6nzwFWbmntuuvPeB0AXZoCSXqZk4UghNkQEnbGIgvqqUjhhMQGJnVdSLKKSYuUfhqMdlsSLwdXNoAlwwhyfyFmOUlDnSgF3XQrPIcQBttBIci68rdO8LWi/0mJYIQNxp3WrD7xUq+7ksBPCP3DLkeVPaMdiMjys1MRjE+B57ZBMuUfgIqDkJHmDYiFWQgJNVLOELFpfeVbbDmkQzX9Mz2EHX1NfYgeFvC+mo+TD8l5eP4oWUByHUShgW4rXigSAo/C6WL7iyBXyFXTU/v106/79ws4Xkv7ya/IRfF6zVgVgg4YWSiPaHpbP6E89b6ivUjdb9zE8C1y4/AbXrRj8Dc/S8qUy6VsAGGHQszAHGOEoAozylF7SAlwxYsASV1qP+RDmI8zAFNeIcSChhRFIBDhyUDlwNcKl8AMkXyaEKIRSDw3Fwa0XAIQ1jgRVylR+fS85uv68Ad1AdOMvGj7ptOkjz6DsExqn3ZTsjpc/fvryd0akTp245spZfX89cebCqZMOv/LTT8i7NOunvmW5nmTIENCdnB3piSmkFujxot00QwRtSBnd4WNwygjBRzKVlxUyCMU+lNtOtdqqV/uMvmgwaqvp6/OqSLFOgrPVaEYU0ky9rzbILntDSa17Q9NgdP4l/pyr/gSkPq7l7UXRWE88q/oNayWGhO4NoDw9s7pd0+uzRnNM1ElCg+F+xVHOGT+JVxBZldDe0M66QcjLYJzIyCo3OHGBBMGjd3MErqggVPzQ2LspwIPJED99j15NV9NNPvsXn485v6jH6qk3bggUf3H/sjWTZEvG2j259Aabj73GnmKvsw1eP4SY9KQHB3cb8to8toxNlDY7soP6zEjSHpFU0bnL6G66RaKshM18jz0zdeyECV88w2i6sbfS9vTs4e/9ic6lN7DJ7DZ2O1tQE/tt9xT9mi69fHXTMMkm0YNW21NCp2sJsWyAuOMFjDNYWDXkXAZVWnOq3ZNOp7m65V0+gp7MhYoeTAn44qLAHsmSzRoyYlKEMJmmZlAFDmCq49ZIKBCXE7UL6WOA4B9ZyHzzB7GaQfMr6Ji71a1e5evDHu/Wrf7nn/dvleZIVNh/HxhPCMYTAIRdhTEnQExsyQ9wXFbTvYoDRWnNl5UGrO66fJlM0qgu3VK61GIEwRDK0lgJKwLd8ME3n093YAiKw3E8ZTjANqrhJ0eRGS6DWOWVsP6l+7J6GXe+VdxYFBFGgTytuikTr+gUcariIsLEmwrgtM/GjRvpZ5TSikULVq9mn7Wxb6h72cqF57EP37zgsssve35rTAnF9Oefm7+5pvSRi97YtXf+vEVLXpwzc/6cDry9D2y/nEwlubIC/YqJB3iFFsxBQzjNidPtaaNY5X4W0Q8WowylDPU6WAYURRFL52xFxaj+QAmHOU0Ic5QI4DfUTamMBkGdew+kGU1VQHcb6TJafT/1TXs3Vrd62pOvvPzo5JurY+9OZV/ez95n10vbG8DF3nrxfLZ3Z12afbY7s5t9mq7byfYuuIj+DvUK5diD45kiMoHkPEiFF6jwdJFiUScpUr2Yy80LdHmF9wL3bkQ5UhaSMZQi7RhJ8NJFvNosoJnMP0SddDq7l337+lO353K3PyUYzrawb79ih9gDe9/e8s39bwtewziVR2CcQbJJaL/hgzGRwih5lPPLvLatmvCTH+TtnU6iDrq8RC1YSIgTgirnhITUh15awpI4SYMOYpTQ/WkAo616II3ldcNu5nQ2jaMAAgHNpNd5DL2It0X1AjI8pFX+eK+b9aSfswBtce82CV3yV7ZuH5vzV3Z+O43bgUaNXE3aSYMshc96GA7M5ZAim6DIUqDI4yQWoMiDFPnbReNI57wSUuTV7PjuhvxP8nISCU9zUHgcmFpFpcnwFIhxdCGmg5ZICChRrgFCqihj0qYOKs7dx86LbUUaUmATX/K65XlmftPZJvLF0XKlU07TYR4RTGsAIkd4ZhopBoiMmU4EbCTnVsqzvNxtOHhiECzn5UjDHdW6pATHt5XmJqSBW0uKLqbdttCS2e/U1qyetP3t15+Zurj8dfrtcHbwdfYuu0nKpcGX37Z4Fnv/6cpa9s9PGnez72PB732vtL0xbAm9QchItYGMyshdphcOCS8cjJSiF0ap6O4MCgaySg1O5aN2Lp8o0hzj8kF0CclpCZdPiRXEUQr6V9JZ/0qEx3CkjQBwJVCEvwVAknownSsK8IIF5OR6OG2Uo+yi3McHwMcrdjiS/dkO+YWsgK5QKTNwJGompiylGZukCZs20cSmTZva7oHM1RSpHmMz6d34efgApq90rRAv0N8MTmMd0O8kwzvpqCPdro7g3XilD8i0WzADKdT48CLJ3olGs9LXMcpIqHnTJhhT+yjw6fDMBOjUjfDMIrLAjDO8rhFor2s4uX0omFpy7xRp4dMuklBwsO+cj2dePg+WlLid2zC7j2ISJoESBUCrHFjR8Ea61DBwYMg1zFiquzU1JiRaes6s8Us20e2bNrHP3/zk6ivoXerSMy9dLNfjgI+89db35y562dbusyy/h3GXkstMXQkKXQmES36uK17UFXsx6go6rQZFlKOAj1GhLlHOyiiysgRYGe3MyhgqQTFXAhA94iMNYwhE/K6KkKH80y5iP02YejDxlstp0WRp8B3sNrpuXdv26ezff7ylXRcuphtcul7CKtueKt661UXvYYu5XNBfXc4xyVJTF5w/88nurs4KQiDVfZwqCBogOCTCaUff5Ozsm5w+1A5eX9OQNGfBN7lRux3ZTq4W5VPwsjQJ2rzRs6ddgdjD7MyCLKzTYKwxcl8hfkQyQhpef1m7NBxcGgDMOVKXRMklamstMD+GI412HmmpCIEetFJPu5VC0h+C7CeUynlCeNLjhJPeNMf4pei2ihHfb7M6IqLm4dfDoIIKULnNZg8X8/mVAoE0Q+MFy20KVEMqZg2EuNw20kvpUpUul6JovxtLVbbyGXaJWmoa0OHXlIaCCe+XVtPDLypp2rZqPzflTr4sQq4x9VPjHAGvIrjh4twwnKCaVC/i/AhhPZTzIhRBXoQ68yLEgya69JzGLV3zwjV2jbsA4ABoaJ0RQoOzch31mzSDTQaynWVKmwuWF6dWzaQ1KY1SheF92JZXTRqP9KCyhYs6Jr9Nj/wkaJOwJmJZ9P9RF1ecoi6OMcUEL5ApYEDxA4CB9EIKDaFn0WpaQ89l69g7ED7W0+TDD//t0ccfeeRB6ZUwPYHezWaynWG2g82mf6CD/sn+RYv/WfQRjbJ/f0IK2MvG432UXNQ14nOwFe2MnT1+Yi1E+ZL2KO/vHOV/Ht8RtCB8Lu0c36N+noFj2OwMWdIEYHIdBW7LnRGyFP2Jxtmen77btOm7lZdeuvI7M+offf0Nxp6IbZW+uvqMM68zee633A48D0D0H0VyGtITKfA81hHyEfED3I+aPMc4Hw2CFngUDeM8oCunG+M8Bn/dme0khaBktVirRNZ2fFlcdzHt/Sr7Y/XY6v8skSfZ3+c9tfmAzXE8sZhymQpyqSR1ZLNpGWFuGUYonjaFU9dZOOUJLpxypLEHF04F0JhI5yq4cCoqUTgVnYVTwenXq9McAEFo1LhX0cJgJfVoQ1Ez2SlH+5B8UeRMQsNUp+640jNTHQA94XIagsQXcXZ14lhx0m9+oNHl569a0q1HcsPNy5ac8eWmTS+uXHnR8teEXD9+/pw/pLsZq0f2arJY9NtWTjzrIpldEdsq91w4d+4Fwm/gnNNmyzOQk55nVn3jhWoah9XdeVGpJI0aapRZeZqQNMu9dfDphWzHiGH+n9TyLn9RvFr4wJw9oGZR8HFMH0pwOnobsYZ4ZVv26yovqCWbOyBeezMDFhSrtUyEF9iw8aEHPY32+Pg+Gpz9frdu6yasWH3dfV/9yN75+gHWOuuj8h4bZq249ML1rI19p6SMffKCSazl+aLk/HEjT20a8sG2x9455zTa67Vkau6EUxbUn/wq0lwDOtGXx7rzfj7DgFaJ856FCjDvGRKBDtTdKzjgKhSB2+caOk00YJFMwenFQsAjkFEYVldWFIU5BDehm7XG4t/rYoc2td29iX3rUnrQq9glfzzM0Msr0h9hrNXg+z7nfUcrSC5CzNwBB6f7eH9RzuL1p9Gnl2IPkRgVVz8rzrlF+aiiRIwKwzAYbC7o5lNGfrjAHcRDN/h27i/dOCeHhVACiYMRKOFjNgNzB4zCL2jE8IWH6Y3XXLcJASh7gv3EDrPtFgJOvM229uabfiP9EOPH37LvqONb6Qc+jw3838h9ZQ8xnyfocQp6ZIeb0+NPiVSGYKLG9QUfTCOZZoF7aJxWSsFzqeRXNSqfIwVXsonsbTYBHx48smHcGHlRUNd9h33KQXgmpPTW3/H4eAXJhZGP/lAmwx+cs9rcmYz5cA7dMEBifMPuqQGPfVnGm6asPT26ugMiyo8WPbTj0Z2jvyT8vB/OB3YYdi+ct+2QyTbVHghiFxN9WLXa7P5AMPSzvqaQNRABKNAcKFCSgFeZVHT1n1Sq7aIB9d6rpcgK8HpfsW9V9i187EKyIkc+ovI/j0SpHIvouvewV37qyEDlK+RpHHh6CdeTycfi0ygiItXEpxY4ZTOJBI2xtCDitLla9WiaK4ANkPM2SbYX83I49uAZjiIznNsF40u64E4nflxMV7HrVkqpC/d9dIHUsJJdR69b1fb0sk8PXLC1SIpI9mJdd7ONdL5b14vbvm/7lEPP89haF88zkzD2sTD2EDnVjDR+sEevsEHdbkrG5uSDDqf0AA/1OQ9PGjw+0OIOtMaTT09A8z8oW1SbXeJkEIySloIKBTIm200rBDBSfeFH6kfLpepL2DJMntjFyG2NVdLdGihTW5C9wlOnE6UPcbwjAStvhvG627GyHednSAEaiQKFjH5ULcx+U91T4LYCPkThjXrYzGN44VOxcB3XnZoh2cGXugBGWd3cf9pxPolmRduDjQuCxq2JQDxEASnLI6W/s4bInrASbmumh4t2h29VmnX6m3WHd+rsPOyZYbrUX91IrJDtieAtgX+zttfPsU/L6iIe8HJS2rBYWgvf5HShtK7FQwktE7qBGjfeyHTrgXd+fPYdHjtcR1fLawr9DaRrf0MgTuMuWiHNYXstOu9voMTJdPoEH8sg0b9iKGIsxByLtQUem1fFAFSfQSGc0hQcFQZlLdT7IxktgV0lzptvpjk2ZoXa750fQviMeuldeQrvUWjvuXCkCi2eYHIJuTphlSEqv03r/nWPTbX+QXpX2tVWS2+vrGTzREyceXSY/CmvjEZN+cpmCtSJwEw8FJ8p33Tk/Ef53wxSHpf6W/5OFFJOeD8Edq+Ud+pOcrUWWpKa44HEIIn2fuYzyw6VfSdwykiIw4OVMSRBepINJBfHp1aDBmGjqVEMj9coHNjgjI1DcJvLXpfvIcc1gCo9sJCX4o9JipmIJPh6Fbsa8Kg7RZTCI3Yv0DWc9cs5tTiCkJBmlMRQy4qjopmuGpvE9B5+I0SyWXgcnA1mdQ1nw/j0Xz9zcsJLE804TRsOaRyjxHtSUaIvTIXBNSMPfbZ++tT0mKLAB3TcaytfOEzlaWyry29pXD9n82M0MXzgiWfH1s+aQ+tvvfesMZMjvmUHe4989iE2uLhH0LW1JFvWf+QDdzafkK27Zwrn0dFPgUeT1CKOSSFy+zFyuAvAFKfCEJjyKSJF4FO/wKdSOufnYc6PcdBEqw4TrQbRN/iyelQzVIFUxQlDjfHSGYQpPQDEy6BufGJa47Pu3aqtCY2ak4BiviZMn0ytnvTqO++8fOqaXqEjNFFy6klLps86b+jsEstCvW3r4GHsBdYW+prtHnvy1ZaRhz9NN25eF7rjb9km0B/IceSvQf5xMqJTrS1YXujtyCnUnJp2Kzxi29GntJfdkBRiuIMCa7UX0XDKMhwJmAirzJxNj0eCoaBVtVaSIdT94+rXT1I+7xUeVHvJgtnLx8ymNvniy5/4mv0kuWNf0sYxw9me+wPF+ZtivzFmjFItlk1nn0NpupCXKXeAPMLgwS8huSAx8xw+ueTBNlEq8KRuT2FJh+pVfLwRbI/1YbjB8rkbXHkZByRlQJPRDWRSFsGsLcgbUgyfhlLxeEW5Noqw2VDi7XmnTeQUfGJIlGvBq1d3npbVBLwcsvuF8Vc2bNpEk2vYheHMDdOe/5AmTz170OxYbNbARXPp0RAltO/wwfSqmP7Tg7GtV508hiYP3vTHxgb6UmP2yd+356LyDyCnYkAxE01EhtVrC5JaIbfmS1wRrBCWILkJ3oHkcLTmSnl7XCn2PiF6dpQiuuJNH76IsDGXULNAU+/m3pk06FkZuHmuX3xqq5LQSNycVadXXfUBld7/um2lZLt88WlXjBo75B+rP2X/pj1lumDK1PGzKav5atNG9sO+zeqi66u755t+RXvQCyzRWedegr6qH7g2l1oPWGGRifmLRaGAUlE3AH+sB9LYFKWa2XWU9/qFLDyhDUXbW9JF5SAaKqBMeC8SUBK0kYrcVNV0u4CRor/U7PMoo5lQwgzB/e5688mq0T2Li+pjw0fs2nVj284b5cWvrHjoWafjXUUdM2LFK21zMAJLd6IMxrOTlUqQQRnkdMvFPC3PWmwwfKFzNTJv6QqaORzoHE7RxnhpWk+mufFjZhbD2UtUMD2ibVOC7hJMTxyoWsQIuoVjKOH1t7gfHKNhq9Ha53K4xjVneD3x+P0ApuKN3/PCjOsbQox9c2DCI2N6D1szZtFZva485bk9NDnn7CGzSktnDV40z1S/8Sdfe/ifLUfrq1+JJa5cNnzAIFr15U1/bEjRlobeoIKUVAD2+B5srgz7iDE4YGEHlC3n9BRxnIfkBzq5wRjXwYhwgx0V+VxppKCR8B4FvwgW6RV+MefgtQcHhJiclysuzjhgcdrwRjhQIZAaIDIszXLxopf0m13YwktCXBCSFa7R/FJBt2dumf7np9a0vXnZtKkDZpRf1vbmjegbbz154r4D7GQOsh6+7MweNW0P8RToUm5z1fC2FGi2A+Ka1rXzEDUW4SEP8ihtDzZXYald5pHw+P2H8K4CQd5juhDNtKwY592r6Y41bU/fSJPy9fqR33Ld20zfeP99jEN72Mn0MxiPBoj1RMggcQx2RKwpDmgA26EBYf6CIwpzXONPY/sNVvw7ckbURgAEstAdnllpvDsdYWrcE+5Z0m/wJrrjxW21Q7bTJJu5R1UnTpZviemH73jyNZv62bvvCryCOvEojCdKzhYeSfdksDs/5/aFUCesOECVF2zb1aIkpRe3R8dgMQ8zYWBSMQ+UxZxJxWDbotykFmErgx9nMwXDoibDMs0cSssiF5DNRjoU9OD7TpWCVzxNtXOZq/+9l5qSPrLic8gBytghNj+ydauDun5olzOnQ1rM5Tyyi5TbB/1f2kpNsTqPL1YY1A50LDAKdO/8qSIvnAC+JENeJ7lePPeohFywARc0BOPJnsmIsCk0s1qQanGHzlG9MaWnW4x6GE99GgdRn4LxpOvxMN0LTKreZ1SB0VTABRVV7cWjKl48qkrABRWiMZXPanAf6sOcPOQr+FejCX6tT2OdXMryiXFIEiqwiwShm6sYA0htA/qwdJYjlUxWp3CxXeTtcd5KF44cxyKDx7fQMrrF1Xj7GQtv6Za+8+w7/3Zj2xuXjRt7wowSaXnbV8vHjes3rQwFCTZx85hJM2dNmfvhR+wEbrVPXzynuSFQ4mGq+LpiXn1t2yPCbgo6+h332et/0W914m675zqO2/qfHVaktMA8r3aM4yK4cATYVVCTyC85ri3u3nfMvfsR8FyXTp3Wd2b58rb31gAbNk6c+eoHrJbT3LJ4Rqqu7fECzaJXrT/Q/LO6Nf2/6+fmMI4AesOOyKouK1cGUu+XB6mXffXFV+wrmly4bMmZZ51//kLJH/qaNrGXvwkdYq/QzKFbtuV/G1r70ENrRf8Jm6Osh3FFSBVZQwSELilA6MpOMuBtJwpWpnmDR1jM8BalcxpflKaBhubCPB0JB0Egmug8LPR4aOEC62MapCOoq+4QNruGszyqAsYmlbzchN24nYXQjrELGXoXnF1L7/P0+vW0F3bvfm7SVakb0UsnSmYNPWvegjNPnFUCQrls2Cj296MkdJB9MHAAew4LUMoJbU/07HXvTaHfP9k7zXEc8GAT8CAEGdcV5kxkcRcMUSEwBLYZO4H+JBdVGOgPc73TS9O/oHpo9l6kXwkAsQ6NI4oACtWB7a/FnHpbxc/RhCD4+PB16rUNkTZ0Yb1WTTDB68yyshkd4HXMr6786RCSS3v3HwDg9eZ7Uj3pvl6N22/j/nUY4L5hnOaFInsyAmKGQjX7/WJKXSf7g8AV5DMTOW+wfVoi6C2UDnmlxRs0ZUwMZ0AAWTCr0M/NKiJXd5jTMDCnbivGQhJfvmLQKeE1bc+gLd1xymyrhX0np3u2fW0aEa9Py+8po0gtzmshVs3HFdII44zzafR4GYxJxuG7xGkXjwYuG2ZH3UXJ1t5RtHaYRWuAfdtKSmM1CPeS2oNyp8I1lu+svGrUUbk2sN2/o2zdu3NS1b4GD/Q1RTuVrXvS0/a+dtm+QfIz5bEZzaOnT171ws7Dr1z6xnj55Zro9IZps2Zftv1p6ei1zw5tYt9cU1RxUmPD4OKajdeu+9uIod/cGA4Nau41rKQaMV+PowekVy1DwF7nmJrqMo1Utwiwbk0XFucoSHgR2ipfnGMRi3PC7YtzwnwuL0zEBB4xXAGBckFqXgHSNd4RL6q9IvXo1qT12EwTTz7Z2CNWX1rcMKfPhj8CPKd29v0rbe8O7G1R3/J6781LNViHBJ/3otIXPN5FZnZkhbFyZdMUc9BuXtHjE7OiaK2AjkWV9ko1ACiHGRUdvoJ1cbfoUIS/8Glm9qT5hdJZefsYQXmJgrU5/q4ZIRASv5Amx445aX7FFVfQ5Gp2aaDx93O37ATta1uy/Iz67tLwGId7142a8P6/6HaBryAdV5YATZ3q1fR/rVcHIpmOKm85PbDg5oAaunEhPTCbPcVa2Q54sh5gpQsW0I+Duu49crV8MX8mYF71JHhmBFdNh8V8rrBNq/u4tWp4MPibbRZQX7Gizyx1ZgrlTjnB/1fTT5cuUF985mV1/jL66eKPDr2gvvDNxziMMNOkB9tG0IMRXfccuUq6qu0S+ZJC7L6ey3Tw8WvL9Hi1ZZEEYgX5QbvDGSlqnwg3y8iR5s5l5GprJFQxn3Zjn8yn/5p3913zaetc9imtWsC0efdtmbLVR0+nkzX9ftfrr7vu1zX2Z7bJt/U+13vvO+/j/IpCTrgZxliG/OLicZhcsrtgQLqWEhE3lhJNNnz1KPdWBhZaC/wqp6awuLqYWd1ASqOS/6JbvOqWlZJ/Pjs/dfsdVYN7VHpizhFjQnF2P3IvyMaNofQoCvHwxxfc4XL+Q1KGN03g4oTxTQXf+z6Mz43zOO01Y95W4RRrmHj0lc0wjE3dfO0BrxpjyTinWNAUFJswELN6nHPybMJJRDoDkAHbRuy/UDjWROFYmyrJ7HvnXnlu24+0p2vPX6S/3EyX/Klt9Fq2lusfu1W6SB1AYoCMzbWWvM9T9DwraSNoQwvmTRDBEu5DiEEJP0Bm8nDN/QeuuDUnMzHz51OZM6bc83SfySdNh38nTe7z9D1TJPWFxfNf2vJl8+3lm5e/tPCu+tRdC15avrn8juaDW16ad47g4VXsa5rh9ebKjvV0WMCWeT+y+VEoQGsZ7aqt7Gv1yR9P5LXnW6WZBXoiqXy4gx6Z54slNsQ5nJ4SWRMlgHDEDNAR7G7nix/48JsFOZkQr6mpVucpw2bOnj1z2Cl9dt47ecaMyffufJGTcWd9/V1nIhm3N3+55aX5i184Z95LWw42Iy2n05XKk3KWFJPRBCItCn6bXQ7beDWJ6lEeurDBtFjMNrrVVqMEZV6siU4gGJ0Pl20VYy8w9om53NmO6CSiUIRHJTNOnf7AdRM3nNwwqi4z8kXjmklrx6RH9Wj8Fd3xh11DTqyvXjii5K73Bw7rUbNgOOf1uKNORbZ0I0lyJtHjqXxErI33FVbJF2p55vx/XNSYK1TcwyFXEefJjsMs51XEMUOJ8OIqHpZXZtGF55zRUixCWwAlOYQJNvrFAvfjlCzDfJF7N2nc8489v+gv/buULO2y/OIdzz/+nOSOvUQTNfvfd5w8oEvZcu1bkX8dSNKE0KMs+LNZlmeBtodILoa2WC4yOzzOl5jmaM4F5zxqoeknT2hMddfpfhF0g2nOBKkF19rkJH+hJQDeY2Ckkk9PYOczQMZcONEOkv0+LsdSa6teavZGOx18RYUD0Amyy5/gPUWGE/Gj6hFgOZo1mz7MUlo1l3P7RgCReCgO0raKRYiZE2hTdXaj7asXd32uSOzjmcOGj3PQ09m9Sv8+dI9rz5ESRyqlSKP2tbx5cM/D6pwZyxe17Js0Zm0WjH+v655pcwWfsE8d+6wS5PfH1Al/Ni+XLy0rwnV5WsYoVbB4mK+I8xMQFir4ZB5H0NEWPXZsGdGLTEl3rSRW8DZKs5iIWDoUPWZGL37cGb1MKM7/m8v5xH9aKxUNfUp9aqhUdC/77BB7nA5lj69pe3Aje4BOhJeTfYbTfW5s7XFDGGw7cs+ld09EBDrx7kvvkRSeM61VPpFv7tjHhHPABF+K2ThA2mfUDBmciSy6AKy21k5rVDLwWkudrdSpfPIy/OOzTCOPHrC0WJ4hToj2TWSruVLDq+CUl1gKEOLH+UydXXbDh/ilLoO8qkuBYpYm+Q+l4ockT5eTFQgFe3MHKTYEwX0DisRuC/itxmf05Gui8r3EifK03stn+DsWeDTD+HvWaP6H7N6QnCzNcNYn60AUqstfTsytA0Q/D38P8JXHGl94bG7I4KUJrqIFS86AJYNTGknvoDW0mm5mc9h77B02dyWd8u0hOoXdf+g79ud9T9x5u6FIt0yfPvv002dPn3aLpOi33/mE9C7tR3U2jj3LnmFjaI72Zz+wDfRMaqNWvqb8iQsfaNm8Xp096folK5ZeN3GOuuH2t8UaB4Usk+fKv4VjK/HgOqAmmpEDiYD4UGjRYwcPPrZUfCyjvw7QX7Pz2JL2A9J1PTnpvGAc/ildZJgm/cj2/yzFhgwXVoP4pYFLsQEUXa9J56P9+G9R/lthH42u0kuLb5m0nvbhOl69OZ1PinNl6YJsk13kiPtq9EjjYj+UI8959ArcUMPL9yHRM1oeBEoq8Kd+ZiH3P0iVanG+Q0QhoocSIibW0WJa6E36ZdnSKlq84a99+/Rtsjo22pUho+64dvjcMadd+d+E2zZTnnDtZX2nlMcWj+xTOzjkC43v3nv4ULaV7urf51d9QT4TlMelcXwOtpa09+/8fA7WkLHqL4niSgmNR+iE52iTxD5THqcOlR3hsp7Imug7RCVe3FVITF9xGGQKxpfS3WJLAg1XfLnbs2Dsm8EinVnRgJTeKrLDas6cieXvOwdNfvg+a6b/oGtvyjonjFt0xV213WvjqKODyAb5fvkheKrQ0YCcoSGaiIvPQV9++RgtYv9+jP7OPNpAb6Zr2coAW9l+AGO3iPVFVjeM3UeCpIiUkmuPu8qIpzJiqVGosNQIgLJenMFlvno0zZuWtRaO9SDIF/PlymKVfFBDh+zyeN0hsVjZiBRhX78/r9icjjD3FJ0WK4V43vbzxUp8jZsclxNoUD9btcR8oCxOvnZpPnV2Xb6kDn755SPlEqV7wYtaRI+o1QVUeghoMsT280nORcxVe0i86Fsuk7FOr8cziLP0ShHCaQt25m/zBijgLz8QGxDEQvq8LWkvhpNxG1++lLSJEB2HtHObyxIu43SWQaAGe8JVkF1bTJG2Lq2NeObnraZW6vyi0NtId1HnzztOlW1A7I1d2hvlGUC3IvrDQNYEpIxUbzYjdaF7m/cimL3AOdUXwFyojNMf66C/pAULj7kSXlQvoQBhymwlQHWFDVvhcMsej2j5y4U8hdJ0oRnaB1cnQ57j8KgCpF+ErbcGxQa4YGlWsOg/d5MVIuTxu8oe43HzF3rL6KlmSDX75lS1CmzhBrPWVdypnx2IFlOb3Tl+q0X8Vtve0lnrMypR+gDL7OYKatwCqpyvoN5Waq8EYr1m/2N5LWiCGg5V8TXUlbh0mlfleSoUyhpVxdhPZfeG29vAG5Nij51QkIiqkZllNjUSiJjmDgvYWCftefDzs2jdP98dvb6qd3JR/1GT2dvnjB02avbWmHzFR99t189+emgftn/NE4/HonvC8VGDh1P3TdOfP3n4lGsuOPww2ATvKbG8AEQnSQ3kPc3kLZKrRBb0AF7wadOo2diS89NCGxPHsXa3HSNUpd/NN3xCJWnMGN1AZZpAZfqk9KoWowbkXePTa5E/olMHGYmrhIGBHsgEIHcFjJGiuI8Mr5w24qXNoB9Z4FxNLSYtmAo0avDUHji31JyCc6XlyMAo1umTcKj30LDDvsGfC9MMXmRXCnsJ8JJVRvsf2lIC3BTbW1PQDn+5PeUM6hzb3qDShzp/qUlFmQ/W2U90qsjXogZaRO3f8lInf7T0Z/6I/rI/Ai+k+5FjXhufW+zqmPQ4X/D/Xx1S57mDDi4U5g+QEV3mEM6nzmmFWQR6IviirjMJ8r6XX24LtE8nSO8Ie1NE3Y/TK/zQfaYfshVWkfoLmiZRMUGJZug+vjOyoDOyFJyRbvHpFUhsGTCgLCW8kqiA4OoEJ5+AcILC6k7fMVxBF2SDuGQkuQcKoWL5A0J9bDivbzqk/1QtLDik41cN+3KH9J9qh/S3whtRMh1yh/6WL4iNxAs7FEomMEFkgeUoibRPBVRlLKFEtXU6jd5Py9/deJvySfTgN5F160T/yfnKBKnI0sJx5ii+S5JAmHqIL93m4KToGNTYCQmi8vhdwAu7jLwIeTHFJB2Fg1Cn3dGESZ1/8fSpF100dcbKpX261zY21nbvY/FPXLJk4ilnn31KXXNzXY8+WaTxbOVVeZrlRxIgYwlvHFFat/lUt433zvFNWmBIATGkAF9akneIIeEEqD2AAIq3X/ncfIMWQ1Z590hhYB3lDFTbsy+c3md7YyKz8cIZw4zGZIPyw+wbpgxK1c+5Zsrg+v+C1f9ff5PIPdI05SN5ANf3CEF/J8mt+EKAWejua4C/ukcZIE375BP8m3ulaZYP/9vfoIrdSy29+R9RMkf+iv5J7SP2wSJd9sECFGs398Hi9T3FnCA0K21zzhyztqZW/uqpeR8MHzNs/aynOE395DfpKj6v3r6vlu2/7quVQZDfr7r7t2eNUuInrZ+9ffvpHw4TPBrCnqDX0/L/eZ8uXj3L4N4QQ6q7f0fPGvXtsPUzP/xgnrifTObLX0ltnF4H4NWR3EacGfO2vHQQKlAOAZnfHBCpWMUrmKA7Nd3CN7rDHUwUUlCddsYk4u2H8zmPvqPjj+VVJ6bJZIT8pvQx8IzwMZ1IkLhgBotfto4xmftiWAU+0swxmbti6B5Nd2Z1XmbmQmrnanP70QjO32f4u/zm2AKbx3bmN85VPiG9z/kdwJHYU3qgnTsesQOS4Dv2zGKPvw9GEuoQgblvlY+vjewsjuZjBfPUMfIZ00lQCrkOAttkSsz9SFxknFnJttgzGXNbEkN1QGJx7D4lFDtRxWZp7fuv4jpIscQMt6XxtO9TUotbveLBdXyvkndp4q9iw5LCS+hgD7KBHuW5UpxQ3crdi8VFikXnMi4VtXSyD57k9xDZvVTWOacfTjZI0a730aW0eauO+1C8j5mQDf9Z+oV7mhw9IO+1PEvqcI+yaiLmj3MOSUz55wmtdrjrILPKA+9wG8wS3BCWn4uAVolzoTTvVuveYkhqOm2UAV+CRcDOsu68O7KErxHOdS/Db93F2iPsYiNGRTUMMckn8RJZCIrwzcNnnd1m310Ce+9I5967uFkp6zTNRwbQvuvWraP1h/ovHRpqWtJn+TX0L+wUfF2zou+5mVB25Qnfsjfp/t//7vfuL2iZz7vfF7jjei98tV11k6Z97PVRzyc2obOj5N8q2NNvBa+3jojNi6gb9MTGLShn8WIqws8XTvFjopjd5zyMqSBUscmthVdhLTJ213NkoBKODFBE+YiIKxEf7kqT93aEOmyuNBw8rhAb7kvl8ofaZ8cSWkKjGp8hg6NqOSFbtVH0pivW0imbL1RX3LZKPXPEOapl+JlnYjmCjZLK2O/oWW0f0yhl+2l3ynYRvoGG0kfpAzbR1LE/j7XTXoFWpWOawoXfzA9zmqIBNB1vcPh5+IP/Axs4koUAAHjaY2BkYGAAYvHGvKfx/DZfGeQ5GEDgyAdBPRB9Vb5h6f/7/0zZp7HzAtVxMDCBRAE8AAuNAAAAeNpjYGRg4Ej6W8TAwL7l//3/p9inMQBFUMAMAKjDB3N42jWRTWgTURSFv3nvvgxY7UpcSG3TKsRg0hCpdJqgTU2pNrhQC9qaIgZbUCmC4r8u1BYhxD+KLlzoTq2g4kJFISAi4g+4rrrRLpVuhKKg0ninkoE75868984751wzSy/6eD/1NQP13vvDcdvIRXlITAZY566TlnmS3ksq5gFD5i3r7SRtUiDt/SJjU4ybRZwzs7VvMknJltkgYyRlkA45zyrp1e8TFJUrLUXycpRu7w1F7zVNdo6M7OW0+Oyzn2jxG1nrXhB3BQKXosONKzYRyA/FflKRHgLzjk6ZYqV7pv8fEfhlgki7rk+Rd0nFe4pnde0zJVdidaSBmKvS5j9mhbtFqzummt5TMBup2B0sNl002COqt49hc5CcjFKQm7Xv0qlaq1p58uY3WfW2zS0jaq4RMztrX2RG+0tE/UPKu5SonKFbPhJXz3m7mz5ppmT+ktDsWuUKLZEDmudd3VdlubQzaC4T8+4zYSo0uDWMhNlrVlvlBl3upPL4XI00U7DPkTDjsDcTbPfmGLAfyC3kpJ4X/MWVO9QdatD77Cl2Kf9h+5QxewH8JVBHM6QzfqWV+F/h7L39iiO6R++plxvmdiTLHe8re7xpst68+uph1G6m32Y14yeUw3MmQ8Lk2BRySkznOc0WCeAftUd0ZAAAeNpjYGDQQYIxDBMYq5g4mNYxBzGXMS9hvsT8j8WJJYuljWUVyyFWIVY/1hNsLmyz2BnYq9iPcIRwnOL4x2nG6cOZx9nE+YprG9c/7gbuRzxmPCt4uXireH/xmfBN4GfgD+N/IOAnsECQQzBH8I9QmdAZYTPhAuEHInYi00TeiEqJGommiLaJLhA9IBYkdkBcSnyK+DeJMIkrkn6S0yTvSTlJ1UgbSK+S/iZTIfNJ1kf2nJyKXJ/cCXk++QT5DQocCkEKBQo7FDmAsEyJS2mC0j7lAuVJygtUklQ6VA6pPFNNUL2jlqH2Sn2FhoLGOo0rmgqaGThgmWaL5iTNNZrHNN9piWnZaXVondMW0o4AwhrtBdoLdDR05ugcAQDDqlf6AAEAAACYAEQABQAAAAAAAgABAAIAFgAAAQABZgAAAAB42oWTzW7TUBCFj+0ArSgVIOiCBbJYIJCI64SUQpCQKGorUIVQW9FNN24aSESaFMdQeAWeBLFizQMgfiT28BA8A5/H1yVGKtXVvT4zc+fMzx1Luuj5CuTVpiXdYxfY0xxSgX1NadPhQJG2Ha4p1DuHT+i9Pjh8Upe9dYdP6ZG37/C0ZrxPDp/WBe+zwzO66v1y+Iy2/TKHWW36ZayzmvM/OnxOU37pe16h/8PhL9z57fBXxUHN4W+aDVoOfwcvFfhnoEvBE61opKEyatlVwjcBddDt661S9fVcPbOuohshDdRFaipWQze1jm6HnbFDbWBNkJeQBvBN+rSPuNs+his8ZHsKS6oxOeUZh/hE7JjV1C38707kleOM9QyOV8bYw6+o85pecyvSHbU4c486Ph0tIl/HXidaqNuGUovTNLzq+GOT3pilZfiA8worx1uVOsoq6odVHFVln8pC635G1ISbXe3xTfUC3YhKqm8QVaSqJX+/PT2g5tR4M87EelZEz/uYoc/7uIatg2aI3CVqSL+GFj21XHr23veZh4R7hVT1uYHm37dpkkVsk5Ph2dY868BWBM9froj7KXnPk/kk5xjNmh5Sw7Ie06VlOlhw/n/ijpuhLbh36GU58w3jXLE+FVWmln2DM9aCTWd+LjAd5XQtWneKyRpYfUXtXeTxxP+0oZdo+thSbIM/jm2jo3jabcxJT1NxGMXh31s60EJbCh0ZRHAAnLj3lgsUByilFxxAZgXHErQlIUpKakLChgQXILI0fgVlhwI73cB30IV8ExJN73/p2Tx5z0leHJRz9o5F/pfPIA6pEKe4qMCJCzceKvHio4pq/AQIUkOIWuoIEyFKjDgJ6mmgkSbO0cx5WmjlAhe5xGXaaKeDK1zlGte5QScaOgZJujDppodeUvRxk1vc5g79DJBmkAxDZLEYZoS73OM+DxhljIeMM8EkU0wzwyyPeMwc8zzhKc94zgtekhM3m7znE7t84It42OYjp3xlgTwFtlhmnQ1+8YffUile8UmVVItfAhKUGglJrdRJWCLs841DjjjmOwecsCdRfvBTYhJnRxLu/PLaSkH3lN4saZo2pDSUKdu0pizvxr9BqSsNZVLZpTSV3coeZa8ypUzb6uqvrvteL+VLxVeLudWCXRmWrWk5s6Xi2/JhWpm/JEFfUQAAAHja28H4v3UDYy+D9waOgIiNjIx9kRvd2LQjFDcIRHpvEAkCMhoiZTewacdEMGxgVnDdwKztsoFFwXUTsziTNojDuIEVKsoFFGXdzKS9kdmtDMjlBHK5IuBcDiCXUw/OZQdyOYTgXDYgl/0NnMut4LqLgbX+PwNchAeogJsDxo3cIKINAHM+NoMAAVj50CUAAA==") format("woff");
}`).attr("type", "text/css");
}
function applyFontStyles(element) {
  return Object.entries(styles).reduce((element2, [key3, value]) => element2.style(key3, value), element);
}
var defaultChar = "x";
function calculateTextWidth(text) {
  const width = text.split("").map((char) => {
    var _a7;
    return (_a7 = widths[char]) != null ? _a7 : widths[defaultChar];
  }).reduce((a, b) => a + b, 0);
  return width + text.length - 1 * letterSpacing;
}

// vendor/taktische-zeichen/text.js
function renderText(svg, text) {
  return applyFontStyles(svg.registerText().textNode("text", text)).attr("stroke", "none");
}
function createTextSymbol(text) {
  const width = calculateTextWidth(text);
  return {
    size: [width, getTextHeight(text)],
    render: (svg) => renderText(svg, text).attr("x", "0").attr("y", "21.5").attr("fill", "currentColor"),
    cover: false
  };
}
function getTextHeight(text) {
  return ["g", "j", "p", "q", "y"].some((letter) => text.includes(letter)) ? 28 : 21.5;
}

// vendor/taktische-zeichen/symbole.js
function applyProps(element, props) {
  return element.attr("fill", props == null ? void 0 : props.fill);
}
var drehleiter = {
  size: [35, 35],
  render: (svg) => svg.path("M1,34 L24,11 H34 V1 H24 V11")
};
var hebegeraet = {
  size: [20, 30],
  render: (svg) => svg.path("M1,30 v-29 h8 a5 5 0 0 0 10 0")
};
var bagger = {
  size: [35.5, 23],
  render: (svg) => svg.path("M1,22 l20.5,-20.5 l5,5 a5 5 0 0 0 8 8")
};
var bruecke = {
  size: [41, 16],
  render: (svg) => svg.path("M.5,1 l10,5 h20 l10,-5 M.5,15 l10,-5 h20 l10,5")
};
var raeumgeraet = {
  size: [30, 19],
  render: (svg) => svg.path("M0,9 h21 m0,-9 v14 l8,4")
};
var sprengmittel = {
  size: [16, 17],
  render: (svg) => svg.g().push(svg.circle([8, 9], 1).attr("fill", "currentColor")).push(svg.circle([8, 9], 7)).push(svg.path("M4,2.5 l-1,-2 M11.5,2.5 l1,-2"))
};
var technischeHilfeleistung = {
  size: [38, 10],
  render: (svg) => svg.path("M1,1 l11,3 M1,9 l11,-3 M12,2 h15 v6 h-15 Z M27,4 c3,-3 7,-3 10,0 M27,7 c3,-3 7,-3 10,0")
};
var seelsorge = {
  size: [20, 27],
  render: (svg) => svg.path("M8,0 V27 m4,0 V0 M0,8 H20 m0,4 H0")
};
var bergung = {
  size: [75, 45],
  render: (svg) => svg.path("M0,15 H15 A22.5 20 180 1 0 60 15 H75")
};
var ausfall25 = {
  size: [45, 45],
  render: (svg) => svg.g().push(svg.rect([1, 1], [43, 43]).attr("fill", "green")).push(svg.rect([22, 1], [22, 22]).attr("fill", "red")).push(svg.circle([22, 22], 10).attr("fill", "white")).push(svg.registerText().textNode("text", "1").attr("x", "18").attr("y", "27").attr("stroke", "none").attr("fill", "black"))
};
var ausfall50 = {
  size: [45, 45],
  render: (svg) => svg.g().push(svg.rect([1, 1], [43, 43]).attr("fill", "green")).push(svg.rect([22, 1], [22, 43]).attr("fill", "red")).push(svg.circle([22, 22], 10).attr("fill", "white")).push(svg.registerText().textNode("text", "2").attr("x", "18").attr("y", "27").attr("stroke", "none").attr("fill", "black"))
};
var ausfall75 = {
  size: [45, 45],
  render: (svg) => svg.g().push(svg.rect([1, 1], [43, 43]).attr("fill", "red")).push(svg.rect([1, 1], [21, 21]).attr("fill", "green")).push(svg.circle([22, 22], 10).attr("fill", "white")).push(svg.registerText().textNode("text", "3").attr("x", "18").attr("y", "27").attr("stroke", "none").attr("fill", "black"))
};
var ausfall100 = {
  size: [45, 45],
  render: (svg) => svg.g().push(svg.rect([1, 1], [43, 43]).attr("fill", "red")).push(svg.circle([22, 22], 10).attr("fill", "white")).push(svg.registerText().textNode("text", "4").attr("x", "18").attr("y", "27").attr("stroke", "none").attr("fill", "black"))
};
var tendenzSteigend = {
  size: [45, 45],
  render: (svg) => svg.g().push(svg.path("M5,40 L38,7")).push(svg.path("M40,5 l-8,3 l5,5 l3,-8").attr("fill", "black").attr("stroke-width", 0)).push(svg.rect([1, 1], [43, 43]))
};
var tendenzFallend = {
  size: [45, 45],
  render: (svg) => svg.g().push(svg.path("M5,5 L38,38")).push(svg.path("M40,40 l-8,-3 l5,-5 l3,8").attr("fill", "black").attr("stroke-width", 0)).push(svg.rect([1, 1], [43, 43]))
};
var tendenzUnveraendert = {
  size: [45, 45],
  render: (svg) => svg.g().push(svg.path("M5,23 L38,23")).push(svg.path("M40,23 l-8,4 l0,-8 l8,4").attr("fill", "black").attr("stroke-width", 0)).push(svg.rect([1, 1], [43, 43]))
};
var beleuchtung = {
  size: [15, 20],
  render: (svg) => svg.g().push(svg.path("M1,20 v-14 a5 5 0 0 1 10 0")).push(svg.circle([11, 9], 3))
};
var bett = {
  size: [30, 18],
  render: (svg) => svg.path("M1,0 v18 m0,-5 h28 m0,5 v-18 m0,15 c0,-8 -28,-8 -28,0")
};
var verpflegung = {
  size: [17.8, 20],
  render: (svg) => svg.path("M10,10 l6.36,-6.36 a9 9 0 1 0 0 12.72 z")
};
var verbrauchsgueter = {
  size: [18, 24],
  render: (svg) => svg.path("M7,24 v-14 l-7,-10 h18 l-7,10 v14")
};
var trinkwasser = {
  size: [28, 14],
  render: (svg) => svg.path("M1,14 v-3 a7 7 0 0 1 7 -7 h20 m-15,-3 v7 m-4,-7 h8")
};
var brauchwasser = {
  size: [50, 17],
  render: (svg) => svg.path("M1,9 c0,-10 16,-10 16,-1 0,10 16,10 16,1 0,-10 16,-10 16,0")
};
var elektrizitaet = {
  size: [17, 24],
  render: (svg) => svg.g().push(svg.path("M14.5,1 l-10,10 h10 l-10,10")).push(svg.path("M4.5,21 l5,2 l-8,0 l2,-7 Z").attr("fill", "black"))
};
var geraete = {
  size: [37, 14],
  render: (svg) => svg.path("M6,7 l25,0 m6,-6 a6 6 0 0 0 0 12 M0,1 a6 6 0 0 1 0 12")
};
var sprengung = {
  size: [10, 17],
  render: (svg) => svg.path("M1,1 c0,5 3,15 4,15 1,0 4,-10 4,-15 Z").attr("fill", "black")
};
var transport = {
  size: [30, 30],
  render: (svg) => svg.g().push(svg.circle([15, 15], 14)).push(svg.path("M1,15 h28 M15,1 v28 M5,5 l20,20  M5,25 l20,-20"))
};
var fahrzeug = {
  size: [75, 45],
  render: (svg, props) => applyProps(svg.path("M1,44 V1 Q37.5,10 74,1 V44 Z"), props)
};
var fahrrad = {
  size: [42, 45],
  render: (svg) => svg.path("M1,21 a20 20 0 0 1 40 0 m-20,-20 v45"),
  deprecated: "Ersetzt durch 'zweirad'"
};
var kraftrad = {
  size: [42, 45],
  render: (svg) => svg.path("M1,21 a20 20 0 0 1 40 0 m-20,-20 v45 m-10,-20 h20"),
  deprecated: "Ersetzt durch 'zweirad'"
};
var zweirad = {
  size: [42, 45],
  render: (svg) => svg.path("M1,21 a20 20 0 0 1 40 0 m-22,-20 v45 m4,0 v-45")
};
var flugzeug = {
  size: [38, 15],
  render: (svg, props) => svg.g().push(svg.path("M19,0 v15")).push(applyProps(svg.path("M5,3.5 h10 a4 4 0 0 1 0 8 h-10 a4 4 0 0 1 0 -8 Z"), props)).push(applyProps(svg.path("M23,3.5 h10 a4 4 0 0 1 0 8 h-10 a4 4 0 0 1 0 -8 Z"), props))
};
var hubschrauber = {
  size: [38, 23],
  render: (svg, props) => svg.g().push(svg.path("M19,2 v20 m-10,0 h20")).push(applyProps(svg.path("M5,1 h10 a4 4 0 0 1 0 8 h-10 a4 4 0 0 1 0 -8 Z"), props)).push(applyProps(svg.path("M23,1 h10 a4 4 0 0 1 0 8 h-10 a4 4 0 0 1 0 -8 Z"), props))
};
var beschaedigt = {
  size: [30, 30],
  render: (svg) => svg.path("M1,1 L29,29 M1,29 L29,1")
};
var teilzerstoert = {
  size: [30, 30],
  render: (svg) => svg.path("M9,1 L29,20 M1,20 L20,1 M1,9 L20,29 M9,29 L29,9")
};
var zerstoert = {
  size: [30, 30],
  render: (svg) => svg.path("M9,1 L29,20 M1,20 L20,1 M1,9 L20,29 M9,29 L29,9 M5,5 L25,25 M5,25 L25,5")
};
var teilblockiert = {
  size: [6, 30],
  render: (svg) => svg.path("M1,0 V30 M5,0 V30")
};
var blockiert = {
  size: [14, 30],
  render: (svg) => svg.path("M1,0 V30 M5,0 V30 M9,0 V30 M13,0 V30")
};
var entstehungsbrand = {
  size: [13, 34],
  render: (svg) => svg.g().push(svg.clipPath("tz_brand-clip").push(svg.path("M13,0 v34 h-12.5 Z"))).push(svg.path("M12,5 v28 h-10 l12,-33").attr("clip-path", "url(#tz_brand-clip)").attr("stroke", "#cc0000"))
};
var fortentwickelterBrand = {
  size: [23, 34],
  render: (svg) => svg.g().push(entstehungsbrand.render(svg).attr("id", "tz_brand")).push(svg.use("#tz_brand").attr("x", 10))
};
var vollbrand = {
  size: [33, 34],
  render: (svg) => svg.g().push(entstehungsbrand.render(svg).attr("id", "tz_brand")).push(svg.use("#tz_brand").attr("x", 10)).push(svg.use("#tz_brand").attr("x", 20))
};
var sirene = {
  size: [30, 20],
  render: (svg) => svg.path("M2,8.5 a15 15 0 0 1 26 0 Z M15,8.5 v11.5")
};
var lautsprecher = {
  size: [27, 23],
  render: (svg) => svg.path("M1,3.5 l5,3 v10 l-5,3 Z m5,3 l20,-5 v20 l-20,-5 Z")
};
var warnung = {
  size: [38.5, 23],
  render: (svg) => svg.path("M1,3.5 l5,3 v10 l-5,3 Z m5,3 l20,-5 v20 l-20,-5 Z M30,4 a25 25 0 0 1 0 16 m5,-18 a25 25 0 0 1 0 20")
};
var zelt = {
  size: [30, 30],
  render: (svg) => svg.path("M13,1 l15,28 h-26 l15,-28")
};
var sichten = {
  size: [30, 30],
  render: (svg) => svg.path("M7,3 l-3,2 l3,2 Z m0,2 h16 m0,-2 l3,2 l-3,2 Z").attr("fill", "black")
};
var sammeln = {
  size: [42, 12],
  render: (svg) => svg.path("M0,6 h30 m-5,-5 l5,5 -5,5 m6,-5.1 a5 5 0 1 1 0 .2 Z")
};
var sammelplatzBetroffene = {
  size: [35, 46],
  render: (svg) => svg.g().push(svg.path("M5,10 l-3,2 l3,2 Z m0,2 h25 m0,-2 l3,2 l-3,2 Z").attr("fill", "currentColor")).push(svg.path("M17.5,0 v30 l-15,15 m30,0 l-15,-15"))
};
var veterinaerwesen = {
  size: [30, 30],
  render: (svg) => svg.path("M0,1 h5 l10,26 l10,-26 h5")
};
var schlachten = {
  size: [45, 12],
  render: (svg) => svg.path("M0,1 h45 m-39,0 l-4,10 h15 l-4,-10")
};
var tierVerletzt = {
  size: [30, 35],
  render: (svg) => svg.path("M0,6 h5 l10,26 l10,-26 h5 M15,0 v20")
};
var tierTot = {
  size: [30, 35],
  render: (svg) => svg.path("M0,6 h5 l10,26 l10,-26 h5 M15,0 v20 m-5,-14 h10")
};
var person = {
  size: [45, 45],
  render: (svg) => svg.path("M22.5,1.5 L43.5,22.5 L22.5,43.5 L1.5,22.5 Z")
};
var personVerletzt = {
  size: [45, 45],
  render: (svg) => svg.path("M22.5,1.5 L43.5,22.5 L22.5,43.5 L1.5,22.5 Z M22.5,1.5 v42")
};
var personTot = {
  size: [45, 45],
  render: (svg) => svg.path("M22.5,1.5 L43.5,22.5 L22.5,43.5 L1.5,22.5 Z M22.5,1.5 v42 M14,10 h17")
};
var personVermisst = {
  size: [49, 49],
  render: (svg) => svg.g().push(svg.path("M22.5,1.5 L43.5,22.5 L22.5,43.5 L1.5,22.5 Z").attr("transform", "translate(2,2)")).push(svg.path("M1,23 L23,1 M26,48 L48,26"))
};
var personVerschuettet = {
  size: [45, 45],
  render: (svg) => svg.path("M22.5,1.5 L43.5,22.5 L22.5,43.5 L1.5,22.5 Z M0,1 h45")
};
var personGerettet = {
  size: [45, 45],
  render: (svg) => svg.path("M22.5,1.5 L43.5,22.5 L22.5,43.5 L1.5,22.5 Z M0,44 h45")
};
var personZuTransportieren = {
  size: [45, 48],
  render: (svg) => svg.path("M22.5,1.5 L43.5,22.5 L22.5,43.5 L1.5,22.5 Z M0,44 h43 m-3,-2 l3,2 l-3,2 Z")
};
var personTransportiert = {
  size: [45, 48],
  render: (svg) => svg.path("M22.5,1.5 L43.5,22.5 L22.5,43.5 L1.5,22.5 Z M0,44 h43 m-3,-2 l3,2 l-3,2 Z m4,-2 v8")
};
var abc = {
  size: [30, 30],
  render: (svg) => svg.g().push(svg.circle([4, 4], 3).attr("fill", "black")).push(svg.circle([26, 4], 3).attr("fill", "black")).push(svg.path("M5.7,1.5 L29,29 M24.3,1.5 L1,29"))
};
var dekontamination = {
  size: abc.size,
  render: (svg) => svg.g().push(abc.render(svg)).push(svg.path("M5.7,1.5 L29,29 M22.3,27.8 l6.7,1 -1,-6.7 M24.3,1.5 L1,29 M7.9,27.8 l-6.7,1 1,-6.7"))
};
var dekontaminationPersonen = {
  size: abc.size,
  render: (svg) => svg.g().push(dekontamination.render(svg)).push(svg.path("M13.5,30 v-9 h2 a2 2 0 0 1 0 4.5 h-2"))
};
var dekontaminationGeraete = {
  size: abc.size,
  render: (svg) => svg.g().push(dekontamination.render(svg)).push(svg.path("M18.5,23 a4 4 0 1 0 0 4 m-3,-1 h3 v4"))
};
var wasser = {
  size: [32, 12.5],
  render: (svg) => svg.path("M1,3.5 a7 7 0 0 1 10 0 a7 7 0 0 0 10 0 a7 7 0 0 1 10 0 M1,9 a7 7 0 0 1 10 0 a7 7 0 0 0 10 0 a7 7 0 0 1 10 0")
};
var wasserfahrzeug = {
  size: [42, 22],
  render: (svg) => svg.path("M1,1 a20 20 0 0 0 40 0 Z")
};
var hund = {
  size: [33, 19],
  render: (svg) => svg.path("M2,10 h10 l-5,-8 Z m10,0 h15 l5,-8 m-10,16 l5,-8 5,8 m-15,0 l-5,-8 -5,8")
};
var pumpe = {
  size: [42, 42],
  render: (svg) => {
    const g = svg.g().attr("transform", "translate(22 22)");
    g.push(svg.circle([0, 0], 10));
    for (let i2 = 0; i2 < 5; i2++) {
      g.push(svg.path("M0,-10 a8 8 0 0 1 5 -10").attr("transform", `rotate(${i2 * 72 + 50})`));
    }
    return g;
  }
};
var vermutung = {
  size: [15, 22],
  render: (svg) => renderText(svg, "?").attr("y", 21.5).attr("fill", "currentColor")
};
var akut = {
  size: [5, 33],
  render: (svg) => svg.path("M1,1 v10 l1,15 h1 l1,-15 v-10 Z m0,28 h3 v3 h-3 Z").attr("fill", "currentColor")
};
var funk = {
  size: [62, 12.5],
  render: (svg) => svg.path("M1,1.5 l10,10 10,-10 10,10 10,-10 10,10 10,-10")
};
function mitFunk(symbol) {
  const margin = 1;
  const scale = Math.min(symbol.size[0] / funk.size[0], 1);
  const newSize = [
    symbol.size[0],
    symbol.size[1] + margin + funk.size[1] * scale
  ];
  return {
    size: newSize,
    render: (svg) => svg.g().push(symbol.render(svg)).push(funk.render(svg).attr("transform", `scale(${scale}) translate(0 ${(symbol.size[1] + margin) / scale})`))
  };
}
var bilduebertragung = {
  size: [42, 27],
  render: (svg) => svg.path("M1,6 a5 5 0 0 1 5 -5 h30 a5 5 0 0 1 5 5 v15 a5 5 0 0 1 -5 5 h-30 a5 5 0 0 1 -5 -5 Z")
};
var bilduebertragungFunk = mitFunk(bilduebertragung);
var datenuebertragung = {
  size: [45, 17],
  render: (svg) => svg.path("M0,1 h15 v15 h15 v-15 h15")
};
var datenuebertragungFunk = mitFunk(datenuebertragung);
var fax = {
  size: [50, 22],
  render: (svg) => renderText(svg, "Fax").attr("y", 21.5).attr("fill", "black")
};
var faxFunk = mitFunk(fax);
var fernsprechen = {
  size: [45, 2],
  render: (svg) => svg.path("M0,1 h45")
};
var fernsprechenFunk = mitFunk(fernsprechen);
var fernschreiben = {
  size: [45, 6],
  render: (svg) => svg.path("M0,1 h45 M0,5 h45")
};
var fernschreibenFunk = mitFunk(fernschreiben);
var festbilduebertragung = {
  size: [40, 40],
  render: (svg) => svg.path("M0,8 h40 m-40,8 h40 m-40,8 h40 m-40,8 h40 M8,0 v40 m8,-40 v40 m8,-40 v40 m8,-40 v40")
};
var festbilduebertragungFunk = mitFunk(festbilduebertragung);
var relaisfunkbetrieb = {
  size: [45, 11.5],
  render: (svg) => svg.g().push(svg.path("M0,1 h45")).push(svg.path("M1,1.5 l10,10 10,-10 10,10 10,-10 10,10 10,-10 M-3,1.5 a7 7 0 0 1 0 11 M65,1.5 a7 7 0 0 0 0 11").attr("transform", "scale(0.65) translate(3.7 4)"))
};
var richtbetrieb = {
  size: [22, 36],
  render: (svg) => svg.path("M0,1 h12 m-6,0 v20 l15,-10 v25")
};
var kabelbau = {
  size: [22, 35],
  render: (svg) => svg.path("M1,0 a10 10 0 0 0 20 0 m-10,10 v25")
};
var drohne = {
  size: [40, 13],
  render: (svg) => svg.path("M0,0 l20,5 20,-5 v3 l-20,10 -20,-10 z").attr("stroke", "none").attr("fill", "currentColor")
};
var symbole = [
  { ...drehleiter, id: "drehleiter", label: "Drehleiter" },
  { ...hebegeraet, id: "hebegeraet", label: "Hebegerät" },
  { ...bagger, id: "bagger", label: "Bagger" },
  { ...raeumgeraet, id: "raeumgeraet", label: "Räumgerät" },
  { ...bruecke, id: "bruecke", label: "Brücke" },
  { ...sprengmittel, id: "sprengmittel", label: "Sprengmittel" },
  { ...beleuchtung, id: "beleuchtung", label: "Beleuchtung" },
  { ...bett, id: "bett", label: "Bett" },
  { ...verpflegung, id: "verpflegung", label: "Verpflegung" },
  { ...verbrauchsgueter, id: "verbrauchsgueter", label: "Verbrauchsgüter" },
  { ...trinkwasser, id: "trinkwasser", label: "Trinkwasser" },
  { ...brauchwasser, id: "brauchwasser", label: "Brauchwasser" },
  { ...elektrizitaet, id: "elektrizitaet", label: "Elektrizität" },
  { ...geraete, id: "geraete", label: "Geräte" },
  { ...sprengung, id: "sprengung", label: "Sprengung" },
  { ...transport, id: "transport", label: "Transport" },
  { ...fahrzeug, id: "fahrzeug", label: "Fahrzeug" },
  { ...fahrrad, id: "fahrrad", label: "Fahrrad" },
  { ...kraftrad, id: "kraftrad", label: "Kraftrad" },
  { ...zweirad, id: "zweirad", label: "Zweirad, Kraftrad" },
  { ...flugzeug, id: "flugzeug", label: "Flugzeug" },
  { ...hubschrauber, id: "hubschrauber", label: "Hubschrauber" },
  { ...entstehungsbrand, id: "entstehungsbrand", label: "Entstehungsbrand" },
  {
    ...fortentwickelterBrand,
    id: "fortentwickelter-brand",
    label: "Fortentwickelter Brand"
  },
  { ...vollbrand, id: "vollbrand", label: "Vollbrand" },
  { ...sirene, id: "sirene", label: "Sirene" },
  { ...lautsprecher, id: "lautsprecher", label: "Lautsprecher" },
  { ...warnung, id: "warnung", label: "Warnung" },
  { ...zelt, id: "zelt", label: "Zelt" },
  { ...sichten, id: "sichten", label: "Sichten, ordnen, verteilen" },
  { ...sammeln, id: "sammeln", label: "Sammeln" },
  {
    ...sammelplatzBetroffene,
    id: "sammelplatz-betroffene",
    label: "Sammelplatz für Betroffene"
  },
  { ...veterinaerwesen, id: "veterinaerwesen", label: "Veterinärwesen" },
  { ...schlachten, id: "schlachten", label: "Schlachten" },
  { ...tierVerletzt, id: "tier-verletzt", label: "Tier verletzt" },
  { ...tierTot, id: "tier-tot", label: "Tier tot" },
  { ...person, id: "person", label: "Person" },
  { ...personVerletzt, id: "person-verletzt", label: "Person verletzt" },
  { ...personTot, id: "person-tot", label: "Person tot" },
  { ...personVermisst, id: "person-vermisst", label: "Person vermisst" },
  {
    ...personVerschuettet,
    id: "person-verschuettet",
    label: "Person verschuettet"
  },
  { ...personGerettet, id: "person-gerettet", label: "Person gerettet" },
  {
    ...personZuTransportieren,
    id: "person-zu-transportieren",
    label: "Person zu transportieren"
  },
  {
    ...personTransportiert,
    id: "person-transportiert",
    label: "Person transportiert"
  },
  { ...beschaedigt, id: "beschaedigt", label: "beschädigt" },
  { ...teilzerstoert, id: "teilzerstoert", label: "teilzerstört" },
  { ...zerstoert, id: "zerstoert", label: "zerstört" },
  { ...teilblockiert, id: "teilblockiert", label: "teilblockiert" },
  { ...blockiert, id: "blockiert", label: "blockiert" },
  { ...tendenzSteigend, id: "tendenz-steigend", label: "Tendenz steigend" },
  { ...tendenzFallend, id: "tendenz-fallend", label: "Tendenz fallend" },
  {
    ...tendenzUnveraendert,
    id: "tendenz-unveraendert",
    label: "Tendenz unverändert"
  },
  { ...ausfall25, id: "ausfall-25", label: "Ausfall 25%" },
  { ...ausfall50, id: "ausfall-50", label: "Ausfall 50%" },
  { ...ausfall75, id: "ausfall-75", label: "Ausfall 75%" },
  { ...ausfall100, id: "ausfall-100", label: "Totalausfall" },
  { ...abc, id: "abc", label: "Gefährliche Stoffen oder Güter, ABC" },
  { ...dekontamination, id: "dekontamination", label: "Dekontamination" },
  {
    ...dekontaminationPersonen,
    id: "dekontamination-personen",
    label: "Dekontamination (Personen)"
  },
  {
    ...dekontaminationGeraete,
    id: "dekontamination-geraete",
    label: "Dekontamination (Geräte)"
  },
  { ...wasser, id: "wasser", label: "Wasser" },
  { ...wasserfahrzeug, id: "wasserfahrzeug", label: "Wasserfahrzeug" },
  { ...pumpe, id: "pumpe", label: "Pumpe" },
  {
    ...bilduebertragung,
    id: "bilduebertragung",
    label: "Bildübertragung (Draht)"
  },
  {
    ...bilduebertragungFunk,
    id: "bilduebertragung-funk",
    label: "Bildübertragung (Funk)"
  },
  {
    ...datenuebertragung,
    id: "datenuebertragung",
    label: "Datenübertragung (Draht)"
  },
  {
    ...datenuebertragungFunk,
    id: "datenuebertragung-funk",
    label: "Datenübertragung (Funk)"
  },
  { ...fax, id: "fax", label: "Fax (Draht)" },
  { ...faxFunk, id: "fax-funk", label: "Fax (Funk)" },
  { ...fernsprechen, id: "fernsprechen", label: "Fernsprechen (Draht)" },
  {
    ...fernsprechenFunk,
    id: "fernsprechen-funk",
    label: "Fernsprechen (Funk)"
  },
  { ...fernschreiben, id: "fernschreiben", label: "Fernschreiben (Draht)" },
  {
    ...fernschreibenFunk,
    id: "fernschreiben-funk",
    label: "Fernschreiben (Funk)"
  },
  {
    ...festbilduebertragung,
    id: "festbilduebertragung",
    label: "Festbildübertragung (Draht)"
  },
  {
    ...festbilduebertragungFunk,
    id: "festbilduebertragung-funk",
    label: "Festbildübertragung (Funk)"
  },
  {
    ...relaisfunkbetrieb,
    id: "relaisfunkbetrieb",
    label: "Relaisfunkbetrieb"
  },
  { ...richtbetrieb, id: "richtbetrieb", label: "Richtbetrieb" },
  { ...kabelbau, id: "kabelbau", label: "Kabelbau" },
  { ...vermutung, id: "vermutung", label: "Vermutung" },
  { ...akut, id: "akut", label: "Akute Situation" },
  {
    ...technischeHilfeleistung,
    id: "technische-hilfeleistung",
    label: "Technische Hilfeleistung"
  },
  { ...bergung, id: "bergung", label: "Bergung" },
  { ...seelsorge, id: "seelsorge", label: "Seelsorge" },
  { ...drohne, id: "drohne", label: "Drohne" }
];

// vendor/taktische-zeichen/svg.js
var Element = class {
  constructor(name) {
    __publicField(this, "name");
    __publicField(this, "attributes", {});
    __publicField(this, "styles", {});
    this.name = name;
  }
  attr(key3, value) {
    if (value !== void 0)
      this.attributes[key3] = value.toString();
    return this;
  }
  style(key3, value) {
    if (value !== void 0)
      this.styles[key3] = value.toString();
    return this;
  }
  renderTag(autoClose) {
    let tag = `<${this.name}`;
    const attributes = this.renderAttributes();
    if (attributes)
      tag += ` ${attributes}`;
    if (autoClose)
      tag += " /";
    tag += ">";
    return tag;
  }
  renderAttributes() {
    const attrs = this.attributes;
    const style = Object.entries(this.styles).sort((a, b) => a[0].localeCompare(b[0])).map(([key3, value]) => `${key3}:${value}`).join(";");
    if (style)
      attrs.style = style;
    return Object.entries(attrs).sort((a, b) => a[0].localeCompare(b[0])).map(([key3, value]) => `${key3}="${value}"`).join(" ");
  }
};
var Leaf = class extends Element {
  render() {
    return this.renderTag(true);
  }
};
var Container = class extends Element {
  constructor() {
    super(...arguments);
    __publicField(this, "children", []);
  }
  push(child) {
    this.children.push(child);
    return this;
  }
  render() {
    if (!this.children.length)
      return this.renderTag(true);
    return this.renderTag(false) + this.children.map((c) => c.render()).join("") + `</${this.name}>`;
  }
};
var TextNode = class extends Element {
  constructor(name, text) {
    super(name);
    __publicField(this, "text");
    this.text = text;
  }
  render() {
    return this.renderTag(false) + "<![CDATA[" + this.text + `]]></${this.name}>`;
  }
};
var SVG = class extends Container {
  constructor(options) {
    super("svg");
    __publicField(this, "options");
    __publicField(this, "isTextRegistered", false);
    __publicField(this, "defs", new Container("defs"));
    this.options = options;
    this.attr("xmlns", "http://www.w3.org/2000/svg");
    this.push(this.defs);
  }
  def(element) {
    this.defs.push(element);
    return this;
  }
  registerText() {
    var _a7;
    if (!this.isTextRegistered && !((_a7 = this.options) == null ? void 0 : _a7.skipFontRegistration)) {
      this.def(createFontStyle(this));
      this.isTextRegistered = true;
    }
    return this;
  }
  g() {
    return new Container("g");
  }
  path(d) {
    return new Leaf("path").attr("d", d);
  }
  circle(center, radius) {
    return new Leaf("circle").attr("cx", center[0]).attr("cy", center[1]).attr("r", radius);
  }
  rect(pos, size) {
    return new Leaf("rect").attr("x", pos[0]).attr("y", pos[1]).attr("width", size[0]).attr("height", size[1]);
  }
  line(start, end) {
    return new Leaf("line").attr("x1", start[0]).attr("y1", start[1]).attr("x2", end[0]).attr("y2", end[1]);
  }
  mask(id) {
    return new Container("mask").attr("id", id);
  }
  clipPath(id) {
    return new Container("clipPath").attr("id", id);
  }
  use(href) {
    return new Leaf("use").attr("href", href);
  }
  textNode(name, content) {
    return new TextNode(name, content);
  }
  render() {
    return '<?xml version="1.0" encoding="UTF-8"?>\n' + super.render();
  }
};

// vendor/taktische-zeichen/utils.js
var fromByteArray = (bytes) => btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(""));
var ImageImpl = class {
  constructor(svg, size) {
    __publicField(this, "svg");
    __publicField(this, "size");
    this.svg = svg;
    this.size = size;
  }
  get dataUrl() {
    return `data:image/svg+xml;base64,${toBase64(this.toString())}`;
  }
  toString() {
    return this.svg.render();
  }
};
function toBase64(string) {
  if (typeof Buffer !== "undefined") {
    return Buffer.from(string).toString("base64");
  }
  return fromByteArray(new TextEncoder().encode(string));
}
function placeComponent({ parent, component, padding = [0, 0], align, svg }) {
  const { offset, scale } = calculateComponentPosition({
    parent,
    component,
    padding,
    align
  });
  const transformations = [];
  if (offset[0] !== 0 || offset[1] !== 0) {
    transformations.push(`translate(${offset[0]},${offset[1]})`);
  }
  if (scale !== 1)
    transformations.push(`scale(${scale})`);
  const wrapper = svg.g().push(component.render(svg));
  if (transformations.length) {
    wrapper.attr("transform", transformations.join(" "));
  }
  return {
    element: wrapper,
    offset,
    scale
  };
}
function calculateComponentPosition({ parent, component: { size: [iconWidth, iconHeight], cover = false }, padding = [0, 0, 0, 0], align = ["center", "center"] }) {
  var _a7;
  const [paddingTop, paddingRight, paddingBottom, paddingLeft] = resolvePadding(padding);
  const paintableArea = (_a7 = parent.paintableArea) != null ? _a7 : [[0, 0], parent.size];
  const paintableWidth = paintableArea[1][0] - paintableArea[0][0] - paddingLeft - paddingRight;
  const paintableHeight = paintableArea[1][1] - paintableArea[0][1] - paddingTop - paddingBottom;
  const scale = cover ? Math.max(paintableWidth / iconWidth, paintableHeight / iconHeight) : Math.min(paintableWidth / iconWidth, paintableHeight / iconHeight);
  const actualIconWidth = iconWidth * scale;
  const actualIconHeight = iconHeight * scale;
  const offsetX = paintableArea[0][0] + paddingLeft + applyAlign({
    size: actualIconWidth,
    total: paintableWidth,
    align: align[0]
  });
  const offsetY = paintableArea[0][1] + paddingTop + applyAlign({
    size: actualIconHeight,
    total: paintableHeight,
    align: align[1]
  });
  return { offset: [offsetX, offsetY], scale };
}
function applyAlign({ size, total, align }) {
  switch (align) {
    case "start":
      return 0;
    case "end":
      return total - size;
    case "center":
      return (total - size) / 2;
  }
}
function resolvePadding(padding) {
  if (padding.length === 4)
    return padding;
  if (padding.length === 3)
    return [padding[0], padding[1], padding[2], padding[1]];
  return [padding[0], padding[1], padding[0], padding[1]];
}
function addPoints(...points) {
  return [
    points.reduce((a, b) => a + b[0], 0),
    points.reduce((a, b) => a + b[1], 0)
  ];
}
function subtractPoints(a, b) {
  return [a[0] - b[0], a[1] - b[1]];
}
function scalePoint(a, scale) {
  return [a[0] * scale, a[1] * scale];
}
function transformRect(rect, { offset, scale }) {
  const originalOffset = rect[0];
  const size = [rect[1][0] - rect[0][0], rect[1][1] - rect[0][1]];
  const scaledSize = scalePoint(size, scale);
  return [
    addPoints(originalOffset, offset),
    addPoints(originalOffset, offset, scaledSize)
  ];
}

// vendor/taktische-zeichen/fachaufgaben.js
var brandbekaempfung = (svg) => svg.path("M0,22.5 H75 M75,0 L50,22.5 L75,45");
var logistik = {
  size: [74, 45],
  paintableArea: [
    [0, 0],
    [74, 37]
  ],
  render: (svg) => svg.rect([0, 37], [75, 8]).attr("fill", "black")
};
function logistikFachaufgabe({ symbol, ...props }) {
  return {
    ...props,
    cover: true,
    size: logistik.size,
    organisationNameArea: (grund) => [
      addPoints(grund[0], [0, -7]),
      addPoints(grund[1], [0, -7])
    ],
    typArea: (grund) => [
      addPoints(grund[0], [0, -7]),
      addPoints(grund[1], [0, -7])
    ],
    render: (svg) => svg.g().push(logistik.render(svg)).push(placeComponent({
      parent: logistik,
      component: symbol,
      padding: [13, 20, 8],
      svg
    }).element)
  };
}
var erkunden = (svg) => svg.path("M0,45 L75,0");
function symbolFachaufgabe(symbol) {
  return {
    size: symbol.size,
    render: (svg) => symbol.render(svg)
  };
}
var fachaufgaben = [
  {
    id: "brandbekaempfung",
    label: "Brandbekämpfung",
    size: [75, 45],
    cover: true,
    render: brandbekaempfung,
    organisationNameArea: (grund) => [grund[0], addPoints(grund[1], [-8, 0])]
  },
  {
    id: "hoehenrettung",
    label: "Rettung aus Höhen und Tiefen",
    ...symbolFachaufgabe(drehleiter)
  },
  {
    id: "wasserversorgung",
    label: "Wasserversorgung und -förderung",
    size: [75, 45],
    cover: true,
    render: (svg) => svg.g().push(brandbekaempfung(svg)).push(svg.path("M27,19 v-5 c0,-6 4,-6 4,0 c0,6 4,6 4,0 c0,-6 4,-6 4,0 c0,6 4,6 4,0 c0,-6 4,-6 4,0 v5")),
    organisationNameArea: (grund) => [grund[0], addPoints(grund[1], [-8, 0])]
  },
  {
    id: "technische-hilfeleistung",
    label: "Technische Hilfeleistung",
    ...symbolFachaufgabe(technischeHilfeleistung)
  },
  {
    id: "heben",
    label: "Heben von Lasten",
    ...symbolFachaufgabe(hebegeraet)
  },
  {
    id: "bergung",
    label: "Bergung",
    ...symbolFachaufgabe(bergung),
    cover: true
  },
  {
    id: "raeumen",
    label: "Räumen, Beseitigung von Hindernissen",
    ...symbolFachaufgabe(raeumgeraet)
  },
  {
    id: "entschaerfen",
    label: "Entschärfung, Kampfmittelräumung",
    ...symbolFachaufgabe(sprengmittel)
  },
  {
    id: "sprengen",
    label: "Sprengen",
    ...symbolFachaufgabe(sprengung)
  },
  {
    id: "beleuchtung",
    label: "Beleuchtung",
    ...symbolFachaufgabe(beleuchtung)
  },
  {
    id: "transport",
    label: "Transport",
    ...symbolFachaufgabe(transport)
  },
  {
    id: "abc",
    label: "Gefahrenabwehr bei Gefährlichen Stoffen und Gütern, ABC-Schutz",
    ...symbolFachaufgabe(abc)
  },
  {
    id: "messen",
    label: "Messen, Spüren",
    size: [75, 45],
    cover: true,
    render: (svg) => svg.g().push(erkunden(svg)).push(placeComponent({
      parent: { size: [75, 45] },
      component: abc,
      padding: [10, 20],
      svg
    }).element)
  },
  {
    id: "dekontamination",
    label: "Dekontamination",
    ...symbolFachaufgabe(dekontamination)
  },
  {
    id: "dekontamination-personen",
    label: "Dekontamination Personen",
    ...symbolFachaufgabe(dekontaminationPersonen)
  },
  {
    id: "dekontamination-geraete",
    label: "Dekontamination Geräte",
    ...symbolFachaufgabe(dekontaminationGeraete)
  },
  {
    id: "umweltschaeden-gewaesser",
    label: "Beseitigung von Umweltschäden auf Gewässern, Ölschadenbekämpfung",
    size: [75, 45],
    cover: true,
    render: (svg) => svg.g().push(dekontamination.render(svg).attr("transform", "scale(.6) translate(47.5,14)")).push(wasser.render(svg).attr("transform", "scale(.8) translate(31,35)"))
  },
  {
    id: "rettungswesen",
    label: "Rettungswesen, Sanitätswesen, Gesundheitswesen",
    size: [75, 45],
    cover: true,
    render: (svg) => svg.path("M0,22.5 H75 M37.5,0 V45")
  },
  {
    id: "aerztliche-versorgung",
    label: "Ärztliche Versorgung",
    size: [75, 45],
    cover: true,
    render: (svg) => svg.path("M0,22.5 H75 M37.5,0 V45 M25,33 H50")
  },
  {
    id: "krankenhaus",
    label: "Krankenhaus",
    size: [75, 45],
    cover: true,
    render: (svg) => svg.path("M0,22.5 H75 M37.5,0 V45 M20,14.5 v16 M55,14.5 v16")
  },
  {
    id: "einsatzeinheit",
    label: "Einsatzeinheit",
    size: [75, 45],
    cover: true,
    render: (svg) => svg.path("M0,22.5 H75 M37.5,0 V45 M0,45 L37.5,1 L75,45")
  },
  {
    id: "betreuung",
    label: "Betreuung",
    size: [75, 45],
    cover: true,
    render: (svg) => svg.path("M0,45 L37.5,1 L75,45"),
    organisationNameArea: (grund) => [grund[0], addPoints(grund[1], [-5, 0])]
  },
  {
    id: "seelsorge",
    label: "Seelsorge",
    ...symbolFachaufgabe(seelsorge)
  },
  {
    id: "unterbringung",
    label: "Unterbringung",
    ...symbolFachaufgabe(bett)
  },
  {
    id: "logistik",
    label: "Versorgung, Logistik",
    cover: true,
    ...logistik,
    organisationNameArea: (grund) => [
      addPoints(grund[0], [0, -7]),
      addPoints(grund[1], [0, -7])
    ],
    typArea: (grund) => [
      addPoints(grund[0], [0, -7]),
      addPoints(grund[1], [0, -7])
    ]
  },
  logistikFachaufgabe({
    id: "verpflegung",
    label: "Verpflegung",
    symbol: verpflegung
  }),
  logistikFachaufgabe({
    id: "verbrauchsgueter",
    label: "Versorgung mit Verbrauchsgütern und Betriebsstoffen",
    symbol: verbrauchsgueter
  }),
  logistikFachaufgabe({
    id: "versorgung-trinkwasser",
    label: "Versorgung mit Trinkwasser",
    symbol: trinkwasser
  }),
  logistikFachaufgabe({
    id: "versorgung-brauchwasser",
    label: "Versorgung mit Brauchwasser",
    symbol: brauchwasser
  }),
  logistikFachaufgabe({
    id: "versorgung-elektrizitaet",
    label: "Versorgung mit Elektrizität",
    symbol: elektrizitaet
  }),
  logistikFachaufgabe({
    id: "instandhaltung",
    label: "Instandhaltung",
    symbol: geraete
  }),
  {
    id: "fuehrung",
    label: "Führung, Leitung, Stab",
    size: [75, 45],
    cover: true,
    render: (svg) => svg.rect([0, 0], [75, 8]).attr("fill", "black"),
    nameArea: (grund) => [
      addPoints(grund[0], [0, 7]),
      addPoints(grund[1], [0, 7])
    ]
  },
  {
    id: "iuk",
    label: "Information und Kommunikation",
    size: [75, 45],
    cover: true,
    nameArea: (grund) => [
      addPoints(grund[0], [17, 0]),
      addPoints(grund[1], [17, 0])
    ],
    organisationNameArea: (grund) => [grund[0], addPoints(grund[1], [-10, 0])],
    render: (svg) => svg.path("M0,0 l37.5,28 v-11 L75,45")
  },
  {
    id: "erkundung",
    label: "Erkundung",
    size: [75, 45],
    cover: true,
    render: erkunden
  },
  {
    id: "veterinaerwesen",
    label: "Veterinärwesen",
    ...symbolFachaufgabe(veterinaerwesen)
  },
  {
    id: "schlachten",
    label: "Schlachten",
    ...symbolFachaufgabe(schlachten)
  },
  {
    id: "wasserrettung",
    label: "Wasserrettung",
    size: [75, 45],
    cover: true,
    render: (svg) => svg.g().push(svg.path("M15,10 a10 10 0 0 1 15 0 a10 10 0 0 0 15 0 a10 10 0 0 1 15 0")).push(svg.path("M15,16 a10 10 0 0 1 15 0 a10 10 0 0 0 15 0 a10 10 0 0 1 15 0")).push(svg.path("M37.5,23 l8,8 -8,8 -8,-8 Z"))
  },
  {
    id: "wasserfahrzeuge",
    label: "Einsatz von Wasserfahrzeugen, Fahren auf dem Wasser",
    size: [75, 45],
    cover: true,
    render: (svg) => svg.g().push(wasserfahrzeug.render(svg).attr("transform", "scale(.5) translate(54,30)")).push(wasser.render(svg).attr("transform", "scale(.7) translate(5,25)")).push(wasser.render(svg).attr("transform", "scale(.7) translate(70,25)"))
  },
  {
    id: "rettungshunde",
    label: "Suchen und Orten mit Rettungshunden",
    ...symbolFachaufgabe(hund)
  },
  {
    id: "pumpen",
    label: "Pumpen, Lenzen, Beseitigen von Wasserschäden",
    ...symbolFachaufgabe(pumpe)
  },
  {
    id: "abwehr-wassergefahren",
    label: "Abwehr von Wassergefahren, Deichverteidigung",
    size: [75, 45],
    cover: true,
    render: (svg) => svg.g().push(svg.path("M20,35 h10 l10,-25 h10 l5,15 h10")).push(wasser.render(svg).attr("transform", "scale(.8) translate(10,15)"))
  },
  {
    id: "warnen",
    label: "Warnen",
    ...symbolFachaufgabe(warnung)
  }
];

// vendor/taktische-zeichen/funktionen.js
var funktionen = [
  {
    id: "fuehrungskraft",
    label: "Führungskraft",
    size: [30, 8],
    render: (svg) => svg.path("M0,0 h30 v8 h-30 Z").attr("fill", "black")
  },
  {
    id: "sonderfunktion",
    label: "Sonderfunktion (Fachberater)",
    size: [30, 8],
    render: (svg) => svg.path("M0,8 h30")
  }
];

// vendor/taktische-zeichen/grundzeichen.js
function applyProps2(element, props) {
  return element.attr("fill", props == null ? void 0 : props.fill);
}
function withProps(render5) {
  return (svg, props) => applyProps2(render5(svg), props);
}
function singleShape(render5) {
  return {
    render: withProps(render5),
    clipPath: render5
  };
}
function symbolShape(symbol) {
  return {
    size: symbol.size,
    render: (svg, props) => symbol.render(svg, props)
  };
}
var nameHeight = 6;
var fahrzeugAccepts = [
  "fachaufgabe",
  "symbol",
  "organisation",
  "name",
  "typ"
];
var fahrzeugGrundzeichen = {
  size: fahrzeug.size,
  render: (svg, props) => fahrzeug.render(svg, props),
  clipPath: fahrzeug.render,
  paintableArea: [[0, 0], fahrzeug.size],
  nameArea: [
    [3, 7],
    [35, 7 + nameHeight]
  ],
  typArea: [
    [3, 42 - nameHeight],
    [35, 42]
  ],
  organisationNameArea: [
    [40, 42 - nameHeight],
    [72, 42]
  ],
  einheitAnchor: [37.5, 4.5],
  accepts: [...fahrzeugAccepts, "einheit", "verwaltungsstufe"],
  padding: [15, 20, 10],
  textPadding: [15, 10, 10]
};
var grundzeichen = [
  {
    id: "ohne",
    label: "Kein Grundzeichen",
    size: [45, 45],
    accepts: ["symbol"],
    render: (svg) => svg.g()
  },
  {
    id: "taktische-formation",
    label: "Taktische Formation",
    size: [75, 45],
    accepts: [...fahrzeugAccepts, "einheit", "verwaltungsstufe"],
    padding: [10, 20],
    nameArea: [
      [3, 3],
      [35, 3 + nameHeight]
    ],
    typArea: [
      [3, 42 - nameHeight],
      [35, 42]
    ],
    organisationNameArea: [
      [40, 42 - nameHeight],
      [72, 42]
    ],
    textPadding: [10, 10],
    ...singleShape((svg) => svg.path("M1,1 H74 V44 H1 Z"))
  },
  {
    id: "befehlsstelle",
    label: "Befehlsstelle",
    size: [75, 55],
    render: withProps((svg) => svg.path("M1,55 V1 H74 V44 H1")),
    clipPath: (svg) => svg.path("M1,1 H74 V44 H1 Z"),
    paintableArea: [
      [0, 0],
      [75, 45]
    ],
    nameArea: [
      [3, 3],
      [35, 3 + nameHeight]
    ],
    typArea: [
      [3, 42 - nameHeight],
      [35, 42]
    ],
    organisationNameArea: [
      [40, 42 - nameHeight],
      [72, 42]
    ],
    padding: [10, 20],
    textPadding: [10, 10],
    accepts: [...fahrzeugAccepts, "einheit", "verwaltungsstufe"]
  },
  {
    id: "stelle",
    label: "Stelle, Einrichtung",
    size: [45, 45],
    ...singleShape((svg) => svg.circle([22.5, 22.5], 21.5)),
    accepts: ["fachaufgabe", "symbol", "organisation"],
    padding: [10, 10],
    textPadding: [10, 5]
  },
  {
    id: "ortsfeste-stelle",
    label: "Stelle, Einrichtung (ortsfest)",
    size: [46, 47.5],
    render: (svg, props) => svg.g().push(applyProps2(svg.circle([23, 25], 21.5), props)).push(svg.path("M.5,8 L23,1 L45.5,8")),
    clipPath: (svg) => svg.circle([23, 25], 21.5),
    accepts: ["fachaufgabe", "symbol", "organisation"],
    paintableArea: [
      [1.5, 3.5],
      [44.5, 46.5]
    ],
    padding: [10, 10],
    textPadding: [10, 5]
  },
  {
    id: "person",
    label: "Person",
    size: person.size,
    render: withProps(person.render),
    clipPath: (svg) => person.render(svg),
    accepts: [
      "einheit",
      "verwaltungsstufe",
      "fachaufgabe",
      "funktion",
      "symbol",
      "organisation"
    ],
    padding: [15, 15],
    textPadding: [10, 12]
  },
  {
    id: "gebaeude",
    label: "Gebäude",
    size: [75, 45],
    render: (svg, props) => svg.g().push(svg.path("M1,10 H74 V44 H1 Z").attr("fill", props == null ? void 0 : props.fill)).push(svg.path("M1,10 L37.5,1 L74,10")),
    clipPath: (svg) => svg.path("M1,10 H74 V44 H1 Z"),
    paintableArea: [
      [0, 10],
      [75, 45]
    ],
    nameArea: [
      [3, 12],
      [35, 12 + nameHeight]
    ],
    typArea: [
      [3, 42 - nameHeight],
      [35, 42]
    ],
    organisationNameArea: [
      [40, 42 - nameHeight],
      [72, 42]
    ],
    accepts: ["fachaufgabe", "symbol", "organisation", "name", "typ"],
    padding: [10, 20],
    textPadding: [10, 10]
  },
  {
    id: "fahrzeug",
    label: "Fahrzeug",
    ...fahrzeugGrundzeichen
  },
  {
    id: "kraftfahrzeug-landgebunden",
    label: "Kraftfahrzeug landgebunden",
    ...fahrzeugGrundzeichen,
    size: [75, 55],
    render: (svg, props) => svg.g().push(applyProps2(fahrzeug.render(svg), props)).push(svg.circle([10, 49], 5)).push(svg.circle([65, 49], 5))
  },
  {
    id: "kraftfahrzeug-gelaendegaengig",
    label: "Kraftfahrzeug geländegängig oder geländefähig",
    ...fahrzeugGrundzeichen,
    size: [75, 55],
    render: (svg, props) => svg.g().push(applyProps2(fahrzeug.render(svg), props)).push(svg.circle([10, 49], 5)).push(svg.circle([37.5, 49], 5)).push(svg.circle([65, 49], 5))
  },
  {
    id: "kraftfahrzeug-gelaendegaengig-kategorie3",
    label: "Kraftfahrzeug geländegängig zum Befahren aller Wege und für Geländefahrten (Kategorie 3)",
    ...fahrzeugGrundzeichen,
    size: [75, 55],
    render: (svg, props) => svg.g().push(applyProps2(fahrzeug.render(svg), props)).push(svg.circle([10, 49], 5)).push(svg.circle([37.5, 49], 5)).push(svg.circle([65, 49], 5)).push(svg.line([15, 49], [32.5, 49])).push(svg.line([42.5, 49], [60, 49]))
  },
  {
    id: "amphibienfahrzeug",
    label: "Amphibienfahrzeug",
    ...fahrzeugGrundzeichen,
    size: [75, 55],
    render: (svg, props) => svg.g().push(applyProps2(fahrzeug.render(svg), props)).push(svg.circle([10, 49], 5)).push(svg.circle([65, 49], 5)).push(svg.path("M22,50 a7 7 0 0 1 10 0 a7 7 0 0 0 10 0 a7 7 0 0 1 10 0"))
  },
  {
    id: "wechsellader",
    label: "Kraftfahrzeug straßenfähig, Typ Wechsellader",
    size: [75, 55],
    render: (svg, props) => svg.g().push(svg.path("M1,0 v44 h73")).push(applyProps2(svg.path("M10,1.5 Q36.5,10 73,1.5 v39.5 h-63 z"), props)).push(svg.circle([7, 8], 3)).push(svg.circle([10, 49], 5)).push(svg.circle([65, 49], 5)),
    clipPath: (svg) => svg.path("M10,1.5 Q36.5,10 73,1.5 v39.5 h-63 z"),
    paintableArea: [
      [10, 0],
      [75, 42]
    ],
    nameArea: [
      [12, 7],
      [35, 7 + nameHeight]
    ],
    typArea: [
      [12, 39 - nameHeight],
      [35, 39]
    ],
    organisationNameArea: [
      [40, 39 - nameHeight],
      [72, 39]
    ],
    einheitAnchor: [39.5, 4.5],
    accepts: [...fahrzeugAccepts, "einheit", "verwaltungsstufe"],
    padding: [15, 10, 10]
  },
  {
    id: "wechsellader-wechselbehaelter",
    label: "Kraftfahrzeug straßenfähig, Typ Wechselbehälter/Container",
    size: [75, 55],
    render: (svg, props) => svg.g().push(svg.path("M1,0 v44 h73")).push(applyProps2(svg.path("M4,5 h69 v36 h-69z"), props)).push(svg.path("M4,5 a4 4 180 0 1 8 0m53 0a4 4 180 0 1 8 0")).push(svg.circle([10, 49], 5)).push(svg.circle([65, 49], 5)),
    clipPath: (svg) => svg.path("M4,5 h69 v36 h-69z"),
    paintableArea: [
      [4, 5],
      [75, 41]
    ],
    nameArea: [
      [6, 7],
      [35, 7 + nameHeight]
    ],
    typArea: [
      [6, 39 - nameHeight],
      [35, 39]
    ],
    organisationNameArea: [
      [40, 39 - nameHeight],
      [72, 39]
    ],
    einheitAnchor: [39.5, 4.5],
    accepts: [...fahrzeugAccepts, "einheit", "verwaltungsstufe"],
    padding: [15, 10, 10]
  },
  {
    id: "abrollbehaelter",
    label: "Abrollbehälter",
    size: [75, 45],
    render: (svg, props) => svg.g().push(applyProps2(svg.path("M7,44 V1 Q35,10 74,1 V44 Z"), props)).push(svg.circle([4, 10], 3)),
    clipPath: (svg) => svg.path("M7,44 V1 Q35,10 74,1 V44 Z"),
    paintableArea: [
      [6, 0],
      [75, 45]
    ],
    nameArea: [
      [9, 7],
      [39, 7 + nameHeight]
    ],
    typArea: [
      [9, 42 - nameHeight],
      [39, 42]
    ],
    organisationNameArea: [
      [40, 42 - nameHeight],
      [72, 42]
    ],
    einheitAnchor: [40, 4.5],
    accepts: fahrzeugAccepts,
    padding: [15, 10, 10]
  },
  {
    id: "wechselbehaelter",
    label: "Wechselbehälter/Container",
    size: [75, 45],
    render: (svg, props) => svg.g().push(applyProps2(svg.path("M1,5 H74 V44H1z"), props)).push(svg.path("M1,5 a4 4 180 0 1 8 0M66 5a4 4 180 0 1 8 0")),
    clipPath: (svg) => svg.path("M1,5 H74 V44H1z"),
    paintableArea: [
      [0, 5],
      [75, 45]
    ],
    nameArea: [
      [3, 7],
      [39, 7 + nameHeight]
    ],
    typArea: [
      [3, 42 - nameHeight],
      [39, 42]
    ],
    organisationNameArea: [
      [40, 40 - nameHeight],
      [74, 40]
    ],
    einheitAnchor: [40, 4.5],
    accepts: fahrzeugAccepts,
    padding: [15, 10, 10]
  },
  {
    id: "wechselbruecke",
    label: "Wechselbrücke",
    size: [75, 45],
    render: (svg, props) => applyProps2(svg.path("M1,1 H74 V39H1zM10 39V45M65 39V45"), props),
    clipPath: (svg) => svg.path("M1,1 H74 V39H1z"),
    paintableArea: [
      [0, 1],
      [75, 40]
    ],
    nameArea: [
      [3, 3],
      [39, 7 + nameHeight]
    ],
    typArea: [
      [3, 39 - nameHeight],
      [39, 39]
    ],
    organisationNameArea: [
      [40, 39 - nameHeight],
      [72, 39]
    ],
    einheitAnchor: [40, 4.5],
    accepts: fahrzeugAccepts,
    padding: [15, 10, 10]
  },
  {
    id: "rollcontainer",
    label: "Rollcontainer",
    size: [35, 55],
    render: (svg, props) => svg.g().push(applyProps2(svg.path("M1,1.5 Q14.5,10 30,1.5 V44 H1 z"), props)).push(svg.path("M30,1.5 a4 4 180 0 1 0 8")).push(svg.circle([10, 49], 5)).push(svg.circle([21, 49], 5)),
    clipPath: (svg) => svg.path("M1,1.5 Q14.5,10 30,1.5 V44 H1 z"),
    paintableArea: [
      [0, 0],
      [35, 55]
    ],
    nameArea: [
      [3, 7],
      [34, 7 + nameHeight]
    ],
    typArea: [
      [3, 42 - nameHeight],
      [34, 42]
    ],
    organisationNameArea: [
      [40, 39 - nameHeight],
      [34, 39]
    ],
    einheitAnchor: [16, 4.5],
    accepts: fahrzeugAccepts,
    padding: [15, 10, 10]
  },
  {
    id: "anhaenger",
    label: "Anhänger allgemein",
    size: [75, 55],
    render: (svg, props) => svg.g().push(applyProps2(svg.path("M7,44 V1.5 Q35,10 74,1.5 V44 Z"), props)).push(svg.path("M7,16 h-6 v3 h7")).push(svg.circle([16, 49], 5)).push(svg.circle([65, 49], 5)),
    clipPath: (svg) => svg.path("M7,44 V1.5 Q35,10 74,1.5 V44 Z"),
    paintableArea: [
      [7, 1],
      [75, 44]
    ],
    nameArea: [
      [9, 7],
      [39, 7 + nameHeight]
    ],
    typArea: [
      [9, 42 - nameHeight],
      [39, 42]
    ],
    organisationNameArea: [
      [40, 42 - nameHeight],
      [72, 42]
    ],
    einheitAnchor: [40, 4.5],
    accepts: fahrzeugAccepts,
    padding: [15, 10, 10]
  },
  {
    id: "anhaenger-abrollbehaelter",
    label: "Anhänger, Typ Abrollbehälter",
    size: [75, 55],
    render: (svg, props) => svg.g().push(svg.path("M7,0 v44 h68 M7,16 h-6 v3 h7")).push(applyProps2(svg.path("M16,1.5 Q36.5,10 74,1.5 v39.5 H16 z"), props)).push(svg.circle([13, 8], 3)).push(svg.circle([16, 49], 5)).push(svg.circle([65, 49], 5)),
    clipPath: (svg) => svg.path("M16,1.5 Q36.5,10 74,1.5 v39.5 H16 z"),
    paintableArea: [
      [16, 1],
      [75, 41]
    ],
    nameArea: [
      [18, 7],
      [35, 7 + nameHeight]
    ],
    typArea: [
      [18, 39 - nameHeight],
      [35, 39]
    ],
    organisationNameArea: [
      [40, 39 - nameHeight],
      [72, 39]
    ],
    einheitAnchor: [39.5, 4.5],
    accepts: [...fahrzeugAccepts, "einheit", "verwaltungsstufe"],
    padding: [15, 10, 10]
  },
  {
    id: "anhaenger-wechselbehaelter",
    label: "Anhänger, Typ Wechselbehälter/Container",
    size: [75, 55],
    render: (svg, props) => svg.g().push(svg.path("M7,0 v44 h68 M7,16 h-6 v3 h7")).push(applyProps2(svg.path("M10,5 H74 v36 H10z"), props)).push(svg.path("M10,5 a4 4 180 0 1 8 0m48 0a4 4 180 0 1 8 0")).push(svg.circle([16, 49], 5)).push(svg.circle([65, 49], 5)),
    clipPath: (svg) => svg.path("M10,5 H74 v36 H10z"),
    paintableArea: [
      [10, 5],
      [74, 41]
    ],
    nameArea: [
      [12, 7],
      [35, 7 + nameHeight]
    ],
    typArea: [
      [12, 39 - nameHeight],
      [35, 39]
    ],
    organisationNameArea: [
      [40, 39 - nameHeight],
      [72, 39]
    ],
    einheitAnchor: [39.5, 4.5],
    accepts: [...fahrzeugAccepts, "einheit", "verwaltungsstufe"],
    padding: [15, 10, 10]
  },
  {
    id: "anhaenger-pkw",
    label: "Anhänger von Pkw gezogen",
    size: [75, 55],
    render: (svg, props) => svg.g().push(applyProps2(svg.path("M7,44 V1.5 Q35,10 74,1.5 V44 Z"), props)).push(svg.path("M7,16 h-6 v3 h7")).push(svg.circle([42, 49], 5)),
    clipPath: (svg) => svg.path("M7,44 V1.5 Q35,10 74,1.5 V44 Z"),
    paintableArea: [
      [7, 0],
      [75, 45]
    ],
    nameArea: [
      [9, 7],
      [39, 7 + nameHeight]
    ],
    typArea: [
      [9, 42 - nameHeight],
      [39, 42]
    ],
    organisationNameArea: [
      [40, 42 - nameHeight],
      [72, 42]
    ],
    einheitAnchor: [40, 4.5],
    accepts: fahrzeugAccepts,
    padding: [15, 10, 10]
  },
  {
    id: "anhaenger-lkw",
    label: "Anhänger von Lkw gezogen",
    size: [75, 55],
    render: (svg, props) => svg.g().push(applyProps2(svg.path("M7,44 V1.5 Q35,10 74,1.5 V44 Z"), props)).push(svg.path("M7,16 h-6 v3 h7")).push(svg.circle([35, 49], 5)).push(svg.circle([49, 49], 5)),
    clipPath: (svg) => svg.path("M7,44 V1.5 Q35,10 74,1.5 V44 Z"),
    paintableArea: [
      [7, 0],
      [75, 45]
    ],
    nameArea: [
      [9, 7],
      [39, 7 + nameHeight]
    ],
    typArea: [
      [9, 42 - nameHeight],
      [39, 42]
    ],
    organisationNameArea: [
      [40, 42 - nameHeight],
      [72, 42]
    ],
    einheitAnchor: [40, 4.5],
    accepts: fahrzeugAccepts,
    padding: [15, 10, 10]
  },
  {
    id: "schienenfahrzeug",
    label: "Schienenfahrzeug",
    ...fahrzeugGrundzeichen,
    size: [75, 55],
    render: (svg, props) => svg.g().push(applyProps2(fahrzeug.render(svg), props)).push(svg.circle([10, 49], 5)).push(svg.circle([22, 49], 5)).push(svg.circle([53, 49], 5)).push(svg.circle([65, 49], 5))
  },
  {
    id: "kettenfahrzeug",
    label: "Kettenfahrzeug",
    ...fahrzeugGrundzeichen,
    size: [75, 55],
    render: (svg, props) => svg.g().push(applyProps2(fahrzeug.render(svg), props)).push(svg.path("M8 45 a4.5 4.5 0 0 0 0 9 h59 a4.5 4.5 0 0 0 0 -9 Z"))
  },
  {
    id: "fahrrad",
    label: "Fahrrad",
    accepts: [],
    deprecated: "Ersetzt durch 'zweirad'",
    ...symbolShape(fahrrad)
  },
  {
    id: "kraftrad",
    label: "Kraftrad",
    accepts: [],
    deprecated: "Ersetzt durch 'zweirad'",
    ...symbolShape(kraftrad)
  },
  {
    id: "zweirad",
    label: "Zweirad, Kraftrad",
    accepts: [],
    ...symbolShape(zweirad)
  },
  {
    id: "wasserfahrzeug",
    label: "Wasserfahrzeug",
    size: wasserfahrzeug.size,
    nameArea: [
      [3, 2.5],
      [20, 7]
    ],
    typArea: [
      [3, 11.75 - nameHeight],
      [35, 11.75]
    ],
    organisationNameArea: [
      [21.75, 11.75],
      [21.75 + 13, 11.75 + 3]
    ],
    accepts: [
      "einheit",
      "verwaltungsstufe",
      "organisation",
      "fachaufgabe",
      "name",
      "typ"
    ],
    ...singleShape(wasserfahrzeug.render)
  },
  {
    id: "flugzeug",
    label: "Flugzeug",
    accepts: ["einheit", "verwaltungsstufe", "organisation"],
    ...symbolShape(flugzeug)
  },
  {
    id: "hubschrauber",
    label: "Hubschrauber",
    accepts: ["einheit", "verwaltungsstufe", "organisation"],
    ...symbolShape(hubschrauber)
  },
  {
    id: "massnahme",
    label: "Maßnahme",
    size: [45, 36],
    accepts: ["symbol", "farbe"],
    defaultColor: "#3264fa",
    ...singleShape((svg) => svg.path("M22.5,34 L43.2,1 H1.8 Z").attr("fill", "white").attr("stroke", "currentColor")),
    padding: [15, 15, 5]
  },
  {
    id: "anlass",
    label: "Anlass, Ereignis",
    size: [45, 36],
    render: (svg) => svg.path("M1,0.6 L22.5,34 L44,0.6").attr("fill", "white"),
    clipPath: (svg) => svg.path("M1,0.6 L22.5,34 L44,0.6 Z"),
    accepts: ["symbol"],
    padding: [5, 15, 15]
  },
  {
    id: "gefahr",
    label: "Gefahr",
    size: [45, 36],
    accepts: ["symbol", "farbe"],
    defaultColor: "#fa321e",
    ...singleShape((svg) => svg.path("M22.5,1.8 L43.2,35 H1.8 Z").attr("fill", "white").attr("stroke", "currentColor")),
    padding: [15, 15, 5]
  },
  {
    id: "gefahr-vermutet",
    label: "Gefahr (vermutet)",
    size: [51.5, 36],
    accepts: ["symbol", "farbe"],
    defaultColor: "#fa321e",
    render: (svg) => svg.g().push(svg.path("M28,2 l20.7,33 h-41.4 Z").attr("fill", "white").attr("stroke", "currentColor")).push(renderText(svg, "?").attr("y", 25).attr("fill", "currentColor")),
    clipPath: (svg) => svg.path("M28,2 l20.7,33 h-41.4 Z"),
    paintableArea: [
      [18, 16],
      [38, 31]
    ]
  },
  {
    id: "gefahr-akut",
    label: "Gefahr (akut)",
    size: [51.5, 36],
    accepts: ["symbol", "farbe"],
    defaultColor: "#fa321e",
    render: (svg) => svg.g().push(svg.path("M28,2 l20.7,33 h-41.4 Z").attr("fill", "white").attr("stroke", "currentColor")).push(svg.path("M5,3 v15 h4.5 v-15 Z m0,17 v4 h4.5 v-4 Z").attr("fill", "currentColor").attr("stroke", "none")),
    clipPath: (svg) => svg.path("M28,2 l20.7,33 h-41.4 Z"),
    paintableArea: [
      [18, 16],
      [38, 31]
    ]
  }
];

// vendor/taktische-zeichen/organisationen.js
var organisationen = [
  {
    id: "feuerwehr",
    label: "Feuerwehr",
    background: "#fa321e",
    textColor: "#ffffff"
  },
  {
    id: "thw",
    label: "THW",
    background: "#003399",
    textColor: "#ffffff"
  },
  {
    id: "fuehrung",
    label: "Führung",
    background: "#fafa00"
  },
  {
    id: "polizei",
    label: "Polizei",
    background: "#64dc32"
  },
  {
    id: "gefahrenabwehr",
    label: "Gefahrenabwehr",
    background: "#fa8c00"
  },
  {
    id: "hilfsorganisation",
    label: "Hilfsorganisationen",
    background: "#ffffff"
  },
  {
    id: "bundeswehr",
    label: "Bundeswehr",
    background: "#b4783c",
    textColor: "#ffffff"
  },
  {
    id: "zivil",
    label: "Zivile Einheiten",
    background: "#bebebe",
    textColor: "#ffffff"
  }
];

// vendor/taktische-zeichen/verwaltungsstufen.js
function stern(svg) {
  return svg.path("M5,0 v10 M9.33,7.5 L0.67,2.5 M9.33,2.5 L0.67,7.5");
}
function defineStern(svg) {
  return svg.def(stern(svg).attr("transform", "scale(0.8)").attr("id", "tz_stern"));
}
function sterne(count) {
  return {
    size: [9 * count - 1, 9],
    render: (svg) => {
      const g = defineStern(svg).g();
      for (let i2 = 0; i2 < count; i2++) {
        g.push(svg.use("#tz_stern").attr("x", 9 * i2));
      }
      return g;
    }
  };
}
var verwaltungsstufen = [
  {
    id: "gemeinde",
    label: "Gemeinde, kreisangehörige Stadt",
    size: [8, 9],
    render: (svg) => svg.g().push(stern(svg).attr("transform", "scale(0.8)"))
  },
  {
    id: "kreis",
    label: "Kreis, Landkreis, kreisfreie Stadt",
    ...sterne(2)
  },
  {
    id: "bezirk",
    label: "Bezirk",
    ...sterne(3)
  },
  {
    id: "land",
    label: "Land, Freistaat",
    ...sterne(4)
  },
  {
    id: "brd",
    label: "Bundesrepublik Deutschland",
    ...sterne(5)
  },
  {
    id: "eu",
    label: "Europäische Union",
    size: [33, 19],
    render: (svg) => {
      const g = defineStern(svg).g();
      return g.push(svg.use("#tz_stern").attr("x", 8)).push(svg.use("#tz_stern").attr("y", 5)).push(svg.use("#tz_stern").attr("x", 17)).push(svg.use("#tz_stern").attr("x", 8).attr("y", 10)).push(svg.use("#tz_stern").attr("x", 17).attr("y", 10)).push(svg.use("#tz_stern").attr("x", 25).attr("y", 5));
    }
  }
];

// vendor/taktische-zeichen/taktisches-zeichen.js
function get(id, items2) {
  if (!id)
    return void 0;
  const item = items2.find((i2) => i2.id === id);
  if (!item)
    throw new Error(`Item not found: ${id}`);
  return item;
}
function erzeugeTaktischesZeichen({ text, typ, name, organisationName, farbe, skipFontRegistration, ...spec }) {
  var _a7, _b2, _c, _d, _e, _f, _g, _h, _i, _j;
  const grund = get(spec.grundzeichen, grundzeichen);
  const org = get(spec.organisation, organisationen);
  const fachaufgabe = get(spec.fachaufgabe, fachaufgaben);
  const einheit = get(spec.einheit, einheiten);
  const verwaltungsstufe = get(spec.verwaltungsstufe, verwaltungsstufen);
  const funktion = get(spec.funktion, funktionen);
  const symbol = get(spec.symbol, symbole);
  if (!grund && !symbol) {
    throw new Error('Entweder "grundzeichen" oder "symbol" müssen angegeben werden.');
  }
  const svg = new SVG({ skipFontRegistration }).attr("color", "black").attr("fill", "transparent").attr("stroke", "black").attr("stroke-width", 2);
  const viewBox = [
    [0, 0],
    [0, 0]
  ];
  if (grund) {
    viewBox[1] = grund.size;
    const fill = accepts(grund, "organisation") ? org == null ? void 0 : org.background : void 0;
    svg.attr("color", (_b2 = (_a7 = accepts(grund, "farbe") && farbe ? farbe : grund.defaultColor) != null ? _a7 : accepts(grund, "organisation") ? org == null ? void 0 : org.textColor : void 0) != null ? _b2 : "black");
    svg.push(grund.render(svg, { fill }));
    const clipPathId = `tz_${grund.id}`;
    if (grund.clipPath) {
      svg.def(svg.clipPath(clipPathId).push(grund.clipPath(svg)));
    }
    let mainPosition = [0, 0];
    let mainScale = 1;
    if (fachaufgabe && accepts(grund, "fachaufgabe")) {
      const placed = placeComponent({
        parent: grund,
        component: fachaufgabe,
        padding: fachaufgabe.cover ? void 0 : grund.padding,
        svg
      });
      svg.push(svg.g().push(placed.element).attr("clip-path", `url(#${clipPathId})`));
      mainPosition = placed.offset;
      mainScale = placed.scale;
    }
    let topAnchor = (_c = grund.einheitAnchor) != null ? _c : [
      viewBox[0][0] + (viewBox[1][0] - viewBox[0][0]) / 2,
      0
    ];
    if (einheit && accepts(grund, "einheit")) {
      const position = [
        topAnchor[0] - einheit.size[0] / 2,
        topAnchor[1] - einheit.size[1]
      ];
      topAnchor = addPoints(topAnchor, [0, -einheit.size[1]]);
      const ydiff = viewBox[0][1] - position[1];
      if (ydiff > 0) {
        viewBox[0] = subtractPoints(viewBox[0], [0, ydiff]);
        viewBox[1] = addPoints(viewBox[1], [0, ydiff]);
      }
      svg.push(einheit.render(svg).attr("transform", `translate(${position[0]},${position[1]})`));
    }
    if (verwaltungsstufe && accepts(grund, "verwaltungsstufe")) {
      const position = [
        topAnchor[0] - verwaltungsstufe.size[0] / 2,
        topAnchor[1] - verwaltungsstufe.size[1]
      ];
      topAnchor = addPoints(topAnchor, [0, -verwaltungsstufe.size[1]]);
      const ydiff = viewBox[0][1] - position[1];
      if (ydiff > 0) {
        viewBox[0] = subtractPoints(viewBox[0], [0, ydiff]);
        viewBox[1] = addPoints(viewBox[1], [0, ydiff]);
      }
      const xdiff = viewBox[0][0] - position[0];
      if (xdiff > 0) {
        viewBox[0] = subtractPoints(viewBox[0], [xdiff, 0]);
        viewBox[1] = addPoints(viewBox[1], [2 * xdiff, 0]);
      }
      svg.push(verwaltungsstufe.render(svg).attr("transform", `translate(${position[0]},${position[1]})`));
    }
    if (funktion && accepts(grund, "funktion")) {
      const offset = (grund.size[0] - funktion.size[0]) / 2;
      svg.push(svg.g().attr("clip-path", `url(#${clipPathId})`).push(funktion.render(svg).attr("transform", `translate(${offset},0)`)));
    }
    if (accepts(grund, "symbol")) {
      if (symbol) {
        svg.push(svg.g().attr("color", farbe).attr("clip-path", `url(#${clipPathId})`).push(placeComponent({
          parent: grund,
          component: symbol,
          padding: grund.padding,
          svg
        }).element));
      }
      if (text) {
        svg.push(svg.g().attr("color", farbe).attr("clip-path", `url(#${clipPathId})`).push(placeComponent({
          parent: grund,
          component: createTextSymbol(text),
          padding: (_d = grund.textPadding) != null ? _d : grund.padding,
          svg
        }).element));
      }
    }
    if (name && accepts(grund, "name")) {
      const grundNameArea = (_f = (_e = grund.nameArea) != null ? _e : grund.paintableArea) != null ? _f : [[0, 0], grund.size];
      const fachaufgabeNameArea = (fachaufgabe == null ? void 0 : fachaufgabe.nameArea) && transformRect(fachaufgabe.nameArea(grundNameArea), {
        offset: mainPosition,
        scale: mainScale
      });
      const paintableArea = fachaufgabeNameArea != null ? fachaufgabeNameArea : grundNameArea;
      svg.push(svg.g().attr("clip-path", `url(#${clipPathId})`).push(placeComponent({
        parent: { ...grund, paintableArea },
        component: createTextSymbol(name),
        align: ["start", "start"],
        svg
      }).element));
    }
    if (organisationName && accepts(grund, "name")) {
      const grundNameArea = (_h = (_g = grund.organisationNameArea) != null ? _g : grund.paintableArea) != null ? _h : [[0, 0], grund.size];
      const fachaufgabeNameArea = (fachaufgabe == null ? void 0 : fachaufgabe.organisationNameArea) && transformRect(fachaufgabe.organisationNameArea(grundNameArea), {
        offset: mainPosition,
        scale: mainScale
      });
      const paintableArea = fachaufgabeNameArea != null ? fachaufgabeNameArea : grundNameArea;
      svg.push(svg.g().attr("clip-path", `url(#${clipPathId})`).push(placeComponent({
        parent: { ...grund, paintableArea },
        component: createTextSymbol(organisationName),
        align: ["end", "end"],
        svg
      }).element));
    }
    if (typ && accepts(grund, "typ")) {
      const grundTypArea = (_j = (_i = grund.typArea) != null ? _i : grund.paintableArea) != null ? _j : [[0, 0], grund.size];
      const fachaufgabeTypArea = (fachaufgabe == null ? void 0 : fachaufgabe.typArea) && transformRect(fachaufgabe.typArea(grundTypArea), {
        offset: mainPosition,
        scale: mainScale
      });
      const paintableArea = fachaufgabeTypArea != null ? fachaufgabeTypArea : grundTypArea;
      svg.push(svg.g().attr("clip-path", `url(#${clipPathId})`).push(placeComponent({
        parent: { ...grund, paintableArea },
        component: createTextSymbol(typ),
        align: ["start", "end"],
        svg
      }).element));
    }
  } else if (symbol) {
    viewBox[1] = symbol.size;
    svg.attr("color", farbe != null ? farbe : "black");
    svg.attr("stroke", "currentColor");
    svg.push(symbol.render(svg));
  } else {
    throw new Error('Entweder "grundzeichen" oder "symbol" müssen angegeben werden.');
  }
  svg.attr("viewBox", viewBox.flatMap((p) => p).join(" "));
  return new ImageImpl(svg, [
    viewBox[1][0] - viewBox[0][0],
    viewBox[1][1] - viewBox[0][1]
  ]);
}
function accepts({ accepts: accepts2 }, type) {
  if (!accepts2)
    return true;
  return accepts2.includes(type);
}

// js/symbols.js
var ORG = {
  fw: { fill: "#c8102e", text: "#ffffff", name: "Feuerwehr" },
  rd: { fill: "#ffffff", text: "#c8102e", name: "Rettungsdienst" },
  thw: { fill: "#0057b8", text: "#ffffff", name: "THW" },
  pol: { fill: "#009640", text: "#ffffff", name: "Polizei" },
  fue: { fill: "#ffd500", text: "#111111", name: "Führung" },
  sonst: { fill: "#ff7f00", text: "#111111", name: "Sonstige" }
};
var STROKE = "#111";
var font = 'font-family="Helvetica, Arial, sans-serif" font-weight="700"';
function fitText(label, maxW = 48, base2 = 22) {
  const n = Math.max(1, String(label).length);
  return Math.max(8, Math.min(base2, maxW / n * 1.7));
}
function txt(label, x, y, color, maxW, base2) {
  const fs = fitText(label, maxW, base2);
  return `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-size="${fs.toFixed(1)}" ${font} fill="${color}">${esc2(label)}</text>`;
}
function esc2(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
}
var place = (fill, color, label) => (o) => `
    <circle cx="32" cy="32" r="27" fill="${fill}" stroke="${STROKE}" stroke-width="2.5"/>
    ${txt(o.text || label, 32, 33, color, 40)}`;
var danger = (label, extra = "") => (o) => `
    <path d="M32 4 L61 58 L3 58 Z" fill="#ffd500" stroke="${STROKE}" stroke-width="3" stroke-linejoin="round"/>
    ${extra || txt(o.text || label, 32, 42, "#111", 28, 20)}`;
var boxed = (fill, color, label) => (o) => `
    <rect x="4" y="12" width="56" height="40" rx="4" fill="${fill}" stroke="${STROKE}" stroke-width="2.5"/>
    ${txt(o.text || label, 32, 32, color, 50)}`;
var smoke = () => `
  <path d="M14 46 C6 46 6 34 14 34 C14 24 28 22 30 30 C34 20 50 22 50 34 C60 34 60 46 50 46 Z" fill="#8a8f98" stroke="#111" stroke-width="2.5"/>
  <path d="M20 54 L44 54" stroke="#8a8f98" stroke-width="4" stroke-linecap="round"/>`;
var nozzle = (label) => (o) => `
  <path d="M4 26 L34 26 L60 20 L60 44 L34 38 L4 38 Z" fill="${ORG.fw.fill}" stroke="#111" stroke-width="2.5" stroke-linejoin="round"/>
  ${txt(o.text || label, 22, 32, "#fff", 26, 16)}`;
var hydrant = (label) => (o) => `
  <circle cx="32" cy="32" r="26" fill="#0057b8" stroke="#111" stroke-width="2.5"/>
  <circle cx="32" cy="32" r="9" fill="#fff"/>
  ${txt(o.text || label, 32, 52, "#fff", 30, 11)}`;
var marker = (fill) => () => `
  <path d="M32 60 C20 42 12 34 12 24 A20 20 0 0 1 52 24 C52 34 44 42 32 60 Z" fill="${fill}" stroke="#111" stroke-width="2.5"/>
  <circle cx="32" cy="24" r="7" fill="#fff"/>`;
var stairs = () => `
  <rect x="4" y="4" width="56" height="56" rx="3" fill="#fff" stroke="#111" stroke-width="2.5"/>
  <path d="M12 52 L12 42 L22 42 L22 32 L32 32 L32 22 L42 22 L42 12 L52 12" fill="none" stroke="#111" stroke-width="3.5"/>`;
var lift = () => `
  <rect x="4" y="4" width="56" height="56" rx="3" fill="#fff" stroke="#111" stroke-width="2.5"/>
  <path d="M24 26 L32 12 L40 26 Z M24 38 L32 52 L40 38 Z" fill="#111"/>`;
var bolt = (bg) => () => `
  <path d="M32 4 L61 58 L3 58 Z" fill="${bg}" stroke="#111" stroke-width="3" stroke-linejoin="round"/>
  <path d="M35 20 L24 41 L32 41 L28 54 L41 32 L33 32 Z" fill="#111"/>`;
var tzCache = /* @__PURE__ */ new Map();
var dv = (spec, text = "") => (o) => {
  const t = (o && o.text != null && o.text !== "" ? o.text : text) || void 0;
  const key3 = JSON.stringify(spec) + "|" + (t || "");
  let out = tzCache.get(key3);
  if (!out) {
    try {
      const sp = t && spec.grundzeichen && !spec.grundzeichen.startsWith("gefahr") ? { ...spec, fachaufgabe: void 0, symbol: void 0 } : spec;
      const img = erzeugeTaktischesZeichen({ ...sp, text: t, skipFontRegistration: true });
      const [w, h] = img.size, sc = 60 / Math.max(w, h);
      const uidn = tzCache.size;
      out = img.toString().replace(/^<\?xml[^>]*>/, "").replace(/tz_([\w-]+)/g, (m, g) => `tz${uidn}_${g}`).replace("<svg ", `<svg x="${(32 - w * sc / 2).toFixed(2)}" y="${(32 - h * sc / 2).toFixed(2)}" width="${(w * sc).toFixed(2)}" height="${(h * sc).toFixed(2)}" overflow="visible" `);
    } catch (e) {
      out = `<circle cx="32" cy="32" r="20" fill="#ccc"/>`;
    }
    tzCache.set(key3, out);
  }
  return out;
};
var KFZ = "kraftfahrzeug-landgebunden";
var fwKfz = (fachaufgabe, text) => dv({ grundzeichen: KFZ, organisation: "feuerwehr", fachaufgabe }, text);
var fwEinheit = (einheit, text, fachaufgabe = "brandbekaempfung") => dv({ grundzeichen: "taktische-formation", organisation: "feuerwehr", fachaufgabe, einheit }, text);
var gefahr = (extra, text) => dv({ grundzeichen: "gefahr", ...extra }, text);
var stelle = (extra, text) => dv({ grundzeichen: "stelle", ...extra }, text);
var sym = (id) => dv({ symbol: id });
var CATEGORIES = [
  { id: "fzg", name: "Fahrzeuge" },
  { id: "einh", name: "Einheiten & Führung" },
  { id: "gef", name: "Gefahren & Schaden" },
  { id: "pers", name: "Personen" },
  { id: "stelle", name: "Stellen & Maßnahmen" },
  { id: "geb", name: "Gebäude" }
];
var SYMBOLS = [
  // Fahrzeuge Feuerwehr (DV 102: Kraftfahrzeug, Feuerwehr-Rot, Fachaufgabe)
  { id: "fw-elw", cat: "fzg", name: "ELW", svg: fwKfz("fuehrung", "ELW"), editableText: true },
  ...["HLF", "LF", "TLF"].map((l) => ({ id: "fw-" + l.toLowerCase(), cat: "fzg", name: l, svg: fwKfz(void 0, l), editableText: true })),
  { id: "fw-dlk", cat: "fzg", name: "DLK", svg: dv({ grundzeichen: KFZ, organisation: "feuerwehr", symbol: "drehleiter" }, ""), editableText: true },
  { id: "fw-rw", cat: "fzg", name: "RW", svg: fwKfz("technische-hilfeleistung", "RW"), editableText: true },
  { id: "fw-gw", cat: "fzg", name: "GW", svg: fwKfz("logistik", "GW"), editableText: true },
  { id: "fw-mtw", cat: "fzg", name: "MTW", svg: fwKfz("transport", "MTW"), editableText: true },
  { id: "fw-wlf", cat: "fzg", name: "WLF", svg: dv({ grundzeichen: "wechsellader", organisation: "feuerwehr" }, "WLF"), editableText: true },
  { id: "fw-sw", cat: "fzg", name: "SW", svg: fwKfz("wasserversorgung", "SW"), editableText: true },
  ...["RTW", "NEF", "KTW", "NAW"].map((l) => ({ id: "rd-" + l.toLowerCase(), cat: "fzg", name: l, svg: dv({ grundzeichen: KFZ, organisation: "hilfsorganisation", fachaufgabe: "rettungswesen" }, l), editableText: true })),
  { id: "pol-fzg", cat: "fzg", name: "Polizei", svg: dv({ grundzeichen: KFZ, organisation: "polizei" }, "POL"), editableText: true },
  { id: "thw-fzg", cat: "fzg", name: "THW", svg: dv({ grundzeichen: KFZ, organisation: "thw" }, "THW"), editableText: true },
  { id: "sonst-fzg", cat: "fzg", name: "Fahrzeug", svg: dv({ grundzeichen: KFZ, organisation: "gefahrenabwehr" }, ""), editableText: true },
  // Einheiten & Führung
  { id: "el", cat: "einh", name: "Einsatzleitung", svg: dv({ grundzeichen: "befehlsstelle", organisation: "fuehrung" }, "EL"), editableText: true },
  { id: "fw-fk", cat: "einh", name: "Führungskraft", svg: dv({ grundzeichen: "person", organisation: "feuerwehr", funktion: "fuehrungskraft" }, ""), editableText: true },
  { id: "ea", cat: "einh", name: "Einsatzabschnitt", svg: dv({ grundzeichen: "befehlsstelle", organisation: "fuehrung" }, "EA"), editableText: true },
  { id: "fw-trupp", cat: "einh", name: "Trupp", svg: fwEinheit("trupp", ""), editableText: true },
  { id: "fw-staffel", cat: "einh", name: "Staffel", svg: fwEinheit("staffel", ""), editableText: true },
  { id: "fw-gruppe", cat: "einh", name: "Gruppe", svg: fwEinheit("gruppe", ""), editableText: true },
  { id: "fw-zug", cat: "einh", name: "Zug", svg: fwEinheit("zug", ""), editableText: true },
  { id: "fw-verband", cat: "einh", name: "Verband", svg: fwEinheit("bereitschaft", ""), editableText: true },
  { id: "at-trupp", cat: "einh", name: "Atemschutztrupp", svg: dv({ grundzeichen: "taktische-formation", organisation: "feuerwehr", einheit: "trupp" }, "AGT"), editableText: true },
  { id: "rd-einheit", cat: "einh", name: "San-Einheit", svg: dv({ grundzeichen: "taktische-formation", organisation: "hilfsorganisation", fachaufgabe: "rettungswesen", einheit: "gruppe" }, ""), editableText: true },
  { id: "thw-einheit", cat: "einh", name: "THW-Einheit", svg: dv({ grundzeichen: "taktische-formation", organisation: "thw", einheit: "zug" }, "THW"), editableText: true },
  // Schaden & Gefahren
  { id: "schadenstelle", cat: "gef", name: "Schadenstelle / Ereignis", svg: dv({ grundzeichen: "anlass" }, ""), editableText: true },
  { id: "brand-entst", cat: "gef", name: "Entstehungsbrand", svg: sym("entstehungsbrand") },
  { id: "brand", cat: "gef", name: "Fortentwickelter Brand", svg: sym("fortentwickelter-brand") },
  { id: "brand-voll", cat: "gef", name: "Vollbrand", svg: sym("vollbrand") },
  { id: "rauch", cat: "gef", name: "Rauch", svg: smoke },
  { id: "gefahr", cat: "gef", name: "Gefahr", svg: gefahr({}, ""), editableText: true },
  { id: "gefahr-verm", cat: "gef", name: "Gefahr vermutet", svg: dv({ grundzeichen: "gefahr-vermutet" }) },
  { id: "gefahr-akut", cat: "gef", name: "Gefahr akut", svg: dv({ grundzeichen: "gefahr-akut" }) },
  { id: "gef-a", cat: "gef", name: "Atomar (A)", svg: gefahr({}, "A") },
  { id: "gef-b", cat: "gef", name: "Biologisch (B)", svg: gefahr({}, "B") },
  { id: "gef-c", cat: "gef", name: "Chemisch (C)", svg: gefahr({}, "C") },
  { id: "gef-ex", cat: "gef", name: "Explosion", svg: gefahr({}, "Ex") },
  { id: "gef-strom", cat: "gef", name: "Elektrizität", svg: gefahr({ symbol: "elektrizitaet" }) },
  { id: "gef-gas", cat: "gef", name: "Gas", svg: gefahr({}, "Gas") },
  { id: "gef-einsturz", cat: "gef", name: "Einsturz", svg: gefahr({ symbol: "teilzerstoert" }) },
  { id: "wasser", cat: "gef", name: "Wasser/Überflutung", svg: gefahr({ symbol: "wasser" }) },
  { id: "vu", cat: "gef", name: "Verkehrsunfall", svg: dv({ grundzeichen: "anlass" }, "VU") },
  { id: "beschaedigt", cat: "gef", name: "Beschädigt", svg: sym("beschaedigt") },
  { id: "zerstoert", cat: "gef", name: "Zerstört", svg: sym("zerstoert") },
  { id: "blockiert", cat: "gef", name: "Blockiert", svg: sym("blockiert") },
  // Personen (DV 102)
  { id: "person", cat: "pers", name: "Person", svg: sym("person") },
  { id: "p-verletzt", cat: "pers", name: "Verletzt", svg: sym("person-verletzt") },
  { id: "p-vermisst", cat: "pers", name: "Vermisst", svg: sym("person-vermisst") },
  { id: "p-eingeschl", cat: "pers", name: "Verschüttet/Eingeschlossen", svg: sym("person-verschuettet") },
  { id: "p-tot", cat: "pers", name: "Tot", svg: sym("person-tot") },
  { id: "p-gerettet", cat: "pers", name: "Gerettet", svg: sym("person-gerettet") },
  { id: "p-transport", cat: "pers", name: "Zu transportieren", svg: sym("person-zu-transportieren") },
  // Stellen & Maßnahmen
  { id: "bereitst", cat: "stelle", name: "Bereitstellungsraum", svg: stelle({ organisation: "feuerwehr" }, "BR"), editableText: true },
  { id: "sammel", cat: "stelle", name: "Sammelplatz Betroffene", svg: stelle({ symbol: "sammelplatz-betroffene" }) },
  { id: "pa", cat: "stelle", name: "Patientenablage", svg: stelle({ organisation: "hilfsorganisation", fachaufgabe: "rettungswesen" }, "PA"), editableText: true },
  { id: "bhp", cat: "stelle", name: "Behandlungsplatz", svg: stelle({ organisation: "hilfsorganisation", fachaufgabe: "aerztliche-versorgung" }, "BHP"), editableText: true },
  { id: "as", cat: "stelle", name: "Atemschutz-Sammelplatz", svg: stelle({ organisation: "feuerwehr" }, "AS"), editableText: true },
  { id: "dekon", cat: "stelle", name: "Dekon-Platz", svg: stelle({ organisation: "feuerwehr", fachaufgabe: "dekontamination" }) },
  { id: "hydrant-ue", cat: "stelle", name: "Überflurhydrant", svg: hydrant("ÜH"), editableText: true },
  { id: "hydrant-u", cat: "stelle", name: "Unterflurhydrant", svg: hydrant("UH"), editableText: true },
  { id: "wasser-offen", cat: "stelle", name: "Offene Wasserentnahme", svg: stelle({ organisation: "feuerwehr", fachaufgabe: "wasserversorgung" }) },
  { id: "verteiler", cat: "stelle", name: "Verteiler", svg: place(ORG.fw.fill, "#fff", "V") },
  { id: "c-rohr", cat: "stelle", name: "C-Rohr", svg: nozzle("C"), editableText: true },
  { id: "b-rohr", cat: "stelle", name: "B-Rohr", svg: nozzle("B"), editableText: true },
  { id: "wenderohr", cat: "stelle", name: "Wenderohr", svg: nozzle("W"), editableText: true },
  { id: "schaum", cat: "stelle", name: "Schaumrohr", svg: nozzle("S"), editableText: true },
  { id: "massnahme", cat: "stelle", name: "Maßnahme", svg: dv({ grundzeichen: "massnahme" }, ""), editableText: true },
  { id: "pin-rot", cat: "stelle", name: "Markierung", svg: marker("#c8102e") },
  { id: "pin-blau", cat: "stelle", name: "Markierung blau", svg: marker("#0057b8") },
  // Gebäude
  { id: "bmz", cat: "geb", name: "Brandmeldezentrale", svg: boxed("#c8102e", "#fff", "BMZ") },
  { id: "fsd", cat: "geb", name: "Schlüsseldepot", svg: boxed("#c8102e", "#fff", "FSD") },
  { id: "fat", cat: "geb", name: "Feuerwehr-Anzeigetableau", svg: boxed("#c8102e", "#fff", "FAT") },
  { id: "fbf", cat: "geb", name: "Feuerwehr-Bedienfeld", svg: boxed("#c8102e", "#fff", "FBF") },
  { id: "zugang", cat: "geb", name: "Zugang", svg: () => `<rect x="4" y="12" width="56" height="40" rx="4" fill="#009640" stroke="#111" stroke-width="2.5"/><path d="M12 32 H44 M34 22 L46 32 L34 42" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>` },
  { id: "treppe", cat: "geb", name: "Treppenraum", svg: stairs },
  { id: "aufzug", cat: "geb", name: "Aufzug", svg: lift },
  { id: "steig-tr", cat: "geb", name: "Steigleitung trocken", svg: boxed("#0057b8", "#fff", "St tr") },
  { id: "steig-n", cat: "geb", name: "Steigleitung nass", svg: boxed("#0057b8", "#fff", "St n") },
  { id: "wandhydrant", cat: "geb", name: "Wandhydrant", svg: boxed("#0057b8", "#fff", "WH") },
  { id: "sprinkler", cat: "geb", name: "Sprinklerzentrale", svg: boxed("#0057b8", "#fff", "SPZ") },
  { id: "rwa", cat: "geb", name: "RWA-Bedienstelle", svg: boxed("#ff7f00", "#111", "RWA") },
  { id: "gas-abs", cat: "geb", name: "Gas-Absperrung", svg: boxed("#ffd500", "#111", "Gas") },
  { id: "strom-hs", cat: "geb", name: "Strom-Hauptschalter", svg: bolt("#fff") },
  { id: "pv", cat: "geb", name: "PV-Anlage", svg: boxed("#ffd500", "#111", "PV") },
  { id: "gefahrstoff", cat: "geb", name: "Gefahrstofflager", svg: danger("GS") }
];
var byId = new Map(SYMBOLS.map((s) => [s.id, s]));
var symbolById = (id) => byId.get(id) || byId.get("pin-rot");
function symbolInner(id, opts = {}) {
  return symbolById(id).svg(opts);
}
function symbolSVG(id, opts = {}, attrs = "") {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" ${attrs}>${symbolInner(id, opts)}</svg>`;
}

// js/kraefte.js
init_util();

// js/fahrzeuge.js
init_state();
init_util();

// foerderstrecke/js/calc.js
var HOSE = 20;
var R = 63710088e-1;
var rad = (d) => d * Math.PI / 180;
function meters2(a, b) {
  const s = Math.sin(rad(b[0] - a[0]) / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(rad(b[1] - a[1]) / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
}
function cumLen(pts) {
  const c = [0];
  for (let i2 = 1; i2 < pts.length; i2++) c.push(c[i2 - 1] + meters2(pts[i2 - 1], pts[i2]));
  return c;
}
function pointAt(pts, cum, m) {
  if (m <= 0) return pts[0];
  for (let i2 = 1; i2 < pts.length; i2++) if (m <= cum[i2]) {
    const t = (m - cum[i2 - 1]) / (cum[i2] - cum[i2 - 1] || 1);
    return [pts[i2 - 1][0] + (pts[i2][0] - pts[i2 - 1][0]) * t, pts[i2 - 1][1] + (pts[i2][1] - pts[i2 - 1][1]) * t];
  }
  return pts[pts.length - 1];
}
var stepLen = (extra) => HOSE / (1 + (extra || 0) / 100);
function slice(pts, a, b) {
  const c = cumLen(pts);
  return [pointAt(pts, c, a), ...pts.filter((_, i2) => c[i2] > a && c[i2] < b), pointAt(pts, c, b)];
}

// foerderstrecke/js/norm.js
var L2 = (b, p = 0, s = 0, d = 0) => ({ b, p, d, s });
var NORM = {
  "LF 10": L2(14, 0, 1),
  "HLF 10": L2(14, 0, 1),
  "LF 20": L2(14, 0, 1),
  "HLF 20": L2(14, 0, 1),
  "LF 20 KatS": L2(30, 1, 1, 3),
  "LF KatS": L2(30, 1, 1, 3),
  MLF: L2(10, 0, 1),
  TSF: L2(10, 1, 1),
  "TSF-W": L2(10, 1, 1),
  "TSF-L": L2(10, 1, 1),
  "GW-TS": L2(6, 1),
  TSA: L2(8, 1),
  "TLF 2000": L2(4),
  "TLF 2000 St": L2(8),
  "TLF 3000": L2(6),
  "TLF 3000 St": L2(10),
  "TLF 4000": L2(6)
  // St = mit Staffelkabine
};
var MODULE = { "GW-L2": { name: "Modul Wasserversorgung", ...L2(100, 1, 4) } };

// foerderstrecke/js/team.js
function vkey(s) {
  s = String(s || "").toLowerCase().trim();
  const m = s.replace(/\([^)]*\)/g, " ").match(/([a-zäöüß][a-zäöüß.-]*)?\s*(\d{1,3})\s*\/\s*(\d{1,2})\b/);
  if (!m) return s.replace(/\s+/g, " ");
  const place2 = (m[1] || "").replace(/[.-]+$/, "");
  return `${["fl", "florian", "flo"].includes(place2) ? "" : place2} ${+m[2]}/${+m[3]}`;
}
var sameVeh = (a, b) => !!a.id && a.id === b.id || !!a.name && vkey(a.name) === vkey(b.name);
var vehLabel = (v) => [v.typ, v.name].filter(Boolean).join(" · ") || "Fahrzeug";
function slots(r) {
  var _a7;
  const c = r.calc;
  if (!c) return [];
  const a = c.pumps.map((p, i2) => ({ k: String(i2), name: `Pumpe ${i2 + 1}`, ll: p.ll, m: p.m, pin: p.pin, pout: p.pout, bad: p.bad }));
  a.push({ k: "e", name: "Einsatzstelle", ll: r.pts[r.pts.length - 1], m: c.len, pin: c.end, pout: null, bad: false, tank: !!((_a7 = r.opt) == null ? void 0 : _a7.open) });
  return a.map((s, i2) => {
    var _a8, _b2;
    return {
      ...s,
      prev: a[i2 - 1] || null,
      next: a[i2 + 1] || null,
      toNext: a[i2 + 1] ? a[i2 + 1].m - s.m : 0,
      hoses: a[i2 + 1] ? Math.ceil((a[i2 + 1].m - s.m) / stepLen(((_a8 = r.opt) == null ? void 0 : _a8.extra) || 0) - 0.05) * (((_b2 = r.opt) == null ? void 0 : _b2.lines) || 1) : 0
    };
  });
}
var slotName = (r, k) => {
  var _a7;
  return k === "x" ? "ohne feste Pumpe" : ((_a7 = slots(r).find((s) => s.k === k)) == null ? void 0 : _a7.name) || "Pumpe";
};
var allVeh = (r) => Object.entries(r.veh || {}).flatMap(([k, l]) => l.map((v) => ({ ...v, k })));
var has = (r, v, k) => {
  var _a7;
  return (((_a7 = r.veh) == null ? void 0 : _a7[k]) || []).some((x) => sameVeh(x, v));
};
function assign2(r, k, v) {
  var _a7;
  if (k === "x" ? allVeh(r).some((x) => sameVeh(x, v)) : has(r, v, k)) return;
  r.veh || (r.veh = {});
  if (k !== "x") drop(r, "x", v);
  ((_a7 = r.veh)[k] || (_a7[k] = [])).push({ id: v.id || null, name: v.name || "", typ: v.typ || "" });
}
function drop(r, k, v) {
  var _a7;
  if (!((_a7 = r.veh) == null ? void 0 : _a7[k])) return;
  r.veh[k] = r.veh[k].filter((x) => !sameVeh(x, v));
  if (!r.veh[k].length) delete r.veh[k];
}
function unassign(r, v, k = null) {
  for (const q of k == null ? Object.keys(r.veh || {}) : [k]) drop(r, q, v);
  if (k != null) assign2(r, "x", v);
}
var secOf = (sections) => (sections || []).find((s) => !s.br && String(s.name || "").toLowerCase().includes(SEC.toLowerCase())) || null;
var findForce = (forces, v) => forces.find((f) => v.id && f.id === v.id) || forces.find((f) => !f.person && f.status !== "ab" && sameVeh({ name: f.name }, { name: v.name }));
var gone = (v, forces, sec) => {
  const f = sec && findForce(forces, v);
  return !!(f == null ? void 0 : f.fs) && f.sec !== sec.id;
};
function crewOf(r, forces = [], sections = [], routes2 = [r]) {
  const sec = secOf(sections), list = [], free = [];
  for (const v of allVeh(r)) {
    if (gone(v, forces, sec)) continue;
    const o = list.find((x) => sameVeh(x, v)) || (list.push({ id: v.id, name: v.name, typ: v.typ, ks: [] }), list[list.length - 1]);
    if (v.k !== "x") o.ks.push(v.k);
  }
  if (sec) for (const f of forces) {
    if (f.sec !== sec.id || f.person || f.status === "ab" || routes2.some((q) => allVeh(q).some((v) => findForce(forces, v) === f))) continue;
    (r.rec || routes2.filter((q) => !q.rec).length > 1 ? free : list).push({ id: f.id, name: f.name || "", typ: f.typ || "", ks: [] });
  }
  return { list, free };
}
var moved = (s, m) => !!m.p && m.m != null && Math.abs(m.m - s.m) > 30;
function progress(r, mark2) {
  const a = slots(r), on = (f) => a.filter((s) => mark2(s.k)[f] && !(f === "p" && moved(s, mark2(s.k)))).length;
  return { n: a.length, p: on("p"), w: on("w"), sections: a.length - 1, l: a.filter((s) => s.next && mark2(s.k).l).length };
}
var SEC = "Wasserförderung";

// js/fahrzeuge.js
var room2 = () => prefs.unit.id + ":fs";
var byName = (a, b) => String(a.name).localeCompare(String(b.name), "de", { numeric: true });
async function loadFleet() {
  const sb4 = await api();
  const { data, error } = await allRows(() => sb4.from("lk_items").select("id,data,u,deleted").eq("room", room2()).like("id", "fv:%"));
  if (error) throw error;
  const { rows, bad } = await openRows(data.filter((r) => !r.deleted));
  const list = rows.filter((r) => r.data).map((r) => ({ ...r.data, id: r.id.slice(3), u: r.u })).sort(byName);
  if (!bad) keepTypes(list);
  return { list, bad };
}
var SYM = [[/^HLF/, "hlf"], [/^(TLF|PTLF|ULF|TROLF|SONLF|SONTLF|FLF)/, "tlf"], [/^(LF|MLF|TSF|TSA|KLF|STLF)/, "lf"], [/^(DLK|DLA|DL |TM|GM|TGM|MAST)/, "dlk"], [/^(ELW|KDOW|FMKW)/, "elw"], [/^RW/, "rw"], [/^SW/, "sw"], [/^(GW|DEKON|MESS|ABC|CBRN|LIMA|KLAF|KRAN|KRAD|TREPPE)/, "gw"], [/^(MTW|MTF|MZF)/, "mtw"], [/^WLF/, "wlf"]];
var symForType = (typ) => {
  const t = String(typ || "").trim().toUpperCase(), m = SYM.find(([rx]) => rx.test(t));
  return m ? "fw-" + m[1] : null;
};
var TYPES = {
  "KdoW": [1, 0, 0, 0],
  "ELW 1": [1, 0, 2, 0],
  "ELW 2": [1, 1, 4, 0],
  "HLF 10": [0, 1, 8, 4],
  "HLF 20": [0, 1, 8, 4],
  "LF 10": [0, 1, 8, 4],
  "LF 20": [0, 1, 8, 4],
  "LF 20 KatS": [0, 1, 8, 4],
  "MLF": [0, 1, 5, 2],
  "TSF": [0, 1, 5, 2],
  "TSF-W": [0, 1, 5, 2],
  "StLF 10": [0, 1, 5, 2],
  "TLF 2000": [0, 1, 2, 2],
  "TLF 3000": [0, 1, 2, 2],
  "TLF 4000": [0, 1, 2, 2],
  "DLK 23-12": [0, 1, 2, 0],
  "RW": [0, 1, 2, 0],
  "GW-L": [0, 1, 2, 0],
  "GW-G": [0, 1, 2, 0],
  "GW-A": [0, 1, 2, 0],
  "MTW": [0, 1, 8, 0],
  "WLF": [0, 0, 1, 0],
  "RTW": [0, 0, 2, 0],
  "NEF": [0, 0, 2, 0],
  "KTW": [0, 0, 2, 0],
  "NAW": [0, 0, 3, 0]
};
var KEY = "lk:fztyp";
function keepTypes(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify({
      unit: prefs.unit.id,
      typ: Object.fromEntries(list.filter((v) => v.name && v.typ).map((v) => [vkey(v.name), v.typ])),
      vor: Object.fromEntries(list.filter((v) => v.name && VORRANG[v.vor]).map((v) => [vkey(v.name), v.vor]))
    }));
  } catch (e) {
  }
}
function listType(name) {
  var _a7;
  try {
    const c = JSON.parse(localStorage.getItem(KEY)), t = (c == null ? void 0 : c.unit) === ((_a7 = prefs.unit) == null ? void 0 : _a7.id) && c.typ[vkey(name)];
    return typeof t === "string" ? t : "";
  } catch (e) {
    return "";
  }
}
var VORRANG = { 1: "Stufe 1", 2: "Stufe 2", 3: "Stufe 3" };
function vorrang() {
  var _a7;
  let m = {};
  try {
    const c = JSON.parse(localStorage.getItem(KEY));
    if ((c == null ? void 0 : c.unit) === ((_a7 = prefs.unit) == null ? void 0 : _a7.id) && c.vor) m = c.vor;
  } catch (e) {
  }
  return (name) => {
    const n = m[vkey(name)];
    return VORRANG[n] ? n : 9;
  };
}
var _a;
(_a = globalThis.addEventListener) == null ? void 0 : _a.call(globalThis, "lk:unitlost", () => localStorage.removeItem(KEY));
var FUNK = {
  10: ["KdoW"],
  11: ["MZF"],
  12: ["ELW 1"],
  13: ["ELW 2"],
  14: ["MTW"],
  16: ["FmKW"],
  17: ["Krad", "WLF"],
  18: ["FSW"],
  20: ["TLF 3000"],
  21: ["TLF 3000"],
  22: ["TLF 2000"],
  23: ["TLF 4000"],
  25: ["TroLF", "TLF 3000"],
  27: ["SonLF", "TLF 3000"],
  29: ["TLF", "TLF 4000"],
  30: ["DLK", "DLK 23-12"],
  31: ["DLK", "DLK 23-12"],
  32: ["DLK", "DLK 23-12"],
  33: ["Mast", "DLK 23-12"],
  34: ["Kran"],
  35: ["WLF"],
  36: ["WLF"],
  38: ["Treppe"],
  40: ["HLF 20"],
  41: ["LF 20"],
  42: ["HLF 10"],
  43: ["LF 10"],
  // 40/42 mit, 41/43 ohne Rettungssatz
  44: ["TSF"],
  45: ["TSA", "TSA"],
  46: ["TSF-W"],
  47: ["LF", "MLF"],
  48: ["LF", "LF 10"],
  49: ["LF", "MLF"],
  50: ["GW"],
  51: ["GW-Öl"],
  52: ["GW-G"],
  53: ["GW-A"],
  54: ["GW-San"],
  55: ["GW-L"],
  56: ["GW-L"],
  57: ["SW"],
  58: ["SW"],
  59: ["GW"],
  60: ["RW"],
  61: ["RW"],
  62: ["RW"],
  63: ["LiMa"],
  65: ["KlaF"],
  66: ["Mess"],
  67: ["Dekon-P"],
  68: ["Dekon-V"],
  70: ["NAW"],
  71: ["RTW"],
  72: ["KTW"],
  73: ["KTW"],
  75: ["G-RTW", "RTW"],
  76: ["NEF"],
  77: ["ATW", "KTW"],
  78: ["San-Tr", "RTW"],
  79: ["FR", "RTW"],
  90: ["KdoW"],
  91: ["GW"],
  94: ["MTW"],
  95: ["ATV"],
  98: ["WR-Tr"],
  99: ["Boot"]
};
var RD = /^(Rotkreuz|RK|Akkon|Johannes|Sama|Pelikan|Wasserwacht|Bergwacht)\b/i;
var THW = /^(Heros|THW)\b/i;
function vehFromCall(name) {
  var _a7;
  const org = THW.test(name) ? "thw" : RD.test(name) ? "rd" : "fw", nr = (_a7 = String(name || "").match(/(\d{1,3})\s*\/\s*\d{1,2}/)) == null ? void 0 : _a7[1];
  const hit = org === "thw" || org === "rd" && nr < 70 ? null : FUNK[nr];
  const own = listType(name), typ = own || (hit == null ? void 0 : hit[0]) || "";
  const d = TYPES[own] || ((hit == null ? void 0 : hit[1]) === "TSA" ? [0, 0, 0, 0] : TYPES[(hit == null ? void 0 : hit[1]) || (hit == null ? void 0 : hit[0])]) || [0, 1, 2, 0];
  return { typ, staerke: d.slice(0, 3), pa: d[3], org };
}

// js/foerder.js
init_state();
init_util();
var F = null;
var redraw2 = () => {
};
function initFoerder(fn) {
  redraw2 = fn;
  fn();
}
setTimeout(() => {
  onChange(track);
  setInterval(() => {
    if (document.visibilityState === "visible") load();
  }, 3e4);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") load();
  });
  window.addEventListener("online", load);
  track();
});
function track() {
  var _a7, _b2;
  const e = S.e, room4 = ((_a7 = prefs.unit) == null ? void 0 : _a7.id) && ((_b2 = e == null ? void 0 : e.sync) == null ? void 0 : _b2.room) || null;
  if (((F == null ? void 0 : F.eid) || null) === ((e == null ? void 0 : e.id) || null) && ((F == null ? void 0 : F.room) || null) === room4) return;
  if (F == null ? void 0 : F.ch) dropChannel(F.ch);
  F = e ? { eid: e.id, room: room4, ch: null, list: new Map(Object.entries(e.fs || {})), busy: false } : null;
  load();
}
async function load() {
  var _a7;
  const f = F;
  if (!(f == null ? void 0 : f.room) || f.busy || locked() || navigator.onLine === false || !hasKey()) return;
  f.busy = true;
  try {
    const sb4 = await api();
    if (F !== f) return;
    if (!f.ch) {
      f.ch = sb4.channel(`lk:${f.room}:fs`, { config: { private: true, broadcast: { self: false } } });
      f.ch.on("broadcast", { event: "m" }, () => load()).subscribe();
    }
    const { data: heads, error } = await sb4.from("lk_items").select("id,u,deleted").eq("room", f.room + ":fs");
    if (error || F !== f) return;
    let ch = false;
    for (const h of heads) if (h.deleted && f.list.delete(h.id)) ch = true;
    const want = heads.filter((h) => {
      var _a8;
      return !h.deleted && ((_a8 = f.list.get(h.id)) == null ? void 0 : _a8.u) !== h.u;
    }).map((h) => h.id);
    if (want.length) {
      const r = await sb4.from("lk_items").select("id,data,u").eq("room", f.room + ":fs").in("id", want);
      if (r.error || F !== f) return;
      for (const x of (await openRows(r.data)).rows) if (x.data) {
        f.list.set(x.id, { u: x.u, data: x.data });
        ch = true;
      }
    }
    if (F !== f || !ch || ((_a7 = S.e) == null ? void 0 : _a7.id) !== f.eid || locked()) return;
    S.e.fs = Object.fromEntries(f.list);
    saveEinsatz(S.e);
    redraw2();
    renderRadio();
  } catch (e) {
  } finally {
    f.busy = false;
  }
}
var num = (v) => Math.round(v).toLocaleString("de-DE");
var bar = (v) => v.toFixed(1).replace(".", ",") + " bar";
var routes = () => [...(F == null ? void 0 : F.list) || []].filter(([id]) => id.startsWith("fs:")).map(([id, x]) => ({ ...x.data, id: id.slice(3) }));
var markOf = (r) => (k) => {
  var _a7;
  return ((_a7 = F == null ? void 0 : F.list.get(`fp:${r.id}:${k}`)) == null ? void 0 : _a7.data) || {};
};
var foerderCount = () => routes().length;
function drawFoerder(L3, layer) {
  var _a7, _b2;
  layer.clearLayers();
  if (!S.e || (F == null ? void 0 : F.eid) !== S.e.id || prefs.foerder === false) return;
  if (F.list.size || S.e.fs) S.e.fs = Object.fromEntries(F.list);
  for (const r of routes()) {
    if (!(((_a7 = r.pts) == null ? void 0 : _a7.length) > 1)) continue;
    const two = ((_b2 = r.opt) == null ? void 0 : _b2.lines) === 2, info = () => infoDlg(r), ln = (color, weight, o = {}) => L3.polyline(r.pts, { color, weight, interactive: false, pane: "hyd", ...o }).addTo(layer);
    ln("#fff", two ? 11 : 8, { opacity: 0.9 });
    ln("#0b63ce", two ? 8 : 5);
    if (two) ln("#fff", 2);
    const sl = slots(r), mark2 = markOf(r), st = (i2) => {
      const m = sl[i2] && mark2(sl[i2].k);
      return !m ? "" : m.w ? " ok wm" : m.p && !moved(sl[i2], m) ? " ok" : "";
    };
    for (const s of sl) if (s.next && mark2(s.k).l) L3.polyline(slice(r.pts, s.m, s.next.m), { color: "#1f9d55", weight: two ? 8 : 5, interactive: false, pane: "hyd" }).addTo(layer);
    ln("#000", 26, { opacity: 0, interactive: true }).on("click", info);
    const mk = (ll, cls, t) => L3.marker(ll, { pane: "hyd", keyboard: false, icon: L3.divIcon({ className: "fs-pin", html: `<span class="${cls}">${t}</span>`, iconSize: [28, 28], iconAnchor: [14, 14] }) }).on("click", info).addTo(layer);
    mk(r.pts[r.pts.length - 1], "e" + st(sl.length - 1), "");
    if (r.calc) r.calc.pumps.forEach((p, i2) => mk(p.ll, (p.bad ? "bad" : i2 ? "" : "w") + st(i2), i2 + 1));
    else mk(r.pts[0], "w", "");
  }
}
var waterSec = (e) => secOf(e == null ? void 0 : e.sections);
var isWater = (s) => !!secOf([s]);
var WATER = SEC;
var openWater = () => {
  var _a7;
  return editSection(((_a7 = waterSec(S.e)) == null ? void 0 : _a7.id) || null, null, SEC);
};
function waterBox() {
  const b = document.createElement("div"), l = routes();
  if (!l.length) return b;
  b.className = "sec-units";
  b.innerHTML = `<b>Förderstrecken</b>${l.map((r, i2) => `<button type="button" class="btn" data-r="${i2}">${esc(r.name || "Förderstrecke")}: Pumpen und Stand</button>`).join("")}`;
  b.addEventListener("click", (e) => {
    var _a7;
    const i2 = (_a7 = e.target.closest("[data-r]")) == null ? void 0 : _a7.dataset.r;
    if (i2) infoDlg(l[i2]);
  });
  return b;
}
var crew = (r) => crewOf(r, S.e.forces || [], S.e.sections || [], routes());
var canWrite = () => {
  var _a7;
  return !!(F == null ? void 0 : F.room) && !locked() && ((_a7 = prefs.unit) == null ? void 0 : _a7.role) !== "guest";
};
var chain = Promise.resolve();
var patchRoute = (id, fn) => chain = chain.then(() => writeRoute(id, fn));
async function writeRoute(id, fn) {
  var _a7, _b2, _c, _d;
  const f = F, key3 = "fs:" + id;
  try {
    const sb4 = await api(), q = await sb4.from("lk_items").select("id,data,u,deleted").eq("room", f.room + ":fs").eq("id", key3);
    if (q.error) throw q.error;
    if (!q.data[0] || q.data[0].deleted) throw new Error("Strecke gibt es nicht mehr");
    const x = (await openRows(q.data)).rows[0], data = x.data, was = JSON.stringify(data.veh || {});
    fn(data);
    if (JSON.stringify(data.veh || {}) === was) return true;
    const u = Math.max(Date.now(), x.u + 1);
    data.updated = u;
    const { error } = await sb4.from("lk_items").upsert([{ unit: prefs.unit.id, room: f.room + ":fs", id: key3, kind: "fs", data: await seal(data), u, deleted: false }]);
    if (error) throw error;
    f.list.set(key3, { u, data });
    (_c = (_b2 = (_a7 = f.ch) == null ? void 0 : _a7.send({ type: "broadcast", event: "m", payload: { t: u } })) == null ? void 0 : _b2.catch) == null ? void 0 : _c.call(_b2, () => {
    });
    if (F === f && ((_d = S.e) == null ? void 0 : _d.id) === f.eid) {
      S.e.fs = Object.fromEntries(f.list);
      saveEinsatz(S.e);
      redraw2();
    }
    return true;
  } catch (err) {
    console.warn("Förderstrecke", err);
    return false;
  }
}
async function removeRoute(r) {
  var _a7, _b2, _c, _d;
  const f = F, ids = [...f.list.keys()].filter((k) => k === "fs:" + r.id || k.startsWith(`fp:${r.id}:`));
  try {
    const sb4 = await api(), now = Date.now();
    const { error } = await sb4.from("lk_items").upsert(ids.map((id) => ({ unit: prefs.unit.id, room: f.room + ":fs", id, kind: id.slice(0, 2), data: null, u: Math.max(now, (f.list.get(id).u || 0) + 1), deleted: true })));
    if (error) throw error;
  } catch (err) {
    console.warn("Förderstrecke", err);
    return false;
  }
  for (const id of ids) f.list.delete(id);
  (_c = (_b2 = (_a7 = f.ch) == null ? void 0 : _a7.send({ type: "broadcast", event: "m", payload: { t: Date.now() } })) == null ? void 0 : _b2.catch) == null ? void 0 : _c.call(_b2, () => {
  });
  if (F === f && ((_d = S.e) == null ? void 0 : _d.id) === f.eid) {
    S.e.fs = Object.fromEntries(f.list);
    saveEinsatz(S.e);
    redraw2();
    renderRadio();
  }
  return true;
}
function dropFromRoutes(f) {
  const v = { id: f.id, name: f.name };
  if (!canWrite()) return;
  for (const r of routes()) if (allVeh(r).some((x) => sameVeh(x, v))) patchRoute(r.id, (d) => unassign(d, v));
}
function pumpDlg(r, k) {
  const l = crew(r).list, b = document.createElement("div");
  b.innerHTML = l.map((v, i2) => `<label class="check"><input type="checkbox" value="${i2}" ${v.ks.includes(k) ? "checked" : ""}> <span>${esc(vehLabel(v))}${v.ks.filter((x) => x !== k).length ? ` <small>auch ${v.ks.filter((x) => x !== k).map((x) => slotName(r, x)).join(", ")}</small>` : ""}</span></label>`).join("") || `<p>Im Abschnitt „${SEC}“ ist noch kein Fahrzeug.</p>`;
  b.insertAdjacentHTML("beforeend", '<div class="hint">Ein Fahrzeug darf mehrere Pumpen betreiben. Die Angabe ist freiwillig.</div>');
  sheet({ title: `${slotName(r, k)}: betrieben von`, body: b, buttons: [{ label: "Abbrechen", onClick: () => {
    infoDlg(r);
  } }, { label: "Speichern", cls: "primary", onClick: async () => {
    const on = [...b.querySelectorAll("input:checked")].map((i2) => +i2.value);
    if (!await patchRoute(r.id, (d) => l.forEach((v, i2) => {
      if (on.includes(i2)) assign2(d, k, v);
      else if (v.ks.includes(k)) unassign(d, v, k);
    }))) {
      toast("Nicht gespeichert: keine Verbindung zum Server", 4e3);
      return false;
    }
    const n = routes().find((x) => x.id === r.id);
    if (n) infoDlg(n);
  } }] });
}
function infoDlg(r) {
  const c = r.calc, mark2 = markOf(r), g = c && progress(r, mark2), kv = (a, b) => `<tr><td>${a}</td><td><b>${b}</b></td></tr>`;
  const l = c ? crew(r).list : [], ed = canWrite() && c;
  const s = sheet({ title: r.name || "Förderstrecke", body: c ? `
    ${c.ok ? "" : '<div class="hint warn-box">Der Druck reicht an mindestens einer Stelle nicht. Strecke in der Förderstrecken-App prüfen.</div>'}
    <table class="fs-tab">${kv("Länge", num(c.len) + " m")}${kv("Wassermenge", num(r.opt.q) + " l/min")}${kv("Leitung", r.opt.lines === 2 ? "Doppelleitung B" : "einfache B-Leitung")}
      ${kv("Pumpen PFPN 10-1000", num(c.pumps.length * c.perSite))}${kv("B-Schläuche", num(c.hoses))}${r.opt.open ? kv("Behälter vor der Einsatzstelle", r.opt.vol ? num(r.opt.vol) + " l" : "ja") : ""}${kv(r.opt.open ? "Druck am Behälter" : "Druck an der Einsatzstelle", bar(c.end))}${kv("Aufbau", `${g.p} von ${g.n} Pumpen gesetzt, ${g.l} von ${g.sections} Leitungen liegen, ${g.w} von ${g.n} Wasser marsch`)}</table>
    <table class="fs-tab"><tr><th>Pumpe</th><th>Eingang / Ausgang</th><th>Betrieben von</th><th>Stand</th></tr>${slots(r).map((s2) => {
    const m = mark2(s2.k), mv = moved(s2, m);
    return `<tr><td>${s2.k === "e" ? "Einsatzstelle" : +s2.k + 1}<br><small>${num(s2.m)} m</small></td><td>${s2.pin == null ? "Entnahme" : bar(s2.pin)}${s2.pout ? " / " + bar(s2.pout) : ""}</td><td>${((t = l.filter((v) => v.ks.includes(s2.k)).map((v) => esc(v.name || v.typ)).join("<br>")) => ed ? `<button class="btn small" data-p="${s2.k}">${t || "festlegen"}</button>` : t || "–")()}</td><td>${[m.p && (mv ? "Standort geändert" : `steht ${fmtTime(m.p)}`), m.l && `Leitung ${fmtTime(m.l)}`, m.w && `Wasser ${fmtTime(m.w)}`].filter(Boolean).join("<br>") || "–"}</td></tr>`;
  }).join("")}</table>
    <p><b>Fahrzeuge der Strecke:</b> ${l.map((v) => esc(vehLabel(v))).join(", ") || "noch keine"}</p>
    <div class="hint">Dazu kommt die Pumpe an der Einsatzstelle. Planungshilfe ohne Gewähr, maßgeblich sind die Manometer vor Ort. Geändert wird die Strecke in der Förderstrecken-App.</div>` : "<p>Für diese Strecke liegt noch keine Berechnung vor.</p>", buttons: S.view || locked() ? [] : [...canWrite() ? [{ label: "Löschen", cls: "danger", onClick: async () => {
    if (!await confirmDlg(`„${r.name || "Förderstrecke"}“ löschen? Sie verschwindet bei allen Geräten im Einsatz. Die Fahrzeuge bleiben im Abschnitt.`, "Löschen", true)) return false;
    if (!await removeRoute(r)) {
      toast("Nicht gelöscht: keine Verbindung zum Server", 4e3);
      return false;
    }
  } }] : [], { label: "Fahrzeuge zuordnen", cls: "primary", onClick: () => {
    openWater();
  } }] });
  s.body.addEventListener("click", (e) => {
    var _a7;
    const k = (_a7 = e.target.closest("[data-p]")) == null ? void 0 : _a7.dataset.p;
    if (k != null) {
      s.close();
      pumpDlg(r, k);
    }
  });
}

// js/kraefte.js
var STATUS2 = {
  anfahrt: { name: "Anfahrt", color: "#8a8f98" },
  vorort: { name: "Am Einsatzort", color: "#0a84ff" },
  einsatz: { name: "Im Einsatz", color: "#c8102e" },
  bereit: { name: "Bereitstellung", color: "#f5a623" },
  ab: { name: "Abgerückt", color: "#3a3d44" }
};
var ORDER2 = ["einsatz", "vorort", "bereit", "anfahrt", "ab"];
var ORGS = { fw: "Feuerwehr", rd: "Rettungsdienst", thw: "THW", pol: "Polizei", sonst: "Sonstige" };
var SEC_COLORS = ["#c8102e", "#0057b8", "#009640", "#ff7f00", "#7b2cbf", "#00a3a3", "#c2185b", "#6d4c41"];
var E = () => S.e;
var forcesOf = (e) => S.view && S.view.forces || e.forces || [];
var sectionsOf = (e) => S.view && S.view.sections || e.sections || [];
var sum = (f) => (f.staerke || [0, 0, 0]).reduce((a, b) => a + (+b || 0), 0);
var stText = (s) => `${s[0]}/${s[1]}/${s[2]}/${s[0] + s[1] + s[2]}`;
function totals(e = E()) {
  const act2 = forcesOf(e).filter((f) => f.status !== "ab" && f.status !== "anfahrt");
  const s = [0, 1, 2].map((i2) => act2.reduce((a, f) => a + (+(f.staerke || [])[i2] || 0), 0));
  const by = {};
  for (const f of forcesOf(e)) by[f.status] = (by[f.status] || 0) + 1;
  return { s, pa: act2.reduce((a, f) => a + (+f.pa || 0), 0), n: act2.length, by, all: forcesOf(e).length };
}
function forceSym(f) {
  if (f.sym) return f.sym;
  const org = f.org || "fw", typ = (f.typ || "").toUpperCase().replace(/[^A-Z]/g, "");
  const hit = SYMBOLS.filter((s) => s.cat === "fzg" && s.id.startsWith(org)).sort((a, b) => b.name.length - a.name.length).find((s) => typ.startsWith(s.name));
  return (hit == null ? void 0 : hit.id) || org === "fw" && symForType(f.typ) || { fw: "sonst-fzg", rd: "rd-rtw", thw: "thw-fzg", pol: "pol-fzg" }[org] || "sonst-fzg";
}
var symText = (f) => (f.typ || "").replace(/\s.*$/, "") || void 0;
var forceLabel = (f) => [f.typ, f.name].filter(Boolean).join(" · ") || "Einheit";
var secName = (id) => {
  var _a7;
  return id === "el" ? "Einsatzleitung" : ((_a7 = (E().sections || []).find((s) => s.id === id)) == null ? void 0 : _a7.name) || "";
};
var forceInit = false;
function renderForces() {
  if (!S.e || document.body.dataset.mode !== "forces") return;
  const v = $("#forceView");
  if (!forceInit) {
    forceInit = true;
    v.addEventListener("click", (e2) => {
      var _a7;
      const a = (_a7 = e2.target.closest("[data-a]")) == null ? void 0 : _a7.dataset.a;
      if (a === "add") return editForce(null);
      const sw = e2.target.closest("[data-sw]");
      if (sw) {
        const x = vehOf(sw.dataset.sw);
        if (x) quitSw(x);
        return;
      }
      const st = e2.target.closest("[data-status]");
      if (st) return statusDlg(st.dataset.status);
      const row = e2.target.closest("[data-force]");
      if (row) editForce(row.dataset.force);
    });
  }
  const e = E(), t = totals(e);
  if (e.afs) return renderAfsForces(v, e);
  const fv = (f) => e.afs && f.afsUid ? vehOf(f.afsUid) : null;
  const fk = (f) => {
    const v2 = fv(f);
    return v2 ? fmsOf(v2) : 9;
  };
  const list = (e.forces || []).slice().sort((a, b) => fk(a) - fk(b) || ORDER2.indexOf(a.status) - ORDER2.indexOf(b.status) || (a.ankunft || a.t) - (b.ankunft || b.t));
  const fmsCnt = {};
  for (const f of list) {
    const v2 = fv(f);
    if (v2) fmsCnt[fmsOf(v2)] = (fmsCnt[fmsOf(v2)] || 0) + 1;
  }
  v.innerHTML = `<div class="page">
    <div class="page-head"><h2>Kräfteübersicht</h2>
      <div class="row"><button class="btn primary" data-a="add">+ Einheit</button></div></div>
    <div class="kpis">
      <div class="kpi big"><span>Stärke vor Ort</span><b>${stText(t.s)}</b><small>Führer / Unterführer / Mannschaft / Gesamt</small></div>
      <div class="kpi"><span>Atemschutz</span><b>${t.pa}</b><small>Geräteträger</small></div>
      <div class="kpi stat">${ORDER2.map((k) => `<span class="st-dot" style="--c:${STATUS2[k].color}">${STATUS2[k].name} <b>${t.by[k] || 0}</b></span>`).join("")}</div>
    </div>
    ${brBlock(e)}
    ${e.afs ? `<div class="fms-sum"><b>Fahrzeugstatus</b>${Object.keys(FMS).map((n) => `<span class="fms-tag" style="--c:${FMS[n].c};--on:${FMS[n].on || "#fff"}"><b>${n}</b>${FMS[n].name}: ${fmsCnt[n] || 0}</span>`).join("")}</div>` : ""}
    ${list.length ? `<div class="tbl-wrap"><table class="ftable"><thead><tr>${e.afs ? "<th>Funk</th>" : ""}<th>Status</th><th>Einheit</th><th>Stärke</th><th>PA</th><th>Abschnitt</th><th>Ankunft</th><th>Auftrag</th></tr></thead><tbody>
      ${list.map((f) => {
    var _a7, _b2, _c;
    return `<tr data-force="${f.id}" class="${f.status === "ab" ? "gone" : ""}">${e.afs ? `<td>${((v2) => v2 ? `<span class="fms-tag sm" style="--c:${FMS[fmsOf(v2)].c};--on:${FMS[fmsOf(v2)].on || "#fff"}"><b>${fmsOf(v2)}</b>${FMS[fmsOf(v2)].name}</span>` : "")(fv(f))}</td>` : ""}
        <td><button class="st-chip" data-status="${f.id}" style="--c:${((_a7 = STATUS2[f.status]) == null ? void 0 : _a7.color) || "#888"}">${((_b2 = STATUS2[f.status]) == null ? void 0 : _b2.name) || f.status}</button></td>
        <td class="unit">${symbolSVG(forceSym(f), { text: symText(f) }, 'width="34" height="34"')}<div><b>${esc(f.name || f.typ || "Einheit")}</b><small>${esc([f.name ? f.typ : "", ORGS[f.org] && f.org !== "fw" ? ORGS[f.org] : "", f.funk, !e.afs && f.fms ? `FMS ${f.fms.s}` : "", f.vehKey || f.guestKey ? "📱 Tablet an Bord" : "", carrierOf(e, f) ? "auf " + forceLabel(carrierOf(e, f)) : "", leadersOn(e, f.id).length ? "👤 " + leadersOn(e, f.id).map((l) => l.typ || l.name || "Führungskraft").join(", ") : ""].filter(Boolean).join(" · "))}</small></div></td>
        <td class="num">${stText((f.staerke || [0, 0, 0]).map((x) => +x || 0))}</td><td class="num">${+f.pa || ""}</td>
        <td>${secName(f.sec) ? `<span class="sec-tag" style="--c:${((_c = (e.sections || []).find((s) => s.id === f.sec)) == null ? void 0 : _c.color) || "#ffd500"}">${esc(secName(f.sec))}</span>` : '<span class="muted">nicht zugeordnet</span>'}</td>
        <td class="num">${f.ankunft ? fmtTime(f.ankunft) : ""}</td><td>${esc(f.auftrag || "")}</td></tr>`;
  }).join("")}
    </tbody></table></div>` : `<div class="empty-state"><p>Noch keine Einheiten erfasst.</p><p class="hint">Mit „+ Einheit“ anlegen. Fahrzeuge, die auf der Lagekarte stehen, erscheinen hier automatisch.</p></div>`}
    <p class="hint">Stärke zählt nur Einheiten am Einsatzort, im Einsatz oder in Bereitstellung. Statuswechsel werden mit Uhrzeit im Einsatztagebuch vermerkt.</p>
  </div>`;
}
function brBlock(e) {
  const brs = brSections(e);
  if (!brs.length) return "";
  return `<div class="br-sum">${brs.map((b) => {
    const us = brUnits(e, b.id);
    const st = [0, 1, 2].map((i2) => us.reduce((a, f) => a + (+(f.staerke || [])[i2] || 0), 0));
    return `<div class="br-card"><div class="br-head">${symbolSVG(BR_SYM, { text: "BR" }, 'width="34" height="34"')}<div><b>${esc(b.name)}</b><small>${us.length} Einheit${us.length === 1 ? "" : "en"} · Stärke ${stText(st)} · PA ${us.reduce((a, f) => a + (+f.pa || 0), 0)}${b.leiter ? " · Leiter " + esc(b.leiter) : ""}</small></div></div>
      <div class="br-units">${us.map((f) => `<button class="br-unit" data-force="${f.id}">${symbolSVG(forceSym(f), { text: symText(f) }, 'width="26" height="26"')}${esc(f.name || f.typ || "Einheit")}</button>`).join("") || '<span class="muted">noch leer – auf der Lagekarte Fahrzeuge auf das BR-Zeichen ziehen</span>'}</div></div>`;
  }).join("")}</div>`;
}
function renderAfsForces(v, e) {
  const vs = vehicles(), fBy = new Map((e.forces || []).filter((f) => f.afsUid).map((f) => [f.afsUid, f]));
  const sum2 = (a) => a.reduce((x, y) => x + y, 0);
  const crew2 = (x) => {
    var _a7;
    return +x.staerke || sum2((((_a7 = fBy.get(x.uid)) == null ? void 0 : _a7.staerke) || []).map((z) => +z || 0));
  };
  const other = (e.forces || []).filter((f) => !f.afsUid || !vs.some((x) => x.uid === f.afsUid)).filter((f) => f.status !== "ab");
  const otherCrew = sum2(other.map((f) => sum2((f.staerke || []).map((z) => +z || 0))));
  const total = sum2(vs.map(crew2)) + otherCrew, avail = vs.filter((x) => dispFms(x) <= 2);
  const job = (x) => (e.jobs || []).find((j) => j.veh === x.uid && ["zugewiesen", "uebernommen", "vorort"].includes(j.status));
  const tool3 = (k) => vs.filter((x) => (x.tools || []).includes(k));
  const card = (x) => {
    var _a7;
    const f = fBy.get(x.uid), j = job(x);
    return `<div class="fc-card" ${f ? `data-force="${f.id}"` : ""}>${symbolSVG(f ? forceSym(f) : "sonst-fzg", { text: f ? symText(f) : void 0 }, 'width="30" height="30"')}
      <div><b>${esc(x.label)}</b><small>${esc([x.typ, crew2(x) ? crew2(x) + " Kräfte" : ""].filter(Boolean).join(" · "))}</small>
      ${((_a7 = x.tools) == null ? void 0 : _a7.length) ? `<span class="fc-tools">${x.tools.filter((k) => TOOLS2[k]).map((k) => `<span class="tool-tag">${TOOLS2[k]}</span>`).join("")}</span>` : ""}
      ${swOn(x) ? `<button class="btn small sw-btn" data-sw="${esc(x.uid)}">Quittieren</button>` : ""}
      ${j ? `<small class="fc-job">ESt ${String(j.nr).padStart(3, "0")} ${esc(j.title || "")}</small>` : ""}</div></div>`;
  };
  v.innerHTML = `<div class="page">
    <div class="page-head"><h2>Kräfteübersicht</h2>
      <div class="row"><button class="btn primary" data-a="add">+ Einheit</button></div></div>
    <div class="kpis">
      <div class="kpi big"><span>Einsatzkräfte gesamt</span><b>${total}</b><small>alle angemeldeten Fahrzeuge${otherCrew ? " + weitere Einheiten" : ""}, z. B. für die Verpflegung</small></div>
      <div class="kpi"><span>Fahrzeuge</span><b>${vs.length}</b><small>davon ${avail.length} verfügbar (Status 1/2)</small></div>
      ${Object.entries(TOOLS2).map(([k, n]) => `<div class="kpi"><span>${n}</span><b>${tool3(k).length}</b><small>${tool3(k).filter((x) => dispFms(x) <= 2).length} verfügbar</small></div>`).join("")}
    </div>
    <div class="fc-cols">${Object.keys(FMS).map((n) => {
    const list = vs.filter((x) => dispFms(x) === +n);
    return `<div class="fc-col" style="--c:${FMS[n].c};--on:${FMS[n].on || "#fff"}"><div class="fc-head"><b>${n}</b><span>${FMS[n].name}</span><i>${list.length}</i></div>${list.map(card).join("") || '<div class="fc-empty">–</div>'}</div>`;
  }).join("")}</div>
    ${other.length ? `<h4 class="sub">Weitere Einheiten (ohne Tablet)</h4><div class="fc-other">${other.map((f) => {
    var _a7;
    return `<div class="fc-card" data-force="${f.id}">${symbolSVG(forceSym(f), { text: symText(f) }, 'width="30" height="30"')}<div><b>${esc(f.name || f.typ || "Einheit")}</b><small>${esc([f.name ? f.typ : "", sum2((f.staerke || []).map((z) => +z || 0)) + " Kräfte", (_a7 = STATUS2[f.status]) == null ? void 0 : _a7.name].filter(Boolean).join(" · "))}</small></div></div>`;
  }).join("")}</div>` : ""}
    <p class="hint">Den Status setzen die Fahrzeuge selbst über ihre Statustasten. Mannstärke und Gerät geben sie bei der Anmeldung an. Fahrzeug antippen zum Bearbeiten.</p>
  </div>`;
}
function statusDlg(id) {
  if (refuse()) return;
  const f = E().forces.find((x) => x.id === id);
  if (!f) return;
  const sh = sheet({ title: forceLabel(f), body: `<div class="list">${ORDER2.map((k) => `<button class="list-btn st-pick ${k === f.status ? "on" : ""}" data-k="${k}"><span class="st-dot" style="--c:${STATUS2[k].color}"></span>${STATUS2[k].name}</button>`).join("")}</div>` });
  sh.body.addEventListener("click", (ev) => {
    var _a7;
    const k = (_a7 = ev.target.closest("[data-k]")) == null ? void 0 : _a7.dataset.k;
    if (!k) return;
    sh.close();
    setStatus2(id, k);
  });
}
function setStatus2(id, k) {
  commit((e) => {
    const f = e.forces.find((x) => x.id === id);
    if (!f || f.status === k) return;
    f.status = k;
    if (k !== "anfahrt" && !f.ankunft) f.ankunft = Date.now();
    e.log.push({ id: uid(), t: Date.now(), text: `${forceLabel(f)}: ${STATUS2[k].name}` });
  });
}
function editForce(id, preset = {}) {
  if (!id && refuse()) return;
  const e = E(), f = id ? e.forces.find((x) => x.id === id) : { status: "vorort", org: "fw", staerke: [0, 1, 8], pa: 0, ...preset };
  if (!f) return;
  const s = f.staerke || [0, 0, 0];
  const body = document.createElement("form");
  body.className = "form";
  body.onsubmit = (ev) => ev.preventDefault();
  body.innerHTML = `
    <div class="grid2">
      <label>Fahrzeug / Einheit<input class="input" name="typ" list="lkTypes" value="${esc(f.typ || "")}" placeholder="z. B. HLF 20" autocomplete="off"></label>
      <label>Funkrufname<input class="input" name="name" value="${esc(f.name || "")}" placeholder="z. B. Florian Musterstadt 40/1" autocomplete="off"></label>
    </div>
    <datalist id="lkTypes">${Object.keys(TYPES).map((k) => `<option value="${k}">`).join("")}</datalist>
    <label>Organisation<select class="input" name="org">${Object.entries(ORGS).map(([k, n]) => `<option value="${k}" ${k === (f.org || "fw") ? "selected" : ""}>${n}</option>`).join("")}</select></label>
    <div class="grid4">
      <label>Führer<input class="input" type="number" min="0" inputmode="numeric" name="s0" value="${+s[0] || 0}"></label>
      <label>Unterführer<input class="input" type="number" min="0" inputmode="numeric" name="s1" value="${+s[1] || 0}"></label>
      <label>Mannschaft<input class="input" type="number" min="0" inputmode="numeric" name="s2" value="${+s[2] || 0}"></label>
      <label>davon PA<input class="input" type="number" min="0" inputmode="numeric" name="pa" value="${+f.pa || 0}"></label>
    </div>
    <div class="grid2">
      <label>Status<select class="input" name="status">${ORDER2.map((k) => `<option value="${k}" ${k === f.status ? "selected" : ""}>${STATUS2[k].name}</option>`).join("")}</select></label>
      <label>Einsatzabschnitt<select class="input" name="sec"><option value="">– Alarmierte Mittel (nicht zugeordnet) –</option><option value="el" ${f.sec === "el" ? "selected" : ""}>Einsatzleitung (direkt)</option>${(e.sections || []).map((x) => `<option value="${x.id}" ${x.id === f.sec ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select></label>
    </div>
    ${isLeader(f) && !e.afs ? `<label>Auf Fahrzeug (übernimmt dessen Abschnitt)<select class="input" name="at"><option value="">– eigenständig –</option>${(e.forces || []).filter((v) => canCarry(v) && v.id !== f.id).map((v) => `<option value="${v.id}" ${v.id === f.at ? "selected" : ""}>${esc(forceLabel(v))}</option>`).join("")}</select></label>` : ""}
    <div class="grid2">
      <label>Ankunft<input class="input" type="datetime-local" name="ankunft" value="${f.ankunft ? toLocalInput(f.ankunft) : ""}"></label>
      <label>Funk (Gruppe / Kanal)<input class="input" name="funk" value="${esc(f.funk || "")}" placeholder="z. B. TMO 1234"></label>
    </div>
    <label>Auftrag<input class="input" name="auftrag" value="${esc(f.auftrag || "")}" placeholder="z. B. Menschenrettung 1. OG"></label>`;
  const typ = body.querySelector("[name=typ]");
  typ.addEventListener("change", () => {
    const d = TYPES[typ.value.trim()];
    if (!d) return;
    ["s0", "s1", "s2", "pa"].forEach((n, i2) => {
      body.querySelector(`[name=${n}]`).value = d[i2];
    });
    const org = /^(RTW|NEF|KTW|NAW)/.test(typ.value) ? "rd" : "fw";
    body.querySelector("[name=org]").value = org;
  });
  const buttons = [{ label: "Abbrechen" }, { label: id ? "Speichern" : "Anlegen", cls: "primary", onClick: () => {
    const d = new FormData(body);
    commit((ev) => {
      var _a7;
      ev.forces || (ev.forces = []);
      let x = id && ev.forces.find((y) => y.id === id);
      const before = x == null ? void 0 : x.status;
      if (!x) {
        x = { id: uid(), t: Date.now() };
        ev.forces.push(x);
      }
      Object.assign(x, {
        typ: d.get("typ").trim(),
        name: d.get("name").trim(),
        org: d.get("org"),
        staerke: ["s0", "s1", "s2"].map((n) => Math.max(0, +d.get(n) || 0)),
        pa: Math.max(0, +d.get("pa") || 0),
        status: d.get("status"),
        sec: d.get("sec") || null,
        funk: d.get("funk").trim(),
        auftrag: d.get("auftrag").trim()
      });
      const an = d.get("ankunft") ? new Date(d.get("ankunft")).getTime() : null;
      x.ankunft = an && !isNaN(an) ? an : x.status !== "anfahrt" ? x.ankunft || Date.now() : null;
      if (d.has("at")) {
        const at3 = d.get("at");
        if (at3 && at3 !== x.at) attachLeader(ev, x.id, at3);
        else if (!at3 && x.at) detachLeader(ev, x);
        else if (at3 && (x.sec || null) !== (((_a7 = carrierOf(ev, x)) == null ? void 0 : _a7.sec) || null)) detachLeader(ev, x);
      }
      if (!id) ev.log.push({ id: uid(), t: Date.now(), text: `${forceLabel(x)} erfasst (${STATUS2[x.status].name}, ${stText(x.staerke)})` });
      else if (before !== x.status) ev.log.push({ id: uid(), t: Date.now(), text: `${forceLabel(x)}: ${STATUS2[x.status].name}` });
    });
  } }];
  if (id) buttons.unshift({ label: "Löschen", cls: "danger", onClick: () => commit((ev) => {
    var _a7;
    const o = (_a7 = ev.forces.find((y) => y.id === id)) == null ? void 0 : _a7.obj;
    ev.forces = ev.forces.filter((y) => y.id !== id);
    if (o) ev.map.objects = ev.map.objects.filter((x) => x.id !== o);
  }) });
  sheet({ title: id ? "Einheit bearbeiten" : "Einheit erfassen", body, buttons, wide: true, edit: true });
}
var isVehicleObj = (o) => o.kind === "symbol" && (symbolById(o.sym).cat === "fzg" || symbolById(o.sym).cat === "einh" && !["el", "ea"].includes(o.sym));
function reconcile(e) {
  if (!e) return;
  e.forces || (e.forces = []);
  syncBR(e);
  const objs = new Map(e.map.objects.map((o) => [o.id, o]));
  const linked = /* @__PURE__ */ new Set();
  for (const f of e.forces) {
    if (!f.obj) continue;
    const o = objs.get(f.obj);
    if (!o) {
      delete f.obj;
      delete f._sync;
      continue;
    }
    linked.add(o.id);
    const last2 = f._sync || { n: f.name || "", t: f.typ || "" };
    const oN = o.label || "", oT = o.text || "";
    if (oN !== last2.n) f.name = oN;
    else if ((f.name || "") !== last2.n) o.label = f.name || "";
    if (symbolById(o.sym).editableText) {
      if (oT !== last2.t && oT) f.typ = oT;
      else if ((f.typ || "") !== last2.t) o.text = f.typ || "";
    }
    f._sync = { n: f.name || "", t: f.typ || "" };
  }
  for (const o of e.map.objects) if (!linked.has(o.id) && isVehicleObj(o)) {
    const f0 = o.veh && e.forces.find((f2) => !f2.obj && (f2.guestKey === o.veh || f2.vehKey === o.veh)) || matchForce(e, o.label || o.text);
    if (f0) {
      f0.obj = o.id;
      f0.sym = o.sym;
      if (o.label) f0.name = o.label;
      if (o.text && symbolById(o.sym).editableText) f0.typ = o.text;
      if (f0.status === "anfahrt") {
        f0.status = "vorort";
        f0.ankunft = o.t;
      }
      f0._sync = { n: f0.name || "", t: f0.typ || "" };
      secFromArea(e, f0, o.ll);
      continue;
    }
    const id = forceFromObj(e, o);
    const f = e.forces.find((x) => x.id === id);
    f._sync = { n: f.name || "", t: f.typ || "" };
    secFromArea(e, f, o.ll);
  }
  syncLeaders(e);
}
function funkKey(s) {
  const m = String(s || "").toLowerCase().replace(/\([^)]*\)/g, " ").match(/([a-zäöüß][a-zäöüß.-]*)?\s*(\d{1,3})\s*\/\s*(\d{1,2})\b/);
  if (!m) return null;
  const place2 = (m[1] || "").replace(/[.-]+$/, "");
  return { place: ["fl", "florian", "flo", "rk", "rotkreuz"].includes(place2) ? "" : place2, nr: `${+m[2]}/${+m[3]}` };
}
function placeOrder() {
  const vor = vorrang();
  return (a, b) => vor(a.name) - vor(b.name) || (a.ankunft || a.t || 0) - (b.ankunft || b.t || 0);
}
function matchForce(e, name) {
  const k = funkKey(name);
  if (!(k == null ? void 0 : k.place)) return null;
  const same2 = (e.forces || []).filter((f) => {
    if (f.obj || f.guestKey || f.vehKey || f.person || f.status === "ab") return false;
    const fk = funkKey(f.name);
    return fk && fk.nr === k.nr && fk.place === k.place;
  });
  return same2.length === 1 ? same2[0] : null;
}
hooks.reconcile = reconcile;
var unplacedForces = (e = S.e) => ((e == null ? void 0 : e.forces) || []).filter((f) => !f.obj && f.status !== "ab" && !brOf(e, f.sec) && !f.at);
var ROLE_RX = /\b(KBR|KBI|KBM|KDT|ÖEL|UG-?ÖEL|FBI|ELRD|OrgL|LNA|Kreisbrand(?:rat|inspektor|meister)|Kommandant|Einsatzleiter|Verbandsführer|Zugführer|Fachberater)\b/i;
var ROLE_ABBR = { kreisbrandrat: "KBR", kreisbrandinspektor: "KBI", kreisbrandmeister: "KBM", kommandant: "KDT", elrd: "ELRD", orgl: "OrgL", lna: "LNA" };
function personRole(name) {
  const s = String(name || "");
  const m = s.match(ROLE_RX);
  if (m) {
    const r = m[1];
    return { typ: ROLE_ABBR[r.toLowerCase()] || (r.length <= 6 ? r.toUpperCase() : r) };
  }
  if (/\bkater\b/i.test(s)) return { typ: "" };
  if (/\b(florian|fl)\b/i.test(s) && /(^|\D)\d\s*\/\s*\d{1,2}\b/.test(s) && !/\d{2}\s*\/\s*\d/.test(s)) return { typ: "" };
  return null;
}
var personFields = (r) => ({ person: true, sym: "fw-fk", typ: r.typ || "", staerke: [1, 0, 0], pa: 0 });
var isLeader = (f) => !!f && (!!f.person || forceSym(f) === "fw-fk");
var leadersOn = (e, vid) => ((e == null ? void 0 : e.forces) || []).filter((f) => f.at === vid && f.status !== "ab");
var carrierOf = (e, f) => (f == null ? void 0 : f.at) && ((e == null ? void 0 : e.forces) || []).find((v) => v.id === f.at) || null;
var canCarry = (f) => !!f && !isLeader(f) && f.status !== "ab";
function followVehicle(f, v) {
  f.sec = v.sec || null;
  if (v.status === "bereit") f.status = "bereit";
  else if (["bereit", "anfahrt"].includes(f.status) && v.status !== "ab") f.status = v.status;
  if (f.status !== "anfahrt" && !f.ankunft) f.ankunft = Date.now();
}
function attachLeader(e, fid, vid) {
  var _a7;
  const f = e.forces.find((x) => x.id === fid), v = e.forces.find((x) => x.id === vid);
  if (!isLeader(f) || !canCarry(v) || f.id === v.id) return false;
  if (f.obj) {
    e.map.objects = e.map.objects.filter((o) => o.id !== f.obj);
    delete f.obj;
    delete f._sync;
  }
  if (f.status === "ab") f.status = "vorort";
  const was = f.at;
  f.at = v.id;
  followVehicle(f, v);
  if (was !== v.id) e.log.push({ id: uid(), t: Date.now(), text: `${forceLabel(f)} → auf ${forceLabel(v)}${f.sec ? " (" + (f.sec === "el" ? "Einsatzleitung" : ((_a7 = (e.sections || []).find((s) => s.id === f.sec)) == null ? void 0 : _a7.name) || "Abschnitt") + ")" : ""}` });
  return true;
}
function detachLeader(e, f, log = true) {
  const v = carrierOf(e, f);
  if (!(f == null ? void 0 : f.at)) return;
  delete f.at;
  if (log && v) e.log.push({ id: uid(), t: Date.now(), text: `${forceLabel(f)} verlässt ${forceLabel(v)}` });
}
function syncLeaders(e) {
  for (const f of e.forces) {
    if (!f.at) continue;
    const v = e.forces.find((x) => x.id === f.at);
    if (!v || v.status === "ab" || f.obj || f.status === "ab") {
      delete f.at;
      continue;
    }
    followVehicle(f, v);
  }
}
var BR_SYM = "bereitst";
var BR_COLOR = "#f5a623";
var brOf = (e, sec) => sec && ((e == null ? void 0 : e.sections) || []).find((s) => s.id === sec && s.br) || null;
var brSections = (e = S.e) => ((e == null ? void 0 : e.sections) || []).filter((s) => s.br);
var brUnits = (e, sid) => ((e == null ? void 0 : e.forces) || []).filter((f) => f.sec === sid && f.status !== "ab");
var brForObj = (e, oid) => ((e == null ? void 0 : e.sections) || []).find((s) => s.br && s.obj === oid) || null;
function syncBR(e) {
  var _a7;
  e.sections || (e.sections = []);
  for (const s of e.sections.filter((x) => x.br)) {
    const o = e.map.objects.find((x) => x.id === s.obj);
    if (o && o.sym !== BR_SYM) dropBRForObj(e, o.id);
  }
  const have = new Set(e.sections.filter((s) => s.br).map((s) => s.obj));
  for (const o of e.map.objects) {
    if (o.kind !== "symbol" || o.sym !== BR_SYM || have.has(o.id)) continue;
    const n = e.sections.filter((s) => s.br).length;
    const name = o.label || (n ? `Bereitstellungsraum ${n + 1}` : "Bereitstellungsraum");
    if (!o.label) o.label = name;
    e.sections.push({ id: uid(), t: Date.now(), br: true, obj: o.id, name, leiter: "", funk: "", auftrag: "", color: BR_COLOR, _n: name });
    e.log.push({ id: uid(), t: Date.now(), text: `${name} eingerichtet` });
  }
  for (const s of e.sections) {
    if (!s.br) continue;
    const o = e.map.objects.find((x) => x.id === s.obj);
    if (!o) continue;
    const last2 = (_a7 = s._n) != null ? _a7 : s.name;
    if ((o.label || "") !== last2 && o.label) s.name = o.label;
    else if (s.name !== last2) o.label = s.name;
    s._n = s.name;
  }
}
function moveToBR(fid, sid) {
  commit((e) => {
    const f = e.forces.find((x) => x.id === fid), br = brOf(e, sid);
    if (!f || !br) return;
    if (f.obj) {
      e.map.objects = e.map.objects.filter((o) => o.id !== f.obj);
      delete f.obj;
      delete f._sync;
    }
    if (f.at) detachLeader(e, f);
    const was = f.sec;
    f.sec = sid;
    f.status = "bereit";
    if (!f.ankunft) f.ankunft = Date.now();
    if (was !== sid) e.log.push({ id: uid(), t: Date.now(), text: `${forceLabel(f)} → ${br.name}` });
  });
}
function leaveBR(e, f, sec = null) {
  var _a7;
  const br = brOf(e, f.sec);
  if (!br) return;
  f.sec = sec;
  if (f.status === "bereit") f.status = "einsatz";
  e.log.push({ id: uid(), t: Date.now(), text: `${forceLabel(f)} aus ${br.name} in den Einsatz${sec ? " → " + (sec === "el" ? "Einsatzleitung" : ((_a7 = e.sections.find((s) => s.id === sec)) == null ? void 0 : _a7.name) || "Abschnitt") : ""}` });
}
function inArea(ll, pts) {
  const [y, x] = ll;
  let inside = false;
  for (let i2 = 0, j = pts.length - 1; i2 < pts.length; j = i2++) {
    const [yi, xi] = pts[i2], [yj, xj] = pts[j];
    if (yi > y !== yj > y && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function areaSecAt(e, ll) {
  if (!ll || e.afs) return null;
  for (let k = e.map.objects.length - 1; k >= 0; k--) {
    const o = e.map.objects[k];
    if (o.kind !== "area" || !o.sec || !(e.sections || []).some((s) => s.id === o.sec && !s.br)) continue;
    if (inArea(ll, o.pts)) return o.sec;
  }
  return null;
}
var unassigned = (e, f) => !!f && !f.at && f.status !== "ab" && (!f.sec || !(f.sec === "el" || (e.sections || []).some((s) => s.id === f.sec)));
var secNameOf = (e, id) => {
  var _a7;
  return id === "el" ? "Einsatzleitung" : ((_a7 = (e.sections || []).find((s) => s.id === id)) == null ? void 0 : _a7.name) || "Abschnitt";
};
function secFromArea(e, f, ll, log = true) {
  var _a7;
  const sec = areaSecAt(e, ll);
  if (!sec || sec === f.sec || !(unassigned(e, f) || isLeader(f))) return false;
  if (f.sec && f.sec === ((_a7 = waterSec(e)) == null ? void 0 : _a7.id)) dropFromRoutes(f);
  f.sec = sec;
  if (log) e.log.push({ id: uid(), t: Date.now(), text: `${forceLabel(f)} → ${secNameOf(e, sec)} (Bereich auf der Lagekarte)` });
  return true;
}
function othersInArea(e, oid) {
  const o = e.map.objects.find((x) => x.id === oid);
  if (!(o == null ? void 0 : o.sec)) return [];
  return (e.forces || []).filter((f) => {
    if (unassigned(e, f) || isLeader(f) || f.sec === o.sec || brOf(e, f.sec)) return false;
    const so = f.obj && e.map.objects.find((x) => x.id === f.obj);
    return !!(so == null ? void 0 : so.ll) && inArea(so.ll, o.pts);
  });
}
function moveToSection(e, f, sec) {
  if (f) setSec(e, f, sec);
}
function setAreaSection(e, oid, sec) {
  const o = e.map.objects.find((x) => x.id === oid);
  if (!o || o.kind !== "area") return 0;
  sec || (sec = null);
  if ((o.sec || null) === sec) return 0;
  const was = o.sec;
  if (sec) o.sec = sec;
  else delete o.sec;
  const nm = o.label ? `Bereich „${o.label}“` : "Bereich";
  e.log.push({ id: uid(), t: Date.now(), text: sec ? `${nm} der Lagekarte → ${secNameOf(e, sec)}` : `${nm} der Lagekarte nicht mehr ${secNameOf(e, was)} zugeordnet` });
  if (!sec) return 0;
  let n = 0;
  for (const f of e.forces || []) {
    if (!unassigned(e, f) || isLeader(f)) continue;
    const so = f.obj && e.map.objects.find((x) => x.id === f.obj);
    if (!(so == null ? void 0 : so.ll) || !inArea(so.ll, o.pts)) continue;
    f.sec = sec;
    n++;
    e.log.push({ id: uid(), t: Date.now(), text: `${forceLabel(f)} → ${secNameOf(e, sec)} (steht im Bereich)` });
  }
  return n;
}
function dropBRForObj(e, oid) {
  const br = brForObj(e, oid);
  if (!br) return;
  e.sections = e.sections.filter((s) => s.id !== br.id);
  for (const f of e.forces || []) if (f.sec === br.id) f.sec = null;
}
function linkForce(fid, oid) {
  const f = S.e.forces.find((x) => x.id === fid);
  if (f) {
    f.obj = oid;
    f._sync = { n: f.name || "", t: f.typ || "" };
  }
}
function forceFromSym(e, sym2, extra = {}) {
  const id = forceFromObj(e, { id: null, sym: sym2, text: "", label: "", t: Date.now() });
  const f = e.forces.find((x) => x.id === id);
  delete f.obj;
  if (sym2 === "fw-fk") {
    f.person = true;
    f.typ = "";
    f.name = "Führungskraft";
    f.staerke = [1, 0, 0];
    f.pa = 0;
  }
  Object.assign(f, extra);
  return f;
}
function forceFromObj(e, o) {
  e.forces || (e.forces = []);
  const sd = symbolById(o.sym), typ = (o.text || sd.name).trim();
  const d = TYPES[Object.keys(TYPES).find((k) => k.toUpperCase() === typ.toUpperCase()) || ""] || TYPES[Object.keys(TYPES).find((k) => k.split(" ")[0] === typ.toUpperCase()) || ""] || [0, 1, 2, 0];
  const org = o.sym.split("-")[0], id = uid();
  e.forces.push({
    id,
    t: Date.now(),
    obj: o.id,
    sym: o.sym,
    typ,
    name: o.label || "",
    org: ORGS[org] ? org : "sonst",
    staerke: d.slice(0, 3),
    pa: d[3],
    status: "vorort",
    ankunft: o.t,
    sec: null,
    funk: "",
    auftrag: ""
  });
  return id;
}
function exportForcesCSV() {
  var _a7;
  const e = E(), q = (v) => `"${String(v != null ? v : "").replace(/"/g, '""')}"`;
  const rows = [["Status", "Fahrzeug", "Funkrufname", "Organisation", "Führer", "Unterführer", "Mannschaft", "Gesamt", "PA", "Einsatzabschnitt", "Ankunft", "Funk", "Auftrag"]];
  for (const f of e.forces || []) {
    const s = (f.staerke || [0, 0, 0]).map((x) => +x || 0);
    rows.push([(_a7 = STATUS2[f.status]) == null ? void 0 : _a7.name, f.typ, f.name, ORGS[f.org], ...s, sum(f), f.pa || 0, secName(f.sec), f.ankunft ? fmtDateTime(f.ankunft) : "", f.funk, f.auftrag]);
  }
  const t = totals(e);
  rows.push([], ["Summe vor Ort", "", "", "", ...t.s, t.s[0] + t.s[1] + t.s[2], t.pa]);
  const csv = "\uFEFF" + rows.map((r) => r.map(q).join(";")).join("\r\n");
  shareOrDownload(new Blob([csv], { type: "text/csv" }), `${safeName(e.title)}_Kraefte.csv`);
}
var radioInit = false;
var drag = null;
function renderRadio() {
  if (!S.e || document.body.dataset.mode !== "radio") return;
  const v = $("#radioView");
  if (!radioInit) {
    radioInit = true;
    v.addEventListener("click", (e2) => {
      var _a7;
      if (drag == null ? void 0 : drag.moved) return;
      const a = (_a7 = e2.target.closest("[data-a]")) == null ? void 0 : _a7.dataset.a;
      if (a === "addsec") return editSection(null);
      if (a === "el") return editEL();
      if (a === "addunit") return editForce(null, { status: "anfahrt" });
      const g = e2.target.closest("[data-k]");
      if (!g) return;
      const [k, id] = g.dataset.k.split(":");
      if (k === "el") editEL();
      else if (k === "sec") editSection(id);
      else if (k === "force") editForce(id);
    });
    bindDrag(v);
  }
  const e = E(), { svg } = radioSVG();
  const pool = poolItems();
  v.innerHTML = `<div class="page wide radio-page">
    <div class="page-head"><h2>Funkskizze &amp; Einsatzabschnitte</h2>
      <div class="row"><button class="btn" data-a="el">Einsatzleitung</button><button class="btn primary" data-a="addsec">+ Abschnitt</button></div></div>
    <div class="radio-grid">
      <aside class="pool" data-drop="pool:">
        <div class="pool-head"><b>Alarmierte Mittel</b><span class="badge">${pool.length}</span><button class="btn small" data-a="addunit">+ Fahrzeug</button></div>
        <div class="pool-list">${pool.map((p) => {
    var _a7, _b2;
    return `<div class="pool-card" data-drag="${p.k}" data-k="${p.k}">
            ${symbolSVG(p.sym, { text: p.symText }, 'width="36" height="36"')}
            <div><b>${esc(p.title)}</b><small>${esc(p.sub)}</small></div>
            <span class="st-dot" style="--c:${((_a7 = STATUS2[p.status]) == null ? void 0 : _a7.color) || "#888"}" title="${((_b2 = STATUS2[p.status]) == null ? void 0 : _b2.name) || ""}"></span></div>`;
  }).join("") || '<div class="hint">Alle Fahrzeuge sind verteilt. Neue Fahrzeuge (auch die auf der Lagekarte) landen zuerst hier.</div>'}</div>
      </aside>
      <div class="radio-wrap">${svg}</div>
    </div>
    <p class="hint">Fahrzeuge mit dem Finger aus „Alarmierte Mittel“ auf einen Abschnitt oder die Einsatzleitung ziehen. Zurückziehen in „Alarmierte Mittel“ hebt die Zuordnung auf. Eine Führungskraft (z. B. KBM) auf einem Abschnitt wird dessen Abschnittsleiter, auf der Einsatzleitung Einsatzleiter. Antippen öffnet die Einheit, Abschnitte und Einsatzleitung zum Bearbeiten. Abschnitte lassen sich auf der Lagekarte als Bereich einzeichnen: nach dem Zeichnen eines Bereichs den Abschnitt wählen (oder später Bereich antippen). Fahrzeuge, die im Bereich stehen, kommen automatisch in den Abschnitt; ein Kartensymbol am Abschnitt zeigt, dass er einen Bereich hat.</p>
  </div>`;
}
var poolCount = () => S.e ? poolItems().length : 0;
function poolItems() {
  const e = E(), ids = /* @__PURE__ */ new Set(["el", ...(e.sections || []).map((s) => s.id)]);
  const list = (e.forces || []).filter((f) => f.status !== "ab" && !ids.has(f.sec)).map((f) => {
    var _a7;
    return { k: "force:" + f.id, sym: forceSym(f), symText: symText(f), title: f.name || f.typ || "Einheit", sub: [f.name ? f.typ : "", stText((f.staerke || [0, 0, 0]).map((z) => +z || 0)), (_a7 = STATUS2[f.status]) == null ? void 0 : _a7.name].filter(Boolean).join(" · "), status: f.status, t: f.ankunft || f.t };
  });
  return list.sort((a, b) => (a.t || 0) - (b.t || 0));
}
function bindDrag(root) {
  root.addEventListener("pointerdown", (ev) => {
    const src = ev.target.closest("[data-drag]");
    if (!src || ev.button > 0 || locked()) return;
    drag = { k: src.dataset.drag, x: ev.clientX, y: ev.clientY, src, ghost: null, moved: false, over: null, id: ev.pointerId };
  });
  root.addEventListener("pointermove", (ev) => {
    var _a7, _b2, _c;
    if (!drag || ev.pointerId !== drag.id) return;
    if (!drag.moved) {
      if (Math.hypot(ev.clientX - drag.x, ev.clientY - drag.y) < 8) return;
      drag.moved = true;
      const g = document.createElement("div");
      g.className = "drag-ghost";
      g.innerHTML = drag.src.tagName === "g" ? ((_a7 = drag.src.querySelector("text")) == null ? void 0 : _a7.textContent) || "" : drag.src.innerHTML;
      document.body.append(g);
      drag.ghost = g;
      drag.src.classList.add("dragging");
      try {
        root.setPointerCapture(ev.pointerId);
      } catch (e) {
      }
    }
    ev.preventDefault();
    drag.ghost.style.transform = `translate(${ev.clientX - 30}px, ${ev.clientY - 28}px)`;
    drag.ghost.style.display = "none";
    const el2 = (_b2 = document.elementFromPoint(ev.clientX, ev.clientY)) == null ? void 0 : _b2.closest("[data-drop]");
    drag.ghost.style.display = "";
    if (el2 !== drag.over) {
      (_c = drag.over) == null ? void 0 : _c.classList.remove("drop-on");
      el2 == null ? void 0 : el2.classList.add("drop-on");
      drag.over = el2;
    }
  });
  const end = (ev) => {
    var _a7, _b2;
    if (!drag || ev.pointerId !== drag.id) return;
    const d = drag;
    (_a7 = d.ghost) == null ? void 0 : _a7.remove();
    d.src.classList.remove("dragging");
    (_b2 = d.over) == null ? void 0 : _b2.classList.remove("drop-on");
    if (d.moved && d.over) assign3(d.k, d.over.dataset.drop);
    setTimeout(() => {
      if (drag === d) drag = null;
    }, 0);
  };
  root.addEventListener("pointerup", end);
  root.addEventListener("pointercancel", end);
}
function assign3(key3, target) {
  const [k, id] = key3.split(":");
  const [t, tid] = target.split(":");
  const sec = t === "pool" ? null : t === "el" ? "el" : tid;
  commit((e) => {
    const f = (e.forces || []).find((x) => x.id === id);
    if (f) setSec(e, f, sec);
  });
}
function setSec(e, f, sec) {
  var _a7, _b2;
  if ((f.sec || null) === sec) return;
  const fromBR = brOf(e, f.sec), toBR = brOf(e, sec);
  if (f.at) detachLeader(e, f);
  const prev2 = f.sec;
  if (prev2 && prev2 === ((_a7 = waterSec(e)) == null ? void 0 : _a7.id)) dropFromRoutes(f);
  f.sec = sec;
  if (isLeader(f)) setSectionLead(e, f, prev2, sec);
  if (toBR) {
    f.status = "bereit";
    if (!f.ankunft) f.ankunft = Date.now();
    if (f.obj) {
      e.map.objects = e.map.objects.filter((o) => o.id !== f.obj);
      delete f.obj;
      delete f._sync;
    }
  } else if (fromBR && f.status === "bereit") f.status = "einsatz";
  e.log.push({ id: uid(), t: Date.now(), text: `${forceLabel(f)} → ${sec ? sec === "el" ? "Einsatzleitung (direkt)" : ((_b2 = e.sections.find((s) => s.id === sec)) == null ? void 0 : _b2.name) || "Abschnitt" : "Alarmierte Mittel (nicht zugeordnet)"}` });
}
var leadName = (f) => {
  const t = (f.typ || "").trim(), n = (f.name || "").trim();
  return (!t ? n : !n || n === t ? t : n.toLowerCase().startsWith(t.toLowerCase()) ? n : `${t} ${n}`) || "Führungskraft";
};
function setSectionLead(e, f, from, to) {
  const box = (id) => id === "el" ? e.el || (e.el = {}) : (e.sections || []).find((s) => s.id === id);
  const old = from && box(from);
  if (old && old.leiterF === f.id) {
    if (from !== "el") logLead(e, old, old.leiter, "");
    old.leiter = "";
    delete old.leiterF;
  }
  const nb = to && box(to);
  if (!nb) return;
  const was = nb.leiter || "";
  nb.leiter = leadName(f);
  nb.leiterF = f.id;
  if (to !== "el") logLead(e, nb, was, nb.leiter);
}
function logLead(e, box, was, now) {
  was = (was || "").trim();
  now = (now || "").trim();
  if (was === now) return;
  const role = box.br ? `Leiter ${box.name || "Bereitstellungsraum"}` : `Abschnittsleiter ${box.name || "Abschnitt"}`;
  const text = !was ? `${role} bestimmt: ${now}` : !now ? `${role} ausgetragen (bisher ${was})` : `${role} gewechselt: ${was} → ${now}`;
  e.log.push({ id: uid(), t: Date.now(), text });
}
function wrapText(s, n) {
  s = String(s || "");
  return s.length > n ? s.slice(0, n - 1) + "…" : s;
}
function radioSVG(forExport = false) {
  var _a7, _b2, _c, _d;
  const e = E(), el2 = e.el || {};
  const forces = forcesOf(e).filter((f) => f.status !== "ab");
  const objs = ((_a7 = S.view) == null ? void 0 : _a7.objects) || ((_b2 = e.map) == null ? void 0 : _b2.objects) || [];
  const secs = sectionsOf(e).map((s) => ({ ...s, units: forces.filter((f) => f.sec === s.id), area: !s.br && objs.some((o) => o.kind === "area" && o.sec === s.id) }));
  const direct = forces.filter((f) => f.sec === "el");
  if (direct.length) secs.push({ id: "el", name: "Direkt unterstellt", color: "#8a8f98", units: direct, virtual: true });
  if (forExport) {
    const ids = /* @__PURE__ */ new Set(["el", ...secs.map((s) => s.id)]), rest = forces.filter((f) => !ids.has(f.sec));
    if (rest.length) secs.push({ id: "pool", name: "Alarmierte Mittel", color: "#c5c9d0", units: rest, virtual: true, pool: true });
  }
  const CW = 236, GAP = 22, HH = 116, RH = 46, TOP = forExport ? 90 : 16;
  const n = Math.max(1, secs.length), W = Math.max(n * CW + (n - 1) * GAP + 40, 560);
  const elW = 320, elX = (W - elW) / 2, elH = 92, busY = TOP + elH + 48, colY = busY + 26;
  const maxU = Math.max(1, ...secs.map((s) => s.units.length));
  const H2 = colY + HH + maxU * RH + 30;
  let g = "";
  g += `<g data-k="el:" data-drop="el:" class="tap"><rect x="${elX}" y="${TOP}" width="${elW}" height="${elH}" rx="10" fill="#ffd500" stroke="#1b1d21" stroke-width="2"/>
    <text x="${W / 2}" y="${TOP + 28}" text-anchor="middle" font-size="19" font-weight="800">Einsatzleitung</text>
    <text x="${W / 2}" y="${TOP + 52}" text-anchor="middle" font-size="14">${esc(wrapText(el2.leiter || "Einsatzleiter: –", 40))}</text>
    <text x="${W / 2}" y="${TOP + 74}" text-anchor="middle" font-size="13" fill="#333">${esc(wrapText([el2.funk && "📻 ILS " + el2.funk, el2.za && "📻 ZA " + el2.za, el2.ort].filter(Boolean).join(" · ") || "Standort / Funk zur Leitstelle: –", 52))}</text></g>`;
  if (secs.length) {
    const x0 = (W - (secs.length * CW + (secs.length - 1) * GAP)) / 2;
    const cx = (i2) => x0 + i2 * (CW + GAP) + CW / 2;
    const linked = secs.filter((s) => !s.pool), last2 = secs.indexOf(linked[linked.length - 1]);
    if (linked.length) {
      g += `<line x1="${W / 2}" y1="${TOP + elH}" x2="${W / 2}" y2="${busY}" stroke="#1b1d21" stroke-width="2.5"/>`;
      g += el2.fk ? `<g data-k="el:" class="tap"><rect x="${W / 2 + 10}" y="${TOP + elH + 9}" width="${Math.min(260, 40 + el2.fk.length * 8.5)}" height="26" rx="13" fill="#0057b8"/><text x="${W / 2 + 24}" y="${TOP + elH + 27}" font-size="13.5" font-weight="800" fill="#fff">📻 ${esc(wrapText(el2.fk, 26))}</text></g>` : `<g data-k="el:" class="tap"><text x="${W / 2 + 12}" y="${TOP + elH + 27}" font-size="12.5" fill="#8a8f98">📻 Führungskanal: – (Empfehlung ZA-ED)</text></g>`;
    }
    if (linked.length > 1) g += `<line x1="${cx(0)}" y1="${busY}" x2="${cx(last2)}" y2="${busY}" stroke="#1b1d21" stroke-width="2.5"/>`;
    secs.forEach((s, i2) => {
      const x = x0 + i2 * (CW + GAP), c = cx(i2);
      if (!s.pool) g += `<line x1="${c}" y1="${busY}" x2="${c}" y2="${colY}" stroke="#1b1d21" stroke-width="2.5" ${s.virtual ? 'stroke-dasharray="6 5"' : ""}/>`;
      g += `<g data-drop="${s.pool ? "pool:" : s.virtual ? "el:" : "sec:" + s.id}" class="col"><rect x="${x - 4}" y="${colY - 4}" width="${CW + 8}" height="${H2 - colY - 10}" rx="12" fill="rgba(0,0,0,0)" class="drop-bg"/>
        <g data-k="${s.virtual ? "el:" : "sec:" + s.id}" class="tap"><rect x="${x}" y="${colY}" width="${CW}" height="${HH}" rx="10" fill="#fff" stroke="${s.color}" stroke-width="3" ${s.pool ? 'stroke-dasharray="6 5"' : ""}/>
        <rect x="${x}" y="${colY}" width="${CW}" height="10" rx="4" fill="${s.color}"/>
        <text x="${x + 12}" y="${colY + 32}" font-size="16" font-weight="800">${esc(wrapText(s.name, s.area ? 20 : 24))}</text>
        ${s.area ? `<g transform="translate(${x + CW - 34} ${colY + 16})"><title>Bereich auf der Lagekarte eingezeichnet</title><path d="M2 5 l7 -3 l7 3 l7 -3 v16 l-7 3 l-7 -3 l-7 3 z" fill="${s.color}" fill-opacity=".22" stroke="${s.color}" stroke-width="1.8" stroke-linejoin="round" stroke-dasharray="3 2"/></g>` : ""}
        <text x="${x + 12}" y="${colY + 53}" font-size="13">${esc(wrapText(s.virtual ? "" : (s.br ? "BR-Leiter: " : "EAL: ") + (s.leiter || "–"), 30))}</text>
        <text x="${x + 12}" y="${colY + 73}" font-size="12" fill="#555">${esc(wrapText([s.pool ? "" : stText([0, 1, 2].map((k) => s.units.filter((f) => f.status !== "anfahrt").reduce((a, f) => a + (+(f.staerke || [])[k] || 0), 0))), s.auftrag].filter(Boolean).join(" · "), 34))}</text>
        ${s.pool ? "" : `<path d="M${x + 1.5} ${colY + 86} h${CW - 3} v${HH - 96} a8.5 8.5 0 0 1 -8.5 8.5 h${-(CW - 20)} a8.5 8.5 0 0 1 -8.5 -8.5 z" fill="${s.virtual ? "#f1f2f4" : "#e8f0fb"}"/>
        <text x="${x + 12}" y="${colY + 106}" font-size="13" font-weight="800" fill="${s.virtual || !s.funk ? "#8a8f98" : "#0057b8"}">📻 ${esc(wrapText(s.virtual ? "über Führungskanal" + (el2.fk ? " " + el2.fk : "") : s.funk || "Kanal: –", 28))}</text>`}</g>`;
      s.units.forEach((f, j) => {
        const y = colY + HH + 8 + j * RH, ab = f.status === "anfahrt";
        g += `<g data-k="force:${f.id}" data-drag="force:${f.id}" class="tap unit"><rect x="${x + 8}" y="${y}" width="${CW - 16}" height="${RH - 6}" rx="7" fill="${ab ? "#fff" : "#f5f6f8"}" stroke="${ab ? "#8a8f98" : "#d5d8de"}" ${ab ? 'stroke-dasharray="5 4"' : ""}/>
          ${symbolSVG(forceSym(f), { text: symText(f) }, `x="${x + 12}" y="${y + 3}" width="34" height="34"`)}
          <text x="${x + 52}" y="${y + 17}" font-size="13" font-weight="700">${esc(wrapText(f.name || f.typ, 24))}</text>
          <text x="${x + 52}" y="${y + 33}" font-size="11.5" fill="#555">${esc(wrapText([f.name ? f.typ : "", stText((f.staerke || [0, 0, 0]).map((z) => +z || 0)), ab ? "Anfahrt" : "", f.funk && "📻 " + f.funk].filter(Boolean).join(" · "), 32))}</text></g>`;
      });
      g += "</g>";
    });
  } else {
    g += `<text x="${W / 2}" y="${busY + 30}" text-anchor="middle" font-size="15" fill="#666">Noch keine Einsatzabschnitte – mit „+ Abschnitt“ anlegen.</text>`;
  }
  const head = forExport ? `<rect width="8" height="70" fill="#c8102e"/><text x="22" y="32" font-size="22" font-weight="800">${esc(e.title)} – Funkskizze</text>
    <text x="22" y="56" font-size="13" fill="#555">${esc([e.stichwort, e.ort].filter(Boolean).join(" · "))}</text>
    <text x="${W - 16}" y="32" font-size="13" text-anchor="end" fill="#555">Stand ${esc(fmtDateTime((_d = (_c = S.view) == null ? void 0 : _c.t) != null ? _d : Date.now()))}</text>` : "";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H2}" width="${W}" height="${H2}" font-family="Helvetica, Arial, sans-serif" class="radio-svg">${forExport ? '<rect width="100%" height="100%" fill="#fff"/>' : ""}${head}${g}</svg>`;
  return { svg, W, H: H2 };
}
function editEL() {
  var _a7;
  const el2 = E().el || {};
  const body = `<form class="form">
    <label>Einsatzleiter (Name / Funkrufname)<input class="input" name="leiter" value="${esc(el2.leiter || "")}" placeholder="z. B. Kdt. Huber, Florian Musterstadt 1"></label>
    <label>Führungskanal Einsatzleitung ↔ Abschnitte<input class="input" name="fk" list="lkFk" value="${esc((_a7 = el2.fk) != null ? _a7 : "ZA-ED")}" placeholder="ZA-ED"></label>
    <datalist id="lkFk"><option value="ZA-ED"></datalist>
    <div class="hint">Empfehlung: ZA-ED. Wird in der Funkskizze über den Abschnitten angezeigt.</div>
    <label>Funk zur Leitstelle<input class="input" name="funk" value="${esc(el2.funk || "")}" placeholder="z. B. TMO-Gruppe der ILS"></label>
    <label>Zusammenarbeitsfunkgruppe (aus dem Alarmfax)<input class="input" name="za" value="${esc(el2.za || "")}" placeholder="z. B. TMO BR_ED"></label>
    <label>Standort Einsatzleitung<input class="input" name="ort" value="${esc(el2.ort || "")}" placeholder="z. B. ELW am Marktplatz"></label></form>`;
  sheet({ title: "Einsatzleitung", edit: true, body, buttons: [{ label: "Abbrechen" }, { label: "Speichern", cls: "primary", onClick: (api2) => {
    const d = new FormData(api2.body.querySelector("form"));
    commit((e) => {
      const prev2 = e.el || {}, leiter = d.get("leiter").trim();
      e.el = { leiter, fk: d.get("fk").trim(), funk: d.get("funk").trim(), za: d.get("za").trim(), ort: d.get("ort").trim() };
      if (prev2.leiterF && prev2.leiter === leiter) e.el.leiterF = prev2.leiterF;
    });
  } }] });
}
function editSection(id, after, name = "") {
  var _a7;
  if (!id && refuse()) return;
  const e = E(), eas = (e.sections || []).filter((x) => !x.br);
  let nr = eas.length + 1;
  while (eas.some((x) => x.name === `EA ${nr}`)) nr++;
  const s = id ? (e.sections || []).find((x) => x.id === id) : { color: SEC_COLORS[eas.length % SEC_COLORS.length], name: name || `EA ${nr}` };
  if (!s) return;
  const body = document.createElement("form");
  body.className = "form";
  body.onsubmit = (ev) => ev.preventDefault();
  body.innerHTML = `
    <label>${s.br ? "Name des Bereitstellungsraums" : "Name des Abschnitts"}<input class="input" name="name" value="${esc(s.name || "")}" placeholder="${s.br ? "z. B. BR Feuerwehrhaus" : "z. B. EA 1 Brandbekämpfung Nord"}"></label>
    ${s.br || waterSec(e) || name ? "" : `<button type="button" class="btn small" data-name>${WATER}</button>`}
    <label>${s.br ? "Leiter Bereitstellungsraum" : "Abschnittsleiter"}<input class="input" name="leiter" value="${esc(s.leiter || "")}" placeholder="Name / Funkrufname"></label>
    <label>Funkkanal im Abschnitt<input class="input" name="funk" value="${esc(s.funk || "")}" placeholder="z. B. DMO 307"></label>
    <label>Auftrag<input class="input" name="auftrag" value="${esc(s.auftrag || "")}"></label>
    <label>Farbe<div class="swatches inline">${SEC_COLORS.map((c) => `<label class="sw ${c === s.color ? "on" : ""}" style="--c:${c}"><input type="radio" name="color" value="${c}" ${c === s.color ? "checked" : ""}></label>`).join("")}</div></label>`;
  const units = s.br ? [] : (e.forces || []).filter((f) => f.status !== "ab" && !isLeader(f)).sort((a, b) => (b.sec === id) - (a.sec === id) || !!a.sec - !!b.sec || forceLabel(a).localeCompare(forceLabel(b), "de", { numeric: true }));
  (_a7 = body.querySelector("[data-name]")) == null ? void 0 : _a7.addEventListener("click", (ev) => {
    body.elements.name.value = WATER;
    ev.target.hidden = true;
  });
  const water = isWater(s);
  if (!s.br) body.insertAdjacentHTML(water ? "afterbegin" : "beforeend", `<div class="sec-units"><b>Fahrzeuge in diesem Abschnitt</b>${units.map((f) => `<label class="check"><input type="checkbox" name="unit" value="${esc(f.id)}" ${id && f.sec === id ? "checked" : ""}> <span>${esc(forceLabel(f))}${f.sec && f.sec !== id && secName(f.sec) ? ` <small>zurzeit ${esc(secName(f.sec))}</small>` : ""}</span></label>`).join("") || '<div class="hint">Noch keine Fahrzeuge im Einsatz erfasst.</div>'}</div>`);
  if (water) body.firstElementChild.after(waterBox());
  body.addEventListener("change", (ev) => {
    if (ev.target.name === "color") body.querySelectorAll(".sw").forEach((l) => l.classList.toggle("on", l.querySelector("input").checked));
  });
  const buttons = [{ label: "Abbrechen" }, { label: id ? "Speichern" : "Anlegen", cls: "primary", onClick: () => {
    const d = new FormData(body);
    let nid = id;
    commit((ev) => {
      ev.sections || (ev.sections = []);
      let x = id && ev.sections.find((y) => y.id === id);
      if (!x) {
        x = { id: nid = uid(), t: Date.now() };
        ev.sections.push(x);
      }
      const was = x.leiter || "";
      Object.assign(x, { name: d.get("name").trim() || "Abschnitt", leiter: d.get("leiter").trim(), funk: d.get("funk").trim(), auftrag: d.get("auftrag").trim(), color: d.get("color") || x.color || s.color });
      if (x.leiter !== was) delete x.leiterF;
      if (!id) ev.log.push({ id: uid(), t: Date.now(), text: `Einsatzabschnitt „${x.name}“ gebildet` });
      logLead(ev, x, was, x.leiter);
      const on = new Set(d.getAll("unit"));
      for (const u of units) {
        const f = (ev.forces || []).find((y) => y.id === u.id), was2 = !!id && u.sec === id;
        if (!f || on.has(u.id) === was2) continue;
        if (!was2) setSec(ev, f, nid);
        else if (f.sec === id) setSec(ev, f, null);
      }
    });
    after == null ? void 0 : after(nid);
  } }];
  const areas = id && !s.br ? (e.map.objects || []).filter((o) => o.kind === "area" && o.sec === id).length : 0;
  if (areas) buttons.unshift({ label: areas > 1 ? `${areas} Bereiche auf der Karte` : "Bereich auf der Karte", onClick: () => window.dispatchEvent(new CustomEvent("lk:showSec", { detail: id })) });
  if (id) buttons.unshift({ label: "Löschen", cls: "danger", onClick: async () => {
    if (!await confirmDlg(s.br ? `„${s.name}“ auflösen? Das Zeichen verschwindet von der Lagekarte, die Einheiten kommen zurück zu „Alarmierte Mittel“.` : `Abschnitt „${s.name}“ löschen? Zugeordnete Einheiten werden direkt der Einsatzleitung unterstellt.`, "Löschen", true)) return;
    commit((ev) => {
      ev.sections = ev.sections.filter((y) => y.id !== id);
      if (s.br && s.obj) ev.map.objects = ev.map.objects.filter((o) => o.id !== s.obj);
      for (const f of ev.forces || []) if (f.sec === id) f.sec = null;
      for (const o of ev.map.objects) if (o.sec === id) delete o.sec;
    });
  } });
  sheet({ title: s.br ? "Bereitstellungsraum" : id ? "Einsatzabschnitt" : "Neuer Einsatzabschnitt", body, buttons, edit: true });
}
var radioReportBlob = () => exportRadio(true);
async function exportRadio(asBlob = false) {
  var _a7, _b2;
  if (!asBlob) toast("Export wird erstellt…");
  const { svg, W, H: H2 } = radioSVG(true);
  const img = await loadImage(svgDataUrl(svg));
  const SC = 2, cv = document.createElement("canvas");
  cv.width = W * SC;
  cv.height = H2 * SC;
  const ctx3 = cv.getContext("2d");
  ctx3.scale(SC, SC);
  ctx3.drawImage(img, 0, 0, W, H2);
  (_b2 = (_a7 = hooks).stempel) == null ? void 0 : _b2.call(_a7, ctx3, W, H2);
  const blob = await new Promise((r) => cv.toBlob(r, asBlob ? "image/jpeg" : "image/png", 0.85));
  if (asBlob) return blob;
  await shareOrDownload(blob, `${safeName(E().title)}_Funkskizze.png`);
}

// js/szenarien.js
var EIGENE = {
  fuehrung: { rx: /^(KDOW|ELW|MZF)/, ersatz: ["MZF", "Florian Taufkirchen 11/1"], ab: 60 },
  hlf: { rx: /^HLF/, ersatz: ["HLF 20", "Florian Taufkirchen 40/1"], ab: 90 },
  dlk: { rx: /^(DL|TM)/, ersatz: ["DLK 23-12", "Florian Taufkirchen 30/1"], ab: 120 },
  tlf: { rx: /^TLF/, ersatz: ["TLF 3000", "Florian Taufkirchen 21/1"], ab: 150 },
  lf: { rx: /^LF/, ersatz: null, ab: 180 }
};
var SZENARIEN = [
  {
    id: "brand",
    name: "Zimmerbrand",
    stichwort: "B 3",
    schlagwort: "Zimmerbrand",
    strasse: "Fichtenstraße",
    ort: "84416 Taufkirchen (Vils)",
    ll: [48.34735, 12.11616],
    meldung: "Rauch aus einem Fenster im 1. Obergeschoss eines Mehrfamilienhauses. Laut Mitteiler haben die Bewohner die Wohnung verlassen.",
    eigene: ["fuehrung", "hlf", "dlk", "tlf", "lf"],
    fremde: [
      { typ: "LF 20 KatS", name: "Florian Moosen 40/1", weg: "moosen", ab: 210, v: 15 },
      { typ: "RTW", name: "Rotkreuz Dorfen 71/1", org: "rd", weg: "rkdorfen", ab: 60, v: 19 }
    ]
  },
  {
    id: "vu",
    name: "Verkehrsunfall",
    stichwort: "THL 3",
    schlagwort: "Verkehrsunfall, Person eingeklemmt",
    strasse: "B 388",
    ort: "zwischen Taufkirchen (Vils) und Moosen",
    ll: [48.34752, 12.15685],
    meldung: "Zusammenstoß zweier Pkw auf freier Strecke. Eine Person ist eingeklemmt, eine zweite sitzt verletzt am Fahrbahnrand. Betriebsstoffe laufen aus.",
    eigene: ["fuehrung", "hlf", "tlf", "lf"],
    fremde: [
      { typ: "LF 20 KatS", name: "Florian Moosen 40/1", weg: "moosen", ab: 180, v: 14 },
      { typ: "RW", name: "Florian Dorfen 61/1", weg: "dorfen", ab: 210, v: 17 },
      { typ: "RTW", name: "Rotkreuz Dorfen 71/1", org: "rd", weg: "rkdorfen", ab: 60, v: 19 },
      { typ: "NEF", name: "Rotkreuz Dorfen 76/1", org: "rd", weg: "rkdorfen", ab: 90, v: 21 },
      { typ: "RTW", name: "Johannes Velden 71/1", org: "rd", weg: "velden", ab: 75, v: 19 }
    ]
  },
  {
    id: "abc",
    name: "Kleine Gefahrgutlage",
    stichwort: "ABC 2",
    schlagwort: "Gefahrstoff tritt aus",
    strasse: "Gewerbepark Süd",
    ort: "84416 Taufkirchen (Vils)",
    ll: [48.32797, 12.12671],
    meldung: "Beim Abladen wurde ein 1000-Liter-Behälter beschädigt, Flüssigkeit tropft auf den Hof. Aufschrift Natronlauge, Warntafel 80 / 1824. Der Fahrer klagt über gereizte Haut an den Händen.",
    eigene: ["fuehrung", "hlf", "tlf", "lf"],
    fremde: [
      { typ: "LF 20", name: "Florian Dorfen 40/1", weg: "dorfen", ab: 210, v: 17 },
      { typ: "GW-G", name: "Florian Erding GW-G", weg: "erding", ab: 480, v: 18 },
      { typ: "RTW", name: "Rotkreuz Dorfen 71/1", org: "rd", weg: "rkdorfen", ab: 60, v: 19 }
    ]
  }
];
var EIGENER_WEG = { weg: "tk", v: 11 };

// js/ueblauf.js
init_util();
init_state();

// js/uebwege.js
var WEGE = {
  brand: {
    tk: [[48.34778, 12.13113], [48.34777, 12.13054], [48.34736, 12.13054], [48.34766, 12.1295], [48.34781, 12.12769], [48.34798, 12.12644], [48.34796, 12.12604], [48.34775, 12.12571], [48.34644, 12.12469], [48.34599, 12.12398], [48.3466, 12.12285], [48.34751, 12.12169], [48.34868, 12.1196], [48.34901, 12.11876], [48.34736, 12.11716], [48.3476, 12.11623], [48.34735, 12.11616]],
    moosen: [[48.34325, 12.18096], [48.34321, 12.17927], [48.34363, 12.17908], [48.34388, 12.17919], [48.34427, 12.17867], [48.34477, 12.1784], [48.34472, 12.17739], [48.34508, 12.17527], [48.34522, 12.17244], [48.34521, 12.17089], [48.34534, 12.1701], [48.34561, 12.17013], [48.34875, 12.16945], [48.34922, 12.16933], [48.34993, 12.169], [48.34944, 12.16779], [48.34851, 12.16635], [48.34831, 12.16593], [48.34806, 12.1652], [48.34789, 12.16418], [48.34771, 12.15813], [48.34734, 12.15523], [48.34726, 12.15291], [48.34697, 12.15079], [48.34668, 12.14786], [48.34631, 12.14552], [48.34623, 12.14443], [48.34627, 12.14323], [48.34659, 12.1412], [48.34667, 12.1403], [48.34666, 12.1395], [48.34633, 12.13532], [48.34654, 12.13338], [48.34659, 12.13217], [48.34657, 12.13169], [48.34645, 12.13132], [48.34631, 12.13143], [48.34531, 12.13152], [48.34457, 12.1309], [48.34374, 12.13078], [48.3435, 12.13062], [48.3435, 12.13012], [48.34325, 12.12844], [48.3433, 12.12795], [48.34405, 12.12582], [48.34447, 12.12479], [48.34462, 12.12413], [48.34465, 12.12175], [48.34459, 12.12114], [48.34438, 12.12035], [48.34504, 12.11996], [48.34593, 12.11908], [48.34596, 12.11891], [48.34586, 12.11859], [48.34709, 12.11605], [48.34735, 12.11616]],
    rkdorfen: [[48.26792, 12.14337], [48.26896, 12.14387], [48.26927, 12.14538], [48.26926, 12.14557], [48.27098, 12.14718], [48.27229, 12.14806], [48.2725, 12.14837], [48.2728, 12.14907], [48.27303, 12.14904], [48.27327, 12.14957], [48.27421, 12.14892], [48.27465, 12.14865], [48.27473, 12.14868], [48.27553, 12.1505], [48.27583, 12.15135], [48.2763, 12.15095], [48.27648, 12.15055], [48.27703, 12.14857], [48.27707, 12.1474], [48.27722, 12.14704], [48.27748, 12.14682], [48.279, 12.14621], [48.27998, 12.14564], [48.28052, 12.14516], [48.2805, 12.14499], [48.28055, 12.14486], [48.28068, 12.14482], [48.28076, 12.1449], [48.28083, 12.14482], [48.28156, 12.1437], [48.28243, 12.14146], [48.28324, 12.13988], [48.28367, 12.1389], [48.28405, 12.13768], [48.28485, 12.13466], [48.28518, 12.13376], [48.28595, 12.13224], [48.28702, 12.13087], [48.28741, 12.13026], [48.28772, 12.12945], [48.28818, 12.12742], [48.28833, 12.12707], [48.28875, 12.12648], [48.28921, 12.12614], [48.28977, 12.12598], [48.29109, 12.1263], [48.29153, 12.12633], [48.29213, 12.12618], [48.29431, 12.12477], [48.29622, 12.12399], [48.29678, 12.12367], [48.29764, 12.12299], [48.29909, 12.12153], [48.29963, 12.12111], [48.30303, 12.11953], [48.30411, 12.11923], [48.30503, 12.11921], [48.30594, 12.11941], [48.30645, 12.11961], [48.30832, 12.12065], [48.30895, 12.12078], [48.30967, 12.12053], [48.31088, 12.1193], [48.31124, 12.11909], [48.3116, 12.119], [48.31205, 12.11904], [48.3133, 12.11947], [48.3137, 12.11951], [48.3143, 12.11948], [48.31606, 12.11916], [48.31722, 12.11931], [48.3184, 12.11986], [48.32003, 12.12124], [48.32106, 12.12191], [48.32371, 12.12255], [48.32459, 12.12303], [48.32515, 12.12354], [48.32555, 12.124], [48.3269, 12.12596], [48.32727, 12.12639], [48.32767, 12.12676], [48.32828, 12.12716], [48.33044, 12.12801], [48.3351, 12.13013], [48.33612, 12.13035], [48.33725, 12.13017], [48.33963, 12.12998], [48.34044, 12.13011], [48.34158, 12.13065], [48.34275, 12.13035], [48.3435, 12.13062], [48.34352, 12.13026], [48.34326, 12.12856], [48.34327, 12.1281], [48.34405, 12.12582], [48.34451, 12.12468], [48.34464, 12.12398], [48.34464, 12.12159], [48.34456, 12.12103], [48.34438, 12.12035], [48.34504, 12.11996], [48.34593, 12.11908], [48.34596, 12.11891], [48.34586, 12.11859], [48.34709, 12.11605], [48.34735, 12.11616]]
  },
  vu: {
    tk: [[48.34778, 12.13113], [48.34777, 12.13054], [48.34719, 12.13055], [48.34682, 12.13075], [48.34645, 12.13132], [48.34657, 12.13169], [48.34659, 12.13217], [48.34654, 12.13338], [48.34633, 12.13532], [48.34666, 12.1395], [48.34667, 12.1403], [48.34659, 12.1412], [48.34632, 12.14284], [48.34622, 12.14376], [48.34631, 12.14552], [48.34668, 12.14786], [48.34697, 12.15079], [48.34726, 12.15291], [48.34734, 12.15523], [48.34752, 12.1568]],
    moosen: [[48.34325, 12.18096], [48.34321, 12.17927], [48.34363, 12.17908], [48.34388, 12.17919], [48.34427, 12.17867], [48.34477, 12.1784], [48.34472, 12.17739], [48.34508, 12.17527], [48.34522, 12.17244], [48.34521, 12.17089], [48.34534, 12.1701], [48.34561, 12.17013], [48.34875, 12.16945], [48.34922, 12.16933], [48.34993, 12.169], [48.34944, 12.16779], [48.34841, 12.16616], [48.34818, 12.16561], [48.34799, 12.16492], [48.34787, 12.16397], [48.34773, 12.15834], [48.34752, 12.1568]],
    dorfen: [[48.27481, 12.15114], [48.27505, 12.15241], [48.27564, 12.15154], [48.27624, 12.15103], [48.27641, 12.15078], [48.27702, 12.14862], [48.27707, 12.1474], [48.27722, 12.14704], [48.27748, 12.14682], [48.279, 12.14621], [48.27998, 12.14564], [48.28052, 12.14516], [48.2805, 12.14499], [48.28055, 12.14486], [48.28068, 12.14482], [48.28076, 12.1449], [48.28083, 12.14482], [48.28144, 12.14392], [48.28187, 12.14299], [48.28243, 12.14146], [48.28324, 12.13988], [48.28367, 12.1389], [48.28405, 12.13768], [48.28485, 12.13466], [48.28518, 12.13376], [48.28595, 12.13224], [48.28702, 12.13087], [48.28741, 12.13026], [48.28772, 12.12945], [48.28818, 12.12742], [48.28853, 12.12674], [48.28893, 12.12632], [48.28941, 12.12604], [48.28977, 12.12598], [48.29109, 12.1263], [48.29153, 12.12633], [48.29213, 12.12618], [48.29431, 12.12477], [48.29622, 12.12399], [48.29678, 12.12367], [48.29764, 12.12299], [48.29909, 12.12153], [48.29963, 12.12111], [48.30303, 12.11953], [48.30368, 12.11931], [48.30467, 12.11919], [48.30594, 12.11941], [48.30645, 12.11961], [48.30832, 12.12065], [48.30895, 12.12078], [48.30967, 12.12053], [48.31088, 12.1193], [48.31139, 12.11904], [48.31205, 12.11904], [48.3133, 12.11947], [48.3137, 12.11951], [48.31627, 12.11915], [48.31722, 12.11931], [48.31823, 12.11975], [48.32003, 12.12124], [48.32106, 12.12191], [48.32371, 12.12255], [48.32439, 12.1229], [48.32535, 12.12375], [48.3269, 12.12596], [48.32727, 12.12639], [48.32767, 12.12676], [48.32828, 12.12716], [48.33044, 12.12801], [48.3351, 12.13013], [48.33612, 12.13035], [48.33878, 12.13001], [48.3397, 12.12998], [48.34044, 12.13011], [48.34158, 12.13065], [48.34279, 12.13036], [48.34341, 12.13055], [48.34369, 12.13077], [48.34454, 12.13089], [48.34531, 12.13152], [48.34631, 12.13143], [48.34645, 12.13132], [48.34657, 12.13169], [48.34659, 12.13217], [48.34654, 12.13338], [48.34633, 12.13532], [48.34666, 12.1395], [48.34667, 12.1403], [48.34659, 12.1412], [48.34627, 12.14323], [48.34623, 12.14443], [48.34631, 12.14552], [48.34668, 12.14786], [48.34697, 12.15079], [48.34726, 12.15291], [48.34734, 12.15523], [48.34752, 12.1568]],
    rkdorfen: [[48.26792, 12.14337], [48.26896, 12.14387], [48.26927, 12.14538], [48.26926, 12.14557], [48.27098, 12.14718], [48.27229, 12.14806], [48.2725, 12.14837], [48.2728, 12.14907], [48.27303, 12.14904], [48.27327, 12.14957], [48.27421, 12.14892], [48.27465, 12.14865], [48.27473, 12.14868], [48.27553, 12.1505], [48.27583, 12.15135], [48.2763, 12.15095], [48.27648, 12.15055], [48.27703, 12.14857], [48.27707, 12.1474], [48.27722, 12.14704], [48.27748, 12.14682], [48.279, 12.14621], [48.27998, 12.14564], [48.28052, 12.14516], [48.2805, 12.14499], [48.28055, 12.14486], [48.28068, 12.14482], [48.28076, 12.1449], [48.28083, 12.14482], [48.28156, 12.1437], [48.28243, 12.14146], [48.28324, 12.13988], [48.28367, 12.1389], [48.28405, 12.13768], [48.28485, 12.13466], [48.28518, 12.13376], [48.28595, 12.13224], [48.28702, 12.13087], [48.28741, 12.13026], [48.28772, 12.12945], [48.28818, 12.12742], [48.28853, 12.12674], [48.28893, 12.12632], [48.28941, 12.12604], [48.28977, 12.12598], [48.29109, 12.1263], [48.29153, 12.12633], [48.29213, 12.12618], [48.29431, 12.12477], [48.29622, 12.12399], [48.29678, 12.12367], [48.29764, 12.12299], [48.29909, 12.12153], [48.29963, 12.12111], [48.30303, 12.11953], [48.30368, 12.11931], [48.30467, 12.11919], [48.30594, 12.11941], [48.30645, 12.11961], [48.30832, 12.12065], [48.30895, 12.12078], [48.30967, 12.12053], [48.31088, 12.1193], [48.31139, 12.11904], [48.31205, 12.11904], [48.3133, 12.11947], [48.3137, 12.11951], [48.3143, 12.11948], [48.31594, 12.11917], [48.31677, 12.11921], [48.31754, 12.11942], [48.31823, 12.11975], [48.32003, 12.12124], [48.32106, 12.12191], [48.32371, 12.12255], [48.32459, 12.12303], [48.32515, 12.12354], [48.32555, 12.124], [48.3269, 12.12596], [48.32727, 12.12639], [48.32767, 12.12676], [48.32828, 12.12716], [48.33044, 12.12801], [48.3351, 12.13013], [48.33612, 12.13035], [48.33878, 12.13001], [48.3397, 12.12998], [48.34044, 12.13011], [48.34158, 12.13065], [48.34279, 12.13036], [48.34341, 12.13055], [48.34369, 12.13077], [48.34454, 12.13089], [48.34531, 12.13152], [48.34631, 12.13143], [48.34645, 12.13132], [48.34657, 12.13169], [48.34659, 12.13217], [48.34654, 12.13338], [48.34633, 12.13532], [48.34666, 12.1395], [48.34667, 12.1403], [48.34659, 12.1412], [48.34627, 12.14323], [48.34623, 12.14443], [48.34631, 12.14552], [48.34668, 12.14786], [48.34697, 12.15079], [48.34726, 12.15291], [48.34734, 12.15523], [48.34752, 12.1568]],
    velden: [[48.36654, 12.26698], [48.36647, 12.26651], [48.36649, 12.26621], [48.36671, 12.26562], [48.36642, 12.26516], [48.36624, 12.26469], [48.36546, 12.26192], [48.36535, 12.26106], [48.36519, 12.25818], [48.36491, 12.25759], [48.36489, 12.25729], [48.36548, 12.25483], [48.36605, 12.253], [48.36624, 12.25285], [48.36647, 12.25288], [48.36709, 12.25317], [48.36756, 12.2536], [48.3677, 12.25358], [48.36888, 12.25072], [48.36906, 12.25015], [48.3692, 12.24915], [48.36911, 12.24802], [48.36894, 12.2474], [48.3683, 12.24581], [48.36809, 12.24467], [48.36812, 12.24339], [48.36828, 12.24261], [48.36847, 12.24204], [48.36842, 12.2419], [48.36845, 12.24172], [48.36663, 12.23954], [48.36595, 12.23858], [48.3649, 12.23671], [48.36323, 12.23303], [48.36267, 12.23199], [48.36146, 12.23011], [48.35891, 12.22676], [48.35791, 12.22517], [48.35734, 12.22412], [48.35709, 12.22352], [48.35616, 12.22099], [48.35576, 12.22008], [48.35511, 12.21891], [48.35337, 12.21628], [48.35288, 12.21527], [48.35254, 12.2142], [48.35237, 12.21327], [48.35216, 12.21091], [48.35196, 12.20967], [48.35166, 12.20853], [48.35072, 12.20589], [48.35039, 12.2048], [48.35017, 12.20371], [48.35002, 12.20209], [48.35002, 12.20086], [48.35012, 12.19974], [48.35064, 12.19582], [48.35075, 12.19381], [48.35078, 12.1919], [48.35085, 12.19123], [48.35099, 12.19038], [48.35147, 12.18841], [48.35162, 12.18696], [48.35154, 12.18534], [48.351, 12.18238], [48.35092, 12.18162], [48.35087, 12.18058], [48.35092, 12.17819], [48.35084, 12.17697], [48.35024, 12.17362], [48.3502, 12.17289], [48.35024, 12.1709], [48.35007, 12.16949], [48.3498, 12.16859], [48.34944, 12.16779], [48.34851, 12.16635], [48.34831, 12.16593], [48.34807, 12.16524], [48.34794, 12.16464], [48.34783, 12.16292], [48.34773, 12.15834], [48.34752, 12.1568]]
  },
  abc: {
    tk: [[48.34778, 12.13113], [48.34777, 12.13054], [48.347, 12.13061], [48.34672, 12.13088], [48.3464, 12.13139], [48.34548, 12.13154], [48.34513, 12.13142], [48.34454, 12.13089], [48.34369, 12.13077], [48.34341, 12.13055], [48.34275, 12.13035], [48.34158, 12.13065], [48.34044, 12.13011], [48.33943, 12.12997], [48.3371, 12.13019], [48.33628, 12.13034], [48.33552, 12.13027], [48.33044, 12.12801], [48.32859, 12.12732], [48.32791, 12.12691], [48.32804, 12.12651]],
    dorfen: [[48.27481, 12.15114], [48.27505, 12.15241], [48.27564, 12.15154], [48.27624, 12.15103], [48.27641, 12.15078], [48.27702, 12.14862], [48.27707, 12.1474], [48.27722, 12.14704], [48.27748, 12.14682], [48.279, 12.14621], [48.27998, 12.14564], [48.28052, 12.14516], [48.2805, 12.14499], [48.28055, 12.14486], [48.28068, 12.14482], [48.28076, 12.1449], [48.28083, 12.14482], [48.28144, 12.14392], [48.28187, 12.14299], [48.28243, 12.14146], [48.28324, 12.13988], [48.28367, 12.1389], [48.28405, 12.13768], [48.28485, 12.13466], [48.28518, 12.13376], [48.28595, 12.13224], [48.28702, 12.13087], [48.28741, 12.13026], [48.28772, 12.12945], [48.28818, 12.12742], [48.28833, 12.12707], [48.28875, 12.12648], [48.28921, 12.12614], [48.28977, 12.12598], [48.29109, 12.1263], [48.29153, 12.12633], [48.29213, 12.12618], [48.29431, 12.12477], [48.29622, 12.12399], [48.29678, 12.12367], [48.29764, 12.12299], [48.29939, 12.12128], [48.30017, 12.12082], [48.30337, 12.11939], [48.30442, 12.1192], [48.30516, 12.11923], [48.30594, 12.11941], [48.30645, 12.11961], [48.30832, 12.12065], [48.30895, 12.12078], [48.30967, 12.12053], [48.31088, 12.1193], [48.31139, 12.11904], [48.31205, 12.11904], [48.3133, 12.11947], [48.3137, 12.11951], [48.3143, 12.11948], [48.31594, 12.11917], [48.31677, 12.11921], [48.31754, 12.11942], [48.31823, 12.11975], [48.32003, 12.12124], [48.32106, 12.12191], [48.32371, 12.12255], [48.32439, 12.1229], [48.32535, 12.12375], [48.3269, 12.12596], [48.32741, 12.12653], [48.32791, 12.12691], [48.32804, 12.12651]],
    rkdorfen: [[48.26792, 12.14337], [48.26896, 12.14387], [48.26927, 12.14538], [48.26926, 12.14557], [48.27098, 12.14718], [48.27229, 12.14806], [48.2725, 12.14837], [48.2728, 12.14907], [48.27303, 12.14904], [48.27327, 12.14957], [48.27421, 12.14892], [48.27465, 12.14865], [48.27473, 12.14868], [48.27553, 12.1505], [48.27583, 12.15135], [48.2763, 12.15095], [48.27648, 12.15055], [48.27703, 12.14857], [48.27707, 12.1474], [48.27722, 12.14704], [48.27748, 12.14682], [48.279, 12.14621], [48.27998, 12.14564], [48.28052, 12.14516], [48.2805, 12.14499], [48.28055, 12.14486], [48.28068, 12.14482], [48.28076, 12.1449], [48.28083, 12.14482], [48.28156, 12.1437], [48.28243, 12.14146], [48.28324, 12.13988], [48.28367, 12.1389], [48.28405, 12.13768], [48.28485, 12.13466], [48.28518, 12.13376], [48.28595, 12.13224], [48.28702, 12.13087], [48.28741, 12.13026], [48.28772, 12.12945], [48.28818, 12.12742], [48.28833, 12.12707], [48.28875, 12.12648], [48.28921, 12.12614], [48.28977, 12.12598], [48.29109, 12.1263], [48.29153, 12.12633], [48.29213, 12.12618], [48.29431, 12.12477], [48.29622, 12.12399], [48.29678, 12.12367], [48.29764, 12.12299], [48.29909, 12.12153], [48.29963, 12.12111], [48.30337, 12.11939], [48.30442, 12.1192], [48.30534, 12.11926], [48.30645, 12.11961], [48.30832, 12.12065], [48.30895, 12.12078], [48.30967, 12.12053], [48.31088, 12.1193], [48.31124, 12.11909], [48.3116, 12.119], [48.31205, 12.11904], [48.3133, 12.11947], [48.3137, 12.11951], [48.3143, 12.11948], [48.31606, 12.11916], [48.31722, 12.11931], [48.3184, 12.11986], [48.32003, 12.12124], [48.32106, 12.12191], [48.32371, 12.12255], [48.32439, 12.1229], [48.32535, 12.12375], [48.3269, 12.12596], [48.32741, 12.12653], [48.32791, 12.12691], [48.32804, 12.12651]],
    erding: [[48.32424, 12.00415], [48.32458, 12.00363], [48.32482, 12.00341], [48.32539, 12.00315], [48.32684, 12.00312], [48.32796, 12.00296], [48.32858, 12.00248], [48.32909, 12.00299], [48.32932, 12.00335], [48.33047, 12.00284], [48.33225, 12.00225], [48.33267, 12.00307], [48.33353, 12.00399], [48.33413, 12.00548], [48.33518, 12.00681], [48.33564, 12.00759], [48.33606, 12.0088], [48.33663, 12.01147], [48.33712, 12.01272], [48.33812, 12.01466], [48.33844, 12.01564], [48.33862, 12.0165], [48.33875, 12.01792], [48.33871, 12.01899], [48.33861, 12.01975], [48.33818, 12.02185], [48.33808, 12.02326], [48.33809, 12.02394], [48.33822, 12.02496], [48.33863, 12.02681], [48.33875, 12.02764], [48.3388, 12.02819], [48.33878, 12.02956], [48.33853, 12.03108], [48.33756, 12.03442], [48.33709, 12.03655], [48.33643, 12.03833], [48.33614, 12.03932], [48.33567, 12.04207], [48.33553, 12.04365], [48.33554, 12.04926], [48.33559, 12.05063], [48.33588, 12.05273], [48.33718, 12.06019], [48.33727, 12.06117], [48.33724, 12.06285], [48.33677, 12.06692], [48.3368, 12.06804], [48.33692, 12.06897], [48.33754, 12.07166], [48.33773, 12.07343], [48.33769, 12.07515], [48.33695, 12.0819], [48.33694, 12.08407], [48.33713, 12.08582], [48.33742, 12.08765], [48.33801, 12.08989], [48.33894, 12.09239], [48.34087, 12.0964], [48.34116, 12.09721], [48.3416, 12.09895], [48.34196, 12.10093], [48.34219, 12.10263], [48.3426, 12.10806], [48.34283, 12.11008], [48.34314, 12.11149], [48.3438, 12.11322], [48.34411, 12.11437], [48.3442, 12.11541], [48.34401, 12.11794], [48.34402, 12.11875], [48.34412, 12.1194], [48.34456, 12.12103], [48.34466, 12.12196], [48.34466, 12.12365], [48.34456, 12.1245], [48.34398, 12.12602], [48.34325, 12.12818], [48.34329, 12.12877], [48.34352, 12.13026], [48.3435, 12.13062], [48.34275, 12.13035], [48.34158, 12.13065], [48.34044, 12.13011], [48.33943, 12.12997], [48.3371, 12.13019], [48.33628, 12.13034], [48.3354, 12.13024], [48.33044, 12.12801], [48.32844, 12.12725], [48.32791, 12.12691], [48.32804, 12.12651]]
  }
};

// js/ueblauf.js
var uebTitel = (t) => /^übung/i.test(t) ? t : "ÜBUNG: " + t;
var abschnitte = (e) => {
  var _a7, _b2;
  return ((_b2 = (_a7 = e.uebst) == null ? void 0 : _a7.st) == null ? void 0 : _b2.length) ? e.uebst.st : [[e.ueb.t0, 0, 1]];
};
var aktuell = (e, now) => {
  const l = abschnitte(e);
  return l.filter((a) => a[0] <= now).pop() || l[0];
};
var tempo = (e, now = Date.now()) => aktuell(e, now)[2];
var uhr = (e, now = Date.now()) => {
  const [at3, x, f] = aktuell(e, now);
  return x + Math.max(0, now - at3) * f;
};
function echt(e, x) {
  const l = abschnitte(e);
  for (let i2 = 0; i2 < l.length; i2++) {
    const [at3, x0, f] = l[i2];
    if (x <= x0) return at3;
    if (f && (i2 === l.length - 1 || x <= l[i2 + 1][1])) return at3 + (x - x0) / f;
  }
  return Infinity;
}
var KY = 111195;
var KX = KY * Math.cos(48.35 * Math.PI / 180);
var abstand = (a, b) => Math.hypot((a[0] - b[0]) * KY, (a[1] - b[1]) * KX);
var laengen = /* @__PURE__ */ new WeakMap();
var wegVon = (e, f) => {
  var _a7, _b2, _c, _d;
  return ((_a7 = f.ueb) == null ? void 0 : _a7.p) || ((_d = WEGE[(_b2 = e.ueb) == null ? void 0 : _b2.sc]) == null ? void 0 : _d[(_c = f.ueb) == null ? void 0 : _c.w]) || null;
};
function laenge(w) {
  if (!laengen.has(w)) laengen.set(w, w.slice(1).reduce((s, p, i2) => s + abstand(w[i2], p), 0));
  return laengen.get(w);
}
function punkt(w, m) {
  for (let i2 = 1; i2 < w.length; i2++) {
    const d = abstand(w[i2 - 1], w[i2]);
    if (m <= d && d) {
      const t = Math.max(0, m) / d;
      return [w[i2 - 1][0] + (w[i2][0] - w[i2 - 1][0]) * t, w[i2 - 1][1] + (w[i2][1] - w[i2 - 1][1]) * t];
    }
    m -= d;
  }
  return w[w.length - 1];
}
function zeiten(e, f) {
  const w = wegVon(e, f);
  if (!w) return null;
  const xab = f.ueb.ab * 1e3, xan = Math.round(xab + Math.max(0, laenge(w) - f.ueb.stop) / f.ueb.v * 1e3);
  return { xab, xan, ab: echt(e, xab), an: echt(e, xan) };
}
function stand2(e, f, now = Date.now()) {
  const z = zeiten(e, f);
  if (!z) return null;
  const x = uhr(e, now), w = wegVon(e, f), m = Math.min(Math.max(0, laenge(w) - f.ueb.stop), Math.max(0, (x - z.xab) / 1e3 * f.ueb.v));
  return { ll: punkt(w, m), s: x >= z.xan ? 4 : x >= z.xab ? 3 : 2, z, min: Math.max(0, Math.ceil((z.xan - x) / (tempo(e, now) || 1) / 6e4)) };
}
var parkplatz = (i2) => 15 + 14 * i2;
var kopf = (v) => String(v || "").trim().toUpperCase();
var sauber = (n) => String(n).replace(/\s*,\s*/g, " ");
function vorschlag(sc, flotte = []) {
  let frei = flotte.filter((v) => v.name && !/^(AB|FWA|ANH)/.test(kopf(v.typ)));
  const out = [], eigen = (typ, name, ab, an) => out.push({ typ, name: sauber(name), ab, an, ...EIGENER_WEG });
  if (sc.fahrzeuge) {
    out.push(...sc.fahrzeuge.map((v) => ({ ...v, an: true })));
    frei = frei.filter((v) => !out.some((x) => x.name === sauber(v.name)));
    frei.forEach((v, i2) => eigen(v.typ || "", v.name, 210 + i2 * 20, false));
    return out;
  }
  const treffer = sc.eigene.map((k) => {
    const i2 = frei.findIndex((v) => EIGENE[k].rx.test(kopf(v.typ)));
    return i2 < 0 ? null : [frei.splice(i2, 1)[0], EIGENE[k].ab];
  }).filter(Boolean);
  if (treffer.length) {
    for (const [v, ab] of treffer) eigen(v.typ, v.name, ab, true);
    frei.forEach((v, i2) => eigen(v.typ || "", v.name, 210 + i2 * 20, false));
  } else for (const k of sc.eigene) if (EIGENE[k].ersatz) eigen(...EIGENE[k].ersatz, EIGENE[k].ab, true);
  return [...out, ...sc.fremde.map((v) => ({ ...v, an: true }))];
}
function kraft(v) {
  const d = TYPES[v.typ] || [0, 1, 2, 0], sym2 = v.org && v.org !== "fw" ? null : symForType(v.typ);
  return { typ: v.typ, org: v.org || "fw", staerke: d.slice(0, 3), pa: d[3], ...sym2 ? { sym: sym2 } : {} };
}
var alarmVon = (sc, fz) => ({
  nr: "ÜBUNG",
  stichwort: sc.stichwort,
  schlagwort: sc.schlagwort,
  strasse: sc.strasse,
  ort: sc.ort,
  bemerkung: sc.meldung,
  koord: { lat: sc.ll[0], lng: sc.ll[1], src: "Übung" },
  einsatzmittel: fz.map((v) => v.name).join(", ")
});
function einrichten(e, sc, fz) {
  var _a7;
  e.ueb = { sc: sc.id, t0: e.created };
  e.title = uebTitel(sc.name);
  if (e.map) e.map.zoom = 15;
  const da = [];
  for (const v of fz) {
    const f = e.forces.find((x) => x.name === v.name && !x.ueb);
    if (!f) continue;
    const k = kraft(v), p = (_a7 = sc.wege) == null ? void 0 : _a7[v.weg];
    Object.assign(f, k, { ueb: { ...p ? { p } : { w: v.weg }, ab: v.ab, v: v.v, stop: 0, s: 2 } });
    if (f.person) {
      delete f.person;
      if (!k.sym) delete f.sym;
    }
    if (zeiten(e, f)) da.push(f);
    else delete f.ueb;
  }
  da.sort((a, b) => zeiten(e, a).an - zeiten(e, b).an).forEach((f, i2) => {
    f.ueb.stop = parkplatz(i2);
  });
  if (sc.meldung) e.log.push({ id: uid(), t: e.created, text: `Übungslage: ${sc.meldung}` });
}
var RAUM = () => prefs.unit.id + ":unit";
async function ladeSzenarien() {
  const { data, error } = await (await api()).from("lk_items").select("id,data,u,deleted").eq("room", RAUM()).like("id", "uz:%");
  if (error) throw error;
  const { rows } = await openRows(data.filter((r) => !r.deleted));
  return rows.filter((r) => {
    var _a7;
    return (_a7 = r.data) == null ? void 0 : _a7.ll;
  }).map((r) => ({ ...r.data, id: r.id.slice(3), u: r.u })).sort((a, b) => a.name.localeCompare(b.name, "de"));
}

// js/uebung.js
function fortschreiben(e, now = Date.now()) {
  let n = 0;
  for (const f of e.forces || []) {
    const st = f.ueb && stand2(e, f, now);
    if (!st) continue;
    for (const s of [3, 4]) {
      if (st.s < s || f.ueb.s >= s) continue;
      const t = Math.round(s === 3 ? st.z.ab : st.z.an);
      f.ueb = { ...f.ueb, s };
      n++;
      if (f.status !== "anfahrt") continue;
      f.fms = { s, t };
      if (s === 4) {
        f.status = "vorort";
        f.ankunft || (f.ankunft = t);
      }
      const id = `ueb${s}-${f.id}`;
      if (!e.log.some((l) => l.id === id)) e.log.push({ id, t, text: `${forceLabel(f)}: Status ${s} – ${s === 3 ? "Einsatz übernommen" : "Am Einsatzort"}` });
    }
  }
  return n;
}
var hosted = () => true;
var laeuft = () => true;
var leitung = () => null;
var balken = "";
var NACHRUECKEN = 15e3;
var VERSATZ = Math.random() * 5e3;
var gesehen = /* @__PURE__ */ new Set();
function takt() {
  var _a7, _b2;
  const e = S.e;
  if (!(e == null ? void 0 : e.ueb) || e.closed || !laeuft()) return;
  const l = leitung();
  if (l) {
    if (l.st) e.uebst = { st: l.st };
    if (l.ich !== void 0) e.uebIch = l.ich;
  }
  const b = tempo(e) + "|" + e.uebIch;
  if (b !== balken) {
    balken = b;
    uebBalken(hosted());
  }
  einlagen(e);
  if (fortschreiben(e, Date.now() - (hosted() ? 0 : e.uebst ? VERSATZ : NACHRUECKEN))) {
    (_b2 = (_a7 = hooks).reconcile) == null ? void 0 : _b2.call(_a7, e);
    try {
      persist();
    } catch (e2) {
    }
    emit();
  }
}
function einlagen(e) {
  for (const l of e.log) if (String(l.id).startsWith("uein-") && !gesehen.has(l.id)) {
    gesehen.add(l.id);
    if (Date.now() - l.t < 5 * 6e4) sheet({ title: "Einlage der Übungsleitung", body: `<p class="ueb-ein">${esc(l.text.replace(/^Einlage: /, ""))}</p>`, buttons: [{ label: "Verstanden", cls: "primary" }] });
  }
}
function initUebung(isWriter, running, control) {
  hosted = isWriter;
  laeuft = running;
  leitung = control;
  hooks.stempel = stempel;
  setInterval(takt, 1e3);
}
var marken = /* @__PURE__ */ new Map();
function drawUebung(L3, layer) {
  const e = S.e, da = /* @__PURE__ */ new Set();
  if ((e == null ? void 0 : e.ueb) && !S.view && !e.closed) for (const f of e.forces || []) {
    if (f.obj || f.status === "ab") continue;
    const st = stand2(e, f);
    if (!st) continue;
    const k = e.id + f.id;
    const html = `<span><i class="fms-n" style="--c:${FMS[st.s].c};--on:${FMS[st.s].on || "#fff"}">${st.s}</i> ${esc(String(f.name || f.typ).replace(/^(Florian|FL)\s+/i, ""))}${st.s === 3 ? ` <small>${st.min} min</small>` : ""}</span>`;
    da.add(k);
    let m = marken.get(k);
    if (!m) marken.set(k, m = { mk: L3.marker(st.ll, { pane: "hyd", interactive: false, keyboard: false }).addTo(layer) });
    m.mk.setLatLng(st.ll);
    if (m.html !== html) {
      m.html = html;
      m.mk.setIcon(L3.divIcon({ className: "afs-car ueb-car", html, iconSize: [150, 22], iconAnchor: [10, 11] }));
    }
  }
  for (const [k, m] of marken) if (!da.has(k)) {
    layer.removeLayer(m.mk);
    marken.delete(k);
  }
}
function uebStandort(e = S.e) {
  const v = prefs.myVeh, k = funkKey(v == null ? void 0 : v.label), fz = (e.forces || []).filter((x) => x.ueb);
  const f = e.uebIch !== void 0 ? fz.find((x) => x.name === e.uebIch) : v && fz.find((x) => x.vehKey === v.key || x.guestKey === v.key || k && ((y) => (y == null ? void 0 : y.nr) === k.nr && y.place === k.place)(funkKey(x.name)));
  const st = f && stand2(e, f);
  if (!st) return null;
  return { ll: st.ll.map((x) => +x.toFixed(7)), da: st.s === 4, veh: e.uebIch !== void 0 ? { key: "ueb-" + f.id, sym: forceSym(f), text: f.typ, label: f.name } : v };
}
function stempel(ctx3, W, H2) {
  var _a7;
  if (!((_a7 = S.e) == null ? void 0 : _a7.ueb)) return;
  ctx3.save();
  ctx3.translate(W / 2, H2 / 2);
  ctx3.rotate(-Math.atan2(H2, W));
  ctx3.font = `800 ${Math.round(Math.min(W, H2) * 0.24)}px Helvetica, Arial, sans-serif`;
  ctx3.textAlign = "center";
  ctx3.textBaseline = "middle";
  ctx3.fillStyle = "rgba(200,16,46,.22)";
  ctx3.fillText("ÜBUNG", 0, 0, Math.hypot(W, H2) * 0.8);
  ctx3.restore();
}
function uebBalken(host) {
  var _a7, _b2, _c;
  document.body.classList.toggle("ueb", !!((_a7 = S.e) == null ? void 0 : _a7.ueb));
  const b = $("#uebBar");
  if (!b) return;
  const f = ((_b2 = S.e) == null ? void 0 : _b2.ueb) && !S.e.closed ? tempo(S.e) : 1;
  b.innerHTML = ((_c = S.e) == null ? void 0 : _c.ueb) ? `<b>ÜBUNG</b><span>kein echter Einsatz${S.e.uebIch ? ` · Dein Fahrzeug: ${esc(S.e.uebIch)}` : ""}${f === 1 ? "" : f ? ` · Zeit ${f}-fach` : " · <strong>PAUSE</strong>"}</span>${host && !S.e.closed ? '<button class="btn small" data-ueb-end>Übung beenden</button>' : ""}` : "";
}
var frist = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(r, ms))]);
function tabletsDlg(tablets, fertig) {
  const b = document.createElement("div");
  b.innerHTML = `<p class="hint">Nur angehakte Tablets kommen in die Übung. Die übrigen bleiben im normalen Betrieb und können von Hand beitreten.</p>
    <div class="list ueb-fz">${tablets.map((t, i2) => `<label class="check"><input type="checkbox" value="${i2}" ${t.ich ? "checked disabled" : ""}> ${esc(t.name)} <small>${t.ich ? "dieses Tablet" : t.on ? "verbunden" : "gerade nicht verbunden"}</small></label>`).join("")}</div>`;
  sheet({ title: "Tablets für die Übung", body: b, buttons: [{ label: "Abbrechen" }, { label: "Übung starten", cls: "primary", onClick: () => {
    const w = [...b.querySelectorAll("input:checked")].map((x) => tablets[+x.value].uid);
    if (w.length < 2) {
      toast("Bitte mindestens ein weiteres Tablet auswählen", 4e3);
      return false;
    }
    fertig(w);
  } }] });
}
async function uebungDlg({ einheit, tablets, start }) {
  var _a7;
  const flotte = einheit ? ((_a7 = await frist(loadFleet().catch(() => null), 3e3)) == null ? void 0 : _a7.list) || [] : [];
  const alle2 = [...SZENARIEN, ...einheit ? await frist(ladeSzenarien().catch(() => []), 3e3) || [] : []];
  const geraete2 = einheit ? await frist(tablets().catch(() => []), 3e3) || [] : [], mehr = geraete2.length > 1;
  let sc = alle2[0], fz = vorschlag(sc, flotte);
  const body = document.createElement("div");
  const draw = () => {
    body.innerHTML = `<div class="seg-row">${alle2.map((s) => `<label class="seg-btn${s === sc ? " on" : ""}"><input type="radio" name="sc" value="${s.id}" ${s === sc ? "checked" : ""}>${esc(s.name)}</label>`).join("")}</div>
      <p><b>${esc(sc.stichwort)} – ${esc(sc.schlagwort)}</b><br>${esc(sc.strasse)}, ${esc(sc.ort)}</p><p>${esc(sc.meldung)}</p>
      <h4 class="sub">Alarmierte Fahrzeuge</h4><div class="list ueb-fz">${fz.map((v, i2) => `<label class="check"><input type="checkbox" name="fz" value="${i2}" ${v.an ? "checked" : ""}> ${esc(v.name)} <small>${esc(v.typ)}</small></label>`).join("")}</div>
      <div class="hint">Die Fahrzeuge fahren in echter Zeit auf der Lagekarte an und melden Status 3 und 4. „Fahrzeug abstellen“ und „Mein Standort“ nehmen den vorgegebenen Standort statt GPS. Kommt ein echter Alarm, bricht die Übung ab.</div>
      <small class="muted">Anfahrtswege: Bayerische Vermessungsverwaltung – www.geodaten.bayern.de (CC BY 4.0)</small>`;
  };
  draw();
  body.addEventListener("change", (ev) => {
    if (ev.target.name === "sc") {
      sc = alle2.find((s) => s.id === ev.target.value);
      fz = vorschlag(sc, flotte);
      draw();
    }
    if (ev.target.name === "fz") fz[+ev.target.value].an = ev.target.checked;
  });
  const los = (fuerAlle) => () => {
    start(sc, fz.filter((v) => v.an), fuerAlle);
  };
  sheet({ title: "Übung starten", body, wide: true, buttons: [
    { label: "Abbrechen" },
    { label: einheit ? "Nur dieses Tablet" : "Übung starten", cls: einheit ? "" : "primary", onClick: los(false) },
    ...mehr ? [{ label: "Tablets auswählen…", onClick: () => {
      tabletsDlg(geraete2, (w) => start(sc, fz.filter((v) => v.an), true, w));
    } }] : [],
    ...einheit ? [{ label: "Für alle Tablets starten", cls: "primary", onClick: los(true) }] : []
  ] });
}
async function dokuLoeschen(ids) {
  try {
    await Promise.resolve().then(() => __toESM(require_core()));
    for (const d of await window.ED.Repo.einsaetze()) if (d.uebung && ids.includes(d.lk)) await window.ED.Repo.deleteEinsatz(d.id);
  } catch (err) {
    console.warn("Doku der Übung", err);
  }
}

// js/mapmode.js
init_state();

// js/tagebuch.js
init_state();
init_util();
function diary(id) {
  var _a7;
  const e = ((_a7 = S.e) == null ? void 0 : _a7.id) === id ? S.e : loadEinsatz(id);
  if (!e) return null;
  return e.log.map((l) => ({ id: l.id, ts: l.t, text: l.text, bemerkung: l.bem || "", erfasst: l.erf || null, own: !!l.m, ed: l.ed || 0, von: l.w || "", ...l.p ? { pos: l.p } : {}, ...l.el !== void 0 ? { el: l.el } : {} })).sort((a, b) => a.ts - b.ts);
}
function change(fn) {
  if (refuse()) return false;
  const before = S.e.log;
  S.e.log = fn(before);
  try {
    persist();
  } catch (e) {
    S.e.log = before;
    return false;
  }
  emit();
  return true;
}
var spur = (text) => ({ id: uid(), t: Date.now(), text });
var addEntry = (text, bem = "") => {
  const x = { id: uid(), t: Date.now(), text, ...bem ? { bem } : {}, m: 1 };
  return change((log) => [...log, x]) ? x : null;
};
var editEntry = (id, v, nachtrag = true) => {
  const alt = S.e.log.find((l) => l.id === id);
  if (!alt) return false;
  return change((log) => [...log.map((l) => {
    if (l.id !== id) return l;
    const x = { ...l, ...v, m: 1, ed: Math.max(Date.now(), (l.ed || 0) + 1) };
    if (!x.bem) delete x.bem;
    if (nachtrag && x.t !== l.t) x.erf = l.erf || l.t;
    return x;
  }), ...nachtrag ? [spur(`Tagebucheintrag geändert, vorher ${fmtTime(alt.t)} Uhr: ${alt.text}${alt.bem ? ` (${alt.bem})` : ""}`)] : []]);
};
var removeEntry = (id) => change((log) => {
  const alt = log.find((l) => l.id === id), rest = log.filter((l) => l.id !== id);
  return alt ? [...rest, spur(`Tagebucheintrag gelöscht, ${fmtTime(alt.t)} Uhr: ${alt.text}${alt.bem ? ` (${alt.bem})` : ""}`)] : rest;
});

// js/wetter.js
init_state();
init_util();
var BS = "https://api.brightsky.dev";
var DIRS2 = ["N", "NNO", "NO", "ONO", "O", "OSO", "SO", "SSO", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
var dirName2 = (d) => d == null ? "–" : DIRS2[Math.round((d % 360 + 360) % 360 / 22.5) % 16];
var bft = (k) => k == null ? null : [1, 6, 12, 20, 29, 39, 50, 62, 75, 89, 103, 118].findIndex((x) => k < x) + 1 || 12;
var ICONS = { "clear-day": "klar", "clear-night": "klar", "partly-cloudy-day": "teils bewölkt", "partly-cloudy-night": "teils bewölkt", cloudy: "bewölkt", fog: "Nebel", wind: "windig", rain: "Regen", sleet: "Schneeregen", snow: "Schnee", hail: "Hagel", thunderstorm: "Gewitter" };
var SEV = { minor: ["Wetterwarnung", "#ffd500"], moderate: ["Markante Wetterwarnung", "#ff9500"], severe: ["Unwetterwarnung", "#c8102e"], extreme: ["Extremes Unwetter", "#8b008b"] };
var r1 = (v) => v == null ? null : Math.round(v * 10) / 10;
var r0 = (v) => v == null ? null : Math.round(v);
async function getJSON(url) {
  const ctl = new AbortController();
  const to = setTimeout(() => ctl.abort(), 12e3);
  try {
    const r = await fetch(url, { signal: ctl.signal });
    if (!r.ok) throw new Error("HTTP " + r.status);
    return await r.json();
  } finally {
    clearTimeout(to);
  }
}
function wxPlace(e = S.e) {
  const m = e == null ? void 0 : e.map;
  if (!m) return null;
  if (m.center) return m.center;
  if (m.image) {
    const b = m.image.bounds;
    return [(b[0][0] + b[1][0]) / 2, (b[0][1] + b[1][1]) / 2];
  }
  const o = m.objects.find((x) => x.ll);
  return o ? o.ll : null;
}
async function fetchWeather(lat, lon) {
  var _a7, _b2, _c, _d, _e, _f, _g, _h, _i, _j, _k;
  lat = Math.round(lat * 100) / 100;
  lon = Math.round(lon * 100) / 100;
  const q = `lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}&tz=Europe/Berlin`;
  const now = Date.now(), from = new Date(now - 36e5).toISOString(), to = new Date(now + 13 * 36e5).toISOString();
  const [cur, fc, al] = await Promise.allSettled([
    getJSON(`${BS}/current_weather?${q}`),
    getJSON(`${BS}/weather?${q}&date=${encodeURIComponent(from)}&last_date=${encodeURIComponent(to)}`),
    getJSON(`${BS}/alerts?${q}`)
  ]);
  const wx = { t: now, lat: +lat.toFixed(4), lon: +lon.toFixed(4), src: "Deutscher Wetterdienst (Bright Sky)" };
  if (cur.status === "fulfilled" && ((_a7 = cur.value) == null ? void 0 : _a7.weather)) {
    const w = cur.value.weather, st = (cur.value.sources || []).find((s) => s.id === w.source_id) || (cur.value.sources || [])[0];
    wx.obs = Date.parse(w.timestamp) || now;
    wx.station = st ? `${st.station_name}${st.distance != null ? ` (${(st.distance / 1e3).toFixed(1).replace(".", ",")} km)` : ""}` : "";
    wx.cur = {
      temp: r1(w.temperature),
      hum: r0(w.relative_humidity),
      dew: r1(w.dew_point),
      wdir: r0((_c = (_b2 = w.wind_direction_10) != null ? _b2 : w.wind_direction_30) != null ? _c : w.wind_direction_60),
      wspd: r0((_e = (_d = w.wind_speed_10) != null ? _d : w.wind_speed_30) != null ? _e : w.wind_speed_60),
      gust: r0((_g = (_f = w.wind_gust_speed_10) != null ? _f : w.wind_gust_speed_30) != null ? _g : w.wind_gust_speed_60),
      prec: r1((_i = (_h = w.precipitation_60) != null ? _h : w.precipitation_30) != null ? _i : w.precipitation_10),
      cloud: r0(w.cloud_cover),
      vis: w.visibility,
      press: r0(w.pressure_msl),
      cond: ICONS[w.icon] || w.condition || ""
    };
  }
  if (fc.status === "fulfilled" && Array.isArray((_j = fc.value) == null ? void 0 : _j.weather)) {
    wx.hours = fc.value.weather.filter((h) => Date.parse(h.timestamp) >= now - 18e5).slice(0, 12).map((h) => ({
      t: Date.parse(h.timestamp),
      temp: r1(h.temperature),
      wdir: r0(h.wind_direction),
      wspd: r0(h.wind_speed),
      gust: r0(h.wind_gust_speed),
      prec: r1(h.precipitation),
      pp: h.precipitation_probability,
      cond: ICONS[h.icon] || ""
    }));
  }
  if (al.status === "fulfilled" && Array.isArray((_k = al.value) == null ? void 0 : _k.alerts)) {
    wx.alerts = al.value.alerts.filter((a) => a.status !== "test").map((a) => ({
      ev: a.event_de,
      head: a.headline_de,
      desc: a.description_de,
      instr: a.instruction_de,
      sev: a.severity,
      onset: Date.parse(a.onset) || null,
      expires: a.expires ? Date.parse(a.expires) : null
    }));
  }
  if (!wx.cur) {
    const om = await getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}&timezone=Europe%2FBerlin&wind_speed_unit=kmh&forecast_hours=12&current=temperature_2m,relative_humidity_2m,dew_point_2m,precipitation,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m&hourly=temperature_2m,precipitation,precipitation_probability,wind_speed_10m,wind_direction_10m,wind_gusts_10m`);
    const c = om.current;
    wx.src = "Open-Meteo (Modell, DWD-Station nicht erreichbar)";
    wx.obs = Date.parse(c.time) || now;
    wx.station = "";
    wx.cur = {
      temp: r1(c.temperature_2m),
      hum: r0(c.relative_humidity_2m),
      dew: r1(c.dew_point_2m),
      wdir: r0(c.wind_direction_10m),
      wspd: r0(c.wind_speed_10m),
      gust: r0(c.wind_gusts_10m),
      prec: r1(c.precipitation),
      cloud: r0(c.cloud_cover),
      vis: null,
      press: r0(c.pressure_msl),
      cond: ""
    };
    if (!wx.hours) wx.hours = om.hourly.time.map((t, i2) => ({
      t: Date.parse(t),
      temp: r1(om.hourly.temperature_2m[i2]),
      wdir: r0(om.hourly.wind_direction_10m[i2]),
      wspd: r0(om.hourly.wind_speed_10m[i2]),
      gust: r0(om.hourly.wind_gusts_10m[i2]),
      prec: r1(om.hourly.precipitation[i2]),
      pp: om.hourly.precipitation_probability[i2],
      cond: ""
    }));
  }
  return wx;
}
var loading = false;
async function refreshWeather(manual = false) {
  var _a7, _b2;
  const e = S.e;
  if (!e || e.closed || loading) return;
  const at3 = wxPlace(e);
  if (!at3) {
    if (manual) toast("Kein Einsatzort – bitte zuerst auf der Lagekarte die Adresse suchen.", 4e3);
    return;
  }
  loading = true;
  renderWeather();
  try {
    const wx = await fetchWeather(at3[0], at3[1]);
    if (((_a7 = S.e) == null ? void 0 : _a7.id) !== e.id || S.e.closed) return;
    {
      const ev = S.e, prev2 = (_b2 = ev.weather) == null ? void 0 : _b2.logged;
      wx.logged = prev2 || null;
      const c = wx.cur;
      if ((c == null ? void 0 : c.wdir) != null && c.wspd >= 5 && (!prev2 || Math.abs((c.wdir - prev2.wdir + 540) % 360 - 180) >= 45)) {
        ev.log.push({ id: uid(), t: Date.now(), text: `${prev2 ? "Winddrehung" : "Wind"}: ${windText(wx)}` });
        wx.logged = { wdir: c.wdir, t: Date.now() };
      }
      ev.weather = wx;
      logWeather(ev, wx);
      persist();
      emit();
    }
    if (manual) toast("Wetter aktualisiert");
  } catch (err) {
    if (manual) toast("Wetterdaten nicht erreichbar" + (navigator.onLine === false ? " (offline)" : "") + " – letzter Stand bleibt sichtbar.", 4e3);
  } finally {
    loading = false;
    renderWeather();
  }
}
setInterval(() => {
  var _a7;
  if (S.e && !S.view && navigator.onLine !== false && Date.now() - (((_a7 = S.e.weather) == null ? void 0 : _a7.t) || 0) > 15 * 6e4 && wxPlace()) refreshWeather(false);
}, 6e4);
function windText(wx) {
  var _a7;
  const c = wx == null ? void 0 : wx.cur;
  if (!c || c.wspd == null) return "";
  return `aus ${dirName2(c.wdir)} (${(_a7 = c.wdir) != null ? _a7 : "–"}°), ${c.wspd} km/h (Bft ${bft(c.wspd)})${c.gust ? `, Böen ${c.gust} km/h` : ""}`;
}
function weatherLine(wx) {
  const c = wx == null ? void 0 : wx.cur;
  if (!c) return "";
  return [windText(wx) && "Wind " + windText(wx), c.temp != null && `${String(c.temp).replace(".", ",")} °C`, c.hum != null && `Feuchte ${c.hum} %`, c.prec ? `Niederschlag ${String(c.prec).replace(".", ",")} mm/h` : "", c.cond].filter(Boolean).join(", ");
}
function windArrow(size, dir, color = "#0057b8") {
  return `<svg viewBox="-50 -50 100 100" width="${size}" height="${size}"><circle r="46" fill="#fff" stroke="#1b1d21" stroke-width="3"/>
    <text y="-31" text-anchor="middle" font-size="15" font-weight="800" fill="#1b1d21">N</text>
    ${dir == null ? "" : `<g transform="rotate(${dir + 180})"><path d="M0 -36 L13 -6 L4 -9 L4 34 L-4 34 L-4 -9 L-13 -6 Z" fill="${color}" stroke="#fff" stroke-width="1.5"/></g>`}</svg>`;
}
function windBadge(wx) {
  const c = wx == null ? void 0 : wx.cur;
  if (!c || c.wspd == null || prefs.windOnMap === false) return "";
  return `<div class="wind-badge" title="Wind – antippen für Wetter">${windArrow(46, c.wdir)}<div><b>${dirName2(c.wdir)} ${c.wspd} km/h</b><small>${c.gust ? `Böen ${c.gust} · ` : ""}${fmtTime(wx.obs || wx.t)}</small></div></div>`;
}
var init = false;
function renderWeather() {
  var _a7, _b2, _c, _d, _e, _f, _g, _h, _i, _j;
  if (!S.e || document.body.dataset.mode !== "weather") return;
  const v = $("#weatherView");
  if (!init) {
    init = true;
    v.addEventListener("click", (e) => {
      var _a8;
      const a = (_a8 = e.target.closest("[data-a]")) == null ? void 0 : _a8.dataset.a;
      if (a === "refresh") refreshWeather(true);
      if (a === "log") {
        const wx2 = S.e.weather;
        if (!(wx2 == null ? void 0 : wx2.cur)) return;
        commit((ev) => ev.log.push({ id: uid(), t: Date.now(), text: `Wetter (${fmtTime(wx2.obs || wx2.t)}): ${weatherLine(wx2)}`, m: 1 }));
        toast("Im Einsatztagebuch eingetragen");
      }
    });
    v.addEventListener("change", (e) => {
      if (e.target.name === "windmap") {
        prefs.windOnMap = e.target.checked;
        savePrefs();
      }
    });
  }
  const wx = S.e.weather, c = wx == null ? void 0 : wx.cur, at3 = wxPlace();
  const age = wx ? Math.round((Date.now() - wx.t) / 6e4) : null;
  const card = (label, val, sub = "") => `<div class="kpi"><span>${label}</span><b>${val != null ? val : "–"}</b><small>${sub}</small></div>`;
  const de = (v2) => v2 == null ? "–" : String(v2).replace(".", ",");
  v.innerHTML = `<div class="page">
    <div class="page-head"><h2>Wetter am Einsatzort</h2>
      <div class="row aendern"><button class="btn" data-a="log" ${c ? "" : "disabled"}>Ins Einsatztagebuch</button><button class="btn primary" data-a="refresh" ${loading ? "disabled" : ""}>${loading ? "Lädt…" : "Aktualisieren"}</button></div></div>
    ${!at3 ? '<div class="empty-state"><p>Noch kein Einsatzort.</p><p class="hint">Auf der Lagekarte die Adresse suchen oder hinzoomen, dann hier aktualisieren.</p></div>' : ""}
    ${c ? `<div class="wx-main">
      <div class="wx-wind">${windArrow(170, c.wdir)}
        <div><span class="lbl">Wind</span><b class="big">${(_a7 = c.wspd) != null ? _a7 : "–"} km/h</b><div>aus <b>${dirName2(c.wdir)}</b> (${(_b2 = c.wdir) != null ? _b2 : "–"}°) · Bft ${(_c = bft(c.wspd)) != null ? _c : "–"}</div>
        <div>Böen <b>${(_d = c.gust) != null ? _d : "–"} km/h</b></div><div class="hint">Pfeil zeigt, wohin Rauch und Gase ziehen.</div></div></div>
      <div class="kpis">
        ${card("Temperatur", `${de(c.temp)} °C`, `Taupunkt ${de(c.dew)} °C`)}
        ${card("Luftfeuchte", `${(_e = c.hum) != null ? _e : "–"} %`)}
        ${card("Niederschlag", `${de((_f = c.prec) != null ? _f : 0)} mm`, "letzte Stunde")}
        ${card("Bewölkung", `${(_g = c.cloud) != null ? _g : "–"} %`, esc(c.cond || ""))}
        ${card("Sicht", c.vis != null ? c.vis >= 1e4 ? "> 10 km" : (c.vis / 1e3).toFixed(1).replace(".", ",") + " km" : "–")}
        ${card("Luftdruck", `${(_h = c.press) != null ? _h : "–"} hPa`)}
      </div></div>` : at3 ? `<div class="empty-state"><p>${loading ? "Wetterdaten werden geladen…" : "Noch keine Wetterdaten."}</p></div>` : ""}
    ${((_i = wx == null ? void 0 : wx.alerts) == null ? void 0 : _i.length) ? `<h3 class="sub">Warnungen des DWD</h3>${wx.alerts.map((a) => `<div class="wx-alert" style="--c:${(SEV[a.sev] || SEV.minor)[1]}"><b>${esc(a.head || a.ev)}</b>
      <small>${a.onset ? fmtDateTime(a.onset) : ""}${a.expires ? " bis " + fmtDateTime(a.expires) : ""}</small><p>${esc(a.desc || "")}</p>${a.instr ? `<p class="hint">${esc(a.instr)}</p>` : ""}</div>`).join("")}` : wx && c ? '<p class="hint">Keine aktuellen DWD-Warnungen für diesen Ort.</p>' : ""}
    ${((_j = wx == null ? void 0 : wx.hours) == null ? void 0 : _j.length) ? `<h3 class="sub">Nächste Stunden</h3><div class="tbl-wrap"><table class="ftable wx-hours"><thead><tr><th>Zeit</th><th>Wind</th><th>Böen</th><th>Temp.</th><th>Niederschlag</th><th></th></tr></thead><tbody>
      ${wx.hours.map((h) => {
    var _a8, _b3, _c2, _d2;
    return `<tr><td class="num">${fmtTime(h.t)}</td><td><span class="mini-arrow" style="transform:rotate(${((_a8 = h.wdir) != null ? _a8 : 0) + 180}deg)">↑</span> ${dirName2(h.wdir)} ${(_b3 = h.wspd) != null ? _b3 : "–"} km/h</td><td class="num">${(_c2 = h.gust) != null ? _c2 : "–"}</td><td class="num">${de(h.temp)} °C</td><td class="num">${de((_d2 = h.prec) != null ? _d2 : 0)} mm${h.pp != null ? ` (${h.pp} %)` : ""}</td><td>${esc(h.cond || "")}</td></tr>`;
  }).join("")}
    </tbody></table></div>` : ""}
    <label class="check"><input type="checkbox" name="windmap" ${prefs.windOnMap !== false ? "checked" : ""}> Windpfeil auf der Lagekarte anzeigen</label>
    <p class="hint">${wx ? `Stand ${fmtDateTime(wx.obs || wx.t)}${wx.station ? " · Station " + esc(wx.station) : ""} · abgerufen vor ${age} min · Quelle: ${esc(wx.src)}. ` : ""}Wird alle 15 Minuten automatisch aktualisiert, solange Internet da ist; offline bleibt der letzte Stand sichtbar. Dreht der Wind um 45° oder mehr, wird das im Einsatztagebuch vermerkt.</p>
  </div>`;
}

// js/plaene.js
init_state();
init_util();

// js/gestures.js
function attachGestures(el2, h) {
  const pts = /* @__PURE__ */ new Map();
  let mode = null, start = null, moved2 = false, nav0 = null, strokeId = null;
  const pos = (e) => {
    const r = el2.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const navState = () => {
    const arr = [...pts.values()];
    if (arr.length === 1) return { c: arr[0], d: 1 };
    const [a, b] = arr;
    return { c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1 };
  };
  const startNav = () => {
    var _a7;
    mode = "nav";
    nav0 = navState();
    (_a7 = h.onNavStart) == null ? void 0 : _a7.call(h, nav0.c);
  };
  el2.addEventListener("pointerdown", (e) => {
    var _a7, _b2, _c, _d, _e;
    if (e.button > 0) return;
    e.preventDefault();
    try {
      el2.setPointerCapture(e.pointerId);
    } catch (e2) {
    }
    const p = pos(e);
    pts.set(e.pointerId, p);
    if (pts.size >= 2) {
      if (mode === "stroke") (_a7 = h.onStrokeCancel) == null ? void 0 : _a7.call(h);
      else if (mode === "nav") (_b2 = h.onNavEnd) == null ? void 0 : _b2.call(h);
      startNav();
      return;
    }
    if (((_c = h.penOnly) == null ? void 0 : _c.call(h)) && e.pointerType === "touch" || ((_d = h.navFirst) == null ? void 0 : _d.call(h, p, e))) {
      startNav();
      return;
    }
    mode = "stroke";
    strokeId = e.pointerId;
    start = p;
    moved2 = false;
    (_e = h.onStrokeStart) == null ? void 0 : _e.call(h, p, e);
  });
  el2.addEventListener("pointermove", (e) => {
    var _a7, _b2, _c, _d, _e;
    if (!pts.has(e.pointerId)) {
      (_a7 = h.onHover) == null ? void 0 : _a7.call(h, pos(e), e);
      return;
    }
    const p = pos(e);
    pts.set(e.pointerId, p);
    if (mode === "stroke" && e.pointerId === strokeId) {
      if (!moved2 && Math.hypot(p[0] - start[0], p[1] - start[1]) > 6) moved2 = true;
      const evs = ((_b2 = e.getCoalescedEvents) == null ? void 0 : _b2.call(e)) || [];
      if (evs.length > 1) for (const ce of evs) (_c = h.onStrokeMove) == null ? void 0 : _c.call(h, pos(ce), e);
      else (_d = h.onStrokeMove) == null ? void 0 : _d.call(h, p, e);
    } else if (mode === "nav") {
      const s = navState();
      (_e = h.onNav) == null ? void 0 : _e.call(h, { c0: nav0.c, c: s.c, scale: s.d / nav0.d });
    }
  });
  const end = (e, cancel) => {
    var _a7, _b2, _c;
    if (!pts.has(e.pointerId)) return;
    const p = pos(e);
    pts.delete(e.pointerId);
    if (mode === "stroke" && e.pointerId === strokeId) {
      mode = null;
      if (cancel) (_a7 = h.onStrokeCancel) == null ? void 0 : _a7.call(h);
      else (_b2 = h.onStrokeEnd) == null ? void 0 : _b2.call(h, p, !moved2, e);
    } else if (mode === "nav") {
      (_c = h.onNavEnd) == null ? void 0 : _c.call(h);
      if (pts.size) startNav();
      else mode = null;
    }
  };
  el2.addEventListener("pointerup", (e) => end(e, false));
  el2.addEventListener("pointercancel", (e) => end(e, true));
  el2.addEventListener("wheel", (e) => {
    var _a7;
    e.preventDefault();
    (_a7 = h.onWheel) == null ? void 0 : _a7.call(h, pos(e), e);
  }, { passive: false });
  el2.addEventListener("contextmenu", (e) => e.preventDefault());
}

// js/karten.js
var ESRI = "https://server.arcgisonline.com/ArcGIS/rest/services";
var BASES = {
  hybrid: {
    name: "Satellit + Straßen",
    layers: [
      { url: ESRI + "/World_Imagery/MapServer/tile/{z}/{y}/{x}", maxNativeZoom: 19, cors: true, attr: "Luftbild © Esri, Maxar, Earthstar Geographics" },
      { url: ESRI + "/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}", maxNativeZoom: 18, cors: true, attr: "" },
      { url: ESRI + "/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}", maxNativeZoom: 18, cors: true, attr: "" }
    ]
  },
  sat: { name: "Satellit", layers: [{ url: ESRI + "/World_Imagery/MapServer/tile/{z}/{y}/{x}", maxNativeZoom: 19, cors: true, attr: "Luftbild © Esri, Maxar, Earthstar Geographics" }] },
  osm: { name: "Straßenkarte (OSM)", layers: [{ url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png", maxNativeZoom: 19, cors: true, attr: "© OpenStreetMap-Mitwirkende" }] },
  none: { name: "Ohne Kartenhintergrund", layers: [] },
  basemap: { name: "basemap.de (amtlich)", layers: [{ url: "https://sgx.geodatenzentrum.de/wmts_basemapde/tile/1.0.0/de_basemapde_web_raster_farbe/default/GLOBAL_WEBMERCATOR/{z}/{y}/{x}.png", maxNativeZoom: 18, cors: false, attr: "© basemap.de / BKG" }] }
};

// js/planort.js
function distM(a, b) {
  const R3 = 6371e3, r = Math.PI / 180, dLat = (b[0] - a[0]) * r, dLng = (b[1] - a[1]) * r;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R3 * Math.asin(Math.sqrt(x));
}
var HIER_M = 40;
var FERN_M = 2e3;
var norm = (s) => String(s || "").normalize("NFC").toLowerCase().replace(/ß/g, "ss").replace(/strasse\b|str\.?(?=\s|\d|$)/g, "str").replace(/[^a-z0-9äöü]+/g, "");
function parseAddr(a) {
  const [str, ...rest] = String(a || "").split(",");
  const m = str.match(/^(.*?\D)\s*(\d+)(?:\s*([a-z])\b)?(?:\s*[-–/]\s*(\d+)(?:\s*[a-z]\b)?)?/i);
  if (!m || !norm(m[1])) return null;
  const von = +m[2], bis = m[4] ? +m[4] : von;
  return { str: norm(m[1]), von, bis: bis > von ? bis : von, zus: (m[3] || "").toLowerCase(), ort: norm(rest.join(" ").replace(/\([^)]*\)|\d{5}/g, " ")) };
}
function sameAddr(a, b) {
  if (!a || !b || a.str !== b.str) return false;
  if (a.von === a.bis && b.von === b.bis) return a.von === b.von && a.zus === b.zus;
  if (a.von > b.bis || b.von > a.bis) return false;
  const seite = (x) => (x.bis - x.von) % 2 ? -1 : x.von % 2, sa = seite(a), sb4 = seite(b);
  return sa < 0 || sb4 < 0 || sa === sb4;
}
var andererOrt = (a, b) => a.ort && b.ort && !a.ort.includes(b.ort) && !b.ort.includes(a.ort);
function planForEinsatz(plans2, e) {
  var _a7;
  if (!e) return null;
  const al = e.alarm || {}, adr = [al.strasse && `${al.strasse}, ${al.ort || ""}`, e.ort].map(parseAddr).filter(Boolean);
  const weit = (p) => e.ziel && p.ll ? distM(e.ziel, p.ll) : null;
  const list = plans2.map((p) => ({ p, a: parseAddr(p.adresse), d: weit(p) }));
  const hit = list.filter((x) => adr.some((a) => sameAddr(a, x.a) && !(x.d > FERN_M && andererOrt(a, x.a)))).sort((x, y) => {
    var _a8, _b2;
    return ((_a8 = x.d) != null ? _a8 : 1e9) - ((_b2 = y.d) != null ? _b2 : 1e9);
  })[0];
  if (hit) return hit.p;
  return ((_a7 = list.filter((x) => x.d != null && x.d <= HIER_M && !(adr.length && x.a)).sort((x, y) => x.d - y.d)[0]) == null ? void 0 : _a7.p) || null;
}
var NR = "([A-ZÄÖÜ]{1,3})[ _]?(\\d{1,3})\\s?-\\s?(\\d{1,4})(?!\\d)";
function splitNr(name) {
  const s = String(name || ""), m = s.match(new RegExp(`\\(\\s*${NR}\\s*\\)`)) || s.match(new RegExp(`^\\s*${NR}(?=\\s|_|$)`));
  if (!m) return { nr: "", name: s };
  return { nr: `${m[1]} ${m[2]}-${m[3]}`, name: s.replace(m[0], " ").replace(/\s+/g, " ").replace(/^[\s_,:–-]+|[\s_,:–-]+$/g, "") || s };
}
function fillNr(p) {
  if (p.nr !== void 0) return p;
  const n = splitNr(p.name);
  p.nr = n.nr || splitNr(p.fname).nr;
  if (n.nr) p.name = n.name;
  return p;
}

// js/icons.js
var i = (d, extra = "") => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${extra}>${d}</svg>`;
var ICON = {
  hand: i('<path d="M18 11V6a2 2 0 0 0-4 0v5M14 10V4a2 2 0 0 0-4 0v6M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.9-6-2.4l-3.6-3.6a2 2 0 0 1 2.8-2.8L7 15"/>'),
  symbol: i('<rect x="3" y="6" width="18" height="11" rx="1"/><circle cx="7.5" cy="19.5" r="1.5"/><circle cx="16.5" cy="19.5" r="1.5"/>'),
  arrow: i('<path d="M4 20 C8 12 12 10 19 6"/><path d="M13 5 L20 5.5 L17 12"/>'),
  line: i('<path d="M3 18 C7 10 11 16 15 9 S20 6 21 5"/>'),
  barrier: i('<path d="M3 12h3M9 12h3M15 12h3M21 12h0"/><path d="M5 8v8M19 8v8"/>', 'stroke-width="2.4"'),
  area: i('<path d="M5 7 L13 4 L20 9 L18 18 L8 20 L4 13 Z" fill="currentColor" fill-opacity=".2"/>'),
  free: i('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>'),
  room: i('<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M3 12h7M14 4v6"/><text x="15.5" y="18.5" font-size="7" font-weight="700" stroke="none" fill="currentColor" text-anchor="middle">1</text>'),
  compass: i('<circle cx="12" cy="12" r="9"/><path d="M12 4l3 8h-6z" fill="currentColor"/><path d="M12 20l-3-8h6z"/>'),
  text: i('<path d="M5 6V4h14v2M12 4v16M9 20h6"/>'),
  undo: i('<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>'),
  redo: i('<path d="m15 14 5-5-5-5"/><path d="M20 9H9a5 5 0 0 0 0 10h3"/>'),
  share: i('<path d="M12 3v13M7 8l5-5 5 5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>'),
  more: i('<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>'),
  layers: i('<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/>'),
  park: i('<rect x="2" y="11" width="13" height="7" rx="1"/><circle cx="5.5" cy="19.5" r="1.3"/><circle cx="11.5" cy="19.5" r="1.3"/><path d="M19 13s-3.5-3.6-3.5-6.3a3.5 3.5 0 0 1 7 0C22.5 9.4 19 13 19 13z"/><circle cx="19" cy="6.7" r="1.1"/>'),
  nav: i('<path d="M3 11l18-8-8 18-2-8z"/>'),
  locate: i('<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>'),
  search: i('<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>'),
  list: i('<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>'),
  back: i('<path d="m15 18-6-6 6-6"/>'),
  sketch: i('<path d="M3 17c3-6 5 2 8-4s4 3 7-3 3 0 3 0"/>'),
  wall: i('<rect x="3" y="4" width="18" height="16"/><path d="M3 12h9v8"/>', 'stroke-width="2.6"'),
  door: i('<path d="M4 20h16M6 20V6M6 6a14 14 0 0 1 14 14" /><path d="M6 6 L6 20" stroke-width="3"/>'),
  window: i('<path d="M3 10h18M3 14h18M3 10v4M21 10v4M12 10v4"/>'),
  stairs: i('<rect x="4" y="3" width="16" height="18"/><path d="M4 7h16M4 11h16M4 15h16M12 19V5"/><path d="m9 8 3-3 3 3"/>'),
  eraser: i('<path d="m7 21-4.3-4.3a1 1 0 0 1 0-1.4l10-10a1 1 0 0 1 1.4 0l5.6 5.6a1 1 0 0 1 0 1.4L13 19"/><path d="M22 21H7M5 11l9 9"/>'),
  magic: i('<path d="m15 4 1 2 2 1-2 1-1 2-1-2-2-1 2-1Z"/><path d="m3 21 12-12"/><path d="M19 13l.7 1.3L21 15l-1.3.7L19 17l-.7-1.3L17 15l1.3-.7Z"/>'),
  fit: i('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
  pdf: i('<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9Z"/><path d="M14 3v6h6M12 18v-6M9.5 14.5 12 12l2.5 2.5"/>'),
  ruler: i('<path d="M3 17 17 3l4 4L7 21Z"/><path d="m7 13 2 2M10 10l2 2M13 7l2 2"/>'),
  ghost: i('<rect x="3" y="3" width="13" height="13" stroke-dasharray="2 2"/><rect x="8" y="8" width="13" height="13"/>'),
  rec: i('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2"/><path d="M9 2h6"/>'),
  play: i('<path d="M7 4v16l13-8Z" fill="currentColor"/>'),
  pause: i('<path d="M7 4h4v16H7zM14 4h4v16h-4z" fill="currentColor"/>'),
  plus: i('<path d="M12 5v14M5 12h14"/>'),
  trash: i('<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>'),
  copy: i('<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>')
};

// js/plannotizen.js
init_state();
var roomNow = () => {
  var _a7, _b2;
  return ((_b2 = (_a7 = prefs.unitActive) == null ? void 0 : _a7.a) == null ? void 0 : _b2.room) || null;
};
var read = (id) => {
  try {
    return JSON.parse(localStorage.getItem(NOTES + id)) || null;
  } catch (e) {
    return null;
  }
};
var notesEinsatz = () => S.e && !S.e.closed && !S.view ? S.e.id : null;
var loadNotes = (eid2, plan) => {
  var _a7, _b2;
  return eid2 && ((_b2 = (_a7 = read(eid2)) == null ? void 0 : _a7.plans) == null ? void 0 : _b2[plan]) || {};
};
function saveNotes(eid2, plan, pages) {
  var _a7;
  if (!eid2 || notesEinsatz() !== eid2) return true;
  const d = read(eid2) || { plans: {} }, room4 = (_a7 = S.e.sync) == null ? void 0 : _a7.room;
  d.room = room4 && room4 === roomNow() ? room4 : null;
  const full = Object.entries(pages).filter(([, s]) => s.length);
  if (full.length) d.plans[plan] = Object.fromEntries(full);
  else delete d.plans[plan];
  try {
    if (Object.keys(d.plans).length) localStorage.setItem(NOTES + eid2, JSON.stringify(d));
    else localStorage.removeItem(NOTES + eid2);
    return true;
  } catch (e) {
    return false;
  }
}
function sweepNotes() {
  var _a7;
  for (const k of Object.keys(localStorage)) {
    if (!k.startsWith(NOTES)) continue;
    const room4 = (_a7 = read(k.slice(NOTES.length))) == null ? void 0 : _a7.room;
    if (room4 && room4 !== roomNow()) localStorage.removeItem(k);
  }
}
function strokePath(p) {
  if (p.length < 2) return `M${p[0]}l.00001 0`;
  let d = `M${p[0]}`;
  for (let i2 = 1; i2 < p.length - 1; i2++) d += `Q${p[i2]} ${(p[i2][0] + p[i2 + 1][0]) / 2},${(p[i2][1] + p[i2 + 1][1]) / 2}`;
  return d + `L${p[p.length - 1]}`;
}
function hitsStroke(s, q, r) {
  const R3 = r + s.w / 2;
  return s.p.some((b, i2) => {
    const a = s.p[i2 - 1] || b, dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy;
    const t = l ? Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / l)) : 0;
    return Math.hypot(q[0] - a[0] - t * dx, q[1] - a[1] - t * dy) <= R3;
  });
}

// js/plaene.js
var DB = "lagekarte-plaene";
var ST = "plans";
var NEAR_M = 300;
var dbp = null;
var cache2 = null;
var changed = () => window.dispatchEvent(new CustomEvent("lk:plans"));
function db2() {
  return dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(ST, { keyPath: "id" });
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  }));
}
async function tx(mode, fn) {
  const d = await db2();
  return new Promise((res, rej) => {
    const t = d.transaction(ST, mode), req = fn(t.objectStore(ST));
    t.oncomplete = () => res(req == null ? void 0 : req.result);
    t.onerror = t.onabort = () => rej(t.error || new Error("Speichern auf dem Gerät fehlgeschlagen (Speicher voll?)"));
  });
}
async function loadPlans() {
  try {
    cache2 = await tx("readonly", (s) => s.getAll()) || [];
    for (const p of cache2) {
      p.name = cleanText(p.name) || p.name;
      if (p.adresse) p.adresse = cleanText(p.adresse);
      fillNr(p);
    }
    cache2.sort((a, b) => !a.nr - !b.nr || a.nr.localeCompare(b.nr, "de", { numeric: true }) || a.name.localeCompare(b.name, "de"));
  } catch (e) {
    cache2 = [];
  }
  const gone2 = cache2.filter((p) => p.cloud && p.unit !== unitId());
  if (gone2.length) {
    for (const p of gone2) await dropLocal(p.id);
    cache2 = cache2.filter((p) => !gone2.includes(p));
  }
  changed();
  return cache2;
}
var plans = () => cache2 || [];
async function putPlan(rec) {
  if (rec.file) rec = { ...rec, file: new Blob([await rec.file.arrayBuffer()], { type: rec.file.type || "application/pdf" }) };
  await tx("readwrite", (s) => s.put(rec));
}
async function savePlan(p) {
  await putPlan(p);
  docs.delete(p.id);
  await loadPlans();
}
async function deletePlan(id) {
  await tx("readwrite", (s) => s.delete(id));
  await loadPlans();
}
async function dropLocal(id) {
  try {
    await tx("readwrite", (s) => s.delete(id));
  } catch (e) {
  }
  docs.delete(id);
}
loadPlans();
var BUCKET = "lk-plans";
var LOCAL_ONLY = ["file", "cloud", "unit", "pending", "u", "synced"];
var unitId = () => {
  var _a7;
  return ((_a7 = prefs.unit) == null ? void 0 : _a7.id) || null;
};
var cloudOn = () => {
  var _a7;
  return !!(unitId() && configured() && ((_a7 = prefs.unit) == null ? void 0 : _a7.ek));
};
var rights = () => {
  var _a7;
  return ((_a7 = prefs.planRights) == null ? void 0 : _a7.unit) === unitId() && prefs.planRights || { edit: false, all: false };
};
var manage = false;
var canEdit = () => manage && (!cloudOn() || !!rights().edit);
var planSyncInfo = () => {
  var _a7;
  return { on: cloudOn(), ...rights(), at: ((_a7 = prefs.planSyncAt) == null ? void 0 : _a7.unit) === unitId() ? prefs.planSyncAt.t : 0, busy: !!syncing, err: syncErr };
};
var path = (id) => `${unitId()}/${id}`;
var metaOf = (p) => {
  const m = {};
  for (const k in p) if (!LOCAL_ONLY.includes(k)) m[k] = p[k];
  return m;
};
var syncing = null;
var syncErr = "";
var again = false;
var planErr = {};
var errText = (err) => !err ? "Unbekannter Fehler (keine Meldung vom Gerät)" : typeof err === "string" ? err : String(err.message || "").trim() ? (err.name && err.name !== "Error" && !String(err.message).includes(err.name) ? err.name + ": " : "") + err.message : err.name ? err.name : "Unbekannter Fehler";
function syncPlans() {
  if (syncing) {
    again = true;
    return syncing;
  }
  syncing = doSync().catch((err) => {
    syncErr = errText(err);
  }).finally(() => {
    syncing = null;
    changed();
    if (again) {
      again = false;
      syncPlans();
    }
  });
  changed();
  return syncing;
}
async function doSync() {
  var _a7, _b2;
  if (!cloudOn() || navigator.onLine === false) return;
  const sb4 = await api(), unit3 = unitId();
  const { data: r, error: e0 } = await sb4.rpc("lk_plan_rights", { p_unit: unit3 });
  if (e0) {
    syncErr = /lk_plan|does not exist|could not find/i.test(e0.message) ? "Das SQL der App ist noch nicht aktuell (Feuerwehrpläne)" : e0.message;
    return;
  }
  if (!(r == null ? void 0 : r.ok)) return;
  prefs.planRights = { unit: unit3, edit: !!r.edit, all: !!r.all };
  savePrefs();
  if (r.edit) await pushPending(sb4);
  const { data: rows, error } = await sb4.from("lk_plans").select("id,u,deleted").eq("unit", unit3);
  if (error) {
    syncErr = errText(error);
    return;
  }
  const local = new Map(plans().map((p) => [p.id, p])), seen2 = /* @__PURE__ */ new Set();
  let n = 0;
  for (const row of rows) {
    seen2.add(row.id);
    const l = local.get(row.id);
    if (row.deleted) {
      if (l == null ? void 0 : l.cloud) {
        await dropLocal(row.id);
        n++;
      }
      continue;
    }
    if (l == null ? void 0 : l.pending) continue;
    if ((l == null ? void 0 : l.cloud) && l.unit === unit3 && l.u >= row.u) continue;
    await fetchPlan(sb4, row.id, l);
    n++;
  }
  for (const l of local.values()) if (l.cloud && !l.pending && !seen2.has(l.id)) {
    await dropLocal(l.id);
    n++;
  }
  syncErr = "";
  prefs.planSyncAt = { unit: unit3, t: Date.now() };
  savePrefs();
  if (n) {
    await loadPlans();
    if (r.all) (_b2 = (_a7 = navigator.storage) == null ? void 0 : _a7.persist) == null ? void 0 : _b2.call(_a7).catch(() => {
    });
  }
}
async function fetchPlan(sb4, id, old) {
  var _a7;
  const { data, error } = await sb4.from("lk_plans").select("meta,u").eq("unit", unitId()).eq("id", id);
  if (error || !((_a7 = data == null ? void 0 : data[0]) == null ? void 0 : _a7.meta)) return;
  const meta = await open(data[0].meta);
  let file = (old == null ? void 0 : old.cloud) && old.fv === meta.fv ? old.file : null;
  if (!file) {
    const { data: blob, error: e2 } = await sb4.storage.from(BUCKET).download(path(id));
    if (e2 || !blob) throw new Error(`Plan „${meta.name}“ konnte nicht geladen werden`);
    file = new Blob([await openBytes(new Uint8Array(await blob.arrayBuffer()))], { type: meta.type || "application/pdf" });
  }
  await putPlan({ ...meta, id, file, cloud: true, unit: unitId(), u: data[0].u });
  docs.delete(id);
}
async function pushPending(sb4) {
  const dels = (prefs.planDel || []).filter((d) => d.unit === unitId());
  for (const d of dels) {
    const { error } = await sb4.from("lk_plans").upsert([{ unit: d.unit, id: d.id, meta: null, size: 0, u: Date.now(), deleted: true, by_name: who() }]);
    if (error) throw new Error("Löschen fehlgeschlagen: " + error.message);
    await sb4.storage.from(BUCKET).remove([`${d.unit}/${d.id}`]).catch(() => {
    });
    prefs.planDel = (prefs.planDel || []).filter((x) => x.id !== d.id);
    savePrefs();
  }
  const up = plans().filter((x) => x.pending && x.pending !== "hold");
  const bad = [];
  for (const p of up) {
    try {
      await upload(sb4, p);
      delete planErr[p.id];
    } catch (err) {
      planErr[p.id] = errText(err);
      bad.push(`„${p.name}“: ${planErr[p.id]}`);
    }
  }
  if (up.length) await loadPlans();
  if (bad.length) throw new Error(`Upload fehlgeschlagen – ${bad.join("; ")}`);
}
var who = () => {
  var _a7;
  return ((_a7 = prefs.unit) == null ? void 0 : _a7.accName) || prefs.devName || "";
};
async function upload(sb4, p) {
  var _a7;
  const u = Date.now();
  if (p.pending === "all" || !p.fv) {
    p.fv = u;
    const enc3 = await sealBytes(new Uint8Array(await p.file.arrayBuffer()));
    const { error: error2 } = await sb4.storage.from(BUCKET).upload(path(p.id), new Blob([enc3], { type: "application/octet-stream" }), { upsert: true, contentType: "application/octet-stream", cacheControl: "0" });
    if (error2) throw new Error(`Plan „${p.name}“ konnte nicht hochgeladen werden: ${error2.message}`);
  }
  const meta = await seal({ ...metaOf(p), type: ((_a7 = p.file) == null ? void 0 : _a7.type) || "application/pdf", by: who() });
  const row = { unit: unitId(), id: p.id, meta, size: p.size || 0, u, deleted: false, by_name: who() };
  const { error } = await sb4.from("lk_plans").upsert([row]);
  if (error) throw new Error(`Plan „${p.name}“ konnte nicht gespeichert werden: ${error.message}`);
  const rec = { ...p, cloud: true, unit: unitId(), u };
  delete rec.pending;
  await putPlan(rec);
}
async function savePlanShared(p, what) {
  if (cloudOn() && p.pending === "hold") {
    p.pending = "all";
    p.unit = unitId();
  } else if (cloudOn() && rights().edit) {
    p.pending = p.pending === "all" ? "all" : what;
    p.unit = unitId();
  }
  await savePlan(p);
  if (p.pending) syncPlans().then(() => {
    if (syncErr) toast(syncErr + " – wird später erneut versucht", 5e3);
  });
}
async function deletePlanShared(p) {
  if (p.cloud && p.unit === unitId()) {
    prefs.planDel = [...prefs.planDel || [], { unit: p.unit, id: p.id }];
    savePrefs();
  }
  await deletePlan(p.id);
  if (p.cloud) syncPlans().then(() => {
    if (syncErr) toast(syncErr + " – Löschen wird später erneut versucht", 5e3);
  });
}
async function uploadLocal() {
  const list = plans().filter((p) => !p.cloud && (!p.pending || p.pending === "hold"));
  for (const p of list) {
    p.pending = "all";
    p.unit = unitId();
    await putPlan(p);
  }
  await loadPlans();
  toast(`${list.length} ${list.length === 1 ? "Plan wird" : "Pläne werden"} hochgeladen…`, 3e3);
  await syncPlans();
  toast(syncErr ? syncErr : "Pläne sind jetzt auf allen Geräten der Einheit", 5e3);
}
window.addEventListener("lk:unitok", () => syncPlans());
window.addEventListener("online", () => syncPlans());
window.addEventListener("lk:unitlost", async () => {
  const list = plans().filter((p) => p.cloud || p.pending);
  for (const p of list) await dropLocal(p.id);
  if (list.length) await loadPlans();
});
window.addEventListener("lk:unit", async () => {
  var _a7;
  if (((_a7 = prefs.unitActive) == null ? void 0 : _a7.a) || rights().all) return;
  const list = plans().filter((p) => p.cloud);
  for (const p of list) await dropLocal(p.id);
  if (list.length) await loadPlans();
  syncPlans();
});
var shareKey = "";
var shareT = null;
function shareSoon() {
  clearTimeout(shareT);
  shareT = setTimeout(share, 2e3);
}
async function share() {
  var _a7, _b2;
  const e = S.e, a = (_a7 = prefs.unitActive) == null ? void 0 : _a7.a;
  if (!e || !cloudOn() || !rights().all || !a || ((_b2 = e.sync) == null ? void 0 : _b2.room) !== a.room) return;
  const ids = [objPlan(e), gasPlanFor(e)].filter((x) => x == null ? void 0 : x.cloud).map((x) => x.id);
  if (!ids.length) return;
  const key3 = a.room + "|" + ids.join(",");
  if (key3 === shareKey) return;
  shareKey = key3;
  try {
    const { error } = await (await api()).rpc("lk_plan_share_set", { p_unit: unitId(), p_ids: ids });
    if (error) shareKey = "";
  } catch (e2) {
    shareKey = "";
  }
}
onChange(shareSoon);
window.addEventListener("lk:plans", shareSoon);
window.addEventListener("lk:unit", shareSoon);
window.addEventListener("lk:unit", sweepNotes);
function einsatzPos(e = S.e) {
  if (e == null ? void 0 : e.ziel) return e.ziel;
  const m = e == null ? void 0 : e.map;
  if (!m) return null;
  if (m.center) return m.center;
  if (m.image) {
    const b = m.image.bounds;
    return [(b[0][0] + b[1][0]) / 2, (b[0][1] + b[1][1]) / 2];
  }
  return null;
}
function nearPlans(e = S.e, r = NEAR_M) {
  const at3 = einsatzPos(e);
  if (!at3) return [];
  return plans().filter((p) => p.ll && !isGas(p) && distM(at3, p.ll) <= r).sort((a, b) => distM(at3, a.ll) - distM(at3, b.ll));
}
var pdfjs = null;
async function lib3() {
  if (!pdfjs) {
    pdfjs = await import("../vendor/pdfjs/pdf.min.mjs");
    pdfjs.GlobalWorkerOptions.workerSrc = new URL("../vendor/pdfjs/pdf.worker.min.mjs", import.meta.url).href;
  }
  return pdfjs;
}
var docs = /* @__PURE__ */ new Map();
async function openDoc(p) {
  if (docs.has(p.id)) return docs.get(p.id);
  const d = (await lib3()).getDocument({ data: new Uint8Array(await p.file.arrayBuffer()), isEvalSupported: false }).promise;
  docs.set(p.id, d);
  return d;
}
async function blobImage(blob) {
  const url = URL.createObjectURL(blob);
  try {
    return await new Promise((res, rej) => {
      const i2 = new Image();
      i2.onload = () => res(i2);
      i2.onerror = rej;
      i2.src = url;
    });
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1e3);
  }
}
async function renderPage(p, n, maxPx) {
  const cv = document.createElement("canvas");
  if (p.kind === "pdf") {
    const page = await (await openDoc(p)).getPage(n);
    const v0 = page.getViewport({ scale: 1 }), vp = page.getViewport({ scale: maxPx / Math.max(v0.width, v0.height) });
    cv.width = Math.round(vp.width);
    cv.height = Math.round(vp.height);
    const ctx3 = cv.getContext("2d");
    ctx3.fillStyle = "#fff";
    ctx3.fillRect(0, 0, cv.width, cv.height);
    await page.render({ canvasContext: ctx3, viewport: vp }).promise;
  } else {
    const img = await blobImage(p.file), k = Math.min(1, maxPx / Math.max(img.width, img.height));
    cv.width = Math.round(img.width * k);
    cv.height = Math.round(img.height * k);
    cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
  }
  return cv;
}
async function pageToFloor(p, pg, info) {
  let wPt, hPt, m = null, c;
  if (p.kind === "pdf") {
    const page = await (await openDoc(p)).getPage(pg), vp = page.getViewport({ scale: 1 });
    const txt2 = (await page.getTextContent()).items.map((i2) => i2.str).join(" ");
    m = txt2.match(/(?:M|Maßstab|Massstab)\.?\s*1\s*:\s*(\d{2,4})/i) || txt2.match(/\b1\s*:\s*(50|100|200|250|500|1000)\b/);
    [wPt, hPt] = [vp.width, vp.height];
    c = await renderPage(p, pg, 2e3);
  } else {
    c = await renderPage(p, 1, 2e3);
    const k = 842 / Math.max(c.width, c.height);
    [wPt, hPt] = [c.width * k, c.height * k];
  }
  window.dispatchEvent(new CustomEvent("lk:floorbg", { detail: { src: c.toDataURL("image/jpeg", 0.72), wPt, hPt, page: pg, scale: m ? +m[1] : null, ...info } }));
}
function pickForFloor() {
  const inp = document.createElement("input");
  inp.type = "file";
  inp.accept = "application/pdf,.pdf,image/*";
  inp.onchange = () => {
    if (inp.files[0]) fileToFloor(inp.files[0]);
  };
  inp.click();
}
async function fileToFloor(f) {
  var _a7, _b2;
  const kind = f.type === "application/pdf" || /\.pdf$/i.test(f.name) ? "pdf" : f.type.startsWith("image/") ? "img" : null;
  if (!kind) return toast(`${f.name}: nur PDF oder Bild möglich`, 3500);
  const eid2 = (_a7 = S.e) == null ? void 0 : _a7.id, p = { id: "datei-" + uid(), kind, file: f }, name = f.name.replace(/\.[^.]+$/, "").replace(/_+/g, " ");
  const done2 = async () => {
    var _a8;
    const d = docs.get(p.id);
    docs.delete(p.id);
    try {
      (_a8 = await d) == null ? void 0 : _a8.destroy();
    } catch (e) {
    }
  };
  const lay = async (pg) => {
    var _a8;
    try {
      if (((_a8 = S.e) == null ? void 0 : _a8.id) === eid2) await pageToFloor(p, pg, { name: pages > 1 ? `${name} – Seite ${pg}` : name, sheet: name });
    } catch (e) {
      toast("Seite konnte nicht übernommen werden", 4e3);
    }
    done2();
  };
  let pages = 1;
  toast("Datei wird gelesen…");
  try {
    if (kind === "pdf") pages = (await openDoc(p)).numPages;
  } catch (err) {
    done2();
    return toast((err == null ? void 0 : err.name) === "PasswordException" ? "Das PDF ist mit einem Passwort geschützt und kann nicht gelesen werden" : `${f.name} konnte nicht gelesen werden`, 4500);
  }
  if (((_b2 = S.e) == null ? void 0 : _b2.id) !== eid2) return done2();
  if (pages === 1) return lay(1);
  let picked = false, open2 = true;
  const body = document.createElement("div");
  body.className = "pdf-pages";
  body.innerHTML = Array.from({ length: pages }, (_, i2) => `<button type="button" data-pg="${i2 + 1}"><span class="pp-img"></span><b>Seite ${i2 + 1}</b></button>`).join("");
  const sh = sheet({ title: "Welche Seite?", body, wide: true });
  sh.onClose = () => {
    open2 = false;
    if (!picked) done2();
  };
  body.addEventListener("click", (e) => {
    const b = e.target.closest("[data-pg]");
    if (!b || picked) return;
    picked = true;
    sh.close();
    lay(+b.dataset.pg);
  });
  for (let i2 = 1; i2 <= pages && open2; i2++) {
    try {
      const c = await renderPage(p, i2, 360);
      if (open2) body.querySelector(`[data-pg="${i2}"] .pp-img`).append(c);
    } catch (e) {
    }
  }
}
var PAGE_KINDS = [
  [/objektinformation|allgemeine gebäudedaten/i, "Objektinformation"],
  [/planersteller|tragende bauteile/i, "Objektinformation 2"],
  [/übersichtsplan/i, "Übersichtsplan"],
  [/geschossplan/i, "Geschossplan"],
  [/wasserplan/i, "Wasserplan"],
  [/umgebungsplan/i, "Umgebungsplan"],
  [/sonderplan|detailplan/i, "Sonderplan"]
];
var FLOOR_RX = /(kellergeschoss|untergeschoss|erdgeschoss|obergeschoss|dachgeschoss|\b[0-9]\.\s?OG\b|\bEG\b|\bKG\b|\bUG\b|\bDG\b)/i;
var floorOf = (t) => {
  var _a7, _b2;
  return ((_a7 = String(t || "").match(/Geschossplan (.+)/)) == null ? void 0 : _a7[1]) || ((_b2 = String(t || "").match(FLOOR_RX)) == null ? void 0 : _b2[0]) || "";
};
var UML = { a: "ä", o: "ö", u: "ü", A: "Ä", O: "Ö", U: "Ü" };
var cleanText = (s) => String(s || "").normalize("NFC").replace(/([aouAOU])\s?[\u00A8\u0308]/g, (_, v) => UML[v]).replace(/[\u00A8]\s?([aouAOU])/g, (_, v) => UML[v]).replace(/\u00DF\s+(?=e\b|en\b)/g, "ß").replace(/[\u00A0\s]+/g, " ").replace(/^[\s:;,.\-–]+/, "").replace(/\s*,\s*:\s*/g, ", ").trim();
function mergeItems(raw) {
  const its = raw.filter((i2) => i2.str.trim()).map((i2) => ({ x: i2.transform[4], y: i2.transform[5], w: i2.width || 0, h: Math.abs(i2.transform[3]) || i2.height || 10, s: i2.str })).sort((a, b) => b.y - a.y || a.x - b.x);
  const out = [];
  for (const i2 of its) {
    const prev2 = out[out.length - 1];
    if (prev2 && Math.abs(prev2.y - i2.y) <= 1.5 && i2.x >= prev2.x && i2.x - (prev2.x + prev2.w) < Math.max(0.8, prev2.h * 0.12)) {
      prev2.s += i2.s;
      prev2.w = i2.x + i2.w - prev2.x;
    } else out.push({ ...i2 });
  }
  return out.map((i2) => ({ x: i2.x, y: i2.y, s: cleanText(i2.s.replace(/\s+/g, " ")) || i2.s.trim() })).filter((i2) => i2.s);
}
async function extractMeta(p) {
  const out = { titles: [], fields: {} };
  if (p.kind !== "pdf") return out;
  const doc = await openDoc(p);
  for (let n = 1; n <= doc.numPages; n++) {
    const items2 = mergeItems((await (await doc.getPage(n)).getTextContent()).items);
    const text = items2.map((i2) => i2.s).join(" ");
    let title = (PAGE_KINDS.find(([rx]) => rx.test(text)) || [null, "Seite " + n])[1];
    if (title === "Geschossplan") {
      const f2 = text.match(FLOOR_RX);
      if (f2) title = "Geschossplan " + f2[1];
    }
    out.titles.push(title);
    const val = (rx) => {
      const l = items2.find((i2) => rx.test(i2.s));
      if (!l) return "";
      const row = items2.filter((i2) => i2 !== l && Math.abs(i2.y - l.y) <= 3 && i2.x > l.x + 30).sort((a, b) => a.x - b.x);
      const inl = l.s.includes(":") ? l.s.slice(l.s.indexOf(":") + 1) : "";
      return cleanText([inl, ...row.map((i2) => i2.s)].join(" "));
    };
    const f = out.fields;
    f.nr || (f.nr = val(/^Gebäude-?Nr/i));
    f.name || (f.name = val(/^Bezeichnung/i));
    f.str || (f.str = val(/^Straße/i));
    f.ort || (f.ort = val(/^Postleitzahl/i));
    f.bma || (f.bma = val(/^Brandmeldeanlage-?Nr/i));
    f.bmz || (f.bmz = val(/^Lage Brandmeldezentrale/i));
    f.nutzung || (f.nutzung = val(/^Nutzung/i) || ((l) => l ? items2.filter((i2) => i2.y < l.y - 4 && i2.y > l.y - 20).map((i2) => i2.s).join(" ") : "")(items2.find((i2) => /^Nutzung:?$/i.test(i2.s))));
    f.fsd || (f.fsd = val(/schlüsseldepot|^FSD/i));
    f.gefahr || (f.gefahr = val(/^Gefahrenstoffe|^Gefahrstoffe/i));
    if (!f.kontakt) {
      const h = items2.find((i2) => /^Ansprechpartner$/i.test(i2.s));
      if (h) f.kontakt = items2.filter((i2) => i2.y < h.y - 4 && i2.y > h.y - 24).sort((a, b) => a.x - b.x).map((i2) => i2.s).join(" · ");
    }
  }
  return out;
}
async function addFiles(files) {
  let n = 0;
  for (const f of files) {
    const kind = f.type === "application/pdf" || /\.pdf$/i.test(f.name) ? "pdf" : f.type.startsWith("image/") ? "img" : null;
    if (!kind) {
      toast(`${f.name}: nur PDF oder Bild möglich`, 3500);
      continue;
    }
    try {
      const p = { id: uid(), t: Date.now(), name: f.name.replace(/\.[^.]+$/, "").replace(/[_]+/g, " "), kind, file: f, fname: f.name, size: f.size, info: {} };
      p.pages = kind === "pdf" ? (await openDoc(p)).numPages : 1;
      p.thumb = (await renderPage(p, 1, 360)).toDataURL("image/jpeg", 0.75);
      try {
        const m = await extractMeta(p), f2 = m.fields;
        p.titles = m.titles;
        const ov = m.titles.findIndex((t) => t === "Übersichtsplan");
        if (ov >= 0) {
          p.overview = ov + 1;
          p.thumb = (await renderPage(p, ov + 1, 360)).toDataURL("image/jpeg", 0.75);
        }
        if (f2.name) p.name = f2.name + (f2.nr ? ` (${f2.nr})` : "");
        if (f2.str) p.adresse = [f2.str, f2.ort].filter(Boolean).join(", ");
        p.info = {
          bma: [f2.bma, f2.bmz && "BMZ: " + f2.bmz].filter(Boolean).join(" · "),
          fsd: f2.fsd || "",
          zufahrt: "",
          kontakt: f2.kontakt || "",
          notiz: [f2.nutzung, f2.gefahr && "Gefahrstoffe: " + f2.gefahr].filter(Boolean).join(" · ")
        };
        if (p.adresse && navigator.onLine !== false) p.ll = await geocode(p.adresse).catch(() => null);
      } catch (e) {
      }
      p.file = new Blob([await f.arrayBuffer()], { type: kind === "pdf" ? "application/pdf" : f.type });
      docs.delete(p.id);
      if (cloudOn()) {
        p.pending = "all";
        p.unit = unitId();
      }
      await savePlan(p);
      n++;
    } catch (err) {
      toast(`${f.name} konnte nicht gelesen werden`, 4e3);
    }
  }
  if (!n) return;
  toast(`${n} ${n === 1 ? "Plan" : "Pläne"} hinzugefügt – Objektdaten bitte kurz prüfen${cloudOn() ? ". Wird für alle Geräte der Einheit hochgeladen." : ""}`, 4e3);
  if (cloudOn()) syncPlans();
}
async function geocode(q) {
  const r = await (await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=de&accept-language=de&q=${encodeURIComponent(q)}`)).json();
  return r.length ? [+(+r[0].lat).toFixed(6), +(+r[0].lon).toFixed(6)] : null;
}
var libSheet = null;
var STALE_MS = 7 * 864e5;
var planStale = () => {
  const i2 = planSyncInfo();
  return i2.on && plans().some((p) => p.cloud) && (!i2.at || Date.now() - i2.at > STALE_MS);
};
function syncLine() {
  const i2 = planSyncInfo();
  if (!i2.on) return "";
  const local = plans().filter((p) => !p.cloud && (!p.pending || p.pending === "hold")).length, wait = plans().filter((p) => p.pending && p.pending !== "hold").length + (prefs.planDel || []).filter((d) => d.unit === unitId()).length;
  const st = i2.busy ? "Wird abgeglichen…" : i2.at ? `Zuletzt abgeglichen: ${fmtDateTime(i2.at)}` : "Noch nicht abgeglichen";
  const mode = i2.all ? "Alle Pläne der Einheit liegen offline auf diesem Gerät." : "Dieses Gerät bekommt nur den Plan des laufenden Einsatzes (wird nach Einsatzende gelöscht).";
  return `<div class="plan-sync ${planStale() || i2.err ? "warn" : ""}"><div><b>Zentral für die Einheit</b> · ${mode}<br><small>${esc(st)}${wait ? ` · ${wait} Änderung${wait === 1 ? "" : "en"} warte${wait === 1 ? "t" : "n"} auf Upload` : ""}${planStale() ? " · <b>Länger nicht abgeglichen – Pläne evtl. veraltet</b>" : ""}${i2.err ? ` · <b>${esc(i2.err)}</b>` : ""}</small></div>
    <button class="btn small" data-a="sync" ${i2.busy ? "disabled" : ""}>Jetzt abgleichen</button></div>
    ${!local ? "" : `<div class="plan-sync"><div>${local === 1 ? "1 Plan liegt" : local + " Pläne liegen"} bisher nur auf diesem Gerät.${!canEdit() && i2.edit ? " Hochladen geht in der Verwaltung." : ""}</div>${canEdit() ? '<button class="btn small primary" data-a="up">Für die Einheit hochladen</button>' : ""}</div>`}`;
}
function planLibDlg() {
  const body = document.createElement("div");
  libSheet = sheet({ title: "Feuerwehrpläne", body, wide: true });
  planLib(body, (id) => {
    libSheet.close();
    openViewer(id);
  });
}
function planLib(body, open2, filter = () => "") {
  if (cloudOn()) syncPlans();
  const draw = () => {
    const q = filter(), at3 = einsatzPos(), list = plans().filter((p) => !q || `${p.nr} ${p.name} ${p.adresse || ""}`.toLowerCase().includes(q)), ed = canEdit(), cl = cloudOn();
    if (at3) list.sort((a, b) => (a.ll ? distM(at3, a.ll) : 1e9) - (b.ll ? distM(at3, b.ll) : 1e9));
    const empty = !ed ? `<p class="hint">${!cl || rights().all ? "Pläne werden in der Verwaltung angelegt und erscheinen dann auf allen Geräten der Einheit." : "Für den laufenden Einsatz ist kein Feuerwehrplan freigegeben."}</p>` : `<p class="hint">PDFs aus der Dateien-App hinzufügen (mehrere auf einmal möglich), danach je Objekt die Adresse eintragen. ${cl ? "Die Pläne werden verschlüsselt für alle Geräte der Einheit hochgeladen und liegen dort offline." : "Die Pläne liegen nur auf diesem Gerät und funktionieren offline. Auf andere Tablets kommen sie über eine Sicherung (Bereich Technik)."}</p>`;
    body.innerHTML = `${syncLine()}${ed ? `<div class="row plan-actions">
        <button class="btn primary" data-a="add">+ Plan hinzufügen (PDF)</button></div>` : ""}
      <div class="plan-list">${list.map((p) => {
      const d = at3 && p.ll ? distM(at3, p.ll) : null;
      const tag = !cl ? "" : p.pending === "hold" ? " · <em>nur auf diesem Gerät</em>" : p.pending ? ` · <em>wartet auf Upload</em>${planErr[p.id] ? `<br><em>Fehler: ${esc(planErr[p.id])}</em>` : ""}` : p.cloud ? ` · Stand ${fmtDate(p.u)}` : " · <em>nur auf diesem Gerät</em>";
      return `<div class="plan-card" data-id="${p.id}">
          <img src="${p.thumb || ""}" alt="">
          <div class="pc-main">${p.nr ? `<small class="pc-nr">Plan-Nr. ${esc(p.nr)}</small>` : ""}<b>${esc(p.name)}</b><span>${esc(p.adresse || "")}</span>
            <small>${p.pages} Seite${p.pages === 1 ? "" : "n"} · ${(p.size / 1048576).toFixed(1).replace(".", ",")} MB${tag}${p.ll ? "" : " · <em>keine Position</em>"}${d != null ? ` · ${d < 1e3 ? Math.round(d) + " m" : (d / 1e3).toFixed(1).replace(".", ",") + " km"} vom Einsatzort` : ""}</small></div>
          ${ed ? `<button class="btn small" data-edit="${p.id}">Daten</button>` : ""}</div>`;
    }).join("") || (q ? '<div class="empty-state"><p>Kein Plan gefunden.</p></div>' : `<div class="empty-state"><p>Noch keine Feuerwehrpläne.</p>${empty}</div>`)}</div>`;
  };
  body.addEventListener("click", async (e) => {
    var _a7, _b2, _c;
    const a = (_a7 = e.target.closest("[data-a]")) == null ? void 0 : _a7.dataset.a;
    if (a === "sync") {
      syncPlans().then(() => syncErr && toast(syncErr, 5e3));
      return;
    }
    if (a === "up") return uploadLocal();
    if (a === "add") {
      const inp = document.createElement("input");
      inp.type = "file";
      inp.multiple = true;
      inp.accept = "application/pdf,.pdf,image/*";
      inp.onchange = async () => {
        if (!inp.files.length) return;
        toast("Wird geladen…");
        await addFiles([...inp.files]);
        draw();
      };
      inp.click();
      return;
    }
    const ed = (_b2 = e.target.closest("[data-edit]")) == null ? void 0 : _b2.dataset.edit;
    if (ed) return editPlan(ed, draw);
    const id = (_c = e.target.closest("[data-id]")) == null ? void 0 : _c.dataset.id;
    if (id) open2(id);
  });
  draw();
  window.addEventListener("lk:plans", draw);
  return draw;
}
var TAB_NAMES = ["Objektinformation", "Übersichtsplan", "Umgebungsplan", "Wasserplan", "Geschossplan KG", "Geschossplan EG", "Geschossplan 1. OG", "Geschossplan 2. OG", "Geschossplan DG", "Sonderplan"];
var tabName = (p, n) => {
  var _a7;
  return ((_a7 = p.titles) == null ? void 0 : _a7.length) ? p.titles[n - 1] || "" : "Seite " + n;
};
function tabsForm(p) {
  const nums = Array.from({ length: p.pages }, (_, k) => k + 1);
  return `<fieldset class="pt-tabs"><legend>Reiter im Plan</legend>
    <p class="hint">Name je Seite. Leer lassen, wenn die Seite keinen Reiter braucht. Zum Vergrößern das Bild antippen.</p>
    ${nums.map((n) => `<div class="pt-row"><button type="button" class="pt-img" data-prev="${n}" aria-label="Seite ${n} vergrößern"></button>
      <label>Seite ${n}<input class="input" name="tab" list="ptNames" value="${esc(tabName(p, n))}" autocomplete="off"></label></div>`).join("")}
    <datalist id="ptNames">${TAB_NAMES.map((t) => `<option value="${esc(t)}">`).join("")}</datalist>
    <label>Startseite im Einsatz (auch Vorschaubild)<select class="input" name="start">${nums.map((n) => `<option value="${n}" ${n === (p.overview || 1) ? "selected" : ""}>Seite ${n}</option>`).join("")}</select></label></fieldset>`;
}
async function tabPreviews(p, body) {
  for (const b of body.querySelectorAll("[data-prev]")) {
    if (!body.isConnected) return;
    try {
      const c = await renderPage(p, +b.dataset.prev, 900);
      b.innerHTML = `<img src="${c.toDataURL("image/jpeg", 0.7)}" alt="">`;
    } catch (e) {
      b.textContent = "–";
    }
  }
}
function editPlan(id, after) {
  var _a7, _b2, _c;
  const p = plans().find((x) => x.id === id);
  if (!p) return;
  if (!canEdit()) return;
  const i2 = p.info || {};
  const body = document.createElement("form");
  body.className = "form";
  body.onsubmit = (ev) => ev.preventDefault();
  body.innerHTML = `<label>Art<select class="input" name="typ"><option value="fwp">Feuerwehrplan (Objekt)</option><option value="gas" ${isGas(p) ? "selected" : ""}>Gasschieberplan (ganzer Ort)</option></select></label>
    <label data-gas ${isGas(p) ? "" : "hidden"}>Öffnet automatisch bei Stichwort/ABEK mit (durch Komma getrennt)<input class="input" name="trig" value="${esc((_a7 = p.trig) != null ? _a7 : "Gas")}" placeholder="z. B. Gas, #T1234#"></label>
    <label>${isGas(p) ? "Bezeichnung" : "Objekt"}<input class="input" name="name" value="${esc(p.name)}"></label>
    <label>Plan-Nr.<input class="input" name="nr" value="${esc(p.nr || "")}" placeholder="z. B. ED 61-440" autocomplete="off"></label>
    <label>Adresse<div class="search-row"><input class="input" name="adresse" value="${esc(p.adresse || "")}" placeholder="Straße Nr, Ort"><button type="button" class="btn" data-a="geo">Position suchen</button></div></label>
    <div class="hint" data-pos>${p.ll ? `Position: ${p.ll[0].toFixed(5)}, ${p.ll[1].toFixed(5)}` : "Noch keine Position – ohne Position erscheint der Plan nicht auf der Karte."}</div>
    ${((_c = (_b2 = S.e) == null ? void 0 : _b2.map) == null ? void 0 : _c.center) ? '<button type="button" class="btn small" data-a="here">Position = aktuelle Kartenmitte</button>' : ""}
    <div class="grid2">
      <label>BMA / Meldergruppe<input class="input" name="bma" value="${esc(i2.bma || "")}"></label>
      <label>Schlüsseldepot (FSD)<input class="input" name="fsd" value="${esc(i2.fsd || "")}"></label>
    </div>
    <label>Zufahrt / Aufstellflächen<input class="input" name="zufahrt" value="${esc(i2.zufahrt || "")}"></label>
    <label>Ansprechpartner<input class="input" name="kontakt" value="${esc(i2.kontakt || "")}"></label>
    <label>Hinweise (Gefahren, Besonderheiten)<textarea class="input" name="notiz" rows="2">${esc(i2.notiz || "")}</textarea></label>${p.pages > 1 ? tabsForm(p) : ""}`;
  let ll = p.ll || null;
  body.addEventListener("click", (ev) => {
    var _a8;
    (_a8 = ev.target.closest(".pt-img")) == null ? void 0 : _a8.closest(".pt-row").classList.toggle("big");
  });
  const pos = body.querySelector("[data-pos]");
  body.querySelector("[name=typ]").addEventListener("change", (ev) => {
    body.querySelector("[data-gas]").hidden = ev.target.value !== "gas";
  });
  body.addEventListener("click", async (ev) => {
    var _a8;
    const a = (_a8 = ev.target.closest("[data-a]")) == null ? void 0 : _a8.dataset.a;
    if (a === "here") {
      ll = S.e.map.center.map((v) => +v.toFixed(6));
      pos.textContent = `Position: ${ll[0].toFixed(5)}, ${ll[1].toFixed(5)} (Kartenmitte)`;
    }
    if (a === "geo") {
      const q = body.querySelector("[name=adresse]").value.trim();
      if (!q) return;
      pos.textContent = "Suche…";
      try {
        const r = await (await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=de&q=${encodeURIComponent(q)}`)).json();
        if (!r.length) {
          pos.textContent = "Adresse nicht gefunden – „Position = Kartenmitte“ nutzen.";
          return;
        }
        ll = [+(+r[0].lat).toFixed(6), +(+r[0].lon).toFixed(6)];
        pos.textContent = `Position: ${r[0].display_name}`;
      } catch (e) {
        pos.textContent = "Suche nicht möglich (offline?)";
      }
    }
  });
  sheet({ title: "Objektdaten", body, buttons: [
    { label: "Löschen", cls: "danger", onClick: async () => {
      if (await confirmDlg(p.cloud ? `Plan „${p.name}“ für alle Geräte der Einheit löschen?` : `Plan „${p.name}“ von diesem Gerät löschen?`, "Löschen", true)) {
        await deletePlanShared(p);
        after == null ? void 0 : after();
      }
    } },
    { label: "Speichern", cls: "primary", onClick: async () => {
      const d = new FormData(body);
      Object.assign(p, {
        typ: d.get("typ") === "gas" ? "gas" : "fwp",
        trig: String(d.get("trig") || "").trim() || "Gas",
        name: cleanText(d.get("name")) || p.name,
        nr: cleanText(d.get("nr")),
        adresse: cleanText(d.get("adresse")),
        ll,
        info: { bma: d.get("bma").trim(), fsd: d.get("fsd").trim(), zufahrt: d.get("zufahrt").trim(), kontakt: d.get("kontakt").trim(), notiz: d.get("notiz").trim() }
      });
      if (p.pages > 1) {
        const start = +d.get("start") || 1;
        p.titles = d.getAll("tab").map(cleanText);
        if (start !== (p.overview || 1)) {
          p.overview = start;
          p.thumb = (await renderPage(p, start, 360)).toDataURL("image/jpeg", 0.75);
        }
      }
      if (p.cloud || p.pending) await savePlanShared(p, "meta");
      else await savePlan(p);
      after == null ? void 0 : after();
    } }
  ] });
  if (p.pages > 1) tabPreviews(p, body);
}
var PENS = [["#d0021b", "Rot"], ["#0a5bd3", "Blau"], ["#12833a", "Grün"], ["#111111", "Schwarz"]];
async function openViewer(id, pageNo = 1, opt2 = {}) {
  var _a7, _b2;
  const p = plans().find((x) => x.id === id);
  if (!p) return toast("Plan nicht gefunden");
  (_a7 = $("#planViewer")) == null ? void 0 : _a7.remove();
  const v = document.createElement("div");
  v.id = "planViewer";
  v.className = "plan-viewer";
  const i2 = p.info || {};
  const facts = [["BMA", i2.bma], ["FSD", i2.fsd], ["Zufahrt", i2.zufahrt], ["Kontakt", i2.kontakt], ["Hinweis", i2.notiz]].filter((x) => x[1]);
  v.innerHTML = `<header><button class="icon-btn" data-a="close" aria-label="Schließen">✕</button>
      <div class="pv-title"><b>${esc(p.name)}</b><span>${esc([p.nr, p.adresse].filter(Boolean).join(" · "))}</span></div>
      <div class="pv-pages"><button class="btn small" data-a="prev">◀</button><span></span><button class="btn small" data-a="next">▶</button></div>
      ${manage ? "" : `<button class="btn small pv-draw" data-a="draw">${ICON.free}Notizen</button>`}
      ${isGas(p) ? `${p.geo && focusPos() ? '<button class="btn small" data-a="focus">Einsatzort</button>' : ""}${canEdit() ? `<button class="btn small" data-a="geo">${p.geo ? "Neu einmessen" : "Einmessen"}</button>` : ""}` : S.e && !S.e.closed ? `${S.view ? "" : '<button class="btn small" data-a="link"></button>'}<button class="btn small" data-a="floor">Auf Grundriss legen</button>` : ""}</header>
    ${isGas(p) && !p.geo ? `<div class="pv-facts"><span>${canEdit() ? "Noch nicht eingemessen – mit „Einmessen“ drei Punkte im Plan und auf der Karte festlegen, dann zeigt die App den Einsatzort im Plan." : "Noch nicht eingemessen. Das geht in der Verwaltung."}</span></div>` : ""}
    ${((_b2 = p.titles) == null ? void 0 : _b2.length) > 1 && p.titles.some(Boolean) ? `<div class="pv-tabs">${p.titles.map((t, k) => t ? `<button data-pg="${k + 1}">${esc(t)}</button>` : "").join("")}</div>` : ""}
    ${facts.length ? `<div class="pv-facts">${facts.map(([k, val]) => `<span><b>${k}:</b> ${esc(val)}</span>`).join("")}</div>` : ""}
    <div class="pv-stage"><canvas></canvas><svg class="pv-notes"><g></g></svg><div class="pv-busy">Plan wird geladen…</div></div>`;
  document.body.append(v);
  const stage = v.querySelector(".pv-stage"), cv = v.querySelector("canvas"), busy9 = v.querySelector(".pv-busy");
  const linkBtn = () => {
    var _a8;
    const b = v.querySelector("[data-a=link]");
    if (!b) return;
    const own = S.e.objPlan === p.id;
    b.hidden = !own && ((_a8 = objPlan()) == null ? void 0 : _a8.id) === p.id;
    b.textContent = own ? "Vom Einsatz lösen" : "Zum Einsatz nehmen";
  };
  linkBtn();
  let page = pageNo, T = { s: 1, x: 0, y: 0 }, base2 = null, fitS = 1, atFit = true, box = null, run = 0;
  const pageW = () => cv.width / 2 || 1;
  const ink2 = v.querySelector(".pv-notes g");
  const apply = () => {
    cv.style.transform = `translate(${T.x}px, ${T.y}px) scale(${T.s})`;
    ink2.setAttribute("transform", `translate(${T.x} ${T.y}) scale(${T.s * pageW()})`);
  };
  const focusAt = (x, y, k) => {
    const r = stage.getBoundingClientRect(), s = Math.min(fitS * 12, fitS * k);
    atFit = false;
    T = { s, x: r.width / 2 - x * s, y: r.height / 2 - y * s };
    apply();
  };
  const fit2 = () => {
    const r = stage.getBoundingClientRect(), w = pageW(), h = cv.height / 2;
    box = r;
    atFit = true;
    fitS = Math.min(r.width / w, r.height / h);
    T = { s: fitS, x: (r.width - w * fitS) / 2, y: (r.height - h * fitS) / 2 };
    apply();
  };
  const onResize = () => {
    if (!v.isConnected) return window.removeEventListener("resize", onResize);
    if (atFit || !box) return fit2();
    const r = stage.getBoundingClientRect();
    T.x += (r.width - box.width) / 2;
    T.y += (r.height - box.height) / 2;
    box = r;
    fitS = Math.min(r.width / pageW(), r.height / (cv.height / 2));
    apply();
  };
  const show3 = async () => {
    v.querySelector(".pv-pages span").textContent = `Seite ${page} / ${p.pages}`;
    v.querySelectorAll(".pv-tabs [data-pg]").forEach((b) => b.classList.toggle("on", +b.dataset.pg === page));
    busy9.hidden = false;
    ink2.innerHTML = "";
    stroke2 = null;
    const my = ++run;
    try {
      const c = await renderPage(p, page, isGas(p) ? GAS_PX : 3e3);
      if (my !== run) return;
      cv.width = c.width;
      cv.height = c.height;
      cv.style.width = c.width / 2 + "px";
      cv.style.height = c.height / 2 + "px";
      const ctx3 = cv.getContext("2d");
      ctx3.drawImage(c, 0, 0);
      fit2();
      const ll = opt2.focus || (isGas(p) ? focusPos() : null), g = p.geo && page === p.geo.page && ll ? geoOf(p) : null;
      if (g) {
        const [u, vv] = g.toPage(ll);
        if (u > -0.05 && u < 1.05 && vv > -0.05 && vv < 1.05) {
          const X = u * cv.width, Y = vv * cv.height, r = Math.max(14, cv.width / 120);
          ctx3.lineWidth = r / 3;
          ctx3.strokeStyle = "#d00";
          ctx3.fillStyle = "rgba(220,0,0,.18)";
          ctx3.beginPath();
          ctx3.arc(X, Y, r * 2.2, 0, 7);
          ctx3.fill();
          ctx3.stroke();
          ctx3.beginPath();
          ctx3.moveTo(X - r * 3.5, Y);
          ctx3.lineTo(X + r * 3.5, Y);
          ctx3.moveTo(X, Y - r * 3.5);
          ctx3.lineTo(X, Y + r * 3.5);
          ctx3.stroke();
          focusAt(X / 2, Y / 2, 5);
        } else if (opt2.focus) toast("Der Einsatzort liegt außerhalb dieses Plans", 3500);
      }
      drawNotes();
    } catch (err) {
      if (my !== run) return;
      toast("Seite konnte nicht angezeigt werden", 3500);
    }
    busy9.hidden = true;
  };
  const eid2 = notesEinsatz(), notes = loadNotes(eid2, p.id), undo2 = [];
  let drawing = false, tool3 = PENS[0][0], stroke2 = null, wiped = false, tools = null;
  const line = (s) => `<path d="${strokePath(s.p)}" stroke="${s.c}" stroke-width="${s.w}"/>`;
  const drawNotes = () => {
    ink2.innerHTML = (notes[page] || []).map(line).join("");
    toolState();
  };
  const toolState = () => {
    var _a8;
    if (!tools) return;
    tools.querySelectorAll("[data-pen]").forEach((b) => b.classList.toggle("on", b.dataset.pen === tool3));
    tools.querySelector("[data-n=undo]").disabled = !undo2.length;
    tools.querySelector("[data-n=clear]").disabled = !((_a8 = notes[page]) == null ? void 0 : _a8.length);
  };
  const setNotes = (pg, list) => {
    notes[pg] = list;
    if (!saveNotes(eid2, p.id, notes)) toast("Notiz konnte nicht gespeichert werden (Speicher voll). Sie verschwindet beim Schließen des Plans.", 5e3);
  };
  const change2 = (list) => {
    undo2.push([page, notes[page] || []]);
    setNotes(page, list);
    drawNotes();
  };
  const at3 = (q) => {
    const k = T.s * pageW();
    return [+((q[0] - T.x) / k).toFixed(5), +((q[1] - T.y) / k).toFixed(5)];
  };
  const wipe = (q) => {
    const list = notes[page] || [], rest = list.filter((s) => !hitsStroke(s, at3(q), 14 / (T.s * pageW())));
    if (rest.length === list.length) return;
    if (!wiped) {
      undo2.push([page, list]);
      wiped = true;
    }
    setNotes(page, rest);
    drawNotes();
  };
  const toggleDraw = () => {
    drawing = !drawing;
    stroke2 = null;
    v.querySelector("[data-a=draw]").classList.toggle("on", drawing);
    tools == null ? void 0 : tools.remove();
    tools = null;
    if (!drawing) return;
    tools = document.createElement("div");
    tools.className = "pv-tools";
    tools.innerHTML = `<div>${PENS.map(([c, n]) => `<button data-pen="${c}" aria-label="${n}"><i style="background:${c}"></i></button>`).join("")}
      <button data-pen="wipe" aria-label="Radierer">${ICON.eraser}</button><button data-n="undo" aria-label="Rückgängig">${ICON.undo}</button>
      <button data-n="clear" aria-label="Alle Notizen dieser Seite löschen">${ICON.trash}</button><button class="btn small primary" data-a="draw">Fertig</button></div>
      <small>Nur auf diesem Gerät. ${eid2 ? "Verschwindet mit dem Einsatzende." : "Verschwindet beim Schließen des Plans."}</small>`;
    tools.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.pen) tool3 = b.dataset.pen;
      if (b.dataset.n === "clear") return change2([]);
      if (b.dataset.n === "undo" && undo2.length) {
        const [pg, list] = undo2.pop();
        setNotes(pg, list);
        if (pg !== page) {
          page = pg;
          show3();
        } else drawNotes();
      }
      toolState();
    });
    v.append(tools);
    toolState();
  };
  const onUnit = () => {
    if (!v.isConnected) return window.removeEventListener("lk:unit", onUnit);
    setTimeout(() => {
      if (!eid2 || notesEinsatz() === eid2) return;
      for (const k in notes) delete notes[k];
      undo2.length = 0;
      drawNotes();
    });
  };
  window.addEventListener("lk:unit", onUnit);
  attachGestures(stage, {
    navFirst: () => !drawing || !busy9.hidden,
    penOnly: () => prefs.penOnly,
    onStrokeStart: (q) => {
      wiped = false;
      if (tool3 === "wipe") return wipe(q);
      stroke2 = { c: tool3, w: +(4 / (T.s * pageW())).toFixed(6), p: [at3(q)] };
      ink2.insertAdjacentHTML("beforeend", line(stroke2));
    },
    onStrokeMove: (q) => {
      if (tool3 === "wipe") return wipe(q);
      if (!stroke2) return;
      const n = at3(q), l = stroke2.p[stroke2.p.length - 1];
      if (Math.hypot(n[0] - l[0], n[1] - l[1]) * T.s * pageW() < 2) return;
      stroke2.p.push(n);
      ink2.lastElementChild.setAttribute("d", strokePath(stroke2.p));
    },
    onStrokeEnd: () => {
      if (stroke2) {
        const s = stroke2;
        stroke2 = null;
        change2([...notes[page] || [], s]);
      }
    },
    onStrokeCancel: () => {
      stroke2 = null;
      if (wiped) {
        wiped = false;
        setNotes(...undo2.pop());
      }
      drawNotes();
    },
    onNavStart: () => {
      base2 = { ...T };
      atFit = false;
    },
    onNav: ({ c0, c, scale }) => {
      const s = Math.max(fitS * 0.5, Math.min(fitS * 12, base2.s * scale)), k = s / base2.s;
      T = { s, x: c[0] - (c0[0] - base2.x) * k, y: c[1] - (c0[1] - base2.y) * k };
      apply();
    },
    onWheel: (p0, e) => {
      atFit = false;
      const k = Math.exp(-e.deltaY / 300), s = Math.max(fitS * 0.5, Math.min(fitS * 12, T.s * k)), kk = s / T.s;
      T = { s, x: p0[0] - (p0[0] - T.x) * kk, y: p0[1] - (p0[1] - T.y) * kk };
      apply();
    }
  });
  let lastTap = null, pickCb = null, down = null;
  const fingers = /* @__PURE__ */ new Set();
  stage.addEventListener("pointerdown", (e) => {
    fingers.add(e.pointerId);
    down = fingers.size === 1 ? [e.clientX, e.clientY] : null;
    if (!down) lastTap = null;
  });
  stage.addEventListener("pointercancel", (e) => {
    fingers.delete(e.pointerId);
    down = lastTap = null;
  });
  stage.addEventListener("pointerup", (e) => {
    fingers.delete(e.pointerId);
    if (pickCb && down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 8) {
      const r = stage.getBoundingClientRect(), u = (e.clientX - r.left - T.x) / T.s / (cv.width / 2), vv = (e.clientY - r.top - T.y) / T.s / (cv.height / 2);
      if (u >= 0 && u <= 1 && vv >= 0 && vv <= 1) {
        const cb = pickCb;
        pickCb = null;
        cb([+u.toFixed(5), +vv.toFixed(5)]);
      }
      return;
    }
    const tap = !drawing && down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 10 ? { t: Date.now(), x: e.clientX, y: e.clientY } : null;
    if (tap && lastTap && tap.t - lastTap.t < 320 && Math.hypot(tap.x - lastTap.x, tap.y - lastTap.y) < 40) {
      fit2();
      lastTap = null;
    } else lastTap = tap;
  });
  const pickPlan = () => new Promise((res) => {
    pickCb = res;
  });
  const mark2 = (u, vv, n) => {
    const ctx3 = cv.getContext("2d"), X = u * cv.width, Y = vv * cv.height, r = Math.max(12, cv.width / 150);
    ctx3.fillStyle = "#1565c0";
    ctx3.beginPath();
    ctx3.arc(X, Y, r, 0, 7);
    ctx3.fill();
    ctx3.fillStyle = "#fff";
    ctx3.font = `bold ${r * 1.3}px sans-serif`;
    ctx3.textAlign = "center";
    ctx3.textBaseline = "middle";
    ctx3.fillText(n, X, Y);
  };
  async function calibrate2() {
    const bar3 = document.createElement("div");
    bar3.className = "pv-calib";
    v.append(bar3);
    const pts = [];
    try {
      for (let n = 1; n <= 3; n++) {
        bar3.innerHTML = `<b>Punkt ${n} von 3:</b> im Plan einen markanten Punkt antippen (z. B. Kreuzung, Gebäudeecke) – vorher zoomen. <button class="btn small" data-c="x">Abbrechen</button>`;
        const uv = await Promise.race([pickPlan(), new Promise((_, rej) => bar3.querySelector("[data-c=x]").onclick = () => rej(new Error("abgebrochen")))]);
        mark2(uv[0], uv[1], n);
        bar3.innerHTML = `<b>Punkt ${n} von 3:</b> jetzt denselben Punkt auf der Karte antippen.`;
        const ll = await pickMap(n, pts.map((x) => x.ll));
        if (!ll) throw new Error("abgebrochen");
        pts.push({ uv, ll });
      }
      const g = solveGeo({ page, pts });
      if (!g) throw new Error("Die drei Punkte liegen auf einer Linie – bitte weiter auseinanderliegende Punkte wählen");
      p.geo = { page, pts };
      await savePlanShared(p, "meta");
      toast("Plan eingemessen – bei Gas-Einsätzen zeigt die App jetzt den Einsatzort im Plan", 4500);
      bar3.remove();
      v.remove();
      openViewer(p.id, page);
    } catch (err) {
      bar3.remove();
      pickCb = null;
      if (err.message !== "abgebrochen") toast(err.message, 5e3);
      show3();
    }
  }
  v.addEventListener("click", async (e) => {
    var _a8, _b3, _c, _d, _e;
    const a = (_a8 = e.target.closest("[data-a]")) == null ? void 0 : _a8.dataset.a;
    const pg = (_b3 = e.target.closest(".pv-tabs [data-pg]")) == null ? void 0 : _b3.dataset.pg;
    if (pg) {
      page = +pg;
      show3();
      return;
    }
    if (a === "close") v.remove();
    if (a === "draw") toggleDraw();
    if (a === "link") {
      const on = S.e.objPlan !== p.id;
      commit((ev) => {
        ev.objPlan = on ? p.id : null;
      });
      hiddenCards.delete(S.e.id + ":" + p.id);
      linkBtn();
      toast(on ? "Plan gehört jetzt zum Einsatz und steht auf der Lagekarte" : "Plan vom Einsatz gelöst", 3e3);
    }
    if (a === "geo") calibrate2();
    if (a === "focus") {
      opt2.focus = focusPos();
      if (p.geo && page !== p.geo.page) page = p.geo.page;
      show3();
    }
    if (a === "prev" && page > 1) {
      page--;
      show3();
    }
    if (a === "next" && page < p.pages) {
      page++;
      show3();
    }
    if (a === "floor") {
      const t = ((_c = p.titles) == null ? void 0 : _c[page - 1]) || "", pg2 = /objektinfo|wasserplan|umgebungsplan/i.test(t) ? p.overview || page : page;
      toast("Plan wird vorbereitet…");
      try {
        await pageToFloor(p, pg2, { name: `${p.name} – ${((_d = p.titles) == null ? void 0 : _d[pg2 - 1]) || "Seite " + pg2}`, plan: p.id, floorName: floorOf((_e = p.titles) == null ? void 0 : _e[pg2 - 1]) });
        v.remove();
      } catch (err) {
        toast("Seite konnte nicht übernommen werden: " + err.message, 4e3);
      }
    }
  });
  window.addEventListener("resize", onResize);
  show3();
}
var isGas = (p) => (p == null ? void 0 : p.typ) === "gas";
var GAS_PX = 4600;
var focusPos = (e = S.e) => (e == null ? void 0 : e.ziel) || einsatzPos(e);
var alarmText = (e) => {
  var _a7, _b2;
  return [e == null ? void 0 : e.title, e == null ? void 0 : e.stichwort, (_a7 = e == null ? void 0 : e.alarm) == null ? void 0 : _a7.stichwort, (_b2 = e == null ? void 0 : e.alarm) == null ? void 0 : _b2.schlagwort].filter(Boolean).join(" ").toLowerCase();
};
var gasTriggers = (p) => {
  var _a7;
  return String((_a7 = p == null ? void 0 : p.trig) != null ? _a7 : "Gas").split(/[,;\n]+/).map((x) => x.trim().toLowerCase()).filter(Boolean);
};
function gasPlanFor(e = S.e) {
  const t = e ? alarmText(e) : "";
  if (!t) return null;
  return plans().find((p) => isGas(p) && gasTriggers(p).some((k) => t.includes(k))) || null;
}
var M_LAT = 110540;
var mLng = (lat) => Math.cos(lat * Math.PI / 180) * 111320;
function solveGeo(geo) {
  const pts = (geo == null ? void 0 : geo.pts) || [];
  if (pts.length < 3) return null;
  const o = pts[0].ll, k = mLng(o[0]);
  const xy = (ll) => [(ll[1] - o[1]) * k, (ll[0] - o[0]) * M_LAT];
  const P = pts.map((q) => xy(q.ll));
  const N = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], bu = [0, 0, 0], bv = [0, 0, 0];
  P.forEach(([x, y], i2) => {
    const r = [x, y, 1];
    for (let m = 0; m < 3; m++) {
      for (let n = 0; n < 3; n++) N[m][n] += r[m] * r[n];
      bu[m] += r[m] * pts[i2].uv[0];
      bv[m] += r[m] * pts[i2].uv[1];
    }
  });
  const det = (M) => M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]);
  const D = det(N);
  if (Math.abs(D) < 1e-6 * Math.max(1, Math.abs(N[0][0] * N[1][1]))) return null;
  const solve = (b2) => [0, 1, 2].map((c2) => det(N.map((row, i2) => row.map((v, j) => j === c2 ? b2[i2] : v))) / D);
  const [a, b, c] = solve(bu), [d, e, f] = solve(bv), dd = a * e - b * d;
  if (!isFinite(dd) || Math.abs(dd) < 1e-15) return null;
  return {
    toPage: (ll) => {
      const [x, y] = xy(ll);
      return [a * x + b * y + c, d * x + e * y + f];
    },
    toXY: (u, v) => [(e * (u - c) - b * (v - f)) / dd, (-d * (u - c) + a * (v - f)) / dd],
    toLL: ([x, y]) => [o[0] + y / M_LAT, o[1] + x / k],
    m: { a, b, c, d, e, f, dd }
  };
}
var geoCache = /* @__PURE__ */ new Map();
function geoOf(p) {
  const key3 = p.id + JSON.stringify(p.geo);
  if (!geoCache.has(key3)) geoCache.set(key3, solveGeo(p.geo));
  return geoCache.get(key3);
}
var ovCache = /* @__PURE__ */ new Map();
async function gasOverlay(p) {
  const key3 = p.id + ":" + (p.fv || p.u) + ":" + JSON.stringify(p.geo);
  if (ovCache.has(key3)) return ovCache.get(key3);
  const g = geoOf(p);
  if (!g) return null;
  const pg = await renderPage(p, p.geo.page, 4096), W = pg.width, H2 = pg.height;
  const C2 = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([u, v]) => g.toXY(u, v));
  const xmin = Math.min(...C2.map((q) => q[0])), xmax = Math.max(...C2.map((q) => q[0])), ymin = Math.min(...C2.map((q) => q[1])), ymax = Math.max(...C2.map((q) => q[1]));
  const sc = 4096 / Math.max(xmax - xmin, ymax - ymin), out = document.createElement("canvas");
  out.width = Math.max(1, Math.round((xmax - xmin) * sc));
  out.height = Math.max(1, Math.round((ymax - ymin) * sc));
  const { a, b, c, d, e, f, dd } = g.m, i11 = e / dd, i12 = -b / dd, i21 = -d / dd, i22 = a / dd;
  const ctx3 = out.getContext("2d");
  ctx3.setTransform(sc * i11 / W, -sc * i21 / W, sc * i12 / H2, -sc * i22 / H2, sc * (-i11 * c - i12 * f - xmin), sc * (ymax + i21 * c + i22 * f));
  ctx3.drawImage(pg, 0, 0);
  const blob = await new Promise((r) => out.toBlob(r, "image/png"));
  const res = { url: URL.createObjectURL(blob), bounds: [g.toLL([xmin, ymin]), g.toLL([xmax, ymax])] };
  ovCache.set(key3, res);
  return res;
}
function pickMap(n, prev2) {
  return new Promise((res) => {
    var _a7;
    const body = document.createElement("div");
    body.innerHTML = `<div class="hint">Punkt ${n}: denselben Punkt wie im Plan auf der Karte antippen (Zoomen mit zwei Fingern), dann „Übernehmen“.</div><div class="pick-map"></div>`;
    let ll = null, mk = null, done2 = false;
    const sh = sheet({ title: `Passpunkt ${n} auf der Karte`, body, wide: true, buttons: [
      { label: "Abbrechen", onClick: () => {
        done2 = true;
        res(null);
      } },
      { label: "Übernehmen", cls: "primary", onClick: () => {
        if (!ll) {
          toast("Bitte zuerst auf der Karte tippen");
          return false;
        }
        done2 = true;
        res(ll);
      } }
    ] });
    sh.onClose = () => {
      if (!done2) res(null);
    };
    const el2 = body.querySelector(".pick-map");
    const start = prev2[prev2.length - 1] || focusPos() || ((_a7 = prefs.homeWx) == null ? void 0 : _a7.ll) || [48.3437, 12.1288];
    const m = L.map(el2, { zoomControl: true, attributionControl: false }).setView(start, prev2.length ? 17 : 16);
    for (const d of BASES.hybrid.layers) L.tileLayer(d.url, { maxNativeZoom: d.maxNativeZoom, maxZoom: 21 }).addTo(m);
    prev2.forEach((q, i2) => L.circleMarker(q, { radius: 7, color: "#1565c0", fillOpacity: 0.8 }).bindTooltip(String(i2 + 1), { permanent: true }).addTo(m));
    m.on("click", (ev) => {
      ll = [+ev.latlng.lat.toFixed(7), +ev.latlng.lng.toFixed(7)];
      if (mk) mk.setLatLng(ll);
      else mk = L.marker(ll).addTo(m);
    });
    setTimeout(() => m.invalidateSize(), 250);
  });
}
var lastAuto = "";
function autoGas() {
  var _a7;
  const e = S.e;
  if (!e || S.view || e.closed) return;
  const p = gasPlanFor(e);
  if (!p) return;
  const k = e.id + ":" + p.id;
  if (k === lastAuto || (prefs.gasShown || []).includes(k)) return;
  lastAuto = k;
  prefs.gasShown = [...(prefs.gasShown || []).slice(-40), k];
  savePrefs();
  if (!$("#planViewer")) openViewer(p.id, ((_a7 = p.geo) == null ? void 0 : _a7.page) || 1, { focus: focusPos(e) });
}
setInterval(autoGas, 3e3);
var gasOn = false;
var gasLayerState = () => {
  var _a7;
  return { on: gasOn, op: (_a7 = prefs.gasOp) != null ? _a7 : 0.7 };
};
function setGasLayer(on, op) {
  var _a7, _b2;
  gasOn = on;
  if (op != null) {
    prefs.gasOp = op;
    savePrefs();
  }
  window.dispatchEvent(new CustomEvent("lk:gaslayer", { detail: { on: gasOn, op: (_a7 = prefs.gasOp) != null ? _a7 : 0.7, plan: ((_b2 = gasPlanFor()) == null ? void 0 : _b2.id) || null } }));
}
function gasCardHTML(e = S.e) {
  const p = gasPlanFor(e);
  if (!p) return "";
  const st = gasLayerState();
  return `<div class="obj-card gas-card"><div class="oc-head"><span class="fwp gas">GAS</span><b>${esc(p.name)}</b></div>
    <div class="oc-foot"><button class="btn small" data-a="gasopen">Plan öffnen</button>${p.geo ? `<button class="btn small ${st.on ? "primary" : ""}" data-a="gaslayer">${st.on ? "Ebene aus" : "Auf Karte"}</button>
      ${st.on ? `<input type="range" min="0.2" max="1" step="0.1" value="${st.op}" data-a="gasop" aria-label="Deckkraft">` : ""}` : "<small>noch nicht eingemessen</small>"}</div></div>`;
}
function objPlan(e = S.e) {
  return (e == null ? void 0 : e.objPlan) && plans().find((p) => p.id === e.objPlan) || planForEinsatz(plans().filter((p) => !isGas(p)), e);
}
var hiddenCards = /* @__PURE__ */ new Set();
function objCardHTML(e = S.e) {
  return objCardInner(e) + gasCardHTML(e);
}
function objCardInner(e) {
  const p = objPlan(e);
  if (!p) return "";
  const key3 = e.id + ":" + p.id;
  if (hiddenCards.has(key3)) return `<button class="plan-hint" data-a="show"><span class="fwp">FwP</span><span>Objektinfo: <b>${esc(p.name)}</b></span></button>`;
  const i2 = p.info || {}, small = prefs.objCardSmall;
  const rows = [["Plan-Nr.", p.nr], ["Adresse", p.adresse], ["BMA", i2.bma], ["FSD", i2.fsd], ["Zufahrt", i2.zufahrt], ["Kontakt", i2.kontakt], ["Hinweis", i2.notiz]].filter((x) => x[1]);
  const others = nearPlans(e).filter((x) => x.id !== p.id);
  return `<div class="obj-card ${small ? "small" : ""}">
    <div class="oc-head" data-drag><span class="fwp">FwP</span><b>${esc(p.name)}</b>
      <button class="oc-btn" data-a="small" aria-label="${small ? "Aufklappen" : "Zuklappen"}">${small ? "▾" : "▴"}</button><button class="oc-btn" data-a="hide" aria-label="Ausblenden">✕</button></div>
    ${small ? "" : `<dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join("")}</dl>
    <div class="oc-foot"><button class="btn small" data-a="open">Plan öffnen</button>${others.length && !e.closed ? `<select class="input oc-sel" data-a="pick"><option value="">Anderes Objekt…</option>${others.map((o) => `<option value="${o.id}">${esc(o.name)}</option>`).join("")}</select>` : ""}</div>`}
  </div>`;
}
function bindObjCard(box) {
  const place2 = () => {
    const c = prefs.objCard;
    if (c) {
      box.style.left = c.x + "px";
      box.style.top = c.y + "px";
      box.classList.add("placed");
    }
  };
  place2();
  box.addEventListener("input", (e) => {
    if (e.target.dataset.a === "gasop") setGasLayer(true, +e.target.value);
  });
  box.addEventListener("click", (e) => {
    var _a7, _b2, _c;
    const a0 = (_a7 = e.target.closest("[data-a]")) == null ? void 0 : _a7.dataset.a;
    if (a0 === "gasopen") {
      const g = gasPlanFor();
      if (g) openViewer(g.id, ((_b2 = g.geo) == null ? void 0 : _b2.page) || 1, { focus: focusPos() });
      return;
    }
    if (a0 === "gaslayer") {
      setGasLayer(!gasOn);
      box.innerHTML = objCardHTML();
      return;
    }
    const a = (_c = e.target.closest("[data-a]")) == null ? void 0 : _c.dataset.a, p = objPlan();
    if (!a || !p) return;
    if (a === "open") openViewer(p.id, p.overview || 1);
    if (a === "hide") hiddenCards.add(S.e.id + ":" + p.id);
    if (a === "show") hiddenCards.delete(S.e.id + ":" + p.id);
    if (a === "small") {
      prefs.objCardSmall = !prefs.objCardSmall;
      savePrefs();
    }
    if (a !== "pick") box.innerHTML = objCardHTML();
  });
  box.addEventListener("change", (e) => {
    if (e.target.dataset.a === "pick" && e.target.value) {
      const id = e.target.value;
      commit((ev) => {
        ev.objPlan = id;
      });
    }
  });
  box.addEventListener("pointerdown", (e) => {
    if (!e.target.closest("[data-drag]") || e.target.closest("button")) return;
    const par = box.offsetParent.getBoundingClientRect(), r = box.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    box.setPointerCapture(e.pointerId);
    e.preventDefault();
    const mv = (ev) => {
      const x = Math.max(0, Math.min(par.width - r.width, ev.clientX - par.left - dx)), y = Math.max(0, Math.min(par.height - 40, ev.clientY - par.top - dy));
      prefs.objCard = { x: Math.round(x), y: Math.round(y) };
      place2();
    };
    const up = () => {
      box.removeEventListener("pointermove", mv);
      savePrefs();
    };
    box.addEventListener("pointermove", mv);
    box.addEventListener("pointerup", up, { once: true });
    box.addEventListener("pointercancel", up, { once: true });
  });
}

// js/messen.js
var R2 = 63710088e-1;
var RAD = Math.PI / 180;
function abstand2(a, b) {
  const h = Math.sin((b[0] - a[0]) * RAD / 2) ** 2 + Math.cos(a[0] * RAD) * Math.cos(b[0] * RAD) * Math.sin((b[1] - a[1]) * RAD / 2) ** 2;
  return 2 * R2 * Math.asin(Math.min(1, Math.sqrt(h)));
}
var laenge2 = (pts) => pts.reduce((s, p, i2) => i2 ? s + abstand2(pts[i2 - 1], p) : 0, 0);
function flaeche(pts) {
  if (pts.length < 3) return 0;
  const [b0, l0] = pts[0], k = Math.cos(b0 * RAD), P = pts.map(([b, l]) => [(l - l0) * RAD * R2 * k, (b - b0) * RAD * R2]);
  return Math.abs(P.reduce((s, p, i2) => {
    const q = P[(i2 + 1) % P.length];
    return s + p[0] * q[1] - q[0] * p[1];
  }, 0)) / 2;
}
function kreis([b, l], r, n = 72) {
  const db6 = r / R2 / RAD, dl = db6 / Math.cos(b * RAD);
  return Array.from({ length: n }, (_, i2) => {
    const w = 2 * Math.PI * i2 / n;
    return [+(b + db6 * Math.cos(w)).toFixed(7), +(l + dl * Math.sin(w)).toFixed(7)];
  });
}
var zahl = (x, s = 0) => x.toLocaleString("de-DE", { maximumFractionDigits: s });
var fmtStrecke = (m) => m < 1e3 ? `${zahl(m)} m` : `${zahl(m / 1e3, 2)} km`;
var fmtFlaeche = (q) => q < 1e4 ? `${zahl(q)} m²` : `${zahl(q / 1e4, 2)} ha`;
function leseRadius(s) {
  const m = String(s != null ? s : "").trim().match(/^(\d{1,3}(?:\.\d{3})+|\d+)(?:,\d+)?\s*(?:m|Meter)?$/i), r = m ? +m[1].replace(/\./g, "") : 0;
  return r >= 1 && r <= 2e4 ? r : null;
}

// js/kartenmenu.js
init_util();
var key2 = (b) => b.k ? `<kbd>${b.k}</kbd>` : "";
var inner = (b) => `${b.i || ""}<span>${esc(b.l)}</span>${b.n ? `<em class="kb-n">${b.n}</em>` : ""}${key2(b)}`;
var withKeys = (list) => list.map((b, i2) => ({ k: b.a === "x" ? "Esc" : i2 + 1, ...b }));
var barHTML = (list) => list.map((b) => `<button type="button" class="kb ${b.cls || ""}" data-a="${b.a}"${b.c ? ` style="--c:${b.c}" aria-label="${esc(b.l)}"` : ""}>${b.c ? key2(b) : inner(b)}</button>`).join("");
var swatch = (c) => `<i class="kb-sw" style="--c:${c}"></i>`;
var BARRIER = '<i class="kb-bar"></i>';
function wheel(list, cx, cy, r12, mid) {
  const n = list.length, st = 360 / n, r02 = r12 * 0.33, R3 = Math.PI / 180;
  const pt = (r, a) => `${(cx + r * Math.cos(a * R3)).toFixed(1)} ${(cy + r * Math.sin(a * R3)).toFixed(1)}`;
  let seg = "", lab = "";
  list.forEach((b, k) => {
    const c = -90 + k * st, a = c - st / 2, z = c + st / 2, m = r12 * 0.68;
    seg += `<path data-a="${b.a}" d="M${pt(r12, a)}A${r12} ${r12} 0 0 1 ${pt(r12, z)}L${pt(r02, z)}A${r02} ${r02} 0 0 0 ${pt(r02, a)}Z"/>`;
    lab += `<div class="kr-lab" style="left:${(cx + m * Math.cos(c * R3)).toFixed(1)}px;top:${(cy + m * Math.sin(c * R3)).toFixed(1)}px">${inner(b)}</div>`;
  });
  return `<svg class="kr-ring">${seg}<circle data-a="${mid === "✕" ? "x" : "back"}" cx="${cx}" cy="${cy}" r="${(r02 - 3).toFixed(1)}"/></svg>${lab}
    <div class="kr-mid" style="left:${cx}px;top:${cy}px">${mid}</div>`;
}
function openHere({ wrap, x, y, rad: rad2, menus, pick, onClose, held }) {
  const el2 = document.createElement("div");
  el2.className = "here" + (rad2 ? " rad" : "");
  wrap.append(el2);
  const W = wrap.clientWidth, H2 = wrap.clientHeight;
  let level = "here", free = !held;
  const show3 = () => {
    const list = withKeys(menus(level)), main = level === "here";
    if (rad2) {
      const r = Math.min(214, (Math.min(W, H2) - 16) / 2), c = (v, max) => Math.min(Math.max(v, r + 8), max - r - 8);
      const cx = c(x, W), cy = c(y, H2), off = Math.hypot(cx - x, cy - y) > 4;
      el2.classList.toggle("klein", r < 190);
      el2.innerHTML = wheel(list, cx, cy, r, main ? "✕" : "‹") + (off ? `<div class="here-dot" style="left:${x}px;top:${y}px"></div>` : "");
      return;
    }
    el2.innerHTML = `<div class="here-dot" style="left:${x}px;top:${y}px"></div><div class="here-box"><b>${main ? "Was ist hier?" : "Was willst du einzeichnen?"}</b>
      <div class="here-grid">${barHTML(list)}</div><button type="button" class="kb quer" data-a="${main ? "x" : "back"}">${main ? "Abbrechen" : "Zurück"}<kbd>Esc</kbd></button></div>`;
    const box = el2.querySelector(".here-box"), bw = box.offsetWidth, bh = box.offsetHeight, g = 52;
    const l = x + g + bw <= W - 8 ? x + g : x - g - bw >= 8 ? x - g - bw : Math.min(Math.max(x - bw / 2, 8), W - bw - 8);
    const side = l >= x + g || l + bw <= x - g;
    const t = side ? y - bh / 2 : y + g + bh <= H2 - 8 ? y + g : y - g - bh;
    box.style.left = l + "px";
    box.style.top = Math.min(Math.max(t, 8), Math.max(8, H2 - bh - 8)) + "px";
  };
  const close2 = () => {
    if (!el2.isConnected) return;
    el2.remove();
    removeEventListener("pointerup", up);
    removeEventListener("pointercancel", up);
    onClose == null ? void 0 : onClose();
  };
  const up = () => setTimeout(() => {
    free = true;
  }, 80);
  if (held) {
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);
  }
  el2.addEventListener("contextmenu", (e) => e.preventDefault());
  const choose = (a) => {
    if (a === "back") {
      level = "here";
      return show3();
    }
    if (a == null ? void 0 : a.startsWith("m:")) {
      level = a.slice(2);
      return show3();
    }
    close2();
    if (a && a !== "x") pick(a);
  };
  el2.addEventListener("click", (e) => {
    var _a7;
    const a = (_a7 = e.target.closest("[data-a]")) == null ? void 0 : _a7.dataset.a;
    if (free && (a || !e.target.closest(".here-box"))) choose(a);
  });
  show3();
  return { close: close2, key(k) {
    const b = k === "Escape" ? { a: level === "here" ? "x" : "back" } : menus(level)[k - 1];
    if (b) choose(b.a);
  } };
}
function mapGestures(wrap, { canHold, onHold, onTwoTap }) {
  const pts = /* @__PURE__ */ new Map();
  let timer2 = 0, two = null;
  const onMap = (t) => {
    var _a7;
    return (_a7 = t.closest) == null ? void 0 : _a7.call(t, "#map, #mapDraw");
  };
  const stop = () => {
    clearTimeout(timer2);
    timer2 = 0;
  };
  wrap.addEventListener("pointerdown", (e) => {
    if (!onMap(e.target)) return;
    if (e.isPrimary) pts.clear();
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    stop();
    if (pts.size === 2 && e.pointerType === "touch") {
      two = { t: Date.now(), ok: true };
      return;
    }
    if (pts.size > 1) {
      two = null;
      return;
    }
    two = null;
    if (e.button > 0 || e.target.closest(".leaflet-marker-icon, .leaflet-control") || !canHold()) return;
    timer2 = setTimeout(() => {
      timer2 = 0;
      if (!canHold()) return;
      const r = wrap.getBoundingClientRect();
      onHold(e.clientX - r.left, e.clientY - r.top, true);
    }, 500);
  }, true);
  addEventListener("pointermove", (e) => {
    const p = pts.get(e.pointerId);
    if (!p || Math.hypot(e.clientX - p[0], e.clientY - p[1]) < 14) return;
    stop();
    if (two) two.ok = false;
  }, true);
  const end = (e) => {
    if (!pts.delete(e.pointerId)) return;
    stop();
    if (e.type === "pointercancel") two = null;
    if (!pts.size && two) {
      const t = two;
      two = null;
      if (t.ok && Date.now() - t.t < 350) onTwoTap();
    }
  };
  addEventListener("pointerup", end, true);
  addEventListener("pointercancel", end, true);
  wrap.addEventListener("contextmenu", (e) => {
    if (!onMap(e.target)) return;
    e.preventDefault();
    if (e.pointerType === "touch" || pts.size && e.button !== 2 || e.target.closest(".leaflet-marker-icon") || !canHold()) return;
    stop();
    const r = wrap.getBoundingClientRect();
    onHold(e.clientX - r.left, e.clientY - r.top, false);
  });
}

// js/hydranten.js
var KEY2 = "lk:hyd2";
var CELL = 0.02;
var MAX_AGE = 30 * 864e5;
var APIS = ["https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter"];
var SEL = (f) => `(node["emergency"~"^(fire_hydrant|suction_point|water_tank|fire_water_pond)$"]${f};node["highway"="emergency_access_point"]${f};);`;
try {
  localStorage.removeItem("lk:hyd");
} catch (e) {
}
async function query(q, ms) {
  for (const url of APIS) {
    const ac2 = new AbortController(), to = setTimeout(() => ac2.abort(), ms);
    try {
      const r = await fetch(url, { method: "POST", body: "data=" + encodeURIComponent(q), headers: { "Content-Type": "application/x-www-form-urlencoded" }, signal: ac2.signal });
      if (r.ok) return (await r.json()).elements || [];
    } catch (e) {
    } finally {
      clearTimeout(to);
    }
  }
  return null;
}
var db3 = null;
function load2() {
  if (db3) return db3;
  try {
    db3 = JSON.parse(localStorage.getItem(KEY2)) || { cells: {} };
  } catch (e) {
    db3 = { cells: {} };
  }
  return db3;
}
function save() {
  const d = load2(), keys = Object.keys(d.cells);
  if (keys.length > 400) keys.sort((a, b) => d.cells[a].t - d.cells[b].t).slice(0, keys.length - 400).forEach((k) => delete d.cells[k]);
  try {
    localStorage.setItem(KEY2, JSON.stringify(d));
  } catch (e) {
  }
}
var ck = (i2, j) => `${i2},${j}`;
function cellsOf(s, w, n, e) {
  const out = [];
  for (let i2 = Math.floor(s / CELL); i2 <= Math.floor(n / CELL); i2++) for (let j = Math.floor(w / CELL); j <= Math.floor(e / CELL); j++) out.push([i2, j]);
  return out;
}
var KIND = (t) => t.highway === "emergency_access_point" ? "rtp" : t.emergency === "fire_hydrant" ? { underground: "uh", pillar: "ueh", wall: "wh", pipe: "rohr" }[t["fire_hydrant:type"]] || "h" : t.emergency === "suction_point" ? "saug" : t.emergency === "water_tank" ? "tank" : t.emergency === "fire_water_pond" ? "teich" : "h";
function pack(el2) {
  const t = el2.tags || {};
  return [
    el2.id,
    +el2.lat.toFixed(6),
    +el2.lon.toFixed(6),
    KIND(t),
    t["fire_hydrant:diameter"] || t.diameter || "",
    t.ref || t["fire_hydrant:ref"] || "",
    [
      t["fire_hydrant:pressure"] && "Druck " + t["fire_hydrant:pressure"],
      t.flow_rate && "Leistung " + t.flow_rate,
      t["water_tank:volume"] || t.volume ? "Volumen " + (t["water_tank:volume"] || t.volume) : "",
      t.couplings && "Kupplungen " + t.couplings + (t["couplings:type"] ? " " + t["couplings:type"] : ""),
      t.water_source && "Quelle " + t.water_source,
      t.operator,
      t.note || t.description
    ].filter(Boolean).join(" · ")
  ];
}
var busy3 = false;
async function ensure(b) {
  if (busy3 || navigator.onLine === false) return false;
  const d = load2(), now = Date.now();
  const miss = cellsOf(b.s, b.w, b.n, b.e).filter(([i2, j]) => !d.cells[ck(i2, j)] || now - d.cells[ck(i2, j)].t > MAX_AGE);
  if (!miss.length || miss.length > 64) return false;
  const s = Math.min(...miss.map((c) => c[0])) * CELL, n = (Math.max(...miss.map((c) => c[0])) + 1) * CELL;
  const w = Math.min(...miss.map((c) => c[1])) * CELL, e = (Math.max(...miss.map((c) => c[1])) + 1) * CELL;
  const q = `[out:json][timeout:25];${SEL(`(${s.toFixed(4)},${w.toFixed(4)},${n.toFixed(4)},${e.toFixed(4)})`)}out body;`;
  busy3 = true;
  try {
    const els = await query(q, 2e4);
    if (!els) return false;
    for (const [i2, j] of cellsOf(s + 1e-9, w + 1e-9, n - 1e-9, e - 1e-9)) d.cells[ck(i2, j)] = { t: now, h: [] };
    for (const el2 of els) {
      if (el2.lat == null) continue;
      const c = d.cells[ck(Math.floor(el2.lat / CELL), Math.floor(el2.lon / CELL))];
      if (c) c.h.push(pack(el2));
    }
    save();
    return true;
  } catch (e2) {
    return false;
  } finally {
    busy3 = false;
  }
}
var NEAR_R = 350;
var NEAR_GRID = 2e-3;
var nearBusy = /* @__PURE__ */ new Set();
async function near(ll) {
  if (!ll || navigator.onLine === false) return false;
  const d = load2();
  d.near || (d.near = {});
  ll = [Math.round(ll[0] / NEAR_GRID) * NEAR_GRID, Math.round(ll[1] / NEAR_GRID) * NEAR_GRID];
  const k = `${ll[0].toFixed(3)},${ll[1].toFixed(3)}`;
  if (nearBusy.has(k) || d.near[k] && Date.now() - d.near[k].t < MAX_AGE) return false;
  const c = d.cells[ck(Math.floor(ll[0] / CELL), Math.floor(ll[1] / CELL))];
  if (c && Date.now() - c.t < MAX_AGE) return false;
  nearBusy.add(k);
  try {
    const els = await query(`[out:json][timeout:10];${SEL(`(around:${NEAR_R},${ll[0].toFixed(3)},${ll[1].toFixed(3)})`)}out body;`, 8e3);
    if (!els) return false;
    d.near[k] = { t: Date.now(), h: els.filter((el2) => el2.lat != null).map(pack) };
    const ks = Object.keys(d.near);
    if (ks.length > 50) ks.sort((a, b) => d.near[a].t - d.near[b].t).slice(0, ks.length - 50).forEach((x) => delete d.near[x]);
    save();
    return true;
  } finally {
    nearBusy.delete(k);
  }
}
function within(b) {
  var _a7;
  const d = load2(), out = [], seen2 = /* @__PURE__ */ new Set();
  const add = (h) => {
    if (!seen2.has(h[0]) && h[1] >= b.s && h[1] <= b.n && h[2] >= b.w && h[2] <= b.e) {
      seen2.add(h[0]);
      out.push(h);
    }
  };
  for (const [i2, j] of cellsOf(b.s, b.w, b.n, b.e)) (((_a7 = d.cells[ck(i2, j)]) == null ? void 0 : _a7.h) || []).forEach(add);
  for (const v of Object.values(d.near || {})) v.h.forEach(add);
  return out;
}
var KIND_NAME = { uh: "Unterflurhydrant", ueh: "Überflurhydrant", wh: "Wandhydrant", rohr: "Steigrohr/Saugrohr", h: "Hydrant", saug: "Saugstelle", tank: "Löschwasserbehälter", teich: "Löschteich", rtp: "Rettungstreffpunkt" };

// js/detect.js
function detectRoof(rgba, inside, w, h) {
  const N = w * h;
  const dist2 = new Float32Array(N);
  for (let i2 = 0; i2 < N; i2++) dist2[i2] = inside[i2] ? 1e9 : 0;
  chamfer(dist2, w, h);
  let maxD = 0;
  for (let i2 = 0; i2 < N; i2++) if (dist2[i2] > maxD) maxD = dist2[i2];
  if (maxD < 4) return null;
  const F3 = new Float32Array(N * 3);
  for (let i2 = 0; i2 < N; i2++) {
    const r2 = rgba[i2 * 4], g = rgba[i2 * 4 + 1], b = rgba[i2 * 4 + 2];
    F3[i2 * 3] = 0.299 * r2 + 0.587 * g + 0.114 * b;
    F3[i2 * 3 + 1] = (r2 - g) * 1.2;
    F3[i2 * 3 + 2] = ((r2 + g) / 2 - b) * 1.2;
  }
  const F1 = F3.slice();
  blurFeatures(F1, w, h, 1);
  const tex = localStd(F3, w, h, 2);
  blurFeatures(F3, w, h, 2);
  const K = 4, idx = [];
  for (let i2 = 0; i2 < N; i2 += 2) if (inside[i2]) idx.push(i2);
  if (idx.length < 50) return null;
  const C2 = [];
  let ci = 0;
  for (let i2 = 0; i2 < N; i2++) if (dist2[i2] > dist2[ci]) ci = i2;
  C2.push([F3[ci * 3], F3[ci * 3 + 1], F3[ci * 3 + 2]]);
  for (let k = 1; k < K; k++) {
    const j = idx[Math.floor(k / K * idx.length)];
    C2.push([F3[j * 3], F3[j * 3 + 1], F3[j * 3 + 2]]);
  }
  const lab = new Int8Array(N).fill(-1);
  for (let it = 0; it < 10; it++) {
    const S2 = C2.map(() => [0, 0, 0, 0]);
    for (const i2 of idx) {
      let bk = 0, bd = Infinity;
      for (let k = 0; k < K; k++) {
        const d = (F3[i2 * 3] - C2[k][0]) ** 2 + (F3[i2 * 3 + 1] - C2[k][1]) ** 2 + (F3[i2 * 3 + 2] - C2[k][2]) ** 2;
        if (d < bd) {
          bd = d;
          bk = k;
        }
      }
      lab[i2] = bk;
      const s = S2[bk];
      s[0] += F3[i2 * 3];
      s[1] += F3[i2 * 3 + 1];
      s[2] += F3[i2 * 3 + 2];
      s[3]++;
    }
    for (let k = 0; k < K; k++) if (S2[k][3]) C2[k] = [S2[k][0] / S2[k][3], S2[k][1] / S2[k][3], S2[k][2] / S2[k][3]];
  }
  for (let i2 = 0; i2 < N; i2++) {
    if (!inside[i2]) continue;
    let bk = 0, bd = Infinity;
    for (let k = 0; k < K; k++) {
      const d = (F3[i2 * 3] - C2[k][0]) ** 2 + (F3[i2 * 3 + 1] - C2[k][1]) ** 2 + (F3[i2 * 3 + 2] - C2[k][2]) ** 2;
      if (d < bd) {
        bd = d;
        bk = k;
      }
    }
    lab[i2] = bk;
  }
  const core = new Float64Array(K), rim = new Float64Array(K);
  for (let i2 = 0; i2 < N; i2++) {
    if (lab[i2] < 0) continue;
    if (dist2[i2] > maxD * 0.45) core[lab[i2]]++;
    else if (dist2[i2] < maxD * 0.15) rim[lab[i2]]++;
  }
  let roof = 0, bs = -1;
  for (let k = 0; k < K; k++) {
    const s = core[k] / (1 + rim[k] * 0.35);
    if (s > bs) {
      bs = s;
      roof = k;
    }
  }
  let B = new Uint8Array(N);
  const coreTot = core.reduce((x, y) => x + y, 0) || 1;
  const use = new Uint8Array(K);
  use[roof] = 1;
  for (let k = 0; k < K; k++) {
    if (k === roof) continue;
    const d = Math.hypot(C2[k][1] - C2[roof][1], C2[k][2] - C2[roof][2]);
    if (d < 18 && core[k] > rim[k] * 1.5 || core[k] / coreTot > 0.12 && core[k] > rim[k] * 1.2) use[k] = 1;
  }
  const far = (i2, c) => (F3[i2 * 3] - c[0]) ** 2 + (F3[i2 * 3 + 1] - c[1]) ** 2 + (F3[i2 * 3 + 2] - c[2]) ** 2 > 32 * 32;
  for (let k = 0; k < K; k++) if (k !== roof && C2[k][0] < 70 && !(C2[roof][0] < 95 && C2[roof][0] - C2[k][0] < 30) && !sameHue(C2[k], C2[roof])) use[k] = 0;
  for (let i2 = 0; i2 < N; i2++) B[i2] = lab[i2] >= 0 && use[lab[i2]] && !far(i2, C2[lab[i2]]) ? 1 : 0;
  let pv = new Uint8Array(N);
  for (let i2 = 0; i2 < N; i2++) if (inside[i2] && (isPV(F3, i2) || F3[i2 * 3] < 70 && Math.abs(F3[i2 * 3 + 1]) < 12 && F3[i2 * 3 + 2] < 8 && F3[i2 * 3 + 2] > -14 && tex[i2] > 14)) pv[i2] = 1;
  pv = dilate(erode(pv, w, h, 2), w, h, 2);
  if (!isPVc(C2[roof])) {
    for (let i2 = 0; i2 < N; i2++) if (pv[i2]) B[i2] = 1;
  }
  const r = Math.max(2, Math.round(Math.sqrt(idx.length * 2) / 60));
  B = erode(dilate(B, w, h, r), w, h, r);
  const ro = Math.max(2, Math.round(r * 1.5));
  B = dilate(erode(B, w, h, ro), w, h, ro);
  for (let i2 = 0; i2 < N; i2++) if (!inside[i2]) B[i2] = 0;
  const comp = new Int32Array(N).fill(-1);
  let best = -1, bestScore = 0, nc = 0;
  const q = new Int32Array(N);
  for (let s = 0; s < N; s++) {
    if (!B[s] || comp[s] >= 0) continue;
    let qh2 = 0, qt2 = 0, cnt = 0, sc = 0;
    q[qt2++] = s;
    comp[s] = nc;
    while (qh2 < qt2) {
      const i2 = q[qh2++];
      cnt++;
      sc += dist2[i2];
      const x = i2 % w, y = i2 / w | 0;
      if (x > 0 && B[i2 - 1] && comp[i2 - 1] < 0) {
        comp[i2 - 1] = nc;
        q[qt2++] = i2 - 1;
      }
      if (x < w - 1 && B[i2 + 1] && comp[i2 + 1] < 0) {
        comp[i2 + 1] = nc;
        q[qt2++] = i2 + 1;
      }
      if (y > 0 && B[i2 - w] && comp[i2 - w] < 0) {
        comp[i2 - w] = nc;
        q[qt2++] = i2 - w;
      }
      if (y < h - 1 && B[i2 + w] && comp[i2 + w] < 0) {
        comp[i2 + w] = nc;
        q[qt2++] = i2 + w;
      }
    }
    if (sc > bestScore) {
      bestScore = sc;
      best = nc;
    }
    nc++;
  }
  if (best < 0) return null;
  const M = new Uint8Array(N);
  let area2 = 0;
  for (let i2 = 0; i2 < N; i2++) if (comp[i2] === best) {
    M[i2] = 1;
    area2++;
  }
  const out = new Uint8Array(N);
  let qh = 0, qt = 0;
  for (let x = 0; x < w; x++) for (const y of [0, h - 1]) {
    const i2 = y * w + x;
    if (!M[i2] && !out[i2]) {
      out[i2] = 1;
      q[qt++] = i2;
    }
  }
  for (let y = 0; y < h; y++) for (const x of [0, w - 1]) {
    const i2 = y * w + x;
    if (!M[i2] && !out[i2]) {
      out[i2] = 1;
      q[qt++] = i2;
    }
  }
  while (qh < qt) {
    const i2 = q[qh++], x = i2 % w, y = i2 / w | 0;
    for (const j of [x > 0 ? i2 - 1 : -1, x < w - 1 ? i2 + 1 : -1, y > 0 ? i2 - w : -1, y < h - 1 ? i2 + w : -1]) if (j >= 0 && !M[j] && !out[j]) {
      out[j] = 1;
      q[qt++] = j;
    }
  }
  for (let i2 = 0; i2 < N; i2++) if (!out[i2] && !M[i2]) {
    M[i2] = 1;
    area2++;
  }
  refineEdge(M, F1, inside, w, h, pv, C2.filter((c, k) => !use[k] && !isPVc(c)));
  keepLargest(M, w, h);
  area2 = 0;
  for (let i2 = 0; i2 < N; i2++) area2 += M[i2];
  let cTot = 0, cHit = 0;
  for (let i2 = 0; i2 < N; i2++) if (dist2[i2] > maxD * 0.5) {
    cTot++;
    if (M[i2]) cHit++;
  }
  if (cTot && cHit / cTot < 0.6) return null;
  let lassoArea = 0;
  for (let i2 = 0; i2 < N; i2++) if (inside[i2]) lassoArea++;
  const ratio = area2 / lassoArea;
  if (ratio < 0.08 || ratio > 0.97) return null;
  const contour = trace(M, w, h);
  return contour && contour.length > 8 ? { pts: contour, ratio } : null;
}
function keepLargest(M, w, h) {
  const N = w * h, comp = new Int32Array(N).fill(-1), q = new Int32Array(N), size = [];
  for (let s = 0; s < N; s++) {
    if (!M[s] || comp[s] >= 0) continue;
    const c = size.length;
    let qh = 0, qt = 0;
    q[qt++] = s;
    comp[s] = c;
    while (qh < qt) {
      const i2 = q[qh++], x = i2 % w;
      for (const j of [x > 0 ? i2 - 1 : -1, x < w - 1 ? i2 + 1 : -1, i2 - w, i2 + w]) if (j >= 0 && j < N && M[j] && comp[j] < 0) {
        comp[j] = c;
        q[qt++] = j;
      }
    }
    size.push(qt);
  }
  if (size.length < 2) return;
  const best = size.indexOf(Math.max(...size));
  for (let i2 = 0; i2 < N; i2++) if (M[i2] && comp[i2] !== best) M[i2] = 0;
}
function localStd(F3, w, h, r) {
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let s = 0, q = 0, n = 0;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const xx = x + dx, yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
      const v = F3[(yy * w + xx) * 3];
      s += v;
      q += v * v;
      n++;
    }
    out[y * w + x] = Math.sqrt(Math.max(0, q / n - (s / n) ** 2));
  }
  return out;
}
function sameHue(a, b) {
  const ca = Math.hypot(a[1], a[2]), cb = Math.hypot(b[1], b[2]);
  if (ca < 6 || cb < 10) return false;
  let d = Math.abs(Math.atan2(a[2], a[1]) - Math.atan2(b[2], b[1]));
  if (d > Math.PI) d = 2 * Math.PI - d;
  return d < 0.6;
}
var isPVc = (c) => c[0] < 95 && c[2] < -14;
var isPV = (F3, i2) => F3[i2 * 3] < 95 && F3[i2 * 3 + 2] < -14;
function refineEdge(M, F3, inside, w, h, pv, extraBg = []) {
  const N = w * h, inner2 = erode(M, w, h, 4), outer = dilate(M, w, h, 4);
  const mi = [0, 0, 0, 0], mo = [0, 0, 0, 0];
  for (let i2 = 0; i2 < N; i2++) {
    const t = inner2[i2] ? mi : !outer[i2] && inside[i2] ? mo : null;
    if (t) {
      t[0] += F3[i2 * 3];
      t[1] += F3[i2 * 3 + 1];
      t[2] += F3[i2 * 3 + 2];
      t[3]++;
    }
  }
  if (mi[3] < 20 || mo[3] < 20) return;
  const band = dilate(M, w, h, 7), mb = [0, 0, 0, 0];
  for (let i2 = 0; i2 < N; i2++) if (band[i2] && !outer[i2] && inside[i2]) {
    mb[0] += F3[i2 * 3];
    mb[1] += F3[i2 * 3 + 1];
    mb[2] += F3[i2 * 3 + 2];
    mb[3]++;
  }
  const ci = mi.slice(0, 3).map((v) => v / mi[3]);
  const bgs = [mo.slice(0, 3).map((v) => v / mo[3])];
  if (mb[3] > 20) bgs.push(mb.slice(0, 3).map((v) => v / mb[3]));
  const minL = Math.min(ci[0], ...bgs.map((c) => c[0])) - 20;
  bgs.push(...extraBg.filter((c) => c[0] < minL));
  const d2 = (i2, c) => (F3[i2 * 3] - c[0]) ** 2 + (F3[i2 * 3 + 1] - c[1]) ** 2 + (F3[i2 * 3 + 2] - c[2]) ** 2;
  const R3 = new Uint8Array(N);
  for (let i2 = 0; i2 < N; i2++) {
    if (inner2[i2]) {
      R3[i2] = 1;
      continue;
    }
    if (!outer[i2] || !inside[i2]) continue;
    const dr2 = d2(i2, ci), db6 = Math.min(...bgs.map((c) => d2(i2, c)));
    R3[i2] = dr2 < db6 || pv && pv[i2] ? 1 : 0;
  }
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i2 = y * w + x;
    if (inner2[i2] || !outer[i2]) {
      M[i2] = R3[i2];
      continue;
    }
    let s = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s += R3[i2 + dy * w + dx];
    M[i2] = s >= 5 || M[i2] && F3[i2 * 3] < 75 ? 1 : 0;
  }
}
function chamfer(d, w, h) {
  const a = 1, b = 1.414;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i2 = y * w + x;
    if (!d[i2]) continue;
    let v = d[i2];
    if (x > 0) v = Math.min(v, d[i2 - 1] + a);
    if (y > 0) {
      v = Math.min(v, d[i2 - w] + a);
      if (x > 0) v = Math.min(v, d[i2 - w - 1] + b);
      if (x < w - 1) v = Math.min(v, d[i2 - w + 1] + b);
    }
    if (x === 0 || y === 0 || x === w - 1 || y === h - 1) v = Math.min(v, 1);
    d[i2] = v;
  }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
    const i2 = y * w + x;
    if (!d[i2]) continue;
    let v = d[i2];
    if (x < w - 1) v = Math.min(v, d[i2 + 1] + a);
    if (y < h - 1) {
      v = Math.min(v, d[i2 + w] + a);
      if (x < w - 1) v = Math.min(v, d[i2 + w + 1] + b);
      if (x > 0) v = Math.min(v, d[i2 + w - 1] + b);
    }
    d[i2] = v;
  }
}
function blurFeatures(F3, w, h, r) {
  const tmp = new Float32Array(F3.length);
  for (let pass = 0; pass < 2; pass++) {
    const src = pass ? tmp : F3, dst = pass ? F3 : tmp;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      for (let c = 0; c < 3; c++) {
        let s = 0, n = 0;
        for (let k = -r; k <= r; k++) {
          const xx = pass ? x : x + k, yy = pass ? y + k : y;
          if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
          s += src[(yy * w + xx) * 3 + c];
          n++;
        }
        dst[(y * w + x) * 3 + c] = s / n;
      }
    }
  }
}
function morph(B, w, h, r, isDilate) {
  const T = new Uint8Array(B.length), O = new Uint8Array(B.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let v = isDilate ? 0 : 1;
    for (let k = -r; k <= r; k++) {
      const xx = x + k;
      const b = xx < 0 || xx >= w ? 0 : B[y * w + xx];
      if (isDilate ? b : !b) {
        v = isDilate ? 1 : 0;
        break;
      }
    }
    T[y * w + x] = v;
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let v = isDilate ? 0 : 1;
    for (let k = -r; k <= r; k++) {
      const yy = y + k;
      const b = yy < 0 || yy >= h ? 0 : T[yy * w + x];
      if (isDilate ? b : !b) {
        v = isDilate ? 1 : 0;
        break;
      }
    }
    O[y * w + x] = v;
  }
  return O;
}
var dilate = (B, w, h, r) => morph(B, w, h, r, true);
var erode = (B, w, h, r) => morph(B, w, h, r, false);
function trace(M, w, h) {
  let s = -1;
  for (let i2 = 0; i2 < M.length; i2++) if (M[i2]) {
    s = i2;
    break;
  }
  if (s < 0) return null;
  const dirs = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  const at3 = (x2, y2) => x2 >= 0 && y2 >= 0 && x2 < w && y2 < h && M[y2 * w + x2];
  let x = s % w, y = s / w | 0, d = 7;
  const sx = x, sy2 = y, pts = [];
  for (let n = 0; n < 2e5; n++) {
    pts.push([x + 0.5, y + 0.5]);
    let found = false;
    for (let k = 0; k < 8; k++) {
      const dd = (d + 6 + k) % 8, nx = x + dirs[dd][0], ny = y + dirs[dd][1];
      if (at3(nx, ny)) {
        x = nx;
        y = ny;
        d = dd;
        found = true;
        break;
      }
    }
    if (!found || x === sx && y === sy2 && pts.length > 2) break;
  }
  return pts;
}

// js/floormode.js
init_state();

// js/planrooms.js
init_util();
var cache3 = /* @__PURE__ */ new Map();
async function raster(bg) {
  if (cache3.has(bg.src)) return cache3.get(bg.src);
  const img = await loadImage(bg.src);
  const W = img.naturalWidth, H2 = img.naturalHeight;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H2;
  const cx = cv.getContext("2d", { willReadFrequently: true });
  cx.fillStyle = "#fff";
  cx.fillRect(0, 0, W, H2);
  cx.drawImage(img, 0, 0);
  const d = cx.getImageData(0, 0, W, H2).data, dark = new Uint8Array(W * H2);
  for (let i2 = 0, j = 0; j < dark.length; i2 += 4, j++) {
    const r = d[i2], g = d[i2 + 1], b = d[i2 + 2], lum = 0.299 * r + 0.587 * g + 0.114 * b;
    dark[j] = lum < 120 || lum < 150 && Math.max(r, g, b) - Math.min(r, g, b) < 40 ? 1 : 0;
  }
  const res = { W, H: H2, dark, grown: /* @__PURE__ */ new Map() };
  if (cache3.size > 4) cache3.delete(cache3.keys().next().value);
  cache3.set(bg.src, res);
  return res;
}
function dilate2(src, W, H2, r) {
  if (r < 1) return src;
  const tmp = new Uint8Array(W * H2), out = new Uint8Array(W * H2);
  for (let y = 0; y < H2; y++) {
    let cnt = 0;
    const o = y * W;
    for (let x = 0; x < Math.min(r, W); x++) cnt += src[o + x];
    for (let x = 0; x < W; x++) {
      if (x + r < W) cnt += src[o + x + r];
      if (x - r - 1 >= 0) cnt -= src[o + x - r - 1];
      tmp[o + x] = cnt > 0 ? 1 : 0;
    }
  }
  for (let x = 0; x < W; x++) {
    let cnt = 0;
    for (let y = 0; y < Math.min(r, H2); y++) cnt += tmp[y * W + x];
    for (let y = 0; y < H2; y++) {
      if (y + r < H2) cnt += tmp[(y + r) * W + x];
      if (y - r - 1 >= 0) cnt -= tmp[(y - r - 1) * W + x];
      out[y * W + x] = cnt > 0 ? 1 : 0;
    }
  }
  return out;
}
var D8 = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
function trace2(M, W, H2, s) {
  const inM = (x2, y2) => x2 >= 0 && y2 >= 0 && x2 < W && y2 < H2 && M[y2 * W + x2];
  const sx = s % W, sy2 = s / W | 0, pts = [[sx, sy2]];
  let x = sx, y = sy2, b = 4;
  for (let n = 0; n < 4 * (W + H2) * 8; n++) {
    let found = -1;
    for (let k = 1; k <= 8; k++) {
      const d = (b + k) % 8;
      if (inM(x + D8[d][0], y + D8[d][1])) {
        found = d;
        break;
      }
    }
    if (found < 0) break;
    const px = x + D8[(found + 7) % 8][0], py = y + D8[(found + 7) % 8][1];
    x += D8[found][0];
    y += D8[found][1];
    b = D8.findIndex((v) => v[0] === px - x && v[1] === py - y);
    if (b < 0) b = (found + 4) % 8;
    if (x === sx && y === sy2) break;
    pts.push([x, y]);
  }
  return pts;
}
async function detectRoom(bg, wx, wy) {
  const R3 = await raster(bg), { W, H: H2 } = R3;
  const pxm = W / bg.w;
  const px = Math.round((wx - bg.x) * pxm), py = Math.round((wy - bg.y) * H2 / bg.h);
  if (px < 0 || py < 0 || px >= W || py >= H2) return { error: "Außerhalb des Plans" };
  const r = Math.max(1, Math.min(6, Math.round(0.18 * pxm)));
  let bar3 = R3.grown.get(r);
  if (!bar3) {
    bar3 = dilate2(R3.dark, W, H2, r);
    R3.grown.set(r, bar3);
  }
  let s = py * W + px;
  if (bar3[s]) {
    s = -1;
    for (let k = 1; k < 4 * r && s < 0; k++) for (const [dx, dy] of D8) {
      const x = px + dx * k, y = py + dy * k;
      if (x >= 0 && y >= 0 && x < W && y < H2 && !bar3[y * W + x]) {
        s = y * W + x;
        break;
      }
    }
    if (s < 0) return { error: "Bitte in den Raum tippen, nicht auf eine Linie" };
  }
  const seen2 = new Uint8Array(W * H2), q = new Int32Array(W * H2);
  let qh = 0, qt = 0, n = 0;
  const limit = W * H2 * 0.25;
  seen2[s] = 1;
  q[qt++] = s;
  while (qh < qt) {
    const i2 = q[qh++], x = i2 % W;
    n++;
    if (x === 0 || x === W - 1 || i2 < W || i2 >= W * (H2 - 1) || n > limit) return { error: "Raum ist nicht geschlossen (Linien im Plan haben Lücken) – Rechteck über den Raum ziehen" };
    for (const j of [i2 - 1, i2 + 1, i2 - W, i2 + W]) if (!bar3[j] && !seen2[j]) {
      seen2[j] = 1;
      q[qt++] = j;
    }
  }
  if (n / (pxm * pxm) < 0.5) return { error: "Fläche zu klein – bitte weiter in die Raummitte tippen" };
  const M = dilate2(seen2, W, H2, r);
  let first = -1;
  for (let i2 = 0; i2 < M.length; i2++) if (M[i2]) {
    first = i2;
    break;
  }
  const outline = rdp(trace2(M, W, H2, first), 1.6);
  if (outline.length < 3) return { error: "Umriss nicht erkannt" };
  const poly = outline.map(([x, y]) => [+(bg.x + x / pxm).toFixed(3), +(bg.y + y * bg.h / H2).toFixed(3)]);
  return { poly };
}

// js/rooms.js
function floorLevel(e, fl) {
  const n = String(fl.name).trim().toUpperCase();
  let m;
  if (n === "EG") return 0;
  if (m = n.match(/^(\d+)\.?\s*OG$/)) return +m[1];
  if (m = n.match(/^(\d+)\.?\s*UG$/)) return -m[1];
  if (n === "KG" || n === "UG") return -1;
  const eg = e.floors.findIndex((f) => String(f.name).trim().toUpperCase() === "EG");
  return e.floors.indexOf(fl) - (eg >= 0 ? eg : 0);
}
function nextRoomNr(e, fl) {
  const lv = floorLevel(e, fl);
  let max = 0;
  for (const it of fl.items) if (it.type === "room") {
    const m = String(it.nr).match(/\.(\d+)$/);
    if (m) max = Math.max(max, +m[1]);
  }
  return `${lv}.${String(max + 1).padStart(2, "0")}`;
}
var roomLabel = (r) => [r.nr, r.name].filter(Boolean).join(" ");
function listRooms(e, areaFn) {
  var _a7, _b2;
  const out = [];
  for (const fl of e.floors) for (const it of fl.items) if (it.type === "room") {
    out.push({
      id: it.id,
      nr: it.nr || "",
      name: it.name || "",
      label: roomLabel(it),
      floor: fl.name,
      floorId: fl.id,
      level: floorLevel(e, fl),
      area: areaFn ? areaFn(fl, it) : null,
      x: it.x,
      y: it.y,
      search: ((_a7 = it.search) == null ? void 0 : _a7.n) || 0,
      searchTimes: ((_b2 = it.search) == null ? void 0 : _b2.t) || []
    });
  }
  return out.sort((a, b) => a.level - b.level || String(a.nr).localeCompare(String(b.nr), "de", { numeric: true }));
}
function resolveRoomVars(text, e, areaFn) {
  const rooms = listRooms(e, areaFn);
  return String(text).replace(/\{raum:([^}]+)\}/g, (all, ref) => {
    const m = ref.match(/^(.*?)(?:\.(name|nr|geschoss|flaeche|label|status))?$/);
    const key3 = m[1], field = m[2] || "label";
    const r = rooms.find((x) => x.nr === key3 || x.id === key3) || rooms.find((x) => x.name.toLowerCase() === key3.toLowerCase());
    if (!r) return all;
    return { name: r.name, nr: r.nr, geschoss: r.floor, flaeche: r.area != null ? r.area.toFixed(1).replace(".", ",") + " m²" : "", label: r.label, status: ["nicht durchsucht", "1× durchsucht", "2× durchsucht"][r.search] }[field];
  });
}
var RES = 0.1;
var EXTRA = 0.15;
var cache4 = /* @__PURE__ */ new WeakMap();
function grid(fl, wallW = 0.24) {
  const sig = JSON.stringify(fl.walls.map((w) => [w.a, w.b]));
  const c = cache4.get(fl);
  if (c && c.sig === sig) return c;
  const xs = fl.walls.flatMap((w) => [w.a[0], w.b[0]]), ys = fl.walls.flatMap((w) => [w.a[1], w.b[1]]);
  if (!xs.length) return null;
  const x0 = Math.min(...xs) - 1.5, y0 = Math.min(...ys) - 1.5, x1 = Math.max(...xs) + 1.5, y1 = Math.max(...ys) + 1.5;
  const W = Math.ceil((x1 - x0) / RES), H2 = Math.ceil((y1 - y0) / RES);
  if (W * H2 > 4e6) return null;
  const G = new Uint8Array(W * H2);
  const r = Math.round((wallW / 2 + EXTRA) / RES);
  for (const w of fl.walls) {
    const L3 = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]), n = Math.max(1, Math.ceil(L3 / (RES / 2)));
    for (let k = 0; k <= n; k++) {
      const cx = Math.round((w.a[0] + (w.b[0] - w.a[0]) * k / n - x0) / RES), cy = Math.round((w.a[1] + (w.b[1] - w.a[1]) * k / n - y0) / RES);
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy > r * r) continue;
        const x = cx + dx, y = cy + dy;
        if (x >= 0 && y >= 0 && x < W && y < H2) G[y * W + x] = 1;
      }
    }
  }
  const out = new Uint8Array(W * H2), q = new Int32Array(W * H2);
  let qh = 0, qt = 0;
  const push2 = (i2) => {
    if (!G[i2] && !out[i2]) {
      out[i2] = 1;
      q[qt++] = i2;
    }
  };
  for (let x = 0; x < W; x++) {
    push2(x);
    push2((H2 - 1) * W + x);
  }
  for (let y = 0; y < H2; y++) {
    push2(y * W);
    push2(y * W + W - 1);
  }
  while (qh < qt) {
    const i2 = q[qh++], x = i2 % W;
    if (x > 0) push2(i2 - 1);
    if (x < W - 1) push2(i2 + 1);
    if (i2 >= W) push2(i2 - W);
    if (i2 < W * (H2 - 1)) push2(i2 + W);
  }
  const res = { sig, x0, y0, W, H: H2, G, out, r, wallW, areas: /* @__PURE__ */ new Map() };
  cache4.set(fl, res);
  return res;
}
var cell = (g, x, y) => {
  const cx = Math.round((x - g.x0) / RES), cy = Math.round((y - g.y0) / RES);
  return cx >= 0 && cy >= 0 && cx < g.W && cy < g.H ? cy * g.W + cx : -1;
};
function outerWallIds(fl) {
  const g = grid(fl);
  if (!g) return /* @__PURE__ */ new Set();
  const ids = /* @__PURE__ */ new Set();
  for (const w of fl.walls) {
    const L3 = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]);
    if (L3 < 0.05) continue;
    const u = [(w.b[0] - w.a[0]) / L3, (w.b[1] - w.a[1]) / L3], n = [-u[1], u[0]];
    let hits = 0, tot = 0;
    for (let t = 0.1; t <= 0.9; t += 0.1) {
      const p = [w.a[0] + u[0] * L3 * t, w.a[1] + u[1] * L3 * t];
      for (const s of [1, -1]) {
        const i2 = cell(g, p[0] + n[0] * s * 0.5, p[1] + n[1] * s * 0.5);
        tot++;
        if (i2 < 0 || g.out[i2]) {
          hits++;
          break;
        }
      }
    }
    if (hits >= 5) ids.add(w.id);
  }
  return ids;
}
var inPoly = (x, y, P) => {
  let c = false;
  for (let i2 = 0, j = P.length - 1; i2 < P.length; j = i2++) {
    const [xi, yi] = P[i2], [xj, yj] = P[j];
    if (yi > y !== yj > y && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
};
function polyRegion(it) {
  const P = it.poly;
  let a = 0;
  for (let i2 = 0, j = P.length - 1; i2 < P.length; j = i2++) a += (P[j][0] + P[i2][0]) * (P[j][1] - P[i2][1]);
  return { area: Math.abs(a / 2), seen: null, path: "M" + P.map((q) => `${+q[0].toFixed(2)} ${+q[1].toFixed(2)}`).join("L") + "Z" };
}
function roomRegion(fl, it) {
  var _a7;
  if (((_a7 = it.poly) == null ? void 0 : _a7.length) > 2) return polyRegion(it);
  const g = grid(fl);
  if (!g) return null;
  const k = `${it.x.toFixed(2)},${it.y.toFixed(2)}`;
  if (g.areas.has(k)) return g.areas.get(k);
  let s = cell(g, it.x, it.y), res = null;
  if (s >= 0 && !g.out[s]) {
    if (g.G[s]) {
      s = -1;
      for (let r = 1; r < 6 && s < 0; r++) for (const [dx, dy] of [[r, 0], [-r, 0], [0, r], [0, -r]]) {
        const i2 = cell(g, it.x + dx * RES, it.y + dy * RES);
        if (i2 >= 0 && !g.G[i2] && !g.out[i2]) {
          s = i2;
          break;
        }
      }
    }
    if (s >= 0) {
      const seen2 = new Uint8Array(g.W * g.H), q = [s];
      seen2[s] = 1;
      let n = 0, edge = 0, leak = false;
      while (q.length) {
        const i2 = q.pop();
        n++;
        if (g.out[i2]) {
          leak = true;
          break;
        }
        const x = i2 % g.W;
        let wallNb = false;
        for (const j of [x > 0 ? i2 - 1 : -1, x < g.W - 1 ? i2 + 1 : -1, i2 - g.W, i2 + g.W]) {
          if (j < 0 || j >= g.W * g.H) continue;
          if (g.G[j]) wallNb = true;
          else if (!seen2[j]) {
            seen2[j] = 1;
            q.push(j);
          }
        }
        if (wallNb) edge++;
      }
      if (!leak) {
        const area2 = n * RES * RES + edge * RES * (g.r * RES - g.wallW / 2 + RES / 2);
        const d = Math.max(1, g.r - 1), M = new Uint8Array(g.W * g.H);
        for (let i2 = 0; i2 < seen2.length; i2++) if (seen2[i2]) {
          const x = i2 % g.W, y = i2 / g.W | 0;
          for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) {
            const xx = x + dx, yy = y + dy;
            if (xx >= 0 && yy >= 0 && xx < g.W && yy < g.H && !g.out[yy * g.W + xx]) M[yy * g.W + xx] = 1;
          }
        }
        let path2 = "";
        for (let y = 0; y < g.H; y++) {
          let x = 0;
          while (x < g.W) {
            if (!M[y * g.W + x]) {
              x++;
              continue;
            }
            const a = x;
            while (x < g.W && M[y * g.W + x]) x++;
            path2 += `M${+(g.x0 + (a - 0.5) * RES).toFixed(2)} ${+(g.y0 + (y - 0.5) * RES).toFixed(2)}h${+((x - a) * RES).toFixed(2)}v${RES + 5e-3}h${-((x - a) * RES).toFixed(2)}z`;
          }
        }
        res = { area: area2, seen: seen2, path: path2 };
      }
    }
  }
  g.areas.set(k, res);
  return res;
}
var roomArea = (fl, it) => {
  var _a7, _b2;
  return (_b2 = (_a7 = roomRegion(fl, it)) == null ? void 0 : _a7.area) != null ? _b2 : null;
};
function roomAt(fl, x, y) {
  var _a7;
  for (const it of fl.items) if (it.type === "room" && ((_a7 = it.poly) == null ? void 0 : _a7.length) > 2 && inPoly(x, y, it.poly)) return it;
  const g = grid(fl);
  if (!g) return null;
  const i2 = cell(g, x, y);
  if (i2 < 0) return null;
  for (const it of fl.items) if (it.type === "room" && !it.poly) {
    const r = roomRegion(fl, it);
    if (r && r.seen[i2]) return it;
  }
  return null;
}
var SEARCH = [
  { n: 0, name: "nicht durchsucht", short: "offen", fill: "#c8102e", op: 0.1, mark: "" },
  { n: 1, name: "1× durchsucht", short: "1×", fill: "#f59e0b", op: 0.22, mark: "/" },
  { n: 2, name: "2× durchsucht", short: "2×", fill: "#16a34a", op: 0.22, mark: "X" }
];

// js/floormode.js
init_util();
var WALL = 0.24;
var GRID = 0.25;
var TOOLS3 = [
  { id: "hand", icon: "hand", label: "Bewegen" },
  { id: "sketch", icon: "sketch", label: "Skizze" },
  { id: "wall", icon: "wall", label: "Wand" },
  { id: "door", icon: "door", label: "Tür" },
  { id: "window", icon: "window", label: "Fenster" },
  { id: "stairs", icon: "stairs", label: "Treppe" },
  { id: "room", icon: "room", label: "Raum" },
  { id: "search", icon: "search", label: "Durchsucht" },
  { id: "text", icon: "text", label: "Text" },
  { id: "symbol", icon: "symbol", label: "Zeichen" },
  { id: "eraser", icon: "eraser", label: "Radierer" }
];
var OPEN_NAME = { door: "Tür", window: "Fenster", gate: "Tor", opening: "Öffnung" };
var inited = false;
var tool = "wall";
var placingSym = null;
var floorId = null;
var V2 = { s: 40, ox: 0, oy: 0 };
var drag2 = null;
var preview = null;
var FL = () => {
  var _a7;
  return ((_a7 = S.view) == null ? void 0 : _a7.floors) || S.e.floors;
};
var NORTH = () => {
  var _a7;
  return (S.view ? S.view.north : (_a7 = S.e) == null ? void 0 : _a7.north) || 0;
};
var F2 = () => FL().find((f) => f.id === floorId) || FL()[0];
var BG = (fl) => {
  var _a7, _b2;
  return ((_b2 = (_a7 = S.e) == null ? void 0 : _a7.floorBg) == null ? void 0 : _b2[fl.id]) || null;
};
var bgWort = (bg) => bg.plan ? "Feuerwehrplan" : "Hintergrund";
var PT_M = 0.0254 / 72;
var toW = (p) => [(p[0] - V2.ox) / V2.s, (p[1] - V2.oy) / V2.s];
var snapG = (v) => Math.round(v / GRID) * GRID;
function openFloor() {
  if (!inited) init2();
  if (!S.e.floors.length) S.e.floors.push(blankFloor("EG"));
  if (!FL().some((f) => f.id === floorId)) floorId = (FL().find((f) => f.name === "EG") || FL()[0]).id;
  setTool(F2().walls.length || locked() ? "hand" : "wall");
  requestAnimationFrame(() => {
    fit();
    render();
  });
}
var presenting = () => document.body.dataset.mode === "present";
function init2() {
  inited = true;
  const tb = $("#floorTools");
  tb.innerHTML = TOOLS3.map((t) => `<button class="tool" data-tool="${t.id}" title="${t.label}">${ICON[t.icon]}<span>${t.label}</span></button>`).join("") + `<div class="tool-sep"></div>
      <button class="tool act" data-act="convert" title="Skizze in Grundriss umwandeln">${ICON.magic}<span>Umwandeln</span></button>
      <button class="tool act" data-act="pdf" title="PDF oder Bild auf den Grundriss legen">${ICON.pdf}<span>PDF</span></button>
      <button class="tool act" data-act="dims" title="Maße ein/aus">${ICON.ruler}<span>Maße</span></button>
      <button class="tool act" data-act="rooms" title="Raumliste">${ICON.list}<span>Räume</span></button>
      <button class="tool act" data-act="ghost" title="Geschoss darunter einblenden">${ICON.ghost}<span>Darunter</span></button>
      <button class="tool act" data-act="fit" title="Alles zeigen">${ICON.fit}<span>Einpassen</span></button>`;
  tb.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.tool === "symbol") return openPalette((id) => {
      placingSym = id;
      setTool("symbol");
    });
    if (b.dataset.tool) return setTool(b.dataset.tool);
    const a = b.dataset.act;
    if (a === "convert") convertSketch();
    if (a === "pdf" && !refuse()) pickForFloor();
    if (a === "dims") {
      prefs.dims = !prefs.dims;
      savePrefs();
      render();
    }
    if (a === "ghost") {
      prefs.ghost = !prefs.ghost;
      savePrefs();
      render();
    }
    if (a === "fit") {
      fit();
      render();
    }
    if (a === "rooms") roomListDlg();
  });
  $("#floorCompass").addEventListener("click", () => {
    if (!presenting()) compassDlg();
  });
  $("#floorTabs").addEventListener("click", (e) => {
    const t = e.target.closest("[data-floor]");
    if (t) {
      if (t.dataset.floor === floorId) return presenting() ? (fit(), render()) : floorMenu();
      if (presenting()) {
        floorId = t.dataset.floor;
        fit();
        render();
        return;
      }
      floorId = t.dataset.floor;
      render();
      return;
    }
    if (e.target.closest("[data-act=addfloor]")) addFloorDlg();
  });
  bindGestures();
  new ResizeObserver(() => {
    if (presenting()) fit();
    render();
  }).observe($("#floorSvg"));
  new ResizeObserver(() => {
    if (presenting()) renderPresFloors();
  }).observe($("#presFloors"));
}
function setTool(t) {
  var _a7;
  if (t !== "hand" && refuse()) t = "hand";
  tool = t;
  if (t !== "symbol") placingSym = null;
  $$("#floorTools .tool[data-tool]").forEach((b) => b.classList.toggle("on", b.dataset.tool === t));
  const hint = {
    sketch: "Grundriss frei skizzieren – danach „Umwandeln“",
    wall: "Wände zeichnen – Striche werden automatisch begradigt",
    door: "Auf eine Wand tippen, um eine Tür zu setzen",
    window: "Auf eine Wand tippen, um ein Fenster zu setzen",
    stairs: "Tippen, um eine Treppe zu setzen",
    room: "In einen Raum tippen – oder auf dem Plan ein Rechteck über den Raum ziehen",
    search: "Raum antippen: nicht → 1× → 2× durchsucht (nochmal tippen setzt zurück)",
    text: "Tippen, um einen Text zu setzen",
    symbol: placingSym ? `<span class="chip-sym">${symbolSVG(placingSym)}</span> ${esc(symbolById(placingSym).name)}: tippen zum Setzen` : "",
    eraser: "Über Elemente wischen, um sie zu löschen",
    bgmove: "Plan mit dem Finger verschieben",
    calib: "Eine bekannte Strecke auf dem Plan nachziehen (z. B. Gebäudelänge)"
  }[t];
  const chip = $("#floorChip");
  chip.innerHTML = hint ? `${hint} <button class="chip-x" aria-label="Beenden">✕</button>` : "";
  chip.classList.toggle("hidden", !hint);
  (_a7 = chip.querySelector(".chip-x")) == null ? void 0 : _a7.addEventListener("click", () => setTool("hand"));
}
function contentBounds(fl) {
  const xs = [], ys = [];
  const add = (p) => {
    xs.push(p[0]);
    ys.push(p[1]);
  };
  for (const w of fl.walls) {
    add(w.a);
    add(w.b);
  }
  for (const s of fl.sketch) s.pts.forEach(add);
  for (const it of fl.items) add([it.x, it.y]);
  const bg = BG(fl);
  if (bg) {
    add([bg.x, bg.y]);
    add([bg.x + bg.w, bg.y + bg.h]);
  }
  if (!xs.length) return null;
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}
function fit() {
  const svg = $("#floorSvg");
  const r = svg.getBoundingClientRect();
  if (!r.width) return;
  const b = contentBounds(F2()) || [0, 0, 20, 14];
  const pad = Math.max(2, 0.1 * Math.max(b[2] - b[0], b[3] - b[1])), w = b[2] - b[0] + pad * 2, h = b[3] - b[1] + pad * 2;
  V2.s = clamp(Math.min(r.width / w, r.height / h), 2, 200);
  V2.ox = r.width / 2 - (b[0] + b[2]) / 2 * V2.s;
  V2.oy = r.height / 2 - (b[1] + b[3]) / 2 * V2.s;
  if (presenting()) {
    const k = Math.min(1, (r.height - 60) / r.height);
    V2.s *= k;
    V2.ox = r.width / 2 - (b[0] + b[2]) / 2 * V2.s;
    V2.oy = (r.height - 60) / 2 - (b[1] + b[3]) / 2 * V2.s;
  }
}
var BLUE = {
  bg: "#17447f",
  min: "#285692",
  maj: "#4774b0",
  ink: "#f4f8ff",
  soft: "#c9dcf5",
  line: "#a9d0ff",
  sketch: "#9fbbdc",
  sel: "#ffd23f",
  head: "#ffffff",
  area: [["#e5304a", 0.45], ["#ffb020", 0.42], ["#22c55e", 0.42]]
};
var PAPER = {
  bg: "#ffffff",
  min: "#dfe5ec",
  maj: "#c3ccd6",
  ink: "#1b1d21",
  soft: "#4b5563",
  line: "#3d7bd9",
  sketch: "#7d8894",
  sel: "#c8102e",
  head: "#c8102e",
  area: SEARCH.map((x) => [x.fill, x.op])
};
var lookOf = (fl) => BG(fl) ? PAPER : BLUE;
var C = BLUE;
var LINES = /^(brand|rauch|gefahr-|p-|person$|beschaedigt|zerstoert|blockiert|sammel|fw-(fk|trupp|staffel|gruppe|zug|verband)|at-trupp|rd-einheit|thw-einheit)/;
function render() {
  if (!inited || !S.e || !["floor", "present"].includes(document.body.dataset.mode)) return;
  if (presenting()) return renderPresFloors();
  const svg = $("#floorSvg");
  const r = svg.getBoundingClientRect();
  if (!r.width || !r.height) return;
  const fl = F2();
  const idx = FL().indexOf(fl);
  const below = idx > 0 ? FL()[idx - 1] : null;
  const x0 = -V2.ox / V2.s, y0 = -V2.oy / V2.s, x1 = x0 + r.width / V2.s, y1 = y0 + r.height / V2.s;
  const minor = V2.s >= 14;
  C = lookOf(fl);
  svg.style.background = C.bg;
  svg.style.setProperty("--halo", C.bg);
  svg.innerHTML = `
    <defs>
      <pattern id="gMin" width="1" height="1" patternUnits="userSpaceOnUse"><path d="M1 0H0V1" fill="none" stroke="${C.min}" stroke-width="${1 / V2.s}"/></pattern>
      <pattern id="gMaj" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M5 0H0V5" fill="none" stroke="${C.maj}" stroke-width="${1.4 / V2.s}"/></pattern>
    </defs>
    <g transform="matrix(${V2.s},0,0,${V2.s},${V2.ox},${V2.oy})">
      ${minor ? `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="url(#gMin)"/>` : ""}
      <rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="url(#gMaj)"/>
      ${prefs.ghost && below ? `<g class="ghost" opacity=".35">${wallsSVG(below, { ghost: true })}</g>` : ""}
      ${floorSVG(fl, { dims: prefs.dims, sel: drag2 == null ? void 0 : drag2.sel })}
    </g>
    <g id="fPreview"></g>`;
  renderTabs();
  renderCompass();
  const rms = fl.items.filter((i2) => i2.type === "room"), cap = $("#floorView .pres-cap");
  if (cap) cap.innerHTML = `Innenansicht ${esc(fl.name)}${rms.length ? ` · <span class="srch s0">${rms.filter((r2) => {
    var _a7;
    return !((_a7 = r2.search) == null ? void 0 : _a7.n);
  }).length} offen</span> <span class="srch s1">${rms.filter((r2) => {
    var _a7;
    return ((_a7 = r2.search) == null ? void 0 : _a7.n) === 1;
  }).length} einmal</span> <span class="srch s2">${rms.filter((r2) => {
    var _a7;
    return ((_a7 = r2.search) == null ? void 0 : _a7.n) === 2;
  }).length} zweimal</span>` : ""}`;
  $$("#floorTools [data-act=dims]").forEach((b) => b.classList.toggle("on", prefs.dims));
  $$("#floorTools [data-act=ghost]").forEach((b) => b.classList.toggle("on", prefs.ghost));
  $("#floorTools [data-act=convert]").classList.toggle("pulse", fl.sketch.length > 0);
  $("#floorTools [data-act=convert]").disabled = !fl.sketch.length;
}
var LABK = 1;
function renderPresFloors() {
  const box = $("#presFloors");
  if (!box) return;
  const fls = FL().filter((f) => contentBounds(f));
  if (!fls.length) {
    box.innerHTML = '<div class="pf-empty">Noch kein Grundriss gezeichnet.</div>';
    return;
  }
  const s0 = V2.s;
  V2.s = 40;
  LABK = 1.35;
  const bb = fls.map(contentBounds), pad = 0.6;
  const gw = Math.max(...bb.map((b) => b[2] - b[0])) + pad * 2, gh = Math.max(...bb.map((b) => b[3] - b[1])) + pad * 2 + 0.9;
  const R3 = box.getBoundingClientRect(), n = fls.length;
  let best = 1, bs = 0;
  for (let c = 1; c <= n; c++) {
    const rows = Math.ceil(n / c), k = Math.min((R3.width - 8 * (c + 1)) / c / gw, (R3.height - 8 * (rows + 1)) / rows / gh);
    if (k > bs) {
      bs = k;
      best = c;
    }
  }
  box.style.gridTemplateColumns = `repeat(${best}, minmax(0, 1fr))`;
  box.innerHTML = fls.map((f0, i2) => {
    const f = f0;
    const b = bb[i2], w = b[2] - b[0] + pad * 2, h = b[3] - b[1] + pad * 2;
    const rms = f.items.filter((i3) => i3.type === "room"), done2 = rms.filter((r) => {
      var _a7;
      return (((_a7 = r.search) == null ? void 0 : _a7.n) || 0) > 0;
    }).length;
    return `<figure class="pf"><svg viewBox="${f3(b[0] - pad)} ${f3(b[1] - pad)} ${f3(w)} ${f3(h)}" preserveAspectRatio="xMidYMid meet" style="background:${lookOf(f).bg};--halo:${lookOf(f).bg}">${floorSVG(f, { dims: false })}</svg>
      <figcaption><b>${esc(f.name)}</b>${rms.length ? `<span>${done2}/${rms.length} durchsucht</span>` : ""}</figcaption></figure>`;
  }).join("");
  V2.s = s0;
  LABK = 1;
  const north = NORTH();
  $("#presFloorsN").innerHTML = north ? `<svg viewBox="-34 -40 68 74" width="40" height="44">${compassSVG(0, 0, 26, north, lookOf(fls[Math.min(best, n) - 1]))}</svg>` : "";
}
function renderTabs() {
  const tabs = FL().slice().reverse().map((f) => `<button class="ftab ${f.id === floorId ? "on" : ""}" data-floor="${f.id}">${esc(f.name)}${f.id === floorId ? ' <span class="more">⋯</span>' : ""}</button>`).join("");
  $("#floorTabs").innerHTML = `<button class="ftab add" data-act="addfloor">${ICON.plus}<span>Geschoss</span></button>${tabs}`;
}
function wallInfo(w) {
  const L3 = dist(w.a, w.b) || 1e-9;
  const u = [(w.b[0] - w.a[0]) / L3, (w.b[1] - w.a[1]) / L3];
  return { L: L3, u, n: [-u[1], u[0]], deg: Math.atan2(u[1], u[0]) * 180 / Math.PI };
}
var at = (w, inf, d) => [w.a[0] + inf.u[0] * d, w.a[1] + inf.u[1] * d];
var f3 = (v) => +v.toFixed(3);
function wallsSVG(fl, { ghost = false, sel } = {}) {
  let out = "";
  const col = ghost ? C.line : C.ink;
  for (const w of fl.walls) {
    const inf = wallInfo(w);
    const ops = fl.openings.filter((o) => o.wall === w.id).sort((a, b) => a.pos - b.pos);
    let cur = 0;
    const segs = [];
    for (const o of ops) {
      const s0 = clamp(o.pos - o.w / 2, 0, inf.L), s1 = clamp(o.pos + o.w / 2, 0, inf.L);
      if (s0 > cur) segs.push([cur, s0]);
      cur = Math.max(cur, s1);
    }
    if (cur < inf.L) segs.push([cur, inf.L]);
    const isSel = sel && sel.type === "wall" && sel.id === w.id;
    for (const [s0, s1] of segs) {
      const p = at(w, inf, s0), q = at(w, inf, s1);
      out += `<line x1="${f3(p[0])}" y1="${f3(p[1])}" x2="${f3(q[0])}" y2="${f3(q[1])}" stroke="${isSel ? C.sel : col}" stroke-width="${WALL}" stroke-linecap="butt"/>`;
    }
    for (const p of [w.a, w.b]) out += `<rect x="${-WALL / 2}" y="${-WALL / 2}" width="${WALL}" height="${WALL}" fill="${isSel ? C.sel : col}" transform="translate(${f3(p[0])} ${f3(p[1])}) rotate(${f3(inf.deg)})"/>`;
    if (ghost) continue;
    for (const o of ops) out += openingSVG(w, inf, o, sel && sel.type === "opening" && sel.id === o.id);
  }
  return out;
}
function openingSVG(w, inf, o, isSel) {
  const s0 = clamp(o.pos - o.w / 2, 0, inf.L), s1 = clamp(o.pos + o.w / 2, 0, inf.L);
  const A2 = at(w, inf, s0), B = at(w, inf, s1);
  const col = isSel ? C.sel : C.ink;
  const n = inf.n.map((v) => v * (o.side || 1));
  const P = (p) => `${f3(p[0])} ${f3(p[1])}`;
  const h = WALL / 2;
  const jamb = (p) => `<line x1="${f3(p[0] - inf.n[0] * h)}" y1="${f3(p[1] - inf.n[1] * h)}" x2="${f3(p[0] + inf.n[0] * h)}" y2="${f3(p[1] + inf.n[1] * h)}" stroke="${col}" stroke-width="0.03"/>`;
  if (o.type === "window") {
    const c = [A2, B, B, A2].map((p, i2) => [p[0] + inf.n[0] * h * (i2 < 2 ? 1 : -1), p[1] + inf.n[1] * h * (i2 < 2 ? 1 : -1)]);
    return `<polygon points="${c.map(P).join(" ")}" fill="${C.bg}" stroke="${col}" stroke-width="0.03"/>
      <line x1="${f3(A2[0])}" y1="${f3(A2[1])}" x2="${f3(B[0])}" y2="${f3(B[1])}" stroke="${isSel ? C.sel : C.line}" stroke-width="0.05"/>`;
  }
  if (o.type === "gate" || o.type === "opening") {
    return jamb(A2) + jamb(B) + (o.type === "gate" ? `<line x1="${f3(A2[0])}" y1="${f3(A2[1])}" x2="${f3(B[0])}" y2="${f3(B[1])}" stroke="${col}" stroke-width="0.05" stroke-dasharray="0.2 0.12"/>` : "");
  }
  const H2 = o.flip ? B : A2, E2 = o.flip ? A2 : B;
  const r = dist(A2, B);
  const leaf = [H2[0] + n[0] * r, H2[1] + n[1] * r];
  const v1 = [leaf[0] - H2[0], leaf[1] - H2[1]], v2 = [E2[0] - H2[0], E2[1] - H2[1]];
  const sweep = v1[0] * v2[1] - v1[1] * v2[0] > 0 ? 1 : 0;
  return jamb(A2) + jamb(B) + `<line x1="${P(H2).split(" ")[0]}" y1="${P(H2).split(" ")[1]}" x2="${f3(leaf[0])}" y2="${f3(leaf[1])}" stroke="${col}" stroke-width="0.06"/>
    <path d="M${P(leaf)} A${f3(r)} ${f3(r)} 0 0 ${sweep} ${P(E2)}" fill="none" stroke="${col}" stroke-width="0.025"/>`;
}
function itemSVG(it, isSel, fl) {
  var _a7;
  const selC = isSel ? `stroke="${C.sel}" stroke-width="0.06"` : "";
  if (it.type === "symbol") {
    const s = it.size || 1.2;
    return `<g>${isSel ? `<rect x="${it.x - s / 2 - 0.08}" y="${it.y - s / 2 - 0.08}" width="${s + 0.16}" height="${s + 0.16}" fill="none" ${selC}/>` : ""}
      ${C === BLUE && LINES.test(it.sym) ? `<rect x="${it.x - s / 2 - 0.05}" y="${it.y - s / 2 - 0.05}" width="${s + 0.1}" height="${s + 0.1}" rx="${s * 0.1}" fill="#fff" fill-opacity=".94"/>` : ""}
      <svg x="${it.x - s / 2}" y="${it.y - s / 2}" width="${s}" height="${s}" viewBox="0 0 64 64">${symbolInner(it.sym, { text: it.text })}</svg>
      ${it.label ? `<text x="${it.x}" y="${it.y + s / 2 + 0.32}" font-size="0.3" text-anchor="middle" class="halo" font-weight="700" fill="${C.ink}">${esc(it.label)}</text>` : ""}</g>`;
  }
  if (it.type === "text") {
    return `<text x="${it.x}" y="${it.y}" font-size="${it.size || 0.45}" text-anchor="middle" dominant-baseline="central" class="halo" font-weight="${it.bold === false ? 400 : 700}" fill="${isSel ? C.sel : C.ink}">${esc(it.text)}</text>`;
  }
  if (it.type === "room") {
    const fs = (it.size || 0.45) * LABK, a = fl && prefs.dims ? roomArea(fl, it) : null, col = isSel ? C.sel : C.ink;
    const lines = [it.name ? [it.name, fs, 700] : null, [it.nr, fs * (it.name ? 0.72 : 1), it.name ? 600 : 700], a ? [a.toFixed(1).replace(".", ",") + " m²", fs * 0.62, 400] : null].filter(Boolean);
    const lh = lines.map((l) => l[1] * 1.2), tot = lh.reduce((s, v) => s + v, 0);
    let y = it.y - tot / 2;
    const sn = ((_a7 = it.search) == null ? void 0 : _a7.n) || 0, st = SEARCH[sn], bw = Math.max(String(it.name || "").length, String(it.nr || "").length) * fs * 0.3 + fs * 0.9;
    const badge2 = sn ? `<g transform="translate(${f3(it.x + bw)} ${f3(it.y - tot / 2 + lh[0] / 2)})"><circle r="${f3(fs * 0.62)}" fill="${st.fill}"/><text font-size="${f3(fs * 0.85)}" font-weight="800" fill="#fff" text-anchor="middle" dominant-baseline="central">${st.mark}</text></g>` : "";
    return `<g>${badge2}${lines.map((l, i2) => {
      const yy = y + lh[i2] / 2;
      y += lh[i2];
      return `<text x="${it.x}" y="${f3(yy)}" font-size="${f3(l[1])}" text-anchor="middle" dominant-baseline="central" class="halo" font-weight="${l[2]}" fill="${i2 === 0 || l[2] > 600 ? col : C.soft}">${esc(l[0])}</text>`;
    }).join("")}</g>`;
  }
  if (it.type === "stairs") {
    const w = it.w || 1.2, l = it.l || 3, n = Math.max(2, Math.round(l / 0.28));
    let steps = "";
    for (let i2 = 1; i2 < n; i2++) {
      const y = -l / 2 + l / n * i2;
      steps += `<line x1="${-w / 2}" y1="${f3(y)}" x2="${w / 2}" y2="${f3(y)}" stroke-width="0.025"/>`;
    }
    return `<g transform="translate(${it.x} ${it.y}) rotate(${it.rot || 0})" stroke="${isSel ? C.sel : C.ink}">
      <rect x="${-w / 2}" y="${-l / 2}" width="${w}" height="${l}" fill="${C.bg}" stroke-width="0.05"/>${steps}
      <path d="M0 ${l / 2 - 0.15} V${-l / 2 + 0.2} M-0.18 ${-l / 2 + 0.45} L0 ${-l / 2 + 0.2} L0.18 ${-l / 2 + 0.45}" fill="none" stroke-width="0.05"/></g>`;
  }
  return "";
}
function dimsSVG(fl) {
  let out = "";
  const fs = +Math.max(0.28, 11 / V2.s).toFixed(3);
  for (const w of fl.walls) {
    const inf = wallInfo(w);
    if (inf.L < 0.6) continue;
    let deg = inf.deg;
    let n = inf.n;
    if (deg > 90 || deg <= -90) {
      deg += 180;
      n = n.map((v) => -v);
    }
    let m = [(w.a[0] + w.b[0]) / 2 - n[0] * (fs + 0.12), (w.a[1] + w.b[1]) / 2 - n[1] * (fs + 0.12)];
    const busy9 = (q) => fl.walls.some((x) => x !== w && segDist(q, x.a, x.b) < 0.45);
    for (const sh of [0, 1, -1, 2, -2]) {
      const q = [m[0] + inf.u[0] * sh * 0.9, m[1] + inf.u[1] * sh * 0.9];
      if (Math.abs(sh * 0.9) > inf.L / 2 - 0.4) continue;
      if (!busy9(q)) {
        m = q;
        break;
      }
    }
    out += `<text x="${f3(m[0])}" y="${f3(m[1])}" font-size="${fs}" text-anchor="middle" dominant-baseline="central" fill="${C.line}" class="halo" transform="rotate(${f3(deg)} ${f3(m[0])} ${f3(m[1])})">${inf.L.toFixed(2).replace(".", ",")} m</text>`;
  }
  return out;
}
function floorSVG(fl, { dims = false, sel, look = lookOf(fl) } = {}) {
  var _a7;
  C = look;
  const sk = fl.sketch.map((s) => `<polyline points="${s.pts.map((p) => p.map(f3).join(",")).join(" ")}" fill="none" stroke="${C.sketch}" stroke-width="${Math.max(0.05, 2.2 / V2.s)}" stroke-linecap="round" stroke-linejoin="round"/>`).join("");
  const items2 = fl.items.filter((i2) => i2.type === "stairs").map((i2) => itemSVG(i2, (sel == null ? void 0 : sel.id) === i2.id)).join("");
  const items22 = fl.items.filter((i2) => i2.type !== "stairs").map((i2) => itemSVG(i2, (sel == null ? void 0 : sel.id) === i2.id, fl)).join("");
  const fills = fl.items.filter((i2) => i2.type === "room").map((i2) => {
    var _a8;
    const r = roomRegion(fl, i2), st = C.area[((_a8 = i2.search) == null ? void 0 : _a8.n) || 0];
    return r ? `<path d="${r.path}" fill="${st[0]}" fill-opacity="${st[1]}"/>` : "";
  }).join("");
  const bg = BG(fl), bgs = bg ? `<image href="${bg.src}" x="${f3(bg.x)}" y="${f3(bg.y)}" width="${f3(bg.w)}" height="${f3(bg.h)}" opacity="${(_a7 = bg.op) != null ? _a7 : 0.7}" preserveAspectRatio="none"/>` : "";
  return `${bgs}${fills}${sk}${items2}${wallsSVG(fl, { sel })}${dims ? dimsSVG(fl) : ""}${items22}`;
}
function hitTest(w) {
  const fl = F2(), tol = Math.max(0.25, 14 / V2.s);
  for (const it of [...fl.items].reverse()) {
    if (it.type === "symbol") {
      const s = (it.size || 1.2) / 2 + 0.1;
      if (Math.abs(w[0] - it.x) < s && Math.abs(w[1] - it.y) < s) return { type: "item", id: it.id, it };
    }
    if (it.type === "room") {
      const fs = it.size || 0.45, hw = Math.max(String(it.name || "").length, String(it.nr || "").length, 4) * fs * 0.32 + 0.2;
      if (Math.abs(w[0] - it.x) < hw && Math.abs(w[1] - it.y) < fs * 1.4) return { type: "item", id: it.id, it };
    }
    if (it.type === "text") {
      const fs = it.size || 0.45, hw = String(it.text).length * fs * 0.32 + 0.15;
      if (Math.abs(w[0] - it.x) < hw && Math.abs(w[1] - it.y) < fs * 0.7) return { type: "item", id: it.id, it };
    }
  }
  for (const o of fl.openings) {
    const wall = fl.walls.find((x) => x.id === o.wall);
    if (!wall) continue;
    const inf = wallInfo(wall), c = at(wall, inf, o.pos);
    if (dist(w, c) < o.w / 2 + 0.1) return { type: "opening", id: o.id, o };
  }
  for (const it of [...fl.items].reverse()) {
    if (it.type !== "stairs") continue;
    const a = -(it.rot || 0) * Math.PI / 180, dx = w[0] - it.x, dy = w[1] - it.y;
    const lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);
    if (Math.abs(lx) < (it.w || 1.2) / 2 + 0.05 && Math.abs(ly) < (it.l || 3) / 2 + 0.05) return { type: "item", id: it.id, it };
  }
  let best = null, bd = tol;
  for (const wall of fl.walls) {
    const d = segDist(w, wall.a, wall.b);
    if (d < bd) {
      bd = d;
      best = { type: "wall", id: wall.id, wall };
    }
  }
  if (best) return best;
  for (const s of fl.sketch) for (let i2 = 1; i2 < s.pts.length; i2++) if (segDist(w, s.pts[i2 - 1], s.pts[i2]) < tol) return { type: "sketch", id: s.id };
  return null;
}
function endpointAt(w) {
  const tol = Math.max(0.3, 18 / V2.s);
  let best = null, bd = tol;
  for (const wall of F2().walls) for (const p of [wall.a, wall.b]) {
    const d = dist(w, p);
    if (d < bd) {
      bd = d;
      best = p.slice();
    }
  }
  return best;
}
function bindGestures() {
  const svg = $("#floorSvg");
  let nav0 = null;
  attachGestures(svg, {
    penOnly: () => prefs.penOnly,
    navFirst: (p) => presenting() || tool === "hand" && !hitTest(toW(p)) && !endpointAt(toW(p)),
    onNavStart(c) {
      nav0 = { s: V2.s, w: toW(c) };
    },
    onNav({ c, scale }) {
      V2.s = clamp(nav0.s * scale, 2, 400);
      V2.ox = c[0] - nav0.w[0] * V2.s;
      V2.oy = c[1] - nav0.w[1] * V2.s;
      render();
    },
    onWheel(p, e) {
      const w = toW(p);
      V2.s = clamp(V2.s * Math.pow(1.0018, -e.deltaY), 2, 400);
      V2.ox = p[0] - w[0] * V2.s;
      V2.oy = p[1] - w[1] * V2.s;
      render();
    },
    onStrokeStart(p) {
      if (presenting()) return;
      const w = toW(p);
      if (tool === "hand") {
        const ep = endpointAt(w);
        const hit = hitTest(w);
        if (locked()) drag2 = { kind: "tap", hit, sel: hit };
        else if (hit && hit.type !== "wall" && hit.type !== "sketch") drag2 = { kind: "move", hit, start: w, sel: hit, snap: false };
        else if (ep) drag2 = { kind: "vertex", p: ep, start: w, snap: false };
        else drag2 = { kind: "tap", hit, sel: hit };
        render();
        return;
      }
      if (tool === "eraser") {
        drag2 = { kind: "erase", snap: false };
        eraseAt(w);
        return;
      }
      if (tool === "bgmove") {
        const bg = BG(F2());
        if (bg) drag2 = { kind: "bg", start: w, orig: [bg.x, bg.y], snap: false };
        return;
      }
      if (tool === "calib" || tool === "room") {
        preview = [p];
        $("#fPreview").innerHTML = tool === "room" ? `<rect fill="${C.sel}" fill-opacity=".12" stroke="${C.sel}" stroke-width="2" stroke-dasharray="6 4"/>` : `<line stroke="${C.line}" stroke-width="3" stroke-linecap="round"/>`;
        return;
      }
      if (tool === "sketch" || tool === "wall") {
        preview = [p];
        $("#fPreview").innerHTML = `<polyline fill="none" stroke="${tool === "wall" ? C.ink : C.sketch}" stroke-width="${tool === "wall" ? 3 : 2.2}" stroke-linecap="round" stroke-linejoin="round"/>`;
      }
    },
    onStrokeMove(p) {
      var _a7;
      const w = toW(p);
      if (drag2) {
        if (drag2.kind === "erase") return eraseAt(w);
        if (drag2.kind === "tap") return;
        if (!drag2.snap) {
          snapshot();
          drag2.snap = true;
        }
        const fl = F2();
        if (drag2.kind === "vertex") {
          let np = [snapG(w[0]), snapG(w[1])];
          for (const wall of fl.walls) for (const k of ["a", "b"]) if (dist(wall[k], drag2.p) < 1e-6) wall[k] = np.slice();
          drag2.p = np;
        } else if (drag2.kind === "bg") {
          const bg = BG(fl);
          bg.x = f3(drag2.orig[0] + w[0] - drag2.start[0]);
          bg.y = f3(drag2.orig[1] + w[1] - drag2.start[1]);
        } else if (drag2.kind === "move") {
          const h = drag2.hit;
          if (h.type === "item") {
            const it = fl.items.find((i2) => i2.id === h.id);
            const dx = w[0] - drag2.start[0], dy = w[1] - drag2.start[1];
            drag2.orig || (drag2.orig = [it.x, it.y]);
            it.x = drag2.orig[0] + dx;
            it.y = drag2.orig[1] + dy;
            if (it.poly) {
              drag2.origPoly || (drag2.origPoly = it.poly.map((q) => q.slice()));
              it.poly = drag2.origPoly.map((q) => [f3(q[0] + dx), f3(q[1] + dy)]);
            }
            if (it.type === "stairs") {
              it.x = snapG(it.x);
              it.y = snapG(it.y);
            }
          } else if (h.type === "opening") {
            const o = fl.openings.find((x) => x.id === h.id), wall = fl.walls.find((x) => x.id === o.wall);
            const inf = wallInfo(wall), pr = segProj(w, wall.a, wall.b);
            o.pos = clamp(Math.round(pr.tc * inf.L / 0.05) * 0.05, o.w / 2, inf.L - o.w / 2);
          }
        }
        render();
        return;
      }
      if (preview) {
        preview.push(p);
        const a = preview[0];
        if (tool === "room") {
          const r = $("#fPreview rect");
          r == null ? void 0 : r.setAttribute("x", Math.min(a[0], p[0]));
          r == null ? void 0 : r.setAttribute("y", Math.min(a[1], p[1]));
          r == null ? void 0 : r.setAttribute("width", Math.abs(p[0] - a[0]));
          r == null ? void 0 : r.setAttribute("height", Math.abs(p[1] - a[1]));
        } else if (tool === "calib") {
          const l = $("#fPreview line");
          l == null ? void 0 : l.setAttribute("x1", a[0]);
          l == null ? void 0 : l.setAttribute("y1", a[1]);
          l == null ? void 0 : l.setAttribute("x2", p[0]);
          l == null ? void 0 : l.setAttribute("y2", p[1]);
        } else (_a7 = $("#fPreview polyline")) == null ? void 0 : _a7.setAttribute("points", preview.map((q) => q.join(",")).join(" "));
      }
    },
    onStrokeCancel() {
      if (drag2 == null ? void 0 : drag2.snap) {
        persist();
        emit();
      }
      drag2 = null;
      preview = null;
      render();
    },
    onStrokeEnd(p, isTap) {
      var _a7, _b2, _c;
      const w = toW(p);
      if (drag2) {
        const d = drag2;
        drag2 = null;
        if (d.snap) {
          cleanupWalls(F2());
          persist();
          emit();
          return;
        }
        render();
        if (d.kind === "tap" || d.kind === "move") {
          if (d.sel) editHit(d.sel);
        }
        return;
      }
      if (preview && (tool === "room" || tool === "calib")) {
        const a = toW(preview[0]);
        preview = null;
        $("#fPreview").innerHTML = "";
        if (tool === "calib") {
          if (!isTap && dist(a, w) > 0.2) calibrate(a, w);
          return;
        }
        if (!isTap && Math.abs(w[0] - a[0]) > 0.6 && Math.abs(w[1] - a[1]) > 0.6) {
          const x0 = f3(Math.min(a[0], w[0])), y0 = f3(Math.min(a[1], w[1])), x1 = f3(Math.max(a[0], w[0])), y1 = f3(Math.max(a[1], w[1]));
          return roomDlg(null, [(x0 + x1) / 2, (y0 + y1) / 2], [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
        }
        if (isTap) return planRoomAt(w).then((poly) => roomDlg(null, w, poly || void 0));
        return;
      }
      if (preview) {
        const pts = preview.map(toW);
        preview = null;
        $("#fPreview").innerHTML = "";
        if (isTap || pathLen(pts) < 0.3) return;
        if (tool === "sketch") return commit(() => F2().sketch.push({ id: uid(), pts: rdp(pts, 1.2 / V2.s).map((q) => q.map(f3)) }));
        const probe = strokeToWalls(pts, F2().walls);
        if (probe.length) commit(() => addStrokeToFloor(F2(), pts));
        return;
      }
      if (!isTap) return;
      if (tool === "door" || tool === "window") return addOpening(w, tool);
      if (["stairs", "text", "symbol"].includes(tool)) {
        const t = tool, sym2 = placingSym;
        setTool("hand");
        return placeOnce(t, sym2, w);
      }
      if (tool === "search") {
        const rm = roomAt(F2(), w[0], w[1]) || (((_b2 = (_a7 = hitTest(w)) == null ? void 0 : _a7.it) == null ? void 0 : _b2.type) === "room" ? hitTest(w).it : null);
        if (rm) return setSearch(rm, ((((_c = rm.search) == null ? void 0 : _c.n) || 0) + 1) % 3);
        if (!BG(F2())) return toast("Hier ist kein nummerierter Raum – zuerst mit „Raum“ anlegen");
        return planRoomAt(w, true).then((poly) => {
          if (!poly) return;
          const it = { id: uid(), type: "room", x: f3(w[0]), y: f3(w[1]), nr: nextRoomNr(S.e, F2()), name: "", size: roomSize(poly), poly };
          commit(() => F2().items.push(it));
          setSearch(F2().items.find((x) => x.id === it.id), 1);
        });
      }
    }
  });
}
function placeOnce(tool3, sym2, w) {
  if (tool3 === "stairs") return commit(() => F2().items.push({ id: uid(), type: "stairs", x: snapG(w[0]), y: snapG(w[1]), w: 1.2, l: 3, rot: 0 }));
  if (tool3 === "text") return promptDlg("Text", "", "z. B. Whg. Müller, Gasabsperrung").then((t) => {
    if (t) commit(() => F2().items.push({ id: uid(), type: "text", x: w[0], y: w[1], text: t, size: 0.45 }));
  });
  if (tool3 === "symbol" && sym2) return commit(() => F2().items.push({ id: uid(), type: "symbol", sym: sym2, x: w[0], y: w[1], size: 1.2, label: "" }));
}
function eraseAt(w) {
  const hit = hitTest(w);
  if (!hit) return;
  if (!drag2.snap) {
    snapshot();
    drag2.snap = true;
  }
  const fl = F2();
  if (hit.type === "wall") {
    fl.walls = fl.walls.filter((x) => x.id !== hit.id);
    fl.openings = fl.openings.filter((o) => o.wall !== hit.id);
  }
  if (hit.type === "opening") fl.openings = fl.openings.filter((o) => o.id !== hit.id);
  if (hit.type === "item") fl.items = fl.items.filter((i2) => i2.id !== hit.id);
  if (hit.type === "sketch") fl.sketch = fl.sketch.filter((s) => s.id !== hit.id);
  render();
}
function addOpening(w, type) {
  const fl = F2();
  let best = null, bd = Math.max(0.6, 24 / V2.s);
  for (const wall of fl.walls) {
    const d = segDist(w, wall.a, wall.b);
    if (d < bd) {
      bd = d;
      best = wall;
    }
  }
  if (!best) return toast("Bitte direkt auf eine Wand tippen");
  const inf = wallInfo(best);
  const width = Math.min(type === "door" ? 0.9 : 1.2, inf.L - 0.1);
  if (width < 0.4) return toast("Wand zu kurz");
  const pr = segProj(w, best.a, best.b);
  const pos = clamp(Math.round(pr.tc * inf.L / 0.05) * 0.05, width / 2, inf.L - width / 2);
  const side = (w[0] - pr.pt[0]) * inf.n[0] + (w[1] - pr.pt[1]) * inf.n[1] >= 0 ? 1 : -1;
  commit(() => F2().openings.push({ id: uid(), wall: best.id, pos, w: width, type, side, flip: false }));
}
function snapAngle(a) {
  const q = Math.PI / 2, e = Math.PI / 4;
  const k90 = Math.round(a / q) * q;
  if (Math.abs(a - k90) < 20 * Math.PI / 180) return k90;
  const k45 = Math.round(a / e) * e;
  if (Math.abs(a - k45) < 12 * Math.PI / 180) return k45;
  return a;
}
function sameDir(a, b) {
  let d = Math.abs(a - b) % Math.PI;
  d = Math.min(d, Math.PI - d);
  return d < 1e-3;
}
function intersect(p, d, q, e) {
  const den = d[0] * e[1] - d[1] * e[0];
  if (Math.abs(den) < 1e-6) return null;
  const t = ((q[0] - p[0]) * e[1] - (q[1] - p[1]) * e[0]) / den;
  return [p[0] + d[0] * t, p[1] + d[1] * t];
}
function projLine(pt, p, d) {
  const t = (pt[0] - p[0]) * d[0] + (pt[1] - p[1]) * d[1];
  return [p[0] + d[0] * t, p[1] + d[1] * t];
}
function strokeToWalls(pts, existing, scale = V2.s, opt2 = {}) {
  var _a7, _b2;
  const total = pathLen(pts);
  if (total < 0.3) return [];
  const eps = (_a7 = opt2.eps) != null ? _a7 : Math.max(0.18, 9 / scale, Math.min(total * 0.035, 0.45));
  let simp = rdp(pts, eps);
  if (simp.length < 2) return [];
  let closed = simp.length >= 4 && dist(simp[0], simp[simp.length - 1]) < Math.max(0.5, total * 0.12);
  if (closed) simp[simp.length - 1] = simp[0];
  let segs = [];
  for (let i2 = 1; i2 < simp.length; i2++) {
    const a = simp[i2 - 1], b = simp[i2], L3 = dist(a, b);
    if (L3 < 1e-6) continue;
    const raw = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const k90 = Math.round(raw / (Math.PI / 2)) * (Math.PI / 2);
    const ang = opt2.ortho ? opt2.strict || Math.abs(raw - k90) < 22 * Math.PI / 180 ? k90 : raw : snapAngle(raw);
    segs.push({ a, b, L: L3, ang, mx: (a[0] + b[0]) / 2 * L3, my: (a[1] + b[1]) / 2 * L3 });
  }
  const minL = (_b2 = opt2.minL) != null ? _b2 : Math.max(0.2, Math.min(total * 0.04, 0.7));
  if (segs.length > 1) segs = segs.filter((s) => s.L >= minL);
  const isAxis = (a) => Math.abs(Math.sin(2 * a)) < 1e-6;
  if (!opt2.keepHooks) segs = segs.filter((sg, i2) => {
    if (isAxis(sg.ang) || sg.L > 1.2) return true;
    const pv = segs[i2 - 1] || (closed ? segs[segs.length - 1] : null), nx = segs[i2 + 1] || (closed ? segs[0] : null);
    return !(pv && nx && isAxis(pv.ang) && isAxis(nx.ang));
  });
  const merged = [];
  for (const s of segs) {
    const last2 = merged[merged.length - 1];
    if (last2 && sameDir(last2.ang, s.ang)) {
      last2.b = s.b;
      last2.mx += s.mx;
      last2.my += s.my;
      last2.L += s.L;
    } else merged.push({ ...s });
  }
  if (closed && merged.length > 2 && sameDir(merged[0].ang, merged[merged.length - 1].ang)) {
    const l = merged.pop();
    merged[0].a = l.a;
    merged[0].mx += l.mx;
    merged[0].my += l.my;
    merged[0].L += l.L;
  }
  if (!merged.length) return [];
  if (closed && merged.length < 3) closed = false;
  let lines = merged.map((s) => ({ p: [s.mx / s.L, s.my / s.L], d: [Math.cos(s.ang), Math.sin(s.ang)], s, L: s.L }));
  if (opt2.jog && closed) {
    for (let guard = 0; guard < 200 && lines.length > 4; guard++) {
      const n2 = lines.length;
      let pick = -1, minLen = opt2.jog;
      for (let i2 = 0; i2 < n2; i2++) {
        const A3 = lines[(i2 - 1 + n2) % n2], B2 = lines[(i2 + 1) % n2];
        if (Math.abs(A3.d[0] * B2.d[1] - A3.d[1] * B2.d[0]) < 1e-6 && A3.d[0] * B2.d[0] + A3.d[1] * B2.d[1] > 0) {
          const off = Math.abs((B2.p[0] - A3.p[0]) * -A3.d[1] + (B2.p[1] - A3.p[1]) * A3.d[0]);
          const notch = off < opt2.jog * 1.6 && lines[i2].L < opt2.jog * 1.6 && Math.min(A3.L, B2.L) < opt2.jog * 1.6;
          const eff2 = notch ? off / 1.6 : off;
          if (eff2 < minLen) {
            minLen = eff2;
            pick = i2;
          }
        }
      }
      if (pick < 0) {
        let bump = -1, bestL = Infinity;
        for (let i2 = 0; i2 < n2 && n2 > 6; i2++) {
          const a = lines[(i2 - 1 + n2) % n2], b = lines[i2], c = lines[(i2 + 1) % n2], A0 = lines[(i2 - 2 + n2) % n2], C0 = lines[(i2 + 2) % n2];
          const par = (u, v) => Math.abs(u.d[0] * v.d[1] - u.d[1] * v.d[0]) < 1e-6 && u.d[0] * v.d[0] + u.d[1] * v.d[1] > 0;
          const depth = Math.abs((b.p[0] - A0.p[0]) * -A0.d[1] + (b.p[1] - A0.p[1]) * A0.d[0]);
          const wid = Math.abs((c.p[0] - a.p[0]) * -a.d[1] + (c.p[1] - a.p[1]) * a.d[0]);
          if (depth < opt2.jog && wid < opt2.jog * 3 && par(A0, C0) && par(A0, b) && a.d[0] * c.d[0] + a.d[1] * c.d[1] < 0) {
            const tot = depth * wid;
            if (tot < bestL) {
              bestL = tot;
              bump = i2;
            }
          }
        }
        if (bump < 0) break;
        const i0 = (bump - 2 + n2) % n2, i1 = (bump - 1 + n2) % n2, i3 = (bump + 1) % n2, i4 = (bump + 2) % n2;
        const A3 = lines[i0], B2 = lines[i4], W2 = A3.L + B2.L;
        const nl2 = { p: [(A3.p[0] * A3.L + B2.p[0] * B2.L) / W2, (A3.p[1] * A3.L + B2.p[1] * B2.L) / W2], d: A3.d, s: A3.s, L: W2 + lines[bump].L };
        const out3 = [];
        for (let k = 0; k < n2; k++) {
          if ([i1, bump, i3, i4].includes(k)) continue;
          out3.push(k === i0 ? nl2 : lines[k]);
        }
        lines = out3;
        continue;
      }
      const ia = (pick - 1 + n2) % n2, ib = (pick + 1) % n2, A2 = lines[ia], B = lines[ib], W = A2.L + B.L;
      const nl = { p: [(A2.p[0] * A2.L + B.p[0] * B.L) / W, (A2.p[1] * A2.L + B.p[1] * B.L) / W], d: A2.d, s: A2.s, L: W + lines[pick].L };
      const out2 = [];
      for (let k = 0; k < n2; k++) {
        if (k === pick || k === ib) continue;
        out2.push(k === ia ? nl : lines[k]);
      }
      lines = out2;
      for (let i2 = 0; i2 < lines.length && lines.length > 3; i2++) {
        const j = (i2 + 1) % lines.length, A22 = lines[i2], B2 = lines[j];
        if (Math.abs(A22.d[0] * B2.d[1] - A22.d[1] * B2.d[0]) < 1e-6 && A22.d[0] * B2.d[0] + A22.d[1] * B2.d[1] > 0) {
          const W2 = A22.L + B2.L;
          lines[i2] = { p: [(A22.p[0] * A22.L + B2.p[0] * B2.L) / W2, (A22.p[1] * A22.L + B2.p[1] * B2.L) / W2], d: A22.d, s: A22.s, L: W2 };
          lines.splice(j, 1);
          i2--;
        }
      }
    }
  }
  const snapR0 = Math.max(0.35, 16 / scale);
  for (const ln of lines) {
    const n0 = [-ln.d[1], ln.d[0]];
    const ext = [ln.s.a, ln.s.b].map((q) => (q[0] - ln.p[0]) * ln.d[0] + (q[1] - ln.p[1]) * ln.d[1]);
    const e0 = Math.min(...ext), e1 = Math.max(...ext);
    let best = null;
    for (const x of existing) {
      const ux = unit2(x);
      if (Math.abs(cross(ln.d, ux)) > 0.02) continue;
      const off = (x.a[0] - ln.p[0]) * n0[0] + (x.a[1] - ln.p[1]) * n0[1];
      if (Math.abs(off) > snapR0) continue;
      const xs = [x.a, x.b].map((q) => (q[0] - ln.p[0]) * ln.d[0] + (q[1] - ln.p[1]) * ln.d[1]);
      const gap = Math.max(Math.min(...xs) - e1, e0 - Math.max(...xs), 0);
      if (gap > 3) continue;
      if (best == null || Math.abs(off) < Math.abs(best)) best = off;
    }
    if (best != null) {
      ln.p = [ln.p[0] + n0[0] * best, ln.p[1] + n0[1] * best];
      ln.locked = true;
    }
  }
  const verts = [];
  const n = lines.length;
  if (!closed) verts.push(projLine(lines[0].s.a, lines[0].p, lines[0].d));
  for (let i2 = 0; i2 < (closed ? n : n - 1); i2++) {
    const A2 = lines[i2], B = lines[(i2 + 1) % n];
    verts.push(intersect(A2.p, A2.d, B.p, B.d) || [(A2.s.b[0] + B.s.a[0]) / 2, (A2.s.b[1] + B.s.a[1]) / 2]);
  }
  if (!closed) verts.push(projLine(lines[n - 1].s.b, lines[n - 1].p, lines[n - 1].d));
  const snapR = Math.max(0.35, 16 / scale);
  const ends = existing.flatMap((w) => [w.a, w.b]);
  const snapped = verts.map((v, vi) => {
    if (!closed && (vi === 0 || vi === verts.length - 1) && !opt2.snapEnds) return [snapG(v[0]), snapG(v[1])];
    let best = null, bd = closed ? 0.2 : snapR;
    for (const e of ends) {
      const d = dist(v, e);
      if (d < bd) {
        bd = d;
        best = e;
      }
    }
    if (best) return best.slice();
    for (const w of existing) {
      const pr = segProj(v, w.a, w.b);
      if (pr.d < snapR * 0.8 && pr.t > 0.02 && pr.t < 0.98) {
        const inf = wallInfo(w);
        if (Math.abs(inf.u[0]) < 1e-6) return [w.a[0], snapG(pr.pt[1])];
        if (Math.abs(inf.u[1]) < 1e-6) return [snapG(pr.pt[0]), w.a[1]];
        return pr.pt;
      }
    }
    return [snapG(v[0]), snapG(v[1])];
  });
  const out = [];
  const loop = closed ? [...snapped, snapped[0]] : snapped;
  for (let i2 = 1; i2 < loop.length; i2++) {
    const a = loop[i2 - 1].map(f3), b = loop[i2].map(f3);
    if (dist(a, b) >= 0.2) out.push({ id: uid(), a, b });
  }
  return out;
}
function convertSketch() {
  if (refuse()) return;
  const fl = F2();
  if (!fl.sketch.length) return toast("Keine Skizze vorhanden – zuerst mit „Skizze“ zeichnen");
  commit(() => {
    const f = F2();
    for (const s of f.sketch) addStrokeToFloor(f, s.pts);
    f.sketch = [];
  });
  toast("Skizze in Grundriss umgewandelt");
  if (tool === "sketch") setTool("hand");
}
function addStrokeToFloor(fl, pts, scale = V2.s) {
  const walls = integrate(fl.walls, strokeToWalls(pts, fl.walls, scale), scale);
  fl.walls.push(...walls);
  cleanupWalls(fl);
  return walls.length;
}
var unit2 = (w) => {
  const L3 = dist(w.a, w.b) || 1e-9;
  return [(w.b[0] - w.a[0]) / L3, (w.b[1] - w.a[1]) / L3];
};
var cross = (u, v) => u[0] * v[1] - u[1] * v[0];
function raySeg(p, u, a, b) {
  const d = [b[0] - a[0], b[1] - a[1]], den = cross(u, d);
  if (Math.abs(den) < 1e-9) return null;
  const w = [a[0] - p[0], a[1] - p[1]];
  const s = cross(w, d) / den, t = cross(w, u) / den;
  return t >= -0.03 && t <= 1.03 ? s : null;
}
function integrate(existing, walls, scale) {
  const R3 = Math.max(0.9, 30 / scale);
  const shared2 = (p) => walls.filter((w) => dist(w.a, p) < 1e-6 || dist(w.b, p) < 1e-6).length > 1;
  for (const w of walls) {
    for (const k of ["a", "b"]) {
      const e = w[k];
      if (shared2(e)) continue;
      const other = k === "a" ? w.b : w.a, u = k === "a" ? unit2({ a: w.b, b: w.a }) : unit2(w);
      let best = null;
      for (const x of [...existing, ...walls]) {
        if (x === w) continue;
        if (Math.abs(cross(u, unit2(x))) < 0.2) continue;
        const sHit = raySeg(e, u, x.a, x.b);
        if (sHit == null || Math.abs(sHit) > R3) continue;
        if (dist(other, [e[0] + u[0] * sHit, e[1] + u[1] * sHit]) < 0.3) continue;
        if (!best || Math.abs(sHit) < Math.abs(best)) best = sHit;
      }
      if (best != null) w[k] = [f3(e[0] + u[0] * best), f3(e[1] + u[1] * best)];
    }
  }
  const out = [];
  for (const w of walls) {
    const u = unit2(w), L3 = dist(w.a, w.b);
    let parts = [[0, L3]];
    for (const x of existing) {
      if (Math.abs(cross(u, unit2(x))) > 0.03) continue;
      if (segDist(x.a, w.a, w.b) > 0.2 && segDist(x.b, w.a, w.b) > 0.2 && segDist(w.a, x.a, x.b) > 0.2) continue;
      const off = Math.abs(cross([x.a[0] - w.a[0], x.a[1] - w.a[1]], u));
      if (off > 0.15) continue;
      const t1 = (x.a[0] - w.a[0]) * u[0] + (x.a[1] - w.a[1]) * u[1], t2 = (x.b[0] - w.a[0]) * u[0] + (x.b[1] - w.a[1]) * u[1];
      const lo = Math.min(t1, t2), hi = Math.max(t1, t2);
      parts = parts.flatMap(([p0, p1]) => hi <= p0 || lo >= p1 ? [[p0, p1]] : [[p0, lo], [hi, p1]].filter(([q0, q1]) => q1 - q0 > 0.25));
    }
    for (const [p0, p1] of parts) {
      const a = p0 < 0.01 ? w.a : [f3(w.a[0] + u[0] * p0), f3(w.a[1] + u[1] * p0)];
      const b = p1 > L3 - 0.01 ? w.b : [f3(w.a[0] + u[0] * p1), f3(w.a[1] + u[1] * p1)];
      out.push({ id: parts.length === 1 ? w.id : uid(), a, b });
    }
  }
  return out;
}
function cleanupWalls(fl) {
  for (const w of fl.walls) {
    for (const k of ["a", "b"]) {
      const e = w[k];
      if (fl.walls.some((x) => x !== w && segDist(e, x.a, x.b) < 0.03)) continue;
      const u = k === "a" ? unit2(w) : unit2({ a: w.b, b: w.a });
      let best = null;
      for (const x of fl.walls) {
        if (x === w || Math.abs(cross(u, unit2(x))) < 0.2) continue;
        const sHit = raySeg(e, u, x.a, x.b);
        if (sHit != null && sHit > 0.01 && sHit < 0.5 && (best == null || sHit < best)) best = sHit;
      }
      if (best != null && dist(w.a, w.b) - best > 0.3) {
        w[k] = [f3(e[0] + u[0] * best), f3(e[1] + u[1] * best)];
        if (k === "a") {
          for (const o of fl.openings) if (o.wall === w.id) o.pos = Math.max(o.w / 2, o.pos - best);
        }
      }
    }
  }
  const seen2 = /* @__PURE__ */ new Set();
  fl.walls = fl.walls.filter((w) => {
    if (dist(w.a, w.b) < 0.1) return false;
    const k = [w.a.join(","), w.b.join(",")].sort().join("|");
    if (seen2.has(k)) return false;
    seen2.add(k);
    return true;
  });
  const ids = new Set(fl.walls.map((w) => w.id));
  fl.openings = fl.openings.filter((o) => ids.has(o.wall));
}
function outlineTarget() {
  return S.e.floors.find((f) => f.name === "EG") || F2();
}
function importOutline(walls, replace, north = null) {
  if (refuse()) return;
  const fl = outlineTarget();
  floorId = fl.id;
  commit((e) => {
    if (north != null && (replace || e.north == null)) e.north = Math.round(north);
    if (replace) {
      fl.walls = [];
      fl.openings = [];
    }
    fl.walls.push(...walls);
    cleanupWalls(fl);
  });
}
function editHit(hit) {
  var _a7;
  const fl = F2();
  if (hit.type === "wall") {
    const wall = fl.walls.find((w) => w.id === hit.id);
    if (!wall) return;
    const L3 = wallInfo(wall).L;
    const body = `<form class="form"><label>Länge (m)<input class="input" name="len" type="number" step="0.05" min="0.2" value="${L3.toFixed(2)}"></label>
      <label class="check"><input type="checkbox" name="scaleAll"> Ganzen Grundriss maßstäblich anpassen <small>(z. B. nach Übernahme aus dem Luftbild)</small></label>
      <div class="hint">Ohne Haken wird nur diese Wand vom Startpunkt aus verlängert/verkürzt.</div></form>`;
    return sheet({
      title: "Wand",
      edit: true,
      body,
      buttons: [
        { label: "Löschen", cls: "danger", onClick: () => commit(() => {
          const f = F2();
          f.walls = f.walls.filter((w) => w.id !== hit.id);
          f.openings = f.openings.filter((o) => o.wall !== hit.id);
        }) },
        { label: "Tür einfügen", onClick: () => addOpening(at(wall, wallInfo(wall), L3 / 2), "door") },
        { label: "Fertig", cls: "primary", onClick: (api2) => {
          const nl = parseFloat(api2.body.querySelector("[name=len]").value.replace(",", "."));
          if (!(nl > 0.1) || Math.abs(nl - L3) < 5e-3) return;
          if (api2.body.querySelector("[name=scaleAll]").checked) {
            const k = nl / L3;
            return commit(() => {
              const f = F2(), sc = (p) => [f3(p[0] * k), f3(p[1] * k)];
              f.walls.forEach((x) => {
                x.a = sc(x.a);
                x.b = sc(x.b);
              });
              f.openings.forEach((o) => {
                o.pos = f3(o.pos * k);
              });
              f.items.forEach((i2) => {
                i2.x = f3(i2.x * k);
                i2.y = f3(i2.y * k);
              });
              f.sketch.forEach((sk) => {
                sk.pts = sk.pts.map(sc);
              });
            });
          }
          commit(() => {
            const f = F2(), w = f.walls.find((x) => x.id === hit.id), inf = wallInfo(w);
            const old = w.b.slice(), nb = [f3(w.a[0] + inf.u[0] * nl), f3(w.a[1] + inf.u[1] * nl)];
            for (const x of f.walls) for (const k of ["a", "b"]) if (dist(x[k], old) < 1e-6) x[k] = nb.slice();
          });
        } }
      ]
    });
  }
  if (hit.type === "opening") {
    const o = fl.openings.find((x) => x.id === hit.id);
    if (!o) return;
    const body = document.createElement("form");
    body.className = "form";
    body.onsubmit = (e) => e.preventDefault();
    body.innerHTML = `<label>Art<div class="seg-row">${Object.entries(OPEN_NAME).map(([k, n]) => `<label class="seg-btn ${k === o.type ? "on" : ""}"><input type="radio" name="type" value="${k}" ${k === o.type ? "checked" : ""}>${n}</label>`).join("")}</div></label>
      <label>Breite (m)<input class="input" type="number" name="w" step="0.05" min="0.4" value="${o.w}"></label>
      <div class="row"><button type="button" class="btn" data-act="flip">↔ Anschlag wechseln</button><button type="button" class="btn" data-act="side">↕ Aufschlagrichtung</button></div>`;
    wireRadios(body);
    const st = { flip: o.flip, side: o.side };
    body.addEventListener("click", (e) => {
      var _a8;
      const a = (_a8 = e.target.closest("[data-act]")) == null ? void 0 : _a8.dataset.act;
      if (a === "flip") st.flip = !st.flip;
      if (a === "side") st.side = -(st.side || 1);
      if (a) commit(() => {
        const x = F2().openings.find((y) => y.id === o.id);
        x.flip = st.flip;
        x.side = st.side;
      });
    });
    return sheet({
      title: OPEN_NAME[o.type],
      edit: true,
      body,
      buttons: [
        { label: "Löschen", cls: "danger", onClick: () => commit(() => {
          const f = F2();
          f.openings = f.openings.filter((x) => x.id !== o.id);
        }) },
        { label: "Fertig", cls: "primary", onClick: () => {
          const f = new FormData(body);
          commit(() => {
            const x = F2().openings.find((y) => y.id === o.id);
            if (!x) return;
            const wall = F2().walls.find((w) => w.id === x.wall), L3 = wallInfo(wall).L;
            x.type = f.get("type");
            x.w = clamp(parseFloat(String(f.get("w")).replace(",", ".")) || x.w, 0.3, L3);
            x.pos = clamp(x.pos, x.w / 2, L3 - x.w / 2);
          });
        } }
      ]
    });
  }
  if (hit.type === "item") {
    const it = fl.items.find((i2) => i2.id === hit.id);
    if (!it) return;
    if (it.type === "room") return roomDlg(it);
    const body = document.createElement("form");
    body.className = "form";
    body.onsubmit = (e) => e.preventDefault();
    if (it.type === "text") body.innerHTML = `<label>Text<input class="input" name="text" value="${esc(it.text)}"></label>
      <label>Schriftgröße<div class="seg-row">${[[0.3, "Klein"], [0.45, "Mittel"], [0.7, "Groß"]].map(([v, n]) => `<label class="seg-btn ${v === it.size ? "on" : ""}"><input type="radio" name="size" value="${v}" ${v === it.size ? "checked" : ""}>${n}</label>`).join("")}</div></label>`;
    if (it.type === "symbol") body.innerHTML = `<div class="edit-head">${symbolSVG(it.sym, { text: it.text })}<b>${esc(symbolById(it.sym).name)}</b></div>
      ${symbolById(it.sym).editableText ? `<label>Text im Zeichen<input class="input" name="stext" value="${esc(it.text || "")}"></label>` : ""}
      <label>Beschriftung<input class="input" name="label" value="${esc(it.label || "")}"></label>
      <label>Größe<div class="seg-row">${[[0.8, "Klein"], [1.2, "Mittel"], [1.8, "Groß"]].map(([v, n]) => `<label class="seg-btn ${v === it.size ? "on" : ""}"><input type="radio" name="size" value="${v}" ${v === it.size ? "checked" : ""}>${n}</label>`).join("")}</div></label>`;
    if (it.type === "stairs") body.innerHTML = `<label>Breite (m)<input class="input" type="number" step="0.1" name="w" value="${it.w}"></label>
      <label>Länge (m)<input class="input" type="number" step="0.1" name="l" value="${it.l}"></label>
      <button type="button" class="btn" data-act="rot">⟳ Um 90° drehen</button>`;
    wireRadios(body);
    (_a7 = body.querySelector("[data-act=rot]")) == null ? void 0 : _a7.addEventListener("click", () => commit(() => {
      const x = F2().items.find((y) => y.id === it.id);
      x.rot = ((x.rot || 0) + 90) % 360;
    }));
    return sheet({
      title: it.type === "text" ? "Text" : it.type === "stairs" ? "Treppe" : "Zeichen",
      edit: true,
      body,
      buttons: [
        { label: "Löschen", cls: "danger", onClick: () => commit(() => {
          const f = F2();
          f.items = f.items.filter((x) => x.id !== it.id);
        }) },
        { label: "Fertig", cls: "primary", onClick: () => {
          const f = new FormData(body);
          commit(() => {
            const x = F2().items.find((y) => y.id === it.id);
            if (!x) return;
            if (f.has("text")) x.text = f.get("text").trim() || x.text;
            if (f.has("stext")) x.text = f.get("stext").trim();
            if (f.has("label")) x.label = f.get("label").trim();
            if (f.get("size")) x.size = +f.get("size");
            if (f.has("w")) x.w = clamp(+String(f.get("w")).replace(",", ".") || x.w, 0.5, 10);
            if (f.has("l")) x.l = clamp(+String(f.get("l")).replace(",", ".") || x.l, 0.5, 20);
          });
        } }
      ]
    });
  }
}
function suggestName(name, dir) {
  const n = String(name).trim().toUpperCase();
  const og = n.match(/^(\d+)\.?\s*OG$/), ug = n.match(/^(\d+)\.?\s*UG$/);
  if (dir > 0) {
    if (n === "KG" || n === "UG" || n === "1. UG") return "EG";
    if (ug) return +ug[1] > 1 ? `${+ug[1] - 1}. UG` : "EG";
    if (n === "EG") return "1. OG";
    if (og) return `${+og[1] + 1}. OG`;
    if (n === "DG") return "Dach";
    return name + " +1";
  }
  if (n === "EG") return "KG";
  if (og) return +og[1] > 1 ? `${+og[1] - 1}. OG` : "EG";
  if (n === "KG" || n === "UG") return "2. UG";
  if (ug) return `${+ug[1] + 1}. UG`;
  return name + " -1";
}
function addFloorDlg() {
  if (refuse()) return;
  const cur = F2();
  const body = document.createElement("form");
  body.className = "form";
  body.onsubmit = (e) => e.preventDefault();
  body.innerHTML = `
    <label>Lage<div class="seg-row"><label class="seg-btn on"><input type="radio" name="dir" value="1" checked>Über ${esc(cur.name)}</label><label class="seg-btn"><input type="radio" name="dir" value="-1">Unter ${esc(cur.name)}</label></div></label>
    <label>Name<input class="input" name="name" value="${esc(suggestName(cur.name, 1))}"></label>
    <label>Inhalt<div class="radio-list">
      <label><input type="radio" name="copy" value="outer" checked> Außenwände und Treppen von ${esc(cur.name)} <small>(Standard)</small></label>
      <label><input type="radio" name="copy" value="struct"> Ganzer Grundriss <small>(alle Wände, Türen, Fenster, Treppen)</small></label>
      <label><input type="radio" name="copy" value="all"> Alles übernehmen <small>(inkl. Zeichen und Texte)</small></label>
      <label><input type="radio" name="copy" value="none"> Leeres Geschoss</label>
    </div></label>`;
  wireRadios(body);
  body.addEventListener("change", (e) => {
    if (e.target.name === "dir") body.querySelector("[name=name]").value = suggestName(cur.name, +e.target.value);
  });
  sheet({
    title: "Neues Geschoss",
    body,
    buttons: [
      { label: "Abbrechen" },
      { label: "Anlegen", cls: "primary", onClick: () => {
        const f = new FormData(body);
        const nf = blankFloor(f.get("name").trim() || "Geschoss");
        const mode = f.get("copy");
        if (mode !== "none") {
          const src = JSON.parse(JSON.stringify(cur));
          const idMap = {};
          const outer = mode === "outer" ? outerWallIds(cur) : null;
          nf.walls = src.walls.filter((w) => !outer || outer.has(w.id)).map((w) => {
            const id = uid();
            idMap[w.id] = id;
            return { ...w, id };
          });
          nf.openings = mode === "outer" ? [] : src.openings.filter((o) => idMap[o.wall]).map((o) => ({ ...o, id: uid(), wall: idMap[o.wall] }));
          nf.items = src.items.filter((i2) => mode === "all" || i2.type === "stairs").map((i2) => ({ ...i2, id: uid() }));
        }
        commit((e) => {
          const i2 = e.floors.findIndex((x) => x.id === cur.id);
          e.floors.splice(+f.get("dir") > 0 ? i2 + 1 : i2, 0, nf);
        });
        floorId = nf.id;
        render();
        toast(`${nf.name} angelegt`);
      } }
    ]
  });
}
function floorMenu() {
  if (refuse()) return;
  const cur = F2();
  const i2 = S.e.floors.indexOf(cur);
  const body = `<div class="list">
    <button class="list-btn" data-act="rename">Umbenennen</button>
    <button class="list-btn" data-act="dup">Duplizieren (darüber)</button>
    <button class="list-btn" data-act="up" ${i2 === S.e.floors.length - 1 ? "disabled" : ""}>Nach oben verschieben</button>
    <button class="list-btn" data-act="down" ${i2 === 0 ? "disabled" : ""}>Nach unten verschieben</button>
    ${BG(cur) ? `<button class="list-btn" data-act="bg">${bgWort(BG(cur))} anpassen…</button>` : ""}
    <button class="list-btn" data-act="clear">Inhalt leeren</button>
    <button class="list-btn danger" data-act="del" ${S.e.floors.length < 2 ? "disabled" : ""}>Geschoss löschen</button></div>`;
  const sh = sheet({ title: "Geschoss " + cur.name, body });
  sh.body.addEventListener("click", async (e) => {
    var _a7;
    const a = (_a7 = e.target.closest("[data-act]")) == null ? void 0 : _a7.dataset.act;
    if (!a) return;
    sh.close();
    if (a === "bg") bgDlg();
    if (a === "rename") {
      const n = await promptDlg("Geschoss umbenennen", cur.name);
      if (n) commit(() => {
        F2().name = n;
      });
    }
    if (a === "dup") {
      const c = JSON.parse(JSON.stringify(cur));
      c.id = uid();
      c.name = suggestName(cur.name, 1);
      const idMap = {};
      c.walls.forEach((w) => {
        const id = uid();
        idMap[w.id] = id;
        w.id = id;
      });
      c.openings.forEach((o) => {
        o.id = uid();
        o.wall = idMap[o.wall];
      });
      c.items.forEach((x) => {
        x.id = uid();
      });
      c.sketch.forEach((x) => {
        x.id = uid();
      });
      commit((ev) => ev.floors.splice(i2 + 1, 0, c));
      floorId = c.id;
      render();
    }
    if (a === "up" || a === "down") commit((ev) => {
      const j = i2 + (a === "up" ? 1 : -1);
      [ev.floors[i2], ev.floors[j]] = [ev.floors[j], ev.floors[i2]];
    });
    if (a === "clear" && await confirmDlg(`Inhalt von ${cur.name} wirklich leeren?`, "Leeren", true)) commit(() => {
      const f = F2();
      f.walls = [];
      f.openings = [];
      f.items = [];
      f.sketch = [];
    });
    if (a === "del" && await confirmDlg(`Geschoss ${cur.name} löschen?`, "Löschen", true)) {
      commit((ev) => {
        ev.floors = ev.floors.filter((f) => f.id !== cur.id);
        if (ev.floorBg) delete ev.floorBg[cur.id];
      });
      floorId = S.e.floors[Math.max(0, i2 - 1)].id;
      render();
    }
  });
}
function exportFloorDlg() {
  const sh = sheet({
    title: "Grundriss exportieren",
    body: `<div class="list">
      <button class="list-btn" data-act="cur">Aktuelles Geschoss (${esc(F2().name)})</button>
      <button class="list-btn" data-act="all">Alle Geschosse in einem Bild</button></div>`
  });
  sh.body.addEventListener("click", (e) => {
    var _a7;
    const a = (_a7 = e.target.closest("[data-act]")) == null ? void 0 : _a7.dataset.act;
    if (!a) return;
    sh.close();
    exportFloors(a === "all" ? FL().slice().reverse() : [F2()]);
  });
}
function floorsReportBlob() {
  const fls = S.e.floors.filter((f) => contentBounds(f));
  return fls.length ? exportFloors(fls.slice().reverse(), true) : null;
}
var exportGrid = (i2, x, y, W, top, h, px) => `<defs><pattern id="xg${i2}" x="${x}" y="${y}" width="${px}" height="${px}" patternUnits="userSpaceOnUse"><path d="M${px} 0H0V${px}" fill="none" stroke="${BLUE.min}" stroke-width="1.5"/></pattern></defs><rect y="${top}" width="${W}" height="${h}" fill="url(#xg${i2})"/>`;
async function exportFloors(floors, asBlob = false) {
  var _a7, _b2, _c, _d;
  if (!asBlob) toast("Export wird erstellt…");
  const PX = 50, PAD = 1.2, HEAD = 70, GAP = 50, WIDTH_MIN = 700;
  const parts = floors.map((fl) => {
    const b = contentBounds(fl) || [0, 0, 10, 8];
    return { fl, b, w: (b[2] - b[0] + PAD * 2) * PX, h: (b[3] - b[1] + PAD * 2) * PX + 40 };
  });
  const W = Math.max(WIDTH_MIN, ...parts.map((p) => p.w)), H2 = HEAD + parts.reduce((s, p) => s + p.h + GAP, 0);
  const look = asBlob || floors.some(BG) ? PAPER : BLUE;
  let y = HEAD;
  let body = "";
  for (const p of parts) {
    const { b, fl } = p;
    const tx4 = (W - p.w) / 2 + (PAD - b[0]) * PX, ty = y + 40 + (PAD - b[1]) * PX;
    if (look === BLUE) body += exportGrid(parts.indexOf(p), tx4, ty, W, y, p.h + GAP, PX);
    body += `<text x="24" y="${y + 26}" font-size="22" font-weight="700" fill="${look.head}">${esc(fl.name)}</text>
      <g transform="matrix(${PX},0,0,${PX},${tx4},${ty})">${floorSVG(fl, { dims: prefs.dims, look })}</g>`;
    y += p.h + GAP;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H2}" viewBox="0 0 ${W} ${H2}" font-family="Helvetica, Arial, sans-serif">
    <style>.halo{paint-order:stroke;stroke:${look.bg};stroke-width:0.08px;stroke-linejoin:round}</style>
    <rect width="100%" height="100%" fill="${look.bg}"/>
    <rect width="8" height="${HEAD - 10}" fill="#c8102e"/>
    <text x="22" y="32" font-size="24" font-weight="700" fill="${look.ink}">${esc(S.e.title)} – Grundriss</text>
    <text x="22" y="54" font-size="14" fill="${look.soft}">${esc([S.e.stichwort, S.e.ort].filter(Boolean).join(" · "))}</text>
    <text x="${W - 18}" y="32" font-size="14" text-anchor="end" fill="${look.soft}">Stand ${esc(fmtDateTime((_b2 = (_a7 = S.view) == null ? void 0 : _a7.t) != null ? _b2 : Date.now()))}</text>
    <text x="${W - 18}" y="54" font-size="12" text-anchor="end" fill="${look.soft}">Raster 1 m · Skizze, nicht maßstabsgetreu</text>
    ${body}
    ${compassSVG(W - 60, HEAD + 40, 30, NORTH(), look)}</svg>`;
  const img = await loadImage(svgDataUrl(svg));
  const SC = Math.min(2, 8e3 / Math.max(W, H2));
  const cv = document.createElement("canvas");
  cv.width = W * SC;
  cv.height = H2 * SC;
  const ctx3 = cv.getContext("2d");
  ctx3.scale(SC, SC);
  ctx3.drawImage(img, 0, 0, W, H2);
  (_d = (_c = hooks).stempel) == null ? void 0 : _d.call(_c, ctx3, W, H2);
  const blob = await new Promise((r) => cv.toBlob(r, asBlob ? "image/jpeg" : "image/png", 0.85));
  if (asBlob) return blob;
  await shareOrDownload(blob, `${safeName(S.e.title)}_Grundriss${floors.length === 1 ? "_" + safeName(floors[0].name) : ""}.png`);
}
function compassSVG(cx, cy, r, deg = NORTH(), look = PAPER) {
  return `<g transform="translate(${cx} ${cy}) rotate(${deg})">
    <circle r="${r}" fill="rgba(255,255,255,.92)" stroke="#1b1d21" stroke-width="${r * 0.05}"/>
    <path d="M0 ${-r * 0.82} L${r * 0.26} 0 L${-r * 0.26} 0Z" fill="#c8102e"/>
    <path d="M0 ${r * 0.82} L${r * 0.26} 0 L${-r * 0.26} 0Z" fill="#fff" stroke="#1b1d21" stroke-width="${r * 0.04}"/>
    <text y="${-r * 0.98}" font-size="${r * 0.42}" font-weight="700" text-anchor="middle" dominant-baseline="auto" fill="${look.ink}" class="halo" style="stroke:${look.bg}" transform="rotate(${-deg} 0 ${-r * 1.12})">N</text></g>`;
}
function renderCompass() {
  const c = $("#floorCompass");
  if (!c) return;
  c.innerHTML = `<svg viewBox="-34 -40 68 74" width="68" height="74">${compassSVG(0, 0, 26, NORTH(), lookOf(F2()))}</svg>`;
  c.title = `Norden: ${NORTH()}°`;
}
function compassDlg() {
  const cur = S.e.north || 0;
  const body = document.createElement("form");
  body.className = "form";
  body.onsubmit = (e) => e.preventDefault();
  body.innerHTML = `<div class="compass-prev"><svg viewBox="-40 -46 80 86" width="120" height="129">${compassSVG(0, 0, 30, cur)}</svg></div>
    <label>Richtung Norden: <b data-v>${cur}°</b><input type="range" name="deg" min="0" max="359" step="1" value="${cur}"></label>
    <div class="row"><button type="button" class="btn" data-d="-15">−15°</button><button type="button" class="btn" data-d="-1">−1°</button><button type="button" class="btn" data-d="1">+1°</button><button type="button" class="btn" data-d="15">+15°</button><button type="button" class="btn" data-set="0">Norden oben</button></div>
    <div class="hint">Wird beim Übernehmen eines Gebäudes aus dem Luftbild automatisch gesetzt. Gilt für alle Geschosse.</div>`;
  const inp = body.querySelector("[name=deg]");
  const upd = (v) => {
    v = (Math.round(v) % 360 + 360) % 360;
    inp.value = v;
    body.querySelector("[data-v]").textContent = v + "°";
    body.querySelector(".compass-prev svg").innerHTML = compassSVG(0, 0, 30, v);
  };
  inp.addEventListener("input", () => upd(+inp.value));
  body.addEventListener("click", (e) => {
    const b = e.target.closest("[data-d],[data-set]");
    if (!b) return;
    upd(b.dataset.set != null ? +b.dataset.set : +inp.value + +b.dataset.d);
  });
  sheet({ title: "Nordpfeil", edit: true, body, buttons: [{ label: "Abbrechen" }, { label: "Übernehmen", cls: "primary", onClick: () => commit((e) => {
    e.north = +inp.value;
  }) }] });
}
var ROOM_NAMES = ["Flur", "Treppenraum", "Wohnen", "Küche", "Schlafen", "Kind", "Bad", "WC", "Abstellraum", "Büro", "Keller", "Heizung", "Technik", "Garage", "Lager"];
window.addEventListener("lk:floorbg", (ev) => {
  var _a7, _b2;
  const d = ev.detail;
  if (!S.e || refuse()) return;
  const own = !!d.sheet, blatt = own && (!d.scale || !!BG(F2()));
  const fls = S.e.floors, guess = d.floorName && fls.find((f) => f.name.toUpperCase() === d.floorName.toUpperCase());
  const body = document.createElement("form");
  body.className = "form";
  body.innerHTML = `<label>Geschoss<select class="input" name="fl">${fls.slice().reverse().map((f) => {
    var _a8;
    return `<option value="${f.id}" ${!blatt && (guess ? guess.id === f.id : f.id === ((_a8 = F2()) == null ? void 0 : _a8.id)) ? "selected" : ""}>${esc(f.name)}${BG(f) ? " (hat schon einen Plan)" : ""}</option>`;
  }).join("")}<option value="new" ${blatt ? "selected" : ""}>${own ? "Eigenes Blatt…" : "Neues Geschoss…"}</option></select></label>
    <label class="newfl" ${blatt ? "" : "hidden"}>${own ? "Name des Blatts" : "Name des neuen Geschosses"}<input class="input" name="nn" maxlength="40" value="${esc(d.floorName || ((_a7 = d.sheet) == null ? void 0 : _a7.slice(0, 40)) || suggestName(((_b2 = F2()) == null ? void 0 : _b2.name) || "EG", 1))}"></label>
    <label>Maßstab des Plans<div class="row"><span style="align-self:center;font-weight:700">1 :</span><input class="input" name="sc" type="number" min="10" max="5000" step="1" value="${d.scale || 200}"></div></label>
    <div class="hint">${d.scale ? "Maßstab aus dem Plan gelesen." : own ? "Kein Maßstab gefunden. Bei einer Rettungskarte oder einem Merkblatt ist er egal." : "Kein Maßstab im Plan gefunden – Übersichtspläne meist 1:200 bis 1:500."} Später genau einmessen: Geschoss antippen › „${bgWort(d)} anpassen“ › „Mit bekannter Strecke einmessen“.</div>`;
  body.addEventListener("change", (e) => {
    if (e.target.name === "fl") body.querySelector(".newfl").hidden = e.target.value !== "new";
  });
  sheet({ title: "Auf Grundriss legen", body, buttons: [{ label: "Abbrechen" }, { label: "Übernehmen", cls: "primary", onClick: () => {
    const f = new FormData(body), sc = Math.max(10, +f.get("sc") || 200);
    let fid = f.get("fl"), nf = null;
    if (fid === "new") {
      nf = blankFloor(String(f.get("nn")).trim() || "Geschoss");
      fid = nf.id;
    }
    const tgt = nf || fls.find((x2) => x2.id === fid), cb = contentBounds(tgt);
    const w = d.wPt * PT_M * sc, h = d.hPt * PT_M * sc;
    const x = cb ? (cb[0] + cb[2]) / 2 - w / 2 : 0, y = cb ? (cb[1] + cb[3]) / 2 - h / 2 : 0;
    commit((e) => {
      if (nf) e.floors.splice(e.floors.indexOf(e.floors.find((z) => {
        var _a8;
        return z.id === ((_a8 = F2()) == null ? void 0 : _a8.id);
      })) + 1, 0, nf);
      e.floorBg || (e.floorBg = {});
      e.floorBg[fid] = { src: d.src, wPt: d.wPt, hPt: d.hPt, scale: sc, x: f3(x), y: f3(y), w: f3(w), h: f3(h), op: blatt && nf ? 1 : 0.7, name: d.name, page: d.page, ...d.plan && { plan: d.plan } };
      if (d.plan) e.objPlan = d.plan;
    });
    floorId = fid;
    window.dispatchEvent(new CustomEvent("lk:mode", { detail: "floor" }));
    setTimeout(() => {
      if (own) setTool("hand");
      fit();
      render();
    }, 80);
    toast(own ? "Liegt im Grundriss. Zum Anpassen oder Entfernen das Geschoss unten antippen." : "Plan liegt im Grundriss. Räume: Werkzeug „Raum“, Rechteck über den Raum ziehen – dann „Durchsucht“ antippen.", 6e3);
  } }] });
});
function bgDlg() {
  var _a7;
  const fl = F2(), bg = BG(fl);
  if (!bg) return;
  const body = document.createElement("form");
  body.className = "form";
  body.innerHTML = `<div class="hint">${esc(bg.name || "Feuerwehrplan")}</div>
    <label>Deckkraft<input type="range" name="op" min="0.15" max="1" step="0.05" value="${(_a7 = bg.op) != null ? _a7 : 0.7}"></label>
    <label>Maßstab<div class="row"><span style="align-self:center;font-weight:700">1 :</span><input class="input" name="sc" type="number" min="10" max="5000" step="1" value="${Math.round(bg.scale)}"></div></label>
    <div class="list">
      <button type="button" class="list-btn" data-act="calib">Mit bekannter Strecke einmessen</button>
      <button type="button" class="list-btn" data-act="move">Plan verschieben</button>
      <button type="button" class="list-btn danger" data-act="del">Plan aus dem Grundriss entfernen</button></div>`;
  let snap = false;
  body.addEventListener("input", (e) => {
    if (e.target.name !== "op") return;
    if (!snap) {
      snapshot();
      snap = true;
    }
    BG(F2()).op = +e.target.value;
    render();
  });
  const sh = sheet({ title: `${bgWort(bg)} anpassen`, body, buttons: [{ label: "Fertig", cls: "primary", onClick: () => {
    const sc = +new FormData(body).get("sc");
    if (sc && Math.abs(sc - bg.scale) > 0.5) commit((e) => {
      const b = e.floorBg[fl.id], k = sc / b.scale;
      Object.assign(b, { scale: sc, w: f3(b.w * k), h: f3(b.h * k) });
    });
    else if (snap) {
      persist();
      emit();
    }
  } }] });
  body.addEventListener("click", async (e) => {
    var _a8;
    const a = (_a8 = e.target.closest("[data-act]")) == null ? void 0 : _a8.dataset.act;
    if (!a) return;
    if (snap) {
      persist();
      emit();
      snap = false;
    }
    sh.close();
    if (a === "calib") setTool("calib");
    if (a === "move") setTool("bgmove");
    if (a === "del" && await confirmDlg("Plan aus diesem Geschoss entfernen? Räume und Zeichnungen bleiben.", "Entfernen", true)) commit((ev) => {
      delete ev.floorBg[fl.id];
    });
  });
}
async function calibrate(a, b) {
  const L3 = dist(a, b);
  const v = await promptDlg(`Gezogene Strecke: ${L3.toFixed(2).replace(".", ",")} m im aktuellen Maßstab. Wie lang ist sie wirklich (m)?`, "", "z. B. 42,5");
  const real = parseFloat(String(v || "").replace(",", "."));
  setTool("hand");
  if (!(real > 0)) return;
  const k = real / L3;
  commit((e) => {
    const bg = e.floorBg[F2().id];
    Object.assign(bg, { x: f3(a[0] + (bg.x - a[0]) * k), y: f3(a[1] + (bg.y - a[1]) * k), w: f3(bg.w * k), h: f3(bg.h * k), scale: +(bg.scale * k).toFixed(1) });
  });
  toast(`Plan eingemessen (Maßstab ca. 1:${Math.round(BG(F2()).scale)})`);
}
var roomSize = (poly) => {
  const xs = poly.map((q) => q[0]), ys = poly.map((q) => q[1]);
  return f3(clamp(Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 7, 0.45, 4));
};
async function planRoomAt(w, loud = false) {
  const fl = F2(), bg = BG(fl);
  if (!bg) return null;
  if (fl.walls.length && roomArea(fl, { x: w[0], y: w[1] })) return null;
  const r = await detectRoom(bg, w[0], w[1]).catch((err) => ({ error: err.message }));
  if (r.error) {
    toast(r.error, 4500);
    return null;
  }
  return r.poly;
}
function roomDlg(it, w, poly) {
  if (!it && refuse()) return;
  const fl = F2();
  const nr = it ? it.nr : nextRoomNr(S.e, fl);
  const body = document.createElement("form");
  body.className = "form";
  body.onsubmit = (e) => e.preventDefault();
  const a = it ? roomArea(fl, it) : w ? roomArea(fl, { x: w[0], y: w[1], poly }) : null;
  body.innerHTML = `<div class="row"><label style="flex:0 0 120px">Nummer<input class="input" name="nr" value="${esc(nr)}" autocomplete="off"></label>
      <label style="flex:1">Name<input class="input" name="name" value="${esc((it == null ? void 0 : it.name) || "")}" placeholder="optional, z. B. Küche" autocomplete="off"></label></div>
    ${it ? `<label>Durchsuchung<div class="seg-row">${SEARCH.map((x) => {
    var _a7, _b2;
    return `<label class="seg-btn ${x.n === (((_a7 = it.search) == null ? void 0 : _a7.n) || 0) ? "on" : ""}"><input type="radio" name="search" value="${x.n}" ${x.n === (((_b2 = it.search) == null ? void 0 : _b2.n) || 0) ? "checked" : ""}>${x.name}</label>`;
  }).join("")}</div></label>` : ""}
    <div class="chips">${ROOM_NAMES.map((n) => `<button type="button" class="name-chip" data-n="${esc(n)}">${esc(n)}</button>`).join("")}</div>
    <div class="hint">${a ? `Fläche ca. ${a.toFixed(1).replace(".", ",")} m² · ` : ""}Geschoss ${esc(fl.name)} · Nummer und Name stehen später als Variable zur Verfügung, z. B. <code>{raum:${esc(nr)}}</code>.</div>`;
  body.addEventListener("click", (e) => {
    const c = e.target.closest("[data-n]");
    if (c) body.querySelector("[name=name]").value = c.dataset.n;
  });
  wireRadios(body);
  const save2 = () => {
    var _a7;
    const f = new FormData(body), n = String(f.get("nr")).trim() || nr, name = String(f.get("name")).trim();
    if (it && f.has("search") && +f.get("search") !== (((_a7 = it.search) == null ? void 0 : _a7.n) || 0)) {
      commit(() => {
        const x = F2().items.find((y) => y.id === it.id);
        if (x) {
          x.nr = n;
          x.name = name;
        }
      });
      setSearch(F2().items.find((y) => y.id === it.id), +f.get("search"));
      return;
    }
    if (fl.items.some((x) => x.type === "room" && x.nr === n && x.id !== (it == null ? void 0 : it.id))) {
      toast(`Nummer ${n} gibt es in ${fl.name} schon`);
      return false;
    }
    commit(() => {
      if (it) {
        const x = F2().items.find((y) => y.id === it.id);
        if (x) {
          x.nr = n;
          x.name = name;
        }
      } else F2().items.push({ id: uid(), type: "room", x: f3(w[0]), y: f3(w[1]), nr: n, name, size: poly ? roomSize(poly) : 0.45, ...poly ? { poly } : {} });
    });
  };
  sheet({ title: it ? `Raum ${it.nr}` : "Neuer Raum", body, edit: true, onOpen: (api2) => setTimeout(() => api2.body.querySelector("[name=name]").focus(), 60), buttons: [
    ...it ? [{ label: "Löschen", cls: "danger", onClick: () => commit(() => {
      const f = F2();
      f.items = f.items.filter((x) => x.id !== it.id);
    }) }] : [{ label: "Abbrechen" }],
    { label: it ? "Fertig" : "Anlegen", cls: "primary", onClick: save2 }
  ] });
}
function roomListDlg() {
  const rooms = listRooms(S.e, roomArea);
  const hm3 = (t) => new Date(t).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
  const rows = rooms.map((r) => `<tr data-id="${r.id}" data-floor="${r.floorId}"><td>${esc(r.floor)}</td><td><b>${esc(r.nr)}</b></td><td>${esc(r.name)}</td><td class="num">${r.area ? r.area.toFixed(1).replace(".", ",") + " m²" : "–"}</td>
    <td><span class="srch s${r.search}">${SEARCH[r.search].short}</span>${r.searchTimes.length ? ` <small>${r.searchTimes.map(hm3).join(" / ")}</small>` : ""}</td></tr>`).join("");
  const cnt = [0, 1, 2].map((n) => rooms.filter((r) => r.search === n).length);
  const body = `${rooms.length ? `<div class="srch-sum"><span class="srch s0">${cnt[0]} offen</span><span class="srch s1">${cnt[1]} einmal</span><span class="srch s2">${cnt[2]} zweimal</span></div>
    <table class="room-table"><thead><tr><th>Geschoss</th><th>Nr.</th><th>Name</th><th class="num">Fläche</th><th>Durchsucht</th></tr></thead><tbody>${rows}</tbody></table>` : '<div class="hint">Noch keine Räume. Mit dem Werkzeug <b>Raum</b> in einen Raum tippen.</div>'}
    <div class="hint">Die Raumliste ist Teil des Einsatzes (auch per Sync auf allen Tablets) und kann von späteren Funktionen wie Atemschutzüberwachung oder Messprotokoll genutzt werden.</div>
    <div class="row"><button class="btn" data-a="csv" ${rooms.length ? "" : "disabled"}>Als Tabelle (CSV) teilen</button><button class="btn" data-a="json" ${rooms.length ? "" : "disabled"}>Als Daten (JSON) teilen</button></div>`;
  const sh = sheet({ title: `Räume (${rooms.length})`, body, wide: true });
  sh.body.addEventListener("click", async (e) => {
    var _a7;
    const tr = e.target.closest("tr[data-id]");
    if (tr) {
      sh.close();
      floorId = tr.dataset.floor;
      fit();
      render();
      const it = F2().items.find((x) => x.id === tr.dataset.id);
      if (it) roomDlg(it);
      return;
    }
    const a = (_a7 = e.target.closest("[data-a]")) == null ? void 0 : _a7.dataset.a;
    if (!a) return;
    const name = `${safeName(S.e.title)}_Raeume`;
    if (a === "csv") {
      const esc22 = (v) => `"${String(v != null ? v : "").replace(/"/g, '""')}"`;
      const csv = "\uFEFF" + ["Geschoss;Nr;Name;Fläche m²;Durchsucht;Zeiten;ID", ...rooms.map((r) => [r.floor, r.nr, r.name, r.area ? r.area.toFixed(1).replace(".", ",") : "", SEARCH[r.search].name, r.searchTimes.map(hm3).join(" / "), r.id].map(esc22).join(";"))].join("\r\n");
      await shareOrDownload(new Blob([csv], { type: "text/csv" }), name + ".csv");
    }
    if (a === "json") {
      const data = { einsatz: S.e.title, stand: (/* @__PURE__ */ new Date()).toISOString(), raeume: rooms.map(({ x, y, ...r }) => ({ ...r, area: r.area ? +r.area.toFixed(1) : null })) };
      await shareOrDownload(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }), name + ".json");
    }
  });
}
function setSearch(rm, n) {
  if (refuse()) return;
  const fl = F2(), label = roomLabel(rm) || "Raum";
  commit((e) => {
    var _a7;
    const x = F2().items.find((y) => y.id === rm.id);
    if (!x) return;
    const t = (((_a7 = x.search) == null ? void 0 : _a7.t) || []).slice(0, n);
    while (t.length < n) t.push(Date.now());
    x.search = n ? { n, t } : void 0;
    if (!n) delete x.search;
    e.log.push({ id: uid(), t: Date.now(), text: `${fl.name} ${label}: ${n ? SEARCH[n].name : "Durchsuchung zurückgesetzt"}` });
  });
  toast(`${label}: ${SEARCH[n].name}`);
}

// js/mapmode.js
init_util();
var COLORS = [
  ["#c8102e", "Rot"],
  ["#0057b8", "Blau"],
  ["#ffd500", "Gelb"],
  ["#009640", "Grün"],
  ["#ff7f00", "Orange"],
  ["#7a1fa2", "Violett"],
  ["#111111", "Schwarz"],
  ["#ffffff", "Weiß"]
];
var KIND_NAME2 = { arrow: "Pfeil", line: "Linie", barrier: "Absperrung", area: "Bereich", free: "Skizze", text: "Text" };
var kindName = (o) => o.r ? "Kreis" : KIND_NAME2[o.kind] || o.kind;
var WEIGHT = { arrow: 6, line: 5, barrier: 7, free: 4, area: 3 };
var SYM_PX = { s: 34, m: 46, l: 64 };
var map;
var objLayer;
var baseLayers = [];
var locLayer;
var planLayer;
var hydLayer;
var afsLayer;
var uebLayer;
var foerderLayer;
var messLayer;
var imgLayer = null;
var inited2 = false;
var tool2 = "select";
var placingSym2 = null;
var placingForce = null;
var placeQueue = [];
var ink = null;
var moving = null;
var stroke = null;
var mess = [];
var find = (id) => S.e.map.objects.find((o) => o.id === id);
var OBJ = () => {
  var _a7;
  return ((_a7 = S.view) == null ? void 0 : _a7.objects) || S.e.map.objects;
};
function areaLabelAt(o) {
  const b = L.polygon(o.pts).getBounds();
  return L.latLng(b.getNorth(), b.getCenter().lng);
}
function eff(o) {
  if (o.kind !== "area" || !o.sec) return o;
  const s = sectionsOf(S.e).find((x) => x.id === o.sec);
  return s ? { ...o, color: s.color, label: s.name + (o.label ? " – " + o.label : "") } : o;
}
function openMap() {
  var _a7;
  if (!inited2) init3();
  const m = S.e.map;
  const c0 = m.center ? [...m.center] : null, z0 = m.zoom;
  defaultView = false;
  skipSave = true;
  map.invalidateSize();
  m.center = c0;
  m.zoom = z0;
  skipSave = !c0 && !m.image && !m.objects.length;
  if (c0) {
    const c = c0, z = z0 != null ? z0 : 17;
    map.setView(c, z, { animate: false });
    setTimeout(() => {
      var _a8;
      map.invalidateSize();
      if (((_a8 = S.e) == null ? void 0 : _a8.map) === m) map.setView(c, z, { animate: false });
    }, 60);
  } else if (m.image) {
    map.invalidateSize();
    map.fitBounds(m.image.bounds, { animate: false, padding: [10, 10] });
  } else if (m.objects.length) {
    const b = L.latLngBounds(m.objects.flatMap((o) => o.ll ? [o.ll] : o.pts));
    map.invalidateSize();
    map.fitBounds(b, { animate: false, padding: [60, 60], maxZoom: 18 });
  } else if (S.e.ziel) {
    skipSave = false;
    map.invalidateSize();
    map.setView(S.e.ziel, S.e.ueb ? 15 : 18, { animate: false });
  } else {
    map.setView([51.16, 10.45], 6, { animate: false });
    defaultView = true;
  }
  setBase(m.base || "hybrid");
  if (imgLayer) {
    map.removeLayer(imgLayer);
    imgLayer = null;
  }
  drawGas();
  setTool2("select");
  setTimeout(() => map.invalidateSize(), 50);
  render2();
  preloadHyd(S.e.ziel || (S.e.map.center && ((_a7 = S.e.map.zoom) != null ? _a7 : 0) >= 15 ? S.e.map.center : null));
  hydSoon();
}
var defaultView = false;
var locTried = /* @__PURE__ */ new Set();
function ensurePlace() {
  if (!defaultView || !S.e || S.view || document.body.dataset.mode !== "map" || S.e.map.center) return;
  const m = S.e.map;
  if (m.objects.length) {
    defaultView = false;
    skipSave = false;
    map.fitBounds(L.latLngBounds(m.objects.flatMap((o) => o.ll ? [o.ll] : o.pts)), { animate: false, padding: [60, 60], maxZoom: 18 });
  } else if (S.e.ziel) {
    defaultView = false;
    skipSave = false;
    map.setView(S.e.ziel, S.e.ueb ? 15 : 18, { animate: false });
    preloadHyd(S.e.ziel);
  } else if (S.e.ort && !locTried.has(S.e.id)) {
    defaultView = false;
    locateEinsatz(S.e.ort);
  }
}
function resizeMap() {
  if (inited2) map.invalidateSize();
}
function init3() {
  inited2 = true;
  map = L.map("map", {
    zoomControl: false,
    zoomSnap: 0,
    zoomDelta: 0.5,
    wheelPxPerZoomLevel: 90,
    maxZoom: 21,
    minZoom: 3,
    tap: false,
    boxZoom: false
  });
  map.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
  L.control.scale({ imperial: false, position: "bottomright", maxWidth: 160 }).addTo(map);
  map.createPane("bgimg").style.zIndex = 250;
  objLayer = L.layerGroup().addTo(map);
  locLayer = L.layerGroup().addTo(map);
  planLayer = L.layerGroup().addTo(map);
  map.createPane("hyd").style.zIndex = 380;
  hydLayer = L.layerGroup().addTo(map);
  foerderLayer = L.layerGroup().addTo(map);
  initFoerder(() => {
    if (inited2 && !S.view) drawFoerder(L, foerderLayer);
  });
  afsLayer = L.layerGroup().addTo(map);
  uebLayer = L.layerGroup().addTo(map);
  messLayer = L.layerGroup().addTo(map);
  setInterval(() => {
    var _a7;
    if (((_a7 = S.e) == null ? void 0 : _a7.ueb) && ["map", "present"].includes(document.body.dataset.mode)) drawUebung(L, uebLayer);
  }, 1e3);
  window.addEventListener("lk:afs", () => {
    if (inited2) drawAfs(L, afsLayer);
  });
  map.on("moveend", hydSoon);
  window.addEventListener("lk:plans", () => {
    if (S.e) render2();
  });
  window.addEventListener("lk:gaslayer", () => drawGas());
  window.addEventListener("lk:zu", () => setTool2("select"));
  bindObjCard($("#planHint"));
  bindBRPanel();
  map.on("moveend", () => {
    if (!S.e || skipSave) return;
    if (!["map", "present"].includes(document.body.dataset.mode) || document.body.dataset.screen !== "editor") return;
    const c = map.getCenter();
    S.e.map.center = [c.lat, c.lng];
    S.e.map.zoom = map.getZoom();
    persist();
  });
  buildBar();
  buildControls();
  bindOverlay();
  buildLog();
}
var tileErrors = 0;
var tileNoticeShown = false;
function tileFail() {
  if (++tileErrors < 6 || tileNoticeShown) return;
  tileNoticeShown = true;
  toast("Kartenhintergrund nicht verfügbar (offline oder Vorschau). Zeichnen funktioniert trotzdem.", 5e3);
}
function setBase(key3) {
  if (!BASES[key3]) key3 = "hybrid";
  for (const l of baseLayers) map.removeLayer(l);
  baseLayers = BASES[key3].layers.map((d, i2) => L.tileLayer(d.url, {
    maxNativeZoom: d.maxNativeZoom,
    maxZoom: 21,
    attribution: d.attr,
    crossOrigin: d.cors ? "anonymous" : void 0,
    keepBuffer: 4,
    zIndex: i2
  }).on("tileerror", tileFail).addTo(map));
  S.e.map.base = key3;
}
var bar2 = "main";
var done = null;
var doneTimer = 0;
var here = null;
var RED = "#c8102e";
var BLUE2 = "#0057b8";
var ORANGE = "#ff7f00";
var DRAW = {
  gefahr: { kind: "area", l: "Gefahren­bereich", color: RED, label: "Gefahrenbereich", i: swatch(RED), hint: "Gefahrenbereich mit dem Finger umfahren" },
  abschnitt: { kind: "area", l: "Einsatz­abschnitt", color: BLUE2, sec: true, i: swatch(BLUE2), hint: "Einsatzabschnitt mit dem Finger umfahren" },
  bereich: { kind: "area", l: "Anderer Bereich", color: ORANGE, i: swatch(ORANGE), hint: "Bereich mit dem Finger umfahren" },
  sperre: { kind: "barrier", l: "Ab­sperrung", color: RED, i: BARRIER, hint: "Absperrung mit dem Finger ziehen" },
  gebaeude: { kind: "building", l: "Gebäude", i: ICON.wall, hint: "Gebäude mit dem Finger umfahren" },
  angriff: { kind: "arrow", l: "Angriffs­weg", color: RED, hint: "Angriffsweg mit dem Finger ziehen" },
  anfahrt: { kind: "arrow", l: "Anfahrts­weg", color: BLUE2, hint: "Anfahrtsweg mit dem Finger ziehen" },
  schlauch: { kind: "line", l: "Schlauch­leitung", color: BLUE2, hint: "Schlauchleitung mit dem Finger ziehen" },
  kreis: { kind: "circle", l: "Kreis mit Radius", color: RED, i: '<i class="kb-sw rund" style="--c:' + RED + '"></i>' },
  frei: { kind: "free", l: "Freihand", i: ICON.free, hint: "Freihand zeichnen" }
};
var tint = (svg, c) => svg.replace("<svg ", `<svg style="color:${c}" `);
DRAW.angriff.i = tint(ICON.arrow, RED);
DRAW.anfahrt.i = tint(ICON.arrow, BLUE2);
DRAW.schlauch.i = tint(ICON.line, BLUE2);
var dr = (k) => ({ a: "d:" + k, l: DRAW[k].l, i: DRAW[k].i });
var sy = (id, l) => ({ a: "s:" + id, l, i: symbolSVG(id) });
function menu(name) {
  const n = unplacedForces().length, rad2 = !!prefs.rad;
  const kr = { a: "kr", l: "Kräfte", i: symbolSVG("fw-hlf"), n }, weg = { a: "m:weg", l: "Weg / Linie", i: ICON.arrow }, area2 = { a: "m:bereich", l: "Bereich", i: ICON.area };
  const search2 = { a: "search", l: "Adresse suchen", i: ICON.search }, nav = { a: "nav", l: "Navi­gation", i: ICON.nav };
  if (name === "bereich") return [dr("gefahr"), ...secsOn() ? [dr("abschnitt")] : [], dr("bereich"), dr("kreis"), dr("sperre"), dr("gebaeude")];
  if (name === "weg") return [dr("angriff"), dr("anfahrt"), dr("schlauch"), dr("frei")];
  if (name === "mehr") return [{ a: "text", l: "Text", i: ICON.text }, { a: "mess", l: "Messen", i: ICON.ruler }, search2, nav, { a: "park", l: "Fahrzeug abstellen", i: ICON.park }];
  if (name === "zeichen") return [sy("el", "Einsatz­leitung"), sy(BR_SYM, "Bereit­stellung"), sy("brand", "Brand"), sy("schadenstelle", "Schadensort"), sy("hydrant-u", "Hydrant"), { a: "pal", l: "Alle Zeichen", i: ICON.more }];
  if (name === "here") return rad2 ? [kr, { a: "m:zeichen", l: "Zeichen", i: ICON.symbol }, area2, weg, dr("sperre"), { a: "m:mehr", l: "Mehr", i: ICON.more }] : [{ ...kr, l: "Fahrzeug" }, sy("el", "Einsatz­leitung"), sy(BR_SYM, "Bereit­stellung"), sy("brand", "Brand"), area2, dr("sperre"), weg, { a: "pal", l: "Alle Zeichen", i: ICON.symbol }];
  if (locked()) return [search2, nav];
  return [kr, { a: "pal", l: "Zeichen", i: ICON.symbol }, area2, weg, { a: "m:mehr", l: "Mehr", i: ICON.more }];
}
var CANCEL = { a: "x", l: "Ab­brechen", cls: "leer" };
function barList() {
  var _a7, _b2;
  if (locked()) return menu("main");
  if (bar2 === "tool") {
    if (tool2 === "free") return [...[RED, BLUE2, "#ffd500", "#111111"].map((c, i2) => ({ a: "c:" + c, c, l: ["Rot", "Blau", "Gelb", "Schwarz"][i2], cls: "farbe" + (prefs.color === c ? " on" : "") })), { a: "x", l: "Fertig", cls: "voll" }];
    if (tool2 === "measure") return [{ a: "mzur", l: "Punkt zurück", i: ICON.undo, cls: mess.length ? "" : "aus" }, { a: "mneu", l: "Neu messen", i: ICON.ruler, cls: mess.length ? "" : "aus" }, { a: "x", l: "Fertig", cls: "voll" }];
    return [
      ...placeQueue.length ? [{ a: "skip", l: "Über­springen" }] : [],
      ...tool2 === "building" ? [{ a: "auto", l: `Dach erkennen: ${prefs.autoDetect !== false ? "an" : "aus"}`, cls: prefs.autoDetect !== false ? "on" : "" }] : [],
      CANCEL
    ];
  }
  if (bar2 === "done" && done) return [
    { a: "undo", l: "Rück­gängig", i: ICON.undo },
    ((_a7 = find(done.id)) == null ? void 0 : _a7.ll) || ((_b2 = find(done.id)) == null ? void 0 : _b2.r) ? { a: "move", l: "Ver­schieben", i: ICON.hand } : { a: "edit", l: "Ändern", i: ICON.free },
    ...done.again ? [{ a: "again", l: "Noch einmal", i: ICON.plus }] : [],
    { a: "x", l: "Fertig", cls: "voll" }
  ];
  return bar2 === "main" || bar2 === "done" ? menu("main") : [...menu(bar2), CANCEL];
}
var KEYS = { kr: "K", pal: "Z", "m:bereich": "B", "m:weg": "W", "m:mehr": "M" };
var isMain = () => locked() || bar2 === "main";
var barKeys = () => isMain() ? barList().map((b) => ({ ...b, k: KEYS[b.a] || (b.a === "search" ? "F" : "") })) : withKeys(barList());
var LETTERS = Object.fromEntries(Object.entries(KEYS).map(([a, k]) => [k.toLowerCase(), a]));
function onKey(e) {
  var _a7, _b2;
  if (document.body.dataset.screen !== "editor" || document.body.dataset.mode !== "map" || document.querySelector(".plan-viewer, .fe2-over:not([hidden])")) return;
  const k = e.key, wraps = $$("#sheets .sheet-wrap.open"), typing = (_b2 = (_a7 = e.target).closest) == null ? void 0 : _b2.call(_a7, "input, textarea, select, [contenteditable]");
  if (k === "Escape" && wraps.length) {
    e.preventDefault();
    return wraps[wraps.length - 1].querySelector(".close").click();
  }
  if (k === "Escape" && typing) return e.target.blur();
  if (wraps.length || typing || e.altKey || e.repeat && !e.ctrlKey && !e.metaKey) return;
  const used = () => {
    e.preventDefault();
    document.body.classList.add("tasten");
  };
  const low = k.toLowerCase();
  if (e.ctrlKey || e.metaKey) {
    if (low !== "z" && low !== "y") return;
    used();
    here == null ? void 0 : here.close();
    return $(low === "y" || e.shiftKey ? "#redoBtn" : "#undoBtn").click();
  }
  if (here) {
    if (k === "Escape" || /^[1-9]$/.test(k)) {
      used();
      here.key(k);
    }
    return;
  }
  if (k === "Escape") {
    used();
    return isMain() ? void 0 : act("x");
  }
  if (/^[1-9]$/.test(k)) {
    const b = !isMain() && barList()[k - 1];
    if (b) {
      used();
      act(b.a);
    }
    return;
  }
  if (low === "t") {
    used();
    return toggleLog();
  }
  if (low !== "f" && !LETTERS[low]) return;
  used();
  if (!isMain()) act("x");
  act(low === "f" ? "search" : LETTERS[low]);
}
function toggleLog() {
  document.body.classList.toggle("log-open");
  setTimeout(() => map.invalidateSize(), 260);
}
var barHtml = "";
function renderBar() {
  if (!inited2 || !S.e) return;
  if (bar2 === "done" && !find(done == null ? void 0 : done.id)) {
    bar2 = "main";
    done = null;
  }
  const h = barHTML(barKeys());
  if (h !== barHtml) $("#mapTools").innerHTML = barHtml = h;
  const chip = $("#mapChip"), t = bar2 === "tool" ? toolHint() : bar2 === "done" ? `✓ ${esc(done.text)}` : bar2 === "main" ? "" : "Was willst du einzeichnen?";
  if (chip.innerHTML !== t) chip.innerHTML = t;
  chip.classList.toggle("hidden", !t || bar2 === "mehr");
}
function setBar(b) {
  bar2 = b;
  if (b !== "done") {
    done = null;
    clearTimeout(doneTimer);
  }
  renderBar();
}
function toolHint() {
  if (tool2 === "symbol" && placingSym2) {
    const f = placingForce && S.e.forces.find((x) => x.id === placingForce);
    return `<span class="chip-sym">${symbolSVG(placingSym2, f ? { text: f.typ } : {})}</span> ${esc(f ? forceLabel(f) : symbolById(placingSym2).name)}: auf die Karte tippen${placeQueue.length ? ` <span class="chip-more">noch ${placeQueue.length}</span>` : ""}`;
  }
  if (moving) return "Auf die neue Stelle tippen";
  if (tool2 === "measure") return mess.length < 2 ? mess.length ? "Nächsten Punkt antippen" : "Punkte antippen oder die Strecke mit dem Finger ziehen" : `Strecke <b>${fmtStrecke(laenge2(mess))}</b>${mess.length > 2 ? ` · Fläche <b>${fmtFlaeche(flaeche(mess))}</b>` : ""}`;
  return tool2 === "text" ? "Auf die Karte tippen, um Text zu setzen" : esc((ink == null ? void 0 : ink.hint) || "");
}
function showDone(id, text, again3 = null, moved2 = false) {
  if (!find(id)) return;
  done = { id, text, again: again3, moved: moved2 };
  setBar("done");
  clearTimeout(doneTimer);
  doneTimer = setTimeout(() => {
    if (bar2 === "done") setBar("main");
  }, 8e3);
}
function buildBar() {
  document.addEventListener("keydown", onKey);
  $("#mapTools").addEventListener("click", (e) => {
    var _a7;
    const a = (_a7 = e.target.closest("[data-a]")) == null ? void 0 : _a7.dataset.a;
    if (a) act(a);
  });
  map.on("dragstart zoomstart click", () => {
    if (bar2 === "done") setBar("main");
  });
  mapGestures($("#mapView .map-wrap"), {
    canHold: () => tool2 === "select" && !here && !presenting2() && !S.view && !locked(),
    onHold(x, y, held) {
      const ll = map.containerPointToLatLng(L.point(x, y));
      map.dragging.disable();
      setBar("main");
      here = openHere({ wrap: $("#mapView .map-wrap"), x, y, held, rad: !!prefs.rad, menus: menu, pick: (a) => act(a, ll), onClose() {
        here = null;
        map.dragging.enable();
      } });
    },
    onTwoTap() {
      if (here || presenting2() || S.view || locked()) return;
      if (bar2 === "done") return act("undo");
      toast(undo() ? "Rückgängig gemacht" : "Nichts rückgängig zu machen");
    }
  });
}
function act(a, at3 = null) {
  const v = a.slice(2);
  if (a === "search") {
    setBar("main");
    return searchDlg();
  }
  if (a === "nav") {
    setBar("main");
    return navDlg();
  }
  if (refuse()) return;
  if (a.startsWith("m:")) return setBar(v);
  if (a === "d:kreis") return kreisDlg(at3);
  if (a.startsWith("d:")) return startDraw(v);
  if (a.startsWith("s:")) return at3 ? placeSym(v, at3) : startSym(v);
  if (a.startsWith("c:")) {
    prefs.color = v;
    savePrefs();
    return renderBar();
  }
  if (a === "kr" || a === "pal") return openMapPalette(a === "kr", at3);
  if (a === "text") return at3 ? textAt(at3) : setTool2("text");
  if (a === "park") {
    setBar("main");
    return parkVehicle();
  }
  if (a === "mess") {
    placeQueue = [];
    setTool2("measure");
    if (at3) messPunkte([llArr(at3)]);
    return;
  }
  if (a === "mzur") {
    mess.pop();
    return zeigMess();
  }
  if (a === "mneu") {
    mess = [];
    return zeigMess();
  }
  if (a === "skip") return nextForce();
  if (a === "auto") {
    prefs.autoDetect = prefs.autoDetect === false;
    savePrefs();
    return renderBar();
  }
  if (a === "x") {
    placeQueue = [];
    return setTool2("select");
  }
  const d = done;
  if (!d) return;
  if (a === "undo") {
    let n = 0;
    do
      undo();
    while (!d.moved && find(d.id) && ++n < 4);
    setBar("main");
    toast("Rückgängig gemacht");
  }
  if (a === "move") {
    setTool2("symbol", { moving: d });
  }
  if (a === "edit") {
    setBar("main");
    editObj(d.id);
  }
  if (a === "again") d.again();
}
function startDraw(k) {
  placeQueue = [];
  setTool2(DRAW[k].kind, { ink: { ...DRAW[k], k } });
}
var RADIEN = [25, 50, 100, 200, 300, 500, 1e3];
function kreisDlg(at3) {
  setBar("main");
  const body = document.createElement("div"), los = (r) => {
    sh.close();
    if (at3) setzeKreis(at3, r);
    else startKreis(r);
  };
  body.innerHTML = `<div class="radien">${RADIEN.map((r) => `<button type="button" class="btn" data-r="${r}">${fmtStrecke(r)}</button>`).join("")}</div>
    <label class="form">Anderer Radius in Metern<input class="input" name="r" inputmode="numeric" autocomplete="off" placeholder="z. B. 150"></label>`;
  const sh = sheet({ title: "Welcher Radius?", body, edit: true, buttons: [{ label: "Abbrechen" }, { label: "Übernehmen", cls: "primary", onClick: () => {
    const r = leseRadius(body.querySelector("input").value);
    if (!r) {
      toast("Bitte einen Radius wählen oder in Metern eintragen", 3500);
      return false;
    }
    los(r);
  } }] });
  body.addEventListener("click", (ev) => {
    var _a7;
    const r = (_a7 = ev.target.closest("[data-r]")) == null ? void 0 : _a7.dataset.r;
    if (r) los(+r);
  });
}
function startKreis(r) {
  placeQueue = [];
  setTool2("circle", { ink: { r, hint: `Kreis ${fmtStrecke(r)}: auf die Mitte tippen` } });
}
var kreisName = (r) => `Radius ${fmtStrecke(r)}`;
function setzeKreis(ll, r) {
  const c = llArr(ll), id = addObj({ kind: "area", c, r, pts: kreis(c, r), color: RED, label: kreisName(r) });
  if (!id) return;
  const b = L.latLngBounds(find(id).pts);
  if (!map.getBounds().contains(b)) map.fitBounds(b, { padding: [40, 110] });
  showDone(id, `Kreis mit ${fmtStrecke(r)} Radius gesetzt`, () => startKreis(r));
}
function messPunkte(pts) {
  mess.push(...pts);
  zeigMess();
}
function zeigMess() {
  messLayer.clearLayers();
  if (tool2 === "measure" && mess.length) {
    if (mess.length > 2) L.polygon(mess, { stroke: false, fillColor: "#ffd500", fillOpacity: 0.18, interactive: false }).addTo(messLayer);
    L.polyline(mess, { color: "#111", weight: 7, interactive: false }).addTo(messLayer);
    L.polyline(mess, { color: "#ffd500", weight: 4, interactive: false }).addTo(messLayer);
    for (const p of mess) L.circleMarker(p, { radius: 6, color: "#111", weight: 2, fillColor: "#ffd500", fillOpacity: 1, interactive: false }).addTo(messLayer);
  }
  renderBar();
}
function startSym(id) {
  placeQueue = [];
  placingForce = null;
  placingSym2 = id;
  setTool2("symbol");
}
function placeSym(sym2, ll) {
  const id = addObj({ kind: "symbol", sym: sym2, ll: llArr(ll), size: prefs.symSize, label: "", text: "" });
  if (id) showDone(id, `${symbolById(sym2).name} gesetzt`, () => startSym(sym2));
}
function textAt(ll) {
  promptDlg("Text auf der Karte", "", "z. B. Abschnitt Nord").then((t) => {
    const id = t && addObj({ kind: "text", ll: llArr(ll), label: t, color: prefs.color, size: "m" });
    if (id) showDone(id, "Text gesetzt");
  });
}
function openMapPalette(nurKraefte = false, at3 = null) {
  if (refuse()) return;
  setTool2("select");
  openPalette((id) => at3 ? placeSym(id, at3) : startSym(id), {
    only: nurKraefte ? "kr" : "zeichen",
    forces: {
      at: at3,
      place(ids) {
        if (at3) {
          placeForceAt(ids[0], at3);
          return forceDone(ids[0]);
        }
        placeQueue = ids.slice(1);
        startForce(ids[0]);
      },
      target(item, x, y) {
        const ll = clientToLL(x, y);
        return ll ? dropTargetAt(ll, { clientX: x, clientY: y }, item) : null;
      },
      drop: dropFromPalette,
      show(oid) {
        const o = find(oid);
        if (!o) return;
        map.flyTo(o.ll, Math.max(map.getZoom(), 18), { duration: 0.6 });
        toast("Schon auf der Karte – zum Verschieben das Zeichen ziehen");
      }
    }
  });
}
function forceDone(fid) {
  const f = S.e.forces.find((x) => x.id === fid);
  if (f == null ? void 0 : f.obj) showDone(f.obj, `${forceLabel(f)} gesetzt`);
}
function clientToLL(x, y) {
  const r = $("#map").getBoundingClientRect();
  if (x < r.left || x > r.right || y < r.top || y > r.bottom) return null;
  return map.containerPointToLatLng(L.point(x - r.left, y - r.top));
}
function dropFromPalette(item, x, y, hot) {
  if (refuse()) return true;
  const ll = clientToLL(x, y);
  if (!ll) return false;
  const t = hot || dropTargetAt(ll, { clientX: x, clientY: y }, item);
  setTool2("select");
  if (item.fid) {
    const f = S.e.forces.find((z) => z.id === item.fid);
    if (!f) return false;
    if (t) {
      dropForceOn(f.id, t);
      return true;
    }
    const o = f.obj && find(f.obj);
    if (o) {
      commit(() => {
        o.ll = llArr(ll);
      });
      return true;
    }
    placeForceAt(f.id, ll);
    forceDone(f.id);
    return true;
  }
  const sym2 = item.sym;
  if (!sym2) return false;
  if (!t) {
    placeSym(sym2, ll);
    return true;
  }
  let nf = null;
  commit((e) => {
    var _a7;
    if (t.sid) {
      nf = forceFromSym(e, sym2, { status: "bereit", sec: t.sid, ankunft: Date.now() });
      e.log.push({ id: uid(), t: Date.now(), text: `${forceLabel(nf)} → ${((_a7 = brOf(e, t.sid)) == null ? void 0 : _a7.name) || "Bereitstellungsraum"}` });
    } else if (t.vid) {
      nf = forceFromSym(e, sym2, { status: "vorort", ankunft: Date.now() });
      attachLeader(e, nf.id, t.vid);
    }
  });
  if (!nf) return true;
  const fid = nf.id, person2 = sym2 === "fw-fk";
  promptDlg(person2 ? "Führungskraft: Funktion und Name" : "Funkrufname des Fahrzeugs", "", person2 ? "z. B. KBM Müller" : "z. B. Florian Taufkirchen 40/1").then((v) => {
    v = (v || "").trim();
    if (!v) return;
    commit((e) => {
      const f = e.forces.find((z) => z.id === fid);
      if (!f) return;
      if (person2) {
        const m = v.match(/^(KBR|KBI|KBM|KDT|ÖEL|ZF|GF|VF)\b\.?\s*(.*)$/i);
        if (m) {
          f.typ = m[1].toUpperCase();
          f.name = m[2] || m[1].toUpperCase();
        } else f.name = v;
      } else f.name = v;
    });
  });
  return true;
}
function startForce(fid) {
  const f = S.e.forces.find((x) => x.id === fid);
  if (!f || f.obj && find(f.obj)) return nextForce();
  placingSym2 = forceSym(f);
  placingForce = fid;
  setTool2("symbol");
}
function nextForce() {
  while (placeQueue.length) {
    const id = placeQueue.shift(), f = S.e.forces.find((x) => x.id === id);
    if (f && !(f.obj && find(f.obj)) && f.status !== "ab") return startForce(id);
  }
  endTool();
}
function setTool2(t, o = {}) {
  if (t !== "select" && refuse()) t = "select";
  tool2 = t;
  ink = o.ink || null;
  moving = o.moving || null;
  if (t !== "symbol" || moving) {
    placingSym2 = null;
    placingForce = null;
  }
  $("#mapDraw").classList.toggle("active", t !== "select");
  mess = [];
  messLayer.clearLayers();
  setBar(t === "select" ? "main" : "tool");
  render2();
}
var placedAt = 0;
function endTool() {
  setTool2("select");
  placedAt = Date.now();
}
var justPlaced = () => !!here || Date.now() - placedAt < 500;
var FAVS = ["el", BR_SYM, "schadenstelle", "brand-entst", "brand", "brand-voll"];
var FAV_NAME = { schadenstelle: "Schadensort", "brand-entst": "Brand (Entstehung)", brand: "Brand", "brand-voll": "Vollbrand" };
function openPalette(onPick, opt2 = {}) {
  var _a7, _b2;
  const live = () => opt2.forces && S.e && !S.view ? (S.e.forces || []).filter((f) => f.status !== "ab") : [];
  const onMap = (f) => !!(f.obj && S.e.map.objects.some((o) => o.id === f.obj));
  const parked = (f) => !!brOf(S.e, f.sec) || !!carrierOf(S.e, f);
  const fav = !!opt2.forces && !!S.e && !S.view, onlyKr = opt2.only === "kr";
  const catList = fav ? [{ id: "kr", name: onlyKr ? "Kräfte" : "★ Favoriten" }, ...onlyKr ? [] : CATEGORIES] : CATEGORIES;
  let start = opt2.cat || (fav ? "kr" : prefs.lastCat || "fzg");
  if (!catList.some((c) => c.id === start)) start = "fzg";
  const cats = catList.map((c) => `<button class="seg-btn ${c.id === "kr" ? "seg-kr" : ""}" data-cat="${c.id}">${c.name}</button>`).join("");
  const body = document.createElement("div");
  body.innerHTML = `${onlyKr ? "" : `<div class="seg-row">${cats}</div>`}<div class="palette"></div>`;
  const pal = body.querySelector(".palette");
  const showForces = () => {
    const byRank = placeOrder(), list = live().map((f) => ({ f, on: onMap(f) })).sort((a, b) => a.on - b.on || parked(a.f) - parked(b.f) || byRank(a.f, b.f));
    const n = list.filter((x) => !x.on && !parked(x.f)).length;
    if (!onlyKr) {
      pal.innerHTML = FAVS.map((id) => `<button class="pal-item" data-id="${id}">${symbolSVG(id)}<span>${esc(FAV_NAME[id] || symbolById(id).name)}</span></button>`).join("");
      return;
    }
    pal.innerHTML = (list.length ? "" : `<p class="hint kr-hint">Noch keine Kräfte – sie kommen aus Alarmfax, FE2 oder der Kräfteübersicht.</p>`) + (n > 1 && !opt2.forces.at ? `<button class="btn primary kr-all" data-all>Alle ${n} nacheinander platzieren</button>` : "") + list.map(({ f, on }) => {
      var _a8, _b3;
      return `<button class="pal-item kr-item ${on ? "placed" : ""}" data-f="${f.id}" title="${esc(forceLabel(f))}">
        ${symbolSVG(forceSym(f), { text: f.typ })}<span class="kr-name">${esc(f.name || f.typ || "Einheit")}</span>
        ${f.name && f.typ ? `<small>${esc(f.typ)}</small>` : ""}
        <i class="kr-st" style="--c:${((_a8 = STATUS2[f.status]) == null ? void 0 : _a8.color) || "#8a8f98"}">${esc(((_b3 = STATUS2[f.status]) == null ? void 0 : _b3.name) || "")}</i>
        ${on ? '<em class="kr-ok">✓ auf Karte</em>' : brOf(S.e, f.sec) ? `<em class="kr-ok kr-br">im ${esc(brOf(S.e, f.sec).name.length > 14 ? "BR" : brOf(S.e, f.sec).name)}</em>` : carrierOf(S.e, f) ? `<em class="kr-ok kr-at">auf ${esc(((c) => c.typ || c.name || "Fahrzeug")(carrierOf(S.e, f)))}</em>` : ""}</button>`;
    }).join("") + (list.length ? `<p class="hint kr-hint">Antippen, dann auf die Karte tippen – oder direkt auf die Karte ziehen: auf ein Bereitstellungsraum-Zeichen bzw. die Bereitstellungs-Leiste, Führungskräfte auch auf ein Fahrzeug. Name und Typ bleiben mit Kräfteübersicht und Funkskizze verknüpft. Bereits platzierte Kräfte sind grün markiert – Antippen zeigt sie auf der Karte.</p>` : "");
  };
  const show3 = (cat) => {
    if (cat !== "kr") {
      prefs.lastCat = cat;
      savePrefs();
    }
    $$(".seg-btn", body).forEach((b) => b.classList.toggle("on", b.dataset.cat === cat));
    pal.classList.toggle("kr-pal", cat === "kr");
    if (cat === "kr") return showForces();
    pal.innerHTML = SYMBOLS.filter((s) => s.cat === cat).map((s) => `<button class="pal-item" data-id="${s.id}">${symbolSVG(s.id)}<span>${esc(s.name)}</span></button>`).join("");
  };
  const sh = sheet({ title: onlyKr ? "Alarmierte Kräfte" : fav ? "Zeichen wählen" : "Taktisches Zeichen wählen", body, wide: true });
  let drag3 = null, justDragged = false;
  body.addEventListener("click", (e) => {
    if (justDragged) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    const c = e.target.closest("[data-cat]");
    if (c) return show3(c.dataset.cat);
    if (e.target.closest("[data-all]")) {
      const ids = live().filter((f) => !onMap(f) && !parked(f)).sort(placeOrder()).map((f) => f.id);
      if (ids.length) {
        sh.close();
        opt2.forces.place(ids);
      }
      return;
    }
    const fi = e.target.closest("[data-f]");
    if (fi) {
      const f = (S.e.forces || []).find((x) => x.id === fi.dataset.f);
      if (!f) return;
      sh.close();
      return onMap(f) ? opt2.forces.show(f.obj) : opt2.forces.place([f.id]);
    }
    const it = e.target.closest(".pal-item[data-id]");
    if (it) {
      sh.close();
      onPick(it.dataset.id);
    }
  });
  if ((_a7 = opt2.forces) == null ? void 0 : _a7.drop) {
    const hotOff = () => {
      var _a8, _b3;
      (_b3 = (_a8 = drag3 == null ? void 0 : drag3.hot) == null ? void 0 : _a8.el) == null ? void 0 : _b3.classList.remove("br-hot");
      if (drag3) drag3.hot = null;
    };
    const begin = (ev) => {
      var _a8, _b3;
      drag3.on = true;
      clearTimeout(drag3.timer);
      const g = document.createElement("div");
      g.className = "drag-ghost pal-ghost";
      g.innerHTML = ((_a8 = drag3.src.querySelector("svg")) == null ? void 0 : _a8.outerHTML) + `<span>${esc(((_b3 = drag3.src.querySelector("span")) == null ? void 0 : _b3.textContent) || "")}</span>`;
      document.body.append(g);
      drag3.ghost = g;
      drag3.src.classList.add("dragging");
      sh.el.classList.add("drag-out");
      move(ev);
    };
    const move = (ev) => {
      var _a8, _b3;
      drag3.cx = ev.clientX;
      drag3.cy = ev.clientY;
      drag3.ghost.style.transform = `translate(${ev.clientX - 30}px, ${ev.clientY - 28}px)`;
      const t = opt2.forces.target(drag3.item, ev.clientX, ev.clientY);
      if ((t == null ? void 0 : t.key) !== ((_a8 = drag3.hot) == null ? void 0 : _a8.key)) {
        hotOff();
        (_b3 = t == null ? void 0 : t.el) == null ? void 0 : _b3.classList.add("br-hot");
        drag3.hot = t;
      }
    };
    const stop = (ev, cancel) => {
      var _a8, _b3, _c, _d, _e;
      if (!drag3 || ev.pointerId !== drag3.id) return;
      const d = drag3;
      drag3 = null;
      clearTimeout(d.timer);
      if (!d.on) return;
      (_a8 = d.ghost) == null ? void 0 : _a8.remove();
      d.src.classList.remove("dragging");
      (_c = (_b3 = d.hot) == null ? void 0 : _b3.el) == null ? void 0 : _c.classList.remove("br-hot");
      justDragged = true;
      setTimeout(() => {
        justDragged = false;
      }, 50);
      const ok2 = !cancel && opt2.forces.drop(d.item, (_d = ev.clientX) != null ? _d : d.cx, (_e = ev.clientY) != null ? _e : d.cy, d.hot);
      if (ok2) sh.close();
      else sh.el.classList.remove("drag-out");
    };
    const onMove = (ev) => {
      if (!drag3 || ev.pointerId !== drag3.id) return;
      if (drag3.on) {
        ev.preventDefault();
        return move(ev);
      }
      const dx = ev.clientX - drag3.x, dy = ev.clientY - drag3.y, dist2 = Math.hypot(dx, dy);
      if (dist2 < 10) return;
      if (!drag3.touch || drag3.held || pal.classList.contains("no-scroll") || Math.abs(dx) > Math.abs(dy) * 1.3) begin(ev);
      else {
        clearTimeout(drag3.timer);
        drag3.src.classList.remove("lift");
        drag3 = null;
        off();
      }
    };
    const onTouch = (ev) => {
      if (drag3 && (drag3.on || drag3.held)) ev.preventDefault();
    };
    const onUp = (ev) => {
      drag3 == null ? void 0 : drag3.src.classList.remove("lift");
      stop(ev, false);
      if (!drag3) off();
    };
    const onCancel = (ev) => {
      drag3 == null ? void 0 : drag3.src.classList.remove("lift");
      stop(ev, true);
      if (!drag3) off();
    };
    const off = () => {
      removeEventListener("pointermove", onMove);
      removeEventListener("pointerup", onUp);
      removeEventListener("pointercancel", onCancel);
      removeEventListener("touchmove", onTouch);
    };
    body.addEventListener("pointerdown", (ev) => {
      const src = ev.target.closest(".pal-item[data-f], .pal-item[data-id]");
      if (!src || ev.button > 0) return;
      const item = src.dataset.f ? { fid: src.dataset.f } : { sym: src.dataset.id };
      off();
      drag3 = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, src, item, on: false, hot: null, touch: ev.pointerType === "touch", held: false };
      if (drag3.touch) {
        const d = drag3;
        d.timer = setTimeout(() => {
          if (drag3 === d) {
            d.held = true;
            d.src.classList.add("lift");
          }
        }, 280);
      }
      addEventListener("pointermove", onMove, { passive: false });
      addEventListener("pointerup", onUp);
      addEventListener("pointercancel", onCancel);
      addEventListener("touchmove", onTouch, { passive: false });
    });
  }
  show3(start);
  if ((_b2 = opt2.forces) == null ? void 0 : _b2.drop) {
    const fit2 = () => {
      const sb4 = sh.el.querySelector(".sheet-body");
      pal.classList.toggle("no-scroll", !!sb4 && sb4.scrollHeight <= sb4.clientHeight + 2);
    };
    requestAnimationFrame(fit2);
    body.addEventListener("click", () => requestAnimationFrame(fit2));
  }
}
var inkColor = () => (ink == null ? void 0 : ink.color) || prefs.color;
function bindOverlay() {
  const ov = $("#mapDraw");
  const svg = $("#mapPreview");
  let anchor = null, z0 = 0;
  const toLL = (p) => map.containerPointToLatLng(L.point(p[0], p[1]));
  attachGestures(ov, {
    penOnly: () => prefs.penOnly,
    onNavStart(c) {
      map.stop();
      anchor = toLL(c);
      z0 = map.getZoom();
    },
    onNav({ c, scale }) {
      const z = clamp(z0 + Math.log2(scale), map.getMinZoom(), map.getMaxZoom());
      const centerPx = map.project(anchor, z).subtract(L.point(c[0], c[1])).add(map.getSize().divideBy(2));
      map.setView(map.unproject(centerPx, z), z, { animate: false });
    },
    onWheel(p, e) {
      map.setZoomAround(L.point(p[0], p[1]), map.getZoom() - e.deltaY / 250, { animate: false });
    },
    onStrokeStart(p) {
      stroke = [p];
      if (tool2 === "building") {
        svg.innerHTML = `<polyline fill="rgba(255,255,255,.25)" stroke="#111" stroke-width="3" stroke-dasharray="6 4" stroke-linecap="round" stroke-linejoin="round"/>`;
      } else if (tool2 === "measure") {
        svg.innerHTML = '<polyline fill="none" stroke="#ffd500" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>';
      } else if (["arrow", "line", "barrier", "area", "free"].includes(tool2)) {
        svg.innerHTML = `<polyline fill="${tool2 === "area" ? inkColor() + "33" : "none"}" stroke="${inkColor()}" stroke-width="${WEIGHT[tool2]}" stroke-linecap="round" stroke-linejoin="round" ${tool2 === "barrier" ? 'stroke-dasharray="12 12"' : ""}/>`;
      }
    },
    onStrokeMove(p) {
      if (!stroke) return;
      stroke.push(p);
      const pl = svg.firstChild;
      if (pl) pl.setAttribute("points", stroke.map((q) => q.join(",")).join(" "));
    },
    onStrokeCancel() {
      stroke = null;
      svg.innerHTML = "";
    },
    onStrokeEnd(p, isTap) {
      const pts = stroke;
      stroke = null;
      svg.innerHTML = "";
      if (!pts) return;
      if (tool2 === "symbol" && moving) {
        const m = moving, ll = llArr(toLL(pts[0]));
        endTool();
        if (!find(m.id)) return;
        commit(() => {
          const x = find(m.id);
          if (x.r) {
            x.c = ll;
            x.pts = kreis(ll, x.r);
          } else x.ll = ll;
        });
        return showDone(m.id, "Verschoben", m.again, true);
      }
      if (tool2 === "symbol" && placingSym2 && placingForce) {
        const fid = placingForce;
        placeForceAt(fid, toLL(pts[0]), placingSym2, symbolById(placingSym2));
        nextForce();
        if (tool2 === "select") forceDone(fid);
        return;
      }
      if (tool2 === "symbol" && placingSym2) {
        const sym2 = placingSym2;
        endTool();
        return placeSym(sym2, toLL(pts[0]));
      }
      if (tool2 === "text") {
        endTool();
        return textAt(toLL(pts[0]));
      }
      if (tool2 === "circle") {
        const { r } = ink;
        endTool();
        return setzeKreis(toLL(pts[0]), r);
      }
      if (tool2 === "measure") return messPunkte((isTap || pts.length < 3 ? [pts[0]] : rdp(pts, 1.5)).map((q) => llArr(toLL(q))));
      if (isTap || pts.length < 3) return;
      if (tool2 === "building") return takeBuildingAuto(pts);
      const eps = tool2 === "free" ? 1.5 : 4;
      let simp = rdp(pts, eps);
      if (tool2 === "area" && simp.length < 3) return;
      if (simp.length < 2) return;
      const kind = tool2, d = ink, color = inkColor();
      if (kind !== "free") endTool();
      const id = addObj({ kind, pts: simp.map((q) => llArr(toLL(q))), color, label: (d == null ? void 0 : d.label) || "" });
      if (!id || kind === "free") return;
      showDone(id, `${(d == null ? void 0 : d.l) || KIND_NAME2[kind]} eingezeichnet`, d ? () => startDraw(d.k) : null);
      if (d == null ? void 0 : d.sec) areaSecDlg(id);
    }
  });
}
function placeForceAt(fid, latlng, sym2, sd) {
  const f0 = S.e.forces.find((x) => x.id === fid);
  if (!f0) return;
  sym2 || (sym2 = forceSym(f0));
  sd || (sd = symbolById(sym2));
  const oid = uid(), ll = llArr(latlng);
  commit((e) => {
    const f = e.forces.find((x) => x.id === fid);
    if (!f) return;
    e.map.objects.push({ id: oid, t: Date.now(), kind: "symbol", sym: sym2, ll, size: prefs.symSize, label: f.name || "", text: sd.editableText ? f.typ || "" : "" });
    linkForce(fid, oid);
    if (f.at) detachLeader(e, f);
    if (brOf(e, f.sec)) leaveBR(e, f, areaSecAt(e, ll));
    else secFromArea(e, f, ll);
  });
}
function dropForceOn(fid, t) {
  var _a7, _b2;
  const f = S.e.forces.find((x) => x.id === fid);
  if (!f) return;
  if (t.sid) {
    moveToBR(fid, t.sid);
    return toast(`${forceLabel(f)} → ${((_a7 = brOf(S.e, t.sid)) == null ? void 0 : _a7.name) || "Bereitstellungsraum"}`);
  }
  if (t.vid) {
    const v = S.e.forces.find((x) => x.id === t.vid);
    if (!v) return;
    commit((e) => attachLeader(e, fid, t.vid));
    toast(`${forceLabel(f)} ist jetzt auf ${forceLabel(v)}${v.sec ? " – " + (v.sec === "el" ? "Einsatzleitung" : ((_b2 = S.e.sections.find((s) => s.id === v.sec)) == null ? void 0 : _b2.name) || "Abschnitt") : ""}`, 3500);
  }
}
async function takeBuildingAuto(lasso) {
  var _a7;
  if (prefs.autoDetect === false) return takeBuilding(lasso, true);
  const sz = map.getSize(), W = sz.x, H2 = sz.y;
  let res = null, x0 = 0, y0 = 0;
  try {
    const cv = document.createElement("canvas");
    cv.width = W;
    cv.height = H2;
    const ctx3 = cv.getContext("2d");
    const tiles = await renderTiles(W, H2, 1);
    if (tiles) ctx3.drawImage(tiles, 0, 0, W, H2);
    const im = S.e.map.image;
    if (im) {
      const bi = await loadImage(im.src), b = L.latLngBounds(im.bounds);
      const p1 = map.latLngToContainerPoint(b.getNorthWest()), p2 = map.latLngToContainerPoint(b.getSouthEast());
      ctx3.globalAlpha = (_a7 = im.opacity) != null ? _a7 : 1;
      ctx3.drawImage(bi, p1.x, p1.y, p2.x - p1.x, p2.y - p1.y);
      ctx3.globalAlpha = 1;
    }
    if (tiles || im) {
      const xs = lasso.map((p) => p[0]), ys = lasso.map((p) => p[1]);
      x0 = Math.max(0, Math.floor(Math.min(...xs)) - 2);
      y0 = Math.max(0, Math.floor(Math.min(...ys)) - 2);
      const x1 = Math.min(W, Math.ceil(Math.max(...xs)) + 2), y1 = Math.min(H2, Math.ceil(Math.max(...ys)) + 2);
      const w = x1 - x0, h = y1 - y0;
      const px = ctx3.getImageData(x0, y0, w, h).data;
      const mc = document.createElement("canvas");
      mc.width = w;
      mc.height = h;
      const mx = mc.getContext("2d");
      mx.fillStyle = "#000";
      mx.beginPath();
      lasso.forEach((p, i2) => i2 ? mx.lineTo(p[0] - x0, p[1] - y0) : mx.moveTo(p[0] - x0, p[1] - y0));
      mx.closePath();
      mx.fill();
      const ma = mx.getImageData(0, 0, w, h).data, inside = new Uint8Array(w * h);
      for (let i2 = 0; i2 < w * h; i2++) inside[i2] = ma[i2 * 4 + 3] > 127 ? 1 : 0;
      res = detectRoof(px, inside, w, h);
    }
  } catch (err) {
    console.warn("Erkennung fehlgeschlagen", err);
  }
  if (res) {
    toast("Gebäudeumriss im Luftbild erkannt");
    return takeBuilding(res.pts.map((p) => [p[0] + x0, p[1] + y0]), true);
  }
  toast("Dach nicht sicher erkannt – Lasso-Umriss wird verwendet", 3500);
  takeBuilding(lasso, true);
}
function takeBuilding(pts, auto = false) {
  const mpp = 40075016686e-3 * Math.cos(map.getCenter().lat * Math.PI / 180) / (256 * Math.pow(2, map.getZoom()));
  let m = pts.map((p) => [p[0] * mpp, p[1] * mpp]);
  const total = m.reduce((s, p, i2) => i2 ? s + Math.hypot(p[0] - m[i2 - 1][0], p[1] - m[i2 - 1][1]) : 0, 0);
  if (total < 4) return toast("Bitte das ganze Gebäude umfahren");
  if (Math.hypot(m[0][0] - m[m.length - 1][0], m[0][1] - m[m.length - 1][1]) < total * 0.25) m.push(m[0].slice());
  const simp = rdp(m, Math.max(0.3, (auto ? 2.5 : 5) * mpp));
  const hist = new Float64Array(90);
  for (let i2 = 1; i2 < simp.length; i2++) {
    const dx = simp[i2][0] - simp[i2 - 1][0], dy = simp[i2][1] - simp[i2 - 1][1], l = Math.hypot(dx, dy);
    const deg = (Math.atan2(dy, dx) * 180 / Math.PI % 90 + 90) % 90;
    for (let k = -3; k <= 3; k++) hist[(Math.round(deg) + k + 90) % 90] += l * (4 - Math.abs(k));
  }
  let bi = 0;
  for (let k = 1; k < 90; k++) if (hist[k] > hist[bi]) bi = k;
  let ang = (bi > 45 ? bi - 90 : bi) * Math.PI / 180;
  const ca = Math.cos(-ang), sa = Math.sin(-ang);
  m = m.map(([x, y]) => [x * ca - y * sa, x * sa + y * ca]);
  const minX = Math.min(...m.map((p) => p[0])), minY = Math.min(...m.map((p) => p[1]));
  m = m.map(([x, y]) => [x - minX + 1, y - minY + 1]);
  const walls = strokeToWalls(m, [], 1 / mpp, auto ? { eps: Math.max(0.6, 6 * mpp), minL: Math.max(1, 10 * mpp), ortho: true, strict: true, jog: Math.max(3, 18 * mpp) } : { eps: Math.max(0.4, 5 * mpp), minL: Math.max(0.6, 8 * mpp) });
  if (walls.length < 3) return toast("Umriss nicht erkannt – bitte langsamer und geschlossen umfahren", 4e3);
  const finish2 = (replace) => {
    importOutline(walls, replace, (-ang * 180 / Math.PI % 360 + 360) % 360);
    setTool2("select");
    window.dispatchEvent(new CustomEvent("lk:mode", { detail: "floor" }));
    toast(`${walls.length} Außenwände übernommen${Math.abs(ang) > 0.02 ? " (Plan gerade ausgerichtet)" : ""}`, 3500);
  };
  const target = outlineTarget();
  if (!target.walls.length) return finish2(false);
  sheet({
    title: `Geschoss ${target.name} enthält schon Wände`,
    body: '<div class="hint">Soll der Gebäudeumriss ergänzt werden oder die vorhandenen Wände ersetzen?</div>',
    buttons: [{ label: "Abbrechen" }, { label: "Ersetzen", cls: "danger", onClick: () => finish2(true) }, { label: "Hinzufügen", cls: "primary", onClick: () => finish2(false) }]
  });
}
var llArr = (ll) => [+ll.lat.toFixed(7), +ll.lng.toFixed(7)];
function addObj(o) {
  if (refuse()) return;
  o.id = uid();
  o.t = Date.now();
  commit((e) => e.map.objects.push(o));
  return o.id;
}
var secsOn = () => !!S.e && !S.e.afs && document.body.dataset.level === "gross";
function assignArea(oid, sec) {
  const o = find(oid);
  if (!o || (o.sec || null) === (sec || null)) return;
  let n = 0;
  commit((e) => {
    n = setAreaSection(e, oid, sec);
  });
  const s = sec && S.e.sections.find((x) => x.id === sec);
  if (s) toast(`Bereich → ${s.name}${n ? ` · ${n} ${n === 1 ? "Einheit" : "Einheiten"} im Bereich zugeordnet` : ""}`, 3500);
  if (s) {
    const others = othersInArea(S.e, oid);
    if (others.length) askMove(others.map((f) => f.id), sec);
  }
}
async function askMove(fids, sec) {
  const secName2 = (id) => {
    var _a7;
    return id === "el" ? "Einsatzleitung" : ((_a7 = S.e.sections.find((x) => x.id === id)) == null ? void 0 : _a7.name) || "Abschnitt";
  };
  const fs = fids.map((id) => S.e.forces.find((f) => f.id === id)).filter(Boolean);
  if (!fs.length) return;
  const msg = fs.length === 1 ? `${forceLabel(fs[0])} gehört zu ${secName2(fs[0].sec)}. In ${secName2(sec)} wechseln?` : `${fs.length} Fahrzeuge im Bereich gehören zu anderen Abschnitten (${fs.map((f) => `${f.name || f.typ} – ${secName2(f.sec)}`).join(", ")}). In ${secName2(sec)} übernehmen?`;
  if (!await confirmDlg(msg, fs.length === 1 ? "Wechseln" : "Übernehmen")) return;
  commit((e) => {
    for (const id of fids) moveToSection(e, e.forces.find((f) => f.id === id), sec);
  });
  toast(`${fs.length === 1 ? forceLabel(fs[0]) : fs.length + " Fahrzeuge"} → ${secName2(sec)}`);
}
function areaSecDlg(oid) {
  const secs = (S.e.sections || []).filter((s) => !s.br);
  const body = document.createElement("div");
  body.className = "area-sec";
  body.innerHTML = `<p class="hint">Ordne den Bereich einem Einsatzabschnitt zu. Er bekommt dessen Farbe und Namen; Fahrzeuge, die darin stehen oder hineingesetzt werden, kommen in den Abschnitt.</p>
    <div class="area-sec-list">${secs.map((s) => `<button type="button" class="btn area-sec-btn" data-sec="${s.id}" style="--c:${s.color}"><i></i>${esc(s.name)}</button>`).join("")}
    <button type="button" class="btn area-sec-btn new" data-sec="__new">+ Neuer Abschnitt</button></div>`;
  const sh = sheet({ title: "Einsatzabschnitt für den Bereich?", body, buttons: [{ label: "Ohne Abschnitt" }] });
  body.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-sec]");
    if (!b) return;
    sh.close();
    if (b.dataset.sec === "__new") editSection(null, (nid) => assignArea(oid, nid));
    else assignArea(oid, b.dataset.sec);
  });
}
window.addEventListener("lk:showSec", (ev) => {
  var _a7;
  const areas = (((_a7 = S.e) == null ? void 0 : _a7.map.objects) || []).filter((o) => o.kind === "area" && o.sec === ev.detail);
  window.dispatchEvent(new CustomEvent("lk:mode", { detail: "map" }));
  if (!areas.length) return;
  setTimeout(() => {
    resizeMap();
    map.fitBounds(L.latLngBounds(areas.flatMap((o) => o.pts)), { padding: [60, 60], maxZoom: 19 });
  }, 80);
});
function render2() {
  if (!inited2 || !S.e) return;
  objLayer.clearLayers();
  brMarkers.clear();
  vehMarkers.clear();
  renderImage();
  const order = { area: 0, free: 1, line: 1, barrier: 1, arrow: 2, text: 3, symbol: 4 };
  const objs = OBJ().slice().sort((a, b) => order[a.kind] - order[b.kind]);
  for (const o of objs) drawObj(eff(o));
  if (S.view) foerderLayer.clearLayers();
  else drawFoerder(L, foerderLayer);
  drawAfs(L, afsLayer);
  drawUebung(L, uebLayer);
  planLayer.clearLayers();
  for (const p of plans()) if (p.ll && !isGas(p)) {
    L.marker(p.ll, { icon: L.divIcon({ className: "fwp-icon", iconSize: [34, 24], iconAnchor: [17, 12], html: `<div class="fwp" title="${esc(p.name)}">FwP</div>` }), keyboard: false, zIndexOffset: -100 }).on("click", () => openViewer(p.id, p.overview || 1)).addTo(planLayer);
  }
  $("#planHint").innerHTML = objCardHTML();
  renderBar();
  const wb = $("#windBox");
  if (wb) wb.innerHTML = windBadge(S.e.weather);
  renderBRPanel();
  renderLog();
  ensurePlace();
}
var gasLayer = null;
var gasKey = "";
async function drawGas() {
  if (!inited2) return;
  const st = gasLayerState(), p = st.on && S.e ? gasPlanFor(S.e) : null;
  if (!(p == null ? void 0 : p.geo)) {
    if (gasLayer) {
      map.removeLayer(gasLayer);
      gasLayer = null;
      gasKey = "";
    }
    return;
  }
  const key3 = p.id + JSON.stringify(p.geo) + (p.fv || p.u);
  if (gasLayer && gasKey === key3) {
    gasLayer.setOpacity(st.op);
    return;
  }
  toast("Gasschieberplan wird auf die Karte gelegt…");
  try {
    const ov = await gasOverlay(p);
    if (!ov) return;
    if (gasLayer) map.removeLayer(gasLayer);
    gasLayer = L.imageOverlay(ov.url, ov.bounds, { pane: "bgimg", opacity: st.op, interactive: false }).addTo(map);
    gasKey = key3;
  } catch (err) {
    toast("Plan konnte nicht auf die Karte gelegt werden: " + ((err == null ? void 0 : err.message) || err), 5e3);
  }
}
function renderBRPanel() {
  const el2 = $("#brPanel");
  if (!el2) return;
  const brs = presenting2() || S.view || S.e.afs ? [] : brSections(S.e);
  if (!brs.length) {
    el2.innerHTML = "";
    return;
  }
  const total = brs.reduce((a, b) => a + brUnits(S.e, b.id).length, 0);
  el2.classList.toggle("min", !!prefs.brMin);
  el2.innerHTML = `<button class="brp-head" data-brp="min"><b>Bereitstellung</b><span class="badge">${total}</span><i>${prefs.brMin ? "▸" : "▾"}</i></button>
    ${prefs.brMin ? "" : `<div class="brp-body">${brs.map((b) => {
    const us = brUnits(S.e, b.id);
    const st = [0, 1, 2].map((i2) => us.reduce((a, f) => a + (+(f.staerke || [])[i2] || 0), 0));
    return `<div class="brp-br" data-br="${b.id}"><button class="brp-name" data-brp="go:${b.id}" title="Auf der Karte zeigen">${esc(b.name)}<small>${us.length} · ${stText(st)}</small></button>
        ${us.map((f) => `<div class="brp-unit" data-bru="${f.id}">${symbolSVG(forceSym(f), { text: f.typ })}<span><b>${esc(f.name || f.typ || "Einheit")}</b>${f.name && f.typ ? `<small>${esc(f.typ)}</small>` : ""}</span></div>`).join("") || '<div class="brp-empty">Fahrzeuge auf das BR-Zeichen oder hierher ziehen</div>'}</div>`;
  }).join("")}
      <p class="brp-hint">Einheit auf die Karte ziehen = in den Einsatz. Antippen, dann auf die Karte tippen.</p></div>`}`;
}
function bindBRPanel() {
  const el2 = $("#brPanel");
  let d = null;
  el2.addEventListener("click", (ev) => {
    var _a7;
    if (d == null ? void 0 : d.moved) return;
    const a = (_a7 = ev.target.closest("[data-brp]")) == null ? void 0 : _a7.dataset.brp;
    if (a === "min") {
      prefs.brMin = !prefs.brMin;
      savePrefs();
      return renderBRPanel();
    }
    if (a == null ? void 0 : a.startsWith("go:")) {
      const b = brOf(S.e, a.slice(3));
      const o = b && find(b.obj);
      if (o) map.flyTo(o.ll, Math.max(map.getZoom(), 18), { duration: 0.6 });
      return;
    }
    const u = ev.target.closest("[data-bru]");
    if (u) {
      placeQueue = [];
      startForce(u.dataset.bru);
    }
  });
  el2.addEventListener("pointerdown", (ev) => {
    const u = ev.target.closest("[data-bru]");
    if (!u || ev.button > 0 || locked()) return;
    d = { fid: u.dataset.bru, x: ev.clientX, y: ev.clientY, src: u, ghost: null, moved: false, id: ev.pointerId };
  });
  el2.addEventListener("pointermove", (ev) => {
    if (!d || ev.pointerId !== d.id) return;
    if (!d.moved) {
      if (Math.hypot(ev.clientX - d.x, ev.clientY - d.y) < 8) return;
      d.moved = true;
      const g = document.createElement("div");
      g.className = "drag-ghost br-ghost";
      g.innerHTML = d.src.innerHTML;
      document.body.append(g);
      d.ghost = g;
      d.src.classList.add("dragging");
      try {
        el2.setPointerCapture(ev.pointerId);
      } catch (e) {
      }
    }
    ev.preventDefault();
    d.ghost.style.transform = `translate(${ev.clientX - 30}px, ${ev.clientY - 28}px)`;
  });
  const end = (ev) => {
    var _a7;
    if (!d || ev.pointerId !== d.id) return;
    const x = d;
    setTimeout(() => {
      if (d === x) d = null;
    }, 0);
    (_a7 = x.ghost) == null ? void 0 : _a7.remove();
    x.src.classList.remove("dragging");
    if (!x.moved) return;
    const r = $("#map").getBoundingClientRect(), pr = el2.getBoundingClientRect();
    const inPanel = ev.clientX >= pr.left && ev.clientX <= pr.right && ev.clientY >= pr.top && ev.clientY <= pr.bottom;
    if (inPanel || ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom) return;
    const ll = map.containerPointToLatLng(L.point(ev.clientX - r.left, ev.clientY - r.top));
    const f = S.e.forces.find((y) => y.id === x.fid);
    if (!f) return;
    placeForceAt(x.fid, ll);
    toast(`${forceLabel(f)}: aus dem Bereitstellungsraum in den Einsatz`);
  };
  el2.addEventListener("pointerup", end);
  el2.addEventListener("pointercancel", end);
}
function renderImage() {
  var _a7, _b2;
  const im = S.e.map.image;
  if (imgLayer && (!im || imgLayer._lkSrc !== im.src)) {
    map.removeLayer(imgLayer);
    imgLayer = null;
  }
  if (!im) return;
  if (!imgLayer) {
    imgLayer = L.imageOverlay(im.src, im.bounds, { pane: "bgimg", opacity: (_a7 = im.opacity) != null ? _a7 : 1, interactive: false });
    imgLayer._lkSrc = im.src;
    imgLayer.addTo(map);
  }
  imgLayer.setBounds(L.latLngBounds(im.bounds));
  imgLayer.setOpacity((_b2 = im.opacity) != null ? _b2 : 1);
}
function fitBoundsFor(w, h) {
  const sz = map.getSize(), k = Math.min(sz.x * 0.9 / w, sz.y * 0.9 / h);
  const c = sz.divideBy(2), hw = w * k / 2, hh = h * k / 2;
  const nw = map.containerPointToLatLng([c.x - hw, c.y - hh]), se = map.containerPointToLatLng([c.x + hw, c.y + hh]);
  return [[+se.lat.toFixed(7), +nw.lng.toFixed(7)], [+nw.lat.toFixed(7), +se.lng.toFixed(7)]];
}
function loadImageFile() {
  const inp = document.createElement("input");
  inp.type = "file";
  inp.accept = "image/*";
  inp.onchange = async () => {
    const f = inp.files[0];
    if (!f) return;
    toast("Bild wird geladen…");
    try {
      const url = URL.createObjectURL(f);
      const img = await loadImage(url);
      URL.revokeObjectURL(url);
      const k = Math.min(1, 2400 / Math.max(img.width, img.height));
      const cv = document.createElement("canvas");
      cv.width = Math.round(img.width * k);
      cv.height = Math.round(img.height * k);
      cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
      const src = cv.toDataURL("image/jpeg", 0.82);
      commit((e) => {
        e.map.image = { src, w: cv.width, h: cv.height, bounds: fitBoundsFor(cv.width, cv.height), opacity: 1, name: f.name };
        if (tileNoticeShown && e.map.base !== "none") {
          e.map.base = "none";
          setBase("none");
        }
      });
      toast("Kartenbild geladen");
    } catch (e) {
      toast("Bild konnte nicht geladen werden", 4e3);
    }
  };
  inp.click();
}
function symIcon(o) {
  const px = SYM_PX[o.size] || SYM_PX.m;
  const lab = prefs.showLabels && o.label || prefs.showTimes ? `<div class="sym-label">${prefs.showLabels && o.label ? `<b>${esc(o.label)}</b>` : ""}${prefs.showTimes ? `<i>${fmtTime(o.t)}</i>` : ""}</div>` : "";
  return L.divIcon({
    className: "sym-icon",
    iconSize: [px, px],
    iconAnchor: [px / 2, px / 2],
    html: `<div class="sym" style="width:${px}px;height:${px}px">${symbolSVG(o.sym, { text: o.text })}${brBadge(o)}${leadBadge(o)}${lab}</div>`
  });
}
function brBadge(o) {
  if (o.sym !== BR_SYM || S.view) return "";
  const br = brForObj(S.e, o.id);
  if (!br) return "";
  const n = brUnits(S.e, br.id).length;
  return `<span class="br-count ${n ? "" : "zero"}">${n}</span>`;
}
function leadBadge(o) {
  var _a7, _b2;
  if (o.sym === BR_SYM) return "";
  const v = (((_a7 = S.view) == null ? void 0 : _a7.forces) || S.e.forces || []).find((f) => f.obj === o.id);
  if (!v) return "";
  const ls = (((_b2 = S.view) == null ? void 0 : _b2.forces) || S.e.forces || []).filter((f) => f.at === v.id && f.status !== "ab");
  if (!ls.length) return "";
  const t = ls.map((l) => l.typ || l.name || "FK");
  return `<span class="fk-on" title="${esc(ls.map(forceLabel).join(", "))}">${symbolSVG("fw-fk", {}, 'width="18" height="18"')}${esc(t[0].length > 10 ? t[0].slice(0, 9) + "…" : t[0])}${t.length > 1 ? ` +${t.length - 1}` : ""}</span>`;
}
function textIcon(o) {
  const fs = { s: 13, m: 17, l: 24 }[o.size || "m"];
  const dark = ["#ffffff", "#ffd500"].includes(o.color);
  return L.divIcon({
    className: "txt-icon",
    iconSize: [0, 0],
    html: `<div class="map-text" style="font-size:${fs}px;color:${o.color};background:${dark ? "rgba(0,0,0,.75)" : "rgba(255,255,255,.9)"}">${esc(o.label)}</div>`
  });
}
function headIcon(o, deg) {
  return L.divIcon({
    className: "head-icon",
    iconSize: [30, 28],
    iconAnchor: [26, 14],
    html: `<svg width="30" height="28" viewBox="-26 -14 30 28" style="transform:rotate(${deg}deg);transform-origin:26px 14px"><path d="M2 0 L-22 -12 L-16 0 L-22 12 Z" fill="${o.color}" stroke="rgba(0,0,0,.6)" stroke-width="1.2" stroke-linejoin="round"/></svg>`
  });
}
function arrowAngle(pts) {
  const z = map.getZoom();
  const P = pts.map((p) => map.project(L.latLng(p), z));
  const end = P[P.length - 1];
  let i2 = P.length - 2;
  while (i2 > 0 && end.distanceTo(P[i2]) < 25) i2--;
  const a = P[i2];
  return Math.atan2(end.y - a.y, end.x - a.x) * 180 / Math.PI;
}
var presenting2 = () => document.body.dataset.mode === "present";
var brMarkers = /* @__PURE__ */ new Map();
var vehMarkers = /* @__PURE__ */ new Map();
function vehTargetAt(latlng, exceptFid) {
  var _a7;
  const p = map.latLngToContainerPoint(latlng);
  let best = null;
  for (const [oid, { mk, fid }] of vehMarkers) {
    if (fid === exceptFid) continue;
    const f = S.e.forces.find((x) => x.id === fid), o = find(oid);
    if (!canCarry(f) || !o) continue;
    const d = map.latLngToContainerPoint(o.ll).distanceTo(p);
    if (d <= 34 && (!best || d < best.d)) best = { d, key: "v" + fid, vid: fid, el: (_a7 = mk.getElement()) == null ? void 0 : _a7.querySelector(".sym") };
  }
  return best;
}
function dropTargetAt(latlng, oe, { fid, sym: sym2 }) {
  const f = fid && S.e.forces.find((x) => x.id === fid);
  const vehLike = f ? true : sym2 && sym2 !== BR_SYM && isVehicleObj({ kind: "symbol", sym: sym2 });
  const br = vehLike ? brTargetAt(latlng, oe) : null;
  if (br) return br;
  if (f ? isLeader(f) : sym2 === "fw-fk") return vehTargetAt(latlng, fid);
  return null;
}
function brTargetAt(latlng, oe) {
  var _a7, _b2, _c, _d;
  if (oe && "clientX" in oe || ((_a7 = oe == null ? void 0 : oe.touches) == null ? void 0 : _a7[0])) {
    const pt = ((_b2 = oe.touches) == null ? void 0 : _b2[0]) || ((_c = oe.changedTouches) == null ? void 0 : _c[0]) || oe;
    const box = document.elementsFromPoint(pt.clientX, pt.clientY).map((el2) => {
      var _a8;
      return (_a8 = el2.closest) == null ? void 0 : _a8.call(el2, "[data-br]");
    }).find(Boolean);
    if (box && brOf(S.e, box.dataset.br)) return { key: "p" + box.dataset.br, sid: box.dataset.br, el: box };
  }
  const p = map.latLngToContainerPoint(latlng);
  let best = null;
  for (const b of brSections(S.e)) {
    const mk = brMarkers.get(b.obj), o = find(b.obj);
    if (!mk || !o) continue;
    const d = map.latLngToContainerPoint(o.ll).distanceTo(p);
    if (d <= 40 && (!best || d < best.d)) best = { d, key: "m" + b.id, sid: b.id, el: (_d = mk.getElement()) == null ? void 0 : _d.querySelector(".sym") };
  }
  return best;
}
function drawObj(o) {
  var _a7, _b2;
  const sel = tool2 === "select" && !presenting2();
  if (o.kind === "symbol" || o.kind === "text") {
    const mk = L.marker(o.ll, { icon: o.kind === "symbol" ? symIcon(o) : textIcon(o), draggable: sel && !locked(), keyboard: false, autoPan: false });
    mk.on("click", () => {
      if (sel && !justPlaced()) editObj(o.id);
    });
    const fid = o.kind === "symbol" && o.sym !== BR_SYM && ((_b2 = (_a7 = S.e.forces) == null ? void 0 : _a7.find((f) => f.obj === o.id)) == null ? void 0 : _b2.id);
    if (o.sym === BR_SYM) brMarkers.set(o.id, mk);
    if (fid) vehMarkers.set(o.id, { mk, fid });
    let hot = null;
    mk.on("dragstart", () => {
      snapshot();
      hot = null;
    });
    if (fid) mk.on("drag", (ev) => {
      var _a8, _b3;
      const t = dropTargetAt(ev.target.getLatLng(), ev.originalEvent, { fid });
      if ((t == null ? void 0 : t.key) !== (hot == null ? void 0 : hot.key)) {
        (_a8 = hot == null ? void 0 : hot.el) == null ? void 0 : _a8.classList.remove("br-hot");
        (_b3 = t == null ? void 0 : t.el) == null ? void 0 : _b3.classList.add("br-hot");
        hot = t;
      }
    });
    mk.on("dragend", (ev) => {
      var _a8, _b3;
      (_a8 = hot == null ? void 0 : hot.el) == null ? void 0 : _a8.classList.remove("br-hot");
      if (fid && hot) {
        S.undo.pop();
        dropForceOn(fid, hot);
        hot = null;
        return;
      }
      const ll = ev.target.getLatLng(), lf = fid && S.e.forces.find((x) => x.id === fid);
      const sec = lf && (isLeader(lf) || unassigned(S.e, lf)) ? areaSecAt(S.e, llArr(ll)) : null;
      if (sec && sec !== lf.sec) {
        S.undo.pop();
        commit((e) => {
          const obj2 = find(o.id), f = e.forces.find((x) => x.id === fid);
          if (obj2) obj2.ll = llArr(ll);
          if (f) secFromArea(e, f, llArr(ll));
        });
        return toast(`${forceLabel(lf)} → ${((_b3 = S.e.sections.find((s) => s.id === sec)) == null ? void 0 : _b3.name) || "Abschnitt"}`);
      }
      const obj = find(o.id);
      if (obj) {
        obj.ll = llArr(ll);
        persist();
        emit();
      }
      const other = lf && !lf.at && !isLeader(lf) && !brOf(S.e, lf.sec) ? areaSecAt(S.e, llArr(ll)) : null;
      if (other && lf.sec && other !== lf.sec) askMove([lf.id], other);
    });
    mk.addTo(objLayer);
    return;
  }
  const base2 = { color: o.color, weight: WEIGHT[o.kind], opacity: 0.95, lineCap: "round", lineJoin: "round", interactive: false };
  if (o.kind === "area") {
    L.polygon(o.pts, { ...base2, fillColor: o.color, fillOpacity: 0.22, dashArray: "10 7" }).addTo(objLayer);
  } else if (o.kind === "barrier") {
    L.polyline(o.pts, { ...base2, color: "#ffffff" }).addTo(objLayer);
    L.polyline(o.pts, { ...base2, dashArray: "14 14", lineCap: "butt" }).addTo(objLayer);
  } else {
    L.polyline(o.pts, { ...base2, color: "rgba(0,0,0,.35)", weight: base2.weight + 3 }).addTo(objLayer);
    L.polyline(o.pts, base2).addTo(objLayer);
  }
  if (o.kind === "arrow" && o.pts.length > 1) {
    L.marker(o.pts[o.pts.length - 1], { icon: headIcon(o, arrowAngle(o.pts)), interactive: false, keyboard: false }).addTo(objLayer);
  }
  const hit = (o.kind === "area" ? L.polygon : L.polyline)(o.pts, { opacity: 0, fillOpacity: o.kind === "area" ? 1e-3 : 0, weight: 26, interactive: sel });
  hit.on("click", () => {
    if (sel && !justPlaced()) editObj(o.id);
  });
  hit.addTo(objLayer);
  if (o.label && prefs.showLabels) {
    const at3 = o.kind === "area" ? areaLabelAt(o) : o.pts[Math.floor(o.pts.length / 2)];
    L.marker(at3, { icon: L.divIcon({ className: "txt-icon", iconSize: [0, 0], html: `<div class="map-text small" style="color:#111">${esc(o.label)}</div>` }), interactive: false }).addTo(objLayer);
  }
}
function colorRow(cur) {
  return `<div class="swatches inline">${COLORS.map(([c, n]) => `<label class="sw ${c === cur ? "on" : ""}" style="--c:${c}" title="${n}"><input type="radio" name="color" value="${c}" ${c === cur ? "checked" : ""}></label>`).join("")}</div>`;
}
function sizeRow(cur) {
  return `<div class="seg-row">${[["s", "Klein"], ["m", "Mittel"], ["l", "Groß"]].map(([v, n]) => `<label class="seg-btn ${v === (cur || "m") ? "on" : ""}"><input type="radio" name="size" value="${v}" ${v === (cur || "m") ? "checked" : ""}>${n}</label>`).join("")}</div>`;
}
function wireRadios(root) {
  root.addEventListener("change", (e) => {
    if (e.target.type !== "radio") return;
    $$(`input[name="${e.target.name}"]`, root).forEach((i2) => i2.parentElement.classList.toggle("on", i2.checked));
  });
}
function leadBlock(o) {
  var _a7;
  if (o.kind !== "symbol" || o.sym === BR_SYM) return "";
  const v = (_a7 = S.e.forces) == null ? void 0 : _a7.find((f) => f.obj === o.id);
  if (!v) return "";
  const ls = leadersOn(S.e, v.id);
  if (!ls.length) return "";
  return `<div class="fk-block"><b>Führungskräfte auf diesem Fahrzeug</b>${ls.map((l) => `<div class="fk-row">${symbolSVG("fw-fk", { text: l.typ }, 'width="30" height="30"')}<span>${esc(forceLabel(l))}</span>
    <button type="button" class="btn small" data-unlead="${l.id}">Aussteigen</button></div>`).join("")}
    <small class="hint">„Aussteigen“ setzt die Führungskraft als eigenes Zeichen neben das Fahrzeug.</small></div>`;
}
function unloadLeader(fid, vehObjId) {
  const o = find(vehObjId);
  if (!o) return;
  const p = map.latLngToContainerPoint(o.ll).add(L.point(44, 0));
  placeForceAt(fid, map.containerPointToLatLng(p));
}
function editObj(id) {
  var _a7, _b2;
  const o = find(id);
  if (!o) return;
  if (bar2 === "done") setBar("main");
  const isSym = o.kind === "symbol";
  const sdef = isSym ? symbolById(o.sym) : null;
  const body = document.createElement("form");
  body.className = "form";
  body.onsubmit = (e) => e.preventDefault();
  body.innerHTML = `
    ${isSym ? `<div class="edit-head">${symbolSVG(o.sym, { text: o.text })}<b>${esc(sdef.name)}</b><button type="button" class="btn small" data-act="change">Zeichen ändern</button></div>` : ""}
    ${isSym && sdef.editableText ? `<label>Text im Zeichen<input class="input" name="text" value="${esc(o.text || "")}" placeholder="z. B. HLF 20"></label>` : ""}
    <label>${o.kind === "text" ? "Text" : "Beschriftung"}<input class="input" name="label" value="${esc(o.label || "")}" placeholder="${isSym ? "z. B. Florian Musterstadt 1/46-1" : ""}"></label>
    ${o.r ? `<label>Radius in Metern<input class="input" name="r" inputmode="numeric" autocomplete="off" value="${o.r}"></label><button type="button" class="btn" data-act="kreisweg">Kreis verschieben</button>` : ""}
    ${o.pts && o.kind !== "free" ? `<p class="hint">${o.kind === "area" ? `Fläche etwa ${fmtFlaeche(flaeche(o.pts))}` : `Länge etwa ${fmtStrecke(laenge2(o.pts))}`}</p>` : ""}
    ${isSym || o.kind === "text" ? `<label>Größe${sizeRow(o.size)}</label>` : ""}
    ${o.kind === "area" && (secsOn() || o.sec) ? `<label>Einsatzabschnitt<select class="input" name="sec"><option value="">– kein Abschnitt –</option>${(S.e.sections || []).filter((s) => !s.br).map((s) => `<option value="${s.id}" ${s.id === o.sec ? "selected" : ""}>${esc(s.name)}</option>`).join("")}<option value="__new">+ Neuer Abschnitt…</option></select></label>` : ""}
    ${!isSym ? `<label>Farbe${colorRow(o.color)}</label>` : ""}
    ${leadBlock(o)}
    <label>Zeitpunkt<input class="input" type="datetime-local" name="t" value="${toLocalInput(o.t)}"></label>
    <label>Notiz<textarea class="input" name="note" rows="2">${esc(o.note || "")}</textarea></label>`;
  wireRadios(body);
  let newSym = null;
  (_a7 = body.querySelector('[data-act="change"]')) == null ? void 0 : _a7.addEventListener("click", () => openPalette((sid) => {
    newSym = sid;
    body.querySelector(".edit-head svg").outerHTML = symbolSVG(sid);
    body.querySelector(".edit-head b").textContent = symbolById(sid).name;
  }));
  (_b2 = body.querySelector('[data-act="kreisweg"]')) == null ? void 0 : _b2.addEventListener("click", () => {
    edSh.close();
    setTool2("symbol", { moving: { id } });
  });
  body.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-unlead]");
    if (!b) return;
    ev.preventDefault();
    edSh == null ? void 0 : edSh.close();
    unloadLeader(b.dataset.unlead, o.id);
  });
  const edSh = sheet({
    title: isSym ? "Zeichen bearbeiten" : kindName(o) + " bearbeiten",
    body,
    edit: true,
    buttons: [
      { label: "Löschen", cls: "danger", onClick: () => commit((e) => {
        dropBRForObj(e, id);
        e.map.objects = e.map.objects.filter((x) => x.id !== id);
      }) },
      { label: "Duplizieren", onClick: () => commit((e) => {
        const c = JSON.parse(JSON.stringify(find(id)));
        c.id = uid();
        c.t = Date.now();
        const off = 20 / Math.pow(2, map.getZoom() - 17) * 1e-4;
        if (c.ll) c.ll = [c.ll[0] - off, c.ll[1] + off];
        else c.pts = c.pts.map((p) => [p[0] - off, p[1] + off]);
        if (c.c) c.c = [c.c[0] - off, c.c[1] + off];
        e.map.objects.push(c);
      }) },
      { label: "Fertig", cls: "primary", onClick: () => {
        const f = new FormData(body), r = f.has("r") ? leseRadius(f.get("r")) : null;
        if (f.has("r") && !r) {
          toast("Bitte den Radius in Metern eintragen", 3500);
          return false;
        }
        commit(() => {
          const x = find(id);
          if (!x) return;
          x.label = (f.get("label") || "").trim();
          if (r && r !== x.r) {
            if (x.label === kreisName(x.r)) x.label = kreisName(r);
            x.r = r;
            x.pts = kreis(x.c, r);
          }
          if (f.has("text")) x.text = (f.get("text") || "").trim();
          if (f.get("size")) x.size = f.get("size");
          if (f.get("color")) x.color = f.get("color");
          if (f.get("t") !== toLocalInput(x.t)) {
            const t = new Date(f.get("t")).getTime();
            if (!isNaN(t)) x.t = t;
          }
          x.note = (f.get("note") || "").trim();
          if (newSym) x.sym = newSym;
        });
        if (f.has("sec") && f.get("sec") !== "__new") assignArea(id, f.get("sec"));
        if (f.get("sec") === "__new") editSection(null, (nid) => assignArea(id, nid));
      } }
    ]
  });
}
function buildControls() {
  const c = $("#mapCtl");
  c.innerHTML = `
    <button class="fab" data-act="layers">${ICON.layers}<span>Karte</span></button>
    <button class="fab" data-act="locate">${ICON.locate}<span>Standort</span></button>
    <button class="fab" data-act="log">${ICON.list}<span>Tagebuch</span><kbd>T</kbd></button>`;
  c.addEventListener("click", (e) => {
    var _a7;
    const a = (_a7 = e.target.closest("[data-act]")) == null ? void 0 : _a7.dataset.act;
    if (a === "layers") layerDlg();
    if (a === "locate") locate();
    if (a === "log") toggleLog();
  });
}
function layerDlg() {
  var _a7;
  const body = Object.entries(BASES).map(([k, b]) => `<button class="list-btn ${k === S.e.map.base ? "on" : ""}" data-k="${k}">${esc(b.name)}</button>`).join("") + `<div class="hint">Kartenbereiche, die online angesehen wurden, bleiben offline verfügbar.</div>` + (locked() ? "" : `<h4 class="sub">Eigenes Kartenbild</h4><div class="hint">Luftbild, Screenshot oder Feuerwehrplan (JPG/PNG) über den aktuellen Ausschnitt legen – funktioniert auch ohne Internet.</div>` + (S.e.map.image ? `<div class="row"><button class="btn" data-img="load">Anderes Bild…</button><button class="btn" data-img="fit">An Ausschnitt anpassen</button><button class="btn danger" data-img="del">Entfernen</button></div>
         <label class="check">Deckkraft <input type="range" name="opacity" min="0.2" max="1" step="0.05" value="${(_a7 = S.e.map.image.opacity) != null ? _a7 : 1}" style="flex:1"></label>` : `<button class="btn primary" data-img="load">Bild laden…</button>`)) + `<label class="check"><input type="checkbox" name="labels" ${prefs.showLabels ? "checked" : ""}> Beschriftungen anzeigen</label><label class="check"><input type="checkbox" name="times" ${prefs.showTimes ? "checked" : ""}> Uhrzeiten an Zeichen anzeigen</label><label class="check"><input type="checkbox" name="hydrants" ${prefs.hydrants !== false ? "checked" : ""}> Hydranten und Rettungstreffpunkte (OpenStreetMap) anzeigen</label><div class="hint">Hydranten und Rettungstreffpunkte erscheinen ab Straßenebene. Einmal geladene Gebiete bleiben offline verfügbar. Daten ohne Gewähr.</div>` + (foerderCount() ? `<label class="check"><input type="checkbox" name="foerder" ${prefs.foerder !== false ? "checked" : ""}> Förderstrecken anzeigen</label>` : "");
  const sh = sheet({ title: "Kartenansicht", body });
  sh.body.addEventListener("click", (e) => {
    var _a8, _b2;
    const k = (_a8 = e.target.closest("[data-k]")) == null ? void 0 : _a8.dataset.k;
    if (k) {
      setBase(k);
      persist();
      sh.close();
    }
    const a = (_b2 = e.target.closest("[data-img]")) == null ? void 0 : _b2.dataset.img;
    if (a) sh.close();
    if (a === "load") loadImageFile();
    if (a === "fit") commit((ev) => {
      ev.map.image.bounds = fitBoundsFor(ev.map.image.w, ev.map.image.h);
    });
    if (a === "del") commit((ev) => {
      delete ev.map.image;
    });
  });
  sh.body.addEventListener("change", (e) => {
    if (e.target.name === "labels") prefs.showLabels = e.target.checked;
    if (e.target.name === "times") prefs.showTimes = e.target.checked;
    if (e.target.name === "foerder") prefs.foerder = e.target.checked;
    if (e.target.name === "hydrants") {
      prefs.hydrants = e.target.checked;
      savePrefs();
      drawHyd();
      return;
    }
    if (e.target.name === "opacity") {
      commit((ev) => {
        ev.map.image.opacity = +e.target.value;
      });
      return;
    }
    savePrefs();
    render2();
  });
}
var skipSave = false;
var HYD_MINZ = 15;
var HYD_SYM = { uh: "UH", ueh: "ÜH", wh: "WH", rohr: "SR", h: "H", saug: "S", tank: "LB", teich: "LT" };
function hydIcon(kind, sz) {
  if (kind === "rtp") return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${sz}" height="${sz}"><rect x="4" y="4" width="56" height="56" rx="8" fill="#008a3e" stroke="#fff" stroke-width="5"/><path d="M26 14h12v12h12v12H38v12H26V38H14V26h12z" fill="#fff"/></svg>`;
  const lab = HYD_SYM[kind] || "H", round = !["wh", "saug", "tank", "teich"].includes(kind), fs = lab.length > 1 ? 25 : 32;
  const shape = round ? '<circle cx="32" cy="32" r="28" fill="#0057b8" stroke="#fff" stroke-width="5"/>' : `<rect x="5" y="5" width="54" height="54" rx="${kind === "wh" ? 4 : 14}" fill="${kind === "wh" ? "#0057b8" : "#2a9fd8"}" stroke="#fff" stroke-width="5"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${sz}" height="${sz}">${shape}<text x="32" y="${32 + fs * 0.36}" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-weight="800" font-size="${fs}" fill="#fff">${lab}</text></svg>`;
}
var hydTimer = 0;
function preloadHyd(ll) {
  if (!ll || prefs.hydrants === false) return;
  near(ll).then((ok2) => {
    if (ok2 && inited2 && S.e) drawHyd(false);
  });
}
function hydSoon() {
  clearTimeout(hydTimer);
  hydTimer = setTimeout(drawHyd, 150);
}
function hydBounds() {
  const b = map.getBounds().pad(0.15);
  return { s: b.getSouth(), w: b.getWest(), n: b.getNorth(), e: b.getEast() };
}
async function drawHyd(fetchMissing = true) {
  if (!inited2) return;
  hydLayer.clearLayers();
  const HATTR = 'Hydranten © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
  map.attributionControl.removeAttribution(HATTR);
  if (prefs.hydrants !== false && map.getZoom() >= HYD_MINZ) map.attributionControl.addAttribution(HATTR);
  if (prefs.hydrants === false || !S.e || map.getZoom() < HYD_MINZ) return;
  const b = hydBounds(), z = map.getZoom(), sz = z >= 18 ? 30 : z >= 17 ? 26 : 22;
  for (const h of within(b)) {
    const [id, lat, lon, kind, dn, ref, info] = h;
    const dnTxt = String(dn).replace(/^(DN|dn)\s*/, "");
    L.marker([lat, lon], {
      pane: "hyd",
      keyboard: false,
      icon: L.divIcon({
        className: "hyd-icon",
        iconSize: [sz, sz],
        iconAnchor: [sz / 2, sz / 2],
        html: `${hydIcon(kind, sz)}${kind === "rtp" ? ref ? `<span class="hyd-dn rtp">${esc(ref)}</span>` : "" : dnTxt && z >= 17 ? `<span class="hyd-dn">${esc(dnTxt)}</span>` : ""}`
      })
    }).on("click", () => sheet({ title: KIND_NAME[kind] || "Hydrant", body: `<div class="list">
        ${dn ? `<div class="kv"><b>Nennweite</b> DN ${esc(dnTxt)}</div>` : ""}${ref ? `<div class="kv"><b>Nummer</b> ${esc(ref)}</div>` : ""}
        ${info ? `<div class="kv">${esc(info)}</div>` : ""}<div class="kv"><b>Lage</b> ${lat.toFixed(5)}, ${lon.toFixed(5)}</div></div>
        <div class="hint">Daten: © OpenStreetMap-Mitwirkende, ohne Gewähr. Vor Ort prüfen – fehlende oder falsche Hydranten und Rettungstreffpunkte können auf openstreetmap.org ergänzt werden (Objekt-Nr. ${id}).</div>` })).addTo(hydLayer);
  }
  if (fetchMissing && await ensure(b)) drawHyd(false);
}
function navDlg(e = S.e) {
  var _a7, _b2;
  if (!e) return;
  const ll = e.ziel, addr = e.ort || [((_a7 = e.alarm) == null ? void 0 : _a7.strasse) || "", ((_b2 = e.alarm) == null ? void 0 : _b2.ort) || ""].filter(Boolean).join(", ");
  if (!ll && !addr) return toast("Kein Einsatzort bekannt – bitte unter „Einsatzdaten“ eintragen oder auf der Karte suchen.", 4500);
  openNav(ll ? `${ll[0]},${ll[1]}` : addr);
}
async function locateEinsatz(q) {
  if (S.e) locTried.add(S.e.id);
  if (!q || navigator.onLine === false) return false;
  for (const v of [...new Set(searchVariants(q))]) {
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=de&countrycodes=de&q=${encodeURIComponent(v)}`);
      const x = (await r.json())[0];
      if (x) {
        if (!S.e) return false;
        skipSave = false;
        const exact = v === q || v === searchVariants(q)[1];
        map.setView([+x.lat, +x.lon], exact ? 18 : 15, { animate: false });
        if (exact && !S.e.ziel && !locked()) {
          S.e.ziel = [+(+x.lat).toFixed(6), +(+x.lon).toFixed(6)];
          persist();
          preloadHyd(S.e.ziel);
        }
        toast(exact ? "Karte auf Einsatzort gestellt" : `Genaue Adresse nicht gefunden – Karte auf „${v}“ gestellt`, 3500);
        return true;
      }
    } catch (e) {
      return false;
    }
    await new Promise((r) => setTimeout(r, 1100));
  }
  return false;
}
async function geocode2(q) {
  if (!q || navigator.onLine === false) return null;
  for (const v of [...new Set(searchVariants(q))]) {
    try {
      const x = (await (await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=de&countrycodes=de&q=${encodeURIComponent(v)}`)).json())[0];
      if (x) return [+(+x.lat).toFixed(6), +(+x.lon).toFixed(6)];
    } catch (e) {
      return null;
    }
  }
  return null;
}
function searchVariants(q) {
  const a = q.replace(/\s*\([^)]*\)/g, "").replace(/\s+[-–]\s+[^,]*$/, "").replace(/\s+/g, " ").trim();
  const parts = a.split(/\s*,\s*/), street = parts[0] || "", place2 = parts.slice(1).join(", ");
  const noNr = street.replace(/\s+\d+\s*[a-z]?$/i, "");
  const ort = place2.replace(/^\d{5}\s*/, "");
  return [q, a, place2 ? `${noNr}, ${place2}` : a, place2, ort].filter(Boolean);
}
function searchDlg() {
  const body = `<form class="search-row"><input class="input" name="q" placeholder="Adresse oder Ort" autocomplete="off" value="${esc(S.e.ort || "")}"><button class="btn primary">Suchen</button></form><div class="results"></div>`;
  const sh = sheet({ title: "Adresse suchen", body });
  const res = sh.body.querySelector(".results");
  const input = sh.body.querySelector("input");
  setTimeout(() => input.focus(), 50);
  sh.body.querySelector("form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const q = input.value.trim();
    if (!q) return;
    res.innerHTML = '<div class="hint">Suche…</div>';
    try {
      const qs = [...new Set(searchVariants(q))];
      let list = [], used = q;
      for (const v of qs) {
        const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&accept-language=de&countrycodes=de&q=${encodeURIComponent(v)}`);
        list = await r.json();
        used = v;
        if (list.length) break;
        await new Promise((r2) => setTimeout(r2, 1100));
      }
      if (!list.length) {
        res.innerHTML = '<div class="hint">Nichts gefunden.</div>';
        return;
      }
      res.innerHTML = (used !== q ? `<div class="hint">Genaue Adresse nicht gefunden – Treffer für „${esc(used)}“:</div>` : "") + list.map((x, i2) => `<button class="list-btn" data-i="${i2}">${esc(x.display_name)}</button>`).join("");
      res.onclick = (ev) => {
        var _a7;
        const i2 = (_a7 = ev.target.closest("[data-i]")) == null ? void 0 : _a7.dataset.i;
        if (i2 == null) return;
        const x = list[i2];
        map.setView([+x.lat, +x.lon], 18);
        if (!S.e.ziel && !locked()) S.e.ziel = [+(+x.lat).toFixed(6), +(+x.lon).toFixed(6)];
        if (!S.e.ort && !locked()) S.e.ort = q;
        persist();
        sh.close();
      };
    } catch (e2) {
      res.innerHTML = '<div class="hint">Suche nicht möglich (offline?).</div>';
    }
  });
}
function vehicleDlg(after, opt2 = {}) {
  var _a7;
  const v = { sym: "fw-hlf", text: "", label: "", ...prefs.myVeh || {} };
  const body = document.createElement("form");
  body.className = "form";
  body.onsubmit = (e) => e.preventDefault();
  const fz = SYMBOLS.filter((s) => s.cat === "fzg");
  body.innerHTML = `${opt2.hint ? `<div class="hint"><b>${opt2.hint}</b></div>` : ""}<div data-fleet></div><div class="hint">Gilt dauerhaft für dieses Tablet. Bei jedem Einsatz wird das Tablet automatisch dem passenden Fahrzeug aus dem Alarmfax zugeordnet (gleicher Ort und gleiche Nummer im Funkrufnamen). Mit dem Knopf <b>Fahrzeug abstellen</b> wird das Fahrzeug am aktuellen GPS-Standort auf die Lagekarte gesetzt.</div>
    <div class="palette veh-pal">${fz.map((s) => `<button type="button" class="pal-item ${s.id === v.sym ? "on" : ""}" data-id="${s.id}">${symbolSVG(s.id)}<span>${esc(s.name)}</span></button>`).join("")}</div>
    <label>Text im Zeichen<input class="input" name="text" value="${esc(v.text || "")}" placeholder="z. B. HLF 20"></label>
    <label>Funkrufname<input class="input" name="label" value="${esc(v.label || "")}" placeholder="z. B. Florian Taufkirchen 40/1"></label>`;
  let sym2 = v.sym;
  const pick = (id) => {
    sym2 = id;
    $$(".veh-pal .pal-item", body).forEach((b) => b.classList.toggle("on", b.dataset.id === id));
  };
  body.querySelector(".veh-pal").addEventListener("click", (e) => {
    const it = e.target.closest(".pal-item");
    if (it) pick(it.dataset.id);
  });
  if (((_a7 = prefs.unit) == null ? void 0 : _a7.id) && prefs.unit.role !== "guest" && navigator.onLine !== false) loadFleet().then(({ list }) => {
    if (!list.length) return;
    const box = body.querySelector("[data-fleet]");
    box.innerHTML = `<div class="hint">Fahrzeug der Einheit antippen oder unten selbst eintragen:</div><div class="row wrap">${list.map((f, i2) => `<button type="button" class="btn small" data-f="${i2}">${esc([f.typ, f.name].filter(Boolean).join(" · "))}</button>`).join("")}</div>`;
    box.addEventListener("click", (e) => {
      var _a8;
      const f = list[(_a8 = e.target.closest("[data-f]")) == null ? void 0 : _a8.dataset.f];
      if (!f) return;
      body.elements.label.value = f.name;
      body.elements.text.value = f.typ || "";
      const s = symForType(f.typ);
      if (s) pick(s);
      $$("[data-f]", box).forEach((b) => b.classList.toggle("primary", list[b.dataset.f] === f));
    });
  }).catch(() => {
  });
  let saved = false;
  const sh = sheet({ title: opt2.title || "Mein Fahrzeug", body, wide: true, buttons: [
    ...prefs.myVeh && !opt2.required ? [{ label: "Entfernen", cls: "danger", onClick: () => {
      delete prefs.myVeh;
      savePrefs();
    } }] : [],
    { label: "Abbrechen" },
    { label: opt2.ok || "Speichern", cls: "primary", onClick: () => {
      const f = new FormData(body);
      if (opt2.required && !f.get("label").trim()) {
        toast("Bitte den Funkrufnamen eintragen", 3500);
        return false;
      }
      const nv = { key: v.key || Math.random().toString(36).slice(2, 10), sym: sym2, text: f.get("text").trim(), label: f.get("label").trim() };
      saved = true;
      prefs.myVeh = nv;
      savePrefs();
      after == null ? void 0 : after(true);
    } }
  ] });
  if (opt2.required) sh.onClose = () => {
    if (!saved) after == null ? void 0 : after(false);
  };
}
function vehName(v) {
  var _a7;
  return v.text || ((_a7 = symbolById(v.sym)) == null ? void 0 : _a7.name) || "Fahrzeug";
}
function parkVehicle() {
  if (refuse()) return;
  if (!prefs.myVeh && !(S.e.ueb && S.e.uebIch !== void 0)) return vehicleDlg(parkVehicle);
  if (S.e.ueb) {
    const p = uebStandort();
    if (!p) return toast("Dein Fahrzeug ist in dieser Übung nicht alarmiert", 4e3);
    if (!p.da) return toast("Dein Fahrzeug ist noch auf der Anfahrt", 4e3);
    return placeVehicle(p.veh, { ll: p.ll, acc: 5 });
  }
  if (!navigator.geolocation) return toast("Dieses Gerät liefert keinen Standort");
  const v = prefs.myVeh;
  let best = null, watch = null;
  const body = document.createElement("div");
  body.innerHTML = `<div class="edit-head">${symbolSVG(v.sym, { text: v.text })}<b>${esc(vehName(v))}${v.label ? " – " + esc(v.label) : ""}</b></div>
    <div class="gps-state">Standort wird ermittelt …</div>
    <div class="hint">Am besten im oder direkt am Fahrzeug stehen. Die Genauigkeit wird in den ersten Sekunden meist besser. <button type="button" class="btn small" data-act="veh">Fahrzeug ändern</button></div>`;
  const stop = () => {
    if (watch != null) navigator.geolocation.clearWatch(watch);
    watch = null;
  };
  const sh = sheet({ title: "Fahrzeug abstellen", body, buttons: [
    { label: "Abbrechen", onClick: stop },
    { label: "Hier fixieren", cls: "primary", onClick: () => {
      if (!best) {
        toast("Noch kein Standort – bitte kurz warten");
        return false;
      }
      stop();
      placeVehicle(v, best);
    } }
  ] });
  body.querySelector("[data-act=veh]").onclick = () => {
    stop();
    sh.close();
    vehicleDlg(parkVehicle);
  };
  const fixBtn = sh.el.querySelector(".sheet-foot .btn.primary");
  if (fixBtn) fixBtn.disabled = true;
  const st = body.querySelector(".gps-state");
  watch = navigator.geolocation.watchPosition((p) => {
    if (!best || p.coords.accuracy <= best.acc) best = { ll: [+p.coords.latitude.toFixed(7), +p.coords.longitude.toFixed(7)], acc: p.coords.accuracy };
    const a = Math.round(best.acc);
    st.innerHTML = `Standort gefunden: Genauigkeit <b>± ${a} m</b>${a > 30 ? ' <span class="warn">– noch ungenau, kurz warten</span>' : " ✓"}`;
    if (fixBtn) fixBtn.disabled = false;
  }, (err) => {
    st.textContent = err.code === 1 ? "Standortzugriff verweigert – bitte in den iPad-Einstellungen (Datenschutz › Ortungsdienste) erlauben." : "Standort konnte nicht ermittelt werden.";
  }, { enableHighAccuracy: true, maximumAge: 0, timeout: 6e4 });
  setTimeout(stop, 12e4);
}
function placeVehicle(v, fix) {
  const old = S.e.map.objects.find((o) => o.veh === v.key);
  const name = vehName(v);
  commit((e) => {
    const now = Date.now();
    if (old) {
      const o = e.map.objects.find((x) => x.id === old.id);
      Object.assign(o, { ll: fix.ll, sym: v.sym, text: v.text, label: v.label || o.label, acc: Math.round(fix.acc) });
      e.log.push({ id: uid(), t: now, text: `${name}: Standort neu fixiert` });
    } else {
      e.map.objects.push({ id: uid(), t: now, kind: "symbol", sym: v.sym, text: v.text, label: v.label, ll: fix.ll, size: prefs.symSize, veh: v.key, acc: Math.round(fix.acc), note: "Standort per GPS fixiert" });
    }
  });
  map.setView(fix.ll, Math.max(map.getZoom(), 18));
  toast(`${name} ${old ? "versetzt" : "auf der Lagekarte platziert"} (± ${Math.round(fix.acc)} m)`);
}
function locate() {
  if (S.e.ueb) {
    const p = uebStandort();
    return p ? showLoc(p.ll, 5) : toast("Dein Fahrzeug ist in dieser Übung nicht alarmiert", 4e3);
  }
  if (!navigator.geolocation) return toast("Standort nicht verfügbar");
  toast("Standort wird ermittelt…");
  navigator.geolocation.getCurrentPosition(
    (p) => showLoc([p.coords.latitude, p.coords.longitude], p.coords.accuracy),
    () => toast("Standort konnte nicht ermittelt werden"),
    { enableHighAccuracy: true, timeout: 15e3 }
  );
}
function showLoc(ll, acc) {
  locLayer.clearLayers();
  L.circle(ll, { radius: acc, color: "#0a84ff", weight: 1, fillOpacity: 0.1, interactive: false }).addTo(locLayer);
  L.circleMarker(ll, { radius: 7, color: "#fff", weight: 3, fillColor: "#0a84ff", fillOpacity: 1, interactive: false }).addTo(locLayer);
  map.setView(ll, Math.max(map.getZoom(), 18));
}
function objText(o) {
  if (o.kind === "symbol") {
    const n = symbolById(o.sym).name;
    return n + (o.text && o.text !== n ? " " + o.text : "") + (o.label ? " – " + o.label : "");
  }
  return kindName(o) + (o.label ? ": " + o.label : "");
}
hooks.objText = objText;
function buildLog() {
  const p = $("#logPanel");
  p.innerHTML = `<div class="panel-head"><h3>Einsatztagebuch</h3><button class="icon-btn" data-act="close">✕</button></div>
    <div class="seg log-seg"><button data-l="tb" class="on">Tagebuch</button><button data-l="lf">Logfile</button></div>
    <div class="log-list"></div>
    <form class="log-add"><input class="input" placeholder="Lagemeldung / Maßnahme eintragen…" autocomplete="off"><button class="btn primary">+</button></form>`;
  p.querySelector("[data-act=close]").onclick = () => {
    document.body.classList.remove("log-open");
    setTimeout(() => map.invalidateSize(), 260);
  };
  p.querySelector(".log-seg").addEventListener("click", (e) => {
    const b = e.target.closest("[data-l]");
    if (!b) return;
    logArt = b.dataset.l;
    for (const x of p.querySelectorAll("[data-l]")) x.classList.toggle("on", x === b);
    p.querySelector("form").hidden = logArt === "lf";
    p.querySelector("h3").textContent = logArt === "lf" ? "Logfile" : "Einsatztagebuch";
    renderLog();
  });
  p.querySelector("form").addEventListener("submit", (e) => {
    e.preventDefault();
    const i2 = p.querySelector("form input");
    const text = i2.value.trim();
    if (!text) return;
    if (addEntry(text)) i2.value = "";
  });
  p.querySelector(".log-list").addEventListener("click", (e) => {
    const row = e.target.closest("[data-id]");
    if (!row) return;
    if (logArt === "tb") return editLog(row.dataset.id);
    const l = S.e.log.find((x) => x.id === row.dataset.id), o = (l == null ? void 0 : l.o) && find(l.o);
    if (l == null ? void 0 : l.p) map.setView(l.p, Math.max(map.getZoom(), 17));
    else if (o == null ? void 0 : o.pts) map.fitBounds(L.polyline(o.pts).getBounds(), { maxZoom: 18, padding: [60, 60] });
  });
}
function editLog(id) {
  const l = S.e.log.find((x) => x.id === id);
  if (!l) return;
  const body = `<form class="form"><label>Zeitpunkt<input class="input" type="datetime-local" name="t" value="${toLocalInput(l.t)}"></label>
    <label>Eintrag<textarea class="input" name="text" rows="3">${esc(l.text)}</textarea></label>
    <label>Bemerkung<input class="input" name="bem" value="${esc(l.bem || "")}" autocomplete="off"></label></form>
    ${l.erf ? `<div class="hint">Nachgetragen, erfasst ${fmtDateTime(l.erf)}</div>` : ""}`;
  sheet({
    title: "Eintrag bearbeiten",
    edit: true,
    body,
    buttons: [
      { label: "Löschen", cls: "danger", onClick: () => removeEntry(id) },
      { label: "Fertig", cls: "primary", onClick: (api2) => {
        const f = new FormData(api2.body.querySelector("form"));
        const v = { text: f.get("text").trim() || l.text, bem: f.get("bem").trim() }, t = new Date(f.get("t")).getTime();
        if (f.get("t") !== toLocalInput(l.t) && !isNaN(t)) v.t = t;
        if (v.t || v.text !== l.text || v.bem !== (l.bem || "")) editEntry(id, v);
      } }
    ]
  });
}
var logArt = "tb";
var LOG_ART = { tb: (l) => l.m, lf: (l) => !l.m, meldungen: (l) => !l.k, karte: (l) => l.m };
function timelineEntries(art = "tb") {
  var _a7, _b2;
  const lim = (_b2 = (_a7 = S.view) == null ? void 0 : _a7.t) != null ? _b2 : Infinity;
  return [
    ...S.e.log.filter((l) => l.t <= lim && LOG_ART[art](l)).map((l) => ({ id: l.id, t: l.t, type: "log", text: l.text, bem: l.bem, own: l.m, von: l.w })),
    ...(art === "karte" ? OBJ() : []).map((o) => ({ id: o.id, t: o.t, type: "obj", text: objText(o), o }))
  ].sort((a, b) => a.t - b.t);
}
function renderLog() {
  const list = $("#logPanel .log-list");
  if (!list) return;
  const rows = timelineEntries(logArt);
  let lastDay = "";
  list.innerHTML = rows.map((r) => {
    const day = new Date(r.t).toDateString();
    const dayHead = day !== lastDay ? `<div class="log-day">${new Date(r.t).toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit", year: "numeric" })}</div>` : "";
    lastDay = day;
    return `${dayHead}<div class="log-row${r.own ? " own" : ""}" data-id="${r.id}" data-type="${r.type}" data-t="${r.t}">
      <span class="log-time">${fmtTime(r.t)}</span><span class="log-text">${esc(r.text)}${r.bem ? `<small>${esc(r.bem)}</small>` : ""}${r.von ? `<small>${esc(r.von)}</small>` : ""}</span></div>`;
  }).join("") || '<div class="hint">Noch keine Einträge.</div>';
  list.scrollTop = list.scrollHeight;
}
async function exportMap(asBlob = false) {
  var _a7, _b2, _c;
  if (!asBlob) toast("Export wird erstellt…", 4e3);
  const size = map.getSize(), W = size.x, H2 = size.y;
  const HEAD = 76, SIDE = asBlob ? 0 : Math.round(clamp(W * 0.34, 300, 420)), SC = 2;
  const cv = document.createElement("canvas");
  cv.width = (W + SIDE) * SC;
  cv.height = (H2 + HEAD) * SC;
  const ctx3 = cv.getContext("2d");
  ctx3.scale(SC, SC);
  ctx3.fillStyle = "#fff";
  ctx3.fillRect(0, 0, W + SIDE, H2 + HEAD);
  const tiles = await renderTiles(W, H2, SC);
  ctx3.fillStyle = "#d9dde3";
  ctx3.fillRect(0, HEAD, W, H2);
  if (tiles) ctx3.drawImage(tiles, 0, HEAD, W, H2);
  const im = S.e.map.image;
  if (im) {
    try {
      const bi = await loadImage(im.src);
      const b = L.latLngBounds(im.bounds), p1 = map.latLngToContainerPoint(b.getNorthWest()), p2 = map.latLngToContainerPoint(b.getSouthEast());
      ctx3.save();
      ctx3.beginPath();
      ctx3.rect(0, HEAD, W, H2);
      ctx3.clip();
      ctx3.globalAlpha = (_a7 = im.opacity) != null ? _a7 : 1;
      ctx3.drawImage(bi, p1.x, HEAD + p1.y, p2.x - p1.x, p2.y - p1.y);
      ctx3.restore();
    } catch (e) {
    }
  }
  ctx3.save();
  ctx3.translate(0, HEAD);
  ctx3.beginPath();
  ctx3.rect(0, 0, W, H2);
  ctx3.clip();
  await drawObjectsCanvas(ctx3);
  drawNorthAndScale(ctx3, W, H2);
  ctx3.restore();
  const stand3 = (_c = (_b2 = S.view) == null ? void 0 : _b2.t) != null ? _c : Date.now();
  ctx3.fillStyle = "#c8102e";
  ctx3.fillRect(0, 0, 8, HEAD);
  ctx3.fillStyle = "#111";
  ctx3.font = "700 24px Helvetica, Arial, sans-serif";
  ctx3.fillText(S.e.title || "Lagekarte", 22, 34, W + SIDE - 260);
  ctx3.font = "15px Helvetica, Arial, sans-serif";
  ctx3.fillStyle = "#444";
  ctx3.fillText([S.e.stichwort, S.e.ort].filter(Boolean).join(" · ") || "Lagekarte", 22, 58, W + SIDE - 260);
  ctx3.textAlign = "right";
  ctx3.font = "700 16px Helvetica, Arial, sans-serif";
  ctx3.fillStyle = "#111";
  ctx3.fillText("Lage: " + fmtDateTime(stand3), W + SIDE - 18, 34);
  ctx3.font = "13px Helvetica, Arial, sans-serif";
  ctx3.fillStyle = "#666";
  ctx3.fillText("erstellt " + fmtDateTime(Date.now()), W + SIDE - 18, 56);
  ctx3.textAlign = "left";
  ctx3.strokeStyle = "#ccc";
  ctx3.beginPath();
  ctx3.moveTo(0, HEAD - 0.5);
  ctx3.lineTo(W + SIDE, HEAD - 0.5);
  ctx3.stroke();
  const attr = [...new Set(BASES[S.e.map.base].layers.map((l) => l.attr).filter(Boolean)), "Zeichen angelehnt an DV 102"].join(" | ");
  ctx3.font = "11px Helvetica, Arial, sans-serif";
  const aw = ctx3.measureText(attr).width + 12;
  ctx3.fillStyle = "rgba(255,255,255,.85)";
  ctx3.fillRect(W - aw, HEAD + H2 - 18, aw, 18);
  ctx3.fillStyle = "#333";
  ctx3.fillText(attr, W - aw + 6, HEAD + H2 - 5);
  if (!tiles && !im && BASES[S.e.map.base].layers.length) {
    ctx3.fillStyle = "#a00";
    ctx3.fillText("Kartenhintergrund offline nicht verfügbar", 10, HEAD + H2 - 5);
  }
  ctx3.save();
  ctx3.translate(0, HEAD);
  stempel(ctx3, W, H2);
  ctx3.restore();
  if (SIDE) drawSide(ctx3, W, HEAD, SIDE, H2, stand3);
  const blob = await new Promise((r) => cv.toBlob(r, asBlob ? "image/jpeg" : "image/png", 0.85));
  if (asBlob) return blob;
  const d = new Date(stand3);
  await shareOrDownload(blob, `${safeName(S.e.title)}_Lage_${d.toISOString().slice(0, 16).replace(/[:T]/g, "-")}.png`);
}
async function mapReportBlob() {
  const v = $("#mapView"), off = !["map", "present"].includes(document.body.dataset.mode);
  if (off) v.classList.add("offscreen");
  const keep2 = inited2 ? { c: map.getCenter(), z: map.getZoom() } : null;
  try {
    if (!inited2) openMap();
    else map.invalidateSize();
    const m = S.e.map, pts = m.objects.flatMap((o) => o.ll ? [o.ll] : o.pts || []);
    if (pts.length) map.fitBounds(L.latLngBounds(pts), { animate: false, padding: [70, 70], maxZoom: 19 });
    await new Promise((r) => setTimeout(r, 400));
    return await exportMap(true);
  } finally {
    if (keep2) map.setView(keep2.c, keep2.z, { animate: false });
    if (off) v.classList.remove("offscreen");
    setTimeout(() => inited2 && map.invalidateSize(), 50);
  }
}
async function renderTiles(W, H2, SC) {
  const cv = document.createElement("canvas");
  cv.width = W * SC;
  cv.height = H2 * SC;
  const ctx3 = cv.getContext("2d");
  ctx3.scale(SC, SC);
  const zoom = map.getZoom();
  let any = false;
  for (const def of BASES[S.e.map.base].layers) {
    const z = Math.min(Math.round(zoom), def.maxNativeZoom);
    const nw = map.project(map.containerPointToLatLng([0, 0]), z).divideBy(256).floor();
    const se = map.project(map.containerPointToLatLng([W, H2]), z).divideBy(256).floor();
    const scale = map.getZoomScale(zoom, z) * 256;
    const jobs = [];
    for (let x = nw.x; x <= se.x; x++) for (let y = nw.y; y <= se.y; y++) {
      const url = def.url.replace("{z}", z).replace("{x}", x).replace("{y}", y);
      const pt = map.latLngToContainerPoint(map.unproject([x * 256, y * 256], z));
      jobs.push(loadImage(url, true).then((img) => {
        ctx3.drawImage(img, pt.x, pt.y, scale + 0.6, scale + 0.6);
        any = true;
      }).catch(() => {
      }));
    }
    await Promise.all(jobs);
  }
  if (!any) return null;
  try {
    ctx3.getImageData(0, 0, 1, 1);
    return cv;
  } catch (e) {
    return null;
  }
}
async function drawObjectsCanvas(ctx3) {
  const objs = OBJ().map(eff);
  const P = (ll) => {
    const p = map.latLngToContainerPoint(ll);
    return [p.x, p.y];
  };
  const path2 = (pts, close2) => {
    ctx3.beginPath();
    pts.forEach((p, i2) => i2 ? ctx3.lineTo(...p) : ctx3.moveTo(...p));
    if (close2) ctx3.closePath();
  };
  ctx3.lineCap = "round";
  ctx3.lineJoin = "round";
  const order = { area: 0, free: 1, line: 1, barrier: 1, arrow: 2, text: 3, symbol: 4 };
  objs.sort((a, b) => order[a.kind] - order[b.kind]);
  const imgs = {};
  await Promise.all(objs.filter((o) => o.kind === "symbol").map(async (o) => {
    imgs[o.id] = await loadImage(svgDataUrl(symbolSVG(o.sym, { text: o.text }, 'width="128" height="128"'))).catch(() => null);
  }));
  for (const o of objs) {
    if (o.pts) {
      const pts = o.pts.map(P);
      ctx3.setLineDash([]);
      if (o.kind === "area") {
        path2(pts, true);
        ctx3.fillStyle = o.color + "38";
        ctx3.fill();
        ctx3.setLineDash([10, 7]);
        ctx3.strokeStyle = o.color;
        ctx3.lineWidth = 3;
        ctx3.stroke();
        ctx3.setLineDash([]);
      } else if (o.kind === "barrier") {
        path2(pts);
        ctx3.strokeStyle = "#fff";
        ctx3.lineWidth = 7;
        ctx3.stroke();
        ctx3.lineCap = "butt";
        ctx3.setLineDash([14, 14]);
        ctx3.strokeStyle = o.color;
        ctx3.stroke();
        ctx3.setLineDash([]);
        ctx3.lineCap = "round";
      } else {
        path2(pts);
        ctx3.strokeStyle = "rgba(0,0,0,.35)";
        ctx3.lineWidth = WEIGHT[o.kind] + 3;
        ctx3.stroke();
        ctx3.strokeStyle = o.color;
        ctx3.lineWidth = WEIGHT[o.kind];
        ctx3.stroke();
      }
      if (o.kind === "arrow" && pts.length > 1) {
        const a = arrowAngle(o.pts) * Math.PI / 180, e = pts[pts.length - 1];
        ctx3.save();
        ctx3.translate(e[0], e[1]);
        ctx3.rotate(a);
        ctx3.beginPath();
        ctx3.moveTo(2, 0);
        ctx3.lineTo(-22, -12);
        ctx3.lineTo(-16, 0);
        ctx3.lineTo(-22, 12);
        ctx3.closePath();
        ctx3.fillStyle = o.color;
        ctx3.fill();
        ctx3.strokeStyle = "rgba(0,0,0,.6)";
        ctx3.lineWidth = 1.2;
        ctx3.stroke();
        ctx3.restore();
      }
      if (o.label && prefs.showLabels) {
        const at3 = o.kind === "area" ? P(areaLabelAt(o)) : pts[Math.floor(pts.length / 2)];
        pill(ctx3, o.label, at3[0], at3[1], 13, "#111", "rgba(255,255,255,.9)");
      }
    } else if (o.kind === "text") {
      const [x, y] = P(o.ll);
      const fs = { s: 13, m: 17, l: 24 }[o.size || "m"];
      const dark = ["#ffffff", "#ffd500"].includes(o.color);
      pill(ctx3, o.label, x, y, fs, o.color, dark ? "rgba(0,0,0,.75)" : "rgba(255,255,255,.9)");
    } else if (o.kind === "symbol") {
      const [x, y] = P(o.ll);
      const px = SYM_PX[o.size] || SYM_PX.m;
      if (imgs[o.id]) ctx3.drawImage(imgs[o.id], x - px / 2, y - px / 2, px, px);
      const parts = [prefs.showLabels && o.label, prefs.showTimes && fmtTime(o.t)].filter(Boolean);
      if (parts.length) pill(ctx3, parts.join(" · "), x, y + px / 2 + 10, 11, "#111", "rgba(255,255,255,.88)");
    }
  }
}
function pill(ctx3, text, x, y, fs, color, bg) {
  ctx3.font = `700 ${fs}px Helvetica, Arial, sans-serif`;
  const w = ctx3.measureText(text).width + fs * 0.9, h = fs * 1.55;
  ctx3.fillStyle = bg;
  roundRect(ctx3, x - w / 2, y - h / 2, w, h, 5);
  ctx3.fill();
  ctx3.fillStyle = color;
  ctx3.textAlign = "center";
  ctx3.textBaseline = "middle";
  ctx3.fillText(text, x, y + 0.5);
  ctx3.textAlign = "left";
  ctx3.textBaseline = "alphabetic";
}
function roundRect(ctx3, x, y, w, h, r) {
  ctx3.beginPath();
  ctx3.moveTo(x + r, y);
  ctx3.arcTo(x + w, y, x + w, y + h, r);
  ctx3.arcTo(x + w, y + h, x, y + h, r);
  ctx3.arcTo(x, y + h, x, y, r);
  ctx3.arcTo(x, y, x + w, y, r);
  ctx3.closePath();
}
function drawNorthAndScale(ctx3, W, H2) {
  var _a7;
  ctx3.save();
  ctx3.translate(W - 34, 40);
  ctx3.fillStyle = "rgba(255,255,255,.9)";
  ctx3.beginPath();
  ctx3.arc(0, 0, 24, 0, Math.PI * 2);
  ctx3.fill();
  ctx3.beginPath();
  ctx3.moveTo(0, -18);
  ctx3.lineTo(9, 10);
  ctx3.lineTo(0, 4);
  ctx3.lineTo(-9, 10);
  ctx3.closePath();
  ctx3.fillStyle = "#111";
  ctx3.fill();
  ctx3.font = "700 11px Helvetica, Arial";
  ctx3.textAlign = "center";
  ctx3.fillText("N", 0, 21);
  ctx3.restore();
  const wc = (_a7 = S.e.weather) == null ? void 0 : _a7.cur;
  if (wc && wc.wdir != null && prefs.windOnMap !== false) {
    ctx3.save();
    ctx3.translate(W - 34, 98);
    ctx3.fillStyle = "rgba(255,255,255,.92)";
    ctx3.beginPath();
    ctx3.arc(0, 0, 24, 0, Math.PI * 2);
    ctx3.fill();
    ctx3.rotate((wc.wdir + 180) * Math.PI / 180);
    ctx3.beginPath();
    ctx3.moveTo(0, -19);
    ctx3.lineTo(7, -3);
    ctx3.lineTo(2, -5);
    ctx3.lineTo(2, 18);
    ctx3.lineTo(-2, 18);
    ctx3.lineTo(-2, -5);
    ctx3.lineTo(-7, -3);
    ctx3.closePath();
    ctx3.fillStyle = "#0057b8";
    ctx3.fill();
    ctx3.restore();
    const dirs = ["N", "NNO", "NO", "ONO", "O", "OSO", "SO", "SSO", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
    pill(ctx3, `Wind ${dirs[Math.round(wc.wdir / 22.5) % 16]} ${wc.wspd} km/h`, W - 64, 136, 11, "#111", "rgba(255,255,255,.9)");
  }
  if (!BASES[S.e.map.base].layers.length) return;
  const y = H2 / 2, m = map.distance(map.containerPointToLatLng([W / 2, y]), map.containerPointToLatLng([W / 2 + 100, y])) / 100;
  const nice = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1e3, 2e3, 5e3, 1e4, 2e4, 5e4];
  const len = nice.reduce((best, n) => n / m <= 160 ? n : best, nice[0]);
  const px = len / m;
  ctx3.fillStyle = "rgba(255,255,255,.88)";
  ctx3.fillRect(10, H2 - 46, px + 20, 26);
  ctx3.fillStyle = "#111";
  ctx3.fillRect(20, H2 - 30, px, 4);
  ctx3.fillRect(20, H2 - 36, 2, 10);
  ctx3.fillRect(20 + px - 2, H2 - 36, 2, 10);
  ctx3.font = "700 11px Helvetica, Arial";
  ctx3.fillText(len >= 1e3 ? len / 1e3 + " km" : len + " m", 26, H2 - 35);
}
function drawSide(ctx3, W, top, SW, H2, stand3) {
  ctx3.fillStyle = "#f5f6f8";
  ctx3.fillRect(W, top, SW, H2);
  ctx3.fillStyle = "#111";
  ctx3.font = "700 16px Helvetica, Arial";
  ctx3.fillText("Einsatztagebuch und Zeichen", W + 16, top + 26);
  let y = top + 50;
  const rows = timelineEntries("karte").filter((r) => r.t <= stand3);
  ctx3.font = "13px Helvetica, Arial";
  const lines = [];
  for (const r of rows) {
    const words = r.text.split(/\s+/);
    let line = "";
    const out = [];
    for (const w of words) {
      const t = line ? line + " " + w : w;
      if (ctx3.measureText(t).width > SW - 86) {
        out.push(line);
        line = w;
      } else line = t;
    }
    out.push(line);
    lines.push({ t: r.t, out, obj: r.type === "obj" });
  }
  const maxY = top + H2 - 14;
  let total = lines.reduce((s, l) => s + l.out.length * 17 + 6, 0), skip = 0;
  while (total > maxY - y && skip < lines.length) {
    total -= lines[skip].out.length * 17 + 6;
    skip++;
  }
  if (skip) {
    ctx3.fillStyle = "#888";
    ctx3.fillText(`… ${skip} frühere Einträge`, W + 16, y);
    y += 22;
  }
  for (const l of lines.slice(skip)) {
    ctx3.fillStyle = "#c8102e";
    ctx3.font = "700 13px Helvetica, Arial";
    ctx3.fillText(fmtTime(l.t), W + 16, y);
    ctx3.fillStyle = l.obj ? "#555" : "#111";
    ctx3.font = (l.obj ? "italic " : "") + "13px Helvetica, Arial";
    l.out.forEach((s, i2) => ctx3.fillText(s, W + 66, y + i2 * 17));
    y += l.out.length * 17 + 6;
  }
}

// js/dokusync.js
init_state();

// js/archiv.js
init_state();

// js/record.js
init_state();
init_util();
var DB2 = "lagekarte";
var ST2 = "snaps";
var INTERVALS = [0, 5, 10, 15, 30, 60];
if (prefs.recMin == null) prefs.recMin = 15;
var dbp2 = null;
var cache5 = { eid: null, list: [] };
var busy4 = false;
var recState = { onView: null };
function db4() {
  return dbp2 || (dbp2 = new Promise((res, rej) => {
    const r = indexedDB.open(DB2, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(ST2, { keyPath: "id" }).createIndex("eid", "eid");
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  }));
}
async function tx2(mode, fn) {
  const d = await db4();
  return new Promise((res, rej) => {
    const t = d.transaction(ST2, mode), req = fn(t.objectStore(ST2));
    t.oncomplete = () => res(req == null ? void 0 : req.result);
    t.onerror = t.onabort = () => rej(t.error);
  });
}
async function listSnaps(eid2) {
  if (cache5.eid === eid2) return cache5.list;
  const list = (await tx2("readonly", (s) => s.index("eid").getAll(eid2)) || []).sort((a, b) => a.t - b.t);
  cache5 = { eid: eid2, list };
  return list;
}
async function deleteSnaps(eid2) {
  const list = await listSnaps(eid2).catch(() => []);
  await tx2("readwrite", (s) => {
    for (const x of list) s.delete(x.id);
  }).catch(() => {
  });
  if (cache5.eid === eid2) cache5 = { eid: null, list: [] };
}
async function exportSnaps(eid2) {
  return (await listSnaps(eid2).catch(() => [])).map(({ id, eid: _e, ...r }) => r);
}
async function importSnaps(eid2, snaps) {
  if (!Array.isArray(snaps) || !snaps.length) return;
  await tx2("readwrite", (s) => {
    for (const r of snaps) if (r && r.t) s.put({ ...r, id: eid2 + ":" + r.t, eid: eid2 });
  });
  cache5 = { eid: null, list: [] };
}
function hash(str) {
  let h = 5381;
  for (let i2 = 0; i2 < str.length; i2++) h = (h * 33 ^ str.charCodeAt(i2)) >>> 0;
  return h.toString(36) + str.length;
}
function stats(objects, floors, forces = []) {
  const rooms = floors.flatMap((f) => f.items.filter((i2) => i2.type === "room"));
  return {
    zeichen: objects.length,
    geschosse: floors.length,
    waende: floors.reduce((s, f) => s + f.walls.length, 0),
    raeume: rooms.length,
    durchsucht: rooms.filter((r) => {
      var _a7;
      return (((_a7 = r.search) == null ? void 0 : _a7.n) || 0) > 0;
    }).length,
    kraefte: forces.filter((f) => f.status !== "ab" && f.status !== "anfahrt").reduce((a, f) => a + (f.staerke || []).reduce((x, y) => x + (+y || 0), 0), 0)
  };
}
async function capture(manual = false) {
  const e = S.e;
  if (!e || busy4) return null;
  busy4 = true;
  try {
    const json = JSON.stringify({ objects: e.map.objects, floors: e.floors, north: e.north || 0, forces: e.forces || [], sections: e.sections || [], el: e.el || {} });
    const h = hash(json), list = await listSnaps(e.id), last2 = list[list.length - 1], t = Date.now();
    if (!manual && last2 && last2.h === h) {
      lastCheck[e.id] = t;
      return null;
    }
    const snap = { id: e.id + ":" + t, eid: e.id, t, h, auto: !manual, ...JSON.parse(json) };
    snap.stats = stats(snap.objects, snap.floors, snap.forces);
    await tx2("readwrite", (s) => s.put(snap));
    list.push(snap);
    lastCheck[e.id] = t;
    return snap;
  } catch (err) {
    if (manual) toast("Aufzeichnen fehlgeschlagen: " + ((err == null ? void 0 : err.message) || err), 4e3);
    return null;
  } finally {
    busy4 = false;
  }
}
var lastCheck = {};
var slot = (t) => Math.floor(t / (prefs.recMin * 6e4));
async function tick() {
  const e = S.e;
  if (!e || e.closed || !prefs.recMin || S.view) return;
  try {
    const list = await listSnaps(e.id);
    const prev2 = Math.max(lastCheck[e.id] || 0, list.length ? list[list.length - 1].t : 0);
    if (!prev2 || slot(Date.now()) > slot(prev2)) await capture(false);
  } catch (e2) {
  }
}
setInterval(tick, 2e4);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) tick();
});
function startRecording() {
  setTimeout(tick, 1500);
}
var hm2 = (t) => new Date(t).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
function statText(s) {
  if (!s) return "";
  return [
    `${s.zeichen} Zeichen`,
    `${s.geschosse} Geschoss${s.geschosse === 1 ? "" : "e"}`,
    `${s.waende} ${s.waende === 1 ? "Wand" : "Wände"}`,
    s.raeume ? `${s.durchsucht}/${s.raeume} Räume durchsucht` : "",
    s.kraefte ? `${s.kraefte} Einsatzkräfte` : ""
  ].filter(Boolean).join(" · ");
}
async function recordDlg() {
  if (!S.e) return;
  const eid2 = S.e.id;
  const body = document.createElement("div");
  const sh = sheet({ title: "Aufzeichnungen", body: "", wide: true });
  sh.body.append(body);
  const draw = async () => {
    var _a7;
    const list = (await listSnaps(eid2).catch(() => [])).slice().reverse();
    let lastDay = "";
    body.innerHTML = `<div class="rec-head">
        <label>Automatisch aufzeichnen
          <select class="input" name="rec">${INTERVALS.map((m) => `<option value="${m}" ${m === prefs.recMin ? "selected" : ""}>${m ? `alle ${m} Minuten` : "aus"}</option>`).join("")}</select></label>
        ${((_a7 = S.e) == null ? void 0 : _a7.closed) ? "" : '<button class="btn primary" data-a="now">Jetzt aufzeichnen</button>'}</div>
      <div class="hint">Gesichert werden Lagekarte, Grundriss (alle Geschosse, Räume, Durchsuchungsstand), Kräfteübersicht und Einsatzabschnitte auf diesem Gerät. Unveränderte Stände werden nicht doppelt gespeichert. Die Aufzeichnung läuft, solange der Einsatz in der App geöffnet ist. Antippen zeigt den Stand in der Präsentation; von dort lässt er sich als Bild exportieren.</div>
      <div class="list rec-list">${list.map((s) => {
      const day = new Date(s.t).toDateString();
      const head = day !== lastDay ? `<div class="log-day">${new Date(s.t).toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit", year: "numeric" })}</div>` : "";
      lastDay = day;
      return `${head}<button class="list-btn rec-row" data-t="${s.t}"><b>${hm2(s.t)}</b><span>${esc(statText(s.stats))}</span>${s.auto ? "" : "<i>manuell</i>"}</button>`;
    }).join("") || '<div class="hint">Noch keine Aufzeichnung.</div>'}</div>`;
  };
  body.addEventListener("change", (e) => {
    if (e.target.name !== "rec") return;
    prefs.recMin = +e.target.value;
    savePrefs();
    toast(prefs.recMin ? `Aufzeichnung alle ${prefs.recMin} Minuten` : "Automatische Aufzeichnung aus");
    tick();
  });
  body.addEventListener("click", async (e) => {
    if (e.target.closest("[data-a=now]")) {
      const s2 = await capture(true);
      if (s2) toast("Stand " + hm2(s2.t) + " gesichert");
      draw();
      return;
    }
    const r = e.target.closest("[data-t]");
    if (!r) return;
    const s = (await listSnaps(eid2)).find((x) => x.t === +r.dataset.t);
    if (s) {
      sh.close();
      showSnap(s);
    }
  });
  draw();
}
function showSnap(snap) {
  var _a7;
  S.view = snap;
  (_a7 = recState.onView) == null ? void 0 : _a7.call(recState, snap);
}
function leaveSnap() {
  var _a7;
  if (!S.view) return;
  S.view = null;
  (_a7 = recState.onView) == null ? void 0 : _a7.call(recState, null);
}
async function stepSnap(dir) {
  if (!S.view || !S.e) return;
  const list = await listSnaps(S.e.id);
  const i2 = list.findIndex((x) => x.t === S.view.t) + dir;
  if (i2 >= 0 && i2 < list.length) showSnap(list[i2]);
  else if (dir > 0) leaveSnap();
}
function viewBar() {
  const s = S.view;
  if (!s) return "";
  return `<span class="rec-tag">● Aufzeichnung ${esc(fmtDateTime(s.t))}</span>
    <button class="btn small" data-rec="prev">◀ früher</button><button class="btn small" data-rec="next">später ▶</button>
    <button class="btn small" data-rec="list">Alle</button><button class="btn small primary" data-rec="live">Zur aktuellen Lage</button>`;
}
function bindViewBar(el2) {
  el2.addEventListener("click", (e) => {
    var _a7;
    const a = (_a7 = e.target.closest("[data-rec]")) == null ? void 0 : _a7.dataset.rec;
    if (!a) return;
    if (a === "prev") stepSnap(-1);
    if (a === "next") stepSnap(1);
    if (a === "list") recordDlg();
    if (a === "live") leaveSnap();
  });
}

// js/archiv.js
var VOR = "archiv:";
var MAGIC = "FAARCH01";
var LK = "ar-";
var enc = new TextEncoder();
var dec = new TextDecoder();
var unb642 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
var aes = (raw, use) => crypto.subtle.importKey("raw", raw, "AES-GCM", false, use);
var istArchiv = (id) => String(id || "").startsWith(VOR);
var istLage = (e) => String((e == null ? void 0 : e.id) || "").startsWith(LK);
var docVon = (e) => e.id.slice(LK.length);
async function auf(key3, name, buf) {
  const u8 = new Uint8Array(buf);
  try {
    return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: u8.subarray(0, 12), additionalData: enc.encode(name) }, key3, u8.subarray(12)));
  } catch (e) {
    throw new Error("Die Archivdatei ist beschädigt oder unvollständig");
  }
}
async function pwKey(pw, salt, runden) {
  const base2 = await crypto.subtle.importKey("raw", enc.encode(pw.trim().normalize("NFC")), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations: runden }, base2, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
var stueck = async (file, von, n) => {
  const b = await file.slice(von, von + n).arrayBuffer();
  if (b.byteLength !== n) throw new Error("Die Archivdatei ist unvollständig");
  return b;
};
var istDatei = async (file) => file.size > 16 && dec.decode(await file.slice(0, 8).arrayBuffer()) === MAGIC;
async function kopfLesen(file) {
  if (!await istDatei(file)) throw new Error("Das ist keine Archivdatei");
  const n = new DataView(await stueck(file, 8, 4)).getUint32(0);
  if (n > 65536) throw new Error("Die Archivdatei ist beschädigt");
  const kopf2 = JSON.parse(dec.decode(await stueck(file, 12, n)));
  if (kopf2.v !== 1) throw new Error("Diese Archivdatei stammt aus einer neueren Version. Bitte die App aktualisieren");
  return { kopf: kopf2, ab: 12 + n };
}
var mitPw = async (kopf2, pw) => {
  try {
    return await auf(await pwKey(pw, unb642(kopf2.pw.salt), kopf2.pw.runden), "pw", unb642(kopf2.pw.k));
  } catch (e) {
    return null;
  }
};
async function oeffnen(file, fragePw) {
  const { kopf: kopf2, ab } = await kopfLesen(file);
  let raw = null;
  if (hasKey()) raw = await openBytes(unb642(kopf2.einheit)).catch(() => null);
  for (let falsch = false; !raw; falsch = true) {
    const pw = await fragePw(falsch);
    if (pw === null) return null;
    raw = pw && await mitPw(kopf2, pw);
  }
  const key3 = await aes(raw, ["decrypt"]), n = new DataView(await stueck(file, ab, 4)).getUint32(0), verzRoh = await stueck(file, ab + 4, n);
  const verz = JSON.parse(dec.decode(await auf(key3, "verzeichnis", verzRoh)));
  if (!/^[\w-]{1,80}$/.test(verz.doc) || !Array.isArray(verz.rows)) throw new Error("Die Archivdatei ist beschädigt");
  const wo = /* @__PURE__ */ new Map();
  let p = ab + 4 + n;
  for (const [name, len] of verz.teile) {
    wo.set(name, [p, len]);
    p += len;
  }
  if (p !== file.size) throw new Error("Die Archivdatei ist unvollständig");
  const roh = (name) => stueck(file, ...wo.get(name));
  return { verz, verzRoh, key: key3, roh, teil: async (name) => auf(key3, name, await roh(name)) };
}
var dbp3 = null;
var db5 = () => dbp3 || (dbp3 = new Promise((res, rej) => {
  const r = indexedDB.open("lk-archiv", 1);
  r.onupgradeneeded = () => {
    r.result.createObjectStore("archive", { keyPath: "id" });
    r.result.createObjectStore("teile");
  };
  r.onsuccess = () => res(r.result);
  r.onerror = () => {
    dbp3 = null;
    rej(r.error);
  };
}));
async function tx3(store2, mode, fn, name = "lk-archiv") {
  const d = await (name === "lk-archiv" ? db5() : afsDb());
  return new Promise((res, rej) => {
    const t = d.transaction(store2, mode), r = fn(t.objectStore(store2));
    t.oncomplete = () => res(r == null ? void 0 : r.result);
    t.onerror = t.onabort = () => rej(t.error || new Error("Speicher voll"));
  });
}
var bereich = (doc) => IDBKeyRange.bound(doc + "|", doc + "|￿");
async function importieren(file, fragePw, prog = () => {
}) {
  const a = await oeffnen(file, fragePw);
  if (!a) return null;
  const doc = a.verz.doc;
  let n = 0;
  for (const [name] of a.verz.teile) {
    prog(n++, a.verz.teile.length * 2);
    await a.teil(name);
  }
  await entfernen(doc);
  try {
    for (const [name] of a.verz.teile) {
      prog(n++, a.verz.teile.length * 2);
      const b = await a.roh(name);
      await tx3("teile", "readwrite", (s) => s.put(b, doc + "|" + name));
    }
    await tx3("archive", "readwrite", (s) => s.put({ id: doc, key: a.key, verz: a.verzRoh }));
  } catch (err) {
    await entfernen(doc).catch(() => {
    });
    throw /quota|voll/i.test((err == null ? void 0 : err.name) + (err == null ? void 0 : err.message)) ? new Error("Auf diesem Gerät ist zu wenig Speicher frei") : err;
  }
  return VOR + doc;
}
var ohne = (id) => id.slice(VOR.length);
async function entfernen(doc) {
  if (istArchiv(doc)) doc = ohne(doc);
  await tx3("archive", "readwrite", (s) => s.delete(doc));
  await tx3("teile", "readwrite", (s) => s.delete(bereich(doc)));
  const e = loadEinsatz(LK + doc);
  if (!e) return;
  const fremd = new Set(listEinsaetze().filter((x) => x.id !== e.id).flatMap((x) => afsFotos(loadEinsatz(x.id))));
  for (const f of afsFotos(e)) if (!fremd.has(f)) await tx3("p", "readwrite", (s) => s.delete(f), "afs").catch(() => {
  });
  deleteEinsatz(e.id);
  await deleteSnaps(e.id);
}
var _a2;
(_a2 = globalThis.addEventListener) == null ? void 0 : _a2.call(globalThis, "lk:unitlost", async () => {
  try {
    for (const id of await tx3("archive", "readonly", (s) => s.getAllKeys())) await entfernen(id);
  } catch (err) {
    console.warn("Archive", err);
  }
});
var afsP = null;
var afsDb = () => afsP || (afsP = new Promise((res, rej) => {
  const r = indexedDB.open("lagekarte-afs", 1);
  r.onupgradeneeded = () => {
    r.result.createObjectStore("p");
    r.result.createObjectStore("out");
  };
  r.onsuccess = () => res(r.result);
  r.onerror = () => rej(r.error);
}));
var afsFotos = (e) => ((e == null ? void 0 : e.jobs) || []).flatMap((j) => {
  var _a7;
  return ((_a7 = j.report) == null ? void 0 : _a7.photos) || [];
});
var ohneAbgleich = (e) => {
  const { sync: _s, ...r } = e;
  return r;
};

// js/dokusync.js
var BUCKET2 = "lk-doku";
var MAX = 1024 ** 3;
var VOLL = 950 * 1024 ** 2;
var U = () => prefs.unit;
var PAGE2 = 500;
var darf = () => {
  var _a7;
  return !!(((_a7 = U()) == null ? void 0 : _a7.id) && U().ek && ["admin", "lead", "fixed"].includes(U().role) && configured());
};
var pfad = (doc, datei) => `${U().id}/${doc}/${datei}`;
var ok = ({ data, error }) => {
  if (error) throw error;
  return data;
};
var ED = () => window.ED;
var fotoTeil = (f) => ({ ts: f.ts, kommentar: f.kommentar || "", tag: f.tag || "", von: f.von || "" });
var protTeil = (p) => ({ id: p.id, type: p.type, ts: p.ts, note: p.note, fc: p.fc, teile: p.teile, ...Object.fromEntries(Object.entries(p.v || {}).map(([k, v]) => ["v." + k, v])), ...Object.fromEntries(Object.entries(p.rows || {}).map(([k, v]) => ["r." + k, v])) });
function protVon(t, p = {}) {
  p.v || (p.v = {});
  p.rows || (p.rows = {});
  for (const [k, v] of Object.entries(t)) if (k.startsWith("v.")) p.v[k.slice(2)] = v;
  else if (k.startsWith("r.")) p.rows[k.slice(2)] = v;
  else p[k] = v;
  return p;
}
function teile(e, fotos, notizen, live, log = true) {
  const m = /* @__PURE__ */ new Map(), weg = new Set(e.weg || []), put2 = (id, d) => {
    if (!weg.has(id)) m.set(id, JSON.parse(JSON.stringify(Object.fromEntries(Object.entries(d).sort(([a], [b]) => a < b ? -1 : 1)))));
  };
  const head = { start: e.start, uebung: !!e.uebung, titel: e.titel || void 0, zust: e.zust || void 0, ende: Math.max(e.ende || 0, e.endeAlt || 0) || void 0, auf: e.auf || void 0, zuVon: e.zuVon || void 0 };
  for (const [k] of ED().FIELDS) if (e[k] !== void 0 && !(e.auto && e.auto[k] === e[k])) head[k] = e[k];
  put2("head", head);
  for (const { id, ...n } of ED().eintraege(e, notizen, live)) put2("l:" + id, n);
  for (const f of fotos) put2("f:" + f.id, fotoTeil(f));
  for (const p of e.prots || []) put2("p:" + p.id, protTeil(p));
  if (e.mess) put2("mess", e.mess);
  if (e.sig) put2("sig", e.sig);
  if (log) {
    const l = ED().logzeilen(e, live);
    if (l.length) put2("log", { l });
  }
  return m;
}
function einsetzen(e, id, d, liveAuf = 0) {
  const c = id.indexOf(":"), art = c < 0 ? id : id.slice(0, c), k = id.slice(c + 1);
  if (d === null) {
    ED().entferne(e, id);
    if (art === "l" && e.fern) delete e.fern[k];
    if (art === "p") {
      const p = (e.prots || []).find((x) => x.id === k);
      if (p == null ? void 0 : p.fc) (e.flugWeg || (e.flugWeg = [])).push(p.fc);
      e.prots = (e.prots || []).filter((x) => x.id !== k);
    }
    return;
  }
  if (art === "head") {
    for (const f of [...ED().FIELDS.map((x) => x[0]), "titel", "zuVon", "zust"]) if (d[f] !== void 0) {
      e[f] = d[f];
      if (e.auto) delete e.auto[f];
    }
    if (d.start) e.start = d.start;
    if (d.uebung) e.uebung = true;
    if (d.auf) e.auf = Math.max(e.auf || 0, d.auf);
    if (d.ende > Math.max(e.auf || 0, liveAuf)) {
      e.ende = d.ende;
      if (e.status === "offen") {
        e.status = "abgeschlossen";
        e.mit = true;
      }
    } else if (d.ende) e.endeAlt = Math.max(e.endeAlt || 0, d.ende);
  } else if (art === "l") (e.fern || (e.fern = {}))[k] = d;
  else if (art === "p") {
    const p = (e.prots || (e.prots = [])).find((x) => x.id === k);
    if (p) protVon(d, p);
    else {
      e.prots.push(protVon(d));
      e.prots.sort((a, b) => a.ts - b.ts);
    }
  } else if (art === "mess") {
    d.list = (d.list || []).sort((a, b) => a.ts - b.ts);
    if (e.mess) Object.assign(e.mess, d);
    else e.mess = d;
  } else if (art === "sig") e.sig = d;
  else if (art === "log") e.logF = d.l || [];
  else if (art === "lage") e.lageF = d;
}
function vereine(id, marken2, hier, dort) {
  const basis = marken2 || Object.fromEntries(Object.entries(hier).filter(([, v]) => Array.isArray(v)).map(([k]) => [k, { l: {} }]));
  const { data } = merge(basis, hier, dort);
  if (id === "head") for (const k of ["ende", "auf"]) {
    const v = Math.max(hier[k] || 0, dort[k] || 0);
    if (v) data[k] = v;
  }
  if (id === "log") {
    const m = new Map([...dort.l || [], ...hier.l || []].map((x) => [x.id, x]));
    data.l = [...m.values()].sort((a, b) => a.ts - b.ts || (a.id < b.id ? -1 : 1));
  }
  return data;
}
async function zeilen(sb4, doc, spalten, ids) {
  const out = [];
  for (; ; ) {
    let q = sb4.from("lk_doku").select(spalten).eq("unit", U().id).eq("doc", doc);
    if (ids) q = q.in("id", ids);
    if (out.length) q = q.gt("id", out[out.length - 1].id);
    const d = ok(await q.order("id").limit(PAGE2));
    out.push(...d);
    if (d.length < PAGE2) return out;
  }
}
var zeile = async (doc, id, data, u = Date.now()) => ({ unit: U().id, doc, id, data: data === null ? null : await seal(data), u, deleted: data === null });
async function hochladen(sb4, doc, datei, u8) {
  ok(await sb4.storage.from(BUCKET2).upload(pfad(doc, datei), new Blob([await sealBytes(u8)], { type: "application/octet-stream" }), { upsert: true, contentType: "application/octet-stream", cacheControl: "3600" }));
}
async function laden(sb4, doc, datei) {
  const b = ok(await sb4.storage.from(BUCKET2).download(pfad(doc, datei)));
  return openBytes(new Uint8Array(await b.arrayBuffer()));
}
var ladeFoto = async (sb4, doc, id, art) => new Blob([await laden(sb4, doc, art === "t" ? id + ".t" : id)], { type: "image/jpeg" });
var ladeLage = async (sb4, doc) => JSON.parse(new TextDecoder().decode(await laden(sb4, doc, "lage")));
var belegt = async (sb4) => +ok(await sb4.rpc("lk_doku_space", { p_unit: U().id })) || 0;
async function kleiner(blob, max = 2048) {
  var _a7;
  const b = await createImageBitmap(blob), s = Math.min(1, max / Math.max(b.width, b.height)), c = document.createElement("canvas");
  c.width = Math.round(b.width * s);
  c.height = Math.round(b.height * s);
  c.getContext("2d").drawImage(b, 0, 0, c.width, c.height);
  (_a7 = b.close) == null ? void 0 : _a7.call(b);
  return new Promise((r, j) => c.toBlob((x) => x ? r(x) : j(new Error("Foto nicht lesbar")), "image/jpeg", 0.8));
}
var opt = {};
var zustand = /* @__PURE__ */ new Map();
var status = (id) => darf() ? zustand.get(id) || { st: "busy", offen: 0 } : { st: "lokal", offen: 0 };
var melde = (id, z) => {
  var _a7, _b2, _c, _d;
  const alt = JSON.stringify(zustand.get(id));
  zustand.set(id, z);
  if (alt !== JSON.stringify(z)) (_d = (_c = (_b2 = (_a7 = opt.rahmen) == null ? void 0 : _a7.call(opt)) == null ? void 0 : _b2.EDEmbed) == null ? void 0 : _c.stand) == null ? void 0 : _d.call(_c, id);
};
var nimm = async (id) => {
  var _a7, _b2, _c, _d;
  return ((_d = (_c = (_b2 = (_a7 = opt.rahmen) == null ? void 0 : _a7.call(opt)) == null ? void 0 : _b2.EDEmbed) == null ? void 0 : _c.cur) == null ? void 0 : _d.call(_c, id)) || ED().Repo.einsatz(id);
};
var lkVon = (e) => {
  var _a7;
  return !e.lk ? null : ((_a7 = S.e) == null ? void 0 : _a7.id) === e.lk ? S.e : loadEinsatz(e.lk);
};
var liveVon = (e) => e.lk && e.status === "offen" ? diary(e.lk) : null;
function docVon2(e) {
  var _a7;
  if (e.doc) return e.doc;
  const x = lkVon(e), r = (_a7 = x == null ? void 0 : x.sync) == null ? void 0 : _a7.room;
  if (r) return r.split(":").pop();
  if (x && Date.now() - x.created < 2e4) return null;
  return e.lk ? "e-" + e.lk : "d-" + e.id;
}
async function docZuLage(x) {
  var _a7, _b2;
  const d = (await ED().Repo.einsaetze()).find((e) => e.lk === x.id && !e.locked), doc = (d == null ? void 0 : d.doc) || ((_b2 = (_a7 = x.sync) == null ? void 0 : _a7.room) == null ? void 0 : _b2.split(":").pop()) || "e-" + x.id;
  const h = ok(await (await api()).from("lk_doku").select("id,deleted").eq("unit", U().id).eq("doc", doc).eq("id", "head"));
  return h.length && !h[0].deleted ? doc : null;
}
var letzte = (start, ...listen2) => Math.max(start || 0, ...listen2.flat().map((x) => (x == null ? void 0 : x.ts) || 0).filter((t) => t <= Date.now()));
async function nachAbschluss(id) {
  var _a7, _b2, _c, _d, _e;
  const e = await ED().Repo.einsatz(id), x = lkVon(e || {});
  if (!(e == null ? void 0 : e.lk) || e.status !== "offen" || e.locked || ((_a7 = S.e) == null ? void 0 : _a7.id) === e.lk || ((_e = (_d = (_c = (_b2 = opt.rahmen) == null ? void 0 : _b2.call(opt)) == null ? void 0 : _c.EDEmbed) == null ? void 0 : _d.cur) == null ? void 0 : _e.call(_d, id))) return;
  let ende = (x == null ? void 0 : x.closed) || 0;
  if (!x && !gemeinsam(e)) {
    ende = letzte(e.start, e.verlauf || [], await ED().Repo.notizen(id), await ED().Repo.fotos(id), e.prots || [], Object.values(e.fern || {}));
    if (Date.now() - ende < 864e5) return;
  }
  if (!(ende > (e.auf || 0))) return;
  ED().uebernimm(e, liveVon(e));
  Object.assign(e, { status: "abgeschlossen", ende, mit: true });
  await ED().Repo.saveEinsatz(e);
}
var gemeinsam = (e) => !!e.doc && !/^[ed]-/.test(e.doc);
async function gleicher(sb4, e) {
  var _a7;
  if (e.doc || !e.lk || lkVon(e)) return null;
  const { rows } = await openRows(ok(await sb4.from("lk_doku").select("doc,id,data,deleted").eq("unit", U().id).eq("id", "head").eq("deleted", false).limit(1e3)));
  return ((_a7 = rows.find((r) => {
    var _a8;
    return ((_a8 = r.data) == null ? void 0 : _a8.start) === e.start;
  })) == null ? void 0 : _a7.doc) || null;
}
var logZeit = /* @__PURE__ */ new Map();
async function abgleich(id) {
  var _a7, _b2, _c, _d, _e, _f, _g, _h, _i;
  let e = await nimm(id);
  if (!e || !darf() || e.zentralWeg) return;
  let doc = docVon2(e);
  if (!doc) return setTimeout(() => anstossen(id), 21e3);
  if (navigator.onLine === false) return melde(id, { st: "offline", offen: await offen(id) });
  const sb4 = await api();
  doc = await gleicher(sb4, e) || doc;
  const frisch = async () => {
    var _a8;
    const x = await nimm(id);
    if (x) {
      x.doc = doc;
      x.sy || (x.sy = {});
      x.titel || (x.titel = ((_a8 = lkVon(x)) == null ? void 0 : _a8.title) || "");
    }
    return x;
  };
  const kopf2 = (await zeilen(sb4, doc, "id,u,deleted")).filter((r) => !r.id.startsWith("r:"));
  e = await frisch();
  if (!e) return;
  if (kopf2.some((r) => r.id === "head" && r.deleted)) return zentralGeloescht(e);
  const neu = kopf2.filter((r) => {
    var _a8, _b3;
    return ((_b3 = (_a8 = e.sy) == null ? void 0 : _a8[r.id]) == null ? void 0 : _b3[1]) !== r.u;
  }).map((r) => r.id), voll = [];
  for (let i2 = 0; i2 < neu.length; i2 += 80) voll.push(...await zeilen(sb4, doc, "id,data,u,deleted", neu.slice(i2, i2 + 80)));
  const { rows, bad } = await openRows(voll);
  if (bad) throw new Error("Doku nicht lesbar, der Schlüssel der Einheit passt nicht");
  let notizen = await ED().Repo.notizen(id), fotos = await ED().Repo.fotos(id), fern = false;
  e = await frisch();
  if (!e) return;
  ED().uebernimm(e, liveVon(e));
  const hier = teile(e, fotos, notizen, liveVon(e)), auf2 = ((_a7 = lkVon(e)) == null ? void 0 : _a7.auf) || 0, fotoNeu = [], fotoWeg = [];
  for (const r of rows) {
    const alt = e.sy[r.id], mein = hier.get(r.id), foto = r.id.startsWith("f:"), k = r.id.slice(2);
    if (r.deleted) {
      einsetzen(e, r.id, null);
      if (foto) fotoWeg.push(k);
      e.sy[r.id] = ["x", r.u];
      fern = true;
      continue;
    }
    if ((e.weg || []).includes(r.id)) {
      e.sy[r.id] = [H(r.data), r.u];
      continue;
    }
    const d = mein && (!alt || H(mein) !== alt[0]) && H(mein) !== H(r.data) ? vereine(r.id, alt == null ? void 0 : alt[2], mein, r.data) : r.data;
    if (foto) fotoNeu.push([k, d]);
    else einsetzen(e, r.id, d, auf2);
    e.sy[r.id] = [H(r.data), r.u, fieldMarks(r.data)];
    if (!mein || H(mein) !== H(d)) fern = true;
  }
  if (rows.length) await ED().Repo.saveEinsatz(e);
  for (const k of fotoWeg) await ED().DB.del("fotos", k);
  for (const [k, d] of fotoNeu) {
    if (fotos.some((f) => f.id === k)) await ED().Repo.saveFotoMeta({ id: k, ...d });
    else await ED().Repo.fernFoto(id, k, d);
  }
  if (fern) (_e = (_d = (_c = (_b2 = opt.rahmen) == null ? void 0 : _b2.call(opt)) == null ? void 0 : _c.EDEmbed) == null ? void 0 : _d.fern) == null ? void 0 : _e.call(_d, id);
  let fehler = "", platz = null;
  for (const f of await ED().Repo.fotos(id)) {
    if (f.up || !f.da) continue;
    melde(id, { st: "busy", offen: await offen(id) });
    try {
      platz != null ? platz : platz = await belegt(sb4);
      if (platz > VOLL) {
        fehler = "Der gemeinsame Speicher ist voll. Bitte in der Berichtsverwaltung alte Einsätze löschen.";
        break;
      }
      const b = await kleiner(await ED().Repo.full(f.id)), t = await ED().Repo.thumb(f.id);
      await hochladen(sb4, doc, f.id, new Uint8Array(await b.arrayBuffer()));
      await hochladen(sb4, doc, f.id + ".t", new Uint8Array(await t.arrayBuffer()));
      await ED().Repo.setFoto(f.id, { up: 1 });
      platz += b.size + t.size;
    } catch (err) {
      fehler = "Foto nicht übertragen: " + ((err == null ? void 0 : err.message) || err);
    }
  }
  e = await frisch();
  if (!e) return;
  let lage = null;
  if (e.lage && (e.lageUp || 0) < e.lage.at && (!e.sy.lage || !e.mit)) {
    await hochladen(sb4, doc, "lage", new TextEncoder().encode(JSON.stringify(e.lage)));
    lage = { at: e.lage.at };
  }
  notizen = await ED().Repo.notizen(id);
  fotos = (await ED().Repo.fotos(id)).filter((f) => f.up);
  e = await frisch();
  if (!e) return;
  const zu = e.status !== "offen", now = Date.now(), logDran = zu || !(now - (logZeit.get(id) || 0) < 3e5);
  if (ED().uebernimm(e, liveVon(e))) await ED().Repo.saveEinsatz(e);
  const raus = [], sy2 = {}, geloescht = [];
  for (const [k, d] of teile(e, fotos, notizen, liveVon(e), logDran)) {
    const h = H(d);
    if (((_f = e.sy[k]) == null ? void 0 : _f[0]) !== h) {
      raus.push([k, d]);
      sy2[k] = [h, now, fieldMarks(d)];
    }
  }
  if (lage) {
    raus.push(["lage", lage]);
    sy2.lage = [H(lage), now];
  }
  for (const k of e.weg || []) if (((_g = e.sy[k]) == null ? void 0 : _g[0]) !== "x") {
    raus.push([k, null]);
    sy2[k] = ["x", now];
    if (k.startsWith("f:")) geloescht.push(k.slice(2));
  }
  if (raus.length) {
    const enc3 = await Promise.all(raus.map(([k, d]) => zeile(doc, k, d, now)));
    for (let i2 = 0; i2 < enc3.length; i2 += 100) ok(await sb4.from("lk_doku").upsert(enc3.slice(i2, i2 + 100)));
    e = await frisch();
    if (!e) return;
    Object.assign(e.sy, sy2);
    if (lage) e.lageUp = lage.at;
    if (sy2.log || logDran) logZeit.set(id, now);
    await ED().Repo.saveEinsatz(e);
    const r = (_i = (_h = lkVon(e)) == null ? void 0 : _h.sync) == null ? void 0 : _i.room;
    if (r) dokuHint(r);
    if (geloescht.length) await sb4.storage.from(BUCKET2).remove(geloescht.flatMap((k) => [pfad(doc, k), pfad(doc, k + ".t")])).catch(() => {
    });
  }
  const rest = await offen(id), fertig = zu && !rest && !fehler;
  if (!!e.fertig !== fertig) {
    e = await frisch();
    if (!e) return;
    e.fertig = fertig;
    await ED().Repo.saveEinsatz(e);
  }
  melde(id, { st: fehler ? "err" : "ok", offen: rest, ...fehler ? { msg: fehler } : {} });
}
var offen = async (id) => (await ED().Repo.fotos(id)).filter((f) => !f.up && f.da).length;
async function zentralGeloescht(e) {
  var _a7, _b2, _c, _d, _e;
  const fotos = await ED().Repo.fotos(e.id), alles = teile(e, fotos.filter((f) => f.up), await ED().Repo.notizen(e.id), liveVon(e), false);
  const sauber2 = ((_a7 = e.sy) == null ? void 0 : _a7.head) && fotos.every((f) => f.up) && [...alles].every(([k, d]) => {
    var _a8;
    return ((_a8 = e.sy[k]) == null ? void 0 : _a8[0]) === H(d);
  });
  if (sauber2 && e.status !== "offen") {
    await ED().Repo.deleteEinsatz(e.id);
    (_e = (_d = (_c = (_b2 = opt.rahmen) == null ? void 0 : _b2.call(opt)) == null ? void 0 : _c.EDEmbed) == null ? void 0 : _d.entfernt) == null ? void 0 : _e.call(_d, e.id);
    return;
  }
  e.zentralWeg = true;
  await ED().Repo.saveEinsatz(e);
  melde(e.id, { st: "lokal", offen: 0 });
}
async function abschluesse(sb4, aktiv) {
  var _a7, _b2, _c;
  const l = offeneGemeinsame(U().id), out = {}, doc = (x) => x.room.split(":").pop();
  for (let i2 = 0; i2 < l.length; i2 += 50) {
    const t = l.slice(i2, i2 + 50);
    const m = await openRows(ok(await sb4.from("lk_items").select("room,id,data,u,deleted").eq("unit", U().id).in("room", t.map((x) => x.room)).eq("id", "meta")));
    const h = darf() ? await openRows(ok(await sb4.from("lk_doku").select("doc,id,data,u,deleted").eq("unit", U().id).in("doc", t.map(doc)).eq("id", "head"))) : { rows: [], bad: 0 };
    if (m.bad || h.bad) continue;
    for (const x of t) {
      const meta = m.rows.find((r) => r.room === x.room), kopf2 = (_a7 = h.rows.find((r) => r.doc === doc(x) && !r.deleted)) == null ? void 0 : _a7.data;
      const auf2 = Math.max(x.auf, ((_b2 = meta == null ? void 0 : meta.data) == null ? void 0 : _b2.auf) || 0, (kopf2 == null ? void 0 : kopf2.auf) || 0), zu = Math.max(((_c = meta == null ? void 0 : meta.data) == null ? void 0 : _c.closed) || 0, (kopf2 == null ? void 0 : kopf2.ende) || 0);
      if (zu > auf2) out[x.room] = zu;
      else if (!meta && x.room !== aktiv && x.abgeglichen && !auf2) out[x.room] = x.stand;
    }
  }
  return out;
}
var wartend = /* @__PURE__ */ new Map();
var laeuft2 = Promise.resolve();
var allein = (fn) => navigator.locks ? navigator.locks.request("lk-doku", fn) : fn();
function jetzt(id) {
  if (wartend.has(id)) return wartend.get(id);
  const p = laeuft2.then(() => {
    wartend.delete(id);
    return allein(() => abgleich(id));
  }).catch((err) => {
    console.warn("Gemeinsame Doku", err);
    melde(id, { st: navigator.onLine === false ? "offline" : "err", offen: 0, msg: /lk_doku|schema cache|bucket/i.test((err == null ? void 0 : err.message) || "") ? "Die Datenbank kennt die gemeinsame Doku noch nicht." : String((err == null ? void 0 : err.message) || err) });
  });
  wartend.set(id, p);
  laeuft2 = p;
  return p;
}
var uhr2 = /* @__PURE__ */ new Map();
function anstossen(id, ms = 1200) {
  clearTimeout(uhr2.get(id));
  uhr2.set(id, setTimeout(() => jetzt(id), ms));
}
async function alle() {
  if (!darf() || !ED()) return;
  for (const e of await ED().Repo.einsaetze()) if (!e.locked && !e.fertig && !e.zentralWeg) {
    await nachAbschluss(e.id);
    await jetzt(e.id);
  }
}
async function holen(id, art) {
  const r = await ED().DB.get("fotos", id), e = r && await ED().Repo.einsatz(r.einsatzId);
  if (!(e == null ? void 0 : e.doc) || !darf()) throw new Error("Foto ist noch nicht auf diesem Gerät");
  const b = await ladeFoto(await api(), e.doc, id, art);
  await ED().Repo.setFoto(id, { [art]: b }).catch(() => {
  });
  return b;
}
async function lageVon(id) {
  const e = await ED().Repo.einsatz(id);
  return (e == null ? void 0 : e.lage) || ((e == null ? void 0 : e.lageF) && e.doc ? ladeLage(await api(), e.doc) : null);
}
var gesehen2 = null;
async function anlegen() {
  var _a7, _b2, _c, _d;
  const x = S.e;
  if (!x || x.afsVeh || !darf() || gesehen2 === x.id || unsaved.has(x.id) || ((_a7 = opt.offen) == null ? void 0 : _a7.call(opt))) return;
  if (!x.closed && !x.log.some((l) => l.m)) return;
  gesehen2 = x.id;
  try {
    if ((await ED().Repo.einsaetze()).some((e2) => e2.lk === x.id)) return;
    const room4 = (_b2 = x.sync) == null ? void 0 : _b2.room;
    if (room4 && ok(await (await api()).from("lk_doku").select("id").eq("unit", U().id).eq("doc", room4.split(":").pop()).eq("id", "head")).length) return;
    if (((_c = S.e) == null ? void 0 : _c.id) !== x.id || ((_d = opt.offen) == null ? void 0 : _d.call(opt))) {
      gesehen2 = null;
      return;
    }
    const e = ED().neuerEinsatz(x.id, opt.info(), {});
    ED().uebernimm(e, diary(x.id));
    if (x.closed) {
      e.status = "abgeschlossen";
      e.ende = x.closed;
      e.mit = true;
      e.ohneInhalt = true;
    }
    await ED().Repo.saveEinsatz(e);
    jetzt(e.id);
  } catch (err) {
    gesehen2 = null;
    console.warn("Gemeinsame Doku", err);
  }
}
async function laufender() {
  if (!S.e || !darf() || istLage(S.e)) return;
  const id = S.e.id, e = (await ED().Repo.einsaetze()).find((x) => x.lk === id && !x.locked);
  if (e && !(e.fertig && e.status !== "offen")) anstossen(e.id);
  else if (!e) anlegen();
}
async function initDoku(o) {
  opt = o;
  if (!window.ED) await Promise.resolve().then(() => __toESM(require_core()));
  let t = null;
  const bald = () => {
    clearTimeout(t);
    t = setTimeout(laufender, 1500);
  };
  onChange(bald);
  window.addEventListener("lk:doku", bald);
  window.addEventListener("lk:unitok", () => setTimeout(alle, 3e3));
  window.addEventListener("online", () => setTimeout(alle, 3e3));
  setInterval(() => {
    if (document.visibilityState === "visible") bald();
  }, 2e4);
  setInterval(() => {
    if (document.visibilityState === "visible") alle();
  }, 3e5);
}

// js/checklisten.js
init_state();
init_util();
var lesePunkte = (text) => String(text).split("\n").map((z) => z.trim()).filter((z) => z.replace(/^#+/, "").trim()).map((z) => z.startsWith("#") ? { t: z.replace(/^#+\s*/, ""), k: 1 } : { t: z });
var V3 = (id, name, w, text) => ({ id, name, w, p: lesePunkte(text) });
var VORLAGEN = [
  V3("brand", "Brand im Gebäude", "B, Brand, Feuer, Rauch, Rauchwarnmelder, BMA, Kamin", `# Erkunden
Rückmeldung an die Leitstelle
Alle Gebäudeseiten erkundet
Personen im Gebäude geklärt
Brandstelle und Rauchausbreitung bekannt
# Sichern
Rettungswege festgelegt, zweiter Rettungsweg gestellt
Wasserversorgung aufgebaut
Atemschutzüberwachung eingerichtet
Sicherheitstrupp steht bereit
Strom und Gas geklärt
# Nachbereiten
Nachbargebäude und Dach kontrolliert
Auf Glutnester kontrolliert
Kohlenmonoxid gemessen, bevor Personen zurückkehren
Einsatzstelle übergeben, Brandwache geklärt`),
  V3("vu", "Verkehrsunfall", "VU, Verkehrsunfall, eingeklemmt, PKW, LKW, THL P", `# Erkunden
Rückmeldung an die Leitstelle
Zahl der Verletzten und Eingeklemmten geklärt
Umgebung nach weiteren Beteiligten abgesucht
Antriebsart der Fahrzeuge geklärt
Ladung und austretende Stoffe geprüft
# Sichern
Verkehr gesichert, Absperrung steht
Brandschutz sichergestellt
Fahrzeuge gegen Wegrollen gesichert
Batterie und Zündung geklärt, Rettungskarte gesichtet
Mit dem Rettungsdienst abgestimmt
# Nachbereiten
Betriebsstoffe aufgenommen
Straßenbaulastträger verständigt
Einsatzstelle an die Polizei übergeben`),
  V3("gas", "Gasgeruch und Kohlenmonoxid", "Gas, Gasgeruch, Gasaustritt, CO, Kohlenmonoxid", `# Eigenschutz
Fahrzeuge außerhalb des Gefahrenbereichs aufgestellt
Zündquellen vermieden, keine Klingel und keine Schalter betätigt
Messgerät eingeschaltet, laufend gemessen
Atemschutz festgelegt
# Maßnahmen
Personen aus dem Gebäude gebracht
Gaszufuhr abgesperrt
Netzbetreiber verständigt
Gebäude gelüftet
Nachbargebäude und Keller gemessen
# Nachbereiten
Abschließend gemessen und Werte eingetragen
Betroffene dem Rettungsdienst vorgestellt
Anlage oder Gebäude übergeben`),
  V3("abc", "Gefahrstoff", "ABC, Gefahrgut, Gefahrstoff, Chemie, Chemikalie", `# Erste Maßnahmen
Aus Windrichtung angefahren, Abstand gehalten
Gefahr erkannt: Warntafel, Gefahrzettel, Beförderungspapiere
Absperrgrenze festgelegt und auf der Karte eingetragen
Menschenrettung unter Eigenschutz geklärt
Spezialkräfte angefordert
# Weiteres Vorgehen
Stoff und Menge bekannt
Windrichtung im Blick, Bevölkerung gewarnt
Schutzkleidung festgelegt
Dekontaminationsplatz eingerichtet
Kanaleinläufe und Gewässer gesichert
# Nachbereiten
Kontaminierte Personen und Geräte erfasst
Zuständige Behörden verständigt
Einsatzstelle übergeben`),
  V3("ende", "Einsatzende", "", `Einsatzstelle abschließend kontrolliert
Einsatzstelle übergeben, Empfänger im Tagebuch eingetragen
Vollzähligkeit der Mannschaft festgestellt
Geräte vollständig verladen
Verschmutzte Einsatzkleidung getrennt verpackt
Verletzungen und Schäden notiert
Verbrauchsmaterial und Atemschutzgeräte zum Auffüllen gemeldet
Rückmeldung an die Leitstelle`)
];
function zusammen(eigene) {
  const m = new Map(VORLAGEN.map((v) => [v.id, v]));
  for (const e of eigene) m.set(e.id, e);
  return [...m.values()].filter((v) => {
    var _a7;
    return !v.aus && ((_a7 = v.p) == null ? void 0 : _a7.length);
  });
}
var EINST = { art: "alle", eigene: true };
var einstVon = (d) => ({ art: ["alle", "passend", "aus"].includes(d == null ? void 0 : d.art) ? d.art : EINST.art, eigene: (d == null ? void 0 : d.eigene) !== false });
function angebot(list, einst, text) {
  if (einst.art === "aus") return [];
  const l = list.map((v) => ({ ...v, passt: passt(v, text) })).sort((a, b) => b.passt - a.passt);
  return einst.art === "passend" && String(text || "").trim() ? l.filter((v) => v.passt || !String(v.w || "").trim()) : l;
}
function passt(liste, text) {
  const T = " " + String(text || "").toLowerCase().replace(/[^a-z0-9äöüß]+/g, " ") + " ";
  return String(liste.w || "").toLowerCase().split(",").map((w) => w.replace(/[^a-z0-9äöüß]+/g, " ").trim()).filter(Boolean).some((w) => T.includes(" " + w + (w.length <= 3 && w !== "gas" ? " " : "")));
}
var KEY3 = "lk:cl";
var RAUM2 = () => prefs.unit.id + ":unit";
function kopie() {
  var _a7;
  try {
    const c = JSON.parse(localStorage.getItem(KEY3));
    if ((c == null ? void 0 : c.unit) === ((_a7 = prefs.unit) == null ? void 0 : _a7.id) && Array.isArray(c.list)) return { list: c.list, einst: einstVon(c.einst) };
  } catch (e) {
  }
  return { list: [], einst: einstVon() };
}
var _a3;
(_a3 = globalThis.addEventListener) == null ? void 0 : _a3.call(globalThis, "lk:unitlost", () => localStorage.removeItem(KEY3));
async function lade() {
  const { data, error } = await (await api()).from("lk_items").select("id,data,u,deleted").eq("room", RAUM2()).like("id", "cl%");
  if (error) throw error;
  const { rows, bad } = await openRows(data.filter((r) => !r.deleted));
  const cfg2 = rows.find((r) => r.id === "clcfg" && r.data), einst = einstVon(cfg2 == null ? void 0 : cfg2.data);
  const list = rows.filter((r) => r.data && r.id.startsWith("cl:")).map((r) => ({ ...r.data, id: r.id.slice(3), u: r.u })).sort((a, b) => String(a.name).localeCompare(String(b.name), "de"));
  if (!bad) try {
    localStorage.setItem(KEY3, JSON.stringify({ unit: prefs.unit.id, list, einst }));
  } catch (e) {
  }
  return { list, einst, einstU: (cfg2 == null ? void 0 : cfg2.u) || 0 };
}
function listen(neu) {
  var _a7;
  const fertig = (c) => ({ list: zusammen(c.list), einst: c.einst }), alt = fertig(kopie());
  if (neu && ((_a7 = prefs.unit) == null ? void 0 : _a7.id) && prefs.unit.ek && navigator.onLine !== false) lade().then((c) => {
    const n = fertig(c);
    if (JSON.stringify(n) !== JSON.stringify(alt)) neu(n);
  }, () => {
  });
  return alt;
}

// js/sound.js
init_state();
var ZVEI = { 0: 2400, 1: 1060, 2: 1160, 3: 1270, 4: 1400, 5: 1530, 6: 1670, 7: 1830, 8: 2e3, 9: 2200, R: 2600 };
var ALARM_CODE = "13579";
var ctx = null;
var ac = () => {
  try {
    return ctx || (ctx = new (window.AudioContext || window.webkitAudioContext)());
  } catch (e) {
    return null;
  }
};
function unlock() {
  const c = ac();
  if (!c) return;
  if (c.state === "suspended") c.resume().catch(() => {
  });
  try {
    const b = c.createBuffer(1, 1, 22050), s = c.createBufferSource();
    s.buffer = b;
    s.connect(c.destination);
    s.start(0);
  } catch (e) {
  }
}
for (const t of ["pointerdown", "touchend", "keydown"]) document.addEventListener(t, unlock, { capture: true, passive: true });
function playFiveTone(code = ALARM_CODE) {
  if (prefs.einsatzTon === false) return;
  const c = ac();
  if (!c) return;
  if (c.state === "suspended") c.resume().catch(() => {
  });
  const digits = [...String(code)].map((d, i2, a) => i2 && d === a[i2 - 1] ? "R" : d);
  const out = c.createGain();
  out.gain.value = 0.35;
  out.connect(c.destination);
  let t = c.currentTime + 0.05;
  for (const d of digits) {
    const o = c.createOscillator(), g = c.createGain();
    o.type = "sine";
    o.frequency.value = ZVEI[d] || 1e3;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(1, t + 3e-3);
    g.gain.setValueAtTime(1, t + 0.064);
    g.gain.linearRampToValueAtTime(0, t + 0.07);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + 0.072);
    t += 0.07;
  }
}
var SEEN = "lk:seenEinsatz";
var seenList = () => {
  try {
    return JSON.parse(localStorage.getItem(SEEN)) || [];
  } catch (e) {
    return [];
  }
};
if (localStorage.getItem(SEEN) === null) localStorage.setItem(SEEN, JSON.stringify(listEinsaetze().map((x) => x.id).slice(-200)));
function einsatzOpened(id) {
  const seen2 = seenList();
  if (seen2.includes(id)) return;
  localStorage.setItem(SEEN, JSON.stringify([...seen2, id].slice(-200)));
  playFiveTone();
}

// js/freemap.js
init_state();
init_util();
var HYD_MINZ2 = 15;
var START = { c: [48.3445, 12.13], z: 14 };
var map2;
var baseLayers2 = [];
var hydLayer2;
var locLayer2;
var planLayer2;
var prevPlans;
var hydTimer2 = 0;
function openFreeMap() {
  document.body.dataset.screen = "freemap";
  if (!map2) init4();
  else {
    map2.invalidateSize();
    locLayer2.clearLayers();
  }
  map2.setView(START.c, START.z, { animate: false });
}
function close() {
  document.body.dataset.screen = "home";
  refreshPreview();
}
var prev;
var prevBase = [];
var prevKey = "";
function initPreview() {
  const el2 = $("#homeMap");
  if (!el2 || prev) return;
  prev = L.map("homeMapEl", {
    zoomControl: false,
    attributionControl: false,
    dragging: false,
    touchZoom: false,
    scrollWheelZoom: false,
    doubleClickZoom: false,
    boxZoom: false,
    keyboard: false,
    tap: false,
    zoomSnap: 0
  });
  prevPlans = L.layerGroup().addTo(prev);
  drawPlans(prevPlans, false);
  el2.addEventListener("click", openFreeMap);
  refreshPreview();
}
function refreshPreview() {
  var _a7;
  if (!prev) return;
  const b = (_a7 = prefs.freeMap) == null ? void 0 : _a7.base, key3 = BASES[b] ? b : "hybrid";
  if (key3 !== prevKey) {
    prevBase.forEach((l) => l.remove());
    prevKey = key3;
    prevBase = BASES[key3].layers.map((d) => L.tileLayer(d.url, { maxNativeZoom: d.maxNativeZoom, maxZoom: 21, crossOrigin: d.cors ? "anonymous" : void 0 }).addTo(prev));
  }
  prev.invalidateSize();
  prev.setView(START.c, START.z, { animate: false });
}
window.addEventListener("resize", () => {
  if (prev && document.body.dataset.screen === "home") {
    clearTimeout(prev._rt);
    prev._rt = setTimeout(refreshPreview, 200);
  }
});
function init4() {
  var _a7;
  map2 = L.map("freeMapEl", { zoomControl: false, zoomSnap: 0, zoomDelta: 0.5, maxZoom: 21, minZoom: 3, tap: false, boxZoom: false });
  map2.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
  L.control.scale({ imperial: false, position: "bottomright", maxWidth: 160 }).addTo(map2);
  map2.createPane("hyd").style.zIndex = 380;
  hydLayer2 = L.layerGroup().addTo(map2);
  locLayer2 = L.layerGroup().addTo(map2);
  planLayer2 = L.layerGroup().addTo(map2);
  drawPlans(planLayer2, true);
  setBase2(((_a7 = prefs.freeMap) == null ? void 0 : _a7.base) || "hybrid");
  map2.setView(START.c, START.z);
  map2.on("moveend", () => {
    clearTimeout(hydTimer2);
    hydTimer2 = setTimeout(drawHyd2, 150);
  });
  drawHyd2();
  const fabs = $("#freeMapFabs");
  fabs.innerHTML = `<button class="fab" data-a="search" title="Adresse suchen">${ICON.search}</button>
    <button class="fab" data-a="base" title="Kartenart">${ICON.layers}</button>
    <button class="fab" data-a="locate" title="Mein Standort">${ICON.locate}</button>`;
  fabs.addEventListener("click", (e) => {
    var _a8;
    const a = (_a8 = e.target.closest("[data-a]")) == null ? void 0 : _a8.dataset.a;
    if (a === "search") search();
    if (a === "base") baseDlg();
    if (a === "locate") locate2();
  });
  $("#freeMapBack").addEventListener("click", close);
}
function setBase2(key3) {
  if (!BASES[key3]) key3 = "hybrid";
  baseLayers2.forEach((l) => l.remove());
  baseLayers2 = BASES[key3].layers.map((d) => L.tileLayer(d.url, { maxNativeZoom: d.maxNativeZoom, maxZoom: 21, attribution: d.attr, crossOrigin: d.cors ? "anonymous" : void 0 }).addTo(map2));
  prefs.freeMap = { base: key3 };
  savePrefs();
}
function baseDlg() {
  var _a7;
  const cur = ((_a7 = prefs.freeMap) == null ? void 0 : _a7.base) || "hybrid";
  const sh = sheet({ title: "Kartenart", body: `<div class="list">${Object.entries(BASES).filter(([k]) => k !== "none").map(([k, b]) => `<button class="list-btn ${k === cur ? "on" : ""}" data-k="${k}">${esc(b.name)}</button>`).join("")}</div>
    <label class="check"><input type="checkbox" name="hyd" ${prefs.hydrants !== false ? "checked" : ""}> Hydranten und Rettungstreffpunkte (OpenStreetMap) anzeigen</label>` });
  sh.body.addEventListener("click", (e) => {
    var _a8;
    const k = (_a8 = e.target.closest("[data-k]")) == null ? void 0 : _a8.dataset.k;
    if (k) {
      setBase2(k);
      sh.close();
    }
  });
  sh.body.addEventListener("change", (e) => {
    if (e.target.name === "hyd") {
      prefs.hydrants = e.target.checked;
      savePrefs();
      drawHyd2();
    }
  });
}
async function search() {
  const v = await promptDlg("Adresse suchen", "", "Straße, Ort");
  if (!v) return;
  try {
    const x = (await (await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=de&countrycodes=de&q=${encodeURIComponent(v)}`)).json())[0];
    if (!x) return toast("Adresse nicht gefunden");
    map2.setView([+x.lat, +x.lon], 18);
    near([+x.lat, +x.lon]).then((ok2) => ok2 && drawHyd2(false)).catch(() => {
    });
  } catch (e) {
    toast("Adresssuche nicht erreichbar (offline?)");
  }
}
function locate2() {
  if (!navigator.geolocation) return toast("Standort nicht verfügbar");
  toast("Standort wird ermittelt…");
  navigator.geolocation.getCurrentPosition((p) => {
    const ll = [p.coords.latitude, p.coords.longitude];
    locLayer2.clearLayers();
    L.circle(ll, { radius: p.coords.accuracy, color: "#0a84ff", weight: 1, fillOpacity: 0.1, interactive: false }).addTo(locLayer2);
    L.circleMarker(ll, { radius: 7, color: "#fff", weight: 3, fillColor: "#0a84ff", fillOpacity: 1, interactive: false }).addTo(locLayer2);
    map2.setView(ll, Math.max(map2.getZoom(), 17));
  }, () => toast("Standort konnte nicht ermittelt werden"), { enableHighAccuracy: true, timeout: 15e3 });
}
async function drawHyd2(fetchMissing = true) {
  hydLayer2.clearLayers();
  const HATTR = 'Hydranten © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
  map2.attributionControl.removeAttribution(HATTR);
  if (prefs.hydrants === false || map2.getZoom() < HYD_MINZ2) return;
  map2.attributionControl.addAttribution(HATTR);
  const p = map2.getBounds().pad(0.15), b = { s: p.getSouth(), w: p.getWest(), n: p.getNorth(), e: p.getEast() };
  const z = map2.getZoom(), sz = z >= 18 ? 30 : z >= 17 ? 26 : 22;
  for (const [id, lat, lon, kind, dn, ref, info] of within(b)) {
    const dnTxt = String(dn).replace(/^(DN|dn)\s*/, "");
    L.marker([lat, lon], {
      pane: "hyd",
      keyboard: false,
      icon: L.divIcon({
        className: "hyd-icon",
        iconSize: [sz, sz],
        iconAnchor: [sz / 2, sz / 2],
        html: `${hydIcon(kind, sz)}${kind === "rtp" ? ref ? `<span class="hyd-dn rtp">${esc(ref)}</span>` : "" : dnTxt && z >= 17 ? `<span class="hyd-dn">${esc(dnTxt)}</span>` : ""}`
      })
    }).on("click", () => sheet({ title: KIND_NAME[kind] || "Hydrant", body: `<div class="list">
        ${dn ? `<div class="kv"><b>Nennweite</b> DN ${esc(dnTxt)}</div>` : ""}${ref ? `<div class="kv"><b>Nummer</b> ${esc(ref)}</div>` : ""}
        ${info ? `<div class="kv">${esc(info)}</div>` : ""}<div class="kv"><b>Lage</b> ${lat.toFixed(5)}, ${lon.toFixed(5)}</div></div>
        <div class="hint">Daten: © OpenStreetMap-Mitwirkende, ohne Gewähr (Objekt-Nr. ${id}).</div>` })).addTo(hydLayer2);
  }
  if (fetchMissing && await ensure(b).catch(() => false)) drawHyd2(false);
}
function drawPlans(layer, click) {
  if (!layer) return;
  layer.clearLayers();
  for (const p of plans()) if (p.ll && !isGas(p)) {
    const m = L.marker(p.ll, { icon: L.divIcon({ className: "fwp-icon", iconSize: [34, 24], iconAnchor: [17, 12], html: `<div class="fwp" title="${esc(p.name)}">FwP</div>` }), keyboard: false, interactive: click });
    if (click) m.bindTooltip(esc(p.name), { direction: "top", offset: [0, -10] }).on("click", () => openViewer(p.id));
    m.addTo(layer);
  }
}
window.addEventListener("lk:plans", () => {
  drawPlans(planLayer2, true);
  drawPlans(prevPlans, false);
});

// js/homeinfo.js
init_state();
init_util();
var HOME = [48.3445, 12.13];
var SEV_COL = { minor: "#ffd500", moderate: "#ff9500", severe: "#c8102e", extreme: "#8b008b" };
var isHome = () => document.body.dataset.screen === "home";
var loading2 = false;
function initHomeInfo() {
  const box = $("#homeInfo");
  if (!box) return;
  box.innerHTML = `<div class="hi-tile hi-clock"><b data-time></b><span data-date></span></div>
    <button class="hi-tile hi-wx" data-wx aria-label="Wetter aktualisieren"></button>`;
  box.querySelector("[data-wx]").addEventListener("click", () => loadWx(true));
  renderPlans();
  window.addEventListener("lk:plans", renderPlans);
  tick2();
  setInterval(tick2, 1e3);
  renderWx();
  loadWx(false);
  setInterval(() => loadWx(false), 6e4);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) loadWx(false);
  });
}
function renderPlans() {
  const b = $("#plansBtn"), n = plans().length;
  b.querySelector("[data-n]").textContent = n;
  b.querySelector("em").hidden = !planStale();
  b.setAttribute("aria-label", `Feuerwehrpläne, ${n} auf diesem Gerät${planStale() ? ", nicht aktuell" : ""}`);
}
function tick2() {
  if (!isHome()) return;
  const d = /* @__PURE__ */ new Date(), box = $("#homeInfo");
  box.querySelector("[data-time]").textContent = d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
  box.querySelector("[data-date]").textContent = d.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}
async function loadWx(manual) {
  const old = prefs.homeWx;
  if (loading2 || navigator.onLine === false || !manual && (!isHome() || old && Date.now() - old.t < 15 * 6e4)) return;
  loading2 = true;
  renderWx();
  try {
    const wx = await fetchWeather(...HOME);
    prefs.homeWx = { t: wx.t, obs: wx.obs, cur: wx.cur, hours: (wx.hours || []).slice(0, 6), alerts: (wx.alerts || []).map((a) => ({ ev: a.ev, sev: a.sev })), station: wx.station };
    savePrefs();
  } catch (e) {
  } finally {
    loading2 = false;
    renderWx();
  }
}
function renderWx() {
  var _a7, _b2, _c;
  const el2 = $("#homeInfo [data-wx]");
  if (!el2) return;
  const wx = prefs.homeWx, c = wx == null ? void 0 : wx.cur;
  if (!c) {
    el2.innerHTML = `<span class="hi-muted">${loading2 ? "Wetter wird geladen…" : "Wetter nicht verfügbar – antippen zum Laden"}</span>`;
    return;
  }
  const num3 = (v) => String(v).replace(".", ",");
  const al = (_a7 = wx.alerts) == null ? void 0 : _a7[0];
  const next = (wx.hours || []).find((h) => h.t > Date.now() + 2 * 36e5);
  el2.innerHTML = `${windArrow(52, c.wdir)}
    <div class="hi-wx-main"><b>${c.temp != null ? num3(c.temp) + " °C" : "–"}${c.cond ? ` <small>${esc(c.cond)}</small>` : ""}</b>
      <span>Wind aus ${dirName2(c.wdir)} ${(_b2 = c.wspd) != null ? _b2 : "–"} km/h (Bft ${(_c = bft(c.wspd)) != null ? _c : "–"})${c.gust ? `, Böen ${c.gust}` : ""}</span>
      <span class="hi-muted">${c.hum != null ? `Feuchte ${c.hum} % · ` : ""}${next ? `um ${fmtTime(next.t)} ${next.temp != null ? num3(next.temp) + " °C" : ""}${next.pp ? `, Regen ${next.pp} %` : ""} · ` : ""}Stand ${fmtTime(wx.obs || wx.t)}${loading2 ? " · lädt…" : ""}</span>
      ${al ? `<span class="hi-alert" style="--c:${SEV_COL[al.sev] || "#ff9500"}">⚠ ${esc(al.ev)}${wx.alerts.length > 1 ? ` (+${wx.alerts.length - 1})` : ""}</span>` : ""}</div>`;
}

// js/saver.js
init_state();
init_util();
var SAVER_OPTS = [0, 1, 2, 5, 10, 15, 30];
var mins = () => {
  var _a7;
  return (_a7 = prefs.saverMin) != null ? _a7 : 5;
};
var last = Date.now();
var el;
function initSaver() {
  el = document.createElement("div");
  el.id = "saver";
  el.hidden = true;
  el.innerHTML = `<div class="sv-box"><img src="doku/icons/logo.png" alt=""><b data-t></b><span data-d></span><em data-u></em></div><small class="sv-hint">Antippen zum Fortfahren</small>`;
  document.body.append(el);
  let swallow = 0;
  const eat = (ev) => {
    if (Date.now() < swallow && !(el.contains(ev.target) && !el.hidden)) {
      ev.preventDefault();
      ev.stopPropagation();
      ev.stopImmediatePropagation();
    }
  };
  for (const t of ["click", "pointerup", "mouseup", "touchend"]) document.addEventListener(t, eat, { capture: true, passive: false });
  const stop = (ev) => {
    if (el.hidden) return;
    ev.preventDefault();
    ev.stopPropagation();
    swallow = Date.now() + 700;
  };
  el.addEventListener("pointerdown", stop);
  el.addEventListener("touchstart", stop, { passive: false });
  el.addEventListener("pointerup", (ev) => {
    if (el.hidden) return;
    ev.preventDefault();
    ev.stopPropagation();
    swallow = Date.now() + 700;
    hide();
  });
  el.addEventListener("click", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    if (!el.hidden) hide();
  });
  for (const t of ["pointerdown", "keydown", "wheel", "touchstart"]) document.addEventListener(t, () => {
    last = Date.now();
  }, { capture: true, passive: true });
  new MutationObserver(() => {
    if (document.body.dataset.screen !== "home") hide();
  }).observe(document.body, { attributes: true, attributeFilter: ["data-screen"] });
  window.addEventListener("lk:alarm", hide);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) last = Date.now();
  });
  setInterval(check, 1e3);
}
var busy5 = () => !!document.querySelector("#unitBar [data-go]") || !!(document.getElementById("fe2Bar") && !document.getElementById("fe2Bar").hidden);
function hide() {
  if (!el || el.hidden) return;
  el.hidden = true;
  last = Date.now();
}
function show() {
  el.hidden = false;
  render3();
}
function check() {
  if (!el) return;
  if (!el.hidden) {
    if (busy5()) return hide();
    render3();
    return;
  }
  const m = mins();
  if (!m || document.body.dataset.screen !== "home" || document.hidden || document.querySelector(".sheet-wrap") || busy5()) return;
  if (Date.now() - last >= m * 6e4) show();
}
function render3() {
  const d = /* @__PURE__ */ new Date();
  el.querySelector("[data-t]").textContent = d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
  el.querySelector("[data-d]").textContent = d.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const v = prefs.myVeh, u = v ? v.label || v.text : "";
  el.querySelector("[data-u]").innerHTML = u ? esc(u) : "";
}

// js/fahrzeugbild.js
init_state();
init_util();

// js/kacheln.js
var TILES = [
  { id: "plaene", btn: "plansBtn", name: "Feuerwehrpläne", def: true },
  { id: "fs", btn: "fsBtn", name: "Förderstrecke", def: true },
  { id: "ueb", btn: "uebBtn", name: "Übung", def: true },
  { id: "berichte", btn: "brBtn", name: "Berichte", def: true },
  { id: "rk", btn: "rkBtn", name: "Rettungskarten (Euro Rescue)", def: true },
  { id: "fc", btn: "fcBtn", name: "Flugcheck Drohne", def: false }
];
var tileOn = (tiles, t) => typeof (tiles == null ? void 0 : tiles[t.id]) === "boolean" ? tiles[t.id] : t.def;
function showTiles(tiles, veh) {
  var _a7;
  let n = 1;
  for (const t of TILES) {
    const b = document.getElementById(t.btn);
    if (!b) continue;
    b.hidden = veh && !tileOn(tiles, t);
    if (!b.hidden) n++;
  }
  const box = (_a7 = document.getElementById("newBtn")) == null ? void 0 : _a7.parentNode;
  if (box) box.dataset.n = n;
}

// js/fahrzeugbild.js
var KEY4 = "lk:fzbild";
var SAFE = /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/;
var room3 = () => prefs.unit.id + ":bild";
async function loadImage2(id) {
  var _a7;
  const { data, error } = await (await api()).from("lk_items").select("id,data").eq("room", room3()).eq("id", "fb:" + id);
  if (error) throw error;
  const src = ((_a7 = data == null ? void 0 : data[0]) == null ? void 0 : _a7.data) && (await open(data[0].data)).src;
  return SAFE.test(src || "") ? src : null;
}
var EVERY = 15 * 6e4;
var at2 = 0;
var seen = "";
var busy6 = false;
var mine = () => {
  var _a7;
  return ((_a7 = prefs.unit) == null ? void 0 : _a7.id) && prefs.unit.role !== "guest" && prefs.myVeh ? vkey(prefs.myVeh.label || prefs.myVeh.text) : "";
};
var cached = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY4)) || null;
  } catch (e) {
    return null;
  }
};
function keep(c) {
  try {
    if (c) localStorage.setItem(KEY4, JSON.stringify(c));
    else localStorage.removeItem(KEY4);
  } catch (e) {
  }
}
function show2() {
  var _a7, _b2;
  const el2 = $("#homeVeh");
  if (!el2) return;
  const c = cached(), own = c && c.unit === ((_a7 = prefs.unit) == null ? void 0 : _a7.id) && c.veh === mine() ? c : null, src = SAFE.test((own == null ? void 0 : own.src) || "") ? own.src : "";
  showTiles(own == null ? void 0 : own.tiles, !!own);
  if (el2.hidden === !src && (((_b2 = el2.firstChild) == null ? void 0 : _b2.src) || "") === src) return;
  el2.hidden = !src;
  el2.textContent = "";
  if (src) {
    const i2 = new Image();
    i2.alt = prefs.myVeh.text || prefs.myVeh.label || "Fahrzeug";
    i2.src = src;
    el2.append(i2);
  }
  window.dispatchEvent(new Event("resize"));
}
async function vehImage(ok2) {
  var _a7, _b2;
  show2();
  const veh = mine(), unit3 = (_a7 = prefs.unit) == null ? void 0 : _a7.id;
  if (!ok2 || !unit3 || prefs.unit.role === "guest" || busy6 || veh === seen && Date.now() - at2 < EVERY) return;
  busy6 = true;
  at2 = Date.now();
  seen = veh;
  try {
    const { list, bad } = await loadFleet(), f = list.find((x) => vkey(x.name) === veh), c = cached(), same2 = (c == null ? void 0 : c.unit) === unit3 && c.veh === veh;
    if (!veh) return;
    if (!f) {
      if (same2 && !bad) keep(null);
    } else {
      const n = { unit: unit3, veh, id: null, src: "", tiles: f.tiles || null };
      if (f.img && same2 && c.id === f.img) Object.assign(n, { id: c.id, src: c.src });
      keep(n);
      show2();
      if (f.img && !n.id) {
        const src = await loadImage2(f.img);
        if (src && ((_b2 = prefs.unit) == null ? void 0 : _b2.id) === unit3) keep({ ...n, id: f.img, src });
      }
    }
  } catch (e) {
    at2 = Date.now() - EVERY + 6e4;
  } finally {
    busy6 = false;
  }
  show2();
  if (mine() && mine() !== veh) vehImage(ok2);
}
var _a4;
(_a4 = globalThis.addEventListener) == null ? void 0 : _a4.call(globalThis, "lk:unitlost", () => {
  keep(null);
  seen = "";
  show2();
});

// js/unit.js
init_state();
init_util();

// js/konten.js
init_state();
init_util();
var U2 = () => prefs.unit;
var ACC_PREFS = ["myVeh", "guestAs", "asU", "devName", "saverMin", "recMin", "einsatzTon", "hydrants", "homeWx", "level"];
async function restoreAccPrefs(blob) {
  if (!blob) return;
  try {
    const o = await open(blob);
    for (const k of ACC_PREFS) if (o[k] !== void 0) prefs[k] = o[k];
    prefs.accPrefsSent = JSON.stringify(o);
    savePrefs();
  } catch (e) {
  }
}
var RN = { admin: "Admin", lead: "Führungskraft", fixed: "Stammgerät (alt)", guest: "Gast" };
var roleName = (r) => RN[r] || "Gerät";
var sqlHint = (e) => /lk_acc_|lk_info|lk_links|lk_plan|function .* does not exist|could not find the function/i.test((e == null ? void 0 : e.message) || "") ? "Das SQL der App ist noch nicht aktuell – bitte in der Verwaltung unter „Technik“ das SQL kopieren und im Supabase SQL Editor erneut ausführen." : sbError(e);
function pwOk(f, n1 = "pw", n2 = "pw2") {
  const pw = String(f.get(n1) || "");
  if (pw.length < 10) {
    toast("Das Passwort braucht mindestens 10 Zeichen", 4e3);
    return null;
  }
  if (pw !== String(f.get(n2) || "")) {
    toast("Die Passwörter stimmen nicht überein", 4e3);
    return null;
  }
  return pw;
}
var blobFor = (k) => sealWith(k.key, { unit: U2().id, ek: U2().ek, name: U2().name });
function passwdDlg() {
  const body = document.createElement("form");
  body.className = "form";
  body.onsubmit = (e) => e.preventDefault();
  body.innerHTML = `<label>Bisheriges Passwort<input class="input" name="old" type="password" autocomplete="current-password"></label>
    <label>Neues Passwort (mind. 10 Zeichen)<input class="input" name="pw" type="password" autocomplete="new-password"></label>
    <label>Neues Passwort wiederholen<input class="input" name="pw2" type="password" autocomplete="new-password"></label>`;
  sheet({ title: "Passwort ändern", body, buttons: [{ label: "Abbrechen" }, { label: "Ändern", cls: "primary", onClick: async (dlg) => {
    var _a7;
    const f = new FormData(body), pw = pwOk(f);
    if (!pw) return false;
    try {
      const old = await accKeys(U2().acc, String(f.get("old"))), k = await accKeys(U2().acc, pw);
      const { error } = await (await api()).rpc("lk_acc_passwd", { p_login: U2().acc, p_old: old.proof, p_proof: k.proof, p_blob: await blobFor(k) });
      if (error) {
        toast(sqlHint(error), 6e3);
        return false;
      }
      toast("Passwort geändert", 3500);
      (_a7 = dlg.close) == null ? void 0 : _a7.call(dlg);
    } catch (err) {
      toast("Fehler: " + ((err == null ? void 0 : err.message) || err), 6e3);
    }
    return false;
  } }] });
}
async function signIn(name, pw, k, before, dev = prefs.devName || name) {
  const sb4 = await api();
  k || (k = await accKeys(name, pw));
  const { data, error } = await sb4.rpc("lk_acc_login", { p_login: accLogin(name), p_proof: k.proof, p_dev: dev });
  if (error) throw new Error(sqlHint(error));
  if (data == null ? void 0 : data.error) throw new Error(data.error);
  const inner2 = await openWith(k.key, data.blob);
  before == null ? void 0 : before(data.unit);
  prefs.unit = { id: data.unit, key: "konto", ek: inner2.ek, name: data.unit_name || inner2.name || "Einheit", role: data.role || "lead", acc: accLogin(name), accName: data.name || name, kind: data.kind || "device" };
  savePrefs();
  await restoreAccPrefs(data.prefs);
  return { mustChange: !!data.must_change, k };
}
function firstPwDlg(old) {
  return new Promise((res) => {
    let done2 = false;
    const body = document.createElement("form");
    body.className = "form";
    body.onsubmit = (e) => e.preventDefault();
    body.innerHTML = `<div class="hint">Du hast dich mit einem <b>Startpasswort</b> angemeldet. Bitte lege jetzt dein eigenes Passwort fest (mindestens 10 Zeichen). Nur du kennst es danach.</div>
      <label>Neues Passwort<input class="input" name="pw" type="password" autocomplete="new-password"></label>
      <label>Neues Passwort wiederholen<input class="input" name="pw2" type="password" autocomplete="new-password"></label>`;
    const sh = sheet({ title: "Eigenes Passwort festlegen", body, buttons: [{ label: "Abbrechen" }, { label: "Speichern", cls: "primary", onClick: async (dlg) => {
      const f = new FormData(body), pw = pwOk(f);
      if (!pw) return false;
      try {
        const k = await accKeys(U2().acc, pw);
        if (k.proof === old.proof) {
          toast("Bitte ein anderes Passwort als das Startpasswort wählen", 4e3);
          return false;
        }
        const { error } = await (await api()).rpc("lk_acc_passwd", { p_login: U2().acc, p_old: old.proof, p_proof: k.proof, p_blob: await blobFor(k) });
        if (error) {
          toast(sqlHint(error), 6e3);
          return false;
        }
        done2 = true;
        toast("Passwort gespeichert", 3e3);
        res(true);
      } catch (err) {
        toast("Fehler: " + ((err == null ? void 0 : err.message) || err), 6e3);
        return false;
      }
    } }] });
    sh.onClose = () => {
      if (!done2) res(false);
    };
  });
}

// js/anmeldung.js
var ROLES = ["KBR", "KBI", "KBM", "Kommandant (KDT)", "stv. Kommandant", "Einsatzleiter", "Verbandsführer", "Zugführer", "Gruppenführer", "Fachberater", "Örtl. Einsatzleiter (ÖEL)", "Pressesprecher", "Sonstige"];
var WORK = ["Lagekartenführer", "Melder", "Führungsassistent", "Führungsgehilfe", "Dokumentation", "Sachgebiet (S1–S6)", "Sonstige"];
var AS_KIND = { veh: "Fahrzeug", person: "Person", work: "Nur mitarbeiten" };
var asText = (g) => g ? `${AS_KIND[g.kind] || ""}: ${[g.label, g.typ].filter(Boolean).filter((x, i2, a) => a.indexOf(x) === i2).join(" · ")}` : "nicht eingetragen";

// vendor/qr/qrcode.mjs
var qrcode = function(typeNumber, errorCorrectionLevel) {
  const PAD0 = 236;
  const PAD1 = 17;
  let _typeNumber = typeNumber;
  const _errorCorrectionLevel = QRErrorCorrectionLevel[errorCorrectionLevel];
  let _modules = null;
  let _moduleCount = 0;
  let _dataCache = null;
  const _dataList = [];
  const _this = {};
  const makeImpl = function(test, maskPattern) {
    _moduleCount = _typeNumber * 4 + 17;
    _modules = function(moduleCount) {
      const modules = new Array(moduleCount);
      for (let row = 0; row < moduleCount; row += 1) {
        modules[row] = new Array(moduleCount);
        for (let col = 0; col < moduleCount; col += 1) {
          modules[row][col] = null;
        }
      }
      return modules;
    }(_moduleCount);
    setupPositionProbePattern(0, 0);
    setupPositionProbePattern(_moduleCount - 7, 0);
    setupPositionProbePattern(0, _moduleCount - 7);
    setupPositionAdjustPattern();
    setupTimingPattern();
    setupTypeInfo(test, maskPattern);
    if (_typeNumber >= 7) {
      setupTypeNumber(test);
    }
    if (_dataCache == null) {
      _dataCache = createData(_typeNumber, _errorCorrectionLevel, _dataList);
    }
    mapData(_dataCache, maskPattern);
  };
  const setupPositionProbePattern = function(row, col) {
    for (let r = -1; r <= 7; r += 1) {
      if (row + r <= -1 || _moduleCount <= row + r) continue;
      for (let c = -1; c <= 7; c += 1) {
        if (col + c <= -1 || _moduleCount <= col + c) continue;
        if (0 <= r && r <= 6 && (c == 0 || c == 6) || 0 <= c && c <= 6 && (r == 0 || r == 6) || 2 <= r && r <= 4 && 2 <= c && c <= 4) {
          _modules[row + r][col + c] = true;
        } else {
          _modules[row + r][col + c] = false;
        }
      }
    }
  };
  const getBestMaskPattern = function() {
    let minLostPoint = 0;
    let pattern = 0;
    for (let i2 = 0; i2 < 8; i2 += 1) {
      makeImpl(true, i2);
      const lostPoint = QRUtil.getLostPoint(_this);
      if (i2 == 0 || minLostPoint > lostPoint) {
        minLostPoint = lostPoint;
        pattern = i2;
      }
    }
    return pattern;
  };
  const setupTimingPattern = function() {
    for (let r = 8; r < _moduleCount - 8; r += 1) {
      if (_modules[r][6] != null) {
        continue;
      }
      _modules[r][6] = r % 2 == 0;
    }
    for (let c = 8; c < _moduleCount - 8; c += 1) {
      if (_modules[6][c] != null) {
        continue;
      }
      _modules[6][c] = c % 2 == 0;
    }
  };
  const setupPositionAdjustPattern = function() {
    const pos = QRUtil.getPatternPosition(_typeNumber);
    for (let i2 = 0; i2 < pos.length; i2 += 1) {
      for (let j = 0; j < pos.length; j += 1) {
        const row = pos[i2];
        const col = pos[j];
        if (_modules[row][col] != null) {
          continue;
        }
        for (let r = -2; r <= 2; r += 1) {
          for (let c = -2; c <= 2; c += 1) {
            if (r == -2 || r == 2 || c == -2 || c == 2 || r == 0 && c == 0) {
              _modules[row + r][col + c] = true;
            } else {
              _modules[row + r][col + c] = false;
            }
          }
        }
      }
    }
  };
  const setupTypeNumber = function(test) {
    const bits = QRUtil.getBCHTypeNumber(_typeNumber);
    for (let i2 = 0; i2 < 18; i2 += 1) {
      const mod = !test && (bits >> i2 & 1) == 1;
      _modules[Math.floor(i2 / 3)][i2 % 3 + _moduleCount - 8 - 3] = mod;
    }
    for (let i2 = 0; i2 < 18; i2 += 1) {
      const mod = !test && (bits >> i2 & 1) == 1;
      _modules[i2 % 3 + _moduleCount - 8 - 3][Math.floor(i2 / 3)] = mod;
    }
  };
  const setupTypeInfo = function(test, maskPattern) {
    const data = _errorCorrectionLevel << 3 | maskPattern;
    const bits = QRUtil.getBCHTypeInfo(data);
    for (let i2 = 0; i2 < 15; i2 += 1) {
      const mod = !test && (bits >> i2 & 1) == 1;
      if (i2 < 6) {
        _modules[i2][8] = mod;
      } else if (i2 < 8) {
        _modules[i2 + 1][8] = mod;
      } else {
        _modules[_moduleCount - 15 + i2][8] = mod;
      }
    }
    for (let i2 = 0; i2 < 15; i2 += 1) {
      const mod = !test && (bits >> i2 & 1) == 1;
      if (i2 < 8) {
        _modules[8][_moduleCount - i2 - 1] = mod;
      } else if (i2 < 9) {
        _modules[8][15 - i2 - 1 + 1] = mod;
      } else {
        _modules[8][15 - i2 - 1] = mod;
      }
    }
    _modules[_moduleCount - 8][8] = !test;
  };
  const mapData = function(data, maskPattern) {
    let inc = -1;
    let row = _moduleCount - 1;
    let bitIndex = 7;
    let byteIndex = 0;
    const maskFunc = QRUtil.getMaskFunction(maskPattern);
    for (let col = _moduleCount - 1; col > 0; col -= 2) {
      if (col == 6) col -= 1;
      while (true) {
        for (let c = 0; c < 2; c += 1) {
          if (_modules[row][col - c] == null) {
            let dark = false;
            if (byteIndex < data.length) {
              dark = (data[byteIndex] >>> bitIndex & 1) == 1;
            }
            const mask = maskFunc(row, col - c);
            if (mask) {
              dark = !dark;
            }
            _modules[row][col - c] = dark;
            bitIndex -= 1;
            if (bitIndex == -1) {
              byteIndex += 1;
              bitIndex = 7;
            }
          }
        }
        row += inc;
        if (row < 0 || _moduleCount <= row) {
          row -= inc;
          inc = -inc;
          break;
        }
      }
    }
  };
  const createBytes = function(buffer, rsBlocks) {
    let offset = 0;
    let maxDcCount = 0;
    let maxEcCount = 0;
    const dcdata = new Array(rsBlocks.length);
    const ecdata = new Array(rsBlocks.length);
    for (let r = 0; r < rsBlocks.length; r += 1) {
      const dcCount = rsBlocks[r].dataCount;
      const ecCount = rsBlocks[r].totalCount - dcCount;
      maxDcCount = Math.max(maxDcCount, dcCount);
      maxEcCount = Math.max(maxEcCount, ecCount);
      dcdata[r] = new Array(dcCount);
      for (let i2 = 0; i2 < dcdata[r].length; i2 += 1) {
        dcdata[r][i2] = 255 & buffer.getBuffer()[i2 + offset];
      }
      offset += dcCount;
      const rsPoly = QRUtil.getErrorCorrectPolynomial(ecCount);
      const rawPoly = qrPolynomial(dcdata[r], rsPoly.getLength() - 1);
      const modPoly = rawPoly.mod(rsPoly);
      ecdata[r] = new Array(rsPoly.getLength() - 1);
      for (let i2 = 0; i2 < ecdata[r].length; i2 += 1) {
        const modIndex = i2 + modPoly.getLength() - ecdata[r].length;
        ecdata[r][i2] = modIndex >= 0 ? modPoly.getAt(modIndex) : 0;
      }
    }
    let totalCodeCount = 0;
    for (let i2 = 0; i2 < rsBlocks.length; i2 += 1) {
      totalCodeCount += rsBlocks[i2].totalCount;
    }
    const data = new Array(totalCodeCount);
    let index = 0;
    for (let i2 = 0; i2 < maxDcCount; i2 += 1) {
      for (let r = 0; r < rsBlocks.length; r += 1) {
        if (i2 < dcdata[r].length) {
          data[index] = dcdata[r][i2];
          index += 1;
        }
      }
    }
    for (let i2 = 0; i2 < maxEcCount; i2 += 1) {
      for (let r = 0; r < rsBlocks.length; r += 1) {
        if (i2 < ecdata[r].length) {
          data[index] = ecdata[r][i2];
          index += 1;
        }
      }
    }
    return data;
  };
  const createData = function(typeNumber2, errorCorrectionLevel2, dataList) {
    const rsBlocks = QRRSBlock.getRSBlocks(typeNumber2, errorCorrectionLevel2);
    const buffer = qrBitBuffer();
    for (let i2 = 0; i2 < dataList.length; i2 += 1) {
      const data = dataList[i2];
      buffer.put(data.getMode(), 4);
      buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber2));
      data.write(buffer);
    }
    let totalDataCount = 0;
    for (let i2 = 0; i2 < rsBlocks.length; i2 += 1) {
      totalDataCount += rsBlocks[i2].dataCount;
    }
    if (buffer.getLengthInBits() > totalDataCount * 8) {
      throw "code length overflow. (" + buffer.getLengthInBits() + ">" + totalDataCount * 8 + ")";
    }
    if (buffer.getLengthInBits() + 4 <= totalDataCount * 8) {
      buffer.put(0, 4);
    }
    while (buffer.getLengthInBits() % 8 != 0) {
      buffer.putBit(false);
    }
    while (true) {
      if (buffer.getLengthInBits() >= totalDataCount * 8) {
        break;
      }
      buffer.put(PAD0, 8);
      if (buffer.getLengthInBits() >= totalDataCount * 8) {
        break;
      }
      buffer.put(PAD1, 8);
    }
    return createBytes(buffer, rsBlocks);
  };
  _this.addData = function(data, mode) {
    mode = mode || "Byte";
    let newData = null;
    switch (mode) {
      case "Numeric":
        newData = qrNumber(data);
        break;
      case "Alphanumeric":
        newData = qrAlphaNum(data);
        break;
      case "Byte":
        newData = qr8BitByte(data);
        break;
      case "Kanji":
        newData = qrKanji(data);
        break;
      default:
        throw "mode:" + mode;
    }
    _dataList.push(newData);
    _dataCache = null;
  };
  _this.isDark = function(row, col) {
    if (row < 0 || _moduleCount <= row || col < 0 || _moduleCount <= col) {
      throw row + "," + col;
    }
    return _modules[row][col];
  };
  _this.getModuleCount = function() {
    return _moduleCount;
  };
  _this.make = function() {
    if (_typeNumber < 1) {
      let typeNumber2 = 1;
      for (; typeNumber2 < 40; typeNumber2++) {
        const rsBlocks = QRRSBlock.getRSBlocks(typeNumber2, _errorCorrectionLevel);
        const buffer = qrBitBuffer();
        for (let i2 = 0; i2 < _dataList.length; i2++) {
          const data = _dataList[i2];
          buffer.put(data.getMode(), 4);
          buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber2));
          data.write(buffer);
        }
        let totalDataCount = 0;
        for (let i2 = 0; i2 < rsBlocks.length; i2++) {
          totalDataCount += rsBlocks[i2].dataCount;
        }
        if (buffer.getLengthInBits() <= totalDataCount * 8) {
          break;
        }
      }
      _typeNumber = typeNumber2;
    }
    makeImpl(false, getBestMaskPattern());
  };
  _this.createTableTag = function(cellSize, margin) {
    cellSize = cellSize || 2;
    margin = typeof margin == "undefined" ? cellSize * 4 : margin;
    let qrHtml = "";
    qrHtml += '<table style="';
    qrHtml += " border-width: 0px; border-style: none;";
    qrHtml += " border-collapse: collapse;";
    qrHtml += " padding: 0px; margin: " + margin + "px;";
    qrHtml += '">';
    qrHtml += "<tbody>";
    for (let r = 0; r < _this.getModuleCount(); r += 1) {
      qrHtml += "<tr>";
      for (let c = 0; c < _this.getModuleCount(); c += 1) {
        qrHtml += '<td style="';
        qrHtml += " border-width: 0px; border-style: none;";
        qrHtml += " border-collapse: collapse;";
        qrHtml += " padding: 0px; margin: 0px;";
        qrHtml += " width: " + cellSize + "px;";
        qrHtml += " height: " + cellSize + "px;";
        qrHtml += " background-color: ";
        qrHtml += _this.isDark(r, c) ? "#000000" : "#ffffff";
        qrHtml += ";";
        qrHtml += '"/>';
      }
      qrHtml += "</tr>";
    }
    qrHtml += "</tbody>";
    qrHtml += "</table>";
    return qrHtml;
  };
  _this.createSvgTag = function(cellSize, margin, alt, title) {
    let opts = {};
    if (typeof arguments[0] == "object") {
      opts = arguments[0];
      cellSize = opts.cellSize;
      margin = opts.margin;
      alt = opts.alt;
      title = opts.title;
    }
    cellSize = cellSize || 2;
    margin = typeof margin == "undefined" ? cellSize * 4 : margin;
    alt = typeof alt === "string" ? { text: alt } : alt || {};
    alt.text = alt.text || null;
    alt.id = alt.text ? alt.id || "qrcode-description" : null;
    title = typeof title === "string" ? { text: title } : title || {};
    title.text = title.text || null;
    title.id = title.text ? title.id || "qrcode-title" : null;
    const size = _this.getModuleCount() * cellSize + margin * 2;
    let c, mc, r, mr, qrSvg = "", rect;
    rect = "l" + cellSize + ",0 0," + cellSize + " -" + cellSize + ",0 0,-" + cellSize + "z ";
    qrSvg += '<svg version="1.1" xmlns="http://www.w3.org/2000/svg"';
    qrSvg += !opts.scalable ? ' width="' + size + 'px" height="' + size + 'px"' : "";
    qrSvg += ' viewBox="0 0 ' + size + " " + size + '" ';
    qrSvg += ' preserveAspectRatio="xMinYMin meet"';
    qrSvg += title.text || alt.text ? ' role="img" aria-labelledby="' + escapeXml([title.id, alt.id].join(" ").trim()) + '"' : "";
    qrSvg += ">";
    qrSvg += title.text ? '<title id="' + escapeXml(title.id) + '">' + escapeXml(title.text) + "</title>" : "";
    qrSvg += alt.text ? '<description id="' + escapeXml(alt.id) + '">' + escapeXml(alt.text) + "</description>" : "";
    qrSvg += '<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>';
    qrSvg += '<path d="';
    for (r = 0; r < _this.getModuleCount(); r += 1) {
      mr = r * cellSize + margin;
      for (c = 0; c < _this.getModuleCount(); c += 1) {
        if (_this.isDark(r, c)) {
          mc = c * cellSize + margin;
          qrSvg += "M" + mc + "," + mr + rect;
        }
      }
    }
    qrSvg += '" stroke="transparent" fill="black"/>';
    qrSvg += "</svg>";
    return qrSvg;
  };
  _this.createDataURL = function(cellSize, margin) {
    cellSize = cellSize || 2;
    margin = typeof margin == "undefined" ? cellSize * 4 : margin;
    const size = _this.getModuleCount() * cellSize + margin * 2;
    const min = margin;
    const max = size - margin;
    return createDataURL(size, size, function(x, y) {
      if (min <= x && x < max && min <= y && y < max) {
        const c = Math.floor((x - min) / cellSize);
        const r = Math.floor((y - min) / cellSize);
        return _this.isDark(r, c) ? 0 : 1;
      } else {
        return 1;
      }
    });
  };
  _this.createImgTag = function(cellSize, margin, alt) {
    cellSize = cellSize || 2;
    margin = typeof margin == "undefined" ? cellSize * 4 : margin;
    const size = _this.getModuleCount() * cellSize + margin * 2;
    let img = "";
    img += "<img";
    img += ' src="';
    img += _this.createDataURL(cellSize, margin);
    img += '"';
    img += ' width="';
    img += size;
    img += '"';
    img += ' height="';
    img += size;
    img += '"';
    if (alt) {
      img += ' alt="';
      img += escapeXml(alt);
      img += '"';
    }
    img += "/>";
    return img;
  };
  const escapeXml = function(s) {
    let escaped = "";
    for (let i2 = 0; i2 < s.length; i2 += 1) {
      const c = s.charAt(i2);
      switch (c) {
        case "<":
          escaped += "&lt;";
          break;
        case ">":
          escaped += "&gt;";
          break;
        case "&":
          escaped += "&amp;";
          break;
        case '"':
          escaped += "&quot;";
          break;
        default:
          escaped += c;
          break;
      }
    }
    return escaped;
  };
  const _createHalfASCII = function(margin) {
    const cellSize = 1;
    margin = typeof margin == "undefined" ? cellSize * 2 : margin;
    const size = _this.getModuleCount() * cellSize + margin * 2;
    const min = margin;
    const max = size - margin;
    let y, x, r12, r2, p;
    const blocks = {
      "██": "█",
      "█ ": "▀",
      " █": "▄",
      "  ": " "
    };
    const blocksLastLineNoMargin = {
      "██": "▀",
      "█ ": "▀",
      " █": " ",
      "  ": " "
    };
    let ascii = "";
    for (y = 0; y < size; y += 2) {
      r12 = Math.floor((y - min) / cellSize);
      r2 = Math.floor((y + 1 - min) / cellSize);
      for (x = 0; x < size; x += 1) {
        p = "█";
        if (min <= x && x < max && min <= y && y < max && _this.isDark(r12, Math.floor((x - min) / cellSize))) {
          p = " ";
        }
        if (min <= x && x < max && min <= y + 1 && y + 1 < max && _this.isDark(r2, Math.floor((x - min) / cellSize))) {
          p += " ";
        } else {
          p += "█";
        }
        ascii += margin < 1 && y + 1 >= max ? blocksLastLineNoMargin[p] : blocks[p];
      }
      ascii += "\n";
    }
    if (size % 2 && margin > 0) {
      return ascii.substring(0, ascii.length - size - 1) + Array(size + 1).join("▀");
    }
    return ascii.substring(0, ascii.length - 1);
  };
  _this.createASCII = function(cellSize, margin) {
    cellSize = cellSize || 1;
    if (cellSize < 2) {
      return _createHalfASCII(margin);
    }
    cellSize -= 1;
    margin = typeof margin == "undefined" ? cellSize * 2 : margin;
    const size = _this.getModuleCount() * cellSize + margin * 2;
    const min = margin;
    const max = size - margin;
    let y, x, r, p;
    const white = Array(cellSize + 1).join("██");
    const black = Array(cellSize + 1).join("  ");
    let ascii = "";
    let line = "";
    for (y = 0; y < size; y += 1) {
      r = Math.floor((y - min) / cellSize);
      line = "";
      for (x = 0; x < size; x += 1) {
        p = 1;
        if (min <= x && x < max && min <= y && y < max && _this.isDark(r, Math.floor((x - min) / cellSize))) {
          p = 0;
        }
        line += p ? white : black;
      }
      for (r = 0; r < cellSize; r += 1) {
        ascii += line + "\n";
      }
    }
    return ascii.substring(0, ascii.length - 1);
  };
  _this.renderTo2dContext = function(context, cellSize) {
    cellSize = cellSize || 2;
    const length = _this.getModuleCount();
    for (let row = 0; row < length; row++) {
      for (let col = 0; col < length; col++) {
        context.fillStyle = _this.isDark(row, col) ? "black" : "white";
        context.fillRect(col * cellSize, row * cellSize, cellSize, cellSize);
      }
    }
  };
  return _this;
};
qrcode.stringToBytes = function(s) {
  const bytes = [];
  for (let i2 = 0; i2 < s.length; i2 += 1) {
    const c = s.charCodeAt(i2);
    bytes.push(c & 255);
  }
  return bytes;
};
qrcode.createStringToBytes = function(unicodeData, numChars) {
  const unicodeMap = function() {
    const bin = base64DecodeInputStream(unicodeData);
    const read2 = function() {
      const b = bin.read();
      if (b == -1) throw "eof";
      return b;
    };
    let count = 0;
    const unicodeMap2 = {};
    while (true) {
      const b0 = bin.read();
      if (b0 == -1) break;
      const b1 = read2();
      const b2 = read2();
      const b3 = read2();
      const k = String.fromCharCode(b0 << 8 | b1);
      const v = b2 << 8 | b3;
      unicodeMap2[k] = v;
      count += 1;
    }
    if (count != numChars) {
      throw count + " != " + numChars;
    }
    return unicodeMap2;
  }();
  const unknownChar = "?".charCodeAt(0);
  return function(s) {
    const bytes = [];
    for (let i2 = 0; i2 < s.length; i2 += 1) {
      const c = s.charCodeAt(i2);
      if (c < 128) {
        bytes.push(c);
      } else {
        const b = unicodeMap[s.charAt(i2)];
        if (typeof b == "number") {
          if ((b & 255) == b) {
            bytes.push(b);
          } else {
            bytes.push(b >>> 8);
            bytes.push(b & 255);
          }
        } else {
          bytes.push(unknownChar);
        }
      }
    }
    return bytes;
  };
};
var QRMode = {
  MODE_NUMBER: 1 << 0,
  MODE_ALPHA_NUM: 1 << 1,
  MODE_8BIT_BYTE: 1 << 2,
  MODE_KANJI: 1 << 3
};
var QRErrorCorrectionLevel = {
  L: 1,
  M: 0,
  Q: 3,
  H: 2
};
var QRMaskPattern = {
  PATTERN000: 0,
  PATTERN001: 1,
  PATTERN010: 2,
  PATTERN011: 3,
  PATTERN100: 4,
  PATTERN101: 5,
  PATTERN110: 6,
  PATTERN111: 7
};
var QRUtil = function() {
  const PATTERN_POSITION_TABLE = [
    [],
    [6, 18],
    [6, 22],
    [6, 26],
    [6, 30],
    [6, 34],
    [6, 22, 38],
    [6, 24, 42],
    [6, 26, 46],
    [6, 28, 50],
    [6, 30, 54],
    [6, 32, 58],
    [6, 34, 62],
    [6, 26, 46, 66],
    [6, 26, 48, 70],
    [6, 26, 50, 74],
    [6, 30, 54, 78],
    [6, 30, 56, 82],
    [6, 30, 58, 86],
    [6, 34, 62, 90],
    [6, 28, 50, 72, 94],
    [6, 26, 50, 74, 98],
    [6, 30, 54, 78, 102],
    [6, 28, 54, 80, 106],
    [6, 32, 58, 84, 110],
    [6, 30, 58, 86, 114],
    [6, 34, 62, 90, 118],
    [6, 26, 50, 74, 98, 122],
    [6, 30, 54, 78, 102, 126],
    [6, 26, 52, 78, 104, 130],
    [6, 30, 56, 82, 108, 134],
    [6, 34, 60, 86, 112, 138],
    [6, 30, 58, 86, 114, 142],
    [6, 34, 62, 90, 118, 146],
    [6, 30, 54, 78, 102, 126, 150],
    [6, 24, 50, 76, 102, 128, 154],
    [6, 28, 54, 80, 106, 132, 158],
    [6, 32, 58, 84, 110, 136, 162],
    [6, 26, 54, 82, 110, 138, 166],
    [6, 30, 58, 86, 114, 142, 170]
  ];
  const G15 = 1 << 10 | 1 << 8 | 1 << 5 | 1 << 4 | 1 << 2 | 1 << 1 | 1 << 0;
  const G18 = 1 << 12 | 1 << 11 | 1 << 10 | 1 << 9 | 1 << 8 | 1 << 5 | 1 << 2 | 1 << 0;
  const G15_MASK = 1 << 14 | 1 << 12 | 1 << 10 | 1 << 4 | 1 << 1;
  const _this = {};
  const getBCHDigit = function(data) {
    let digit = 0;
    while (data != 0) {
      digit += 1;
      data >>>= 1;
    }
    return digit;
  };
  _this.getBCHTypeInfo = function(data) {
    let d = data << 10;
    while (getBCHDigit(d) - getBCHDigit(G15) >= 0) {
      d ^= G15 << getBCHDigit(d) - getBCHDigit(G15);
    }
    return (data << 10 | d) ^ G15_MASK;
  };
  _this.getBCHTypeNumber = function(data) {
    let d = data << 12;
    while (getBCHDigit(d) - getBCHDigit(G18) >= 0) {
      d ^= G18 << getBCHDigit(d) - getBCHDigit(G18);
    }
    return data << 12 | d;
  };
  _this.getPatternPosition = function(typeNumber) {
    return PATTERN_POSITION_TABLE[typeNumber - 1];
  };
  _this.getMaskFunction = function(maskPattern) {
    switch (maskPattern) {
      case QRMaskPattern.PATTERN000:
        return function(i2, j) {
          return (i2 + j) % 2 == 0;
        };
      case QRMaskPattern.PATTERN001:
        return function(i2, j) {
          return i2 % 2 == 0;
        };
      case QRMaskPattern.PATTERN010:
        return function(i2, j) {
          return j % 3 == 0;
        };
      case QRMaskPattern.PATTERN011:
        return function(i2, j) {
          return (i2 + j) % 3 == 0;
        };
      case QRMaskPattern.PATTERN100:
        return function(i2, j) {
          return (Math.floor(i2 / 2) + Math.floor(j / 3)) % 2 == 0;
        };
      case QRMaskPattern.PATTERN101:
        return function(i2, j) {
          return i2 * j % 2 + i2 * j % 3 == 0;
        };
      case QRMaskPattern.PATTERN110:
        return function(i2, j) {
          return (i2 * j % 2 + i2 * j % 3) % 2 == 0;
        };
      case QRMaskPattern.PATTERN111:
        return function(i2, j) {
          return (i2 * j % 3 + (i2 + j) % 2) % 2 == 0;
        };
      default:
        throw "bad maskPattern:" + maskPattern;
    }
  };
  _this.getErrorCorrectPolynomial = function(errorCorrectLength) {
    let a = qrPolynomial([1], 0);
    for (let i2 = 0; i2 < errorCorrectLength; i2 += 1) {
      a = a.multiply(qrPolynomial([1, QRMath.gexp(i2)], 0));
    }
    return a;
  };
  _this.getLengthInBits = function(mode, type) {
    if (1 <= type && type < 10) {
      switch (mode) {
        case QRMode.MODE_NUMBER:
          return 10;
        case QRMode.MODE_ALPHA_NUM:
          return 9;
        case QRMode.MODE_8BIT_BYTE:
          return 8;
        case QRMode.MODE_KANJI:
          return 8;
        default:
          throw "mode:" + mode;
      }
    } else if (type < 27) {
      switch (mode) {
        case QRMode.MODE_NUMBER:
          return 12;
        case QRMode.MODE_ALPHA_NUM:
          return 11;
        case QRMode.MODE_8BIT_BYTE:
          return 16;
        case QRMode.MODE_KANJI:
          return 10;
        default:
          throw "mode:" + mode;
      }
    } else if (type < 41) {
      switch (mode) {
        case QRMode.MODE_NUMBER:
          return 14;
        case QRMode.MODE_ALPHA_NUM:
          return 13;
        case QRMode.MODE_8BIT_BYTE:
          return 16;
        case QRMode.MODE_KANJI:
          return 12;
        default:
          throw "mode:" + mode;
      }
    } else {
      throw "type:" + type;
    }
  };
  _this.getLostPoint = function(qrcode2) {
    const moduleCount = qrcode2.getModuleCount();
    let lostPoint = 0;
    for (let row = 0; row < moduleCount; row += 1) {
      for (let col = 0; col < moduleCount; col += 1) {
        let sameCount = 0;
        const dark = qrcode2.isDark(row, col);
        for (let r = -1; r <= 1; r += 1) {
          if (row + r < 0 || moduleCount <= row + r) {
            continue;
          }
          for (let c = -1; c <= 1; c += 1) {
            if (col + c < 0 || moduleCount <= col + c) {
              continue;
            }
            if (r == 0 && c == 0) {
              continue;
            }
            if (dark == qrcode2.isDark(row + r, col + c)) {
              sameCount += 1;
            }
          }
        }
        if (sameCount > 5) {
          lostPoint += 3 + sameCount - 5;
        }
      }
    }
    ;
    for (let row = 0; row < moduleCount - 1; row += 1) {
      for (let col = 0; col < moduleCount - 1; col += 1) {
        let count = 0;
        if (qrcode2.isDark(row, col)) count += 1;
        if (qrcode2.isDark(row + 1, col)) count += 1;
        if (qrcode2.isDark(row, col + 1)) count += 1;
        if (qrcode2.isDark(row + 1, col + 1)) count += 1;
        if (count == 0 || count == 4) {
          lostPoint += 3;
        }
      }
    }
    for (let row = 0; row < moduleCount; row += 1) {
      for (let col = 0; col < moduleCount - 6; col += 1) {
        if (qrcode2.isDark(row, col) && !qrcode2.isDark(row, col + 1) && qrcode2.isDark(row, col + 2) && qrcode2.isDark(row, col + 3) && qrcode2.isDark(row, col + 4) && !qrcode2.isDark(row, col + 5) && qrcode2.isDark(row, col + 6)) {
          lostPoint += 40;
        }
      }
    }
    for (let col = 0; col < moduleCount; col += 1) {
      for (let row = 0; row < moduleCount - 6; row += 1) {
        if (qrcode2.isDark(row, col) && !qrcode2.isDark(row + 1, col) && qrcode2.isDark(row + 2, col) && qrcode2.isDark(row + 3, col) && qrcode2.isDark(row + 4, col) && !qrcode2.isDark(row + 5, col) && qrcode2.isDark(row + 6, col)) {
          lostPoint += 40;
        }
      }
    }
    let darkCount = 0;
    for (let col = 0; col < moduleCount; col += 1) {
      for (let row = 0; row < moduleCount; row += 1) {
        if (qrcode2.isDark(row, col)) {
          darkCount += 1;
        }
      }
    }
    const ratio = Math.abs(100 * darkCount / moduleCount / moduleCount - 50) / 5;
    lostPoint += ratio * 10;
    return lostPoint;
  };
  return _this;
}();
var QRMath = function() {
  const EXP_TABLE = new Array(256);
  const LOG_TABLE = new Array(256);
  for (let i2 = 0; i2 < 8; i2 += 1) {
    EXP_TABLE[i2] = 1 << i2;
  }
  for (let i2 = 8; i2 < 256; i2 += 1) {
    EXP_TABLE[i2] = EXP_TABLE[i2 - 4] ^ EXP_TABLE[i2 - 5] ^ EXP_TABLE[i2 - 6] ^ EXP_TABLE[i2 - 8];
  }
  for (let i2 = 0; i2 < 255; i2 += 1) {
    LOG_TABLE[EXP_TABLE[i2]] = i2;
  }
  const _this = {};
  _this.glog = function(n) {
    if (n < 1) {
      throw "glog(" + n + ")";
    }
    return LOG_TABLE[n];
  };
  _this.gexp = function(n) {
    while (n < 0) {
      n += 255;
    }
    while (n >= 256) {
      n -= 255;
    }
    return EXP_TABLE[n];
  };
  return _this;
}();
var qrPolynomial = function(num3, shift) {
  if (typeof num3.length == "undefined") {
    throw num3.length + "/" + shift;
  }
  const _num = function() {
    let offset = 0;
    while (offset < num3.length && num3[offset] == 0) {
      offset += 1;
    }
    const _num2 = new Array(num3.length - offset + shift);
    for (let i2 = 0; i2 < num3.length - offset; i2 += 1) {
      _num2[i2] = num3[i2 + offset];
    }
    return _num2;
  }();
  const _this = {};
  _this.getAt = function(index) {
    return _num[index];
  };
  _this.getLength = function() {
    return _num.length;
  };
  _this.multiply = function(e) {
    const num4 = new Array(_this.getLength() + e.getLength() - 1);
    for (let i2 = 0; i2 < _this.getLength(); i2 += 1) {
      for (let j = 0; j < e.getLength(); j += 1) {
        num4[i2 + j] ^= QRMath.gexp(QRMath.glog(_this.getAt(i2)) + QRMath.glog(e.getAt(j)));
      }
    }
    return qrPolynomial(num4, 0);
  };
  _this.mod = function(e) {
    if (_this.getLength() - e.getLength() < 0) {
      return _this;
    }
    const ratio = QRMath.glog(_this.getAt(0)) - QRMath.glog(e.getAt(0));
    const num4 = new Array(_this.getLength());
    for (let i2 = 0; i2 < _this.getLength(); i2 += 1) {
      num4[i2] = _this.getAt(i2);
    }
    for (let i2 = 0; i2 < e.getLength(); i2 += 1) {
      num4[i2] ^= QRMath.gexp(QRMath.glog(e.getAt(i2)) + ratio);
    }
    return qrPolynomial(num4, 0).mod(e);
  };
  return _this;
};
var QRRSBlock = function() {
  const RS_BLOCK_TABLE = [
    // L
    // M
    // Q
    // H
    // 1
    [1, 26, 19],
    [1, 26, 16],
    [1, 26, 13],
    [1, 26, 9],
    // 2
    [1, 44, 34],
    [1, 44, 28],
    [1, 44, 22],
    [1, 44, 16],
    // 3
    [1, 70, 55],
    [1, 70, 44],
    [2, 35, 17],
    [2, 35, 13],
    // 4
    [1, 100, 80],
    [2, 50, 32],
    [2, 50, 24],
    [4, 25, 9],
    // 5
    [1, 134, 108],
    [2, 67, 43],
    [2, 33, 15, 2, 34, 16],
    [2, 33, 11, 2, 34, 12],
    // 6
    [2, 86, 68],
    [4, 43, 27],
    [4, 43, 19],
    [4, 43, 15],
    // 7
    [2, 98, 78],
    [4, 49, 31],
    [2, 32, 14, 4, 33, 15],
    [4, 39, 13, 1, 40, 14],
    // 8
    [2, 121, 97],
    [2, 60, 38, 2, 61, 39],
    [4, 40, 18, 2, 41, 19],
    [4, 40, 14, 2, 41, 15],
    // 9
    [2, 146, 116],
    [3, 58, 36, 2, 59, 37],
    [4, 36, 16, 4, 37, 17],
    [4, 36, 12, 4, 37, 13],
    // 10
    [2, 86, 68, 2, 87, 69],
    [4, 69, 43, 1, 70, 44],
    [6, 43, 19, 2, 44, 20],
    [6, 43, 15, 2, 44, 16],
    // 11
    [4, 101, 81],
    [1, 80, 50, 4, 81, 51],
    [4, 50, 22, 4, 51, 23],
    [3, 36, 12, 8, 37, 13],
    // 12
    [2, 116, 92, 2, 117, 93],
    [6, 58, 36, 2, 59, 37],
    [4, 46, 20, 6, 47, 21],
    [7, 42, 14, 4, 43, 15],
    // 13
    [4, 133, 107],
    [8, 59, 37, 1, 60, 38],
    [8, 44, 20, 4, 45, 21],
    [12, 33, 11, 4, 34, 12],
    // 14
    [3, 145, 115, 1, 146, 116],
    [4, 64, 40, 5, 65, 41],
    [11, 36, 16, 5, 37, 17],
    [11, 36, 12, 5, 37, 13],
    // 15
    [5, 109, 87, 1, 110, 88],
    [5, 65, 41, 5, 66, 42],
    [5, 54, 24, 7, 55, 25],
    [11, 36, 12, 7, 37, 13],
    // 16
    [5, 122, 98, 1, 123, 99],
    [7, 73, 45, 3, 74, 46],
    [15, 43, 19, 2, 44, 20],
    [3, 45, 15, 13, 46, 16],
    // 17
    [1, 135, 107, 5, 136, 108],
    [10, 74, 46, 1, 75, 47],
    [1, 50, 22, 15, 51, 23],
    [2, 42, 14, 17, 43, 15],
    // 18
    [5, 150, 120, 1, 151, 121],
    [9, 69, 43, 4, 70, 44],
    [17, 50, 22, 1, 51, 23],
    [2, 42, 14, 19, 43, 15],
    // 19
    [3, 141, 113, 4, 142, 114],
    [3, 70, 44, 11, 71, 45],
    [17, 47, 21, 4, 48, 22],
    [9, 39, 13, 16, 40, 14],
    // 20
    [3, 135, 107, 5, 136, 108],
    [3, 67, 41, 13, 68, 42],
    [15, 54, 24, 5, 55, 25],
    [15, 43, 15, 10, 44, 16],
    // 21
    [4, 144, 116, 4, 145, 117],
    [17, 68, 42],
    [17, 50, 22, 6, 51, 23],
    [19, 46, 16, 6, 47, 17],
    // 22
    [2, 139, 111, 7, 140, 112],
    [17, 74, 46],
    [7, 54, 24, 16, 55, 25],
    [34, 37, 13],
    // 23
    [4, 151, 121, 5, 152, 122],
    [4, 75, 47, 14, 76, 48],
    [11, 54, 24, 14, 55, 25],
    [16, 45, 15, 14, 46, 16],
    // 24
    [6, 147, 117, 4, 148, 118],
    [6, 73, 45, 14, 74, 46],
    [11, 54, 24, 16, 55, 25],
    [30, 46, 16, 2, 47, 17],
    // 25
    [8, 132, 106, 4, 133, 107],
    [8, 75, 47, 13, 76, 48],
    [7, 54, 24, 22, 55, 25],
    [22, 45, 15, 13, 46, 16],
    // 26
    [10, 142, 114, 2, 143, 115],
    [19, 74, 46, 4, 75, 47],
    [28, 50, 22, 6, 51, 23],
    [33, 46, 16, 4, 47, 17],
    // 27
    [8, 152, 122, 4, 153, 123],
    [22, 73, 45, 3, 74, 46],
    [8, 53, 23, 26, 54, 24],
    [12, 45, 15, 28, 46, 16],
    // 28
    [3, 147, 117, 10, 148, 118],
    [3, 73, 45, 23, 74, 46],
    [4, 54, 24, 31, 55, 25],
    [11, 45, 15, 31, 46, 16],
    // 29
    [7, 146, 116, 7, 147, 117],
    [21, 73, 45, 7, 74, 46],
    [1, 53, 23, 37, 54, 24],
    [19, 45, 15, 26, 46, 16],
    // 30
    [5, 145, 115, 10, 146, 116],
    [19, 75, 47, 10, 76, 48],
    [15, 54, 24, 25, 55, 25],
    [23, 45, 15, 25, 46, 16],
    // 31
    [13, 145, 115, 3, 146, 116],
    [2, 74, 46, 29, 75, 47],
    [42, 54, 24, 1, 55, 25],
    [23, 45, 15, 28, 46, 16],
    // 32
    [17, 145, 115],
    [10, 74, 46, 23, 75, 47],
    [10, 54, 24, 35, 55, 25],
    [19, 45, 15, 35, 46, 16],
    // 33
    [17, 145, 115, 1, 146, 116],
    [14, 74, 46, 21, 75, 47],
    [29, 54, 24, 19, 55, 25],
    [11, 45, 15, 46, 46, 16],
    // 34
    [13, 145, 115, 6, 146, 116],
    [14, 74, 46, 23, 75, 47],
    [44, 54, 24, 7, 55, 25],
    [59, 46, 16, 1, 47, 17],
    // 35
    [12, 151, 121, 7, 152, 122],
    [12, 75, 47, 26, 76, 48],
    [39, 54, 24, 14, 55, 25],
    [22, 45, 15, 41, 46, 16],
    // 36
    [6, 151, 121, 14, 152, 122],
    [6, 75, 47, 34, 76, 48],
    [46, 54, 24, 10, 55, 25],
    [2, 45, 15, 64, 46, 16],
    // 37
    [17, 152, 122, 4, 153, 123],
    [29, 74, 46, 14, 75, 47],
    [49, 54, 24, 10, 55, 25],
    [24, 45, 15, 46, 46, 16],
    // 38
    [4, 152, 122, 18, 153, 123],
    [13, 74, 46, 32, 75, 47],
    [48, 54, 24, 14, 55, 25],
    [42, 45, 15, 32, 46, 16],
    // 39
    [20, 147, 117, 4, 148, 118],
    [40, 75, 47, 7, 76, 48],
    [43, 54, 24, 22, 55, 25],
    [10, 45, 15, 67, 46, 16],
    // 40
    [19, 148, 118, 6, 149, 119],
    [18, 75, 47, 31, 76, 48],
    [34, 54, 24, 34, 55, 25],
    [20, 45, 15, 61, 46, 16]
  ];
  const qrRSBlock = function(totalCount, dataCount) {
    const _this2 = {};
    _this2.totalCount = totalCount;
    _this2.dataCount = dataCount;
    return _this2;
  };
  const _this = {};
  const getRsBlockTable = function(typeNumber, errorCorrectionLevel) {
    switch (errorCorrectionLevel) {
      case QRErrorCorrectionLevel.L:
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 0];
      case QRErrorCorrectionLevel.M:
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 1];
      case QRErrorCorrectionLevel.Q:
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 2];
      case QRErrorCorrectionLevel.H:
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 3];
      default:
        return void 0;
    }
  };
  _this.getRSBlocks = function(typeNumber, errorCorrectionLevel) {
    const rsBlock = getRsBlockTable(typeNumber, errorCorrectionLevel);
    if (typeof rsBlock == "undefined") {
      throw "bad rs block @ typeNumber:" + typeNumber + "/errorCorrectionLevel:" + errorCorrectionLevel;
    }
    const length = rsBlock.length / 3;
    const list = [];
    for (let i2 = 0; i2 < length; i2 += 1) {
      const count = rsBlock[i2 * 3 + 0];
      const totalCount = rsBlock[i2 * 3 + 1];
      const dataCount = rsBlock[i2 * 3 + 2];
      for (let j = 0; j < count; j += 1) {
        list.push(qrRSBlock(totalCount, dataCount));
      }
    }
    return list;
  };
  return _this;
}();
var qrBitBuffer = function() {
  const _buffer = [];
  let _length = 0;
  const _this = {};
  _this.getBuffer = function() {
    return _buffer;
  };
  _this.getAt = function(index) {
    const bufIndex = Math.floor(index / 8);
    return (_buffer[bufIndex] >>> 7 - index % 8 & 1) == 1;
  };
  _this.put = function(num3, length) {
    for (let i2 = 0; i2 < length; i2 += 1) {
      _this.putBit((num3 >>> length - i2 - 1 & 1) == 1);
    }
  };
  _this.getLengthInBits = function() {
    return _length;
  };
  _this.putBit = function(bit) {
    const bufIndex = Math.floor(_length / 8);
    if (_buffer.length <= bufIndex) {
      _buffer.push(0);
    }
    if (bit) {
      _buffer[bufIndex] |= 128 >>> _length % 8;
    }
    _length += 1;
  };
  return _this;
};
var qrNumber = function(data) {
  const _mode = QRMode.MODE_NUMBER;
  const _data = data;
  const _this = {};
  _this.getMode = function() {
    return _mode;
  };
  _this.getLength = function(buffer) {
    return _data.length;
  };
  _this.write = function(buffer) {
    const data2 = _data;
    let i2 = 0;
    while (i2 + 2 < data2.length) {
      buffer.put(strToNum(data2.substring(i2, i2 + 3)), 10);
      i2 += 3;
    }
    if (i2 < data2.length) {
      if (data2.length - i2 == 1) {
        buffer.put(strToNum(data2.substring(i2, i2 + 1)), 4);
      } else if (data2.length - i2 == 2) {
        buffer.put(strToNum(data2.substring(i2, i2 + 2)), 7);
      }
    }
  };
  const strToNum = function(s) {
    let num3 = 0;
    for (let i2 = 0; i2 < s.length; i2 += 1) {
      num3 = num3 * 10 + chatToNum(s.charAt(i2));
    }
    return num3;
  };
  const chatToNum = function(c) {
    if ("0" <= c && c <= "9") {
      return c.charCodeAt(0) - "0".charCodeAt(0);
    }
    throw "illegal char :" + c;
  };
  return _this;
};
var qrAlphaNum = function(data) {
  const _mode = QRMode.MODE_ALPHA_NUM;
  const _data = data;
  const _this = {};
  _this.getMode = function() {
    return _mode;
  };
  _this.getLength = function(buffer) {
    return _data.length;
  };
  _this.write = function(buffer) {
    const s = _data;
    let i2 = 0;
    while (i2 + 1 < s.length) {
      buffer.put(
        getCode(s.charAt(i2)) * 45 + getCode(s.charAt(i2 + 1)),
        11
      );
      i2 += 2;
    }
    if (i2 < s.length) {
      buffer.put(getCode(s.charAt(i2)), 6);
    }
  };
  const getCode = function(c) {
    if ("0" <= c && c <= "9") {
      return c.charCodeAt(0) - "0".charCodeAt(0);
    } else if ("A" <= c && c <= "Z") {
      return c.charCodeAt(0) - "A".charCodeAt(0) + 10;
    } else {
      switch (c) {
        case " ":
          return 36;
        case "$":
          return 37;
        case "%":
          return 38;
        case "*":
          return 39;
        case "+":
          return 40;
        case "-":
          return 41;
        case ".":
          return 42;
        case "/":
          return 43;
        case ":":
          return 44;
        default:
          throw "illegal char :" + c;
      }
    }
  };
  return _this;
};
var qr8BitByte = function(data) {
  const _mode = QRMode.MODE_8BIT_BYTE;
  const _data = data;
  const _bytes = qrcode.stringToBytes(data);
  const _this = {};
  _this.getMode = function() {
    return _mode;
  };
  _this.getLength = function(buffer) {
    return _bytes.length;
  };
  _this.write = function(buffer) {
    for (let i2 = 0; i2 < _bytes.length; i2 += 1) {
      buffer.put(_bytes[i2], 8);
    }
  };
  return _this;
};
var qrKanji = function(data) {
  const _mode = QRMode.MODE_KANJI;
  const _data = data;
  const stringToBytes2 = qrcode.stringToBytes;
  !function(c, code) {
    const test = stringToBytes2(c);
    if (test.length != 2 || (test[0] << 8 | test[1]) != code) {
      throw "sjis not supported.";
    }
  }("友", 38726);
  const _bytes = stringToBytes2(data);
  const _this = {};
  _this.getMode = function() {
    return _mode;
  };
  _this.getLength = function(buffer) {
    return ~~(_bytes.length / 2);
  };
  _this.write = function(buffer) {
    const data2 = _bytes;
    let i2 = 0;
    while (i2 + 1 < data2.length) {
      let c = (255 & data2[i2]) << 8 | 255 & data2[i2 + 1];
      if (33088 <= c && c <= 40956) {
        c -= 33088;
      } else if (57408 <= c && c <= 60351) {
        c -= 49472;
      } else {
        throw "illegal char at " + (i2 + 1) + "/" + c;
      }
      c = (c >>> 8 & 255) * 192 + (c & 255);
      buffer.put(c, 13);
      i2 += 2;
    }
    if (i2 < data2.length) {
      throw "illegal char at " + (i2 + 1);
    }
  };
  return _this;
};
var byteArrayOutputStream = function() {
  const _bytes = [];
  const _this = {};
  _this.writeByte = function(b) {
    _bytes.push(b & 255);
  };
  _this.writeShort = function(i2) {
    _this.writeByte(i2);
    _this.writeByte(i2 >>> 8);
  };
  _this.writeBytes = function(b, off, len) {
    off = off || 0;
    len = len || b.length;
    for (let i2 = 0; i2 < len; i2 += 1) {
      _this.writeByte(b[i2 + off]);
    }
  };
  _this.writeString = function(s) {
    for (let i2 = 0; i2 < s.length; i2 += 1) {
      _this.writeByte(s.charCodeAt(i2));
    }
  };
  _this.toByteArray = function() {
    return _bytes;
  };
  _this.toString = function() {
    let s = "";
    s += "[";
    for (let i2 = 0; i2 < _bytes.length; i2 += 1) {
      if (i2 > 0) {
        s += ",";
      }
      s += _bytes[i2];
    }
    s += "]";
    return s;
  };
  return _this;
};
var base64EncodeOutputStream = function() {
  let _buffer = 0;
  let _buflen = 0;
  let _length = 0;
  let _base64 = "";
  const _this = {};
  const writeEncoded = function(b) {
    _base64 += String.fromCharCode(encode(b & 63));
  };
  const encode = function(n) {
    if (n < 0) {
      throw "n:" + n;
    } else if (n < 26) {
      return 65 + n;
    } else if (n < 52) {
      return 97 + (n - 26);
    } else if (n < 62) {
      return 48 + (n - 52);
    } else if (n == 62) {
      return 43;
    } else if (n == 63) {
      return 47;
    } else {
      throw "n:" + n;
    }
  };
  _this.writeByte = function(n) {
    _buffer = _buffer << 8 | n & 255;
    _buflen += 8;
    _length += 1;
    while (_buflen >= 6) {
      writeEncoded(_buffer >>> _buflen - 6);
      _buflen -= 6;
    }
  };
  _this.flush = function() {
    if (_buflen > 0) {
      writeEncoded(_buffer << 6 - _buflen);
      _buffer = 0;
      _buflen = 0;
    }
    if (_length % 3 != 0) {
      const padlen = 3 - _length % 3;
      for (let i2 = 0; i2 < padlen; i2 += 1) {
        _base64 += "=";
      }
    }
  };
  _this.toString = function() {
    return _base64;
  };
  return _this;
};
var base64DecodeInputStream = function(str) {
  const _str = str;
  let _pos = 0;
  let _buffer = 0;
  let _buflen = 0;
  const _this = {};
  _this.read = function() {
    while (_buflen < 8) {
      if (_pos >= _str.length) {
        if (_buflen == 0) {
          return -1;
        }
        throw "unexpected end of file./" + _buflen;
      }
      const c = _str.charAt(_pos);
      _pos += 1;
      if (c == "=") {
        _buflen = 0;
        return -1;
      } else if (c.match(/^\s$/)) {
        continue;
      }
      _buffer = _buffer << 6 | decode(c.charCodeAt(0));
      _buflen += 6;
    }
    const n = _buffer >>> _buflen - 8 & 255;
    _buflen -= 8;
    return n;
  };
  const decode = function(c) {
    if (65 <= c && c <= 90) {
      return c - 65;
    } else if (97 <= c && c <= 122) {
      return c - 97 + 26;
    } else if (48 <= c && c <= 57) {
      return c - 48 + 52;
    } else if (c == 43) {
      return 62;
    } else if (c == 47) {
      return 63;
    } else {
      throw "c:" + c;
    }
  };
  return _this;
};
var gifImage = function(width, height) {
  const _width = width;
  const _height = height;
  const _data = new Array(width * height);
  const _this = {};
  _this.setPixel = function(x, y, pixel) {
    _data[y * _width + x] = pixel;
  };
  _this.write = function(out) {
    out.writeString("GIF87a");
    out.writeShort(_width);
    out.writeShort(_height);
    out.writeByte(128);
    out.writeByte(0);
    out.writeByte(0);
    out.writeByte(0);
    out.writeByte(0);
    out.writeByte(0);
    out.writeByte(255);
    out.writeByte(255);
    out.writeByte(255);
    out.writeString(",");
    out.writeShort(0);
    out.writeShort(0);
    out.writeShort(_width);
    out.writeShort(_height);
    out.writeByte(0);
    const lzwMinCodeSize = 2;
    const raster2 = getLZWRaster(lzwMinCodeSize);
    out.writeByte(lzwMinCodeSize);
    let offset = 0;
    while (raster2.length - offset > 255) {
      out.writeByte(255);
      out.writeBytes(raster2, offset, 255);
      offset += 255;
    }
    out.writeByte(raster2.length - offset);
    out.writeBytes(raster2, offset, raster2.length - offset);
    out.writeByte(0);
    out.writeString(";");
  };
  const bitOutputStream = function(out) {
    const _out = out;
    let _bitLength = 0;
    let _bitBuffer = 0;
    const _this2 = {};
    _this2.write = function(data, length) {
      if (data >>> length != 0) {
        throw "length over";
      }
      while (_bitLength + length >= 8) {
        _out.writeByte(255 & (data << _bitLength | _bitBuffer));
        length -= 8 - _bitLength;
        data >>>= 8 - _bitLength;
        _bitBuffer = 0;
        _bitLength = 0;
      }
      _bitBuffer = data << _bitLength | _bitBuffer;
      _bitLength = _bitLength + length;
    };
    _this2.flush = function() {
      if (_bitLength > 0) {
        _out.writeByte(_bitBuffer);
      }
    };
    return _this2;
  };
  const getLZWRaster = function(lzwMinCodeSize) {
    const clearCode = 1 << lzwMinCodeSize;
    const endCode = (1 << lzwMinCodeSize) + 1;
    let bitLength = lzwMinCodeSize + 1;
    const table = lzwTable();
    for (let i2 = 0; i2 < clearCode; i2 += 1) {
      table.add(String.fromCharCode(i2));
    }
    table.add(String.fromCharCode(clearCode));
    table.add(String.fromCharCode(endCode));
    const byteOut = byteArrayOutputStream();
    const bitOut = bitOutputStream(byteOut);
    bitOut.write(clearCode, bitLength);
    let dataIndex = 0;
    let s = String.fromCharCode(_data[dataIndex]);
    dataIndex += 1;
    while (dataIndex < _data.length) {
      const c = String.fromCharCode(_data[dataIndex]);
      dataIndex += 1;
      if (table.contains(s + c)) {
        s = s + c;
      } else {
        bitOut.write(table.indexOf(s), bitLength);
        if (table.size() < 4095) {
          if (table.size() == 1 << bitLength) {
            bitLength += 1;
          }
          table.add(s + c);
        }
        s = c;
      }
    }
    bitOut.write(table.indexOf(s), bitLength);
    bitOut.write(endCode, bitLength);
    bitOut.flush();
    return byteOut.toByteArray();
  };
  const lzwTable = function() {
    const _map = {};
    let _size = 0;
    const _this2 = {};
    _this2.add = function(key3) {
      if (_this2.contains(key3)) {
        throw "dup key:" + key3;
      }
      _map[key3] = _size;
      _size += 1;
    };
    _this2.size = function() {
      return _size;
    };
    _this2.indexOf = function(key3) {
      return _map[key3];
    };
    _this2.contains = function(key3) {
      return typeof _map[key3] != "undefined";
    };
    return _this2;
  };
  return _this;
};
var createDataURL = function(width, height, getPixel) {
  const gif = gifImage(width, height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      gif.setPixel(x, y, getPixel(x, y));
    }
  }
  const b = byteArrayOutputStream();
  gif.write(b);
  const base64 = base64EncodeOutputStream();
  const bytes = b.toByteArray();
  for (let i2 = 0; i2 < bytes.length; i2 += 1) {
    base64.writeByte(bytes[i2]);
  }
  base64.flush();
  return "data:image/gif;base64," + base64;
};
var qrcode_default = qrcode;
var stringToBytes = qrcode.stringToBytes;

// js/qr.js
init_util();
function qrSVG(text) {
  const q = qrcode_default(0, "M");
  q.addData(text, "Byte");
  q.make();
  return q.createSvgTag({ cellSize: 6, margin: 4, scalable: true });
}
function showQR(title, text, hint = "", buttons) {
  return sheet({ title, body: `<div class="qr-box">${qrSVG(text)}</div>${hint ? `<div class="hint">${hint}</div>` : ""}`, buttons });
}
var libP2 = null;
var lib4 = () => libP2 || (libP2 = new Promise((res, rej) => {
  if (window.jsQR) return res(window.jsQR);
  const s = document.createElement("script");
  s.src = "vendor/qr/jsQR.js";
  s.onload = () => res(window.jsQR);
  s.onerror = (e) => {
    libP2 = null;
    rej(e);
  };
  document.head.append(s);
}));
function scanQR(title = "QR-Code scannen", match = () => true) {
  return new Promise(async (resolve) => {
    let stream = null, done2 = false, raf = 0;
    const sh = sheet({
      title,
      body: `<div class="qr-scan"><video playsinline muted autoplay></video><div class="qr-frame"></div></div><div class="hint">Den QR-Code vom anderen Gerät in den Rahmen halten.</div>`,
      buttons: [{ label: "Abbrechen", onClick: () => finish2(null) }]
    });
    const finish2 = (v) => {
      if (done2) return;
      done2 = true;
      cancelAnimationFrame(raf);
      stream == null ? void 0 : stream.getTracks().forEach((t) => t.stop());
      sh.close();
      resolve(v);
    };
    sh.onClose = () => finish2(null);
    try {
      const [jsQR, s] = await Promise.all([lib4(), navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1280 } }, audio: false })]);
      stream = s;
      if (done2) return finish2(null);
      const v = sh.el.querySelector("video");
      v.srcObject = s;
      await v.play().catch(() => {
      });
      const c = document.createElement("canvas"), ctx3 = c.getContext("2d", { willReadFrequently: true });
      const tick3 = () => {
        if (done2) return;
        if (v.readyState >= 2 && v.videoWidth) {
          const k = Math.min(1, 800 / Math.max(v.videoWidth, v.videoHeight));
          c.width = Math.round(v.videoWidth * k);
          c.height = Math.round(v.videoHeight * k);
          ctx3.drawImage(v, 0, 0, c.width, c.height);
          const r = jsQR(ctx3.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: "dontInvert" });
          if (r == null ? void 0 : r.data) {
            if (match(r.data)) return finish2(r.data);
            toast("Das ist nicht der passende QR-Code", 2500);
          }
        }
        raf = requestAnimationFrame(tick3);
      };
      tick3();
    } catch (err) {
      toast((err == null ? void 0 : err.name) === "NotAllowedError" ? "Kamerazugriff nicht erlaubt – bitte in den Einstellungen erlauben" : "Kamera nicht verfügbar", 5e3);
      finish2(null);
    }
  });
}

// js/fe2.js
init_state();
init_util();

// js/fe2conf.js
init_state();
var FIELDS = [
  ["stichwort", "Stichwort", "stichwort, keyword, kw"],
  ["schlagwort", "Schlagwort / Meldebild", "schlagwort, abek, keyword_description, keyword_misc, meldebild, beschreibung"],
  ["strasse", "Straße", "strasse, straße, street, str"],
  ["hausnr", "Hausnummer", "hausnr, hausnummer, house, housenumber, hnr"],
  ["plz", "Postleitzahl", "plz, postalcode, zip"],
  ["ort", "Ort", "ort, city, gemeinde, stadt"],
  ["ortsteil", "Ortsteil", "ortsteil, district, city_abbr"],
  ["objekt", "Objekt", "objekt, building, object, objektname"],
  ["lat", "Breitengrad (Lat)", "lat, latitude, breite"],
  ["lng", "Längengrad (Lng)", "lng, lon, long, longitude, laenge"],
  ["x", "Rechtswert / Ostwert (GK/UTM)", "x, rw, rechtswert, ostwert, east"],
  ["y", "Hochwert / Nordwert (GK/UTM)", "y, hw, hochwert, nordwert, north"],
  ["einsatzmittel", "Alarmierte Einsatzmittel", "einsatzmittel, units, fahrzeuge, vehicles"],
  ["nr", "Einsatznummer", "nr, einsatznummer, einsatznr, alarmnr, external_id"],
  ["prio", "Priorität", "prio, priority, prioritaet"],
  ["mitteiler", "Mitteiler (freiwillig)", "mitteiler, caller, meldender"],
  ["bemerkung", "Bemerkung (freiwillig)", "bemerkung, message, info, comment"],
  ["text", "Kompletter Alarmtext (wird wie ein Fax gelesen)", "text, alarmtext, fax, faxtext"],
  // Statusmeldungen und nachgebuchte Fahrzeuge (eigene Adressen bzw. Bausteine in FE2)
  ["art", "Meldungsart (alarm / status / fahrzeug)", "art, typ, type, event"],
  ["fz", "Fahrzeug (Funkrufname) bei Status / Nachbuchung", "fahrzeug, fz, vehicle, unit, einheit"],
  ["status", "FMS-Status (Ziffer)", "status, fms, state"]
];
var names = (c, f) => {
  var _a7, _b2;
  return String((_b2 = (_a7 = c == null ? void 0 : c.map) == null ? void 0 : _a7[f]) != null ? _b2 : FIELDS.find((x) => x[0] === f)[2]).split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
};
var EC = { name: "ECDH", namedCurve: "P-256" };
async function readCfg(sb4) {
  const { data, error } = await sb4.rpc("lk_fe2_get", { p_unit: prefs.unit.id });
  if (error) throw error;
  return data ? open(data).catch(() => null) : null;
}

// js/faxocr.js
var norm2 = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/[^A-Z]/g, "");
function sim(a, b) {
  if (!a || !b) return 0;
  const m = a.length, n = b.length, d = Array.from({ length: m + 1 }, (_, i2) => [i2]);
  for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i2 = 1; i2 <= m; i2++) for (let j = 1; j <= n; j++) d[i2][j] = Math.min(d[i2 - 1][j] + 1, d[i2][j - 1] + 1, d[i2 - 1][j - 1] + (a[i2 - 1] === b[j - 1] ? 0 : 1));
  return 1 - d[m][n] / Math.max(m, n);
}
var SECTIONS = { MITTEILER: "mitteiler", EINSATZORT: "ort", EINSATZGRUND: "grund", EINSATZMITTEL: "mittel", BEMERKUNG: "bemerkung", TEXTBAUSTEINE: "text", ENDEFAX: "ende" };
var LABELS = [
  ["absender", "ABSENDER"],
  ["fax", "FAX"],
  ["termin", "TERMIN"],
  ["nr", "EINSATZNUMMER"],
  ["name", "NAME"],
  ["ruf", "RUFNUMMER"],
  ["strasse", "STRASSE"],
  ["abschnitt", "ABSCHNITT"],
  ["kreuzung", "KREUZUNG"],
  ["ort", "ORT"],
  ["objekt", "OBJEKT"],
  ["station", "STATION"],
  ["schlagwort", "SCHLAGW"],
  ["stichwort", "STICHWORT"],
  ["prio", "PRIO"],
  ["koord", "KOORDINATEN"],
  ["hausnr", "HAUSNR"],
  ["einsatz", "EINSATZ"],
  ["alarmiert", "ALARMIERT"]
];
var DT = /\d{1,2}[.,]\d{1,2}[.,]\d{2,4}\s+\d{1,2}[:.]\d{2}/;
function sectionOf(line) {
  if (/^[A-Za-zÄÖÜäöüß]{6,15}$/.test(line.trim())) {
    const w = norm2(line);
    let best2 = null, bs2 = 0;
    for (const [k, v] of Object.entries(SECTIONS)) {
      const sc = sim(w, k);
      if (sc > bs2) {
        bs2 = sc;
        best2 = v;
      }
    }
    if (bs2 >= 0.75) return best2;
  }
  if (/:\s/.test(line) && !/[-–—_=]{4,}/.test(line)) return null;
  const words = [...line.match(/[A-ZÄÖÜ]{2,}(?:\s?[A-ZÄÖÜ]{2,})?/g) || [], ...line.match(/[A-ZÄÖÜ]{2,}/g) || []].map(norm2).filter((w) => w.length >= 6 && w.length <= 15);
  const rest = line.replace(/[A-ZÄÖÜ]{2,}/g, "").replace(/[^a-zäöüß]/g, "");
  if (!words.length) return null;
  let best = null, bs = 0;
  for (const w of words) for (const [k, v] of Object.entries(SECTIONS)) {
    const s = sim(w, k);
    if (s > bs) {
      bs = s;
      best = v;
    }
  }
  return bs >= (rest.length > 6 ? 0.8 : 0.62) ? best : null;
}
function splitLabel(line) {
  const c = line.match(/^([0-9A-Za-zÄÖÜäöüß.\- ]{2,18}?)(\s*[:;|ı!]|\s*[.,](?=\s{2,}))/);
  if (c && /\d/.test(c[1]) && /[A-Za-z]{2}/.test(c[1])) line = c[1].replace(/0/g, "O").replace(/8/g, "ß").replace(/5/g, "S").replace(/1/g, "l") + ":" + line.slice(c[0].length);
  else if (c && /[.,]$/.test(c[2])) line = c[1] + ":" + line.slice(c[0].length);
  const m = line.match(/^([A-Za-zÄÖÜäöüß.\- /]{3,18}?)(?:\s*[:;|ı!1]|\s+3)\s+(.*)$/) || line.match(/^([A-Za-zÄÖÜäöüß.\- ]{2,18}?)\s*[:;]()$/) || line.match(/^([A-Za-zÄÖÜäöüß.\-]{3,16})\s{2,}(.*)$/);
  if (!m) return null;
  const key3 = norm2(m[1]);
  let best = null, bs = 0;
  for (const [k, l] of LABELS) {
    const s = Math.max(sim(key3, l), key3.length >= 4 && l.startsWith(key3) ? 0.9 : 0);
    if (s > bs) {
      bs = s;
      best = k;
    }
  }
  return bs >= 0.6 ? [best, m[2].trim()] : null;
}
var onlyLabel = (v) => /^[A-Za-zÄÖÜäöüß.\- ]{3,16}[:;|ı!]?$/.test(v.trim()) && LABELS.some(([, l]) => sim(norm2(v), l) >= 0.75 || norm2(v).length >= 4 && l.startsWith(norm2(v)));
var junk = (l) => {
  const t = l.replace(/\s/g, "");
  return !t || /(www\.|https?:|\.(de|com|bayern|net)\b)/i.test(l) || (t.match(/[A-Za-zÄÖÜäöüß0-9]/g) || []).length / t.length < 0.7;
};
var KOORD = /\d[\d.,]{5,}\s*[/;, ]\s*\d[\d.,]{6,}/;
var HSNR = /\bHs[.,]?\s*Nr[.,]?\s*[:;|ı!]?/i;
var NR2 = /(?:^|[^A-Za-zÄÖÜäöüß0-9.,])([A-Z]{1,3}|8)\s*(\d{1,2})\s?[.,]\s?(\d{1,2})\s*(\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01]))\s+(\d{1,5})(?![\d.,/])/;
var clean = (s) => String(s || "").replace(/\s+/g, " ").replace(/^[\s:;|ı.,-]+|[\s:;|ı,-]+$/g, "").trim();
var UNIT_RX = /^(Florian|Fl\.?|FL|Rotkreuz|RK|Kater|Heros|Akkon|Johannes|Sama|Pelikan|Christoph|Polizei|Pol|THW|Heros|ELRD|OrgL|LNA|KBR|KBI|KBM|KDT|[A-ZÄÖÜ]{1,3}\s?-\s?[A-ZÄÖÜ]{1,2})\b/i;
var isMittel = (t) => !/[:]$/.test(t) && !/^(TMO|DMO)\b|=/i.test(t) && (UNIT_RX.test(t) || /\d{1,3}\s*\/\s*\d{1,2}\b/.test(t));
var mittelName = (t) => clean(t.replace(DT, "").replace(/\s*[:;]\s*$/, "")).replace(/\s*\/\s*/g, "/").replace(/,/g, " ");
function parseAlarmFax(text) {
  const out = { nr: "", schlagwort: "", stichwort: "", strasse: "", ort: "", objekt: "", mitteiler: "", einsatzmittel: "", bemerkung: "", prio: "" };
  let sec = "kopf", mittel = [], bem = [], koord = [], kNext = false, abschnitt = "", kreuzung = "", fbOrt = "", fbStr = "";
  let pending = [], hnr = "", funk2 = [];
  const phone = (t) => /^[+\d][\d\s/()-]{5,}$/.test(t);
  const other = (t) => !KOORD.test(t) && !HSNR.test(t) && !/\b\d{5}\s+[A-ZÄÖÜ]/.test(t);
  const fits = (k, t) => {
    var _a7;
    return (_a7 = {
      fax: phone(t),
      ruf: phone(t),
      nr: /^[A-Z]{1,3}\s?\d/.test(t) && !phone(t),
      einsatz: /^[A-Z]{1,3}\s?\d/.test(t) && !phone(t),
      termin: /\d{1,2}\.\d{1,2}\.\d{2,4}/.test(t),
      ort: /\b\d{5}\b/.test(t),
      prio: /^\D{0,2}[1-3]\b/.test(t) && t.length < 8,
      hausnr: /^\d{1,4}\s?[a-z]?(\s?[-/]\s?\d{1,4})?$/i.test(t),
      strasse: !/\b\d{5}\b/.test(t) && !phone(t) && !KOORD.test(t),
      objekt: other(t),
      abschnitt: other(t),
      kreuzung: other(t),
      name: !phone(t),
      koord: /\d{5}/.test(t),
      schlagwort: !phone(t)
    }[k]) != null ? _a7 : true;
  };
  function assign4(k, v) {
    if (k === "koord") {
      koord.push(v);
      kNext = true;
    } else if ((k === "nr" || k === "einsatz") && !/wird vom|erzeugt/i.test(v)) out.nr || (out.nr = v);
    else if (k === "hausnr") hnr || (hnr = v);
    else if (k === "name" && (sec === "mittel" || sec !== "mitteiler" && /\d{1,3}\s*\/\s*\d{1,2}/.test(v))) mittel.push(clean(v).replace(/\s*\/\s*/g, "/"));
    else if (k === "strasse") {
      v = v.replace(/\s+(Haus[-\s]?N|Hs\.?\s*N)\S*\s*$/i, "");
      v = v.replace(/(^|\s+)Hs[.,]?\s*Nr[.,]?\s*[:;|ı!]?\s*$/i, "");
      const h = v.match(/^(.*?)\s+Hs[.,]?\s*Nr[.,]?\s*[:;|ı!]?\s*(.*)$/i) || v.match(/^(.*?)\s+Haus[^:;|ı!]*[:;|ı!]\s*(.*)$/i) || v.match(/^(.*?)\s+Haus\S*\s+(.*)$/i);
      out.strasse || (out.strasse = h ? clean(h[1] + " " + h[2]) : v);
    } else if (k === "ort") {
      const m = v.match(/(\d{5})\s+(.+)/);
      let o = m ? m[1] + " " + m[2] : v;
      const p = o.split(/\s+[-–]\s+/);
      if (p.length === 2 && sim(norm2(p[0].replace(/^\d+/, "")), norm2(p[1])) > 0.7) o = p[0];
      out.ort || (out.ort = clean(o));
    } else if (k === "abschnitt") abschnitt || (abschnitt = v);
    else if (k === "kreuzung") kreuzung || (kreuzung = v);
    else if (k === "objekt") out.objekt || (out.objekt = v);
    else if (k === "schlagwort") out.schlagwort || (out.schlagwort = v.includes("#") ? v.slice(v.indexOf("#")) : v);
    else if (k === "stichwort") out.stichwort || (out.stichwort = v);
    else if (k === "prio") out.prio || (out.prio = (v.match(/^\D{0,2}?([123])\b/) || ["", ""])[1]);
    else if (k === "name" && (sec === "mitteiler" || sec === "kopf" && /ruf/i.test(v))) {
      const r = v.split(/\s*Ruf\S*\s*[:;|ı!]?\s*/i).map(clean).filter(Boolean);
      out.mitteiler || (out.mitteiler = r.join(", "));
    } else if (k === "ruf" && sec === "mitteiler" && out.mitteiler && !/\d{4}/.test(out.mitteiler)) out.mitteiler += ", " + v;
  }
  let twoCol = false;
  for (const raw of String(text || "").split(/\r?\n/)) {
    const line = raw.replace(/\s+$/, "");
    if (!line.trim()) continue;
    const hb = /bemerk/i.test(line), hm3 = /einsatzmit/i.test(line);
    if (hb && hm3) {
      twoCol = true;
      sec = "bemerkung";
      kNext = false;
      pending = [];
      continue;
    }
    if (twoCol) {
      const parts = line.trim().split(/\s{6,}|\s+[|]\s+/).filter((x) => x.trim() && !/:\s*$/.test(x)).map(clean);
      for (const t of parts) {
        if (junk(t) || t.length < 3) continue;
        if (isMittel(t)) {
          const m = mittelName(t);
          if (m) mittel.push(m);
        } else if (/^(TMO|DMO)\b|\bKW\s*=/i.test(t)) funk2.push(t);
        else if (!/[:]$/.test(t)) bem.push(t);
      }
      continue;
    }
    const s = sectionOf(line.trim());
    if (s) {
      sec = s;
      kNext = false;
      pending = [];
      continue;
    }
    if (kNext) {
      kNext = false;
      if (/^\s*[XYRHNE]?\s*[:;]?\s*[\d.,\s]{6,}$/i.test(line) || /^\s*(Y|H|N|Hochwert|Nord)/i.test(line)) {
        koord.push(line.trim());
        continue;
      }
    }
    const dt2 = line.match(DT);
    if (dt2 && (sec === "mittel" || /\d{1,3}\s*\/\s*\d{1,2}/.test(line) || /^[A-ZÄÖÜ0-9]{1,3}\s?-\s?[A-ZÄÖÜ]{1,2}\s/.test(line.trim())) && !/termin/i.test(line)) {
      const name = clean(line.slice(0, dt2.index).replace(/[:;|ı]\s*$/, ""));
      if (name && !/^(name|alarm|gef|ger)/i.test(name)) {
        mittel.push(name.replace(/\s*\/\s*/g, "/"));
        continue;
      }
    }
    const hs = sec !== "mittel" && sec !== "bemerkung" && line.trim().match(/^\W*Hs[.,]?\s*Nr[.,]?\s*[:;|ı!]?\s*(.*)$/i);
    if (hs) {
      if (/^\d{1,4}\s?[a-z]?\b/i.test(hs[1])) hnr || (hnr = clean(hs[1]));
      continue;
    }
    if (sec === "ort" && onlyLabel(line)) {
      let bk = null, bs = 0;
      const w = norm2(line);
      for (const [k2, l] of LABELS) {
        const sc = Math.max(sim(w, l), w.length >= 4 && l.startsWith(w) ? 0.9 : 0);
        if (sc > bs) {
          bs = sc;
          bk = k2;
        }
      }
      if (bk !== "station") pending.push(bk);
      continue;
    }
    const kv = splitLabel(line.trim());
    const plz = !kv && sec !== "kopf" && sec !== "mitteiler" && line.match(/\b([0-9]{5})\s+([A-ZÄÖÜ][a-zäöüß]{2,}[^,;]*)/);
    if (plz && !fbOrt) fbOrt = clean(plz[1] + " " + plz[2].split(/\s+[-–]\s+/)[0]);
    if (!kv && sec === "ort" && !fbStr && /(stra(ß|ss|b)e|str\.|weg|platz|gasse|ring|allee|\bSt\s?\d)/i.test(line) && !plz) fbStr = clean(line.replace(/^\S{0,9}\s*[:;.,]?\s+/, "").replace(/\s+Haus\S*\s*[:;|ı!.,]?\s*/i, " ").replace(HSNR, " "));
    if (sec === "bemerkung" && !kv) {
      if (!junk(line)) bem.push(line.trim());
      continue;
    }
    if (!kv) {
      const t = clean(line);
      if (pending.length && t && !junk(line) && !/^[:;]/.test(t) && !onlyLabel(t)) {
        const i2 = pending.findIndex((k2) => fits(k2, t));
        if (i2 >= 0) {
          assign4(pending.splice(i2, 1)[0], t);
          continue;
        }
      }
      if (sec === "mittel" && /[A-Za-zÄÖÜäöü]{2}/.test(t) && !/^[:;]/.test(t) && (/\d{1,3}\s*\/\s*\d{1,2}/.test(t) || /^[A-ZÄÖÜ0-9]{1,3}\s?-\s?[A-ZÄÖÜ]/.test(t)))
        mittel.push(clean(t.replace(/\s*[:;]\s*\d.*$/, "")).replace(/\s*\/\s*/g, "/"));
      continue;
    }
    const [k, v0] = kv;
    const v = clean(v0);
    if (!v || onlyLabel(v)) {
      if (!["alarmiert", "station"].includes(k)) pending.push(k);
      continue;
    }
    assign4(k, v);
  }
  if (!out.stichwort) {
    const m = out.schlagwort.match(/^([A-Z]{1,4}\s?\d{1,2})\b/);
    if (m) out.stichwort = m[1];
  }
  out.einsatzmittel = [...new Set(mittel)].join(", ");
  out.bemerkung = [...bem, ...funk2.map((f) => "Funk: " + f)].join(" ");
  if (funk2.length) out.funk = funk2.join(" ");
  out.ort || (out.ort = fbOrt);
  out.strasse || (out.strasse = fbStr);
  out.strasse || (out.strasse = abschnitt || kreuzung);
  const same2 = (a, b) => norm2(b).startsWith(norm2(a));
  if (!out.objekt) out.objekt = [same2(abschnitt, out.strasse) ? "" : abschnitt, !kreuzung || same2(kreuzung, out.strasse) ? "" : "Kreuzung " + kreuzung].filter(Boolean).join(", ");
  if (KOORD.test(out.objekt)) out.objekt = "";
  const n = !out.nr && String(text || "").match(NR2);
  if (n) out.nr = `${n[1] === "8" ? "B" : n[1]} ${n[2]}.${n[3]} ${n[4]} ${n[5]}`;
  if (!koord.some((k) => parseKoord(k)) && !parseKoord(koord.join(" "))) {
    const k = String(text || "").split(/\n/).find((l) => KOORD.test(l) && parseKoord(l));
    if (k) koord = [k.slice(k.search(KOORD))];
  }
  if (hnr && out.strasse && !/\d/.test(out.strasse)) out.strasse += " " + hnr;
  if (koord.length) {
    out.koordText = clean(koord.join(" "));
    out.koord = parseKoord(out.koordText);
  }
  return out;
}
var RAD2 = Math.PI / 180;
function tmInv(E2, N, a, f, lon0, k0, FE) {
  const e2 = f * (2 - f), ep2 = e2 / (1 - e2), x = (E2 - FE) / k0;
  const M = N / k0, mu = M / (a * (1 - e2 / 4 - 3 * e2 * e2 / 64 - 5 * e2 ** 3 / 256));
  const e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2));
  const p1 = mu + (3 * e1 / 2 - 27 * e1 ** 3 / 32) * Math.sin(2 * mu) + (21 * e1 * e1 / 16 - 55 * e1 ** 4 / 32) * Math.sin(4 * mu) + 151 * e1 ** 3 / 96 * Math.sin(6 * mu) + 1097 * e1 ** 4 / 512 * Math.sin(8 * mu);
  const C1 = ep2 * Math.cos(p1) ** 2, T1 = Math.tan(p1) ** 2, N1 = a / Math.sqrt(1 - e2 * Math.sin(p1) ** 2);
  const R1 = a * (1 - e2) / (1 - e2 * Math.sin(p1) ** 2) ** 1.5, D = x / N1;
  const lat = p1 - N1 * Math.tan(p1) / R1 * (D * D / 2 - (5 + 3 * T1 + 10 * C1 - 4 * C1 * C1 - 9 * ep2) * D ** 4 / 24 + (61 + 90 * T1 + 298 * C1 + 45 * T1 * T1 - 252 * ep2 - 3 * C1 * C1) * D ** 6 / 720);
  const lon = (D - (1 + 2 * T1 + C1) * D ** 3 / 6 + (5 - 2 * C1 + 28 * T1 - 3 * C1 * C1 + 8 * ep2 + 24 * T1 * T1) * D ** 5 / 120) / Math.cos(p1);
  return [lat / RAD2, lon0 + lon / RAD2];
}
function dhdnToWgs([lat, lon]) {
  const a = 6377397155e-3, f = 1 / 299.1528128, e2 = f * (2 - f), p = lat * RAD2, l = lon * RAD2;
  const Nn = a / Math.sqrt(1 - e2 * Math.sin(p) ** 2);
  const X = Nn * Math.cos(p) * Math.cos(l), Y = Nn * Math.cos(p) * Math.sin(l), Z = Nn * (1 - e2) * Math.sin(p);
  const s = 1 + 67e-7, as = RAD2 / 3600, rx = 0.202 * as, ry = 0.045 * as, rz = -2.455 * as;
  const X2 = 598.1 + s * (X - rz * Y + ry * Z), Y2 = 73.7 + s * (rz * X + Y - rx * Z), Z2 = 418.2 + s * (-ry * X + rx * Y + Z);
  const A2 = 6378137, F3 = 1 / 298.257223563, E2 = F3 * (2 - F3), P = Math.hypot(X2, Y2);
  let la = Math.atan2(Z2, P * (1 - E2));
  for (let i2 = 0; i2 < 6; i2++) {
    const n = A2 / Math.sqrt(1 - E2 * Math.sin(la) ** 2);
    la = Math.atan2(Z2 + E2 * n * Math.sin(la), P);
  }
  return [la / RAD2, Math.atan2(Y2, X2) / RAD2];
}
var inDE = ([la, lo]) => la > 47 && la < 55.2 && lo > 5.5 && lo < 15.5;
function num2(s) {
  s = s.replace(/[oO]/g, "0").replace(/[lI|]/g, "1").replace(/\s/g, "");
  if (/^\d{1,3}([.,]\d{3}){2,}([.,]\d{1,3})?$/.test(s)) {
    const m = s.match(/^(.*?)([.,]\d{1,3})?$/);
    const dec2 = m[2] && !/^[.,]\d{3}$/.test(m[2]) ? m[2] : "";
    return parseFloat((dec2 ? s.slice(0, -dec2.length) : s).replace(/[.,]/g, "") + (dec2 ? "." + dec2.slice(1) : ""));
  }
  return parseFloat(s.replace(",", "."));
}
function parseKoord(text) {
  const t = String(text || "");
  const nums = (t.match(/\d[\d.,]*\d|\d/g) || []).map(num2).filter((n) => isFinite(n));
  const dec2 = nums.filter((n) => n % 1 !== 0 && n > 5 && n < 56);
  if (dec2.length >= 2) {
    let [a, b] = dec2;
    if (a < b) [a, b] = [b, a];
    if (inDE([a, b])) return { lat: a, lng: b, src: "Grad" };
  }
  const big = nums.filter((n) => n >= 1e5);
  const r = big.find((n) => n >= 25e5 && n < 59e5 && n < 52e5), h = big.find((n) => n >= 52e5 && n < 62e5);
  if (r && h) {
    const z = Math.floor(r / 1e6), g = dhdnToWgs(tmInv(r, h, 6377397155e-3, 1 / 299.1528128, z * 3, 1, z * 1e6 + 5e5));
    if (inDE(g)) return { lat: g[0], lng: g[1], src: "Gauß-Krüger" };
  }
  const e = big.find((n) => n >= 16e4 && n < 84e4), nN = h;
  if (e && nN) {
    const zm = t.match(/\b(3[123])\s*[A-Z]?\b/) || t.match(/\b(3[123])(?=[UTV ])/);
    const zones = zm ? [+zm[1]] : [32, 33];
    for (const z of zones) {
      const g = tmInv(e, nN, 6378137, 1 / 298.257222101, z * 6 - 183, 0.9996, 5e5);
      if (inDE(g)) return { lat: g[0], lng: g[1], src: "UTM " + z };
    }
  }
  return null;
}
var worker = null;
var base = new URL("../vendor/tesseract/", import.meta.url).href;
async function getWorker(progress2) {
  if (worker) return worker;
  const T = (await import("../vendor/tesseract/tesseract.esm.min.js")).default;
  worker = await T.createWorker("deu", 1, {
    workerPath: base + "worker.min.js",
    corePath: base + "core/",
    langPath: base + "lang/",
    gzip: true,
    workerBlobURL: false,
    logger: (m) => progress2 == null ? void 0 : progress2(m)
  });
  await worker.setParameters({ preserve_interword_spaces: "1" });
  return worker;
}
function findPaper(full) {
  const gw = 160, gh = Math.max(8, Math.round(full.height * gw / full.width));
  const c = document.createElement("canvas");
  c.width = gw;
  c.height = gh;
  const x = c.getContext("2d", { willReadFrequently: true });
  x.imageSmoothingQuality = "high";
  x.drawImage(full, 0, 0, gw, gh);
  const d = x.getImageData(0, 0, gw, gh).data, n = gw * gh, L3 = new Float32Array(n), Sa = new Float32Array(n);
  for (let i2 = 0; i2 < n; i2++) {
    const r = d[i2 * 4], g = d[i2 * 4 + 1], b = d[i2 * 4 + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    L3[i2] = 0.299 * r + 0.587 * g + 0.114 * b;
    Sa[i2] = mx ? (mx - mn) / mx : 0;
  }
  const sorted = Float32Array.from(L3).sort(), top = sorted[Math.floor(n * 0.97)], thr = top * 0.72;
  const ok2 = new Uint8Array(n);
  for (let i2 = 0; i2 < n; i2++) ok2[i2] = L3[i2] >= thr && Sa[i2] < 0.28 ? 1 : 0;
  const lab = new Int32Array(n).fill(-1);
  let best = -1, bestN = 0, id = 0;
  for (let s0 = 0; s0 < n; s0++) {
    if (!ok2[s0] || lab[s0] >= 0) continue;
    const st2 = [s0];
    lab[s0] = id;
    let cnt = 0;
    while (st2.length) {
      const p = st2.pop();
      cnt++;
      const px = p % gw, py = p / gw | 0;
      for (const q of [px > 0 ? p - 1 : -1, px < gw - 1 ? p + 1 : -1, py > 0 ? p - gw : -1, py < gh - 1 ? p + gw : -1]) if (q >= 0 && ok2[q] && lab[q] < 0) {
        lab[q] = id;
        st2.push(q);
      }
    }
    if (cnt > bestN) {
      bestN = cnt;
      best = id;
    }
    id++;
  }
  const st = [];
  for (let i2 = 0; i2 < n; i2++) if (lab[i2] === best) st.push(i2);
  while (st.length) {
    const p = st.pop(), px = p % gw, py = p / gw | 0;
    for (const q of [px > 0 ? p - 1 : -1, px < gw - 1 ? p + 1 : -1, py > 0 ? p - gw : -1, py < gh - 1 ? p + gw : -1])
      if (q >= 0 && lab[q] !== best && Sa[q] < 0.2 && L3[q] > top * 0.3 && Math.abs(L3[q] - L3[p]) < L3[p] * 0.09) {
        lab[q] = best;
        bestN++;
        st.push(q);
      }
  }
  if (bestN < n * 0.08 || bestN > n * 0.9) return null;
  const L0 = new Int32Array(gh).fill(gw), R0 = new Int32Array(gh).fill(-1);
  let x0 = gw, x1 = -1, y0 = gh, y1 = -1;
  for (let i2 = 0; i2 < n; i2++) if (lab[i2] === best) {
    const px = i2 % gw, py = i2 / gw | 0;
    L0[py] = Math.min(L0[py], px);
    R0[py] = Math.max(R0[py], px);
    x0 = Math.min(x0, px);
    x1 = Math.max(x1, px);
    y0 = Math.min(y0, py);
    y1 = Math.max(y1, py);
  }
  if ((x1 - x0) * (y1 - y0) > n * 0.92) return null;
  const sc = full.width / gw, m = 1;
  const R3 = { x: Math.max(0, (x0 - m) * sc), y: Math.max(0, (y0 - m) * sc) };
  R3.w = Math.min(full.width, (x1 + 1 + m) * sc) - R3.x;
  R3.h = Math.min(full.height, (y1 + 1 + m) * sc) - R3.y;
  R3.inside = (fx, fy) => {
    const py = Math.min(gh - 1, Math.max(0, fy / sc | 0)), px = fx / sc;
    for (let j = Math.max(0, py - 1); j <= Math.min(gh - 1, py + 1); j++) if (R0[j] >= 0 && px >= L0[j] - 1 && px <= R0[j] + 2) return true;
    return false;
  };
  return R3;
}
async function prepare(file, soft = false, rot = 0, crop = true) {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(async () => {
    const url = URL.createObjectURL(file);
    try {
      return await new Promise((res, rej) => {
        const i2 = new Image();
        i2.onload = () => res(i2);
        i2.onerror = rej;
        i2.src = url;
      });
    } finally {
      setTimeout(() => URL.revokeObjectURL(url), 2e3);
    }
  });
  const side = rot % 180 !== 0, k0 = Math.min(1, 4e3 / Math.max(bmp.width, bmp.height));
  const full = document.createElement("canvas");
  full.width = Math.round((side ? bmp.height : bmp.width) * k0);
  full.height = Math.round((side ? bmp.width : bmp.height) * k0);
  const fx = full.getContext("2d", { willReadFrequently: true });
  fx.imageSmoothingQuality = "high";
  fx.translate(full.width / 2, full.height / 2);
  fx.rotate(rot * Math.PI / 180);
  const dw = side ? full.height : full.width, dh = side ? full.width : full.height;
  fx.drawImage(bmp, -dw / 2, -dh / 2, dw, dh);
  fx.setTransform(1, 0, 0, 1, 0, 0);
  const pap = crop ? findPaper(full) : null, R3 = pap || { x: 0, y: 0, w: full.width, h: full.height };
  const k = Math.min(3, (soft ? 1500 : 2200) / R3.w);
  const cv = document.createElement("canvas");
  cv.width = Math.round(R3.w * k);
  cv.height = Math.round(R3.h * k);
  const cx = cv.getContext("2d", { willReadFrequently: true });
  cx.imageSmoothingQuality = "high";
  cx.drawImage(full, R3.x, R3.y, R3.w, R3.h, 0, 0, cv.width, cv.height);
  const bw = Math.max(8, Math.round(cv.width / 40)), bh = Math.max(8, Math.round(cv.height / 40));
  const sm = document.createElement("canvas");
  sm.width = bw;
  sm.height = bh;
  const sx = sm.getContext("2d", { willReadFrequently: true });
  sx.imageSmoothingQuality = "high";
  sx.drawImage(cv, 0, 0, bw, bh);
  const sd = sx.getImageData(0, 0, bw, bh).data, L3 = new Float32Array(bw * bh);
  for (let i2 = 0; i2 < L3.length; i2++) L3[i2] = 0.299 * sd[i2 * 4] + 0.587 * sd[i2 * 4 + 1] + 0.114 * sd[i2 * 4 + 2];
  const P = new Float32Array(L3.length);
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
    let mx = 0;
    for (let j = Math.max(0, y - 1); j <= Math.min(bh - 1, y + 1); j++) for (let i2 = Math.max(0, x - 1); i2 <= Math.min(bw - 1, x + 1); i2++) mx = Math.max(mx, L3[j * bw + i2]);
    P[y * bw + x] = Math.max(40, mx);
  }
  const id = cx.getImageData(0, 0, cv.width, cv.height), d = id.data, W = cv.width, H2 = cv.height;
  for (let y = 0; y < H2; y++) {
    const fy = Math.min(bh - 1.001, Math.max(0, (y + 0.5) * bh / H2 - 0.5)), y0 = fy | 0, ty = fy - y0;
    for (let x = 0; x < W; x++) {
      const fx2 = Math.min(bw - 1.001, Math.max(0, (x + 0.5) * bw / W - 0.5)), x0 = fx2 | 0, tx4 = fx2 - x0, o = y0 * bw + x0;
      const bg = (P[o] * (1 - tx4) + P[o + 1] * tx4) * (1 - ty) + (P[o + bw] * (1 - tx4) + P[o + bw + 1] * tx4) * ty;
      const i2 = (y * W + x) * 4, l = 0.299 * d[i2] + 0.587 * d[i2 + 1] + 0.114 * d[i2 + 2];
      if (pap && !pap.inside(x / W * R3.w + R3.x, y / H2 * R3.h + R3.y)) {
        d[i2] = d[i2 + 1] = d[i2 + 2] = 255;
        continue;
      }
      const v = soft ? Math.max(0, Math.min(255, (l / bg * 255 - 40) * 1.2)) : Math.max(0, Math.min(255, (l / bg * 255 - 70) * 1.5));
      d[i2] = d[i2 + 1] = d[i2 + 2] = v;
    }
  }
  cx.putImageData(id, 0, 0);
  return cv;
}
async function readFaxImage(file, progress2) {
  busy7 = true;
  try {
    const [w, cv] = await Promise.all([getWorker(progress2), prepare(file)]);
    let best = (await w.recognize(cv)).data.text, bq = faxQuality(best);
    if (faxReadable(bq)) {
      if (faxComplete(best)) return best;
      progress2 == null ? void 0 : progress2({ status: "recognizing text", progress: 0.5, retry: true });
      const t = (await w.recognize(await prepare(file, false, 0, false))).data.text, q = faxQuality(t);
      return faxReadable(q) && (faxComplete(t) || q.labels > bq.labels) ? t : best;
    }
    const tries = [[false, 90], [false, 270], [true, 0], [false, 180]];
    for (let i2 = 0; i2 < tries.length; i2++) {
      progress2 == null ? void 0 : progress2({ status: "recognizing text", progress: (i2 + 1) / (tries.length + 1), retry: true });
      const t = (await w.recognize(await prepare(file, ...tries[i2]))).data.text, q = faxQuality(t);
      if (q.labels > bq.labels || q.labels === bq.labels && q.junk < bq.junk) {
        best = t;
        bq = q;
      }
      if (faxReadable(q)) break;
    }
    return best;
  } finally {
    busy7 = false;
  }
}
function warmUp() {
  getWorker().catch(() => {
    worker = null;
  });
}
async function preload() {
  if (worker || navigator.onLine === false) return;
  try {
    const w = await getWorker();
    if (w === worker && !busy7) {
      worker = null;
      await w.terminate();
    }
  } catch (e) {
    worker = null;
  }
}
var busy7 = false;
var TOK = (s) => String(s || "").split(/\s+/).filter(Boolean);
var OK2 = /^(Nr\.?|am|an|im|in|zu|de|St\.?|VU|RD|NA|BMA|BMZ|THL|ABC|RTW|KTW|NEF|HLF|LF|TLF|DLK|ELW|MTW|RW|GW|KdoW|PKW|LKW|OG|EG|UG|DG|KG|ÜH|UH|WH|zw\.?|km)$/;
var shortJunk = (t, i2, a) => /^[\\|_~^`´]+$/.test(t) || new RegExp("^\\p{L}{1,2}\\.?$", "u").test(t) && !OK2.test(t) && !(new RegExp("^\\p{Lu}$", "u").test(t) && /^\d/.test(a[i2 + 1] || ""));
function junkShare(v) {
  const toks = TOK(v).filter((t) => !/^[-–—\/,.:;()#]+$/.test(t));
  if (!toks.length) return 0;
  return toks.filter(shortJunk).length / toks.length;
}
function faxQuality(text) {
  const lines = String(text || "").split(/\n/).map((l) => l.trim()).filter(Boolean);
  let labels = 0;
  for (const l of lines) if (sectionOf(l) || splitLabel(l)) labels++;
  return { labels, junk: junkShare(lines.join(" ")) };
}
function faxComplete(text) {
  const k = new Set(String(text || "").split(/\n/).map((l) => {
    var _a7;
    return (_a7 = splitLabel(l.trim())) == null ? void 0 : _a7[0];
  }).filter(Boolean));
  return k.has("strasse") && k.has("ort") && (k.has("schlagwort") || k.has("stichwort"));
}
function mergeFax(a, b) {
  b = { ...b, objekt: "" };
  if (KOORD.test(b.strasse || "") || onlyLabel(b.strasse || "")) b.strasse = "";
  const n = (r) => Object.values(r).filter(Boolean).length;
  const m = { ...a };
  for (const [k, v] of Object.entries(b)) if (v && !m[k]) m[k] = v;
  return n(a) >= 3 || n(a) >= n(b) ? m : { ...a, ...Object.fromEntries(Object.entries(b).filter(([, v]) => v)) };
}
var faxReadable = (q) => q.labels >= 3 && q.junk < 0.35;
var fieldOk = (v) => !v || junkShare(v) <= 0.25 && !/[\\|]/.test(v);

// js/fe2.js
var ctx2 = null;
var cfg = null;
var cfgT = 0;
var busy8 = false;
var again2 = false;
var waiting = [];
var AUTO_MAX = 60 * 6e4;
function initFe2(c) {
  ctx2 = c;
}
var UID = () => ctx2.unit().id;
var ROOM = () => UID() + ":fe2";
var enc2 = new TextEncoder();
var fromB642 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
var hhmm2 = (t) => new Date(t).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
var clean2 = (v) => {
  const s = String(v != null ? v : "").replace(/\s+/g, " ").trim();
  return /^(\{\{.*\}\}|\{.*\}|%[^%]+%|\$\{?[A-Za-z_.]+\}?|\[[^\]]+\]|null|undefined)$/i.test(s) ? "" : s;
};
function mapAlarm(p, c = cfg) {
  const low = Object.fromEntries(Object.entries(p || {}).map(([k, v]) => [k.toLowerCase(), clean2(v)]));
  const get2 = (f) => {
    for (const n of names(c, f)) if (low[n]) return low[n];
    return "";
  };
  const r = {};
  for (const [f] of FIELDS) r[f] = get2(f);
  const strasse = [r.strasse, r.strasse && !/\d/.test(r.strasse) ? r.hausnr : ""].filter(Boolean).join(" ");
  const ort = [[r.plz, r.ort].filter(Boolean).join(" "), r.ortsteil && r.ortsteil !== r.ort ? r.ortsteil : ""].filter(Boolean).join(" – ");
  const out = {
    nr: r.nr,
    stichwort: r.stichwort,
    schlagwort: r.schlagwort,
    strasse,
    ort,
    objekt: r.objekt,
    mitteiler: r.mitteiler,
    einsatzmittel: r.einsatzmittel.split(/\s*[;\n|]\s*|\s*,\s*/).filter(Boolean).join(", "),
    bemerkung: r.bemerkung,
    prio: r.prio
  };
  const lat = parseFloat(String(r.lat).replace(",", ".")), lng = parseFloat(String(r.lng).replace(",", "."));
  if (isFinite(lat) && isFinite(lng) && lat > 47 && lat < 56 && lng > 5 && lng < 16) out.koord = { lat, lng, src: "FE2" };
  else if (r.x && r.y) {
    out.koordText = `${r.x} ${r.y}`;
    out.koord = parseKoord(out.koordText);
  } else if (r.lat && r.lng) {
    out.koordText = `${r.lat} ${r.lng}`;
    out.koord = parseKoord(out.koordText);
  }
  if (out.koord && !out.koordText) out.koordText = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  if (r.text) out._text = r.text;
  return out;
}
function kindOf(p, c = cfg) {
  if ((p == null ? void 0 : p.test) != null && Object.keys(p).length <= 2) return "test";
  const low = Object.fromEntries(Object.entries(p || {}).map(([k, v]) => [k.toLowerCase(), clean2(v)]));
  const get2 = (f) => {
    for (const n of names(c, f)) if (low[n]) return low[n];
    return "";
  };
  const art = get2("art").toLowerCase(), fz = get2("fz"), st = get2("status");
  if (/status|fms/.test(art)) return "status";
  if (/fahrzeug|nach|buch|zusatz|vehicle|unit|einheit/.test(art)) return "book";
  if (/alarm|einsatz/.test(art)) return "alarm";
  const alarmy = ["stichwort", "schlagwort", "strasse", "ort", "text", "lat"].some((f) => get2(f));
  if (fz && /\d/.test(st) && !alarmy) return "status";
  if (fz && !alarmy) return "book";
  return "alarm";
}
function mapUpdate(p, c = cfg) {
  const low = Object.fromEntries(Object.entries(p || {}).map(([k, v]) => [k.toLowerCase(), clean2(v)]));
  const get2 = (f) => {
    for (const n of names(c, f)) if (low[n]) return low[n];
    return "";
  };
  const fz = get2("fz") || get2("einsatzmittel");
  return { fz: fz.split(/\s*[;\n|]\s*|\s*,\s*/).filter(Boolean), status: (get2("status").match(/\d/) || [""])[0], nr: get2("nr") };
}
var alarmTitle = (r) => {
  const sw = String(r.schlagwort || "").replace(/^#?[A-Z]{1,3}\d{3,5}#/, "").replace(/#/g, " ").trim();
  return [r.stichwort, sw].filter(Boolean).join(" – ");
};
var summary = (r) => [alarmTitle(r) || "Alarm", [r.strasse, r.ort].filter(Boolean).join(", ")].filter(Boolean).join(" · ");
async function loadCfg(force = false) {
  if (!force && cfg !== void 0 && cfgT && Date.now() - cfgT < 5 * 6e4) return cfg;
  try {
    cfg = await readCfg(ctx2.sb());
    cfgT = Date.now();
  } catch (err) {
    cfg = null;
    cfgT = 0;
    return { _err: err };
  }
  return cfg;
}
async function openAlarm(d, c) {
  if ((d == null ? void 0 : d.e2e) !== 2) throw new Error("Format");
  const priv = await crypto.subtle.importKey("jwk", { ...c.priv, key_ops: ["deriveBits"] }, EC, false, ["deriveBits"]);
  const epkRaw = fromB642(d.epk);
  const epk = await crypto.subtle.importKey("raw", epkRaw, EC, false, []);
  const bits = await crypto.subtle.deriveBits({ name: "ECDH", public: epk }, priv, 256);
  const hk = await crypto.subtle.importKey("raw", bits, "HKDF", false, ["deriveKey"]);
  const key3 = await crypto.subtle.deriveKey({ name: "HKDF", hash: "SHA-256", salt: epkRaw, info: enc2.encode("lk-fe2") }, hk, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
  const p = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB642(d.iv) }, key3, fromB642(d.c));
  return JSON.parse(new TextDecoder().decode(p));
}
async function take(id) {
  const { data, error } = await ctx2.sb().from("lk_items").delete().eq("unit", UID()).eq("room", ROOM()).eq("id", id).select("id");
  return !error && !!(data == null ? void 0 : data.length);
}
var CLAIM_MAX = 2 * 6e4;
var made = /* @__PURE__ */ new Set();
var failed = /* @__PURE__ */ new Set();
var claimT = null;
async function setKind(id, from, to, u, oldU) {
  let q = ctx2.sb().from("lk_items").update({ kind: to, u }).eq("unit", UID()).eq("room", ROOM()).eq("id", id).eq("kind", from);
  if (oldU != null) q = q.eq("u", oldU);
  const { data, error } = await q.select("id");
  return !error && !!(data == null ? void 0 : data.length);
}
var claim = (id) => setKind(id, "fe2", "fe2c", Date.now());
var release = (w) => setKind(w.id, "fe2c", "fe2", w.at);
async function settle(w, ok2) {
  if (ok2) {
    made.add(w.id);
    await take(w.id);
  } else {
    failed.add(w.id);
    await release(w);
  }
  ctx2.notify();
}
var inE = () => {
  var _a7;
  const a = ctx2.active();
  return !!(a && !a.ueb && S.e && !S.e.ueb && !S.e.closed && ((_a7 = S.e.sync) == null ? void 0 : _a7.room) === a.room);
};
var norm3 = (v) => String(v || "").toLowerCase().replace(/\s+/g, " ").trim();
function onHint(p) {
  if ((p == null ? void 0 : p.s) && !inE()) return;
  checkFe2();
}
async function checkFe2() {
  var _a7, _b2;
  if (!(ctx2 == null ? void 0 : ctx2.fixed())) {
    if (waiting.length) {
      waiting = [];
      renderWaiting();
    }
    return;
  }
  if (busy8) {
    again2 = true;
    return;
  }
  busy8 = true;
  try {
    const sb4 = ctx2.sb();
    const { data: rows, error } = await sb4.from("lk_items").select("id,data,u,kind").eq("unit", UID()).eq("room", ROOM()).in("kind", ["fe2", "fe2u", "fe2c"]).order("u");
    if (error) return;
    clearTimeout(claimT);
    if (!(rows == null ? void 0 : rows.length)) {
      if (waiting.length) {
        waiting = [];
        renderWaiting();
      }
      return;
    }
    let c = await loadCfg(), fresh = false;
    if (!(c == null ? void 0 : c.priv)) return;
    const list = [], updates = [];
    for (const r of rows) {
      if (made.has(r.id)) {
        await take(r.id);
        continue;
      }
      const left = r.kind === "fe2c" ? r.u + CLAIM_MAX - Date.now() : 0;
      if (left > 0) {
        claimT = setTimeout(checkFe2, Math.min(left, CLAIM_MAX) + 500);
        continue;
      }
      let a;
      try {
        a = await openAlarm(r.data, c);
      } catch (e) {
        if (!fresh) {
          fresh = true;
          const n = await loadCfg(true);
          if (!(n == null ? void 0 : n.priv)) return;
          c = n;
        }
        try {
          a = await openAlarm(r.data, c);
        } catch (e2) {
          await take(r.id);
          continue;
        }
      }
      if (r.kind === "fe2c" && !await setKind(r.id, "fe2c", "fe2", a.at || r.u, r.u)) continue;
      const kind = kindOf(a.p, c), at3 = a.at || r.u;
      if (kind === "test") {
        if (await take(r.id)) {
          toast(`FE2-Testalarm empfangen (${hhmm2(at3)}) – die Verbindung funktioniert`, 6e3);
          ctx2.notify();
        }
        continue;
      }
      if (kind === "status" || kind === "book") {
        if (!inE()) continue;
        const u = mapUpdate(a.p, c);
        if (at3 < (S.e.created || 0) - 10 * 6e4 || u.nr && ((_a7 = S.e.alarm) == null ? void 0 : _a7.nr) && norm3(u.nr) !== norm3(S.e.alarm.nr)) {
          await take(r.id);
          continue;
        }
        if (await take(r.id)) updates.push({ kind, u, at: at3 });
        continue;
      }
      const al = mapAlarm(a.p, c);
      if (inE() && al.nr && norm3(al.nr) === norm3((_b2 = S.e.alarm) == null ? void 0 : _b2.nr)) {
        if (await take(r.id)) updates.push({ kind: "book", u: { fz: al.einsatzmittel.split(/\s*,\s*/).filter(Boolean) }, at: at3 });
        continue;
      }
      list.push({ id: r.id, at: at3, r: al });
    }
    if (updates.length && inE()) commit((e) => {
      for (const x of updates) applyUpdate(e, x);
    });
    waiting = list;
    const frei = (!ctx2.active() || ctx2.active().ueb) && (!S.e || S.e.ueb);
    const last2 = list[list.length - 1];
    if (last2 && !failed.has(last2.id) && prefs.fe2Auto !== false && frei && Date.now() - last2.at < AUTO_MAX) {
      waiting = list.slice(0, -1);
      if (await claim(last2.id)) {
        renderWaiting();
        let ok2 = false;
        try {
          ok2 = await ctx2.create(last2.r, last2.at, true);
        } catch (err) {
          console.error("FE2-Alarm anlegen:", err);
        }
        await settle(last2, ok2);
        if (!ok2) {
          waiting = list;
          renderWaiting();
          toast(`FE2-Alarm konnte hier nicht angelegt werden: ${summary(last2.r)} – bitte auf der Startseite anlegen`, 15e3);
        }
        return;
      }
    }
    renderWaiting();
    if (list.length && S.e && !S.e.ueb) toast(`Neuer FE2-Alarm: ${summary(list[list.length - 1].r)} – auf der Startseite anlegen`, 8e3);
  } finally {
    busy8 = false;
    if (again2) {
      again2 = false;
      setTimeout(checkFe2, 300);
    }
  }
}
var FMS_NAME = {
  0: "Notruf",
  1: "Einsatzbereit über Funk",
  2: "Einsatzbereit auf Wache",
  3: "Einsatz übernommen",
  4: "Am Einsatzort",
  5: "Sprechwunsch",
  6: "Nicht einsatzbereit",
  7: "Patient aufgenommen",
  8: "Am Transportziel",
  9: "Sonstiges"
};
function findForce2(e, name) {
  const n = norm3(name), list = (e.forces || []).filter((f) => !f.person);
  const ex = (e.forces || []).find((f) => norm3(f.fe2) === n || norm3(f.name) === n);
  if (ex) return ex;
  const m = matchForce(e, name);
  if (m) return m;
  const k = funkKey(name);
  if (!k) return null;
  const same2 = list.filter((f) => {
    const fk = funkKey(f.name);
    return fk && fk.nr === k.nr && (!k.place || !fk.place || fk.place === k.place);
  });
  return same2.length === 1 ? same2[0] : null;
}
function newForce(e, name, status2, t) {
  const v = vehFromCall(name), pr = personRole(name);
  const f = { id: uid(), t, name, ...v, status: status2, sec: null, funk: "", auftrag: "", fe2: name, ...pr ? personFields(pr) : {} };
  if (status2 !== "anfahrt") f.ankunft = t;
  (e.forces || (e.forces = [])).push(f);
  return f;
}
function applyUpdate(e, { kind, u, at: at3 }) {
  const t = Math.min(at3 || Date.now(), Date.now());
  if (kind === "book") {
    for (const name of u.fz) {
      const f = findForce2(e, name);
      if (f && f.status !== "ab") {
        f.fe2 || (f.fe2 = name);
        continue;
      }
      if (f) {
        f.status = "anfahrt";
        e.log.push({ id: uid(), t, text: `${forceLabel(f)}: erneut alarmiert (FE2)` });
        continue;
      }
      const nf = newForce(e, name, "anfahrt", t);
      e.log.push({ id: uid(), t, text: `${forceLabel(nf)}: nachalarmiert (FE2)` });
    }
    return;
  }
  const s = +u.status;
  if (!(s in FMS_NAME)) return;
  for (const name of u.fz) {
    let f = findForce2(e, name);
    if (!f) {
      if (![3, 4].includes(s)) continue;
      f = newForce(e, name, s === 4 ? "vorort" : "anfahrt", t);
      e.log.push({ id: uid(), t, text: `${forceLabel(f)}: per Status ${s} aufgenommen (FE2)` });
    }
    f.fe2 || (f.fe2 = name);
    const prev2 = f.status;
    let k = prev2;
    if (s === 3 && prev2 === "ab") k = "anfahrt";
    if (s === 4 && (prev2 === "anfahrt" || prev2 === "ab")) k = "vorort";
    if ((s === 1 || s === 2) && (prev2 !== "anfahrt" || f.fmsOut)) k = "ab";
    if (s === 3 || s === 4) f.fmsOut = true;
    f.fms = { s, t };
    if (k !== prev2) {
      f.status = k;
      if (k !== "anfahrt" && k !== "ab" && !f.ankunft) f.ankunft = t;
    }
    e.log.push({ id: uid(), t, text: `${forceLabel(f)}: Status ${s} – ${FMS_NAME[s]}${k !== prev2 && STATUS2[k].name !== FMS_NAME[s] ? " → " + STATUS2[k].name : ""}` });
    if (s === 0) toast(`NOTRUF (Status 0) von ${forceLabel(f)}!`, 2e4);
    if (s === 5) toast(`Sprechwunsch: ${forceLabel(f)}`, 8e3);
  }
}
function renderWaiting() {
  if (waiting.length) window.dispatchEvent(new Event("lk:alarm"));
  let box = document.getElementById("fe2Bar");
  if (!box) {
    const bar3 = document.getElementById("unitBar");
    if (!bar3) return;
    box = document.createElement("div");
    box.id = "fe2Bar";
    box.className = "fe2-bar";
    bar3.after(box);
    box.addEventListener("click", onWaitingClick);
  }
  const html = waiting.map((w) => `<div class="fe2-alarm" data-id="${esc(w.id)}"><span class="fe2-tag">FE2-Alarm ${hhmm2(w.at)}</span>
    <b>${esc(summary(w.r))}</b><span class="fe2-act"><button class="btn small primary" data-f="new">Als Einsatz anlegen</button><button class="btn small" data-f="drop">Verwerfen</button></span></div>`).join("");
  box.innerHTML = html;
  box.hidden = !waiting.length;
  let over = document.getElementById("fe2Over");
  if (!over) {
    if (!waiting.length) return;
    over = document.createElement("div");
    over.id = "fe2Over";
    over.className = "fe2-over";
    document.body.append(over);
    over.addEventListener("click", onWaitingClick);
  }
  over.innerHTML = waiting.length ? `<div><h2>ECHTER ALARM</h2>${html}<p>„Als Einsatz anlegen“ beendet die Übung.</p></div>` : "";
  over.hidden = !waiting.length;
}
async function onWaitingClick(ev) {
  const b = ev.target.closest("[data-f]");
  if (!b) return;
  const w = waiting.find((x) => x.id === b.closest("[data-id]").dataset.id);
  if (!w) return;
  if (b.dataset.f === "drop") {
    if (!await confirmDlg(`FE2-Alarm „${summary(w.r)}“ verwerfen? Er wird auf allen Tablets entfernt.`, "Verwerfen", true)) return;
    await take(w.id);
    waiting = waiting.filter((x) => x !== w);
    renderWaiting();
    ctx2.notify();
    return;
  }
  let claimed = false;
  let ok2 = false;
  try {
    ok2 = await ctx2.create(w.r, w.at, false, async () => {
      claimed = await claim(w.id);
      waiting = waiting.filter((x) => x !== w);
      renderWaiting();
      return claimed;
    });
  } catch (err) {
    console.error("FE2-Alarm anlegen:", err);
  }
  if (!claimed) return;
  await settle(w, ok2);
  if (!ok2) {
    toast("Einsatz konnte nicht angelegt werden – der Alarm steht wieder auf der Startseite", 8e3);
    checkFe2();
  }
}

// js/unit.js
var sb3 = null;
var chU = null;
var active = null;
var activeU = 0;
var online = [];
var members = [];
var ustate = "off";
var uebst = null;
var app = { open: () => {
}, home: () => {
} };
var following = null;
var poll = null;
var uerr = "";
var retryT = null;
var retryN = 0;
if (!prefs.devId) {
  prefs.devId = uid() + uid();
  savePrefs();
}
var U3 = () => prefs.unit;
var ROOM2 = () => U3().id + ":unit";
var unitReady = () => {
  var _a7;
  return !!(((_a7 = U3()) == null ? void 0 : _a7.id) && configured() && ustate === "ok");
};
var myUid = () => sb3 == null ? void 0 : sb3._uid;
var activeRoom = () => (active == null ? void 0 : active.room) || null;
var geholt = false;
var vorbei = (room4) => unitReady() && geholt && !!room4 && room4.startsWith(U3().id + ":") && room4 !== (active == null ? void 0 : active.room);
var uebLeitung = () => {
  var _a7, _b2, _c, _d;
  return (active == null ? void 0 : active.ueb) && active.room === ((_b2 = (_a7 = S.e) == null ? void 0 : _a7.sync) == null ? void 0 : _b2.room) ? { st: (uebst == null ? void 0 : uebst.room) === active.room ? uebst.st : null, ich: (_d = (_c = active.teil) == null ? void 0 : _c[myUid()]) != null ? _d : void 0 } : null;
};
var ohneMich = () => {
  var _a7;
  return !!((active == null ? void 0 : active.ueb) && active.teil && ((_a7 = U3()) == null ? void 0 : _a7.role) !== "guest" && !(myUid() in active.teil));
};
function setUeb(d, u) {
  if (d && u > ((uebst == null ? void 0 : uebst.u) || 0)) uebst = { ...d, u };
}
var isHost = () => !!active && !!myUid() && active.host === myUid();
var pendingCount = () => isFixed() ? members.filter((m) => m.status === "pending").length : 0;
var notHost = () => {
  var _a7, _b2;
  return !!active && ((_b2 = (_a7 = S.e) == null ? void 0 : _a7.sync) == null ? void 0 : _b2.room) === active.room && !isHost();
};
var inActive = () => {
  var _a7, _b2;
  return !!(active == null ? void 0 : active.room) && ((_b2 = (_a7 = S.e) == null ? void 0 : _a7.sync) == null ? void 0 : _b2.room) === active.room && !S.e.closed;
};
var isFixed = () => {
  var _a7;
  return ustate === "ok" && ["admin", "lead", "fixed"].includes((_a7 = U3()) == null ? void 0 : _a7.role);
};
var isAdmin = () => {
  var _a7;
  return ustate === "ok" && ["admin", "fixed"].includes((_a7 = U3()) == null ? void 0 : _a7.role);
};
function myName() {
  var _a7;
  const v = prefs.myVeh;
  if (prefs.devName) return prefs.devName;
  if (v) return v.label || v.text || ((_a7 = symbolById(v.sym)) == null ? void 0 : _a7.name) || "Fahrzeug";
  return "Tablet " + prefs.devId.slice(0, 4).toUpperCase();
}
var hhmm3 = (t) => new Date(t).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
async function initUnit(hooks4) {
  app = hooks4;
  initFe2({
    sb: () => sb3,
    unit: U3,
    fixed: () => isFixed(),
    active: () => active,
    notify: () => chU == null ? void 0 : chU.send({ type: "broadcast", event: "unit", payload: { type: "fe2" } }).catch(() => {
    }),
    create: (r, at3, auto, claim2) => {
      var _a7;
      return (_a7 = app.alarm) == null ? void 0 : _a7.call(app, r, at3, auto, claim2);
    }
  });
  if (prefs.unitActive) {
    active = prefs.unitActive.a;
    activeU = prefs.unitActive.u || 0;
  }
  render4();
  await connectUnit();
  follow(true);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") refresh();
  });
  window.addEventListener("online", refresh);
  setInterval(refresh, 12e4);
  setInterval(() => {
    if (active == null ? void 0 : active.ueb) fetchActive();
    if (isFixed()) {
      loadMembers();
      if (document.visibilityState === "visible") checkFe2();
    }
  }, 3e4);
}
async function connectUnit() {
  var _a7;
  disconnectUnit();
  if (!((_a7 = U3()) == null ? void 0 : _a7.id) || !configured()) return render4();
  ustate = "busy";
  uerr = "";
  render4();
  try {
    sb3 = await api();
  } catch (err) {
    return fail(sbError(err));
  }
  if (U3().uid && U3().uid === sb3._uid) {
    const { data: me, error: e0 } = await sb3.from("lk_members").select("status").eq("unit", U3().id).eq("uid", sb3._uid);
    if (!e0 && !(me == null ? void 0 : me.length)) {
      removed();
      return;
    }
  }
  const { data, error } = await sb3.rpc("lk_join", { p_unit: U3().id, p_key: U3().key, p_dev: myName() });
  if (error) {
    if (/ungültig|unbekannt/i.test(error.message) && U3().role === "guest") {
      guestDone();
      return;
    }
    if (/ungültig|unbekannt|abgeschaltet|gesperrt|Passwort festlegen/i.test(error.message)) {
      unitLost();
      ustate = "invalid";
      uerr = /abgeschaltet|gesperrt|Passwort festlegen/i.test(error.message) ? error.message : "";
      render4();
      return;
    }
    return fail(sbError(error));
  }
  prefs.unit = { ...U3(), name: data.name, role: data.role, uid: sb3._uid };
  savePrefs();
  if (data.status === "pending") {
    ustate = "pending";
    render4();
    clearInterval(poll);
    poll = setInterval(checkPending, 5e3);
    return;
  }
  if (data.status === "blocked") {
    unitLost();
    ustate = "blocked";
    render4();
    return;
  }
  clearInterval(poll);
  chU = sb3.channel(`lk:${U3().id}:u`, { config: { private: true, broadcast: { self: false }, presence: { key: myUid() } } });
  chU.on("broadcast", { event: "unit" }, ({ payload }) => onMsg(payload));
  chU.on("presence", { event: "sync" }, () => {
    online = Object.values(chU.presenceState()).map((a) => a[a.length - 1]).filter(Boolean);
    render4();
  });
  const ch = chU;
  chU.subscribe((s, err) => {
    if (ch !== chU) return;
    if (s === "SUBSCRIBED") {
      ustate = "ok";
      uerr = "";
      retryN = 0;
      clearTimeout(retryT);
      track2();
      render4();
    } else if (s === "CHANNEL_ERROR" || s === "TIMED_OUT") fail(s === "TIMED_OUT" ? "Live-Verbindung: Zeitüberschreitung" : "Live-Verbindung: " + ((err == null ? void 0 : err.message) ? sbError(err) : "getrennt"));
  });
  ustate = "ok";
  retryN = 0;
  await fetchActive();
  pullAs();
  if (isFixed()) {
    loadMembers();
    checkFe2();
  }
  pushAccPrefs();
  window.dispatchEvent(new Event("lk:unitok"));
}
var unitLost = () => window.dispatchEvent(new Event("lk:unitlost"));
async function checkPending() {
  var _a7;
  if (!sb3 || ustate !== "pending") return clearInterval(poll);
  const { data } = await sb3.from("lk_members").select("status,role").eq("unit", U3().id).eq("uid", myUid());
  const st = (_a7 = data == null ? void 0 : data[0]) == null ? void 0 : _a7.status;
  if (st === "ok") {
    clearInterval(poll);
    toast("Freigegeben – dieses Tablet ist jetzt mit der Einheit verbunden", 4e3);
    await connectUnit();
    follow(true);
  }
  if (st === "blocked") {
    clearInterval(poll);
    unitLost();
    ustate = "blocked";
    render4();
  }
  if (!st && U3().role === "guest") {
    clearInterval(poll);
    guestDone();
  }
}
function fail(msg) {
  ustate = navigator.onLine === false ? "offline" : "err";
  uerr = msg || "";
  render4();
  clearTimeout(retryT);
  retryT = setTimeout(() => {
    if (ustate === "err" || ustate === "offline") connectUnit();
  }, Math.min(15e3 * 2 ** retryN++, 12e4));
}
function disconnectUnit() {
  clearInterval(poll);
  clearTimeout(retryT);
  dropChannel(chU);
  chU = null;
  online = [];
  ustate = "off";
  geholt = false;
  gesehen3 = 0;
}
async function refresh() {
  var _a7;
  if (!((_a7 = U3()) == null ? void 0 : _a7.id) || !configured()) return;
  if (ustate !== "ok") return connectUnit();
  const { data, error } = await sb3.from("lk_members").select("status").eq("unit", U3().id).eq("uid", myUid());
  if (!(data == null ? void 0 : data[0]) || data[0].status !== "ok") {
    if (!error) unitLost();
    lostAccess();
    return connectUnit();
  }
  await fetchActive();
  pullAs();
  if (isFixed()) {
    loadMembers();
    checkFe2();
  }
  pushAccPrefs();
  window.dispatchEvent(new Event("lk:unitok"));
}
async function pushAccPrefs() {
  var _a7;
  if (((_a7 = U3()) == null ? void 0 : _a7.kind) !== "device" || !sb3 || ustate !== "ok") return;
  const o = {};
  for (const k of ACC_PREFS) if (prefs[k] !== void 0) o[k] = prefs[k];
  const j = JSON.stringify(o);
  if (j === prefs.accPrefsSent) return;
  let enc3;
  try {
    enc3 = await seal(o);
  } catch (e) {
    return;
  }
  const { error } = await sb3.rpc("lk_acc_prefs", { p_unit: U3().id, p_blob: enc3 });
  if (!error) {
    prefs.accPrefsSent = j;
    savePrefs();
  }
}
function guestDone() {
  var _a7, _b2, _c, _d;
  const n = ((_a7 = U3()) == null ? void 0 : _a7.name) || "Einheit";
  if (vehicleActive()) stopVehicle();
  if (((_c = (_b2 = S.e) == null ? void 0 : _b2.sync) == null ? void 0 : _c.unit) === ((_d = U3()) == null ? void 0 : _d.id)) app.home();
  leave(true);
  toast(`Gastzugang bei „${n}“ beendet – die Verbindung wurde getrennt`, 6e3);
}
function removed() {
  var _a7, _b2, _c, _d, _e;
  const n = ((_a7 = U3()) == null ? void 0 : _a7.name) || "Einheit";
  if (vehicleActive()) stopVehicle();
  if (((_c = (_b2 = S.e) == null ? void 0 : _b2.sync) == null ? void 0 : _c.unit) === ((_d = U3()) == null ? void 0 : _d.id)) app.home();
  leave(((_e = U3()) == null ? void 0 : _e.role) === "guest");
  toast(`Dieses Tablet wurde aus der Einheit „${n}“ entfernt oder das Konto wurde gelöscht. Zum erneuten Beitritt bitte mit einem Benutzerkonto anmelden.`, 7e3);
}
function lostAccess() {
  var _a7, _b2, _c;
  if (((_b2 = (_a7 = S.e) == null ? void 0 : _a7.sync) == null ? void 0 : _b2.unit) === ((_c = U3()) == null ? void 0 : _c.id)) {
    toast("Zugriff auf die Einheit wurde beendet", 5e3);
    app.home();
  }
}
function track2() {
  var _a7, _b2;
  if (!chU || ustate !== "ok") return;
  chU.track({ uid: myUid(), name: myName(), role: U3().role, room: ((_b2 = (_a7 = S.e) == null ? void 0 : _a7.sync) == null ? void 0 : _b2.room) || null, at: Date.now() }).catch(() => {
  });
}
async function loadMembers() {
  const { data } = await sb3.from("lk_members").select("uid,name,role,status,updated").eq("unit", U3().id);
  if (data) {
    members = data;
    render4();
    window.dispatchEvent(new Event("lk:afs"));
  }
}
async function fetchActive() {
  if (!sb3 || ustate !== "ok") return;
  const { data, error } = await sb3.from("lk_items").select("id,data,u,deleted").eq("room", ROOM2()).in("id", ["active", "ueb", "zu"]);
  if (error) return;
  const z = data == null ? void 0 : data.find((r2) => r2.id === "zu");
  if (z && !z.deleted && z.u !== zuU) {
    const d = await open(z.data).catch(() => null);
    if (d) {
      closeByRoom(d);
      zuU = z.u;
    }
  }
  sendClosed();
  const x = data == null ? void 0 : data.find((r2) => r2.id === "ueb"), r = data == null ? void 0 : data.find((r2) => r2.id === "active");
  if (x && !x.deleted) setUeb(await open(x.data).catch(() => null), x.u);
  if (r) setActive(r.deleted ? null : await open(r.data).catch(() => null), r.u);
  else setActive(null, 1);
  if (!geholt) {
    geholt = true;
    render4();
  }
  if (data.length) nachsehen();
}
var gesehen3 = 0;
async function nachsehen() {
  if (!isFixed() || Date.now() - gesehen3 < 6e5) return;
  gesehen3 = Date.now();
  try {
    closeByRoom(await abschluesse(sb3, active == null ? void 0 : active.room));
  } catch (e) {
    gesehen3 = 0;
  }
}
var zuU = 0;
var zuBusy = false;
function noteClosed(room4, t) {
  prefs.zuOffen = { ...prefs.zuOffen, [room4]: t };
  savePrefs();
  sendClosed();
}
var canReopen = () => {
  var _a7, _b2, _c;
  return !istLage(S.e) && (((_a7 = U3()) == null ? void 0 : _a7.id) ? isAdmin() : !((_c = (_b2 = S.e) == null ? void 0 : _b2.sync) == null ? void 0 : _c.room));
};
var reopenName = () => {
  var _a7;
  return ((_a7 = U3()) == null ? void 0 : _a7.accName) || myName();
};
async function runsForAll(e) {
  var _a7;
  await fetchActive();
  return !!active && ((_a7 = e.sync) == null ? void 0 : _a7.room) === active.room;
}
async function sendClosed() {
  var _a7;
  const neu = { ...prefs.zuOffen };
  if (zuBusy || !Object.keys(neu).length || !sb3 || !isFixed()) return;
  zuBusy = true;
  try {
    const { data, error } = await sb3.from("lk_items").select("data,u,deleted").eq("room", ROOM2()).eq("id", "zu");
    if (error) return;
    const old = data[0] && !data[0].deleted ? await open(data[0].data) : {};
    const all = Object.fromEntries(Object.entries({ ...old, ...neu }).filter((x) => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 50));
    const u = Math.max(Date.now(), (((_a7 = data[0]) == null ? void 0 : _a7.u) || 0) + 1);
    const r = await sb3.from("lk_items").upsert([{ unit: U3().id, room: ROOM2(), id: "zu", kind: "unit", data: await seal(all), u, deleted: false }]);
    if (r.error) return;
    for (const k of Object.keys(neu)) if (prefs.zuOffen[k] === neu[k]) delete prefs.zuOffen[k];
    savePrefs();
    chU == null ? void 0 : chU.send({ type: "broadcast", event: "unit", payload: { type: "zu" } }).catch(() => {
    });
  } catch (e) {
  } finally {
    zuBusy = false;
  }
}
function onMsg(p) {
  if ((p == null ? void 0 : p.type) === "active") open(p.data).then((d) => setActive(d, p.u), () => {
  });
  if ((p == null ? void 0 : p.type) === "ueb") open(p.data).then((d) => setUeb(d, p.u), () => {
  });
  if ((p == null ? void 0 : p.type) === "members") refresh();
  if ((p == null ? void 0 : p.type) === "zu") fetchActive();
  if ((p == null ? void 0 : p.type) === "as" && p.uid === myUid()) pullAs();
  if ((p == null ? void 0 : p.type) === "fe2") onHint(p);
}
function closeDialogs() {
  for (const b of document.querySelectorAll(".sheet-wrap .close, #planViewer [data-a=close]")) b.click();
}
function setActive(a, u) {
  var _a7, _b2, _c, _d, _e;
  if (u < activeU) return;
  const prev2 = active;
  if ((a == null ? void 0 : a.ueb) && prev2 && !prev2.ueb && prev2.host === myUid() && ((_b2 = (_a7 = S.e) == null ? void 0 : _a7.sync) == null ? void 0 : _b2.room) === prev2.room && !S.e.closed) {
    activeU = u;
    writeActive(prev2);
    return;
  }
  active = a;
  activeU = u;
  prefs.unitActive = { a, u };
  savePrefs();
  render4();
  track2();
  window.dispatchEvent(new Event("lk:unit"));
  if (!a && vehicleActive()) {
    stopVehicle(`Die AFS-Lage „${(prev2 == null ? void 0 : prev2.title) || ""}“ wurde beendet`);
    return;
  }
  if (!a && (prev2 == null ? void 0 : prev2.room)) closeByRoom({ [prev2.room]: true });
  if (!a && (prev2 == null ? void 0 : prev2.room) && ((_d = (_c = S.e) == null ? void 0 : _c.sync) == null ? void 0 : _d.room) === prev2.room) {
    toast(`„${prev2.title}“ wurde vom Host beendet`, 5e3);
    app.home();
    return;
  }
  if (a && !a.ueb && ((_e = S.e) == null ? void 0 : _e.ueb)) {
    closeDialogs();
    toast(`Echter Einsatz: ${a.title} – die Übung ist beendet`, 1e4);
  }
  if (a && prev2 && prev2.room === a.room && prev2.host !== a.host) {
    toast(a.host === myUid() ? "Du bist jetzt Host dieses Einsatzes" : `Host ist jetzt ${a.hostName}`, 4e3);
  }
  follow();
}
async function follow(force = false, forceFull = false) {
  var _a7, _b2, _c, _d;
  if (ustate !== "ok" || !(active == null ? void 0 : active.room) || ((_b2 = (_a7 = S.e) == null ? void 0 : _a7.sync) == null ? void 0 : _b2.room) === active.room || following === active.room) return;
  if (ohneMich() && force !== "hand") return;
  if (!force && prefs.unitFollowed === active.room) return;
  if (active.afs && ((_c = prefs.guestAs) == null ? void 0 : _c.kind) === "veh" && !forceFull) {
    prefs.unitFollowed = active.room;
    savePrefs();
    return openVehicle({ room: active.room, title: active.title, as: prefs.guestAs, myUid: myUid(), onEnd: () => app.home() });
  }
  following = active.room;
  prefs.unitFollowed = active.room;
  savePrefs();
  if (!((_d = S.e) == null ? void 0 : _d.ueb)) toast(`Eingebucht in ${active.ueb ? "die" : "Einsatz"} „${active.title}“`, 4e3);
  try {
    await join(active.room, U3().id, (id) => {
      app.open(id);
      addAsForce();
    });
  } finally {
    following = null;
  }
}
function asDlg(opt2 = {}) {
  return new Promise((res) => {
    let done2 = false;
    const cur = opt2.cur || {};
    const sh = sheet({ title: "Als Einheit eintragen", body: `<div class="hint">${opt2.guest ? "<b>Gast-Tablet:</b> Bitte zuerst eintragen, wer sich anmeldet. Damit wirst du in der Kräfteübersicht des Einsatzes geführt und kannst freigegeben werden." : "Wofür wird dieses Tablet genutzt? Die Angabe gilt dauerhaft und lässt sich unter <b>Einheit</b> ändern."}</div>
      <div class="list"><button class="list-btn" data-k="veh">🚒 Als Fahrzeug (Fahrzeugtyp und Funkrufname)</button>
      <button class="list-btn" data-k="person">👤 Als Person / Führungskraft (z. B. KBM, Kommandant)</button>
      <button class="list-btn" data-k="work">🗂️ Nur mitarbeiten (z. B. Lagekartenführer, Melder) – kein Eintrag in den Kräften</button></div>` });
    sh.onClose = () => {
      if (!done2) res(null);
    };
    sh.body.addEventListener("click", (ev) => {
      var _a7, _b2;
      const k = (_a7 = ev.target.closest("[data-k]")) == null ? void 0 : _a7.dataset.k;
      if (!k) return;
      done2 = true;
      sh.close();
      const key3 = cur.key || Math.random().toString(36).slice(2, 10);
      if (k === "veh") {
        (_b2 = app.vehicle) == null ? void 0 : _b2.call(app, (v) => {
          if (!v) return res(null);
          if (v === true) v = prefs.myVeh;
          res((v == null ? void 0 : v.label) ? { kind: "veh", typ: v.text || "", label: v.label, key: v.key || key3, sym: v.sym } : null);
        }, { required: true, title: "Als Fahrzeug eintragen", ok: "Weiter", hint: "Fahrzeug und Funkrufnamen mit Ort eintragen (z. B. Florian Taufkirchen 40/1)." });
      } else formDlg(k, cur.kind === k ? cur : {}, key3, res);
    });
  });
}
function formDlg(kind, p, key3, res) {
  const list = kind === "person" ? ROLES : WORK;
  const body = document.createElement("form");
  body.className = "form";
  body.onsubmit = (e) => e.preventDefault();
  body.innerHTML = `<label>Funktion<select class="input" name="typ">${list.map((r) => `<option ${r === p.typ ? "selected" : ""}>${esc(r)}</option>`).join("")}</select></label>
    <label>Name bzw. Funkrufname${kind === "work" ? " (freiwillig)" : ""}<input class="input" name="label" value="${esc(p.label && p.label !== p.typ ? p.label : "")}" placeholder="${kind === "person" ? "z. B. Kater Erding 1/1 oder KBM Müller" : "z. B. Max Mustermann"}"></label>`;
  let done2 = false;
  const sh = sheet({ title: kind === "person" ? "Als Person eintragen" : "Nur mitarbeiten", body, buttons: [
    { label: "Abbrechen" },
    { label: "Weiter", cls: "primary", onClick: () => {
      const f = new FormData(body), label = f.get("label").trim(), typ = f.get("typ");
      if (!label && kind === "person") {
        toast("Bitte Name oder Funkrufnamen eintragen", 3500);
        return false;
      }
      done2 = true;
      res({ kind, typ, label: label || typ, key: key3 });
    } }
  ] });
  sh.onClose = () => {
    if (!done2) res(null);
  };
}
function applyAs(as, u = Date.now()) {
  var _a7, _b2;
  prefs.guestAs = as;
  prefs.asU = u;
  prefs.devName = [as.label, as.typ].filter(Boolean).filter((x, i2, a) => a.indexOf(x) === i2).join(" · ");
  if (as.kind === "veh") prefs.myVeh = { key: ((_a7 = prefs.myVeh) == null ? void 0 : _a7.key) || as.key, sym: as.sym || ((_b2 = prefs.myVeh) == null ? void 0 : _b2.sym) || "fw-hlf", text: as.typ || "", label: as.label };
  else delete prefs.myVeh;
  savePrefs();
}
async function announceName() {
  var _a7;
  if (sb3 && ((_a7 = U3()) == null ? void 0 : _a7.id) && ustate === "ok") await sb3.rpc("lk_join", { p_unit: U3().id, p_key: U3().key, p_dev: myName() }).then(() => {
  }, () => {
  });
  track2();
  notifyMembers();
  pushAccPrefs();
}
function vehAsSaved() {
  const v = prefs.myVeh;
  if (!(v == null ? void 0 : v.label)) return;
  applyAs({ kind: "veh", typ: v.text || "", label: v.label, key: v.key, sym: v.sym });
  announceName();
}
async function changeAs() {
  var _a7;
  const as = await asDlg({ cur: prefs.guestAs });
  if (!as) return;
  applyAs(as);
  await announceName();
  toast(`Dieses Tablet: ${asText(as)}`, 3500);
  if (S.e) {
    delete ((_a7 = prefs).asIn || (_a7.asIn = {}))[S.e.id];
    savePrefs();
    addAsForce();
  }
}
async function fetchAs(id) {
  const { data } = await sb3.from("lk_items").select("data,u,deleted").eq("room", ROOM2()).eq("id", "as:" + id);
  const r = data == null ? void 0 : data[0];
  if (!r || r.deleted) return null;
  try {
    return { ...await open(r.data), _u: r.u };
  } catch (e) {
    return null;
  }
}
async function pullAs() {
  if (!sb3 || ustate !== "ok") return;
  const as = await fetchAs(myUid());
  if (!as || as._u <= (prefs.asU || 0)) return;
  const { _u, ...a } = as;
  applyAs(a, _u);
  await announceName();
  toast(`Dieses Tablet wurde zugeordnet: ${asText(a)}`, 5e3);
  if (S.e) addAsForce();
}
var linkT = null;
function linkMyVeh() {
  var _a7, _b2;
  const v = prefs.myVeh, e = S.e;
  if (!(v == null ? void 0 : v.label) || !((_a7 = e == null ? void 0 : e.forces) == null ? void 0 : _a7.length) || e.closed || ((_b2 = U3()) == null ? void 0 : _b2.role) === "guest") return;
  if (e.forces.some((f) => f.vehKey === v.key)) return;
  const f0 = matchForce(e, v.label);
  if (!f0) return;
  if (e.uebIch !== void 0 && e.uebIch !== f0.name) return;
  commit((e2) => {
    const f = e2.forces.find((x) => x.id === f0.id);
    if (!f || f.vehKey) return;
    f.vehKey = v.key;
    f.name = v.label;
    if (v.text) f.typ = v.text;
    e2.log.push({ id: uid(), t: Date.now(), text: `${v.label}: Tablet eingebucht` });
  });
}
onChange(() => {
  clearTimeout(linkT);
  linkT = setTimeout(() => {
    linkMyVeh();
    addAsForce();
  }, 400);
});
function addAsForce() {
  var _a7, _b2, _c;
  const g = prefs.guestAs, e = S.e, guest = ((_a7 = U3()) == null ? void 0 : _a7.role) === "guest";
  if (!(g == null ? void 0 : g.label) || !e || e.closed || !((_b2 = e.sync) == null ? void 0 : _b2.room) || g.kind === "work") return;
  if (g.kind === "veh" && !guest) return;
  if (((_c = prefs).asIn || (_c.asIn = {}))[e.id] || (e.forces || []).some((f) => f.guestKey === g.key)) return;
  prefs.asIn[e.id] = Date.now();
  const ids = Object.keys(prefs.asIn);
  if (ids.length > 30) delete prefs.asIn[ids.sort((a, b) => prefs.asIn[a] - prefs.asIn[b])[0]];
  savePrefs();
  const d = g.kind === "person" ? [1, 0, 0, 0] : TYPES[g.typ] || [0, 1, 2, 0];
  const txt2 = `${guest ? "Gast eingebucht" : "Eingebucht"}: ${g.label}${g.typ && g.typ !== g.label ? " (" + g.typ + ")" : ""}`;
  const f0 = g.kind === "veh" && matchForce(e, g.label);
  if (f0) return commit((e2) => {
    const f = e2.forces.find((x) => x.id === f0.id);
    if (!f) return;
    Object.assign(f, { guestKey: g.key, name: g.label, ...g.typ ? { typ: g.typ } : {} });
    e2.log.push({ id: uid(), t: Date.now(), text: txt2 + " – alarmierte Einheit übernommen" });
  });
  commit((e2) => {
    e2.forces || (e2.forces = []);
    e2.forces.push({ id: uid(), t: Date.now(), typ: g.typ || "", name: g.label, org: "fw", staerke: d.slice(0, 3), pa: d[3], status: "anfahrt", sec: null, funk: "", auftrag: "", guestKey: g.key, ...g.kind === "person" ? { person: true, sym: "fw-fk" } : {} });
    e2.log.push({ id: uid(), t: Date.now(), text: txt2 });
  });
}
async function writeActive(a) {
  const u = Math.max(Date.now(), activeU + 1);
  let enc3;
  try {
    enc3 = await seal(a);
  } catch (err) {
    toast(err.message, 6e3);
    return false;
  }
  const { error } = await sb3.from("lk_items").upsert([{ unit: U3().id, room: ROOM2(), id: "active", kind: "unit", data: enc3, u, deleted: !a }]);
  if (error) {
    toast("Einheit nicht erreichbar: " + error.message, 5e3);
    return false;
  }
  chU == null ? void 0 : chU.send({ type: "broadcast", event: "unit", payload: { type: "active", data: enc3, u } }).catch(() => {
  });
  setActive(a, u);
  return true;
}
var notifyMembers = () => chU == null ? void 0 : chU.send({ type: "broadcast", event: "unit", payload: { type: "members" } }).catch(() => {
});
async function beforeNew(alarm = false) {
  if (!unitReady()) return "local";
  await fetchActive();
  if (!active || alarm && active.ueb) return "new";
  if (active.ueb) return new Promise((res) => {
    const sh = sheet({
      title: "Es läuft eine Übung",
      body: `<div class="unit-active"><b>${esc(active.title)}</b><span>seit ${hhmm3(active.started)} · Host: ${esc(active.hostName)}</span></div>
        <div class="hint">Ein neuer Einsatz beendet die Übung auf allen Tablets und bucht sie in den Einsatz ein.</div>`,
      buttons: [
        { label: "Abbrechen" },
        { label: "Übung beitreten", onClick: () => {
          res("join");
          follow("hand");
        } },
        { label: "Übung beenden, Einsatz anlegen", cls: "primary", onClick: () => res("new") }
      ]
    });
    sh.onClose = () => res(null);
  });
  return new Promise((res) => sheet({
    title: "Es läuft bereits ein Einsatz",
    body: `<div class="unit-active"><b>${esc(active.title)}</b>${active.ort ? `<span>${esc(active.ort)}</span>` : ""}<span>seit ${hhmm3(active.started)} · Host: ${esc(active.hostName)}</span></div>
      <div class="hint">Solange dieser Einsatz offen ist, arbeiten alle Tablets der Einheit darin. Ein neuer Einsatz kann erst nach dem Beenden für alle gestartet werden.</div>`,
    buttons: [
      { label: "Nur auf diesem Tablet", onClick: () => res("local") },
      { label: "Abbrechen", onClick: () => res(null) },
      { label: "Beitreten", cls: "primary", onClick: () => {
        res("join");
        follow(true);
      } }
    ]
  }));
}
async function runningUnit() {
  if (unitReady()) await fetchActive();
  return active;
}
async function dropExercise() {
  if (!(active == null ? void 0 : active.ueb)) return null;
  const room4 = active.room;
  if (isFixed()) await Promise.race([sb3.rpc("lk_end_guests", { p_unit: U3().id }).then(() => {
  }, () => {
  }), new Promise((r) => setTimeout(r, 4e3))]);
  return room4;
}
async function uebTablets() {
  if (!isFixed()) return [];
  await loadMembers();
  const onl = new Set(online.map((o) => o.uid)), zeit = (m) => new Date(m.updated).getTime() || 0;
  return members.filter((m) => m.status === "ok" && m.role !== "guest" && (m.uid === myUid() || !/ · (Verwaltung|Berichte)$/.test(m.name || ""))).map((m) => ({ uid: m.uid, name: m.name || "Gerät", ich: m.uid === myUid(), on: m.uid === myUid() || onl.has(m.uid), t: zeit(m) })).sort((a, b) => b.ich - a.ich || b.on - a.on || b.t - a.t);
}
async function startForUnit(e, tablets = null) {
  const old = await dropExercise();
  e.sync = { room: U3().id + ":" + newRoom(), unit: U3().id };
  saveEinsatz(e);
  prefs.unitFollowed = e.sync.room;
  savePrefs();
  localStorage.removeItem("lk:sync:" + e.id);
  await connect(e);
  if (e.ueb) {
    await fetchActive();
    if (active && !active.ueb) {
      await sb3.from("lk_items").delete().eq("unit", U3().id).eq("room", e.sync.room);
      return false;
    }
  }
  const ok2 = await writeActive({ room: e.sync.room, title: e.title, ort: e.ort || "", started: Date.now(), host: myUid(), hostName: myName(), ...e.afs ? { afs: true } : {}, ...e.ueb ? { ueb: true } : {}, ...e.ueb && tablets ? { teil: Object.fromEntries([.../* @__PURE__ */ new Set([myUid(), ...tablets])].map((k) => [k, null])) } : {} });
  if (ok2) toast(e.ueb && tablets ? "Übung gestartet – die ausgewählten Tablets werden eingebucht" : `${e.ueb ? "Übung" : "Einsatz"} für die Einheit gestartet – alle Tablets werden eingebucht`, 4e3);
  if (ok2 && old) {
    notifyMembers();
    sb3.from("lk_items").delete().eq("unit", U3().id).in("room", [old, old + ":fs"]).then(() => {
    }, () => {
    });
  }
  setTimeout(fetchActive, 2500);
  return ok2;
}
async function still(room4) {
  await fetchActive();
  if ((active == null ? void 0 : active.room) === room4) return true;
  toast("Inzwischen läuft ein anderer Einsatz – nichts geändert", 5e3);
  return false;
}
async function endForAll() {
  if (!active) return;
  const room4 = active.room, offen2 = !active.ueb && inActive();
  if (!await confirmDlg(`${active.ueb ? "" : "Einsatz "}„${active.title}“ für alle Tablets beenden? Die Daten bleiben auf allen Geräten gespeichert, die Kopie auf dem Server wird gelöscht. Gast-Tablets werden komplett getrennt.${offen2 ? " Danach kann niemand mehr etwas ändern. Der Einsatz ist noch nicht abgeschlossen, in der Doku fehlen dann Unterschriften und Einsatzdaten." : " Danach kann niemand mehr etwas ändern."}`, "Beenden", true)) return;
  if (!await still(room4)) return;
  const t = active.title;
  if (inActive()) closeCurrent(`Einsatz beendet und abgeschlossen (${myName()})`);
  await flushed();
  await beforeEnd(room4);
  if (await writeActive(null)) {
    noteClosed(room4, Date.now());
    if (isFixed()) await sb3.rpc("lk_end_guests", { p_unit: U3().id });
    await sb3.from("lk_items").delete().eq("unit", U3().id).in("room", [room4, room4 + ":fs"]);
    notifyMembers();
    toast(`„${t}“ beendet`);
    app.home();
  }
}
async function handover(d) {
  if (!active || !await still(active.room)) return;
  if (inActive()) commit((e) => e.log.push({ id: uid(), t: Date.now(), text: `Host an ${d.name} übergeben` }));
  await writeActive({ ...active, host: d.uid, hostName: d.name });
}
async function takeover() {
  if (!active) return;
  const room4 = active.room;
  if (!await confirmDlg(`Host-Rolle von ${active.hostName} übernehmen? (z. B. wenn das Host-Tablet ausgefallen ist)`, "Übernehmen") || !await still(room4)) return;
  if (inActive()) commit((e) => e.log.push({ id: uid(), t: Date.now(), text: `Host übernommen von ${myName()}` }));
  await writeActive({ ...active, host: myUid(), hostName: myName() });
}
async function setMember(m, status2) {
  const { error } = await sb3.rpc("lk_set_member", { p_unit: U3().id, p_uid: m.uid, p_status: status2 });
  if (error) return toast(error.message, 4e3);
  const txt2 = { ok: "freigegeben", blocked: "gesperrt", pending: "Freigabe entzogen" }[status2];
  if (inActive()) commit((e) => e.log.push({ id: uid(), t: Date.now(), text: `Tablet ${m.name} ${txt2}` }));
  notifyMembers();
  await loadMembers();
  toast(`${m.name}: ${txt2}`);
}
async function guestLink() {
  const { data, error } = await sb3.rpc("lk_keys", { p_unit: U3().id, p_renew: false });
  if (error) {
    toast(error.message, 4e3);
    return null;
  }
  return `${location.origin + location.pathname}#unit=${encodeURIComponent(U3().id)}&k=${data.guest_key}&n=${encodeURIComponent(U3().name)}&e=${U3().ek}&g=1&sb=${encodeURIComponent(btoa(prefs.sb.url + "|" + prefs.sb.key))}`;
}
async function joinUnit(input) {
  const s = String(input || "").trim();
  const m = s.match(/unit=([^&\s]+)/), k = s.match(/[#&]k=([^&\s]+)/), n = s.match(/[#&]n=([^&\s]+)/), sbm = s.match(/sb=([^&\s]+)/), ek = s.match(/[#&]e=([A-Za-z0-9_-]{40,})/);
  if (!m || !k || !ek) return toast("Bitte den vollständigen, aktuellen Einladungslink einfügen", 4e3);
  const guest = /[#&]g=1/.test(s);
  if (guest || !prefs.guestAs) {
    const as = await asDlg({ guest, cur: guest ? null : prefs.guestAs });
    if (as) applyAs(as);
    else if (guest) return toast("Beitritt abgebrochen", 3e3);
  }
  if (sbm) {
    try {
      const [url, key3] = atob(decodeURIComponent(sbm[1])).split("|");
      if (url && key3) prefs.sb = { url, key: key3 };
    } catch (e) {
    }
  }
  prefs.unit = { id: decodeURIComponent(m[1]), key: k[1], ek: ek[1], name: n ? decodeURIComponent(n[1]) : "Einheit", role: null };
  delete prefs.unitActive;
  delete prefs.unitFollowed;
  active = null;
  activeU = 0;
  savePrefs();
  if (!configured()) return toast("Der Einladungslink enthält keine Verbindungsdaten. Bitte einen neuen Link geben lassen.", 5e3);
  await connectUnit();
  if (ustate === "ok") {
    toast(`Einheit „${U3().name}“: dieses Tablet ist als ${U3().role === "fixed" ? "Stammgerät" : "Gast"} verbunden`, 4e3);
    follow(true);
  } else if (ustate === "pending") toast("Beitritt angefragt – ein Stammgerät der Einheit muss dieses Tablet freigeben", 5e3);
  else if (ustate === "invalid") toast("Einladungslink ungültig oder erneuert", 5e3);
}
function nameDlg() {
  promptDlg("Name dieses Tablets", prefs.devName || myName(), "z. B. ELW 1 oder Gruppenführer HLF").then(async (v) => {
    if (v == null) return;
    prefs.devName = v;
    savePrefs();
    if (sb3 && U3()) await sb3.rpc("lk_join", { p_unit: U3().id, p_key: U3().key, p_dev: myName() });
    track2();
    notifyMembers();
    unitDlg();
  });
}
function leave(guest = false) {
  var _a7, _b2;
  if (!guest && sb3 && ((_a7 = U3()) == null ? void 0 : _a7.id)) sb3.rpc("lk_leave", { p_unit: U3().id }).then(() => {
  }, () => {
  });
  if (guest || ((_b2 = U3()) == null ? void 0 : _b2.role) === "guest") {
    delete prefs.sb;
    delete prefs.guestAs;
  }
  delete prefs.accPrefsSent;
  disconnectUnit();
  delete prefs.unit;
  delete prefs.unitActive;
  delete prefs.unitFollowed;
  active = null;
  members = [];
  savePrefs();
  render4();
  unitLost();
}
async function unitDlg() {
  var _a7, _b2, _c;
  if (!((_a7 = U3()) == null ? void 0 : _a7.id)) {
    const sh2 = sheet({ title: "Einheit", body: `<div class="hint">Eine <b>Einheit</b> verbindet die Geräte deiner Feuerwehr. Geräte der Einheit melden sich mit einem <b>Benutzerkonto</b> (Name + Passwort) an, das ein Admin angelegt hat. <b>Gast-Tablets</b> (z. B. Nachbarwehr, Kreisbrandmeister) kommen per Gast-Link und müssen freigegeben werden. Startet ein Gerät einen Einsatz, werden alle anderen automatisch eingebucht.</div>
      <div class="list"><button class="list-btn" data-a="login">👤 Mit Benutzerkonto anmelden (Name + Passwort)</button>
      <button class="list-btn" data-a="scan">📷 Als Gast beitreten: Einladungs-QR-Code scannen</button>
      <button class="list-btn" data-a="join">Einladungslink einfügen</button></div>` });
    sh2.body.addEventListener("click", async (ev) => {
      var _a8;
      const a = (_a8 = ev.target.closest("[data-a]")) == null ? void 0 : _a8.dataset.a;
      if (!a) return;
      sh2.close();
      if (a === "scan") {
        const t = await scanQR("Einladung scannen", (x) => /[#&]unit=/.test(x));
        if (t) joinUnit(t);
      }
      if (a === "join") {
        const c = await promptDlg("Einheit beitreten", "", "Einladungslink einfügen");
        if (c) joinUnit(c);
      }
      if (a === "login") loginDlg();
    });
    return;
  }
  if (ustate === "pending" || ustate === "blocked" || ustate === "invalid") {
    const msg = {
      pending: `Dieses Tablet (<b>${esc(myName())}</b>) wartet auf Freigabe. Ein Stammgerät der Einheit kann es unter <b>Einheit</b> freigeben.`,
      blocked: "Dieses Tablet wurde für die Einheit gesperrt.",
      invalid: uerr ? esc(uerr) : "Der Einladungslink ist ungültig oder wurde erneuert. Bitte mit einem Benutzerkonto anmelden oder einen neuen Link anfordern."
    }[ustate];
    const sh2 = sheet({ title: "Einheit " + U3().name, body: `<div class="hint">${msg}</div><div class="list">${ustate === "invalid" ? '<button class="list-btn" data-a="login">👤 Mit Benutzerkonto anmelden</button>' : ""}<button class="list-btn" data-a="retry">Erneut prüfen</button><button class="list-btn" data-a="name">Name dieses Tablets: ${esc(myName())}</button><button class="list-btn danger" data-a="leave">Einheit auf diesem Tablet verlassen</button></div>` });
    sh2.body.addEventListener("click", async (ev) => {
      var _a8;
      const a = (_a8 = ev.target.closest("[data-a]")) == null ? void 0 : _a8.dataset.a;
      if (!a) return;
      sh2.close();
      if (a === "retry") {
        await connectUnit();
        follow(true);
      }
      if (a === "login") loginDlg(true);
      if (a === "name") nameDlg();
      if (a === "leave") leave();
    });
    return;
  }
  if (ustate === "err" || ustate === "offline" || ustate === "busy") {
    const sh2 = sheet({ title: "Einheit " + U3().name, body: `<div class="hint">Dieses Tablet (${roleName(U3().role)}) ist gerade <b>${ustate === "busy" ? "beim Verbinden" : ustate === "offline" ? "offline" : "nicht mit der Einheit verbunden"}</b>.${uerr ? `<br>Grund: ${esc(uerr)}` : ""}</div>
      <div class="hint">Die App versucht es selbst erneut. Die Einheit und die Daten auf diesem Tablet bleiben erhalten.</div>
      <div class="list"><button class="list-btn" data-a="retry">Jetzt erneut verbinden</button><button class="list-btn" data-a="name">Name dieses Tablets: ${esc(myName())}</button><button class="list-btn danger" data-a="leave">Einheit auf diesem Tablet verlassen</button></div>` });
    sh2.body.addEventListener("click", async (ev) => {
      var _a8;
      const a = (_a8 = ev.target.closest("[data-a]")) == null ? void 0 : _a8.dataset.a;
      if (!a) return;
      sh2.close();
      if (a === "retry") {
        retryN = 0;
        await connectUnit();
        if (ustate === "ok") {
          toast("Mit der Einheit verbunden", 3e3);
          follow(true);
        } else unitDlg();
      }
      if (a === "name") nameDlg();
      if (a === "leave" && await confirmDlg(`Einheit „${U3().name}“ auf diesem Tablet verlassen?`, "Verlassen", true)) {
        leave();
        toast("Einheit verlassen");
      }
    });
    return;
  }
  if (isFixed()) await loadMembers();
  const host = isHost(), fixed = isFixed();
  let info = {};
  if (fixed) try {
    info = (await sb3.rpc("lk_info", { p_unit: U3().id })).data || {};
  } catch (e) {
  }
  const guestRow = (m) => fixed && m.role === "guest" && m.uid !== myUid();
  const onl = new Set(online.map((o) => o.uid));
  const inE2 = new Set(online.filter((o) => active && o.room === active.room).map((o) => o.uid));
  const list = fixed ? members.slice() : online.map((o) => ({ uid: o.uid, name: o.name, role: o.role, status: "ok" }));
  const order = { pending: 0, ok: 1, blocked: 2 };
  list.sort((a, b) => order[a.status] - order[b.status] || onl.has(b.uid) - onl.has(a.uid) || String(a.name).localeCompare(b.name));
  const st = { ok: "verbunden", busy: "verbinde…", err: "nicht erreichbar", offline: "offline", off: "nicht verbunden" }[ustate];
  const row = (m) => `<div class="dev-row ${m.status}" data-uid="${esc(m.uid)}"><span class="sdot ${onl.has(m.uid) ? inE2.has(m.uid) ? "in" : "on" : ""}"></span>
      <b>${esc(m.name || "Tablet")}</b>${m.uid === myUid() ? " <small>(dieses Tablet)</small>" : ""}
      ${active && m.uid === active.host ? '<span class="host-chip">Host</span>' : ""}
      <span class="role-chip ${m.role}">${roleName(m.role)}</span>
      <span class="dev-act">${m.status === "pending" ? '<small class="warn">wartet auf Freigabe</small>' : m.status === "blocked" ? "<small>gesperrt</small>" : `<small>${onl.has(m.uid) ? inE2.has(m.uid) ? "im Einsatz" : "online" : "offline"}</small>`}
      ${guestRow(m) ? (m.status === "pending" ? '<button class="btn small primary" data-m="ok">Freigeben</button><button class="btn small" data-m="blocked">Ablehnen</button>' : m.status === "ok" ? '<button class="btn small" data-m="blocked">Sperren</button>' : '<button class="btn small" data-m="ok">Entsperren</button>') + '<button class="btn small danger" data-m="remove">Entfernen</button>' : ""}</span></div>`;
  const hostCands = list.filter((m) => ["admin", "lead", "fixed"].includes(m.role) && m.status === "ok" && m.uid !== myUid() && onl.has(m.uid));
  const legacy = U3().role === "fixed";
  const body = `<div class="hint">Einheit <b>${esc(U3().name)}</b> · ${st} · ${U3().acc ? `angemeldet als <b>${esc(U3().accName || U3().acc)}</b>` : "dieses Tablet"}: ${roleName(U3().role)}</div>
    ${legacy && !info.has_admin ? `<div class="hint warn-box"><b>Neu: Benutzerkonten.</b> Lege zuerst in der Verwaltung (getrennte Anwendung) unter „Zugänge“ dein persönliches Admin-Konto an.</div>` : ""}
    ${legacy && info.has_admin ? '<div class="hint warn-box">Dieses Gerät nutzt noch einen alten Stammgerät-Link. Bitte mit einem Benutzerkonto anmelden – die alten Links werden bald abgeschaltet.</div><button class="btn primary" data-a="relogin">Mit Benutzerkonto anmelden</button>' : ""}
    ${active ? `<div class="unit-active"><b>${esc(active.title)}</b><span>seit ${hhmm3(active.started)} · Host: ${esc(active.hostName)}${host ? " (dieses Tablet)" : ""}</span></div>` : '<div class="hint">Kein Einsatz offen. Der nächste „Neuer Einsatz“ wird für alle Tablets gestartet.</div>'}
    <h4 class="sub">${fixed ? "Tablets der Einheit" : "Tablets online"}</h4>${fixed && list.filter((m) => m.status === "pending").length > 1 ? `<button class="btn primary" data-a="okall">Alle ${list.filter((m) => m.status === "pending").length} wartenden Geräte freigeben</button>` : ""}${list.map(row).join("") || '<div class="hint">Keine Tablets.</div>'}
    ${active && host && hostCands.length ? `<h4 class="sub">Host übergeben an</h4><div class="row wrap">${hostCands.map((d) => `<button class="btn" data-host="${esc(d.uid)}">${esc(d.name)}</button>`).join("")}</div>` : ""}
    <div class="list">
      ${active && ((_c = (_b2 = S.e) == null ? void 0 : _b2.sync) == null ? void 0 : _c.room) !== active.room ? '<button class="list-btn" data-a="open">Zum laufenden Einsatz</button>' : ""}
      ${active && !host && fixed ? '<button class="list-btn" data-a="take">Host-Rolle übernehmen</button>' : ""}
      ${active && host ? '<button class="list-btn danger" data-a="end">Einsatz für alle beenden</button>' : ""}
      ${fixed && active ? '<button class="list-btn" data-a="inv-guest">Gast-Tablet für diesen Einsatz einladen (Freigabe nötig)</button>' : ""}
      <button class="list-btn" data-a="as">Anmeldung dieses Tablets: ${esc(asText(prefs.guestAs))}</button>
      <button class="list-btn" data-a="name">Name dieses Tablets: ${esc(myName())}</button>
      ${U3().acc ? '<button class="list-btn" data-a="pw">Eigenes Passwort ändern</button>' : ""}
      <button class="list-btn danger" data-a="leave">${U3().acc ? `Abmelden (${esc(U3().accName || U3().acc)})` : "Einheit auf diesem Tablet verlassen"}</button>
    </div>`;
  const sh = sheet({ title: "Einheit", body, wide: true });
  sh.body.addEventListener("click", async (ev) => {
    var _a8;
    const mb = ev.target.closest("[data-m]");
    if (mb) {
      const m = list.find((x) => x.uid === mb.closest("[data-uid]").dataset.uid);
      if (!m) return;
      if (mb.dataset.m === "remove") {
        if (!await confirmDlg(`${m.name} aus der Einheit entfernen? Das Gast-Tablet wird getrennt.`, "Entfernen", true)) return;
        const { error } = await sb3.rpc("lk_remove_member", { p_unit: U3().id, p_uid: m.uid });
        if (error) return toast(sbError(error), 5e3);
        if (inActive()) commit((e) => e.log.push({ id: uid(), t: Date.now(), text: `Tablet ${m.name} entfernt` }));
        notifyMembers();
        sh.close();
        await loadMembers();
        unitDlg();
        return;
      }
      if (mb.dataset.m === "blocked" && m.status === "ok" && !await confirmDlg(`${m.name} sperren? Das Tablet verliert sofort den Zugriff auf Einheit und Einsätze.`, "Sperren", true)) return;
      sh.close();
      await setMember(m, mb.dataset.m);
      unitDlg();
      return;
    }
    const hb = ev.target.closest("[data-host]");
    if (hb) {
      sh.close();
      const d = list.find((x) => x.uid === hb.dataset.host);
      if (d) handover(d);
      return;
    }
    const a = (_a8 = ev.target.closest("[data-a]")) == null ? void 0 : _a8.dataset.a;
    if (!a) return;
    if (a === "inv-guest") {
      const l = await guestLink();
      if (!l) return;
      window.__lastInvite = l;
      showQR(
        "Gast-Tablet einladen",
        l,
        "Auf dem neuen Tablet in der App: ⋯ › Einheit › „Einladungs-QR-Code scannen“. Das Gast-Tablet muss danach hier freigegeben werden. Der Gastzugang endet automatisch mit dem Einsatz.",
        [
          { label: "Link teilen…", onClick: () => {
            var _a9;
            if (navigator.share) navigator.share({ title: `Lagekarte – Gast bei ${U3().name}`, url: l }).catch(() => {
            });
            else (_a9 = navigator.clipboard) == null ? void 0 : _a9.writeText(l).then(() => toast("Link kopiert"), () => toast(l, 8e3));
            return false;
          } },
          { label: "Fertig", cls: "primary" }
        ]
      );
      return;
    }
    sh.close();
    if (a === "okall") {
      for (const m of list.filter((x) => x.status === "pending")) await sb3.rpc("lk_set_member", { p_unit: U3().id, p_uid: m.uid, p_status: "ok" });
      if (inActive()) commit((e) => e.log.push({ id: uid(), t: Date.now(), text: `${list.filter((x) => x.status === "pending").length} Tablets freigegeben` }));
      notifyMembers();
      await loadMembers();
      unitDlg();
      return;
    }
    if (a === "open") follow("hand");
    if (a === "relogin") loginDlg(true);
    if (a === "pw") passwdDlg();
    if (a === "take") takeover();
    if (a === "end") endForAll();
    if (a === "name") nameDlg();
    if (a === "as") changeAs();
    if (a === "leave" && await confirmDlg(U3().acc ? `Auf diesem Gerät abmelden? Zum erneuten Anmelden werden Kontoname und Passwort gebraucht.` : `Einheit „${U3().name}“ auf diesem Tablet verlassen?`, U3().acc ? "Abmelden" : "Verlassen", true)) {
      leave();
      toast("Abgemeldet");
    }
  });
}
async function accLogin2(name, pw, k) {
  sb3 = await api();
  return signIn(name, pw, k, (unit3) => {
    var _a7;
    if (((_a7 = U3()) == null ? void 0 : _a7.id) && U3().id !== unit3) {
      disconnectUnit();
      delete prefs.unitActive;
      delete prefs.unitFollowed;
      active = null;
      activeU = 0;
    }
  });
}
function loginDlg(force = false) {
  var _a7;
  if (((_a7 = U3()) == null ? void 0 : _a7.id) && ustate === "ok" && !force) return unitDlg();
  const body = document.createElement("form");
  body.className = "form";
  body.onsubmit = (e) => e.preventDefault();
  body.innerHTML = `<div class="hint">Mit dem Benutzerkonto anmelden, das ein Admin in der <b>Verwaltung</b> angelegt hat.</div>
    <label>Kontoname<input class="input" name="name" autocomplete="username" autocapitalize="off"></label>
    <label>Passwort<input class="input" name="pw" type="password" autocomplete="current-password"></label>
    <div class="row wrap"><button type="button" class="btn small" data-link>Stattdessen Einladungslink einfügen (Gast)</button></div>`;
  let busy9 = false;
  const go = async (api2) => {
    var _a8, _b2;
    if (busy9) return false;
    const f = new FormData(body), name = String(f.get("name")).trim(), pw = String(f.get("pw"));
    if (!name || !pw) {
      toast("Bitte Kontoname und Passwort eingeben", 3500);
      return false;
    }
    if (!configured()) {
      toast("Keine Supabase-Verbindung eingerichtet", 5e3);
      return false;
    }
    const btn = (_a8 = api2.el) == null ? void 0 : _a8.querySelector(".btn.primary");
    busy9 = true;
    if (btn) {
      btn.disabled = true;
      btn.textContent = "Anmelden…";
    }
    const reset = () => {
      busy9 = false;
      if (btn) {
        btn.disabled = false;
        btn.textContent = "Anmelden";
      }
    };
    try {
      const r = await accLogin2(name, pw);
      (_b2 = api2.close) == null ? void 0 : _b2.call(api2);
      if (r.mustChange && !await firstPwDlg(r.k)) {
        leave();
        toast("Anmeldung abgebrochen – ohne eigenes Passwort ist kein Zugriff möglich", 5e3);
        return false;
      }
      if (!prefs.guestAs) {
        const as = await asDlg({ cur: null });
        if (as) applyAs(as);
      }
      await connectUnit();
      if (ustate === "ok") {
        toast(`Angemeldet als ${U3().accName} (${roleName(U3().role)}) · Einheit „${U3().name}“`, 4500);
        follow(true);
      } else unitDlg();
    } catch (err) {
      toast("Anmeldung fehlgeschlagen: " + ((err == null ? void 0 : err.message) || err), 6e3);
      reset();
    }
    return false;
  };
  const sh = sheet({ title: "Anmelden", body, buttons: [{ label: "Abbrechen" }, { label: "Anmelden", cls: "primary", onClick: go }] });
  body.querySelector('[name="pw"]').addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      go(sh);
    }
  });
  body.querySelector("[data-link]").addEventListener("click", async () => {
    sh.close();
    const c = await promptDlg("Einheit beitreten", "", "Einladungslink einfügen");
    if (c) joinUnit(c);
  });
}
function render4() {
  var _a7, _b2, _c, _d, _e, _f, _g;
  window.dispatchEvent(new Event("lk:heim"));
  const bar3 = $("#unitBar"), tag = $("#hostTag");
  const pending = isFixed() ? members.filter((m) => m.status === "pending").length : 0;
  const chip = $("#unitChip");
  if (chip) {
    const v = prefs.myVeh, vname = v ? v.label || v.text || "" : "", vsub = (v == null ? void 0 : v.label) && v.text && v.text !== v.label ? v.text : "";
    const label = !((_a7 = U3()) == null ? void 0 : _a7.id) ? "keine Einheit" : { pending: "wartet auf Freigabe", blocked: "gesperrt", invalid: "Link ungültig", err: "nicht erreichbar", offline: "offline", busy: "verbinde…" }[ustate] || `${online.length} online`;
    const sub = [vsub, ((_b2 = U3()) == null ? void 0 : _b2.id) ? `Einheit ${esc(U3().name)} · ${label}` : label].filter(Boolean).join(" · ");
    chip.innerHTML = `<div class="unit-show">${((_c = U3()) == null ? void 0 : _c.id) ? `<span class="sdot" data-state="${ustate}"></span>` : ""}<span class="uc-t"><b>${vname ? esc(vname) : "Kein Fahrzeug"}</b><small>${vname ? sub : "Fahrzeug in den Einstellungen festlegen" + (sub ? " · " + sub : "")}${pending ? ` · <b class="warn">${pending} Freigabe${pending > 1 ? "n" : ""} offen</b>` : ""}</small></span></div>`;
  }
  vehImage(ustate === "ok");
  const join2 = $("#joinBtn b");
  if (join2) {
    join2.textContent = ((_d = U3()) == null ? void 0 : _d.id) && ustate === "ok" ? "Einheit" : "Anmelden";
  }
  if (bar3) {
    bar3.innerHTML = ((_e = U3()) == null ? void 0 : _e.id) && active && ustate === "ok" ? `<button class="btn primary unit-go" data-go>${active.ueb ? "Laufende Übung" : "Laufender Einsatz"}: ${esc(active.title)} – ${ohneMich() ? "dieses Tablet ist nicht eingeteilt, trotzdem öffnen" : "öffnen"}</button>` : "";
    bar3.hidden = !bar3.innerHTML;
  }
  if (tag) {
    const inUnit = active && ((_g = (_f = S.e) == null ? void 0 : _f.sync) == null ? void 0 : _g.room) === active.room;
    tag.hidden = !inUnit;
    tag.textContent = (isHost() ? "Host" : "Einheit") + (pending ? ` · ${pending} ⚠` : "");
    tag.classList.toggle("me", isHost());
  }
}
document.addEventListener("click", (e) => {
  if (e.target.closest("[data-unit]") || e.target.closest("#hostTag")) unitDlg();
  if (e.target.closest("[data-go]")) follow("hand");
});

// js/feedback.js
init_state();
init_util();

// js/meldung.js
var KINDS = { bug: "🐞 Fehler", idea: "💡 Verbesserungsvorschlag", other: "💬 Sonstiges" };
function asText2(d) {
  return [
    `${KINDS[d.kind] || d.kind} – Führungsassistent`,
    d.area ? `Bereich: ${d.area}` : null,
    "",
    d.text,
    "",
    d.name ? `Von: ${d.name}` : null,
    d.ver ? `Version ${d.ver} · ${d.sys}` : null
  ].filter((x) => x != null).join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

// js/feedback.js
var QKEY = "lk:fbq";
var AREAS = {
  menu: "Startmenü",
  map: "Lagekarte",
  floor: "Grundriss",
  forces: "Kräfte",
  radio: "Funkskizze",
  weather: "Wetter",
  present: "Präsentation",
  afs: "AFS-Lage",
  afsdone: "AFS-Lage",
  doku: "Einsatzdoku"
};
var version = "?";
var queue2 = () => {
  try {
    return JSON.parse(localStorage.getItem(QKEY)) || [];
  } catch (e) {
    return [];
  }
};
var setQueue = (q) => {
  try {
    if (q.length) localStorage.setItem(QKEY, JSON.stringify(q));
    else localStorage.removeItem(QKEY);
  } catch (e) {
  }
};
var unitId2 = () => {
  var _a7;
  return (_a7 = prefs.unit) == null ? void 0 : _a7.id;
};
function area() {
  if (document.body.dataset.screen !== "editor") return "Startseite";
  return AREAS[document.body.dataset.mode] || document.body.dataset.mode || "";
}
function device() {
  var _a7, _b2;
  const ua = navigator.userAgent;
  const os = /iPad|Macintosh.*Mobile|Macintosh/.test(ua) && navigator.maxTouchPoints > 1 ? "iPad" : /iPhone/.test(ua) ? "iPhone" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows" : /Mac/.test(ua) ? "Mac" : "anderes";
  const osv = ((_a7 = ua.match(/OS (\d+)[._](\d+)/)) == null ? void 0 : _a7.slice(1).join(".")) || ((_b2 = ua.match(/Android (\d+(\.\d+)?)/)) == null ? void 0 : _b2[1]) || "";
  const br = /CriOS|Chrome/.test(ua) ? "Chrome" : /FxiOS|Firefox/.test(ua) ? "Firefox" : /Safari/.test(ua) ? "Safari" : "";
  const pwa = matchMedia("(display-mode: standalone)").matches || navigator.standalone ? "als App" : "im Browser";
  return `${os}${osv ? " " + osv : ""} · ${br} ${pwa} · ${screen.width}×${screen.height}`;
}
function myName2() {
  var _a7, _b2;
  return prefs.devName || ((_a7 = prefs.myVeh) == null ? void 0 : _a7.label) || ((_b2 = prefs.myVeh) == null ? void 0 : _b2.text) || "";
}
async function shrink2(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => {
      const i2 = new Image();
      i2.onload = () => res(i2);
      i2.onerror = rej;
      i2.src = url;
    });
    const f = Math.min(1, 1400 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * f);
    c.height = Math.round(img.naturalHeight * f);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    let q = 0.75, d = c.toDataURL("image/jpeg", q);
    while (d.length > 35e4 && q > 0.3) {
      q -= 0.15;
      d = c.toDataURL("image/jpeg", q);
    }
    return d;
  } finally {
    URL.revokeObjectURL(url);
  }
}
async function send(item) {
  const sb4 = await api();
  const { error } = await sb4.rpc("lk_fb_add", { p_unit: item.unit, p_data: await seal(item.data) });
  if (error) throw error;
}
var flushing2 = false;
async function flush() {
  if (flushing2 || !unitReady() || !navigator.onLine) return;
  const q = queue2();
  if (!q.length) return;
  flushing2 = true;
  const rest = [];
  let sent = 0;
  for (const it of q) {
    if (it.unit !== unitId2()) {
      rest.push(it);
      continue;
    }
    try {
      await send(it);
      sent++;
    } catch (e) {
      rest.push(it);
    }
  }
  setQueue(rest);
  flushing2 = false;
  if (sent) toast(sent === 1 ? "Wartende Rückmeldung wurde gesendet – danke!" : `${sent} wartende Rückmeldungen gesendet – danke!`, 3500);
}
function feedbackDlg() {
  const where = area();
  const ready = unitReady(), waiting2 = queue2().length;
  let image = null;
  const sh = sheet({
    title: "Fehler melden / Verbesserung vorschlagen",
    body: `<form class="form fb-form">
      <div class="seg-row fb-kind">${Object.entries(KINDS).map(([k, l], i2) => `<label class="seg-btn${i2 === 0 ? " on" : ""}"><input type="radio" name="kind" value="${k}" ${i2 === 0 ? "checked" : ""}>${l}</label>`).join("")}</div>
      <label>Was ist passiert bzw. was wünschst du dir?<textarea class="input" name="text" rows="6" placeholder="z. B. Beim Verschieben eines Zeichens im Grundriss springt es zurück. Schritte: …"></textarea></label>
      <label>Bereich der App<input class="input" name="area" value="${esc(where)}"></label>
      <label>Dein Name / Rückrufnummer (freiwillig)<input class="input" name="name" value="${esc(prefs.fbName || "")}" autocomplete="name"></label>
      <div class="fb-img"><label class="btn small">📷 Bildschirmfoto anhängen<input type="file" accept="image/*" hidden></label><span class="hint fb-img-name"></span></div>
      <label class="check"><input type="checkbox" name="tech" checked> Technische Angaben mitsenden <small>(Version ${esc(version)}, ${esc(device())})</small></label>
      <div class="hint">Bitte <b>keine Patienten-, Personen- oder Einsatzdaten</b> eintragen und auf Bildschirmfotos keine Namen oder Adressen zeigen. Die Meldung wird verschlüsselt und kann nur auf den Geräten des App-Betreuers gelesen werden.
      ${ready ? "" : "<br><b>Dieses Gerät ist gerade nicht mit der Einheit verbunden:</b> Die Meldung bleibt auf dem Gerät und wird automatisch gesendet, sobald die Verbindung steht."}
      ${waiting2 ? `<br>${waiting2} Meldung(en) warten noch auf das Senden.` : ""}</div></form>`,
    buttons: [{ label: "Abbrechen" }, { label: "Senden", cls: "primary", onClick: async (api2) => {
      var _a7;
      const f = new FormData(api2.body.querySelector("form"));
      const text = String(f.get("text") || "").trim();
      if (text.length < 5) {
        toast("Bitte kurz beschreiben, worum es geht");
        return false;
      }
      const name = String(f.get("name") || "").trim();
      if (name !== (prefs.fbName || "")) {
        prefs.fbName = name;
        savePrefs();
      }
      const data = {
        kind: f.get("kind"),
        text: text.slice(0, 5e3),
        area: String(f.get("area") || "").trim().slice(0, 80),
        name: name.slice(0, 120),
        dev: myName2().slice(0, 60),
        t: Date.now(),
        img: image
      };
      if (f.get("tech")) Object.assign(data, { ver: version, sys: device(), lvl: ((_a7 = S.e) == null ? void 0 : _a7.level) || "" });
      if (!unitId2()) return offerShare(data);
      const item = { id: uid(), unit: unitId2(), data };
      if (unitReady() && navigator.onLine) {
        try {
          await send(item);
          toast("Danke! Die Rückmeldung ist angekommen.", 3500);
          return;
        } catch (err) {
          toast("Senden nicht möglich (" + sbError(err) + ") – die Meldung wird später gesendet.", 6e3);
        }
      } else toast("Gespeichert – wird gesendet, sobald das Gerät mit der Einheit verbunden ist.", 4500);
      setQueue([...queue2(), item]);
    } }]
  });
  const form = sh.body.querySelector("form");
  form.addEventListener("change", async (e) => {
    var _a7;
    if (e.target.name === "kind") form.querySelectorAll(".fb-kind .seg-btn").forEach((l) => l.classList.toggle("on", l.querySelector("input").checked));
    if (e.target.type === "file") {
      const file = (_a7 = e.target.files) == null ? void 0 : _a7[0];
      if (!file) return;
      const lab = form.querySelector(".fb-img-name");
      lab.textContent = "wird vorbereitet…";
      try {
        image = await shrink2(file);
        lab.innerHTML = `<img src="${image}" alt=""> <a href="#" data-x>entfernen</a>`;
      } catch (e2) {
        image = null;
        lab.textContent = "Bild konnte nicht gelesen werden";
      }
      e.target.value = "";
    }
  });
  form.addEventListener("click", (e) => {
    if (e.target.closest("[data-x]")) {
      e.preventDefault();
      image = null;
      form.querySelector(".fb-img-name").textContent = "";
    }
  });
  setTimeout(() => form.querySelector("textarea").focus(), 60);
}
function offerShare(d) {
  const text = asText2(d);
  setTimeout(() => {
    const sh = sheet({
      title: "Keine Einheit eingerichtet",
      body: `<div class="hint">Dieses Gerät gehört zu keiner Einheit, deshalb kann die App die Meldung nicht selbst übermitteln. Du kannst sie als Text per Mail oder Nachricht weitergeben${d.img ? " (das Bild bitte separat anhängen)" : ""}.</div>
      <textarea class="input mono" rows="8" readonly>${esc(text)}</textarea>`,
      buttons: [
        { label: "Kopieren", onClick: () => {
          var _a7;
          (_a7 = navigator.clipboard) == null ? void 0 : _a7.writeText(text).then(() => toast("Text kopiert"), () => toast("Kopieren nicht möglich – bitte markieren"));
          return false;
        } },
        ...navigator.share ? [{ label: "Teilen…", cls: "primary", onClick: () => {
          navigator.share({ title: "Rückmeldung Führungsassistent", text }).catch(() => {
          });
        } }] : []
      ]
    });
    return sh;
  }, 250);
}
function initFeedback(ver) {
  version = ver;
  window.addEventListener("lk:unit", () => flush());
  window.addEventListener("online", () => setTimeout(flush, 3e3));
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) flush();
  });
  setTimeout(flush, 8e3);
}

// js/app.js
var import_fax = __toESM(require_fax());
init_util();

// js/anleitung.js
init_util();
var ORDNER = new URL("../anleitung/", import.meta.url).href;
function anleitungDlg(app2, titel) {
  const sh = sheet({
    title: titel,
    wide: true,
    body: "<p>Anleitung wird geladen…</p>",
    buttons: [{ label: "Zum Inhalt", onClick: (api2) => {
      api2.body.scrollTop = 0;
      return false;
    } }, { label: "Schließen", cls: "primary" }]
  });
  sh.el.classList.add("anl");
  sh.body.addEventListener("click", (e) => {
    const k = e.target.closest("[data-kap]");
    if (k) sh.body.querySelectorAll("h2")[+k.dataset.kap].scrollIntoView();
    const bild = e.target.closest("figure");
    if (bild) bild.classList.toggle("gross");
  });
  laden2(app2, sh);
  return sh;
}
async function laden2(app2, sh) {
  try {
    const res = await fetch(`${ORDNER}${app2}.html`);
    if (!res.ok) throw new Error(res.status);
    const html = (await res.text()).replace(/<img src="/g, `<img src="${ORDNER}`);
    sh.body.innerHTML = `<nav></nav>${html}`;
    sh.body.querySelector("nav").append(...[...sh.body.querySelectorAll("h2")].map((h, i2) => {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.kap = i2;
      b.textContent = h.textContent;
      return b;
    }));
  } catch (e) {
    sh.body.innerHTML = "<p>Die Anleitung ist auf diesem Gerät noch nicht gespeichert. Bitte einmal mit Internetverbindung öffnen.</p>";
  }
}

// js/neues.js
var BUILD = 151;
var NEUES = [
  { v: "2.22.0", d: "29.12.2026", t: [
    "Neu im Grundriss: Mit „PDF“ in der Werkzeugleiste legst du ein PDF oder Bild vom Gerät auf die Grundrissseite, als eigenes Blatt oder unter ein Geschoss, zum Beispiel eine Rettungskarte. Bei mehreren Seiten wählst du eine aus. In einem gemeinsamen Einsatz sehen es alle Tablets."
  ] },
  { v: "2.21.0", d: "29.12.2026", t: [
    "Neue Kachel „Rettungskarten“ auf der Startseite: Sie öffnet Euro Rescue mit den Rettungskarten der Fahrzeuge. Marke und Modell wählst du dort aus. Dafür braucht das Gerät Netz, ohne Netz hilft die App „Euro Rescue“, wenn sie installiert ist."
  ] },
  { v: "2.20.0", d: "29.12.2026", t: [
    "Checklisten in der Doku: Ein Admin legt jetzt für die ganze Einheit fest, ob und wie sie verwendet werden. Alle Tablets richten sich danach."
  ] },
  { v: "2.19.2", d: "29.12.2026", t: [
    "Ist die Lagekarte abgeschlossen oder vom Tablet gelöscht, wird auch die Doku dazu abgeschlossen. Bisher blieb sie manchmal in „Berichte“ als laufend stehen."
  ] },
  { v: "2.19.1", d: "29.12.2026", t: [
    "Auf der Startseite steht nur noch, woran gerade gearbeitet wird. Ältere Einsätze, die nie abgeschlossen wurden, findest du über den Knopf „Frühere, nicht abgeschlossene Einsätze“ darunter.",
    "Es genügt, einen gemeinsamen Einsatz auf einem Tablet abzuschließen. Tablets, die den Abschluss bisher verpasst haben, holen ihn nach, auch bei älteren Einsätzen."
  ] },
  { v: "2.19.0", d: "29.12.2026", t: [
    "Neu in der Doku: Checklisten zum Abhaken, jeder Haken mit Uhrzeit. Listen, die zum Einsatzstichwort passen, sind dunkel hervorgehoben. Alle Führungskräfte sehen denselben Stand und können gleichzeitig abhaken.",
    "Eigene Punkte lassen sich im Einsatz ergänzen, nicht nötige als „Entfällt“ markieren. Die Checkliste liegt als PDF bei den Protokollen.",
    "Lagekarte › Bereich › „Kreis mit Radius“: Radius wählen, Mitte antippen, fertig. Der Kreis lässt sich später verschieben und in der Größe ändern.",
    "Lagekarte › Mehr › „Messen“: Punkte antippen und die Strecke ablesen, ab drei Punkten auch die Fläche. Gemessenes wird nicht gespeichert.",
    "Beim Antippen von Schlauchleitungen, Wegen und Bereichen steht jetzt ihre Länge oder Fläche dabei."
  ] },
  { v: "2.18.0", d: "27.12.2026", t: [
    "Die App bietet beim Sichern die passende Datei an: für einen offenen Einsatz die Lage-Datei zum Weiterarbeiten, für einen abgeschlossenen die Archivdatei mit Fotos, Protokollen und Berichten.",
    "Archivdateien lassen sich über „Einsatz aus Datei öffnen“ ansehen, nur zum Lesen und nur auf diesem Gerät. Auch die Lagekarte mit Grundriss und Kräften ist dabei.",
    "Auf der Startseite stehen nur noch offene Einsätze. Abgeschlossene findest du in „Berichte“, dort öffnest du auch ihre Lagekarte.",
    "Die Kacheln der Startseite sind immer gleich groß, egal wie viele angezeigt werden.",
    "Die Karte auf der Startseite zeigt immer Taufkirchen und nicht mehr den Ort, der zuletzt angesehen wurde.",
    "Übung: Mit „Tablets auswählen“ bestimmst du, welche Tablets mitmachen. Die übrigen bleiben im normalen Betrieb."
  ] },
  { v: "2.17.0", d: "27.12.2026", t: [
    "Gemeinsame Doku: Fotos, Protokolle, Messungen und Einsatzdaten erscheinen jetzt auf den Tablets aller Führungskräfte. Was das HLF fotografiert, sieht der Einsatzleiter im MZF. Gäste sehen keine Fotos.",
    "Beim Abschließen unterschreibt der Einsatzleiter, wenn unsere Wehr laut Alarmfax örtlich zuständig ist, sonst der Einheitsführer. Beides lässt sich umstellen.",
    "Neue Kachel „Berichte“: gespeicherte Einsätze ansehen und einen Einsatzbericht als PDF erstellen. Tagebuchzeilen und Fotos für den Bericht einzeln anhaken.",
    "Im Einsatztagebuch stehen nur noch Einträge aus der Doku. Der Einsatzleiter wird aus der Funkskizze übernommen, der erste ab Einsatzbeginn. Änderungen auf der Karte, Statuswechsel und Wechsel der Abschnittsleitung stehen mit Uhrzeit und Tablet im neuen Logfile."
  ] },
  { v: "2.16.1", d: "26.12.2026", t: [
    "Alarmfax fotografieren: Liegt ein Schatten auf dem Blatt, liest die App jetzt auch den dunkleren Teil. Bisher konnten dadurch Straße, Schlagwort und Koordinaten fehlen.",
    "Die Einsatznummer oben rechts auf dem Fax wird übernommen.",
    "Straße und Koordinaten landen nicht mehr im Feld Objekt. Bei Landstraßen ohne Straßennamen übernimmt die App den Abschnitt, zum Beispiel „ED12 A-Dorf - B-Dorf“."
  ] },
  { v: "2.16.0", d: "23.12.2026", t: [
    "Die Lagekarte hat statt der schmalen Seitenleiste fünf große Knöpfe unten: Kräfte, Zeichen, Bereich, Weg / Linie und Mehr. Sie lassen sich auch mit Handschuhen treffen.",
    "Beim Zeichnen wählst du, was es ist, zum Beispiel Gefahrenbereich, Absperrung oder Schlauchleitung. Die Farbe kommt von selbst.",
    "Zeichen landen nicht mehr mehrfach auf der Karte: Einmal gesetzt ist fertig. Danach stehen unten kurz Rückgängig, Verschieben und Noch einmal.",
    "Karte gedrückt halten öffnet die Auswahl „Was ist hier?“ genau an dieser Stelle. In den Einstellungen lässt sich stattdessen ein Werkzeugrad einschalten.",
    "Mit zwei Fingern kurz auf die Karte tippen macht den letzten Schritt rückgängig.",
    "Am PC lässt sich die Lagekarte mit Tasten bedienen. Der Buchstabe steht klein auf dem Knopf, zum Beispiel B für Bereich.",
    "Beim Platzieren alarmierter Kräfte können bestimmte Fahrzeuge vorne stehen. Welche das sind, legen Admins und Führungskräfte in der Verwaltung mit dem Vorrang fest."
  ] },
  { v: "2.15.0", d: "23.12.2026", t: [
    "Die Verwaltung ist jetzt ganz vom Führungsassistenten getrennt: Kachel und Menüpunkt gibt es hier nicht mehr. Admins und Führungskräfte öffnen sie über ihre eigene Adresse oder ein eigenes Symbol auf dem Home-Bildschirm."
  ] },
  { v: "2.14.0", d: "23.12.2026", t: [
    "Abgeschlossene Einsätze lassen sich nicht mehr ändern. Lagekarte, Grundriss, Kräfte, Funkskizze, Einsatztagebuch und Doku sind dann nur noch zum Ansehen da, und zwar auf allen Tablets. Das gilt auch, wenn der Einsatz nur für alle Tablets beendet wurde. PDF und Export gehen weiterhin.",
    "War ein Tablet beim Abschluss ohne Netz, sperrt es den Einsatz, sobald es wieder verbunden ist.",
    "Versehentlich abgeschlossen? Ein Admin kann den Einsatz unter „Abgeschlossen · Export“ wieder öffnen. Das steht dann im Einsatztagebuch."
  ] },
  { v: "2.13.1", d: "23.12.2026", t: [
    "Alarmierte Fahrzeuge aus Alarmfax und FE2 stehen nicht mehr alle als LF 20 da. Steht das Fahrzeug mit Funkrufname und Typ in der Verwaltung, übernimmt die App diesen Typ. Sonst richtet sie sich nach der Zahl im Funkrufnamen, zum Beispiel 40 = HLF 20, 42 = HLF 10, 21 = TLF 3000.",
    "Auch Rüst- und Gerätewagen, Dekon, Messfahrzeuge und andere seltene Fahrzeuge werden am Funkrufnamen erkannt.",
    "THW-Einheiten („Heros“) aus dem Alarmfax erscheinen nicht mehr als Rettungswagen."
  ] },
  { v: "2.13.0", d: "23.12.2026", t: [
    "Drohnenflüge aus dem Flugcheck liegen jetzt als Flugprotokoll in der Einsatzdoku, neben Messprotokoll und Lagebesprechung. Das gilt nur für Einsätze und auf dem Gerät, auf dem der Flugcheck geführt wurde."
  ] },
  { v: "2.12.0", d: "23.12.2026", t: [
    "Neue Kachel „Flugcheck“ für die Drohne DJI Matrice 4T: Checkliste mit Ampel, Wetterprüfung und Flugbuch, auch ohne Netz.",
    "Auf Fahrzeug-Tablets erscheint die Kachel erst, wenn sie in der Verwaltung beim Fahrzeug angehakt ist."
  ] },
  { v: "2.11.0", d: "23.12.2026", t: [
    "In der Verwaltung lässt sich je Fahrzeug wählen, welche Kacheln auf der Startseite seines Tablets stehen. „Neuer Einsatz“ ist immer da."
  ] },
  { v: "2.10.0", d: "23.12.2026", t: [
    "Die QuickStart-Anleitung mit Bildern ist jetzt in der App: auf der Startseite unten „Anleitung“ oder im Einsatz über die Einstellungen. Sie geht auch ohne Netz.",
    "Ein Bild in der Anleitung antippen vergrößert es."
  ] },
  { v: "2.9.0", d: "23.12.2026", t: [
    "Ist in der Verwaltung ein Bild zu deinem Fahrzeug hinterlegt, zeigt das Tablet es auf der Startseite, auch ohne Netz."
  ] },
  { v: "2.8.0", d: "23.12.2026", t: [
    "Neue Startseite mit großen Kacheln: Neuer Einsatz, Feuerwehrpläne, Förderstrecke und Übung lassen sich auch mit Handschuhen treffen. Die Karte steht rechts über die ganze Höhe, hochkant unter dem Wetter.",
    "Die Kachel „Feuerwehrpläne“ zeigt, wie viele Pläne auf dem Gerät liegen. Förderstrecke und Verwaltung öffnen sich direkt von der Startseite."
  ] },
  { v: "2.7.1", d: "23.12.2026", t: [
    "Der weiße Streifen oben auf dem iPad (Uhrzeit, Akku) ist jetzt blau wie in der Förderstrecke."
  ] },
  { v: "2.7.0", d: "23.12.2026", t: [
    "Feuerwehrplan: Der Plan bleibt nach dem Zoomen so stehen, wie du ihn eingestellt hast. Doppeltippen zeigt wieder die ganze Seite.",
    "Neu im Feuerwehrplan: Mit „Notizen“ kannst du in den Plan zeichnen. Die Notizen bleiben nur auf diesem Gerät und verschwinden mit dem Einsatzende, ohne Einsatz beim Schließen des Plans."
  ] },
  { v: "2.6.0", d: "23.12.2026", t: [
    "Übungen lassen sich jetzt leiten: In der Verwaltung teilt ein Admin Tablets und Fahrzeuge ein, hält die Zeit an oder lässt sie schneller laufen, spielt Einlagen ein und alarmiert Fahrzeuge nach.",
    "Eigene Szenarien aus der Verwaltung stehen auch auf der Startseite unter „Übung“.",
    "Der gelbe Balken zeigt dein zugewiesenes Fahrzeug und ob die Übung pausiert."
  ] },
  { v: "2.5.1", d: "23.12.2026", t: [
    "In Lagekarte und Grundriss ist der Knopf ⋯ oben rechts wieder auf jedem iPad zu sehen. Hochkant stehen die Bereiche in einer eigenen Zeile."
  ] },
  { v: "2.5.0", d: "23.12.2026", t: [
    "Neu: Übungsmodus für Planspiele. Auf der Startseite „Übung“ antippen und Zimmerbrand, Verkehrsunfall oder kleine Gefahrgutlage wählen. Die alarmierten Fahrzeuge fahren von selbst auf der Lagekarte an.",
    "Übungen sind überall deutlich als ÜBUNG gekennzeichnet, stehen getrennt von den Einsätzen und lassen sich zusammen löschen.",
    "Kommt während einer Übung ein echter Alarm, geht er vor und die Übung endet."
  ] },
  { v: "2.4.0", d: "22.12.2026", t: [
    "Einsatzverlauf und Doku sind zusammengelegt: Es gibt nur noch ein Einsatztagebuch. Statusmeldungen, Zeichen der Lagekarte und eigene Einträge stehen in einer Liste und zusammen im PDF.",
    "Was du in der Doku einträgst, sehen jetzt alle Tablets des Einsatzes. Der Listen-Knopf auf der Lagekarte öffnet dasselbe Tagebuch.",
    "„Rückgängig“ löscht keine selbst geschriebenen Tagebucheinträge mehr."
  ] },
  { v: "2.3.2", d: "22.12.2026", t: [
    "Die Doku braucht keine PIN mehr, auch nicht für Einstellungen, zum Löschen oder für hochgeladene Einsätze. Nur wer noch einen alten, gesperrten Einsatz auf dem Tablet hat, gibt die bisherige PIN dort ein letztes Mal ein."
  ] },
  { v: "2.3.1", d: "22.12.2026", t: [
    "Die Reiter in den Feuerwehrplänen zeigen die Namen, die in der Verwaltung vergeben wurden."
  ] },
  { v: "2.3.0", d: "22.12.2026", t: [
    "Feuerwehrplan auf der Lagekarte: Die Karte mit den Objektdaten erscheint nur noch, wenn die Adresse des Einsatzes genau passt, nicht mehr beim Nachbargebäude. Andere Pläne öffnest du wie bisher über das FwP-Zeichen und kannst sie dort „Zum Einsatz nehmen“.",
    "Feuerwehrpläne zeigen ihre Plan-Nummer und lassen sich danach suchen.",
    "Kleine Anpassung für die Sicherung der Feuerwehrpläne in der Verwaltung."
  ] },
  { v: "2.2.0", d: "22.12.2026", t: [
    "Der Grundriss sieht jetzt aus wie eine Blaupause: helle Linien auf blauem Grund, auch in der Präsentation und beim Teilen als Bild. Über einem Feuerwehrplan und in der Doku bleibt er weiß.",
    "Kleine Anpassung für die neue Geräteliste in der Verwaltung."
  ] },
  { v: "2.1.0", d: "22.12.2026", t: [
    "Neue Verwaltung für Admins und Führungskräfte: Feuerwehrpläne, Zugänge, Fahrzeuge, Rückmeldungen und FE2 an einer Stelle pflegen, auch am PC. Zu finden unter ⋯ › Verwaltung.",
    "Im Führungsassistenten bleibt nur, was im Einsatz gebraucht wird: Pläne ansehen, Gäste freigeben, Host übergeben. Alles Administrative ist in die Verwaltung umgezogen.",
    "Bei „Mein Fahrzeug“ lassen sich die Fahrzeuge der Einheit einfach antippen."
  ] },
  { v: "2.0.0", d: "22.12.2026", t: [
    "Neue Versionsnummern: Die erste Stelle steht für einen großen Umbau, die zweite für eine neue Funktion, die dritte für behobene Fehler.",
    "Diese Liste „Was ist neu“ zeigt ab jetzt, was sich geändert hat.",
    "Lagekarte: Ein gezeichneter Bereich lässt sich direkt einem Einsatzabschnitt zuordnen (Stufe „Große Lage“). Fahrzeuge ohne Abschnitt, die darin stehen, kommen automatisch dazu.",
    "Förderstrecken aus der eigenen App erscheinen im Einsatz auf der Lagekarte.",
    "Feuerwehrpläne liegen zentral bei der Einheit. Der Gasschieberplan öffnet sich bei Gaseinsätzen von selbst.",
    "Rettungstreffpunkte im Wald stehen als grüne Schilder auf der Karte.",
    "Anmeldung mit eigenem Benutzerkonto.",
    "Navigation öffnet direkt Google Maps, doppelte Knöpfe sind entfernt.",
    "Behoben: Beim Abgleich zwischen Tablets und bei der Übernahme von Alarmen konnten Daten verloren gehen."
  ] }
];
var APP_VERSION = `${NEUES[0].v} (${BUILD})`;

// js/app.js
var NEWS_KEY = "lk:neues";
var showNews = () => {
  var _a7;
  newsDlg(NEWS_KEY, NEUES);
  (_a7 = $("#newsLink .badge")) == null ? void 0 : _a7.remove();
};
document.addEventListener("submit", (e) => e.preventDefault(), true);
function showHome() {
  var _a7;
  document.body.dataset.screen = "home";
  (_a7 = window.__lkUpdate) == null ? void 0 : _a7.call(window);
  disconnect();
  stopAfs();
  S.e = null;
  S.view = null;
  document.body.classList.remove("afs");
  applyLock();
  uebBalken();
  track2();
  render4();
  refreshPreview();
  homeListe();
}
var listeAlt = "";
function homeListe() {
  const jetzt2 = heimEinsaetze(vorbei), da = new Set(jetzt2.map((e) => e.id)), n = listEinsaetze().filter((e) => !e.closed && !da.has(e.id)).length;
  const html = einsatzKarten(jetzt2, "Kein laufender Einsatz auf diesem Gerät. Abgeschlossene findest du in „Berichte“.") + (n ? `<li class="frueher"><button class="btn small" data-act="frueher">Frühere, nicht abgeschlossene Einsätze (${n})</button></li>` : "");
  if (html !== listeAlt || !$("#einsatzList").children.length) $("#einsatzList").innerHTML = listeAlt = html;
}
window.addEventListener("lk:heim", () => {
  if (document.body.dataset.screen === "home") homeListe();
});
function einsatzKarten(all, leer) {
  const list = all.filter((e) => !e.ueb), ueb = all.filter((e) => e.ueb);
  const card = (e) => `
    <li class="card" data-id="${e.id}">
      <div class="card-main"><b>${esc(e.title)}${istLage(e) ? ' <span class="closed-chip">Archiv, nur lesbar</span>' : ""}</b><span><span class="lv-chip">${LEVELS[lvOf(e)].name}</span> ${esc(e.ort || "")}</span></div>
      <div class="card-meta">${fmtDateTime(e.closed || e.updated)}</div>
      <button class="icon-btn" data-act="more" aria-label="Optionen">${ICON.more}</button>
    </li>`;
  return (list.map(card).join("") || (ueb.length ? "" : `<li class="empty">${leer}</li>`)) + (ueb.length ? `<li class="ueb-head"><b>Übungen</b><button class="btn small danger" data-act="delueb">Alle Übungen löschen</button></li>${ueb.map(card).join("")}` : "");
}
function frueherDlg() {
  const da = new Set(heimEinsaetze(vorbei).map((e) => e.id)), all = listEinsaetze(), offen2 = all.filter((e) => !e.closed && !da.has(e.id));
  const sh = sheet({ title: "Frühere Einsätze auf diesem Gerät", wide: true, body: `${offen2.length ? `<h4 class="list-head">Nicht abgeschlossen</h4><p class="hint">Zum Weiterarbeiten antippen. Nach „Einsatz abschließen“ stehen sie in „Berichte“.</p><ul class="cards">${einsatzKarten(offen2, "")}</ul><h4 class="list-head">Abgeschlossen</h4>` : ""}
    <ul class="cards">${einsatzKarten(all.filter((e) => e.closed), "Keine abgeschlossenen Einsätze auf diesem Gerät.")}</ul>` });
  sh.body.addEventListener("click", (e) => {
    if (e.target.closest("[data-id], [data-act]")) {
      sh.close();
      einsatzTipp(e);
    }
  });
}
async function deleteUebungen(ids) {
  $("#dokuView").innerHTML = "";
  for (const id of ids) {
    deleteEinsatz(id);
    deleteSnaps(id);
  }
  showHome();
  await dokuLoeschen(ids);
}
$("#uebBtn").addEventListener("click", async () => {
  const run = await runningUnit();
  if (run && !run.ueb) return toast("Es läuft ein echter Einsatz – eine Übung ist gerade nicht möglich", 5e3);
  uebungDlg({ einheit: unitReady(), tablets: uebTablets, start: startUebung });
});
async function startUebung(sc, fz, alle2, tablets = null) {
  var _a7;
  const run = alle2 && await runningUnit();
  if (run && !run.ueb) return toast("Es läuft ein echter Einsatz – eine Übung ist gerade nicht möglich", 5e3);
  if (run && !await confirmDlg(`„${run.title}“ läuft noch. Beenden und die neue Übung starten?`, "Neue Übung starten")) return;
  const e = createEinsatz({ title: uebTitel(sc.name), ort: `${sc.strasse}, ${sc.ort}`, stichwort: sc.stichwort, level: newLevel() });
  applyFax(e, alarmVon(sc, fz), "Übungsalarm");
  einrichten(e, sc, fz);
  saveEinsatz(e);
  if (S.e) return deleteEinsatz(e.id);
  openEinsatz(e.id, true);
  if (alle2 && !await startForUnit(S.e, tablets)) {
    if (((_a7 = S.e) == null ? void 0 : _a7.id) === e.id) {
      delete S.e.sync;
      disconnect();
      showHome();
    }
    deleteEinsatz(e.id);
    toast("Die Übung wurde nicht für die Einheit gestartet", 5e3);
  }
}
$("#uebBar").addEventListener("click", async (ev) => {
  var _a7, _b2;
  if (!ev.target.closest("[data-ueb-end]")) return;
  if ((_a7 = S.e.sync) == null ? void 0 : _a7.room) return endForAll();
  const id = S.e.id;
  if (!await confirmDlg("Übung beenden?", "Beenden") || ((_b2 = S.e) == null ? void 0 : _b2.id) !== id) return;
  closeCurrent();
  showHome();
});
$("#einsatzList").addEventListener("click", einsatzTipp);
async function einsatzTipp(e) {
  if (e.target.closest("[data-act=frueher]")) return frueherDlg();
  if (e.target.closest("[data-act=delueb]")) {
    const ids = listEinsaetze().filter((x) => x.ueb).map((x) => x.id);
    if (await confirmDlg(`${ids.length === 1 ? "Die Übung" : `Alle ${ids.length} Übungen`} mit Fotos und Tagebuch von diesem Tablet löschen?`, "Löschen", true)) deleteUebungen(ids);
    return;
  }
  const li = e.target.closest("[data-id]");
  if (!li) return;
  const id = li.dataset.id;
  if (e.target.closest("[data-act=more]")) {
    const ein = loadEinsatz(id);
    const sh = sheet({ title: ein.title, body: `<div class="list">
      <button class="list-btn" data-a="open">Öffnen</button>
      <button class="list-btn" data-a="export">${sichernText(ein)}</button>
      <button class="list-btn danger" data-a="del">Löschen</button></div>` });
    sh.body.addEventListener("click", async (ev) => {
      var _a7;
      const a = (_a7 = ev.target.closest("[data-a]")) == null ? void 0 : _a7.dataset.a;
      if (!a) return;
      sh.close();
      if (a === "open") openEinsatz(id);
      if (a === "export") sichern(ein);
      if (a === "del" && await confirmDlg(`„${ein.title}“ endgültig löschen?`, "Löschen", true)) {
        if (ein.ueb) deleteUebungen([id]);
        else {
          deleteEinsatz(id);
          deleteSnaps(id);
          showHome();
        }
      }
    });
    return;
  }
  openEinsatz(id);
}
$("#newBtn").addEventListener("click", async () => {
  let fax2 = null;
  const mode = await beforeNew();
  if (!mode || mode === "join") return;
  const now = /* @__PURE__ */ new Date();
  const body = `<form class="form">
    <label>Einsatz / Stichwort<input class="input" name="title" placeholder="z. B. B3 Wohnungsbrand" autocomplete="off"></label>
    <label>Einsatzort<input class="input" name="ort" placeholder="Straße, Ort" autocomplete="off"></label>
    <div class="fax-box">
      <div class="row"><label class="btn fax-cam">📷 Alarmfax fotografieren<input type="file" accept="image/*" capture="environment" hidden data-a="faxcam"></label><label class="btn fax-pick">🖼 Bild / Screenshot wählen<input type="file" accept="image/*" hidden data-a="faxpick"></label><span class="hint fax-st">Wird auf dem iPad gelesen (offline), Foto wird nicht gespeichert.</span></div>
      <dl class="fax-res" hidden></dl>
      <details class="fax-raw" hidden><summary class="hint">Erkannten Text anzeigen</summary><pre></pre></details>
      <details><summary class="hint">Faxtext stattdessen einfügen</summary>
        <textarea class="input" name="fax" rows="4" placeholder="Faxtext einfügen…" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"></textarea>
        <button type="button" class="btn small" data-a="fax">Daten übernehmen</button></details></div>
    <div class="lv-pick"><span class="lv-pick-t">Umfang</span><div class="seg-row">${Object.entries(LEVELS).map(([k, l]) => `<label class="seg-btn${k === newLevel() ? " on" : ""}"><input type="radio" name="level" value="${k}" ${k === newLevel() ? "checked" : ""}>${lvBars(k)} ${l.name}</label>`).join("")}</div>
      <div class="hint lv-sub">${LEVELS[newLevel()].sub}. Weitere Module kannst du jederzeit im Einsatz zuschalten.</div></div>
    ${mode === "new" ? `<div class="lv-pick"><span class="lv-pick-t">Einsatzart</span><div class="seg-row"><label class="seg-btn on"><input type="radio" name="art" value="einzel" checked>Einzeleinsatz</label><label class="seg-btn"><input type="radio" name="art" value="afs">AFS-Lage (viele Einsatzstellen)</label></div>
      <div class="hint">AFS-Lage: Abschnittsführungsstelle verteilt Einsatzstellen an Fahrzeuge (Unwetter, Hochwasser). Fahrzeuge sehen nur ihre Aufträge.</div></div>` : ""}
    <div class="hint">Angelegt am ${fmtDateTime(now)}${mode === "new" ? " · wird für alle Tablets der Einheit gestartet, dieses Tablet ist Host" : ""}</div></form>`;
  sheet({
    title: "Neuer Einsatz",
    body,
    onOpen: (api2) => {
      const st = api2.body.querySelector(".fax-st"), fm = api2.body.querySelector("form");
      warmUp();
      fm.addEventListener("change", (ev) => {
        if (ev.target.name === "art") fm.querySelectorAll("[name=art]").forEach((i2) => i2.closest(".seg-btn").classList.toggle("on", i2.checked));
        if (ev.target.name !== "level") return;
        fm.querySelectorAll(".lv-pick .seg-btn").forEach((l) => l.classList.toggle("on", l.querySelector("input").checked));
        fm.querySelector(".lv-sub").textContent = LEVELS[ev.target.value].sub + ". Weitere Module kannst du jederzeit im Einsatz zuschalten.";
      });
      const use = (r, how, text = "") => {
        const raw = api2.body.querySelector(".fax-raw");
        raw.hidden = !text;
        raw.querySelector("pre").textContent = text;
        if (r == null ? void 0 : r._unreadable) {
          fax2 = null;
          st.textContent = how === "foto" ? "Fax nicht sicher lesbar – nichts übernommen. Bitte erneut fotografieren: Fax flach hinlegen, gerade von oben, formatfüllend, gut ausgeleuchtet, scharf (kurz antippen zum Fokussieren)." : "Text nicht lesbar – nichts übernommen.";
          return;
        }
        const n = r ? Object.values(r).filter(Boolean).length : 0;
        if (n < 2) {
          st.textContent = how === "foto" ? "Fax nicht lesbar – bitte gerade, formatfüllend und ohne Schatten fotografieren." : "Nichts erkannt – bitte prüfen.";
          return;
        }
        fax2 = r;
        const sw = String(r.schlagwort || "").replace(/^#?[A-Z]{1,3}\d{3,5}#/, "").replace(/#/g, " ").trim();
        fm.elements.title.value = [r.stichwort, sw].filter(Boolean).join(" – ") || fm.elements.title.value;
        fm.elements.ort.value = [r.strasse, r.ort].filter(Boolean).join(", ") || fm.elements.ort.value;
        const rows = [["Einsatz-Nr.", r.nr], ["Schlagwort", sw], ["Objekt", r.objekt], ["Koordinaten", r.koord ? `${r.koord.lat.toFixed(5)}, ${r.koord.lng.toFixed(5)} (${r.koord.src})` : r.koordText ? r.koordText + " – nicht lesbar" : ""], ["Prio", r.prio], ["Mitteiler", r.mitteiler], ["Einsatzmittel", r.einsatzmittel], ["Bemerkung", r.bemerkung]].filter((x) => x[1]);
        const dl = api2.body.querySelector(".fax-res");
        dl.hidden = false;
        dl.innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join("");
        st.textContent = `${n} Angaben erkannt – bitte kurz prüfen`;
        if (r.koord && !(r.strasse || r.ort) && navigator.onLine !== false) {
          st.textContent += " · Adresse wird aus den Koordinaten gesucht…";
          fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&accept-language=de&lat=${r.koord.lat.toFixed(5)}&lon=${r.koord.lng.toFixed(5)}`).then((x) => x.json()).then((g) => {
            const a = (g == null ? void 0 : g.address) || {}, str = [a.road, a.house_number].filter(Boolean).join(" "), ort = [a.postcode, a.village || a.town || a.city || a.municipality].filter(Boolean).join(" ");
            if (!fm.elements.ort.value.trim() && (str || ort)) fm.elements.ort.value = [str, ort].filter(Boolean).join(", ");
            st.textContent = `${n} Angaben erkannt – Einsatzort aus Koordinaten ergänzt, bitte prüfen`;
          }).catch(() => {
            st.textContent = `${n} Angaben erkannt – Einsatzort bitte eintragen`;
          });
        } else if (!(r.strasse || r.ort)) st.textContent = `${n} Angaben erkannt – Einsatzort nicht lesbar, bitte eintragen`;
      };
      api2.body.querySelectorAll("[data-a=faxcam],[data-a=faxpick]").forEach((inp) => inp.addEventListener("change", async (ev) => {
        const file = ev.target.files[0];
        ev.target.value = "";
        if (!file) return;
        st.textContent = "Fax wird gelesen…";
        try {
          const text = await readFaxImage(file, (m) => {
            if (m.status === "recognizing text") st.textContent = m.retry ? `Schwer lesbar – weiterer Versuch (gedreht/weicher)… ${Math.round(m.progress * 100)} %` : `Fax wird gelesen… ${Math.round(m.progress * 100)} %`;
            else if (/load/.test(m.status)) st.textContent = "Texterkennung wird vorbereitet…";
          });
          use(bestFax(text), "foto", text);
        } catch (err) {
          st.textContent = "Texterkennung fehlgeschlagen: " + err.message;
        }
      }));
      api2.body.querySelector("[data-a=fax]").addEventListener("click", () => {
        const ta = api2.body.querySelector("[name=fax]");
        if (!ta.value.trim()) return;
        use(bestFax(ta.value), "text");
        ta.value = "";
      });
    },
    buttons: [
      { label: "Abbrechen" },
      { label: "Anlegen", cls: "primary", onClick: (api2) => {
        const f = new FormData(api2.body.querySelector("form"));
        const title = f.get("title").trim();
        const level = LEVELS[f.get("level")] ? f.get("level") : newLevel();
        prefs.level = level;
        savePrefs();
        const e = createEinsatz({ title: title || "Einsatz " + now.toLocaleString("de-DE", { dateStyle: "short", timeStyle: "short" }), ort: f.get("ort").trim(), stichwort: (fax2 == null ? void 0 : fax2.stichwort) || "", level });
        if (fax2) applyFax(e, fax2);
        if (mode === "new" && f.get("art") === "afs") {
          e.afs = true;
          e.level = "gross";
          e.jobs = [];
          e.lastMode = "afs";
          saveEinsatz(e);
        }
        openEinsatz(e.id, true);
        if (mode === "new") startForUnit(S.e);
      } }
    ]
  });
});
fetch("demo/karte.jpg", { method: "HEAD" }).then((r) => {
  if (!r.ok) return;
  const b = document.createElement("button");
  b.className = "btn";
  b.textContent = "Demo: Taufkirchen";
  $(".home-foot").prepend(b);
  b.onclick = async () => {
    const blob = await (await fetch("demo/karte.jpg")).blob();
    const src = await new Promise((res) => {
      const fr = new FileReader();
      fr.onload = () => res(fr.result);
      fr.readAsDataURL(blob);
    });
    const e = createEinsatz({ title: "Demo – Taufkirchen (Vils)", ort: "Hierlhof, 84416 Taufkirchen (Vils)" });
    const c = [48.3445, 12.13], dLat = 230 / 111320 / 2, dLng = 140 / 74e3 / 2;
    e.map.base = "none";
    e.map.image = { src, w: 985, h: 1620, bounds: [[c[0] - dLat, c[1] - dLng], [c[0] + dLat, c[1] + dLng]], opacity: 1, name: "Demo" };
    saveEinsatz(e);
    openEinsatz(e.id);
  };
}).catch(() => {
});
$("#plansBtn").addEventListener("click", () => planLibDlg());
$("#fsBtn").addEventListener("click", () => {
  if (window.__lkLegacy) return toast("Die Förderstrecke läuft auf diesem Gerät nicht. Bitte am iPad oder Handy öffnen.", 5e3);
  try {
    window.sessionStorage.setItem("lk:vonFA", "1");
  } catch (e) {
  }
  location.href = "foerderstrecke/";
});
function openBerichte(doc, archiv) {
  if (window.__lkLegacy) return toast("Die Berichtsverwaltung läuft auf diesem Gerät nicht. Bitte am iPad oder PC öffnen.", 5e3);
  if (S.e) persist();
  location.href = "berichte/" + (doc ? "#e=" + encodeURIComponent(doc) + (archiv ? "&archiv=1" : "") : "");
}
$("#brBtn").addEventListener("click", () => openBerichte());
$("#rkBtn").addEventListener("click", () => {
  if (navigator.onLine === false) return toast("Kein Netz. Bitte die App „Euro Rescue“ auf dem Gerät öffnen, falls installiert.", 5e3);
  window.open("https://rescue.euroncap.com/", "_blank", "noopener");
});
$("#fcBtn").addEventListener("click", () => {
  if (window.__lkLegacy) return toast("Der Flugcheck läuft auf diesem Gerät nicht. Bitte am iPad oder Handy öffnen.", 5e3);
  location.href = "flugcheck/";
});
initPreview();
initHomeInfo();
initSaver();
window.addEventListener("lk:plans", () => renderMenu());
$("#joinBtn").addEventListener("click", () => loginDlg());
$("#syncBadge").addEventListener("click", () => unitDlg());
$("#importFile").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  try {
    if (await istDatei(file)) return await archivOeffnen(file);
    const raw = JSON.parse(await file.text()), snaps = raw == null ? void 0 : raw.snaps;
    if (raw) delete raw.snaps;
    const obj = importEinsatz(raw);
    await importSnaps(obj.id, snaps).catch(() => {
    });
    toast("Importiert: " + obj.title + ((snaps == null ? void 0 : snaps.length) ? ` (mit ${snaps.length} Aufzeichnungen)` : ""));
    if (document.body.dataset.screen === "editor") persist();
    showHome();
  } catch (err) {
    toast("Import fehlgeschlagen: " + err.message, 4e3);
  }
});
var mitArchiv = (e) => !!e.closed && darf() && !window.__lkLegacy;
var sichernText = (e) => istLage(e) ? "Archiv in „Berichte“ öffnen" : mitArchiv(e) ? "Archivdatei erstellen (mit Fotos und Protokollen)…" : "Lage als Datei sichern / teilen (.lagekarte)";
async function sichern(e) {
  if (istLage(e)) return openBerichte(VOR + docVon(e));
  if (!mitArchiv(e)) return exportJSON(e);
  if (navigator.onLine === false) return toast("Für die Archivdatei braucht es Internet, die Fotos liegen auf dem Server", 5e3);
  let doc;
  try {
    doc = await docZuLage(e);
  } catch (err) {
    return toast("Server nicht erreichbar: " + sbError(err), 6e3);
  }
  if (doc) return openBerichte(doc, true);
  if (await confirmDlg("Zu diesem Einsatz liegt auf dem Server keine Doku. Nur die Lage dieses Tablets als Datei sichern (ohne Fotos, nicht verschlüsselt)?", "Lage sichern")) exportJSON(e);
}
async function archivOeffnen(file) {
  if (window.__lkLegacy) return toast("Archivdateien lassen sich auf diesem Gerät nicht öffnen. Bitte am iPad oder PC öffnen.", 5e3);
  if (!darf()) return toast("Archivdateien öffnen nur Admins und Führungskräfte. Bitte zuerst anmelden.", 5e3);
  toast("Archivdatei wird geöffnet…", 6e4);
  const id = await importieren(file, (falsch) => promptDlg(falsch ? "Archivpasswort falsch, bitte noch einmal" : "Archivpasswort eingeben", "", "Passwort beim Erstellen der Datei"));
  if (id) openBerichte(id);
  else toast("Abgebrochen");
}
async function exportJSON(e) {
  const snaps = await exportSnaps(e.id);
  const blob = new Blob([JSON.stringify(snaps.length ? { ...e, snaps } : e)], { type: "application/json" });
  shareOrDownload(blob, safeName(e.title) + ".lagekarte.json");
}
function openEinsatz(id, fresh = false) {
  const e = loadEinsatz(id);
  if (!e) return toast("Einsatz nicht gefunden");
  setCurrent(e);
  if (!istLage(e)) einsatzOpened(e.id);
  document.body.dataset.screen = "editor";
  $("#eTitle").textContent = e.title;
  uebBalken(uebHost());
  applyLevel();
  setMode(e.afs ? "afs" : lvOf(e) === "doku" && !istLage(e) ? "doku" : "menu");
  connect(S.e);
  document.body.classList.toggle("afs", !!e.afs);
  if (e.afs) startAfs(e);
  startRecording();
  track2();
  render4();
  autoSearch = !!e.ort;
}
var uebHost = () => {
  var _a7, _b2;
  return !((_b2 = (_a7 = S.e) == null ? void 0 : _a7.sync) == null ? void 0 : _b2.room) || isHost();
};
function setMode(m) {
  var _a7, _b2, _c, _d, _e, _f;
  if (m === "doku" && S.e && istLage(S.e)) return openBerichte(VOR + docVon(S.e));
  if (S.e && !allowed(m) && !locked()) {
    setLevel(MODE_LV[m] === 2 ? "karte" : "gross", false);
    toast(`Umfang erweitert: ${LEVELS[lvOf(S.e)].name}`);
  }
  if (m !== "present") S.view = null;
  if (m === "map" || m === "floor") lastMapSub = m;
  document.body.dataset.mode = m;
  $$("#modeSeg button").forEach((b) => b.classList.toggle("on", b.dataset.mode === m || m === "floor" && b.dataset.mode === "map"));
  $$("#subSeg button").forEach((b) => b.classList.toggle("on", b.dataset.mode === m));
  if (S.e) {
    S.e.lastMode = m;
  }
  if (m === "menu") renderMenu();
  else if (m === "map") {
    const ask = autoSearch && !((_a7 = S.e) == null ? void 0 : _a7.map.center) && !((_b2 = S.e) == null ? void 0 : _b2.ziel);
    openMap();
    if (ask) locateEinsatz(S.e.ort).then((ok2) => {
      var _a8;
      if (!ok2 && document.body.dataset.mode === "map") (_a8 = $("#mapCtl [data-act=search]")) == null ? void 0 : _a8.click();
    });
    autoSearch = false;
  } else if (m === "floor") openFloor();
  else if (m === "forces") renderForces();
  else if (m === "afs") renderAfsView();
  else if (m === "afsdone") {
    renderAfsDone();
    wireAfs(geocode2);
  } else if (m === "radio") renderRadio();
  else if (m === "doku") openDoku();
  else if (m === "weather") {
    renderWeather();
    if (Date.now() - (((_d = (_c = S.e) == null ? void 0 : _c.weather) == null ? void 0 : _d.t) || 0) > 10 * 6e4) refreshWeather(false);
  } else {
    openMap();
    openFloor();
    renderPresent();
    if (((_e = S.e) == null ? void 0 : _e.afs) && Date.now() - (((_f = S.e.weather) == null ? void 0 : _f.t) || 0) > 10 * 6e4) refreshWeather(false);
  }
}
function bestFax(text) {
  if (!faxReadable(faxQuality(text))) return { _unreadable: true };
  const r = bestFaxRaw(text);
  for (const k of ["stichwort", "schlagwort", "strasse", "ort", "objekt", "mitteiler", "einsatzmittel", "nr"]) if (!fieldOk(r[k])) r[k] = "";
  return r;
}
var bestFaxRaw = (text) => mergeFax(parseAlarmFax(text), window.parseFax ? window.parseFax(text) : {});
var pendingFax = null;
function applyFax(e, r, src = "Alarmfax") {
  var _a7;
  pendingFax = { id: e.id, data: r };
  e.alarm = { prio: r.prio || "", nr: r.nr || "", schlagwort: r.schlagwort || "", stichwort: r.stichwort || "", strasse: r.strasse || "", ort: r.ort || "", objekt: r.objekt || "", einsatzmittel: r.einsatzmittel || "", ...r.zust ? { zust: r.zust } : {}, alarm: fmtDateTime(e.created) };
  if (r.koord) {
    e.alarm.koord = r.koordText || "";
    e.map.center = [+r.koord.lat.toFixed(6), +r.koord.lng.toFixed(6)];
    e.map.zoom = 18;
    e.ziel = [...e.map.center];
    preloadHyd(e.ziel);
  }
  if (r.funk) {
    e.el || (e.el = {});
    (_a7 = e.el).za || (_a7.za = String(r.funk).replace(/\s*\/\s*KW\s*=\s*/i, " · KW ").replace(/\s+/g, " ").trim());
  }
  e.forces || (e.forces = []);
  for (const name of String(r.einsatzmittel || "").split(/\s*,\s*/).filter(Boolean)) {
    const v = vehFromCall(name), pr = v.org !== "rd" && personRole(name);
    e.forces.push({ id: uid(), t: Date.now(), name, ...v, status: "anfahrt", sec: null, funk: "", auftrag: "", ...pr ? personFields(pr) : {} });
  }
  e.log.push({ id: uid(), t: Date.now(), text: `${src} übernommen${r.nr ? " – Einsatz-Nr. " + r.nr : ""}${e.forces.length ? ` · ${e.forces.length} Einsatzmittel` : ""}` });
  saveEinsatz(e);
}
async function alarmEinsatz(r02, at3, auto, claim2) {
  var _a7;
  const mode = await beforeNew(true);
  if (!mode || mode === "join") return false;
  if (claim2 && !await claim2()) {
    toast("Dieser Alarm wurde schon von einem anderen Tablet übernommen", 4e3);
    return false;
  }
  const r = { ...r02 };
  delete r._text;
  if (r02._text) {
    const t = bestFax(r02._text);
    if (!t._unreadable) {
      for (const [k, v] of Object.entries(t)) if (v && !r[k]) r[k] = v;
    }
  }
  const t0 = new Date(at3 || Date.now());
  const e = createEinsatz({ title: alarmTitle(r) || "FE2-Alarm " + t0.toLocaleString("de-DE", { dateStyle: "short", timeStyle: "short" }), ort: [r.strasse, r.ort].filter(Boolean).join(", "), stichwort: r.stichwort || "", level: newLevel() });
  e.created = Math.min(e.created, t0.getTime());
  try {
    applyFax(e, r, "FE2-Alarm");
  } catch (err) {
    deleteEinsatz(e.id);
    throw err;
  }
  if ((_a7 = S.e) == null ? void 0 : _a7.ueb) closeDialogs();
  if (S.e) showHome();
  openEinsatz(e.id, true);
  if (mode === "new") await startForUnit(S.e);
  if (auto) toast(`FE2-Alarm übernommen: ${e.title}`, 6e3);
  return true;
}
async function toJpegData(blob, max = 2400) {
  if (!blob) return null;
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise((res, rej) => {
      const i2 = new Image();
      i2.onload = () => res(i2);
      i2.onerror = rej;
      i2.src = url;
    });
    const k = Math.min(1, max / Math.max(img.width, img.height)), cv = document.createElement("canvas");
    cv.width = Math.round(img.width * k);
    cv.height = Math.round(img.height * k);
    const cx = cv.getContext("2d");
    cx.fillStyle = "#fff";
    cx.fillRect(0, 0, cv.width, cv.height);
    cx.drawImage(img, 0, 0, cv.width, cv.height);
    return { data: cv.toDataURL("image/jpeg", 0.82), w: cv.width, h: cv.height };
  } finally {
    URL.revokeObjectURL(url);
  }
}
async function buildReport() {
  const e = S.e;
  if (!e) return null;
  const pages = [];
  const add = async (title, p) => {
    try {
      const j = await toJpegData(await p);
      if (j) pages.push({ title, ...j });
    } catch (err) {
      console.warn("Bericht", title, err);
    }
  };
  const slim = lvOf(e) === "doku";
  if (!slim || e.map.objects.length || e.map.image) await add("Lagekarte", mapReportBlob());
  if (!slim || e.floors.some((f) => (f.items || []).length || (f.walls || []).length)) await add("Grundriss", floorsReportBlob());
  if ((e.forces || []).length || (e.sections || []).length) await add("Funkskizze / Einsatzabschnitte", radioReportBlob());
  const secName2 = (id) => {
    var _a7;
    return id === "el" ? "Einsatzleitung" : ((_a7 = (e.sections || []).find((s) => s.id === id)) == null ? void 0 : _a7.name) || "nicht zugeordnet";
  };
  const t = totals(e);
  const staerke = {
    rows: (e.forces || []).map((f) => {
      var _a7;
      return [forceLabel(f), secName2(f.sec), ((_a7 = STATUS2[f.status]) == null ? void 0 : _a7.name) || "", stText((f.staerke || [0, 0, 0]).map((z) => +z || 0)), String(+f.pa || 0)];
    }),
    total: `${stText(t.s)} · ${t.n} Einheiten vor Ort${t.pa ? ` · ${t.pa} PA-Träger` : ""}`
  };
  const wx = e.weather, wetter = (wx == null ? void 0 : wx.cur) ? [["Stand", fmtDateTime(wx.obs || wx.t)], ["Wetter", weatherLine(wx)], ["Quelle", [wx.src, wx.station].filter(Boolean).join(", ")], ...(wx.alerts || []).map((a) => ["Warnung", a.head || a.ev])].filter((x) => x[1]) : [];
  const karte = ohneAbgleich(e), klein = JSON.stringify(karte).length < 8e6;
  return { at: Date.now(), title: e.title, pages, staerke, wetter, ...klein ? { karte: JSON.parse(JSON.stringify(karte)) } : {} };
}
function openDoku() {
  const v = $("#dokuView");
  if (!S.e) return;
  let f = v.querySelector("iframe");
  if (f && f.dataset.e === S.e.id) return;
  v.innerHTML = '<iframe class="doku-frame" title="Einsatzdoku"></iframe>';
  f = v.querySelector("iframe");
  f.dataset.e = S.e.id;
  f.src = "doku/index.html#lk=" + S.e.id;
}
var dokuWait = [];
async function withDoku(fn) {
  if (!S.e) return;
  setMode("doku");
  if (istLage(S.e)) return;
  const get2 = () => {
    var _a7, _b2;
    return (_b2 = (_a7 = $("#dokuView iframe")) == null ? void 0 : _a7.contentWindow) == null ? void 0 : _b2.EDEmbed;
  };
  if (!get2()) await new Promise((r) => {
    dokuWait.push(r);
    setTimeout(r, 12e3);
  });
  const ed = get2();
  if (!ed) {
    toast("Die Dokumentation ist noch nicht bereit. Bitte gleich noch einmal versuchen.", 6e3);
    return;
  }
  return fn(ed);
}
async function closeEinsatz() {
  var _a7;
  const run = ((_a7 = S.e) == null ? void 0 : _a7.afs) ? jobCounts(S.e).run : 0;
  if (run && !await confirmDlg(`${run === 1 ? "Eine Einsatzstelle ist" : `${run} Einsatzstellen sind`} noch in Arbeit. Kurzberichte, die nach dem Abschluss kommen, werden nicht mehr übernommen.`, "Trotzdem abschließen", true)) return;
  withDoku((ed) => ed.close());
}
async function onClosed(id) {
  var _a7;
  if (!S.e || S.e.id !== id) return;
  if (!S.e.closed) {
    closeCurrent();
    if ((_a7 = S.e.sync) == null ? void 0 : _a7.room) noteClosed(S.e.sync.room, S.e.closed);
    capture(true).catch(() => {
    });
  }
  closedDlg(true);
}
var lockId = null;
function applyLock() {
  var _a7;
  const on = locked(), id = on ? S.e.id : null;
  document.body.classList.toggle("zu", on);
  if (id === lockId) return;
  const war = lockId;
  lockId = id;
  if (!on) {
    if (((_a7 = S.e) == null ? void 0 : _a7.afs) && S.e.id === war) startAfs(S.e);
    return;
  }
  $("#zuBar").textContent = `Abgeschlossen am ${fmtDateTime(S.e.closed)} – nur noch ansehen`;
  stopAfs();
  window.dispatchEvent(new Event("lk:zu"));
}
onChange(applyLock);
async function reopen() {
  var _a7, _b2, _c;
  const id = S.e.id, alle2 = ((_a7 = S.e.sync) == null ? void 0 : _a7.room) && await runsForAll(S.e);
  if (!await confirmDlg(`Einsatz wieder öffnen? ${alle2 ? "Alle Tablets können dann wieder Änderungen eintragen." : ((_b2 = S.e.sync) == null ? void 0 : _b2.room) ? "Er wurde schon für alle Tablets beendet und lässt sich deshalb nur noch auf diesem Tablet bearbeiten." : "Danach lässt er sich wieder bearbeiten."} Beim nächsten Abschließen wird neu unterschrieben.`, "Wieder öffnen", true)) return;
  if (((_c = S.e) == null ? void 0 : _c.id) !== id || !locked() || !canReopen()) return;
  if (alle2) noteClosed(S.e.sync.room, 0);
  else if (S.e.sync) {
    disconnect();
    delete S.e.sync;
  }
  reopenCurrent(`Einsatz wieder geöffnet (${reopenName()})`);
  toast("Der Einsatz ist wieder geöffnet", 4e3);
}
function closedDlg(fresh = false) {
  if (istLage(S.e)) {
    sheet({ title: "Archiv", body: `<p>Abgeschlossen am ${fmtDateTime(S.e.closed)}. Diese Lagekarte stammt aus einer Archivdatei, ist nur lesbar und liegt nur auf diesem Gerät. Fotos, Protokolle und Berichte stehen in „Berichte“.</p>`, buttons: [{ label: "Schließen" }, { label: "In „Berichte“ öffnen", cls: "primary", onClick: () => sichern(S.e) }] });
    return;
  }
  const forAll = unitReady() && isHost();
  const sh = sheet({ title: fresh ? "Einsatz abgeschlossen" : "Abgeschlossener Einsatz", body: `
    <div class="hint">${fresh ? "Das Einsatztagebuch mit Lagekarte, Grundriss, Funkskizze, Stärkemeldung und Wetter ist erstellt. Ist OneDrive eingerichtet, lädt die Doku den Einsatzordner automatisch hoch." : `Abgeschlossen am ${fmtDateTime(S.e.closed)}.`} Zusätzlich kannst du die Daten hier aufs Gerät speichern:</div>
    <div class="list">
      <button class="list-btn" data-a="zip">Einsatzordner als ZIP speichern (Tagebuch-PDF, Fotos, Protokolle)</button>
      <button class="list-btn" data-a="json">${sichernText(S.e)}</button>
      ${forAll ? '<button class="list-btn danger" data-a="end">Einsatz für alle Tablets beenden</button>' : ""}
      ${canReopen() ? '<button class="list-btn" data-a="auf">Einsatz wieder öffnen…</button>' : ""}
    </div>${canReopen() ? "" : '<div class="hint">Versehentlich abgeschlossen? Ein Admin kann den Einsatz auf seinem Tablet wieder öffnen.</div>'}`, buttons: [{ label: "Fertig", cls: "primary" }] });
  sh.body.addEventListener("click", (ev) => {
    var _a7;
    const a = (_a7 = ev.target.closest("[data-a]")) == null ? void 0 : _a7.dataset.a;
    if (!a) return;
    if (a === "zip") withDoku((ed) => ed.zip());
    if (a === "json") sichern(S.e);
    if (a === "end") {
      sh.close();
      endForAll();
    }
    if (a === "auf") {
      sh.close();
      reopen();
    }
  });
}
var LEVELS = {
  doku: { n: 1, name: "Doku", sub: "Nur Dokumentation: Fotos, Einsatztagebuch, Messprotokoll" },
  karte: { n: 2, name: "Lagekarte", sub: "Lagekarte mit Grundriss, Feuerwehrplänen und Doku" },
  gross: { n: 3, name: "Große Lage", sub: "Alles: zusätzlich Kräfte, Funkskizze, Wetter und Präsentation" }
};
var MODE_LV = { afs: 1, afsdone: 1, menu: 1, doku: 1, map: 2, floor: 2, forces: 3, radio: 3, weather: 3, present: 3 };
function lvOf(e) {
  return LEVELS[e == null ? void 0 : e.level] ? e.level : "gross";
}
function newLevel() {
  return LEVELS[prefs.level] ? prefs.level : "karte";
}
var allowed = (m) => (MODE_LV[m] || 1) <= LEVELS[lvOf(S.e)].n;
var lvBars = (k) => `<span class="lv-bars">${[1, 2, 3].map((i2) => `<i class="${i2 <= LEVELS[k].n ? "on" : ""}"></i>`).join("")}</span>`;
function applyLevel() {
  if (!S.e) return;
  const lv = lvOf(S.e);
  document.body.dataset.level = lv;
  $("#levelBtn").innerHTML = `${lvBars(lv)}<span>${LEVELS[lv].name}</span>${lv !== "gross" ? "<b>+</b>" : ""}`;
  $("#levelBtn").title = lv === "gross" ? "Umfang ändern" : "Weitere Module zuschalten";
  const md = document.body.dataset.mode;
  if (document.body.dataset.screen === "editor" && md && !allowed(md)) setMode(lv === "doku" ? "doku" : "menu");
}
function setLevel(lv, go = true) {
  if (!S.e || !LEVELS[lv] || lvOf(S.e) === lv || refuse()) return;
  const up = LEVELS[lv].n > LEVELS[lvOf(S.e)].n;
  commit((x) => {
    x.level = lv;
    x.log.push({ id: uid(), t: Date.now(), text: `${up ? "Lage erweitert" : "Umfang reduziert"}: ${LEVELS[lv].name}` });
  });
  applyLevel();
  if (go) setMode(lv === "doku" ? "doku" : "menu");
}
function levelDlg() {
  if (!S.e || refuse()) return;
  const cur = lvOf(S.e);
  const sh = sheet({ title: "Umfang des Einsatzes", body: `
    <div class="hint">Für kleine Einsätze reicht oft die Doku oder die Lagekarte. Bei größeren Lagen schaltest du weitere Module dazu. Es geht nichts verloren: beim Zurückstufen werden Bereiche nur ausgeblendet.</div>
    <div class="list lv-list">${Object.entries(LEVELS).map(([k, l]) => `<button class="list-btn lv-opt${k === cur ? " on" : ""}" data-lv="${k}">${lvBars(k)}<span><b>Stufe ${l.n}: ${l.name}</b><small>${l.sub}</small></span>${k === cur ? "<em>aktuell</em>" : ""}</button>`).join("")}</div>
    ${unitReady() ? '<div class="hint">Die Stufe gilt für alle verbundenen Tablets dieses Einsatzes.</div>' : ""}` });
  sh.body.addEventListener("click", (ev) => {
    var _a7;
    const k = (_a7 = ev.target.closest("[data-lv]")) == null ? void 0 : _a7.dataset.lv;
    if (!k) return;
    sh.close();
    setLevel(k);
  });
}
$("#levelBtn").addEventListener("click", levelDlg);
var autoSearch = false;
var lastMapSub = "map";
var TI = (d) => `<svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
var TILE_ICONS = {
  afs: TI('<path d="M4 21V4h11l-1 4 1 4H6"/><circle cx="17" cy="17" r="3"/><path d="M17 14v-2M17 22v-2M14 17h-2M22 17h-2"/>'),
  map: TI('<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z"/><path d="M9 4v14M15 6v14"/>'),
  floor: TI('<rect x="3" y="4" width="18" height="16"/><path d="M3 12h9v8M12 4v4"/>'),
  forces: TI('<rect x="2" y="7" width="15" height="9" rx="1"/><path d="M17 10h3l2 3v3h-5"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="17.5" cy="17.5" r="1.8"/>'),
  radio: TI('<rect x="9" y="3" width="6" height="5" rx="1"/><path d="M12 8v3M5 14v-3h14v3"/><rect x="2" y="14" width="6" height="5" rx="1"/><rect x="9" y="14" width="6" height="5" rx="1"/><rect x="16" y="14" width="6" height="5" rx="1"/>'),
  weather: TI('<path d="M3 8h11a3 3 0 1 0-3-3"/><path d="M3 12h16a3 3 0 1 1-3 3"/><path d="M3 16h8"/>'),
  doku: TI('<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5M8 13h8M8 17h5"/><circle cx="15.5" cy="16.5" r="0"/>'),
  present: TI('<rect x="2" y="4" width="20" height="13" rx="1"/><path d="M12 4v13M8 21h8M12 17v4"/>'),
  plans: TI('<path d="M4 3h11l5 5v13H4z"/><path d="M15 3v5h5"/><rect x="7" y="11" width="10" height="7"/><path d="M7 14h5v4"/>'),
  afsdone: TI('<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>'),
  log: TI('<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>'),
  rec: TI('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/>')
};
function renderMenu() {
  var _a7;
  if (!S.e || document.body.dataset.mode !== "menu") return;
  const e = S.e, t = totals(e);
  const rooms = e.floors.flatMap((f) => f.items.filter((i2) => i2.type === "room"));
  const done2 = rooms.filter((r) => {
    var _a8;
    return (((_a8 = r.search) == null ? void 0 : _a8.n) || 0) > 0;
  }).length;
  const veh = e.map.objects.filter((o) => o.kind === "symbol").length;
  const pool = poolCount(), last2 = e.log.reduce((a, l) => l.m && (!a || l.t >= a.t) ? l : a, null);
  const start = e.created, dur = Math.max(0, Math.round((Date.now() - start) / 6e4));
  const tiles = [
    ...e.afs ? [
      ["afs", "Einsatzstellen", (() => {
        const c = jobCounts(e);
        return `${c.open} nicht bearbeitet · ${c.run} laufend · ${vehicles().length} Fahrzeuge`;
      })(), "#1b3360"],
      ["afsdone", "Abgeschlossen", `${jobCounts(e).done} Einsätze mit Kurzbericht`, "#2e9e4f"]
    ] : [],
    ["map", "Lagekarte", `${veh} Zeichen · Grundriss ${e.floors.length} Geschoss${e.floors.length === 1 ? "" : "e"}${rooms.length ? `, ${done2}/${rooms.length} Räume durchsucht` : ""}`, "#c8102e"],
    ["forces", "Kräfte", e.afs ? `${crewTotal(e)} Einsatzkräfte · ${vehicles().length} Fahrzeuge` : t.all ? `Stärke ${stText(t.s)}${t.pa ? ` · PA ${t.pa}` : ""}` : "Noch keine Einheiten", "#0a84ff"],
    ...e.afs ? [] : [["radio", "Funkskizze", `${(e.sections || []).length} Abschnitt${(e.sections || []).length === 1 ? "" : "e"}${pool ? ` · ${pool} nicht verteilt` : ""}`, "#f5a623"]],
    ["weather", "Wetter", ((_a7 = e.weather) == null ? void 0 : _a7.cur) ? `Wind ${windText(e.weather).replace(/ \(\d+°\)/, "").replace(/ \(Bft \d+\)/, "")}` : "Wind, Temperatur, Warnungen", "#0057b8"],
    ["doku", "Doku und Einsatztagebuch", last2 ? `${hhmm4(last2.t)} ${last2.text}` : "Einsatztagebuch, Fotos, Protokolle", "#5b21b6"],
    ["present", "Präsentation", "Alles auf einen Blick für den großen Bildschirm", "#34c759"],
    ["plans", "Feuerwehrpläne", (() => {
      const n = nearPlans(e);
      return n.length ? `In der Nähe: ${n.map((p) => p.name).join(", ")}` : `${plans().length} Objekt${plans().length === 1 ? "" : "e"} – keiner in der Nähe`;
    })(), "#c2185b"]
  ];
  $("#menuView").innerHTML = `<div class="page menu-page">
    <div class="menu-head">
      <div><h2>${esc(e.title)}</h2><p>${esc([e.stichwort, e.ort].filter(Boolean).join(" · ") || "Kein Einsatzort eingetragen")}</p>
      <p class="muted">angelegt ${fmtDateTime(start)} · seit ${dur >= 60 ? Math.floor(dur / 60) + " h " : ""}${dur % 60} min</p></div>
      <div class="menu-head-btns"><button class="btn" data-menu="nav">${ICON.nav} Navigation</button><button class="btn" data-menu="meta">Einsatzdaten</button>
      ${e.closed ? `<button class="btn" data-menu="closed">Abgeschlossen ${hhmm4(e.closed)} · Export</button>` : notHost() ? "" : '<button class="btn primary" data-menu="close">Einsatz abschließen</button>'}</div></div>
    <div class="tiles">${tiles.filter(([m]) => allowed(m === "plans" ? "map" : m)).map(([m, name, sub, c]) => `<button class="tile" ${m === "plans" ? `data-menu="${m}"` : `data-go="${m}"`} style="--c:${c}"><span class="tile-ic">${TILE_ICONS[m]}</span><b>${name}</b><small>${esc(sub)}</small></button>`).join("")}</div>
    ${allowed("map") ? `<div class="tiles small">
      <button class="tile" data-menu="rec" style="--c:#6b7280"><span class="tile-ic">${TILE_ICONS.rec}</span><b>Aufzeichnungen</b><small>${prefs.recMin ? `automatisch alle ${prefs.recMin} min` : "automatisch aus"}</small></button>
    </div>` : ""}
    ${lvOf(e) !== "gross" && !e.closed ? `<button class="lv-more" data-menu="level">${lvBars(lvOf(e))}<span><b>Lage größer? Weitere Module zuschalten</b><small>${lvOf(e) === "doku" ? "Lagekarte mit Grundriss und Feuerwehrplänen, später Kräfte, Funkskizze, Wetter, Präsentation" : "Kräfte, Funkskizze, Wetter und Präsentation"} – alle Daten bleiben erhalten</small></span><b class="lv-plus">+</b></button>` : ""}
    <p class="hint">Zwischen den Bereichen wechselst du jederzeit oben in der Leiste; das Kachel-Symbol ganz links bringt dich hierher zurück.</p></div>`;
}
$("#menuView").addEventListener("click", (e) => {
  var _a7, _b2;
  const go = (_a7 = e.target.closest("[data-go]")) == null ? void 0 : _a7.dataset.go;
  if (go) return setMode(go);
  const a = (_b2 = e.target.closest("[data-menu]")) == null ? void 0 : _b2.dataset.menu;
  if (a === "meta") editMeta();
  if (a === "level") levelDlg();
  if (a === "nav") navDlg();
  if (a === "rec") recordDlg();
  if (a === "plans") planLibDlg();
  if (a === "close") closeEinsatz();
  if (a === "closed") closedDlg();
});
var hhmm4 = (t) => new Date(t).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
function renderPresent() {
  var _a7;
  if (document.body.dataset.mode !== "present" || !S.e) return;
  const e = S.e, rows = timelineEntries("meldungen"), v = S.view;
  document.body.classList.toggle("viewing", !!v);
  const start = rows.length ? Math.min(e.created || Infinity, rows[0].t) : e.created;
  const dur = Math.max(0, Math.round((Date.now() - start) / 6e4));
  $("#presBar").innerHTML = (e.stichwort ? `<span class="pm">${esc(e.stichwort)}</span>` : "") + (e.ort ? `<span class="pm">${esc(e.ort)}</span>` : "") + (start ? `<span class="pm">seit ${hhmm4(start)} (${dur >= 60 ? Math.floor(dur / 60) + " h " : ""}${dur % 60} min)</span>` : "") + (e.afs ? (() => {
    const c = jobCounts(e);
    return `<span class="pm">Einsatzstellen <b>${c.open + c.run}</b> offen · <b>${c.done}</b> abgeschlossen</span><span class="pm">Einsatzkräfte <b>${crewTotal(e)}</b></span>`;
  })() : "") + (e.afs ? "" : (() => {
    const t = totals(e);
    return t.n ? `<span class="pm">Stärke <b>${stText(t.s)}</b>${t.pa ? ` · PA ${t.pa}` : ""}</span>` : "";
  })()) + (((_a7 = e.weather) == null ? void 0 : _a7.cur) && !v ? `<span class="pm">Wind ${esc(windText(e.weather).replace(/ \(\d+°\)/, ""))}</span>` : "") + (v ? viewBar() : '<button class="btn small" data-rec="list">Aufzeichnungen</button>') + `<span class="pc">${hhmm4(v ? v.t : Date.now())}</span>`;
  if (e.afs) renderPresAfs(rows);
  else renderPresPanels(rows);
  const last2 = rows.slice(-5).reverse();
  $("#presLog").innerHTML = last2.length ? `<h4>${v ? "Meldungen bis " + hhmm4(v.t) : "Letzte Meldungen"}</h4>` + last2.map((r) => `<div class="pr"><b>${hhmm4(r.t)}</b><span>${esc(r.text)}</span></div>`).join("") : "";
}
setInterval(renderPresent, 2e4);
var diaryT = null;
onChange(() => {
  clearTimeout(diaryT);
  diaryT = setTimeout(() => {
    var _a7, _b2, _c;
    return (_c = (_b2 = (_a7 = $("#dokuView iframe")) == null ? void 0 : _a7.contentWindow) == null ? void 0 : _b2.EDEmbed) == null ? void 0 : _c.diary();
  }, 300);
});
function renderPresPanels(rows) {
  var _a7, _b2;
  const e = S.e, v = S.view, forces = (v && v.forces || e.forces || []).filter((f) => f.status !== "ab");
  const t = totals(e), secs = sectionsOf(e);
  presLayout(e, v, forces, secs);
  const st = (f) => stText((f.staerke || [0, 0, 0]).map((z) => +z || 0));
  const groups = [
    ...secs.map((s) => ({ name: s.name, color: s.color, funk: s.funk, units: forces.filter((f) => f.sec === s.id) })),
    { name: "Direkt Einsatzleitung", color: "#ffd500", units: forces.filter((f) => f.sec === "el") },
    { name: "Alarmierte Mittel", color: "#8a8f98", units: forces.filter((f) => !f.sec || f.sec !== "el" && !secs.some((s) => s.id === f.sec)) }
  ].filter((g) => g.units.length);
  $("#presForces").innerHTML = `<h3>Kräfte</h3>
    <div class="pp-big"><b>${stText(t.s)}</b><span>${t.pa ? `PA ${t.pa} · ` : ""}${t.n} Einheit${t.n === 1 ? "" : "en"} vor Ort</span></div>
    <div class="pp-scroll">${groups.map((g) => `<div class="pp-sec" style="--c:${g.color}"><b>${esc(g.name)}</b>${g.funk ? `<span>📻 ${esc(g.funk)}</span>` : ""}</div>
      ${g.units.map((f) => {
    var _a8;
    return `<div class="pp-unit"><i style="background:${((_a8 = STATUS2[f.status]) == null ? void 0 : _a8.color) || "#888"}"></i><span>${esc(f.name || f.typ)}${f.name && f.typ ? ` <small>${esc(f.typ)}</small>` : ""}</span><em>${st(f)}</em></div>`;
  }).join("")}`).join("") || '<p class="muted">Noch keine Einheiten erfasst.</p>'}</div>`;
  const { svg } = radioSVG();
  $("#presRadio").innerHTML = `<h3>Funkskizze</h3><div class="pp-svg">${svg.replace(/ width="[\d.]+" height="[\d.]+"/, ' preserveAspectRatio="xMidYMid meet"')}</div>`;
  const wx = e.weather, c = wx == null ? void 0 : wx.cur;
  $("#presSide").innerHTML = `<h3>Wetter</h3>${c ? `<div class="pp-wx">${windArrow(86, c.wdir)}<div><b>${dirName2(c.wdir)} ${(_a7 = c.wspd) != null ? _a7 : "–"} km/h</b><span>Böen ${(_b2 = c.gust) != null ? _b2 : "–"} km/h · Bft ${c.wspd != null ? [1, 6, 12, 20, 29, 39, 50, 62, 75, 89, 103, 118].findIndex((x) => c.wspd < x) + 1 || 12 : "–"}</span>
      <span>${c.temp != null ? String(c.temp).replace(".", ",") + " °C" : ""}${c.hum != null ? " · " + c.hum + " %" : ""}${c.cond ? " · " + esc(c.cond) : ""}</span><small>Stand ${hhmm4(wx.obs || wx.t)}</small></div></div>
      ${(wx.alerts || []).slice(0, 2).map((a) => `<div class="pp-alert">${esc(a.head || a.ev)}</div>`).join("")}` : '<p class="muted">Noch keine Wetterdaten.</p>'}
    <h3>${v ? "Meldungen bis " + hhmm4(v.t) : "Letzte Meldungen"}</h3>
    <div class="pp-scroll">${rows.slice(-10).reverse().map((r) => `<div class="pp-log"><b>${hhmm4(r.t)}</b><span>${esc(r.text)}</span></div>`).join("")}</div>`;
}
var presKey = "";
function presLayout(e, v, forces, secs) {
  const floors = v && v.floors || e.floors || [];
  const hasFloor = floors.some((f) => (f.walls || []).length || (f.items || []).length || (f.sketch || []).length || (f.openings || []).length) || Object.keys(e.floorBg || {}).length > 0;
  const hasRadio = secs.length > 0 || forces.some((f) => f.sec === "el");
  const show3 = [["#floorView", hasFloor], ["#presRadio", hasRadio], ["#presForces", forces.length > 0], ["#presSide", true]];
  const vis = show3.filter((x) => x[1]).map((x) => x[0]), hid = show3.filter((x) => !x[1]).map((x) => x[0]);
  const key3 = vis.join();
  if (key3 === presKey) return;
  presKey = key3;
  let css = "";
  if (hid.length) {
    const P = "body[data-mode=present]:not(.afs)", n = vis.length;
    css = `${hid.map((id) => `${P} ${id}`).join(", ")} { display: none !important; }
@media (orientation: landscape) {
  ${P} main { grid-template-columns: ${n === 1 ? "2.6fr 1fr" : "1.8fr 1fr"}; grid-template-rows: auto repeat(${n}, minmax(0, 1fr)); }
  ${P} #mapView { grid-column: 1; grid-row: 2 / span ${n}; }
  ${vis.map((id, i2) => `${P} ${id} { grid-column: 2; grid-row: ${i2 + 2}; }`).join("\n  ")}
}
@media (orientation: portrait) {
  ${P} main { grid-template-columns: 1fr 1fr; grid-template-rows: auto minmax(0, ${n > 2 ? 1.6 : 2.4}fr) ${n > 2 ? "minmax(0, 1fr) minmax(0, 1fr)" : "minmax(0, 1fr)"}; }
  ${P} #mapView { grid-column: 1 / -1; grid-row: 2; }
  ${vis.map((id, i2) => `${P} ${id} { grid-column: ${n === 1 ? "1 / -1" : n === 3 && i2 === 2 ? "1 / -1" : i2 % 2 + 1}; grid-row: ${3 + Math.floor(i2 / 2)}; }`).join("\n  ")}
}`;
  }
  let st = document.getElementById("presLayout");
  if (!st) {
    st = document.createElement("style");
    st.id = "presLayout";
    document.head.append(st);
  }
  st.textContent = css;
  setTimeout(resizeMap, 50);
}
function renderPresAfs(rows) {
  var _a7, _b2;
  const e = S.e, c = jobCounts(e), vs = vehicles(), crew2 = crewTotal(e);
  const open2 = (e.jobs || []).filter((j) => j.status !== "erledigt").sort((a, b) => (a.status !== "offen") - (b.status !== "offen") || prioOf2(a) - prioOf2(b) || a.nr - b.nr);
  $("#presRadio").innerHTML = `<h3>Einsatzstellen</h3>
    <div class="pp-nums"><div><b style="color:#c8102e">${c.open}</b><span>nicht bearbeitet</span></div><div><b style="color:#f08c00">${c.run}</b><span>laufend</span></div><div><b style="color:#2e9e4f">${c.done}</b><span>abgeschlossen</span></div></div>
    <div class="pp-scroll">${open2.map((j) => `<div class="pp-job"><i style="background:${PRIO2[prioOf2(j)].c}"></i><b>${String(j.nr).padStart(3, "0")}</b><span>${esc(j.title || "")}<small>${esc(j.adr || "")}</small></span><em>${j.status === "offen" ? "offen" : esc(j.vehName || "")}</em></div>`).join("") || '<p class="muted">Keine offenen Einsatzstellen.</p>'}</div>`;
  const byF = (n) => vs.filter((v) => dispFms(v) === n).length;
  $("#presForces").innerHTML = `<h3>Kräfte</h3>
    <div class="pp-big"><b>${crew2}</b><span>Einsatzkräfte · ${vs.length} Fahrzeug${vs.length === 1 ? "" : "e"}</span></div>
    <div class="pp-fms">${Object.keys(FMS).map((n) => `<div style="--c:${FMS[n].c};--on:${FMS[n].on || "#fff"}"><b>${n}</b><span>${FMS[n].name}</span><em>${byF(+n)}</em></div>`).join("")}</div>`;
  const wx = e.weather, cu = wx == null ? void 0 : wx.cur, hrs = ((wx == null ? void 0 : wx.hours) || []).filter((h) => h.t >= Date.now() - 30 * 6e4).slice(0, 8);
  $("#presSide").innerHTML = `<h3>Wetter</h3>${cu ? `<div class="pp-wx">${windArrow(86, cu.wdir)}<div><b>${dirName2(cu.wdir)} ${(_a7 = cu.wspd) != null ? _a7 : "–"} km/h</b><span>Böen ${(_b2 = cu.gust) != null ? _b2 : "–"} km/h${cu.temp != null ? " · " + String(cu.temp).replace(".", ",") + " °C" : ""}${cu.cond ? " · " + esc(cu.cond) : ""}</span><small>Stand ${hhmm4(wx.obs || wx.t)}</small></div></div>
      ${(wx.alerts || []).slice(0, 2).map((a) => `<div class="pp-alert">${esc(a.head || a.ev)}</div>`).join("")}` : '<p class="muted">Noch keine Wetterdaten – unter „Wetter“ abrufen.</p>'}
    ${hrs.length ? `<h3>Nächste Stunden</h3><table class="pp-hours"><tr>${hrs.map((h) => `<th>${hhmm4(h.t)}</th>`).join("")}</tr>
      <tr>${hrs.map((h) => {
    var _a8, _b3;
    return `<td><span class="mini-arrow" style="display:inline-block;transform:rotate(${((_a8 = h.wdir) != null ? _a8 : 0) + 180}deg)">↑</span> ${(_b3 = h.wspd) != null ? _b3 : "–"}</td>`;
  }).join("")}</tr>
      <tr>${hrs.map((h) => {
    var _a8;
    return `<td class="gust">${(_a8 = h.gust) != null ? _a8 : "–"}</td>`;
  }).join("")}</tr>
      <tr>${hrs.map((h) => {
    var _a8;
    return `<td class="rain">${String((_a8 = h.prec) != null ? _a8 : 0).replace(".", ",")}</td>`;
  }).join("")}</tr></table>
      <small class="muted">Wind / Böen in km/h · Niederschlag in mm</small>` : ""}`;
}
bindViewBar($("#presBar"));
recState.onView = (snap) => {
  if (snap && document.body.dataset.mode !== "present") return setMode("present");
  render2();
  render();
  renderPresent();
  if (!snap) toast("Aktuelle Lage");
};
onChange(() => {
  if (!S.e) return;
  $("#eTitle").textContent = S.e.title;
  uebBalken(uebHost());
  if (document.body.dataset.level !== lvOf(S.e)) applyLevel();
  $("#undoBtn").disabled = !S.undo.length;
  $("#redoBtn").disabled = !S.redo.length;
  const md = document.body.dataset.mode;
  if (md === "map" || md === "present") render2();
  if (md === "floor" || md === "present") render();
  renderForces();
  renderRadio();
  renderWeather();
  renderMenu();
  renderPresent();
  if (md === "afs") renderAfsView();
  if (md === "afsdone") renderAfsDone();
});
function renderAfsView() {
  renderAfs();
  wireAfs(geocode2);
}
window.addEventListener("lk:afs", () => {
  if (document.body.dataset.mode === "afs") renderAfsView();
  if (document.body.dataset.mode === "afsdone") renderAfsDone();
  if (document.body.dataset.mode === "present") renderPresent();
  if (document.body.dataset.mode === "forces") renderForces();
  if (document.body.dataset.mode === "menu") renderMenu();
});
initAfs({
  isHost: () => isHost(),
  pending: () => pendingCount(),
  approve: () => unitDlg(),
  readFax: async (file, prog) => bestFax(await readFaxImage(file, (m) => {
    if (m.status === "recognizing text") prog(`Fax wird gelesen… ${Math.round(m.progress * 100)} %`);
  }))
});
window.addEventListener("lk:mode", (e) => setMode(e.detail));
$("#windBox").addEventListener("click", () => {
  if (document.body.dataset.mode === "map" && allowed("weather")) setMode("weather");
});
$("#modeSeg").addEventListener("click", (e) => {
  const b = e.target.closest("[data-mode]");
  if (!b) return;
  if (b.dataset.mode === "map" && document.body.dataset.mode !== "floor" && lastMapSub === "floor") return setMode("floor");
  setMode(b.dataset.mode);
});
$("#subSeg").addEventListener("click", (e) => {
  const b = e.target.closest("[data-mode]");
  if (b) setMode(b.dataset.mode);
});
$("#backBtn").addEventListener("click", () => {
  persist();
  showHome();
});
$("#undoBtn").addEventListener("click", () => undo() || toast("Nichts rückgängig zu machen"));
$("#redoBtn").addEventListener("click", () => redo());
$("#exportBtn").addEventListener("click", () => {
  var _a7;
  const md = document.body.dataset.mode;
  if (md === "floor") return exportFloorDlg();
  if (md === "map") return exportMap();
  if (md === "forces") return exportForcesCSV();
  if (md === "radio") return exportRadio();
  if (md === "weather") return (_a7 = $("#weatherView [data-a=log]")) == null ? void 0 : _a7.click();
  if (md === "menu") return sichern(S.e);
  const sh = sheet({ title: S.view ? "Aufzeichnung " + fmtDateTime(S.view.t) + " exportieren" : "Exportieren", body: `<div class="list">
    <button class="list-btn" data-a="map">Lagekarte als Bild</button><button class="list-btn" data-a="floor">Grundriss als Bild</button></div>` });
  sh.body.addEventListener("click", (e) => {
    var _a8;
    const a = (_a8 = e.target.closest("[data-a]")) == null ? void 0 : _a8.dataset.a;
    if (!a) return;
    sh.close();
    if (a === "map") exportMap();
    else exportFloorDlg();
  });
});
$("#eTitle").addEventListener("click", editMeta);
$("#menuBtn").addEventListener("click", () => settingsDlg(true));
var _a5;
(_a5 = $("#homeMenuBtn")) == null ? void 0 : _a5.addEventListener("click", () => settingsDlg(false));
window.addEventListener("lk:unit", () => {
  renderMenu();
  if (S.e) uebBalken(uebHost());
});
function settingsDlg(inE2) {
  const E1 = inE2 && S.e;
  const sh = sheet({ title: "Einstellungen", body: `
    <h4 class="list-head">${E1 ? "Dieser Einsatz" : "Einsätze"}</h4>
    <div class="list">
      ${E1 ? `${locked() ? "" : `<button class="list-btn" data-a="level">Umfang des Einsatzes (Stufe: ${LEVELS[lvOf(S.e)].name})…</button>`}
      <button class="list-btn" data-a="doku">Dokumentation: Fahrzeug, OneDrive, Messgerät…</button>
      <button class="list-btn" data-a="rec">Aufzeichnungen (Lagekarte + Grundriss)…</button>
      <button class="list-btn" data-a="json">${sichernText(S.e)}</button>` : ""}
      <button class="list-btn" data-a="import">Einsatz aus Datei öffnen…</button>
      ${E1 ? "" : '<button class="list-btn" data-a="zu">Frühere Einsätze auf diesem Gerät…</button>'}
    </div>
    <h4 class="list-head">Gerät und Einheit</h4>
    <div class="list">
      <button class="list-btn" data-a="veh">Mein Fahrzeug (dieses Tablet)</button>
      <button class="list-btn" data-a="unit">Einheit (Tablets automatisch verbinden)…</button>
      <label class="check"><input type="checkbox" name="penOnly" ${prefs.penOnly ? "checked" : ""}> Nur Apple Pencil zeichnet <small>(Finger verschieben und zoomen immer)</small></label>
      <label class="check"><input type="checkbox" name="rad" ${prefs.rad ? "checked" : ""}> Werkzeugrad auf der Lagekarte <small>(Karte gedrückt halten öffnet ein Rad statt der großen Auswahl)</small></label>
      <label class="check"><input type="checkbox" name="einsatzTon" ${prefs.einsatzTon !== false ? "checked" : ""}> Ton bei neuem Einsatz <small>(Fünftonfolge ${ALARM_CODE})</small> <button type="button" class="btn small" data-tone>Anhören</button></label>
      ${isFixed() ? `<label class="check"><input type="checkbox" name="fe2Auto" ${prefs.fe2Auto !== false ? "checked" : ""}> FE2-Alarme auf diesem Gerät automatisch als Einsatz anlegen</label>` : ""}
      <label class="check">Bildschirmschoner auf der Startseite <select class="input small" name="saverMin">${SAVER_OPTS.map((m) => {
    var _a7;
    return `<option value="${m}" ${((_a7 = prefs.saverMin) != null ? _a7 : 5) === m ? "selected" : ""}>${m ? `nach ${m} min` : "aus"}</option>`;
  }).join("")}</select></label>
    </div>
    <h4 class="list-head">Hilfe und App</h4>
    <div class="list">
      <button class="list-btn" data-a="anl">Anleitung mit Bildern (QuickStart)</button>
      <button class="list-btn" data-a="help">Kurzanleitung (nur Text)</button>
      <button class="list-btn" data-a="news">Was ist neu${newsUnread(NEWS_KEY, NEUES) ? ' <span class="badge">neu</span>' : ""}</button>
      <button class="list-btn" data-a="fb">🐞 Fehler melden / 💡 Verbesserung vorschlagen…</button>
      <button class="list-btn" data-a="dsgvo">Datenschutz</button>
      <button class="list-btn" data-a="upd">App aktualisieren (Version ${APP_VERSION})</button>
    </div>` });
  sh.body.addEventListener("change", (e) => {
    if (e.target.name === "penOnly") {
      prefs.penOnly = e.target.checked;
      savePrefs();
    }
    if (e.target.name === "rad") {
      prefs.rad = e.target.checked;
      savePrefs();
    }
    if (e.target.name === "saverMin") {
      prefs.saverMin = +e.target.value;
      savePrefs();
    }
    if (e.target.name === "fe2Auto") {
      prefs.fe2Auto = e.target.checked;
      savePrefs();
    }
    if (e.target.name === "einsatzTon") {
      prefs.einsatzTon = e.target.checked;
      savePrefs();
    }
  });
  sh.body.querySelector("[data-tone]").addEventListener("click", (ev) => {
    ev.preventDefault();
    const on = prefs.einsatzTon;
    prefs.einsatzTon = true;
    playFiveTone();
    prefs.einsatzTon = on;
  });
  sh.body.addEventListener("click", (e) => {
    var _a7;
    const a = (_a7 = e.target.closest("[data-a]")) == null ? void 0 : _a7.dataset.a;
    if (!a) return;
    sh.close();
    if (a === "level") levelDlg();
    if (a === "rec") recordDlg();
    if (a === "unit") unitDlg();
    if (a === "veh") vehicleDlg((ok2) => {
      if (ok2) {
        vehAsSaved();
        render4();
      }
    });
    if (a === "json") sichern(S.e);
    if (a === "anl") showAnleitung();
    if (a === "help") help();
    if (a === "news") showNews();
    if (a === "dsgvo") privacy();
    if (a === "doku") withDoku((ed) => ed.settings());
    if (a === "upd") hardUpdate();
    if (a === "import") $("#importFile").click();
    if (a === "zu") frueherDlg();
    if (a === "fb") feedbackDlg();
  });
}
function editMeta() {
  const e = S.e;
  sheet({
    title: "Einsatzdaten",
    edit: true,
    body: `<form class="form">
      <label>Einsatz / Stichwort<input class="input" name="title" value="${esc(e.title)}"></label>
      <label>Einsatzort<input class="input" name="ort" value="${esc(e.ort || "")}"></label>
      <label>Zusatz (z. B. Alarmstufe, Einsatznummer)<input class="input" name="stichwort" value="${esc(e.stichwort || "")}"></label></form>`,
    buttons: [{ label: "Abbrechen" }, { label: "Speichern", cls: "primary", onClick: (api2) => {
      const f = new FormData(api2.body.querySelector("form"));
      commit((x) => {
        x.title = f.get("title").trim() || x.title;
        if (x.ueb) x.title = uebTitel(x.title);
        if (x.ort !== f.get("ort").trim()) x.ziel = null;
        x.ort = f.get("ort").trim();
        x.stichwort = f.get("stichwort").trim();
      });
    } }]
  });
}
var showAnleitung = () => anleitungDlg("fa", "QuickStart Führungsassistent");
function privacy() {
  sheet({ title: "Datenschutz", wide: true, body: `<div class="help">
    <h4>Wo die Daten liegen</h4>
    <ul><li>Einsätze, Kräfte, Meldungen und Aufzeichnungen werden auf diesem Gerät gespeichert, bei angemeldeten Geräten zusätzlich wie unten beschrieben. Kein Tracking, keine Werbung, keine Analyse.</li>
    <li>Schutz über die Geräteverschlüsselung: Das iPad muss mit Code gesperrt sein.</li>
    <li>Mit Supabase-Verbindung werden Einsatzdaten zwischen den Tablets der Einheit über Server in Frankfurt abgeglichen. Die Inhalte sind Ende-zu-Ende-verschlüsselt: Der Schlüssel steckt nur im Einladungslink, Supabase sieht keine Einsatzinhalte, nur Gerätenamen und Zeitpunkte. Beim Beenden für alle wird die Serverkopie der Lagekarte gelöscht. Einladungslinks wie Passwörter behandeln. Ein Auftragsverarbeitungsvertrag mit Supabase ist trotzdem nötig (kostenlos). Feuerwehrpläne werden nicht hochgeladen – nur eine Planseite, die ihr auf den Grundriss legt, wird als Bild mit den Tablets geteilt.</li>
    <li><b>Feuerwehrpläne</b> der Einheit liegen Ende-zu-Ende-verschlüsselt (PDF und Objektdaten) bei Supabase in Frankfurt und offline auf den Geräten der Einheit. Anlegen, ändern und löschen dürfen nur Admins und Führungskräfte mit Personenkonto, und zwar in der Verwaltung. Gäste und Gerätekonten mit „Pläne offline“ aus bekommen nur den Plan des laufenden Einsatzes, der bei Einsatzende wieder gelöscht wird. Gesperrte oder abgemeldete Geräte löschen die Pläne beim nächsten Kontakt mit dem Server.</li>
    <li><b>Doku:</b> Einsatztagebuch, Fotos, Protokolle, Einsatzdaten (auch der Mitteiler) und Logfile liegen Ende-zu-Ende-verschlüsselt bei Supabase in Frankfurt, damit alle Admins und Führungskräfte der Einheit damit arbeiten können. Sie bleiben dort nach dem Einsatz, bis jemand den Einsatz in der Berichtsverwaltung löscht. Archivdateien sind verschlüsselt und lassen sich mit einem Gerät der Einheit oder dem Archivpasswort öffnen. Beim Abmelden werden geöffnete Archive vom Gerät gelöscht. Gäste sehen nur die Texte im Einsatztagebuch des laufenden Einsatzes, keine Fotos und Protokolle.</li>
    <li>Gelöschte Einsätze werden samt Aufzeichnungen vom Gerät entfernt.</li></ul>
    <h4>Was an externe Dienste geht</h4>
    <ul><li><b>Kartenkacheln</b> (Esri, OpenStreetMap, BKG): IP-Adresse und angezeigter Kartenausschnitt.</li>
    <li><b>Adresssuche</b> (Nominatim/OpenStreetMap): die eingegebene Adresse bzw. die Objektadresse eines Feuerwehrplans.</li>
    <li><b>Hydranten und Rettungstreffpunkte</b> (Overpass-API/OpenStreetMap, ersatzweise overpass.private.coffee): IP-Adresse und Kartenausschnitt (ca. 2 × 2 km) bzw. Einsatzort auf ca. 200 m gerundet.</li>
    <li><b>Navigation</b>: Erst beim Antippen von Navigation erhält Google Maps das Ziel.</li>
    <li><b>Wetter</b> (Bright Sky/DWD, Open-Meteo): Position auf ca. 1 km gerundet.</li>
    <li><b>AFS-Lage</b>: Fahrzeuggeräte senden ihren Standort (Ende-zu-Ende-verschlüsselt, nur an die AFS, bei Bewegung über 50 m bzw. spätestens jede Minute), solange sie angemeldet sind – erkennbar am 📍-Symbol. Die Ortung endet beim Ausbuchen oder Lageende. Auf den Fahrzeuggeräten wird nichts dauerhaft gespeichert; Kurzberichte und Fotos liegen danach nur bei der AFS.</li>
    <li><b>Rückmeldungen</b> (Fehler melden / Verbesserung vorschlagen): Text, freiwilliger Name, optional ein Bildschirmfoto und – abwählbar – App-Version und Gerätetyp. Ende-zu-Ende-verschlüsselt über Supabase, lesbar nur auf den festgelegten Empfänger-Geräten.</li>
    <li>Namen, Telefonnummern, Meldungen, Kräfte und Pläne werden an keinen dieser Dienste übertragen. Die App lässt technisch keine Verbindungen zu anderen Adressen zu.</li></ul>
    <h4>Bitte beachten</h4>
    <ul><li>In Meldungen keine Patienten- oder Gesundheitsdaten eintragen.</li>
    <li>Lage-Dateien, ZIP, PDF und exportierte Pläne sind nicht verschlüsselt: nur über dienstliche Wege weitergeben und nach Gebrauch löschen.</li>
    <li>Abgeschlossene Einsätze nach der Nachbereitung löschen (vom Server in „Berichte“, vom Gerät unter Einstellungen › Frühere Einsätze auf diesem Gerät).</li></ul>
  </div>` });
}
function help() {
  sheet({ title: "Kurzanleitung", wide: true, body: `<div class="help">
    <h4>AFS-Lage (Abschnittsführungsstelle)</h4>
    <ul><li>Beim „Neuer Einsatz“ die Einsatzart <b>AFS-Lage</b> wählen. Die AFS legt unter <b>Einsatzstellen</b> Aufträge an (Adresse, Hinweis, auch per Fax-Foto), jede bekommt eine laufende Nummer, und weist sie einem Fahrzeug zu.</li>
    <li>Fahrzeuge treten mit dem Gast-Link bei (QR-Code unter „Einheit“), melden sich als Fahrzeug an und tragen den Gruppenführer ein. Sie sehen nur ihre Aufträge: Navigation, Status, Kurzbericht mit Fotos. Auf den Fahrzeuggeräten wird nichts dauerhaft gespeichert.</li>
    <li>Solange ein Fahrzeug angemeldet ist, geht sein Standort an die AFS (📍 auf dem Gerät). Ende beim Ausbuchen oder Lageende.</li>
    <li>„Liste Landkreis (CSV)“ und „Berichte (PDF)“ fassen alle Einsatzstellen zusammen.</li></ul>
    <h4>Übung (Planspiel)</h4>
    <ul><li>Startseite › <b>Übung</b>: Szenario und Fahrzeuge wählen, für alle Tablets, nur für ausgewählte oder nur auf diesem starten. Die Fahrzeuge fahren von selbst auf der Lagekarte an und melden Status 3 und 4.</li>
    <li>Oben steht dauerhaft <b>ÜBUNG</b>, auch auf Bildern und im Tagebuch-PDF. „Fahrzeug abstellen“ nimmt den vorgegebenen Standort statt GPS.</li>
    <li>Kommt ein echter Alarm, endet die Übung und alle Tablets wechseln in den Einsatz. Übungen stehen auf der Startseite getrennt und lassen sich zusammen löschen.</li>
    <li>Ein Admin kann in der Verwaltung unter <b>Übungen</b> eigene Szenarien anlegen, Tablets und Fahrzeuge einteilen und die Übung steuern.</li></ul>
    <h4>Umfang (Stufen)</h4>
    <ul><li>Beim Anlegen wählst du den Umfang: <b>Doku</b> (nur Dokumentation), <b>Lagekarte</b> (Karte, Grundriss, Feuerwehrpläne + Doku) oder <b>Große Lage</b> (zusätzlich Kräfte, Funkskizze, Wetter, Präsentation).</li>
    <li>Wird die Lage größer: oben auf das Stufen-Symbol neben den Bereichen tippen und erweitern. Alles bisher Erfasste bleibt erhalten; der Wechsel steht im Logfile und gilt für alle verbundenen Tablets.</li></ul>
    <h4>Lagekarte</h4>
    <ul><li>Unten: <b>Kräfte</b> (alarmierte Fahrzeuge), <b>Zeichen</b>, <b>Bereich</b>, <b>Weg / Linie</b> und <b>Mehr</b> (Text, Adresse suchen, Navigation, Fahrzeug abstellen). Zeichen oder Fahrzeug wählen, dann einmal auf die Karte tippen, oder direkt auf die Karte ziehen.</li>
    <li>Danach stehen kurz <b>Rückgängig</b>, <b>Verschieben</b> und <b>Noch einmal</b> bereit. Weiterarbeiten geht jederzeit.</li>
    <li>Bereiche, Absperrungen und Wege mit Finger oder Apple Pencil zeichnen. Die Farbe richtet sich danach, was du wählst.</li>
    <li>Karte <b>gedrückt halten</b>: „Was ist hier?“ setzt das Gewählte genau dort. In den Einstellungen gibt es dafür auch ein <b>Werkzeugrad</b>.</li>
    <li>Zeichen ziehen verschiebt es, antippen öffnet Beschriftung, Uhrzeit, Farbe und Löschen.</li>
    <li>Mit <b>zwei Fingern</b> kann man immer verschieben und zoomen. Kurz mit zwei Fingern tippen macht den letzten Schritt rückgängig.</li>
    <li><b>Tastatur</b>: K Kräfte, Z Zeichen, B Bereich, W Weg / Linie, M Mehr, F Adresse suchen, T Einsatztagebuch, 1–9 Feld der offenen Auswahl, Esc Abbrechen, Strg+Z Rückgängig, Strg+Y Wiederholen.</li>
    <li><b>Einsatztagebuch</b> (Listen-Knopf): dasselbe Tagebuch wie in der Doku. Meldungen mit Uhrzeit eintragen, alle verbundenen Tablets sehen sie. Änderungen auf der Karte und Statuswechsel stehen nicht im Tagebuch, sondern mit Uhrzeit und Tablet im <b>Logfile</b> daneben.</li>
    </ul>
    <h4>Kräfteübersicht</h4>
    <ul><li><b>+ Einheit</b>: Fahrzeugtyp wählen (Besatzung und Atemschutzgeräteträger werden vorbelegt), Funkrufname, Status, Einsatzabschnitt, Auftrag.</li>
    <li>Fahrzeuge und Einheiten, die auf der Lagekarte stehen, erscheinen automatisch in der Übersicht.</li>
    <li>Status antippen: Anfahrt, Am Einsatzort, Im Einsatz, Bereitstellung, Abgerückt. Jeder Wechsel steht mit Uhrzeit im Logfile. Oben steht die Stärke (Führer/Unterführer/Mannschaft/Gesamt) und die Zahl der PA-Träger vor Ort.</li></ul>
    <h4>Funkskizze &amp; Einsatzabschnitte</h4>
    <ul><li>Einsatzleitung und Abschnitte mit Leiter und Funkgruppe; die Einheiten erscheinen automatisch unter ihrem Abschnitt. Export als Bild über den Teilen-Knopf oben rechts.</li>
    <li>Auf der Lagekarte einen <b>Bereich</b> zeichnen, antippen und einen <b>Einsatzabschnitt</b> wählen: der Bereich bekommt Farbe und Namen des Abschnitts.</li></ul>
    <h4>Wetter</h4>
    <ul><li>Aktuelles Wetter des Deutschen Wetterdienstes für den Einsatzort (Kartenmitte): Wind mit Richtungspfeil, Böen, Temperatur, Feuchte, Niederschlag, Vorhersage der nächsten Stunden und DWD-Warnungen.</li>
    <li>Aktualisiert sich alle 15 Minuten. Der Windpfeil erscheint auch auf der Lagekarte und im Export; eine Winddrehung ab 45° wird im Logfile vermerkt.</li></ul>
    <h4>Aufzeichnung</h4>
    <ul><li>Die App sichert Lagekarte und Grundriss automatisch <b>alle 15 Minuten</b> (einstellbar: aus, 5, 10, 15, 30, 60 min), solange der Einsatz geöffnet ist. Unveränderte Stände werden übersprungen.</li>
    <li>Über die Kachel <b>Aufzeichnungen</b> in der Einsatzübersicht oder ⋯ › Aufzeichnungen: Liste aller Stände, <b>Jetzt aufzeichnen</b>, Abstand ändern.</li>
    <li>Einen Stand antippen: er erscheint in der Präsentation (Karte und Innenansicht). Mit ◀ ▶ blättern, mit dem Export-Knopf als Bild sichern, „Zur aktuellen Lage“ beendet die Ansicht.</li>
    <li>Die Aufzeichnungen sind in der Lage-Datei und in der Archivdatei enthalten.</li></ul>
    <h4>Einheit (mehrere Tablets)</h4>
    <ul><li>Eigene Geräte melden sich auf der Startseite mit <b>Anmelden</b> (Benutzerkonto: Name + Passwort) an. Konten legt ein <b>Admin</b> in der <b>Verwaltung</b> an (getrennte Anwendung mit eigener Adresse, auch am PC): Personenkonten (melden sich an und ab) oder Gerätekonten (bleiben angemeldet, Einstellungen werden im Konto gesichert).</li>
    <li>Rollen: <b>Admin</b> verwaltet Konten, Geräte, FE2 und Einladungslinks, alles in der Verwaltung. <b>Führungskraft</b> legt Einsätze an, leitet und beendet sie und gibt Gäste frei. Passwort vergessen: ein Admin vergibt ein neues.</li>
    <li>Fremde Tablets (Nachbarwehr, KBM …) bekommen den <b>Gast-Link</b>. Sie erscheinen als „wartet auf Freigabe“; eine Führungskraft gibt sie mit einem Tipp frei. Nach Einsatzende ist die Gast-Freigabe automatisch wieder weg.</li>
    <li>Bei Verlust eines Geräts sperrt ein Admin das Konto oder Gerät in der Verwaltung.</li>
    <li>Startet ein Tablet einen <b>Neuen Einsatz</b>, werden alle anderen automatisch eingebucht. Läuft schon einer, bietet die App das Beitreten an.</li>
    <li>Das startende Tablet ist <b>Host</b> (rotes Schild oben). Über das Schild: Host an ein anderes Gerät der Einheit übergeben, Host übernehmen (z. B. wenn das Tablet ausfällt) oder den Einsatz für alle beenden.</li></ul>
    <h4>Fahrzeug abstellen</h4>
    <ul><li>Unter ⋯ › <b>Mein Fahrzeug</b> einmal festlegen, zu welchem Fahrzeug dieses Tablet gehört (Zeichen, Text, Funkrufname). Fahrzeuge aus der Verwaltung lassen sich dort einfach antippen.</li>
    <li>Am Einsatzort am Fahrzeug auf der Karte <b>Mehr</b> › <b>Fahrzeug abstellen</b> drücken, Genauigkeit abwarten, <b>Hier fixieren</b>. Das Fahrzeug steht dann fest auf der Lagekarte, auch wenn das Tablet weggetragen wird. Erneut drücken versetzt es.</li></ul>
    <h4>Präsentation</h4>
    <ul><li>Zeigt Lagekarte und Innenansicht nebeneinander (iPad hochkant: untereinander), mit Einsatzdaten, Uhrzeit und den letzten Meldungen. Nur Ansehen: verschieben und zoomen geht, Bearbeiten nicht.</li>
    <li>Ideal für die Lagebesprechung oder per AirPlay auf einem Bildschirm. Mit Mehrgeräte-Sync aktualisiert sich die Präsentation live.</li>
    <li>Unten bei der Innenansicht das Geschoss wählen. Oben über <b>Aufzeichnungen</b> frühere Stände zeigen.</li></ul>
    <h4>Grundriss</h4>
    <ul><li><b>Wand</b>: grob zeichnen – Striche werden automatisch gerade, rechtwinklig und am Raster ausgerichtet. Ein Rechteck in einem Zug wird zu vier Wänden.</li>
    <li><b>Skizze</b>: frei skizzieren und danach mit <b>Umwandeln</b> in einen Grundriss verwandeln.</li>
    <li><b>Tür/Fenster</b>: auf eine Wand tippen. Antippen im Modus Bewegen zum Ändern (Breite, Anschlag) oder entlang der Wand ziehen.</li>
    <li><b>Bewegen</b>: Wand-Ecken ziehen, Wand antippen für Länge oder Löschen.</li>
    <li><b>+ Geschoss</b>: neues Stockwerk darüber oder darunter, wahlweise mit übernommenem Grundriss. Aktives Geschoss nochmal antippen für Umbenennen, Duplizieren, Löschen.</li></ul>
    <h4>Teilen</h4><ul><li>Export-Knopf oben: PNG-Bild über das iPad-Teilen-Menü (AirDrop, Mail, Drucken, In Dateien sichern).</li>
    <li><b>Lage-Datei</b>: für einen offenen Einsatz, zum Sichern oder Weiterarbeiten auf einem anderen Gerät (ohne Fotos).</li>
    <li><b>Archivdatei</b>: für einen abgeschlossenen Einsatz, verschlüsselt, mit Lagekarte, Fotos, Protokollen, Logfile und Berichten. Danach lässt er sich vom Server löschen. Öffnen über ⋯ › Einsatz aus Datei öffnen.</li>
    <li><b>ZIP</b>: PDF und Fotos für die Auswertung am PC, außerhalb der App.</li></ul></div>` });
}
window.addEventListener("resize", () => {
  resizeMap();
  if (document.body.dataset.mode !== "map") render();
});
document.addEventListener("gesturestart", (e) => e.preventDefault());
window.addEventListener("beforeunload", () => {
  if (S.e) persist();
});
if ("serviceWorker" in navigator && location.protocol !== "file:") {
  const hadController = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!hadController || reloading) return;
    reloading = true;
    if (S.e) persist();
    location.reload();
  });
  let reg0 = null, ready = false;
  const apply = () => {
    var _a7;
    if (S.e) persist();
    (_a7 = reg0 == null ? void 0 : reg0.waiting) == null ? void 0 : _a7.postMessage("skip");
  };
  const onReady = () => {
    if (!hadController) return;
    ready = true;
    if (document.body.dataset.screen !== "editor") return apply();
    if (!$("#updBanner")) {
      document.body.insertAdjacentHTML("beforeend", '<div id="updBanner" class="upd-banner">Neue Version bereit – wird beim Zurückgehen zur Startseite installiert. <button type="button" class="btn small">Jetzt</button></div>');
      $("#updBanner button").addEventListener("click", apply);
    }
  };
  window.__lkUpdate = () => {
    if (ready) apply();
  };
  navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" }).then((reg) => {
    reg0 = reg;
    if (reg.waiting) onReady();
    reg.addEventListener("updatefound", () => {
      const n = reg.installing;
      n == null ? void 0 : n.addEventListener("statechange", () => {
        if (n.state === "installed" && navigator.serviceWorker.controller) onReady();
      });
    });
    const check2 = () => {
      var _a7, _b2, _c;
      try {
        (_c = (_b2 = (_a7 = reg == null ? void 0 : reg.update) == null ? void 0 : _a7.call(reg)) == null ? void 0 : _b2.catch) == null ? void 0 : _c.call(_b2, () => {
        });
      } catch (e) {
      }
    };
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) check2();
    });
    setInterval(check2, 30 * 6e4);
  }).catch(() => {
  });
}
async function hardUpdate() {
  var _a7, _b2;
  if (S.e) persist();
  toast("App wird neu geladen…");
  try {
    for (const r of await ((_b2 = (_a7 = navigator.serviceWorker) == null ? void 0 : _a7.getRegistrations) == null ? void 0 : _b2.call(_a7)) || []) await r.unregister();
    for (const k of await caches.keys()) if (!k.startsWith("lk-tiles")) await caches.delete(k);
  } catch (e) {
  }
  location.reload();
}
$(".home-foot").insertAdjacentHTML("beforeend", ` · Version ${APP_VERSION} · <a href="#" id="anlLink">Anleitung</a> · <a href="#" id="newsLink">Was ist neu${newsUnread(NEWS_KEY, NEUES) ? ' <span class="badge">neu</span>' : ""}</a> · <a href="#" id="hardUpdate">App aktualisieren</a>`);
$("#anlLink").addEventListener("click", (e) => {
  e.preventDefault();
  showAnleitung();
});
$("#newsLink").addEventListener("click", (e) => {
  e.preventDefault();
  showNews();
});
$("#hardUpdate").addEventListener("click", (e) => {
  e.preventDefault();
  hardUpdate();
});
$(".home-foot").insertAdjacentHTML("beforeend", ' · <a href="#" id="fbLink">Fehler melden / Idee</a>');
$("#fbLink").addEventListener("click", (e) => {
  e.preventDefault();
  feedbackDlg();
});
initFeedback(APP_VERSION);
var _a6, _b;
(_b = (_a6 = navigator.storage) == null ? void 0 : _a6.persist) == null ? void 0 : _b.call(_a6).catch(() => {
});
setTimeout(() => preload(), 15e3);
showHome();
var dokuInfo = () => {
  var _a7, _b2;
  return S.e && { id: S.e.id, created: S.e.created, ...S.e.alarm || {}, stichwort: ((_a7 = S.e.alarm) == null ? void 0 : _a7.stichwort) || S.e.stichwort || S.e.title, strasse: ((_b2 = S.e.alarm) == null ? void 0 : _b2.strasse) || S.e.ort || "", closed: S.e.closed || null, auf: S.e.auf || null, ueb: !!S.e.ueb, titel: S.e.title, sicher: S.e.alarm || {} };
};
window.Lagekarte = {
  rooms: () => S.e ? listRooms(S.e, roomArea) : [],
  // Einsatzdaten für die Doku (ohne Mitteiler/Bemerkung – die bleiben nur im Speicher, s. takeFax)
  // sicher: Angaben aus Alarmfax oder FE2, alles andere ist aus Titel und Ort abgeleitet
  einsatz: () => dokuInfo(),
  // Fahrzeug dieses Tablets – gilt für Lagekarte und Doku gemeinsam
  vehicle: () => prefs.myVeh ? prefs.myVeh.text || prefs.myVeh.label || "" : "",
  setVehicle: (name) => {
    var _a7, _b2, _c;
    name = String(name || "").trim();
    if (!name) return;
    prefs.myVeh = { key: ((_a7 = prefs.myVeh) == null ? void 0 : _a7.key) || Math.random().toString(36).slice(2, 10), sym: ((_b2 = prefs.myVeh) == null ? void 0 : _b2.sym) || "fw-hlf", label: ((_c = prefs.myVeh) == null ? void 0 : _c.label) || "", ...prefs.myVeh, text: name };
    savePrefs();
  },
  // Lagebericht für das Einsatztagebuch: Lagekarte, Grundriss, Funkskizze als Bilder, Stärkemeldung und Wetter
  report: async () => buildReport(),
  // Gemeinsames Einsatztagebuch. Schreiben geht nur im geöffneten Einsatz, sonst kommt null/false zurück
  diary: (id) => diary(id),
  // Gemeinsame Doku (dokusync.js): Änderung melden, sofort abgleichen, Stand, Fotos und Kartenbilder anderer Tablets
  dokuNeu: (id) => anstossen(id),
  dokuJetzt: (id) => jetzt(id),
  dokuStand: (id) => status(id),
  dokuGeteilt: () => darf(),
  dokuFoto: (id, art) => holen(id, art),
  dokuLage: (id) => lageVon(id),
  geraet: () => myName(),
  // Checklisten und Einstellung der Einheit { list, einst }; neu(…) meldet sich, wenn der Server etwas anderes hat
  checklisten: (neu) => listen(neu),
  clAngebot: (list, einst, text) => angebot(list, einst, text),
  berichte: (doc) => openBerichte(doc),
  diaryAdd: (id, text, bem) => {
    var _a7;
    return ((_a7 = S.e) == null ? void 0 : _a7.id) === id ? addEntry(text, bem) : null;
  },
  diaryEdit: (id, entry2, v, nachtrag) => {
    var _a7;
    return ((_a7 = S.e) == null ? void 0 : _a7.id) === id && editEntry(entry2, v, nachtrag);
  },
  diaryDel: (id, entry2) => {
    var _a7;
    return ((_a7 = S.e) == null ? void 0 : _a7.id) === id && removeEntry(entry2);
  },
  // Fax-Foto lesen (für die Doku beim Abschließen)
  readFax: async (file) => bestFax(await readFaxImage(file)),
  takeFax: (id) => {
    const f = pendingFax && pendingFax.id === id ? pendingFax.data : null;
    pendingFax = null;
    return f;
  },
  resolve: (text) => S.e ? resolveRoomVars(text, S.e, roomArea) : text,
  // Doku ist entsperrt und bereit für Aufrufe aus der Lagekarte
  dokuReady: () => dokuWait.splice(0).forEach((r) => r()),
  // Doku hat den Einsatz abgeschlossen
  onClosed: (id) => onClosed(id),
  // Ein gemeinsamer Abschluss: der Knopf in der Doku läuft über denselben Weg wie Startmenü und Einstellungen
  canClose: () => !!S.e && !notHost() && !S.e.closed,
  close: () => closeEinsatz()
};
function checkJoinHash() {
  if (location.hash.startsWith("#lage=")) {
    const id = decodeURIComponent(location.hash.slice(6));
    history.replaceState(null, "", location.pathname);
    if (listEinsaetze().some((x) => x.id === id && x.closed)) openEinsatz(id);
    return;
  }
  if (location.hash.startsWith("#unit=")) {
    const h = location.hash;
    history.replaceState(null, "", location.pathname);
    joinUnit(h);
    return;
  }
  if (location.hash.startsWith("#sb=")) {
    const d = parseSetup(location.hash);
    history.replaceState(null, "", location.pathname);
    if (d) {
      prefs.sb = d;
      savePrefs();
      toast("Supabase-Zugangsdaten übernommen – jetzt anmelden", 5e3);
    }
  }
}
async function endHome() {
  var _a7, _b2, _c, _d;
  const id = (_a7 = S.e) == null ? void 0 : _a7.id, ed = (_c = (_b2 = $("#dokuView iframe")) == null ? void 0 : _b2.contentWindow) == null ? void 0 : _c.EDEmbed;
  if (ed == null ? void 0 : ed.fertig) await Promise.race([ed.fertig().catch(() => {
  }), new Promise((r) => setTimeout(r, 8e3))]);
  if (((_d = S.e) == null ? void 0 : _d.id) === id) showHome();
}
initUnit({ open: (id) => openEinsatz(id), home: () => endHome(), vehicle: (after, opt2) => vehicleDlg(after, opt2), alarm: alarmEinsatz });
hooks.wer = myName;
initDoku({ info: dokuInfo, rahmen: () => {
  var _a7;
  return (_a7 = $("#dokuView iframe")) == null ? void 0 : _a7.contentWindow;
}, offen: () => !!$("#dokuView iframe") }).catch((err) => console.warn("Gemeinsame Doku", err));
initUebung(uebHost, () => {
  var _a7;
  return !((_a7 = S.e.sync) == null ? void 0 : _a7.room) || S.e.sync.room === activeRoom();
}, uebLeitung);
checkJoinHash();
window.addEventListener("hashchange", checkJoinHash);
window.__lkReady = true;
