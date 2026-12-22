// AUTOMATISCH ERZEUGT aus js/*.js (tools/build-legacy.sh) – nicht von Hand ändern.
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __defNormalProp = (obj, key2, value) => key2 in obj ? __defProp(obj, key2, { enumerable: true, configurable: true, writable: true, value }) : obj[key2] = value;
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
    for (let key2 of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key2) && key2 !== except)
        __defProp(to, key2, { get: () => from[key2], enumerable: !(desc = __getOwnPropDesc(from, key2)) || desc.enumerable });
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
var __publicField = (obj, key2, value) => __defNormalProp(obj, typeof key2 !== "symbol" ? key2 + "" : key2, value);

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
function sheet({ title, body = "", buttons = [], onOpen, wide = false }) {
  const root = $("#sheets");
  const wrap = document.createElement("div");
  wrap.className = "sheet-wrap";
  wrap.innerHTML = `<div class="sheet ${wide ? "wide" : ""}" role="dialog">
    <div class="sheet-head"><h2>${esc(title || "")}</h2><button class="icon-btn close" aria-label="Schließen">✕</button></div>
    <div class="sheet-body"></div><div class="sheet-foot"></div></div>`;
  const bodyEl = wrap.querySelector(".sheet-body");
  if (typeof body === "string") bodyEl.innerHTML = body;
  else bodyEl.append(body);
  const foot = wrap.querySelector(".sheet-foot");
  let closed = false;
  const api2 = {
    el: wrap,
    body: bodyEl,
    close() {
      var _a3;
      if (closed) return;
      closed = true;
      wrap.classList.remove("open");
      setTimeout(() => wrap.remove(), 200);
      (_a3 = api2.onClose) == null ? void 0 : _a3.call(api2);
    }
  };
  for (const b of buttons) {
    const btn = document.createElement("button");
    btn.className = "btn " + (b.cls || "");
    btn.textContent = b.label;
    btn.onclick = async () => {
      var _a3;
      const r = await ((_a3 = b.onClick) == null ? void 0 : _a3.call(b, api2));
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
function newsUnread(key2, list) {
  try {
    return localStorage.getItem(key2) !== mainVer(list[0].v);
  } catch (e) {
    return false;
  }
}
function newsDlg(key2, list) {
  try {
    localStorage.setItem(key2, mainVer(list[0].v));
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
  var _a3;
  if (inFrame() && blob.type.startsWith("image/")) {
    const url = URL.createObjectURL(blob);
    sheet({ title: filename, wide: true, body: `<img src="${url}" alt="" style="width:100%;border:1px solid #ddd;border-radius:8px;-webkit-touch-callout:default;user-select:auto"><div class="hint">In der Vorschau ist kein Download möglich. Bild gedrückt halten (iPad) oder Rechtsklick, um es zu sichern. In der installierten App öffnet sich hier das Teilen-Menü.</div>` });
    return;
  }
  const file = new File([blob], filename, { type: blob.type });
  if ((_a3 = navigator.canShare) == null ? void 0 : _a3.call(navigator, { files: [file] })) {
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
var $, $$, uid, esc, fmtTime, fmtDate, fmtDateTime, clamp, dist, toastTimer, mainVer, tzFont, svgDataUrl, googleNavUrl;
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

// js/state.js
var state_exports = {};
__export(state_exports, {
  S: () => S,
  blankFloor: () => blankFloor,
  commit: () => commit,
  createEinsatz: () => createEinsatz,
  deleteEinsatz: () => deleteEinsatz,
  emit: () => emit,
  hooks: () => hooks,
  importEinsatz: () => importEinsatz,
  listEinsaetze: () => listEinsaetze,
  loadEinsatz: () => loadEinsatz,
  onChange: () => onChange,
  persist: () => persist,
  prefs: () => prefs,
  redo: () => redo,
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
  const list = listEinsaetze().filter((x) => x.id !== e.id);
  list.unshift({ id: e.id, title: e.title, ort: e.ort, created: e.created, updated: e.updated, closed: e.closed || null, level: e.level || "gross" });
  writeIndex(list);
}
function deleteEinsatz(id) {
  localStorage.removeItem(PRE + id);
  localStorage.removeItem("lk:sync:" + id);
  writeIndex(listEinsaetze().filter((x) => x.id !== id));
}
function createEinsatz({ title, ort = "", stichwort = "", level = "karte" }) {
  const now = Date.now();
  const e = {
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
  saveEinsatz(e);
  return e;
}
function importEinsatz(obj) {
  if (!obj || !obj.map || !obj.floors) throw new Error("Keine gültige Lagekarten-Datei");
  const exists = loadEinsatz(obj.id);
  if (exists) obj.id = uid();
  saveEinsatz(migrate(obj));
  return obj;
}
function setCurrent(e) {
  S.e = e;
  S.undo = [];
  S.redo = [];
  emit();
}
function onChange(fn) {
  S.listeners.add(fn);
}
function emit() {
  for (const fn of S.listeners) fn();
}
function snapshot() {
  S.undo.push(JSON.stringify(S.e));
  if (S.undo.length > 80) S.undo.shift();
  S.redo = [];
}
function persist() {
  var _a3;
  saveEinsatz(S.e);
  (_a3 = hooks.afterPersist) == null ? void 0 : _a3.call(hooks);
}
function commit(fn) {
  var _a3;
  snapshot();
  fn(S.e);
  (_a3 = hooks.reconcile) == null ? void 0 : _a3.call(hooks, S.e);
  persist();
  emit();
}
function undo() {
  if (!S.undo.length) return false;
  S.redo.push(JSON.stringify(S.e));
  S.e = JSON.parse(S.undo.pop());
  persist();
  emit();
  return true;
}
function redo() {
  if (!S.redo.length) return false;
  S.undo.push(JSON.stringify(S.e));
  S.e = JSON.parse(S.redo.pop());
  persist();
  emit();
  return true;
}
function savePrefs() {
  localStorage.setItem(PREFS, JSON.stringify(prefs));
}
var IDX, PRE, PREFS, unsaved, warnT, S, hooks, prefs;
var init_state = __esm({
  "js/state.js"() {
    init_util();
    IDX = "lk:index";
    PRE = "lk:e:";
    PREFS = "lk:prefs";
    unsaved = /* @__PURE__ */ new Set();
    warnT = null;
    S = { e: null, view: null, undo: [], redo: [], listeners: /* @__PURE__ */ new Set() };
    hooks = { afterPersist: null, reconcile: null };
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

// js/afspdf.js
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
async function makeDoc(title, { landscape = false } = {}) {
  const { PDFDocument, StandardFonts, rgb } = await lib();
  const doc = await PDFDocument.create();
  doc.setTitle(safe(title));
  doc.setCreator("Führungsassistent");
  doc.setProducer("Führungsassistent");
  const R2 = await doc.embedFont(StandardFonts.Helvetica), B = await doc.embedFont(StandardFonts.HelveticaBold);
  const C = { ink: rgb(0.06, 0.11, 0.18), mut: rgb(0.38, 0.43, 0.5), line: rgb(0.82, 0.85, 0.89), navy: rgb(27 / 255, 51 / 255, 96 / 255), red: rgb(200 / 255, 16 / 255, 46 / 255), zebra: rgb(0.96, 0.97, 0.98), white: rgb(1, 1, 1) };
  const PW = landscape ? 841.89 : 595.28, PH = landscape ? 595.28 : 841.89, ML = 36, MR = 36, CW = PW - ML - MR, TOP = PH - 70, BOT = 46;
  const e = S.e;
  const D = { doc, R: R2, B, C, PW, PH, ML, CW, page: null, y: 0, pages: [] };
  D.newPage = () => {
    D.page = doc.addPage([PW, PH]);
    D.pages.push(D.page);
    D.page.drawRectangle({ x: 0, y: PH - 6, width: PW, height: 6, color: C.red });
    D.page.drawText(safe(title), { x: ML, y: PH - 34, size: 15, font: B, color: C.navy });
    D.page.drawText(safe(`${e.title || ""}${e.ort ? " · " + e.ort : ""}`), { x: ML, y: PH - 50, size: 9.5, font: R2, color: C.mut });
    D.page.drawLine({ start: { x: ML, y: PH - 58 }, end: { x: PW - MR, y: PH - 58 }, thickness: 0.7, color: C.line });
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
    D.page.drawText(safe(text), { x: ML, y: D.y - 12, size: 12, font: B, color: C.navy });
    D.y -= 20;
  };
  D.p = (text, { size = 9.5, font: font2 = R2, color = C.ink, gap = 3 } = {}) => {
    for (const l of D.wrap(text, font2, size, CW)) {
      D.need(size + gap);
      D.page.drawText(l, { x: ML, y: D.y - size, size, font: font2, color });
      D.y -= size + gap;
    }
  };
  D.kv = (rows, kw = 130) => {
    for (const [k, v] of rows) {
      const lines = D.wrap(v || "–", R2, 9.5, CW - kw);
      D.need(lines.length * 12.5 + 2);
      D.page.drawText(safe(k), { x: ML, y: D.y - 9.5, size: 9.5, font: B, color: C.mut });
      lines.forEach((l, i2) => D.page.drawText(l, { x: ML + kw, y: D.y - 9.5 - i2 * 12.5, size: 9.5, font: R2, color: C.ink }));
      D.y -= lines.length * 12.5 + 3;
    }
  };
  D.table = (cols, rows, { size = 8.5 } = {}) => {
    const tot = cols.reduce((a, c) => a + c.w, 0), ws = cols.map((c) => c.w / tot * CW), pad = 3, lh = size + 2.5;
    const head = () => {
      const hl = cols.map((c, i2) => D.wrap(c.t, B, size, ws[i2] - 2 * pad)), hh = Math.max(...hl.map((l) => l.length)) * lh + 2 * pad;
      D.need(hh + lh + 2 * pad);
      D.page.drawRectangle({ x: ML, y: D.y - hh, width: CW, height: hh, color: C.navy });
      let x = ML;
      hl.forEach((ls, i2) => {
        ls.forEach((l, k) => D.page.drawText(l, { x: x + pad, y: D.y - pad - size - k * lh + 1, size, font: B, color: C.white }));
        x += ws[i2];
      });
      D.y -= hh;
    };
    head();
    rows.forEach((r, ri) => {
      const cl = r.map((v, i2) => D.wrap(v != null ? v : "", i2 === 0 ? B : R2, size, ws[i2] - 2 * pad)), rh = Math.max(1, ...cl.map((l) => l.length)) * lh + 2 * pad;
      if (D.y - rh < BOT) {
        D.newPage();
        head();
      }
      if (ri % 2) D.page.drawRectangle({ x: ML, y: D.y - rh, width: CW, height: rh, color: C.zebra });
      let x = ML;
      cl.forEach((ls, i2) => {
        ls.forEach((l, k) => D.page.drawText(l, { x: x + pad, y: D.y - pad - size - k * lh + 1, size, font: i2 === 0 ? B : R2, color: C.ink }));
        x += ws[i2];
      });
      D.page.drawLine({ start: { x: ML, y: D.y - rh }, end: { x: ML + CW, y: D.y - rh }, thickness: 0.4, color: C.line });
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
      p.drawText(safe(`Erstellt ${fmtDateTime(Date.now())} · Führungsassistent`), { x: ML, y: 24, size: 8, font: R2, color: C.mut });
      const s = `Seite ${i2 + 1} von ${n}`;
      p.drawText(s, { x: PW - MR - R2.widthOfTextAtSize(s, 8), y: 24, size: 8, font: R2, color: C.mut });
    });
    return new Blob([await doc.save()], { type: "application/pdf" });
  };
  D.newPage();
  return D;
}
function unitsOf(e) {
  var _a3;
  const m = /* @__PURE__ */ new Map();
  for (const u of Object.values(e.afsUnits || {})) m.set(u.label, { ...u, gfs: new Set(u.gf ? [u.gf] : []) });
  for (const v of ((_a3 = hooks2.vehicles) == null ? void 0 : _a3.call(hooks2)) || []) {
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
async function reportPages(D, j) {
  var _a3, _b2, _c, _d;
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
    ["Zugewiesen", dt((_a3 = j.ts) == null ? void 0 : _a3.zugewiesen)],
    ["Übernommen (3)", dt((_b2 = j.ts) == null ? void 0 : _b2.uebernommen)],
    ["An Einsatzstelle (4)", dt((_c = j.ts) == null ? void 0 : _c.vorort)],
    ["Erledigt", dt((_d = j.ts) == null ? void 0 : _d.erledigt)],
    ["Tätigkeit vor Ort", [r.beginn, r.ende].filter(Boolean).join(" – ")],
    ["Maßnahmen", (r.mass || []).join(", ")],
    ["Bemerkung", r.text],
    ["Hinweis der AFS", j.hint]
  ].filter(([, v]) => v));
  const photos = (await Promise.all((r.photos || []).map((id) => {
    var _a4;
    return (_a4 = hooks2.photo) == null ? void 0 : _a4.call(hooks2, id);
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
  var _a3, _b2;
  const D = await makeDoc("Gesamtbericht Abschnittsführungsstelle", { landscape: true });
  const js = jobsOf(e), done = js.filter((j) => j.status === "erledigt"), units = unitsOf(e);
  const crew2 = units.reduce((a, u) => a + (+u.staerke || 0), 0);
  D.h("Lage");
  D.kv([
    ["Bezeichnung", e.title],
    ["Stichwort", e.stichwort],
    ["Bereich / Ort", e.ort],
    ["Beginn", dt(e.created)],
    ["Ende", dt(e.closed || ((_a3 = e.afsSign) == null ? void 0 : _a3.t) || Date.now())],
    ["Einsatzstellen", `${js.length} gesamt · ${done.length} abgeschlossen · ${js.length - done.length} offen`],
    ["Fahrzeuge", `${units.length}${crew2 ? ` · ${crew2} Einsatzkräfte` : ""}`]
  ], 150);
  D.h("Wetter im Verlauf");
  const wl = (e.wxlog || []).slice();
  if (!wl.length && ((_b2 = e.weather) == null ? void 0 : _b2.cur)) wl.push({ t: e.weather.obs || e.weather.t, ...e.weather.cur });
  if (wl.length) D.table(
    [{ t: "Zeit", w: 9 }, { t: "Wind", w: 12 }, { t: "Böen", w: 8 }, { t: "Temperatur", w: 9 }, { t: "Niederschlag", w: 10 }, { t: "Wetter", w: 18 }, { t: "Warnungen", w: 34 }],
    wl.map((w) => {
      var _a4;
      return [dt(w.t), `${dirName(w.wdir)} ${(_a4 = w.wspd) != null ? _a4 : "–"} km/h`, w.gust != null ? w.gust + " km/h" : "–", w.temp != null ? String(w.temp).replace(".", ",") + " °C" : "–", w.prec != null ? String(w.prec).replace(".", ",") + " mm" : "–", w.cond || "", (w.alerts || []).join("; ")];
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
    var _a3;
    const e = S.e, body = document.createElement("div");
    body.innerHTML = `<div class="form"><label>Name Leiter AFS<input class="input" name="n" value="${esc(((_a3 = e.afsSign) == null ? void 0 : _a3.name) || "")}" placeholder="Vor- und Nachname"></label>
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
    let ok = false;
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
      commit((ev) => {
        ev.afsSign = sign;
        ev.log.push({ id: Math.random().toString(36).slice(2), t: sign.t, text: `Gesamtbericht AFS unterschrieben (${name})` });
      });
      ok = true;
    } }] });
    const close2 = sh.onClose;
    sh.onClose = () => {
      close2 == null ? void 0 : close2();
      res(ok);
    };
  });
}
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
  var _a3, _b2;
  const c = wx == null ? void 0 : wx.cur;
  if (!(ev == null ? void 0 : ev.afs) || !c) return;
  ev.wxlog || (ev.wxlog = []);
  const last2 = ev.wxlog[ev.wxlog.length - 1], now = Date.now();
  const turn = last2 && c.wdir != null && last2.wdir != null ? Math.abs((c.wdir - last2.wdir + 540) % 360 - 180) : 0;
  if (last2 && now - last2.t < 30 * 6e4 && turn < 45 && Math.abs((c.wspd || 0) - (last2.wspd || 0)) < 15 && (wx.alerts || []).length === (last2.alerts || []).length) return;
  const h = (wx.hours || [])[0];
  ev.wxlog.push({ t: now, wdir: c.wdir, wspd: c.wspd, gust: c.gust, temp: c.temp, prec: (_b2 = (_a3 = c.prec) != null ? _a3 : h == null ? void 0 : h.prec) != null ? _b2 : null, cond: c.cond || "", alerts: (wx.alerts || []).map((a) => a.head || a.ev).filter(Boolean) });
}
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
var hooks2, initAfsPdf, libP, WIN, safe, nr3, hm, dt, PRIO, prioOf, TOOLS, STAT, DIRS, dirName, jobsOf, gfOf, jobRow, JOB_COLS, fileBase, exportList, exportReport, CRC, crc32;
var init_afspdf = __esm({
  "js/afspdf.js"() {
    init_state();
    init_util();
    hooks2 = {};
    initAfsPdf = (h) => {
      hooks2 = h;
    };
    libP = null;
    WIN = "€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ";
    safe = (s) => String(s != null ? s : "").replace(/[\u2028\u2029\t\r]/g, " ").replace(/./gsu, (ch) => {
      const c = ch.codePointAt(0);
      return c === 10 || c >= 32 && c < 127 || c >= 160 && c <= 255 || WIN.includes(ch) ? ch : ch === "→" ? "->" : "";
    });
    nr3 = (n) => String(n || 0).padStart(3, "0");
    hm = (t) => t ? fmtTime(t) : "–";
    dt = (t) => t ? fmtDateTime(t) : "–";
    PRIO = { 1: "Sofort", 2: "Dringend", 3: "Normal" };
    prioOf = (j) => (j == null ? void 0 : j.prio) === "dringend" ? 2 : PRIO[+(j == null ? void 0 : j.prio)] ? +j.prio : 3;
    TOOLS = { ms: "Motorsäge", ws: "Wassersauger", tp: "Tauchpumpe" };
    STAT = { offen: "offen", zugewiesen: "zugewiesen", uebernommen: "übernommen", vorort: "an Einsatzstelle", erledigt: "erledigt" };
    DIRS = ["N", "NNO", "NO", "ONO", "O", "OSO", "SO", "SSO", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
    dirName = (d) => d == null ? "–" : DIRS[Math.round((d % 360 + 360) % 360 / 22.5) % 16];
    jobsOf = (e) => (e.jobs || []).slice().sort((a, b) => a.nr - b.nr);
    gfOf = (j) => {
      var _a3;
      return ((_a3 = j.report) == null ? void 0 : _a3.gf) || j.gf || "";
    };
    jobRow = (j) => {
      var _a3, _b2, _c, _d;
      return [nr3(j.nr), [j.title, j.lnr ? "Leitst.-Nr. " + j.lnr : ""].filter(Boolean).join("\n"), j.adr || "", PRIO[prioOf(j)], hm(j.t), hm((_a3 = j.ts) == null ? void 0 : _a3.zugewiesen), hm((_b2 = j.ts) == null ? void 0 : _b2.uebernommen), hm((_c = j.ts) == null ? void 0 : _c.vorort), hm((_d = j.ts) == null ? void 0 : _d.erledigt), j.vehName || "", gfOf(j), STAT[j.status] || j.status];
    };
    JOB_COLS = [{ t: "Nr.", w: 4 }, { t: "Stichwort", w: 15 }, { t: "Einsatzort", w: 16 }, { t: "Prio", w: 6 }, { t: "Meldung", w: 5.5 }, { t: "Zugew.", w: 5.5 }, { t: "Übern. (3)", w: 5.5 }, { t: "An ESt (4)", w: 5.5 }, { t: "Erledigt", w: 5.5 }, { t: "Fahrzeug", w: 12 }, { t: "Gruppenführer", w: 11 }, { t: "Status", w: 7 }];
    fileBase = (e) => safeName(e.title || "AFS");
    exportList = () => busy("Einsatzliste wird erstellt", async () => shareOrDownload(await listPdf(), fileBase(S.e) + "_Einsatzliste.pdf"));
    exportReport = (j) => busy("Kurzbericht wird erstellt", async () => shareOrDownload(await reportPdf(j), `${fileBase(S.e)}_ESt_${nr3(j.nr)}_Kurzbericht.pdf`));
    CRC = (() => {
      const t = new Uint32Array(256);
      for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
        t[n] = c >>> 0;
      }
      return t;
    })();
    crc32 = (u8) => {
      let c = 4294967295;
      for (let i2 = 0; i2 < u8.length; i2++) c = CRC[(c ^ u8[i2]) & 255] ^ c >>> 8;
      return (c ^ 4294967295) >>> 0;
    };
  }
});

// js/config.js
var SB_DEFAULT;
var init_config = __esm({
  "js/config.js"() {
    SB_DEFAULT = {
      url: "https://eyzmrlascnpiccwxgvrg.supabase.co",
      key: "sb_publishable_UGhinkG9pGptMAoYhgVR7w_P7RtOREC"
    };
  }
});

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
function fieldMarks(data) {
  const out = {};
  for (const [k, v] of Object.entries(data || {})) if (v !== void 0) out[k] = mark(v);
  return out;
}
function merge(base2, local, remote) {
  var _a3;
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
    if ((l == null ? void 0 : l.l) && (r == null ? void 0 : r.l) && ((_a3 = base2[k]) == null ? void 0 : _a3.l)) data[k] = mergeList(base2[k].l, local[k], remote[k], () => conflicts.push(k));
    else conflicts.push(k);
  }
  return { data, conflicts: [...new Set(conflicts)] };
}
function mergeList(base2, local, remote, conflict) {
  const mine = new Map(local.map((x) => [x.id, x])), theirs = new Set(remote.map((x) => x.id)), out = [];
  for (const r of remote) {
    const l = mine.get(r.id), b = base2[r.id], rh = H(r);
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
var H, WHOLE, mergeable, isList, mark, same;
var init_merge = __esm({
  "js/merge.js"() {
    H = (d) => cyrb(JSON.stringify(d));
    WHOLE = /* @__PURE__ */ new Set(["img", "fbg", "wx", "log"]);
    mergeable = (kind) => !WHOLE.has(kind);
    isList = (v) => Array.isArray(v) && v.every((x) => x && typeof x === "object" && x.id != null);
    mark = (v) => isList(v) ? { l: Object.fromEntries(v.map((x) => [x.id, H(x)])) } : H(v);
    same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  }
});

// js/e2e.js
async function key() {
  var _a3;
  const raw = (_a3 = prefs.unit) == null ? void 0 : _a3.ek;
  if (!raw) throw new Error("Kein Schlüssel für die Einheit – bitte über einen aktuellen Einladungslink neu beitreten");
  if (cache.raw !== raw) cache = { raw, key: await crypto.subtle.importKey("raw", unb64(raw), "AES-GCM", false, ["encrypt", "decrypt"]) };
  return cache.key;
}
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
async function accKeys(name, pw) {
  const enc2 = new TextEncoder();
  const base2 = await crypto.subtle.importKey("raw", enc2.encode(String(pw)), "PBKDF2", false, ["deriveBits"]);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc2.encode("lagekarte-konto:" + accLogin(name)), iterations: 31e4 }, base2, 512));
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
var b64, unb64, cache, newKey, hasKey, toB64, fromB64, accLogin;
var init_e2e = __esm({
  "js/e2e.js"() {
    init_state();
    b64 = (u8) => btoa(String.fromCharCode(...u8)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
    cache = { raw: null, key: null };
    newKey = () => b64(crypto.getRandomValues(new Uint8Array(32)));
    hasKey = () => {
      var _a3;
      return !!((_a3 = prefs.unit) == null ? void 0 : _a3.ek);
    };
    toB64 = (u8) => {
      let s = "";
      for (let i2 = 0; i2 < u8.length; i2 += 32768) s += String.fromCharCode(...u8.subarray(i2, i2 + 32768));
      return btoa(s);
    };
    fromB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
    accLogin = (name) => String(name || "").trim().toLowerCase().replace(/\s+/g, " ");
  }
});

// vendor/qr/qrcode.mjs
var qrcode, QRMode, QRErrorCorrectionLevel, QRMaskPattern, QRUtil, QRMath, qrPolynomial, QRRSBlock, qrBitBuffer, qrNumber, qrAlphaNum, qr8BitByte, qrKanji, byteArrayOutputStream, base64EncodeOutputStream, base64DecodeInputStream, gifImage, createDataURL, qrcode_default, stringToBytes;
var init_qrcode = __esm({
  "vendor/qr/qrcode.mjs"() {
    qrcode = function(typeNumber, errorCorrectionLevel) {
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
        const read = function() {
          const b = bin.read();
          if (b == -1) throw "eof";
          return b;
        };
        let count = 0;
        const unicodeMap2 = {};
        while (true) {
          const b0 = bin.read();
          if (b0 == -1) break;
          const b1 = read();
          const b2 = read();
          const b3 = read();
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
    QRMode = {
      MODE_NUMBER: 1 << 0,
      MODE_ALPHA_NUM: 1 << 1,
      MODE_8BIT_BYTE: 1 << 2,
      MODE_KANJI: 1 << 3
    };
    QRErrorCorrectionLevel = {
      L: 1,
      M: 0,
      Q: 3,
      H: 2
    };
    QRMaskPattern = {
      PATTERN000: 0,
      PATTERN001: 1,
      PATTERN010: 2,
      PATTERN011: 3,
      PATTERN100: 4,
      PATTERN101: 5,
      PATTERN110: 6,
      PATTERN111: 7
    };
    QRUtil = function() {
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
    QRMath = function() {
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
    qrPolynomial = function(num3, shift) {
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
    QRRSBlock = function() {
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
    qrBitBuffer = function() {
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
    qrNumber = function(data) {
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
    qrAlphaNum = function(data) {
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
    qr8BitByte = function(data) {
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
    qrKanji = function(data) {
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
    byteArrayOutputStream = function() {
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
    base64EncodeOutputStream = function() {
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
    base64DecodeInputStream = function(str) {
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
    gifImage = function(width, height) {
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
        _this2.add = function(key2) {
          if (_this2.contains(key2)) {
            throw "dup key:" + key2;
          }
          _map[key2] = _size;
          _size += 1;
        };
        _this2.size = function() {
          return _size;
        };
        _this2.indexOf = function(key2) {
          return _map[key2];
        };
        _this2.contains = function(key2) {
          return typeof _map[key2] != "undefined";
        };
        return _this2;
      };
      return _this;
    };
    createDataURL = function(width, height, getPixel) {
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
    qrcode_default = qrcode;
    stringToBytes = qrcode.stringToBytes;
  }
});

// js/qr.js
function qrSVG(text) {
  const q = qrcode_default(0, "M");
  q.addData(text, "Byte");
  q.make();
  return q.createSvgTag({ cellSize: 6, margin: 4, scalable: true });
}
function showQR(title, text, hint = "", buttons) {
  return sheet({ title, body: `<div class="qr-box">${qrSVG(text)}</div>${hint ? `<div class="hint">${hint}</div>` : ""}`, buttons });
}
function scanQR(title = "QR-Code scannen", match = () => true) {
  return new Promise(async (resolve) => {
    let stream = null, done = false, raf = 0;
    const sh = sheet({
      title,
      body: `<div class="qr-scan"><video playsinline muted autoplay></video><div class="qr-frame"></div></div><div class="hint">Den QR-Code vom anderen Gerät in den Rahmen halten.</div>`,
      buttons: [{ label: "Abbrechen", onClick: () => finish2(null) }]
    });
    const finish2 = (v) => {
      if (done) return;
      done = true;
      cancelAnimationFrame(raf);
      stream == null ? void 0 : stream.getTracks().forEach((t) => t.stop());
      sh.close();
      resolve(v);
    };
    sh.onClose = () => finish2(null);
    try {
      const [jsQR, s] = await Promise.all([lib2(), navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1280 } }, audio: false })]);
      stream = s;
      if (done) return finish2(null);
      const v = sh.el.querySelector("video");
      v.srcObject = s;
      await v.play().catch(() => {
      });
      const c = document.createElement("canvas"), ctx3 = c.getContext("2d", { willReadFrequently: true });
      const tick3 = () => {
        if (done) return;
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
var libP2, lib2;
var init_qr = __esm({
  "js/qr.js"() {
    init_qrcode();
    init_util();
    libP2 = null;
    lib2 = () => libP2 || (libP2 = new Promise((res, rej) => {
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
  }
});

// js/sync.js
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
async function lib3() {
  var _a3;
  if ((_a3 = window.supabase) == null ? void 0 : _a3.createClient) return window.supabase;
  await new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = window.__lkLegacy ? "vendor/supabase/supabase.legacy.js" : "vendor/supabase/supabase.js";
    s.onload = res;
    s.onerror = rej;
    document.head.append(s);
  });
  return window.supabase;
}
function sbError(err) {
  const m = String((err == null ? void 0 : err.message) || err || "");
  if (/anonymous sign-ins are disabled/i.test(m)) return "Anonyme Anmeldungen sind in Supabase aus (Authentication › Sign In / Providers › „Allow anonymous sign-ins“ einschalten und speichern).";
  if (/invalid api key|no api key|apikey|jwt|401/i.test(m)) return "Der Key passt nicht – bitte den „publishable“ Key (sb_publishable_…) neu kopieren.";
  if (/load failed|failed to fetch|networkerror|network request failed|content security/i.test(m) || !m)
    return navigator.onLine === false ? "Keine Internetverbindung." : "Supabase nicht erreichbar – bitte die Project URL prüfen (Form https://xxxx.supabase.co).";
  if (/permissions to (read|write)|unauthorized/i.test(m)) return "Keine Berechtigung für den Live-Kanal – das SQL der App im Supabase SQL Editor erneut ausführen (Einstellungen › Supabase-Verbindung einrichten).";
  if (/rate limit|too many/i.test(m)) return "Zu viele Anmeldungen in kurzer Zeit – bitte in einer Stunde erneut versuchen.";
  return m;
}
function normUrl(v) {
  var _a3, _b2, _c;
  v = String(v || "").trim();
  const ref = ((_a3 = v.match(/dashboard\/project\/([a-z0-9]{15,30})/i)) == null ? void 0 : _a3[1]) || ((_b2 = v.match(/^https?:\/\/([a-z0-9]{15,30})\.supabase\.co/i)) == null ? void 0 : _b2[1]) || ((_c = v.match(/^([a-z0-9]{15,30})$/i)) == null ? void 0 : _c[1]);
  return ref ? `https://${ref.toLowerCase()}.supabase.co` : null;
}
function parseSetup(text) {
  const m = String(text || "").match(/[#&?]sb=([^&\s]+)/);
  if (!m) return null;
  try {
    const [u, key2] = atob(decodeURIComponent(m[1])).split("|");
    const url = normUrl(u);
    return url && key2 ? { url, key: key2 } : null;
  } catch (e) {
    return null;
  }
}
async function api() {
  await lib3();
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
    var _a3;
    let s = (_a3 = (await shared.auth.getSession()).data) == null ? void 0 : _a3.session;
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
  var _a3;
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
    if ((_a3 = shared == null ? void 0 : shared.realtime) == null ? void 0 : _a3.channels) shared.realtime.channels = shared.realtime.channels.filter((x) => x !== c);
  } catch (e) {
  }
}
function newRoom() {
  const a = "abcdefghjkmnpqrstuvwxyz23456789", b = crypto.getRandomValues(new Uint8Array(24));
  return [...b].map((x) => a[x % a.length]).join("").replace(/(.{6})(?=.)/g, "$1-");
}
function items(e) {
  const m = /* @__PURE__ */ new Map();
  m.set("meta", { kind: "meta", data: { title: e.title, ort: e.ort || "", stichwort: e.stichwort || "", created: e.created, base: e.map.base, floors: e.floors.map((f) => f.id), north: e.north || 0, objPlan: e.objPlan || null, level: e.level || "gross", ziel: e.ziel || null, afs: !!e.afs } });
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
  var _a3;
  disconnect();
  if (!((_a3 = e == null ? void 0 : e.sync) == null ? void 0 : _a3.room) || !e.sync.unit || !configured()) return setState("off");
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
  chan.on("presence", { event: "sync" }, () => {
    peers = Object.keys(chan.presenceState()).length;
    badge();
  });
  const ch = chan;
  let first = true;
  chan.subscribe((st2) => {
    if (st2 !== "SUBSCRIBED" || ch !== chan) return;
    chan.track({ t: Date.now() }).catch(() => {
    });
    if (first) first = false;
    else catchUp();
  });
  if (await pull()) await push();
}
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
    const mine = local.get(r.id);
    if (mine && k && k[0] !== "x" && H(mine.data) !== k[0] && (r.deleted || H(mine.data) !== H(r.data))) {
      if (!r.deleted && k[2] && mergeable(mine.kind)) {
        const m = merge(k[2], mine.data, r.data);
        row = { ...r, data: m.data };
        merged = true;
        if (m.conflicts.length) lost.push([mine, m.conflicts]);
      } else lost.push([mine, null]);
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
  try {
    saveEinsatz(S.e, true);
    saveHashes();
  } catch (e) {
    setState("err", FULL);
    toast(FULL, 8e3);
  }
  emit();
  if (lost.length) lostHint(lost);
  if (merged) schedule();
}
function lostHint(list) {
  const parts = list.map(([it, fields]) => {
    var _a3, _b2, _c;
    const f = fields == null ? void 0 : fields.map((x) => FIELD_NAMES[x]).filter(Boolean);
    if (fields && !f.length) return "";
    const what = ((_a3 = it.data) == null ? void 0 : _a3.name) || ((_b2 = it.data) == null ? void 0 : _b2.label) || ((_c = it.data) == null ? void 0 : _c.title) || { el: "Einsatzleitung", meta: "Einsatzdaten", job: "Auftrag" }[it.kind] || "Eintrag";
    return what + (f ? ` (${f.join(", ")})` : "");
  }).filter(Boolean);
  if (parts.length) toast(`Gleichzeitig auf einem anderen Tablet geändert, dessen Stand gilt: ${parts.slice(0, 3).join(", ")}${parts.length > 3 ? " …" : ""} – bitte prüfen`, 9e3);
}
function schedule() {
  if (!sb) return;
  clearTimeout(timer);
  timer = setTimeout(push, 500);
  setState("busy");
}
async function push() {
  if (!sb || !S.e || S.e.id !== eid) return;
  const g = gen, c = sb, its = items(S.e), rows = [], now = Date.now();
  for (const [k, v] of its) {
    const h = H(v.data);
    if (!hashes[k] || hashes[k][0] !== h) rows.push({ unit, room, id: k, kind: v.kind, data: v.data, u: now, deleted: false, _e: entry(v.kind, v.data, now, h) });
    else if (!hashes[k][2] && mergeable(v.kind)) hashes[k][2] = fieldMarks(v.data);
  }
  for (const k of Object.keys(hashes)) if (!its.has(k) && hashes[k][0] !== "x") rows.push({ unit, room, id: k, kind: "del", data: null, u: now, deleted: true, _e: ["x", now] });
  if (!rows.length) return setState("ok");
  let sealed;
  try {
    sealed = await Promise.all(rows.map(async ({ _e, ...r }) => ({ ...r, data: await seal(r.data) })));
  } catch (err) {
    if (g === gen) setState("err", err.message);
    return;
  }
  if (g !== gen) return;
  for (const r of rows) sending.set(r.id, now);
  const { error } = await c.from("lk_items").upsert(sealed);
  if (g !== gen) return;
  for (const r of rows) if (sending.get(r.id) === now) sending.delete(r.id);
  if (error) {
    setState(navigator.onLine === false ? "offline" : "err", error.message);
    scheduleRetry();
    return;
  }
  for (const r of rows) hashes[r.id] = r._e;
  saveHashes();
  const live = sealed.map(({ room: _r, unit: _u, ...r }) => JSON.stringify(r.data || "").length > BROADCAST_MAX ? { id: r.id, u: r.u, ref: true } : r);
  for (let i2 = 0; i2 < live.length; i2 += 20) chan == null ? void 0 : chan.send({ type: "broadcast", event: "rows", payload: { rows: live.slice(i2, i2 + 20) } }).catch(() => {
  });
  setState("ok");
}
function scheduleRetry() {
  clearTimeout(retry);
  retry = setTimeout(() => {
    pull().then((ok) => ok && push());
  }, 15e3);
}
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
function setupDlg(after) {
  var _a3, _b2;
  const body = document.createElement("form");
  body.className = "form";
  body.onsubmit = (e) => e.preventDefault();
  body.innerHTML = `
    <div class="hint">Einmalig, nur auf dem ersten Tablet – alle weiteren bekommen die Verbindung mit dem Einladungslink.<br>
      1. Supabase-Projekt anlegen (Region Frankfurt).<br>
      2. <b>Authentication › Sign In / Providers</b>: „Allow anonymous sign-ins“ einschalten.<br>
      3. <b>Realtime › Settings</b>: „Allow public access“ ausschalten.<br>
      4. Das SQL unten im <b>SQL Editor</b> ausführen.<br>
      5. Unter <b>Project Settings › API</b> Project URL und „anon“/„publishable“ Key hier eintragen.</div>
    <label>Project URL<input class="input" name="url" placeholder="https://xxxx.supabase.co" value="${esc(((_a3 = prefs.sb) == null ? void 0 : _a3.url) || "")}" autocomplete="off"></label>
    <label>Anon / Publishable Key<input class="input" name="key" placeholder="eyJ… oder sb_publishable_…" value="${esc(((_b2 = prefs.sb) == null ? void 0 : _b2.key) || "")}" autocomplete="off"></label>
    <label>Tabelle anlegen (einmalig im SQL Editor ausführen)<textarea class="input mono" rows="7" readonly>${esc(SQL)}</textarea></label>
    <button type="button" class="btn" data-copy>SQL kopieren</button>`;
  body.insertAdjacentHTML("afterbegin", `<div class="row qr-row"><button type="button" class="btn primary" data-scan>📷 Zugangsdaten per QR-Code übernehmen</button><button type="button" class="btn" data-show>QR-Code zeigen</button></div>
    <div class="hint">Hat ein anderes Gerät die Zugangsdaten schon, dort „QR-Code zeigen“ antippen und hier scannen – kein Abtippen nötig.</div>`);
  body.querySelector("[data-scan]").onclick = async () => {
    const t = await scanQR("Zugangsdaten scannen", (x) => !!parseSetup(x));
    const d = parseSetup(t);
    if (!d) return;
    body.querySelector("[name=url]").value = d.url;
    body.querySelector("[name=key]").value = d.key;
    toast("Zugangsdaten übernommen – jetzt „Speichern“");
  };
  body.querySelector("[data-show]").onclick = () => {
    const url = normUrl(body.querySelector("[name=url]").value), key2 = body.querySelector("[name=key]").value.trim().replace(/\s+/g, "");
    if (!url || key2.length < 20 || /^sb_secret_/.test(key2)) return toast("Erst Project URL und publishable Key eintragen", 4e3);
    showQR("Zugangsdaten", setupLink(url, key2), "Auf dem anderen Gerät unter „Einheit einrichten“ → „Zugangsdaten per QR-Code übernehmen“ scannen. Enthält nur Project URL und publishable Key, keinen Zugang zu Einsatzdaten.");
  };
  body.querySelector("[data-copy]").onclick = () => {
    var _a4;
    return (_a4 = navigator.clipboard) == null ? void 0 : _a4.writeText(SQL).then(() => toast("SQL kopiert"), () => toast("Kopieren nicht möglich – bitte markieren"));
  };
  sheet({
    title: "Supabase verbinden",
    body,
    wide: true,
    buttons: [
      { label: "Abbrechen" },
      { label: "Speichern", cls: "primary", onClick: () => {
        const f = new FormData(body), url = normUrl(f.get("url")), key2 = f.get("key").trim().replace(/\s+/g, "");
        if (!url) {
          toast("Project URL nicht erkannt – Form https://xxxx.supabase.co (Project Settings › Data API)", 6e3);
          return false;
        }
        if (/^sb_secret_/.test(key2)) {
          toast("Das ist der geheime Key – bitte den „publishable“ Key (sb_publishable_…) verwenden", 6e3);
          return false;
        }
        if (key2.length < 20) {
          toast("Key zu kurz – bitte vollständig kopieren", 4e3);
          return false;
        }
        prefs.sb = { url, key: key2 };
        savePrefs();
        toast("Supabase gespeichert");
        after == null ? void 0 : after();
      } }
    ]
  });
}
async function join(code, unitId3, openFn) {
  var _a3;
  const { listEinsaetze: listEinsaetze2, loadEinsatz: loadEinsatz2 } = await Promise.resolve().then(() => (init_state(), state_exports));
  for (const x of listEinsaetze2()) {
    const ex = loadEinsatz2(x.id);
    if (((_a3 = ex == null ? void 0 : ex.sync) == null ? void 0 : _a3.room) === code) return openFn(ex.id);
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
var SQL, BROADCAST_MAX, sb, chan, room, unit, eid, hashes, timer, retry, peers, state, gen, sending, PAGE, loadHashes, saveHashes, FULL, entry, configured, shared, authP, setupLink, checking, FIELD_NAMES, stateMsg;
var init_sync = __esm({
  "js/sync.js"() {
    init_afspdf();
    init_config();
    init_state();
    init_merge();
    init_util();
    init_e2e();
    init_qr();
    SQL = `-- Lagekarte: einmalig im Supabase SQL Editor ausführen
-- Geräte melden sich anonym an; Zugriff nur für freigegebene Geräte einer Einheit.
create table if not exists public.lk_units (
  id text primary key, name text not null,
  fixed_key text not null, guest_key text not null,
  created timestamptz not null default now());
create table if not exists public.lk_members (
  unit text not null references public.lk_units(id) on delete cascade,
  uid uuid not null, name text not null default '',
  role text not null default 'guest' check (role in ('fixed', 'guest')),
  status text not null default 'pending' check (status in ('pending', 'ok', 'blocked')),
  updated timestamptz not null default now(),
  primary key (unit, uid));
create table if not exists public.lk_items (
  unit text not null references public.lk_units(id) on delete cascade,
  room text not null, id text not null, kind text not null, data jsonb,
  u bigint not null, deleted boolean not null default false,
  primary key (unit, room, id));
create index if not exists lk_items_unit on public.lk_items(unit);

-- Benutzerkonten (v97): Personen- und Gerätekonten mit Rolle 'admin' oder 'lead' (Führungskraft).
-- lk_members.role: 'admin'/'lead' = mit Konto angemeldet, 'fixed' = alter Stammgerät-Link (nur Übergang), 'guest' = Gast-Link.
-- In lk_accounts liegen nur: Prüfwert des Passworts (PBKDF2 auf dem Gerät, hier nochmals SHA-256), der auf dem Gerät mit dem
-- Passwort verschlüsselte Einheitsschlüssel und bei Gerätekonten die mit dem Einheitsschlüssel verschlüsselten Einstellungen.
alter table public.lk_members add column if not exists acc text;
alter table public.lk_members drop constraint if exists lk_members_role_check;
alter table public.lk_members add constraint lk_members_role_check check (role in ('fixed', 'guest', 'admin', 'lead'));
alter table public.lk_units add column if not exists links_off boolean not null default false;
create table if not exists public.lk_accounts (
  login text primary key, unit text not null references public.lk_units(id) on delete cascade,
  name text not null, proof text not null, blob jsonb not null,
  fails int not null default 0, locked_until timestamptz,
  created timestamptz not null default now(), last_login timestamptz);
alter table public.lk_accounts add column if not exists role text not null default 'lead';
alter table public.lk_accounts add column if not exists kind text not null default 'device';
alter table public.lk_accounts add column if not exists disabled boolean not null default false;
alter table public.lk_accounts add column if not exists prefs jsonb;
-- v98: Startpasswort vom Admin – beim ersten Anmelden muss ein eigenes Passwort festgelegt werden
alter table public.lk_accounts add column if not exists must_change boolean not null default false;
alter table public.lk_accounts drop constraint if exists lk_accounts_role_check;
alter table public.lk_accounts add constraint lk_accounts_role_check check (role in ('admin', 'lead'));
alter table public.lk_accounts drop constraint if exists lk_accounts_kind_check;
alter table public.lk_accounts add constraint lk_accounts_kind_check check (kind in ('person', 'device'));
alter table public.lk_accounts enable row level security;
revoke all on public.lk_accounts from anon, authenticated;
-- Geräte, die mit einem Zugangskonto aus v96 angemeldet sind, bekommen die Rolle ihres Kontos
update public.lk_members m set role = a.role from public.lk_accounts a where m.acc = a.login and m.role = 'fixed';
alter table public.lk_units enable row level security;
alter table public.lk_members enable row level security;
alter table public.lk_items enable row level security;

-- Wirksame Rolle dieses Geräts in der Einheit (null = kein Zugriff): freigegeben, Konto nicht gesperrt,
-- alte Stammgerät-Links nur, solange der Admin sie nicht abgeschaltet hat
create or replace function public.lk_role(p_unit text) returns text
language sql stable security definer set search_path = public as $$
  select m.role from lk_members m join lk_units u on u.id = m.unit
  where m.unit = p_unit and m.uid = auth.uid() and m.status = 'ok'
    and not (m.role = 'fixed' and u.links_off)
    and (m.acc is null or exists (select 1 from lk_accounts a where a.login = m.acc and not a.disabled and not a.must_change)) $$;
create or replace function public.lk_ok(p_unit text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.lk_role(p_unit) is not null $$;
-- Mitglied der Einheit (kein Gast): Admin, Führungskraft oder altes Stammgerät
create or replace function public.lk_fixed(p_unit text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.lk_role(p_unit) in ('admin', 'lead', 'fixed'), false) $$;
-- Admin: Konten, Rollen, FE2, Links. Alte Stammgeräte behalten diese Rechte bis zum Abschalten der Links (Einrichtung des ersten Admins).
create or replace function public.lk_admin(p_unit text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.lk_role(p_unit) in ('admin', 'fixed'), false) $$;
create or replace function public.lk_key() returns text language sql volatile as $$
  select replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '') $$;

drop policy if exists "lk items" on public.lk_items;
create policy "lk items" on public.lk_items for all to authenticated
  using (public.lk_ok(unit)) with check (public.lk_ok(unit));
drop policy if exists "lk members" on public.lk_members;
create policy "lk members" on public.lk_members for select to authenticated
  using (uid = auth.uid() or public.lk_ok(unit));

create or replace function public.lk_create_unit(p_name text, p_dev text) returns json
language plpgsql security definer set search_path = public as $$
declare v_id text := substr(lk_key(), 1, 12); v_f text := lk_key(); v_g text := lk_key();
begin
  if auth.uid() is null then raise exception 'nicht angemeldet'; end if;
  -- Nur die erste Einheit darf jeder anlegen, weitere nur ein Stammgerät (verhindert Missbrauch des Projekts)
  if exists (select 1 from lk_units) and not exists (select 1 from lk_members where uid = auth.uid() and role in ('fixed', 'admin') and status = 'ok')
    then raise exception 'Neue Einheiten kann nur ein Admin anlegen'; end if;
  insert into lk_units (id, name, fixed_key, guest_key) values (v_id, p_name, v_f, v_g);
  insert into lk_members (unit, uid, name, role, status) values (v_id, auth.uid(), p_dev, 'fixed', 'ok');
  return json_build_object('id', v_id, 'name', p_name, 'fixed_key', v_f, 'guest_key', v_g);
end $$;

create or replace function public.lk_join(p_unit text, p_key text, p_dev text) returns json
language plpgsql security definer set search_path = public as $$
declare un lk_units; m lk_members; v_role text;
begin
  if auth.uid() is null then raise exception 'nicht angemeldet'; end if;
  select * into un from lk_units where id = p_unit;
  if not found then raise exception 'Einheit unbekannt'; end if;
  select * into m from lk_members where unit = p_unit and uid = auth.uid();
  if p_key = un.fixed_key then
    if un.links_off then raise exception 'Stammgerät-Links sind abgeschaltet – bitte mit Benutzerkonto anmelden'; end if;
    v_role := 'fixed';
  elsif p_key = un.guest_key then
    -- Gast-Links gelten nur, solange ein Einsatz läuft (und werden beim Einsatzende erneuert)
    if not exists (select 1 from lk_items where unit = p_unit and room = p_unit || ':unit' and id = 'active' and not deleted)
      then raise exception 'Gast-Link ungültig: kein laufender Einsatz'; end if;
    v_role := 'guest';
  elsif found and m.status = 'ok' then   -- schon freigegeben (auch per Konto): erneuerte Links trennen das Gerät nicht
    if m.role = 'fixed' and un.links_off then raise exception 'Stammgerät-Links sind abgeschaltet – bitte mit Benutzerkonto anmelden'; end if;
    if m.acc is not null and exists (select 1 from lk_accounts where login = m.acc and disabled) then raise exception 'Konto gesperrt – bitte an einen Admin wenden'; end if;
    if m.acc is not null and exists (select 1 from lk_accounts where login = m.acc and must_change) then raise exception 'Bitte neu anmelden und ein eigenes Passwort festlegen'; end if;
    v_role := m.role;
  else raise exception 'Link ungültig oder erneuert'; end if;
  if not found then
    insert into lk_members (unit, uid, name, role, status)
    values (p_unit, auth.uid(), p_dev, v_role, case when v_role = 'fixed' then 'ok' else 'pending' end);
  elsif m.status <> 'blocked' then
    update lk_members set name = p_dev, updated = now(),
      role = case when v_role = 'fixed' and role = 'guest' then 'fixed' else role end,
      status = case when v_role = 'fixed' then 'ok' else status end
    where unit = p_unit and uid = auth.uid();
  end if;
  select * into m from lk_members where unit = p_unit and uid = auth.uid();
  return json_build_object('name', un.name, 'role', m.role, 'status', m.status);
end $$;

create or replace function public.lk_set_member(p_unit text, p_uid uuid, p_status text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not lk_fixed(p_unit) then raise exception 'Nur Führungskräfte dürfen freigeben'; end if;
  if p_status not in ('ok', 'pending', 'blocked') then raise exception 'Status ungültig'; end if;
  if p_uid = auth.uid() then raise exception 'Eigenes Gerät nicht änderbar'; end if;
  if not lk_admin(p_unit) and exists (select 1 from lk_members where unit = p_unit and uid = p_uid and role <> 'guest')
    then raise exception 'Geräte der Einheit kann nur ein Admin sperren'; end if;
  -- Admin-Geräte nie über die Geräteliste sperren (nur über Benutzerkonten), damit der Admin nicht verloren geht
  if p_status <> 'ok' and exists (select 1 from lk_members where unit = p_unit and uid = p_uid and role = 'admin')
    then raise exception 'Admin-Geräte können hier nicht gesperrt werden (unter Benutzerkonten verwalten)'; end if;
  update lk_members set status = p_status, updated = now() where unit = p_unit and uid = p_uid;
end $$;

create or replace function public.lk_end_guests(p_unit text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not lk_fixed(p_unit) then raise exception 'Nur Stammgeräte'; end if;
  -- Gäste gehören nur zu einem Einsatz: komplett aus der Einheit entfernen und Gast-Link erneuern
  delete from lk_members where unit = p_unit and role = 'guest';
  update lk_units set guest_key = lk_key() where id = p_unit;
  -- Feuerwehrpläne, die für diesen Einsatz an Gäste freigegeben waren, wieder sperren
  delete from lk_plan_share where unit = p_unit;
end $$;

create or replace function public.lk_remove_member(p_unit text, p_uid uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not lk_fixed(p_unit) then raise exception 'Nur Stammgeräte'; end if;
  if p_uid = auth.uid() then raise exception 'Eigenes Gerät: bitte „Abmelden“'; end if;
  if not lk_admin(p_unit) and exists (select 1 from lk_members where unit = p_unit and uid = p_uid and role <> 'guest')
    then raise exception 'Geräte der Einheit kann nur ein Admin entfernen'; end if;
  if exists (select 1 from lk_members where unit = p_unit and uid = p_uid and role = 'admin')
    then raise exception 'Admin-Geräte können hier nicht entfernt werden (unter Benutzerkonten verwalten)'; end if;
  delete from lk_members where unit = p_unit and uid = p_uid;
end $$;

-- Eigenes Gerät abmelden (Einheit verlassen)
create or replace function public.lk_leave(p_unit text) returns void
language sql security definer set search_path = public as $$
  delete from lk_members where unit = p_unit and uid = auth.uid() and status <> 'blocked' $$;

create or replace function public.lk_keys(p_unit text, p_renew boolean default false) returns json
language plpgsql security definer set search_path = public as $$
declare un lk_units;
begin
  if not lk_fixed(p_unit) then raise exception 'Nur Mitglieder der Einheit'; end if;
  if p_renew and not lk_admin(p_unit) then raise exception 'Links erneuern darf nur ein Admin'; end if;
  if p_renew then update lk_units set fixed_key = lk_key(), guest_key = lk_key() where id = p_unit; end if;
  select * into un from lk_units where id = p_unit;
  -- Stammgerät-Link nur für Admins und nur, solange die alten Links nicht abgeschaltet sind
  return json_build_object('fixed_key', case when lk_admin(p_unit) and not un.links_off then un.fixed_key end, 'guest_key', un.guest_key);
end $$;

revoke all on public.lk_units, public.lk_members, public.lk_items from anon;
grant select, insert, update, delete on public.lk_items to authenticated;
grant select on public.lk_members to authenticated;
revoke execute on function public.lk_create_unit(text, text), public.lk_join(text, text, text),
  public.lk_set_member(text, uuid, text), public.lk_end_guests(text), public.lk_keys(text, boolean),
  public.lk_remove_member(text, uuid), public.lk_leave(text) from public, anon;
grant execute on function public.lk_create_unit(text, text), public.lk_join(text, text, text),
  public.lk_set_member(text, uuid, text), public.lk_end_guests(text), public.lk_keys(text, boolean),
  public.lk_remove_member(text, uuid), public.lk_leave(text) to authenticated;

-- FE2-Alarmierung (Alamos): FE2 ruft die Funktion „fe2-alarm“ auf, die den Alarm sofort mit dem
-- öffentlichen Schlüssel der Einheit verschlüsselt. Hier liegen nur: Prüfsumme des Zugangsschlüssels,
-- öffentlicher Schlüssel und die (mit dem Einheitsschlüssel verschlüsselten) Einstellungen der Stammgeräte.
create table if not exists public.lk_fe2 (
  unit text primary key references public.lk_units(id) on delete cascade,
  hash text not null unique, pub jsonb not null, cfg jsonb,
  updated timestamptz not null default now());
alter table public.lk_fe2 enable row level security;
revoke all on public.lk_fe2 from anon, authenticated;

create or replace function public.lk_fe2_setup(p_unit text, p_hash text, p_pub jsonb, p_cfg jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not lk_admin(p_unit) then raise exception 'Nur Admins'; end if;
  if p_hash is null then
    delete from lk_fe2 where unit = p_unit;
    delete from lk_items where unit = p_unit and room = p_unit || ':fe2';
    return; end if;
  if length(p_hash) <> 64 or p_pub is null then raise exception 'Schlüssel ungültig'; end if;
  insert into lk_fe2 (unit, hash, pub, cfg) values (p_unit, p_hash, p_pub, p_cfg)
    on conflict (unit) do update set hash = excluded.hash, pub = excluded.pub, cfg = excluded.cfg, updated = now();
end $$;

-- Einstellungen nur für Stammgeräte (Gäste bekommen den privaten Schlüssel nie)
create or replace function public.lk_fe2_get(p_unit text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not lk_fixed(p_unit) then raise exception 'Nur Stammgeräte'; end if;
  return (select cfg from lk_fe2 where unit = p_unit);
end $$;

-- Für die Funktion „fe2-alarm“: nur mit gültigem Zugangsschlüssel (als Prüfsumme)
create or replace function public.lk_fe2_pub(p_hash text) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object('unit', unit, 'pub', pub) from lk_fe2 where hash = p_hash $$;

-- p_kind: 'fe2' = Alarm, 'fe2u' = Statusmeldung / nachgebuchtes Fahrzeug (häufig, kurzlebig)
drop function if exists public.lk_fe2_push(text, jsonb);
create or replace function public.lk_fe2_push(p_hash text, p_data jsonb, p_kind text default 'fe2') returns void
language plpgsql security definer set search_path = public as $$
declare v_unit text; v_now bigint := (extract(epoch from now()) * 1000)::bigint; v_kind text := case when p_kind = 'fe2u' then 'fe2u' else 'fe2' end;
  v_max int := case when p_kind = 'fe2u' then 300 else 50 end;
begin
  select unit into v_unit from lk_fe2 where hash = p_hash;
  if v_unit is null then raise exception 'Schlüssel ungültig'; end if;
  if coalesce(p_data->>'e2e', '') <> '2' or octet_length(p_data::text) > 40000 then raise exception 'Daten ungültig'; end if;
  -- nicht abgeholte Alarme nach 24 Stunden, Statusmeldungen nach 30 Minuten löschen; Obergrenzen gegen Missbrauch
  delete from lk_items where unit = v_unit and room = v_unit || ':fe2'
    and ((kind = 'fe2' and u < v_now - 86400000) or (kind = 'fe2u' and u < v_now - 1800000));
  if (select count(*) from lk_items where unit = v_unit and room = v_unit || ':fe2' and kind = v_kind) >= v_max
    then raise exception 'Zu viele offene Meldungen'; end if;
  insert into lk_items (unit, room, id, kind, data, u)
  values (v_unit, v_unit || ':fe2', replace(gen_random_uuid()::text, '-', ''), v_kind, p_data, v_now);
  -- Tablets sofort wecken (Hinweis ohne Inhalt; s = Statusmeldung, nur für Tablets im Einsatz)
  begin perform realtime.send(jsonb_build_object('type', 'fe2', 's', v_kind = 'fe2u'), 'unit', 'lk:' || v_unit || ':u', true);
  exception when others then null; end;
end $$;
revoke execute on function public.lk_fe2_setup(text, text, jsonb, jsonb), public.lk_fe2_get(text),
  public.lk_fe2_pub(text), public.lk_fe2_push(text, jsonb, text) from public, anon;
grant execute on function public.lk_fe2_setup(text, text, jsonb, jsonb), public.lk_fe2_get(text) to authenticated;
grant execute on function public.lk_fe2_pub(text), public.lk_fe2_push(text, jsonb, text) to anon, authenticated, service_role;

-- Live-Kanäle (Kanalname lk:<Einheit>:<…>) nur für freigegebene Geräte
drop policy if exists "lk rt read" on realtime.messages;
create policy "lk rt read" on realtime.messages for select to authenticated
  using (realtime.messages.extension in ('broadcast', 'presence') and public.lk_ok(split_part(realtime.topic(), ':', 2)));
drop policy if exists "lk rt write" on realtime.messages;
create policy "lk rt write" on realtime.messages for insert to authenticated
  with check (realtime.messages.extension in ('broadcast', 'presence') and public.lk_ok(split_part(realtime.topic(), ':', 2)));

-- Rückmeldungen (Fehler / Verbesserungsvorschläge) aus der App: Inhalt Ende-zu-Ende-verschlüsselt.
-- Melden darf jedes freigegebene Gerät der Einheit. Lesen und bearbeiten nur die Empfänger-Geräte
-- (lk_fb_readers): das erste Stammgerät, das „Rückmeldungen hier empfangen“ wählt, weitere nur auf dessen Freigabe.
create table if not exists public.lk_feedback (
  id uuid primary key default gen_random_uuid(),
  unit text not null references public.lk_units(id) on delete cascade,
  uid uuid not null, status text not null default 'open' check (status in ('open', 'done')),
  data jsonb not null, created timestamptz not null default now());
create index if not exists lk_feedback_unit on public.lk_feedback(unit, created desc);
alter table public.lk_feedback enable row level security;
revoke all on public.lk_feedback from anon, authenticated;

create table if not exists public.lk_fb_readers (
  unit text not null references public.lk_units(id) on delete cascade,
  uid uuid not null, name text not null default '', primary key (unit, uid));
alter table public.lk_fb_readers add column if not exists acc text;   -- v97: Empfänger bleibt es auch nach Neuinstallation (gleiches Konto)
alter table public.lk_fb_readers enable row level security;
revoke all on public.lk_fb_readers from anon, authenticated;
create or replace function public.lk_fb_reader(p_unit text) returns boolean
language sql stable security definer set search_path = public as $$
  select lk_fixed(p_unit) and exists (select 1 from lk_fb_readers r where r.unit = p_unit and (r.uid = auth.uid()
    or (r.acc is not null and r.acc = (select m.acc from lk_members m where m.unit = p_unit and m.uid = auth.uid())))) $$;

-- Stand für dieses Gerät: Empfänger? Gibt es schon einen? (nur Stammgeräte)
create or replace function public.lk_fb_status(p_unit text) returns json
language plpgsql stable security definer set search_path = public as $$
begin
  if not lk_fixed(p_unit) then return json_build_object('reader', false, 'any', true); end if;
  return json_build_object('reader', lk_fb_reader(p_unit), 'any', exists (select 1 from lk_fb_readers where unit = p_unit),
    'open', case when lk_fb_reader(p_unit) then (select count(*) from lk_feedback where unit = p_unit and status = 'open') else 0 end);
end $$;
-- Empfänger festlegen: das eigene Gerät, solange es noch keinen gibt; sonst gibt ein Empfänger weitere Stammgeräte frei
create or replace function public.lk_fb_grant(p_unit text, p_uid uuid, p_on boolean default true) returns void
language plpgsql security definer set search_path = public as $$
declare v_name text; v_acc text;
begin
  if not lk_fixed(p_unit) then raise exception 'Nur Mitglieder der Einheit'; end if;
  if exists (select 1 from lk_fb_readers where unit = p_unit) and not lk_fb_reader(p_unit)
    then raise exception 'Rückmeldungen empfängt bereits ein anderes Gerät'; end if;
  if not exists (select 1 from lk_fb_readers where unit = p_unit) and p_uid <> auth.uid()
    then raise exception 'Zuerst das eigene Gerät als Empfänger festlegen'; end if;
  if not p_on then
    if p_uid = auth.uid() and (select count(*) from lk_fb_readers where unit = p_unit) = 1
      then raise exception 'Mindestens ein Empfänger-Gerät muss bleiben'; end if;
    delete from lk_fb_readers where unit = p_unit and uid = p_uid; return; end if;
  select name, acc into v_name, v_acc from lk_members where unit = p_unit and uid = p_uid and role in ('fixed', 'admin', 'lead') and status = 'ok';
  if not found then raise exception 'Nur freigegebene Geräte der Einheit'; end if;
  insert into lk_fb_readers (unit, uid, name, acc) values (p_unit, p_uid, v_name, v_acc)
    on conflict (unit, uid) do update set name = excluded.name, acc = excluded.acc;
end $$;
create or replace function public.lk_fb_readers_list(p_unit text) returns setof public.lk_fb_readers
language plpgsql stable security definer set search_path = public as $$
begin
  if not lk_fb_reader(p_unit) then raise exception 'Nur Empfänger-Geräte'; end if;
  return query select * from lk_fb_readers where unit = p_unit;
end $$;

create or replace function public.lk_fb_add(p_unit text, p_data jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not lk_ok(p_unit) then raise exception 'Nur freigegebene Geräte der Einheit'; end if;
  if coalesce(p_data->>'e2e', '') <> '1' or octet_length(p_data::text) > 900000 then raise exception 'Meldung ungültig oder zu groß'; end if;
  -- Schutz vor Missbrauch: höchstens 30 Meldungen je Gerät und Tag, 500 je Einheit
  if (select count(*) from lk_feedback where unit = p_unit and uid = auth.uid() and created > now() - interval '1 day') >= 30
    then raise exception 'Zu viele Meldungen heute – bitte morgen erneut senden'; end if;
  if (select count(*) from lk_feedback where unit = p_unit) >= 500
    then raise exception 'Speicher für Meldungen voll – bitte erledigte Meldungen löschen'; end if;
  insert into lk_feedback (unit, uid, data) values (p_unit, auth.uid(), p_data);
end $$;

create or replace function public.lk_fb_list(p_unit text) returns setof public.lk_feedback
language plpgsql stable security definer set search_path = public as $$
begin
  if not lk_fb_reader(p_unit) then raise exception 'Nur Empfänger-Geräte'; end if;
  return query select * from lk_feedback where unit = p_unit order by created desc;
end $$;

-- p_status: 'open', 'done' oder 'delete'
create or replace function public.lk_fb_set(p_unit text, p_id uuid, p_status text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not lk_fb_reader(p_unit) then raise exception 'Nur Empfänger-Geräte'; end if;
  if p_status = 'delete' then delete from lk_feedback where unit = p_unit and id = p_id;
  elsif p_status in ('open', 'done') then update lk_feedback set status = p_status where unit = p_unit and id = p_id;
  else raise exception 'Status ungültig'; end if;
end $$;
revoke execute on function public.lk_fb_add(text, jsonb), public.lk_fb_list(text), public.lk_fb_set(text, uuid, text),
  public.lk_fb_status(text), public.lk_fb_grant(text, uuid, boolean), public.lk_fb_readers_list(text), public.lk_fb_reader(text) from public, anon;
grant execute on function public.lk_fb_add(text, jsonb), public.lk_fb_list(text), public.lk_fb_set(text, uuid, text),
  public.lk_fb_status(text), public.lk_fb_grant(text, uuid, boolean), public.lk_fb_readers_list(text) to authenticated;

-- Benutzerkonten (v97): Admins legen Konten an. Nach 5 falschen Passwörtern wird das Konto gesperrt (15 min, dann länger).
drop function if exists public.lk_acc_create(text, text, text, text, jsonb);
drop function if exists public.lk_acc_create(text, text, text, text, jsonb, text, text);
-- p_temp: Startpasswort, beim ersten Anmelden muss ein eigenes festgelegt werden
create or replace function public.lk_acc_create(p_unit text, p_login text, p_name text, p_proof text, p_blob jsonb, p_role text, p_kind text, p_temp boolean default false) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not lk_admin(p_unit) then raise exception 'Konten anlegen darf nur ein Admin'; end if;
  if length(coalesce(p_login, '')) < 3 or length(coalesce(p_proof, '')) < 40 then raise exception 'Angaben ungültig'; end if;
  if p_role not in ('admin', 'lead') or p_kind not in ('person', 'device') then raise exception 'Rolle oder Kontoart ungültig'; end if;
  if exists (select 1 from lk_accounts where login = p_login) then raise exception 'Kontoname schon vergeben'; end if;
  insert into lk_accounts (login, unit, name, proof, blob, role, kind, must_change)
  values (p_login, p_unit, p_name, encode(sha256(convert_to(p_proof, 'UTF8')), 'hex'), p_blob, p_role, p_kind, coalesce(p_temp, false));
end $$;

create or replace function public.lk_acc_list(p_unit text) returns json
language plpgsql security definer set search_path = public as $$
begin
  if not lk_admin(p_unit) then raise exception 'Nur Admins'; end if;
  return coalesce((select json_agg(json_build_object('login', a.login, 'name', a.name, 'role', a.role, 'kind', a.kind,
    'disabled', a.disabled, 'must_change', a.must_change, 'plans_offline', a.plans_offline, 'created', a.created, 'last_login', a.last_login, 'locked', a.locked_until > now(),
    'mine', exists (select 1 from lk_members m where m.unit = p_unit and m.uid = auth.uid() and m.acc = a.login),
    'devices', (select count(*) from lk_members m where m.unit = p_unit and m.acc = a.login)) order by a.kind desc, a.name)
    from lk_accounts a where a.unit = p_unit), '[]'::json);
end $$;

-- Es muss immer ein aktiver Admin bleiben
create or replace function public.lk_acc_last_admin(p_unit text, p_login text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from lk_accounts where unit = p_unit and login = p_login and role = 'admin' and not disabled)
    and (select count(*) from lk_accounts where unit = p_unit and role = 'admin' and not disabled) = 1 $$;

-- Konto löschen: alle damit angemeldeten Geräte verlieren sofort den Zugriff
create or replace function public.lk_acc_delete(p_unit text, p_login text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not lk_admin(p_unit) then raise exception 'Nur Admins'; end if;
  if exists (select 1 from lk_members where unit = p_unit and uid = auth.uid() and acc = p_login) then raise exception 'Das eigene Konto kann nicht gelöscht werden'; end if;
  if lk_acc_last_admin(p_unit, p_login) then raise exception 'Der letzte Admin kann nicht gelöscht werden'; end if;
  delete from lk_members where unit = p_unit and acc = p_login;
  delete from lk_accounts where unit = p_unit and login = p_login;
end $$;

-- Rolle ändern oder Konto sperren/entsperren (wirkt sofort auf allen Geräten des Kontos)
create or replace function public.lk_acc_update(p_unit text, p_login text, p_role text, p_disabled boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not lk_admin(p_unit) then raise exception 'Nur Admins'; end if;
  if p_role not in ('admin', 'lead') then raise exception 'Rolle ungültig'; end if;
  if not exists (select 1 from lk_accounts where unit = p_unit and login = p_login) then raise exception 'Konto unbekannt'; end if;
  if (p_role <> 'admin' or p_disabled) and lk_acc_last_admin(p_unit, p_login) then raise exception 'Es muss mindestens ein aktiver Admin bleiben'; end if;
  if p_role <> 'admin' and exists (select 1 from lk_members where unit = p_unit and uid = auth.uid() and acc = p_login)
    then raise exception 'Das eigene Konto kann nicht herabgestuft werden'; end if;
  if p_disabled and exists (select 1 from lk_members where unit = p_unit and uid = auth.uid() and acc = p_login) then raise exception 'Das eigene Konto kann nicht gesperrt werden'; end if;
  update lk_accounts set role = p_role, disabled = p_disabled where unit = p_unit and login = p_login;
  update lk_members set role = p_role, updated = now() where unit = p_unit and acc = p_login and role <> 'guest';
end $$;

-- Admin vergibt ein neues Passwort (Passwort vergessen). p_logout: alle Geräte des Kontos abmelden.
drop function if exists public.lk_acc_reset(text, text, text, jsonb, boolean);
create or replace function public.lk_acc_reset(p_unit text, p_login text, p_proof text, p_blob jsonb, p_logout boolean default false, p_temp boolean default false) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not lk_admin(p_unit) then raise exception 'Nur Admins'; end if;
  if length(coalesce(p_proof, '')) < 40 or p_blob is null then raise exception 'Angaben ungültig'; end if;
  update lk_accounts set proof = encode(sha256(convert_to(p_proof, 'UTF8')), 'hex'), blob = p_blob, fails = 0, locked_until = null,
    must_change = coalesce(p_temp, false)
  where unit = p_unit and login = p_login;
  if not found then raise exception 'Konto unbekannt'; end if;
  if p_logout then delete from lk_members where unit = p_unit and acc = p_login and uid <> auth.uid(); end if;
end $$;

-- Eigenes Passwort ändern (nur auf einem Gerät, das mit diesem Konto angemeldet ist, und mit dem alten Passwort)
create or replace function public.lk_acc_passwd(p_login text, p_old text, p_proof text, p_blob jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare a lk_accounts;
begin
  select * into a from lk_accounts where login = p_login for update;
  if not found or a.disabled or not exists (select 1 from lk_members where unit = a.unit and uid = auth.uid() and acc = p_login and status = 'ok')
    then raise exception 'Nur auf einem mit diesem Konto angemeldeten Gerät'; end if;
  if a.proof <> encode(sha256(convert_to(p_old, 'UTF8')), 'hex') then perform pg_sleep(0.5); raise exception 'Bisheriges Passwort falsch'; end if;
  if length(coalesce(p_proof, '')) < 40 or p_blob is null then raise exception 'Angaben ungültig'; end if;
  update lk_accounts set proof = encode(sha256(convert_to(p_proof, 'UTF8')), 'hex'), blob = p_blob, must_change = false where login = p_login;
end $$;

-- Anmelden: bei Erfolg bekommt das Gerät die Rolle des Kontos und den verschlüsselten Schlüssel
drop function if exists public.lk_acc_login(text, text, text);
create or replace function public.lk_acc_login(p_login text, p_proof text, p_dev text) returns json
language plpgsql security definer set search_path = public as $$
declare a lk_accounts; un lk_units; m lk_members;
begin
  if auth.uid() is null then raise exception 'nicht angemeldet'; end if;
  select * into a from lk_accounts where login = p_login for update;
  if not found then perform pg_sleep(0.5); return json_build_object('error', 'Name oder Passwort falsch'); end if;
  if a.locked_until > now() then
    return json_build_object('error', 'Konto nach mehreren Fehlversuchen gesperrt bis ' || to_char(a.locked_until at time zone 'Europe/Berlin', 'HH24:MI') || ' Uhr'); end if;
  if a.proof <> encode(sha256(convert_to(p_proof, 'UTF8')), 'hex') then
    update lk_accounts set fails = fails + 1,
      locked_until = case when fails + 1 >= 5 then now() + interval '15 minutes' * power(2, least(fails + 1 - 5, 6)) else null end
    where login = p_login;
    perform pg_sleep(0.5);
    return json_build_object('error', 'Name oder Passwort falsch');
  end if;
  if a.disabled then return json_build_object('error', 'Dieses Konto ist gesperrt – bitte an einen Admin wenden'); end if;
  update lk_accounts set fails = 0, locked_until = null, last_login = now() where login = p_login;
  select * into m from lk_members where unit = a.unit and uid = auth.uid();
  if found and m.status = 'blocked' then return json_build_object('error', 'Dieses Gerät ist für die Einheit gesperrt'); end if;
  insert into lk_members (unit, uid, name, role, status, acc) values (a.unit, auth.uid(), coalesce(nullif(p_dev, ''), a.name), a.role, 'ok', a.login)
  on conflict (unit, uid) do update set role = a.role, status = 'ok', acc = a.login, name = excluded.name, updated = now();
  -- war dieses Gerät schon Empfänger der Rückmeldungen, gilt das künftig für das Konto
  update lk_fb_readers set acc = a.login where unit = a.unit and uid = auth.uid() and acc is null;
  select * into un from lk_units where id = a.unit;
  return json_build_object('unit', a.unit, 'unit_name', un.name, 'name', a.name, 'blob', a.blob,
    'role', a.role, 'kind', a.kind, 'must_change', a.must_change, 'prefs', case when a.kind = 'device' then a.prefs end);
end $$;

-- Gerätekonten: Einstellungen (Fahrzeug, Name …) verschlüsselt im Konto, damit eine Neuinstallation sofort eingerichtet ist
create or replace function public.lk_acc_prefs(p_unit text, p_blob jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not lk_fixed(p_unit) then raise exception 'Nur Mitglieder der Einheit'; end if;
  if coalesce(p_blob->>'e2e', '') <> '1' or octet_length(p_blob::text) > 20000 then raise exception 'Daten ungültig'; end if;
  update lk_accounts set prefs = p_blob where kind = 'device'
    and login = (select acc from lk_members where unit = p_unit and uid = auth.uid());
end $$;

-- Stand für dieses Gerät: Rolle, Konto, gibt es schon einen Admin, wie viele alte Stammgeräte sind noch verbunden
create or replace function public.lk_info(p_unit text) returns json
language plpgsql stable security definer set search_path = public as $$
declare m lk_members; un lk_units;
begin
  select * into m from lk_members where unit = p_unit and uid = auth.uid();
  select * into un from lk_units where id = p_unit;
  if m.uid is null or un.id is null then return json_build_object('role', null); end if;
  return json_build_object('role', lk_role(p_unit), 'acc', m.acc, 'links_off', un.links_off,
    'kind', (select kind from lk_accounts where login = m.acc),
    'has_admin', exists (select 1 from lk_accounts where unit = p_unit and role = 'admin' and not disabled),
    'legacy', case when lk_fixed(p_unit) then (select count(*) from lk_members where unit = p_unit and role = 'fixed' and status = 'ok') end);
end $$;

-- Alte Stammgerät-Links abschalten (nach dem Umzug aller Geräte auf Konten). Nur ein Admin mit Konto.
create or replace function public.lk_links_off(p_unit text, p_on boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(lk_role(p_unit), '') <> 'admin' then raise exception 'Nur ein Admin mit Benutzerkonto'; end if;
  update lk_units set links_off = p_on, fixed_key = case when p_on then lk_key() else fixed_key end where id = p_unit;
end $$;

revoke execute on function public.lk_acc_create(text, text, text, text, jsonb, text, text, boolean), public.lk_acc_list(text),
  public.lk_acc_delete(text, text), public.lk_acc_login(text, text, text), public.lk_acc_update(text, text, text, boolean),
  public.lk_acc_reset(text, text, text, jsonb, boolean, boolean), public.lk_acc_passwd(text, text, text, jsonb), public.lk_acc_prefs(text, jsonb),
  public.lk_info(text), public.lk_links_off(text, boolean), public.lk_acc_last_admin(text, text),
  public.lk_role(text), public.lk_admin(text) from public, anon;
grant execute on function public.lk_acc_create(text, text, text, text, jsonb, text, text, boolean), public.lk_acc_list(text),
  public.lk_acc_delete(text, text), public.lk_acc_login(text, text, text), public.lk_acc_update(text, text, text, boolean),
  public.lk_acc_reset(text, text, text, jsonb, boolean, boolean), public.lk_acc_passwd(text, text, text, jsonb), public.lk_acc_prefs(text, jsonb),
  public.lk_info(text), public.lk_links_off(text, boolean), public.lk_role(text), public.lk_admin(text) to authenticated;

-- Feuerwehrpläne zentral (v100, v101): Alle Konten der Einheit (auch Tablets) legen Pläne an; ändern und löschen nur Admins und Führungskräfte mit Personenkonto.
-- Objektdaten (lk_plans.meta) und PDF (Storage-Bucket lk-plans, Pfad <Einheit>/<Plan>) sind mit dem Einheitsschlüssel
-- Ende-zu-Ende-verschlüsselt. Alle Geräte der Einheit halten die Pläne offline; Gerätekonten mit „Pläne offline“ aus und
-- Gäste sehen nur Pläne, die für den laufenden Einsatz freigegeben sind (lk_plan_share, wird bei Einsatzende geleert).
alter table public.lk_accounts add column if not exists plans_offline boolean not null default true;
create table if not exists public.lk_plans (
  unit text not null references public.lk_units(id) on delete cascade,
  id text not null, meta jsonb, size bigint not null default 0,
  u bigint not null, deleted boolean not null default false, by_name text not null default '',
  primary key (unit, id));
create table if not exists public.lk_plan_share (
  unit text not null references public.lk_units(id) on delete cascade,
  id text not null, created timestamptz not null default now(), primary key (unit, id));
alter table public.lk_plans enable row level security;
alter table public.lk_plan_share enable row level security;
revoke all on public.lk_plans, public.lk_plan_share from anon, authenticated;
grant select, insert, update, delete on public.lk_plans to authenticated;
grant select on public.lk_plan_share to authenticated;

-- Pläne anlegen (nur neue, einmalig mit Objektdaten): alle Mitglieder der Einheit, auch Gerätekonten (Tablets); keine Gäste
create or replace function public.lk_plan_add(p_unit text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.lk_fixed(p_unit) $$;
-- Pläne ändern und löschen: Admin (auch altes Stammgerät) oder Führungskraft mit Personenkonto
create or replace function public.lk_plan_edit(p_unit text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.lk_role(p_unit) in ('admin', 'fixed'), false)
    or (public.lk_role(p_unit) = 'lead' and exists (select 1 from lk_members m join lk_accounts a on a.login = m.acc
      where m.unit = p_unit and m.uid = auth.uid() and a.kind = 'person')) $$;
-- Alle Pläne offline: Mitglieder der Einheit, außer Gerätekonten mit „Pläne offline“ aus
create or replace function public.lk_plan_all(p_unit text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.lk_fixed(p_unit) and not exists (select 1 from lk_members m join lk_accounts a on a.login = m.acc
    where m.unit = p_unit and m.uid = auth.uid() and a.kind = 'device' and not a.plans_offline) $$;
create or replace function public.lk_plan_read(p_unit text, p_id text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.lk_plan_all(p_unit) or (public.lk_ok(p_unit) and exists (select 1 from lk_plan_share s where s.unit = p_unit and s.id = p_id)) $$;

drop policy if exists "lk plans read" on public.lk_plans;
create policy "lk plans read" on public.lk_plans for select to authenticated using (public.lk_plan_read(unit, id));
drop policy if exists "lk plans add" on public.lk_plans;
create policy "lk plans add" on public.lk_plans for insert to authenticated with check (public.lk_plan_add(unit) and (not deleted or public.lk_plan_edit(unit)));
drop policy if exists "lk plans edit" on public.lk_plans;
create policy "lk plans edit" on public.lk_plans for update to authenticated using (public.lk_plan_edit(unit)) with check (public.lk_plan_edit(unit));
drop policy if exists "lk plans del" on public.lk_plans;
create policy "lk plans del" on public.lk_plans for delete to authenticated using (public.lk_plan_edit(unit));
drop policy if exists "lk plan share" on public.lk_plan_share;
create policy "lk plan share" on public.lk_plan_share for select to authenticated using (public.lk_ok(unit));

-- Rechte dieses Geräts (für die Anzeige in der App; durchgesetzt wird serverseitig über die Regeln oben)
create or replace function public.lk_plan_rights(p_unit text) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object('edit', public.lk_plan_edit(p_unit), 'add', public.lk_plan_add(p_unit), 'all', public.lk_plan_all(p_unit), 'ok', public.lk_ok(p_unit)) $$;

-- Plan des laufenden Einsatzes für Gäste (und Geräte ohne Offline-Pläne) freigeben. p_ids: alle für diesen Einsatz freigegebenen Pläne.
create or replace function public.lk_plan_share_set(p_unit text, p_ids text[]) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not lk_fixed(p_unit) then raise exception 'Nur Mitglieder der Einheit'; end if;
  if not exists (select 1 from lk_items where unit = p_unit and room = p_unit || ':unit' and id = 'active' and not deleted)
    then raise exception 'Kein laufender Einsatz'; end if;
  if coalesce(array_length(p_ids, 1), 0) > 5 then raise exception 'Höchstens 5 Pläne je Einsatz'; end if;
  delete from lk_plan_share where unit = p_unit and not (id = any(coalesce(p_ids, '{}')));
  insert into lk_plan_share (unit, id) select p_unit, x from unnest(coalesce(p_ids, '{}')) x
    where exists (select 1 from lk_plans p where p.unit = p_unit and p.id = x and not p.deleted) on conflict do nothing;
end $$;

-- Admin: „Pläne offline speichern“ je Gerätekonto
create or replace function public.lk_acc_plans(p_unit text, p_login text, p_on boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not lk_admin(p_unit) then raise exception 'Nur Admins'; end if;
  update lk_accounts set plans_offline = p_on where unit = p_unit and login = p_login and kind = 'device';
  if not found then raise exception 'Gerätekonto unbekannt'; end if;
end $$;

revoke execute on function public.lk_plan_add(text), public.lk_plan_edit(text), public.lk_plan_all(text), public.lk_plan_read(text, text), public.lk_plan_rights(text),
  public.lk_plan_share_set(text, text[]), public.lk_acc_plans(text, text, boolean) from public, anon;
grant execute on function public.lk_plan_add(text), public.lk_plan_edit(text), public.lk_plan_all(text), public.lk_plan_read(text, text), public.lk_plan_rights(text),
  public.lk_plan_share_set(text, text[]), public.lk_acc_plans(text, text, boolean) to authenticated;

-- Speicher für die (verschlüsselten) PDF-Dateien: privat, höchstens 50 MB je Datei (Grenze des Gratis-Tarifs)
insert into storage.buckets (id, name, public, file_size_limit)
  values ('lk-plans', 'lk-plans', false, 52428800) on conflict (id) do update set public = false, file_size_limit = 52428800;
drop policy if exists "lk plans file read" on storage.objects;
create policy "lk plans file read" on storage.objects for select to authenticated
  using (bucket_id = 'lk-plans' and public.lk_plan_read(split_part(name, '/', 1), split_part(name, '/', 2)));
drop policy if exists "lk plans file add" on storage.objects;
create policy "lk plans file add" on storage.objects for insert to authenticated
  with check (bucket_id = 'lk-plans' and public.lk_plan_add(split_part(name, '/', 1)));
drop policy if exists "lk plans file edit" on storage.objects;
create policy "lk plans file edit" on storage.objects for update to authenticated
  using (bucket_id = 'lk-plans' and public.lk_plan_edit(split_part(name, '/', 1)))
  with check (bucket_id = 'lk-plans' and public.lk_plan_edit(split_part(name, '/', 1)));
drop policy if exists "lk plans file del" on storage.objects;
create policy "lk plans file del" on storage.objects for delete to authenticated
  using (bucket_id = 'lk-plans' and public.lk_plan_edit(split_part(name, '/', 1)));`;
    BROADCAST_MAX = 12e4;
    sb = null;
    chan = null;
    room = null;
    unit = null;
    eid = null;
    hashes = {};
    timer = null;
    retry = null;
    peers = 0;
    state = "off";
    gen = 0;
    sending = /* @__PURE__ */ new Map();
    PAGE = 500;
    loadHashes = (id) => {
      try {
        return JSON.parse(localStorage.getItem("lk:sync:" + id)) || {};
      } catch (e) {
        return {};
      }
    };
    saveHashes = () => {
      if (!eid || unsaved.has(eid)) return;
      try {
        localStorage.setItem("lk:sync:" + eid, JSON.stringify(hashes));
      } catch (e) {
        setState("err", FULL);
      }
    };
    FULL = "Speicher voll – bitte alte Einsätze exportieren und löschen";
    entry = (kind, data, u, h = H(data)) => mergeable(kind) ? [h, u, fieldMarks(data)] : [h, u];
    configured = () => {
      if (!(prefs.sb && prefs.sb.url && prefs.sb.key) && SB_DEFAULT.url && SB_DEFAULT.key) prefs.sb = { ...SB_DEFAULT };
      return !!(prefs.sb && prefs.sb.url && prefs.sb.key);
    };
    shared = null;
    authP = null;
    setupLink = (url, key2) => `${location.origin + location.pathname}#sb=${encodeURIComponent(btoa(url + "|" + key2))}`;
    checking = false;
    setInterval(() => {
      if (document.visibilityState === "visible") catchUp();
    }, 3e4);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") catchUp();
    });
    FIELD_NAMES = {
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
    window.addEventListener("online", () => {
      if (sb) catchUp();
    });
    hooks.afterPersist = schedule;
    stateMsg = "";
  }
});

// js/afs.js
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
async function idb(store, mode, fn) {
  const d = await db();
  return new Promise((res, rej) => {
    const tx3 = d.transaction(store, mode), st2 = tx3.objectStore(store);
    const r = fn(st2);
    tx3.oncomplete = () => res(r == null ? void 0 : r.result);
    tx3.onerror = () => rej(tx3.error);
  });
}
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
async function putRows(room2, rows) {
  const sealed = [];
  for (const r of rows) sealed.push({ unit: prefs.unit.id, room: room2, id: r.id, kind: "afs", data: await seal(r.data), u: Date.now(), deleted: false });
  const { error } = await sb2.from("lk_items").upsert(sealed);
  if (error) throw error;
}
async function getRows(room2, q = (x) => x) {
  const { data, error } = await allRows(() => q(sb2.from("lk_items").select("id,data,u,deleted").eq("room", room2)));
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
function initAfs(h) {
  hooks3 = { ...hooks3, ...h };
}
async function startAfs(e) {
  var _a3;
  stopAfs();
  if (!(e == null ? void 0 : e.afs) || !((_a3 = e.sync) == null ? void 0 : _a3.room)) return;
  const room2 = e.sync.room;
  A = { room: room2, veh: /* @__PURE__ */ new Map(), q: /* @__PURE__ */ new Map(), sw: /* @__PURE__ */ new Map(), lastU: 0, timer: null };
  try {
    await client();
  } catch (e2) {
    return;
  }
  if (!A || A.room !== room2) return;
  A.chIn = chan2(`lk:${room2}:in`).on("broadcast", { event: "m" }, () => pullAfs()).subscribe();
  A.chGps = chan2(`lk:${room2}:gps`).on("broadcast", { event: "m" }, ({ payload }) => onPos(payload)).subscribe();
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
async function pullAfs(full = false) {
  var _a3, _b2;
  if (!A || pulling) return;
  pulling = true;
  try {
    const room2 = A.room;
    const rows = await getRows(XR(room2), (q) => (full ? q : q.gt("u", A.lastU - 5e3)).not("id", "like", "p:%"));
    if (!A || A.room !== room2) return;
    const vRows = full ? rows.filter((r) => r.id.startsWith("v:")) : await getRows(XR(room2), (q) => q.like("id", "v:%"));
    const seen = /* @__PURE__ */ new Set(), chg = [];
    for (const r of rows) if (r.id.startsWith("q:")) A.q.set(r.id.slice(2), r.data.t);
    for (const r of vRows) {
      const old = A.veh.get(r.data.uid);
      if (r.data.sw && r.data.sw !== (old == null ? void 0 : old.sw) && !(A.q.get(r.data.uid) >= r.data.sw)) chg.push({ t: r.data.sw, text: `${r.data.label}: Status 5 – Sprechwunsch` });
      if (old && r.data.fms && old.fms !== r.data.fms) chg.push({ t: r.data.fmsT || Date.now(), text: `${r.data.label}: Status ${r.data.fms} – ${((_a3 = FMS[r.data.fms]) == null ? void 0 : _a3.name) || ""}` });
      seen.add(r.data.uid);
      A.veh.set(r.data.uid, { ...r.data, pos: (old == null ? void 0 : old.pos) || null });
    }
    if (chg.length && hooks3.isHost() && ((_b2 = S.e) == null ? void 0 : _b2.afs)) commit((e) => {
      for (const c of chg) e.log.push({ id: uid(), ...c });
    });
    for (const id of [...A.veh.keys()]) if (!seen.has(id)) A.veh.delete(id);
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
  var _a3;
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
    const j = (((_a3 = S.e) == null ? void 0 : _a3.jobs) || []).find((x) => x.veh === v.uid && ["zugewiesen", "uebernommen", "vorort"].includes(x.status));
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
  var _a3;
  const e = S.e;
  if (!(e == null ? void 0 : e.afs)) return;
  const changes = [];
  for (const r of rows) {
    const [p, id] = [r.id.slice(0, r.id.indexOf(":")), r.id.slice(r.id.indexOf(":") + 1)];
    const j = (e.jobs || []).find((x) => x.id === id);
    if (!j) continue;
    if (p === "st" && (((_a3 = j.ts) == null ? void 0 : _a3[r.data.status]) || 0) < r.data.t && j.veh === r.data.uid) changes.push(["st", j.id, r.data]);
    if (p === "r" && (!j.report || j.report.t < r.data.t)) changes.push(["r", j.id, r.data]);
  }
  if (!changes.length) return;
  const host = hooks3.isHost();
  commit((e2) => {
    var _a4, _b2;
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
        (_a4 = j.ts).erledigt || (_a4.erledigt = d.t);
        if (host) e2.log.push({ id: uid(), t: d.t, text: `ESt ${nr32(j.nr)} erledigt – Kurzbericht von ${j.vehName || "Fahrzeug"}${((_b2 = d.photos) == null ? void 0 : _b2.length) ? ` (${d.photos.length} Foto${d.photos.length > 1 ? "s" : ""})` : ""}` });
      }
    }
  });
  for (const [k, , d] of changes) if (k === "r") fetchPhotos(d.photos || []);
}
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
  const st2 = (v) => {
    const n = Math.max(0, +v.staerke || 0);
    return n ? [0, 1, n - 1] : [0, 1, 8];
  };
  const key2 = (v) => JSON.stringify([v.label, v.typ, v.gf, v.staerke, v.tools]);
  const reg = vehicles().filter((v) => {
    var _a3;
    return key2(v) !== key2(((_a3 = e.afsUnits) == null ? void 0 : _a3[v.uid]) || {});
  });
  if (reg.length) commit((e2) => {
    var _a3;
    e2.afsUnits || (e2.afsUnits = {});
    for (const v of reg) e2.afsUnits[v.uid] = { label: v.label, typ: v.typ || "", gf: v.gf || "", staerke: +v.staerke || 0, tools: v.tools || [], t: ((_a3 = e2.afsUnits[v.uid]) == null ? void 0 : _a3.t) || v.t || Date.now() };
  });
  const add = vehicles().filter((v) => !(e.forces || []).some((f) => f.afsUid === v.uid));
  const upd = vehicles().filter((v) => +v.staerke && (e.forces || []).some((f) => f.afsUid === v.uid && String(f.staerke) !== String(st2(v))));
  if (!add.length && !upd.length) return;
  commit((e2) => {
    e2.forces || (e2.forces = []);
    for (const v of upd) {
      const f = e2.forces.find((x) => x.afsUid === v.uid);
      if (f) f.staerke = st2(v);
    }
    for (const v of add) {
      e2.forces.push({ id: uid(), t: Date.now(), typ: v.typ || "", name: v.label, org: "fw", staerke: st2(v), pa: 0, status: "vorort", sec: null, funk: "", auftrag: "", afsUid: v.uid });
      e2.log.push({ id: uid(), t: Date.now(), text: `Fahrzeug angemeldet: ${v.label}${v.typ ? " (" + v.typ + ")" : ""}` });
    }
  });
}
async function beforeEnd(room2) {
  var _a3;
  if (!((_a3 = S.e) == null ? void 0 : _a3.afs)) return;
  try {
    await client();
    const photos = (S.e.jobs || []).flatMap((j) => {
      var _a4;
      return ((_a4 = j.report) == null ? void 0 : _a4.photos) || [];
    });
    await fetchPhotos(photos);
    await sb2.from("lk_items").delete().eq("unit", prefs.unit.id).eq("room", XR(room2));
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
  if (!(e == null ? void 0 : e.afs)) return;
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
    const st2 = body.querySelector(".fax-st");
    st2.textContent = "Fax wird gelesen…";
    try {
      const r = await hooks3.readFax(f, (t) => {
        st2.textContent = t;
      });
      if (!r || r._unreadable) {
        st2.textContent = "Fax nicht sicher lesbar – bitte von Hand eintragen.";
        return;
      }
      const sw = String(r.schlagwort || "").replace(/^#?[A-Z]{1,3}\d{3,5}#/, "").replace(/#/g, " ").trim();
      body.elements.title.value = [r.stichwort, sw].filter(Boolean).join(" – ") || body.elements.title.value;
      body.elements.adr.value = [r.strasse, r.ort].filter(Boolean).join(", ") || body.elements.adr.value;
      if (r.bemerkung && !body.elements.hint.value) body.elements.hint.value = r.bemerkung.slice(0, 300);
      faxNr = r.nr || faxNr;
      if (r.koord) j.ll = [+r.koord.lat.toFixed(6), +r.koord.lng.toFixed(6)];
      st2.textContent = "Übernommen – bitte prüfen";
    } catch (err) {
      st2.textContent = "Texterkennung fehlgeschlagen: " + err.message;
    }
  }));
  sheet({ title: j0 ? `Einsatzstelle ${nr32(j.nr)}` : "Neue Einsatzstelle", body, wide: true, buttons: [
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
      const done = () => {
        const x2 = S.e.jobs.find((y) => y.id === id);
        if (x2 && (x2.veh || (j0 == null ? void 0 : j0.veh))) sendJob(x2).catch((err) => toast("Auftrag nicht gesendet: " + err.message, 5e3));
      };
      const x = S.e.jobs.find((y) => y.id === id);
      if (x && !x.ll && x.adr && geocode3) geocode3(x.adr).then((ll) => {
        if (ll) commit((e2) => {
          const y = e2.jobs.find((z) => z.id === id);
          if (y) y.ll = ll;
        });
        done();
      }, done);
      else done();
    } }
  ] });
}
function assign(jobId, vehUid) {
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
async function kick(v) {
  if (!A || !await confirmDlg(`${v.label} aus der Lage ausbuchen? Die Ortung auf dem Gerät endet sofort, offene Aufträge werden wieder frei.`, "Ausbuchen", true)) return;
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
    var _a3;
    const j = all.find((x) => x.veh === v.uid && ACTIVE.includes(x.status));
    return `<div class="afs-v ${j ? "busy" : "free"}"><div><b>${esc(v.label)}</b><small>${esc([v.typ, v.gf ? "GF " + v.gf : "", +v.staerke ? v.staerke + " Kräfte" : ""].filter(Boolean).join(" · "))}</small>${((_a3 = v.tools) == null ? void 0 : _a3.length) ? `<span>${toolTags(v.tools)}</span>` : ""}
          ${fmsTag(dispFms(v), "sm")}${swOn(v) ? `<button class="btn small sw-btn" data-sw="${esc(v.uid)}">Sprechwunsch quittieren</button>` : ""}${j ? `<span class="av-stat sm" style="--c:${STATUS[j.status].c}">ESt ${nr32(j.nr)} · ${STATUS[j.status].name}</span>` : ""}<small>${v.pos ? "📍 " + age(v.pos.t) : "kein Standort"}</small></div><button class="btn small" data-kick="${esc(v.uid)}">Ausbuchen</button></div>`;
  }).join("") || '<div class="hint">Noch kein Fahrzeug angemeldet. Fahrzeuge treten mit dem Gast-Link (QR-Code unter „Einheit“) bei und melden sich als Fahrzeug mit Gruppenführer an.</div>'}</aside></div></div>`;
}
function renderAfsDone() {
  const el2 = $("#afsDoneView");
  const e = S.e;
  if (!el2 || !(e == null ? void 0 : e.afs)) return;
  const done = (e.jobs || []).filter((j) => j.status === "erledigt").sort((a, b) => {
    var _a3, _b2;
    return (((_a3 = b.ts) == null ? void 0 : _a3.erledigt) || 0) - (((_b2 = a.ts) == null ? void 0 : _b2.erledigt) || 0) || b.nr - a.nr;
  });
  el2.innerHTML = `<div class="page afs-page">
    <div class="afs-bar"><h2>Abgeschlossene Einsätze (${done.length})</h2><span class="spacer"></span><button class="btn primary" data-afs="total">Gesamtbericht (PDF)</button><button class="btn" data-afs="listpdf">Einsatzliste (PDF)</button><button class="btn" data-afs="csv">Liste Landkreis (CSV)</button><button class="btn" data-afs="folder">Berichtsmappe (ZIP)</button></div>
    <p class="hint">Gesamtbericht mit Wetterverlauf, allen Einsatzstellen und Zeiten, Fahrzeugen mit Gruppenführer und Unterschrift Leiter AFS. Die Berichtsmappe enthält zusätzlich jeden Kurzbericht als eigene PDF-Datei und die Einsatzliste.${S.e.afsSign ? ` Unterschrieben von ${esc(S.e.afsSign.name)} um ${hhmm(S.e.afsSign.t)}.` : ""}</p>
    ${done.length ? `<div class="tbl-wrap"><table class="ftable afs-done"><thead><tr><th>Nr.</th><th>Stichwort</th><th>Einsatzort</th><th>Prio</th><th>Fahrzeug</th><th>Gruppenführer</th><th>Zugewiesen</th><th>Erledigt</th><th>Bericht</th></tr></thead><tbody>
      ${done.map((j) => {
    var _a3, _b2, _c, _d;
    return `<tr data-rep="${j.id}"><td class="num"><b>${nr32(j.nr)}</b></td><td>${esc(j.title || "")}${toolTags(j.tools)}</td><td>${esc(j.adr || "")}</td><td>${prioTag(j)}</td><td>${esc(j.vehName || "")}</td><td>${esc(((_a3 = j.report) == null ? void 0 : _a3.gf) || j.gf || "")}</td>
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
      var _a3, _b2;
      const a = (_a3 = ev.target.closest("[data-afs]")) == null ? void 0 : _a3.dataset.afs;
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
    var _a3, _b2, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l;
    return [
      nr32(j.nr),
      new Date(j.t).toLocaleDateString("de-DE"),
      hhmm(j.t),
      j.lnr || "",
      j.title,
      j.adr,
      j.vehName || "",
      ((_a3 = j.report) == null ? void 0 : _a3.gf) || j.gf || "",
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
  var _a3, _b2;
  const jobs = (e.jobs || []).slice().sort((a, b) => a.nr - b.nr);
  const parts = [];
  for (const j of jobs) {
    const r = j.report || {};
    const imgs = (await Promise.all((r.photos || []).map(photo))).filter(Boolean);
    parts.push(`<section class="pr-job"><h3>ESt ${nr32(j.nr)} – ${esc(j.title)}</h3>
      <table><tr><th>Einsatzort</th><td>${esc(j.adr)}</td><th>Status</th><td>${STATUS[j.status].name}</td></tr>
      <tr><th>Fahrzeug</th><td>${esc(j.vehName || "")}</td><th>Gruppenführer</th><td>${esc(r.gf || j.gf || "")}</td></tr>
      <tr><th>Eingang</th><td>${hhmm(j.t)}</td><th>Zeit vor Ort</th><td>${esc(r.beginn || hhmm((_a3 = j.ts) == null ? void 0 : _a3.vorort))} – ${esc(r.ende || hhmm((_b2 = j.ts) == null ? void 0 : _b2.erledigt))}</td></tr>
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
  const done = () => {
    document.body.classList.remove("printing");
    window.removeEventListener("afterprint", done);
  };
  window.addEventListener("afterprint", done);
  setTimeout(() => {
    window.print();
    setTimeout(done, 1500);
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
async function openVehicle({ room: room2, title, as, myUid: myUid2, onEnd, onWork }) {
  if ((V == null ? void 0 : V.room) === room2) return showVeh();
  stopVehicle();
  V = { room: room2, title, as, myUid: myUid2, onEnd, onWork, jobs: /* @__PURE__ */ new Map(), done: /* @__PURE__ */ new Set(), maps: [], reg: null, pos: null, sent: null, sentT: 0 };
  document.body.dataset.screen = "afsveh";
  renderVeh("Verbinde mit der AFS…");
  try {
    await client();
  } catch (err) {
    renderVeh("Keine Verbindung: " + err.message);
    return;
  }
  if (!V) return;
  V.chX = chan2(`lk:${room2}:x`).on("broadcast", { event: "m" }, ({ payload }) => {
    if ((payload == null ? void 0 : payload.type) === "kick" && payload.uid === (V == null ? void 0 : V.myUid)) return ended("Die AFS hat dieses Fahrzeug aus der Lage ausgebucht.");
    pullVeh();
  }).subscribe();
  try {
    const [r] = await getRows(XR(room2), (q) => q.eq("id", "v:" + myUid2));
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
  var _a3, _b2;
  if (!V) return;
  try {
    const rows = await getRows(XR(V.room), (q) => q.or(`id.like."a:%",id.eq."v:${V.myUid}",id.eq."q:${V.myUid}"`));
    if (!V) return;
    const me = rows.find((r) => r.id === "v:" + V.myUid);
    if (V.reg && !me) return ended("Dieses Fahrzeug wurde aus der Lage ausgebucht.");
    const qt = ((_a3 = rows.find((r) => r.id === "q:" + V.myUid)) == null ? void 0 : _a3.data.t) || 0;
    if (((_b2 = V.reg) == null ? void 0 : _b2.sw) && qt >= V.reg.sw) {
      V.reg = { ...V.reg, sw: 0 };
      signal.ok();
      toast("Sprechwunsch von der AFS quittiert", 4e3);
    }
    const { data: reps } = await allRows(() => sb2.from("lk_items").select("id").eq("room", XR(V.room)).like("id", "r:%"));
    for (const r of reps || []) V.done.add(r.id.slice(2));
    const mine = rows.filter((r) => r.id.startsWith("a:") && r.data.veh === V.myUid && !V.done.has(r.data.id)).map((r) => r.data);
    const fresh = mine.filter((j) => !V.jobs.has(j.id));
    for (const [id, j] of V.jobs) if (!mine.some((m) => m.id === id) && !j.done) V.jobs.delete(id);
    for (const j of mine) V.jobs.set(j.id, { ...V.jobs.get(j.id), ...j });
    renderVeh();
    if (fresh.length && V.reg) for (const j of fresh) popJob(V.jobs.get(j.id));
  } catch (e) {
  }
}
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
  var _a3, _b2, _c, _d, _e, _f;
  const el2 = $("#afsVeh");
  if (!el2 || !V) return;
  const gps = !!V.watch;
  const head = `<header class="av-head"><div><b>AFS-Lage: ${esc(V.title)}</b><small>${esc(((_a3 = V.as) == null ? void 0 : _a3.label) || "Fahrzeug")}${((_b2 = V.reg) == null ? void 0 : _b2.gf) ? " · GF " + esc(V.reg.gf) : ""}</small></div>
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
      var _a4, _b3, _c2;
      ev.preventDefault();
      const fd = new FormData(ev.target), gf = fd.get("gf").trim(), staerke = +fd.get("staerke") || 0;
      if (!gf) return toast("Bitte den Namen des Gruppenführers eintragen", 3500);
      if (!staerke) return toast("Bitte die Mannstärke (Anzahl Einsatzkräfte inkl. GF) eintragen", 3500);
      const reg = { uid: V.myUid, label: ((_a4 = V.as) == null ? void 0 : _a4.label) || "Fahrzeug", typ: ((_b3 = V.as) == null ? void 0 : _b3.typ) || "", sym: ((_c2 = V.as) == null ? void 0 : _c2.sym) || "", gf, staerke, tools: fd.getAll("tools"), t: Date.now(), fms: 1, fmsT: Date.now() };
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
    var _a4;
    const st2 = step(j), p = prioOf2(j);
    return `<div class="av-job ${j.done ? "done" : ""}" data-j="${esc(j.id)}" style="--c:${STATUS[st2].c};--pc:${PRIO2[p].c}">
      <div class="av-prio p${p}">${p === 1 ? "🚨 " : ""}Priorität: ${PRIO2[p].name}</div>
      <div class="av-jh"><b class="afs-nr">${nr32(j.nr)}</b><b>${esc(j.title || "Einsatzstelle")}</b></div>${((_a4 = j.tools) == null ? void 0 : _a4.length) ? `<div class="av-tools">Benötigt: ${toolTags(j.tools)}</div>` : ""}
      <div class="av-adr">${esc(j.adr || "")}</div>${j.hint ? `<div class="av-hint">${esc(j.hint)}</div>` : ""}
      ${j.ll && !j.done ? `<div class="av-map" data-a="nav" data-ll="${j.ll.join(",")}"></div>` : ""}
      ${j.done ? `<div class="hint">📤 Kurzbericht im Postausgang – wird gesendet, sobald Netz da ist</div>` : `
      <div class="av-track">${["uebernommen", "vorort", "erledigt"].map((k) => `<span class="${ORDER.indexOf(st2) >= ORDER.indexOf(k) ? "on" : ""}" style="--c:${STATUS[k].c}">${STATUS[k].name}</span>`).join("")}</div>
      ${st2 === "zugewiesen" ? '<div class="hint">Übernehmen mit <b>Status 3</b> oben, bei Ankunft <b>Status 4</b>.</div>' : st2 === "uebernommen" ? '<div class="hint">Bei Ankunft an der Einsatzstelle <b>Status 4</b> drücken.</div>' : ""}
      <div class="av-btns">${st2 === "vorort" ? `<button class="btn big av-next" data-st="erledigt" style="--c:${STATUS.erledigt.c}">Erledigt – Kurzbericht schreiben</button>` : ""}<button class="btn big" data-a="nav">🧭 Navigation</button></div>`}</div>`;
  }).join("") || '<div class="av-wait"><b>Bereit – warte auf Auftrag</b><span>Neue Aufträge der AFS erscheinen hier automatisch.</span></div>'}
    <div class="av-crew">${+V.reg.staerke || "?"} Einsatzkräfte${((_f = V.reg.tools) == null ? void 0 : _f.length) ? " · " + toolTags(V.reg.tools) : ""} <button class="btn small" data-a="crew">Angaben ändern</button></div>
    <button class="btn av-out" data-a="out">Aus der Lage ausbuchen</button></div>`;
  for (const d of $$(".av-map", el2)) {
    const m = miniMap(d, d.dataset.ll.split(",").map(Number));
    if (m) V.maps.push(m);
  }
  el2.onclick = async (ev) => {
    var _a4, _b3, _c2;
    const a = (_a4 = ev.target.closest("[data-a]")) == null ? void 0 : _a4.dataset.a, jb = ev.target.closest("[data-j]"), j = jb && V.jobs.get(jb.dataset.j);
    if (a === "out") return checkout();
    if (a === "crew") return editCrew();
    const n = (_b3 = ev.target.closest("[data-fms]")) == null ? void 0 : _b3.dataset.fms;
    if (n) {
      haptic();
      return pressFms(+n);
    }
    if (a === "nav" && j) return navTo(j);
    const st2 = (_c2 = ev.target.closest("[data-st]")) == null ? void 0 : _c2.dataset.st;
    if (st2 && j) {
      if (st2 === "erledigt") return reportForm(j);
      setStatus(j, st2);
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
    var _a3;
    if ((_a3 = m._container) == null ? void 0 : _a3.isConnected) try {
      m.invalidateSize();
    } catch (e) {
    }
  }, 60);
  return m;
}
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
function popJob(j) {
  var _a3;
  if (!j || !V) return;
  signal.job();
  const p = prioOf2(j);
  let mm = null;
  const sh = sheet({
    title: "Neuer Einsatzauftrag",
    body: `<div class="av-pop" style="--pc:${PRIO2[p].c}">
      <div class="av-prio p${p}">${p === 1 ? "🚨 " : ""}Priorität: ${PRIO2[p].name}</div>
      <div class="av-jh"><b class="afs-nr">${nr32(j.nr)}</b><b>${esc(j.title || "Einsatzstelle")}</b></div>${((_a3 = j.tools) == null ? void 0 : _a3.length) ? `<div class="av-tools">Benötigt: ${toolTags(j.tools)}</div>` : ""}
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
async function pressFms(n) {
  if (!(V == null ? void 0 : V.reg)) return;
  if (n === 5) return sendSw();
  const j = curJob(), st2 = j && (j.status || "zugewiesen");
  if (n === 3 && j && st2 === "zugewiesen") return setStatus(j, "uebernommen");
  if (n === 4 && j && (st2 === "zugewiesen" || st2 === "uebernommen")) return setStatus(j, "vorort");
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
async function setStatus(j, status) {
  var _a3;
  j.status = status;
  if (status === "vorort") j.vorortT = Date.now();
  (j.tsv || (j.tsv = {}))[status] = Date.now();
  renderVeh();
  if (status === "uebernommen" && (((_a3 = V.reg) == null ? void 0 : _a3.fms) || 1) !== 4) setFms(3);
  if (status === "vorort") setFms(4);
  await queue([{ id: "st:" + j.id, data: { id: j.id, status, t: Date.now(), uid: V.myUid, ts: { ...j.tsv } } }]);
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
  var _a3;
  const now = /* @__PURE__ */ new Date(), t = (d) => d.toTimeString().slice(0, 5);
  const photos = [];
  const body = document.createElement("form");
  body.className = "form";
  body.onsubmit = (ev) => ev.preventDefault();
  body.innerHTML = `<div class="hint"><b>${nr32(j.nr)} ${esc(j.title)}</b> · ${esc(j.adr || "")}</div>
    <div class="row"><label>Beginn<input class="input" type="time" name="beginn" value="${j.vorortT ? t(new Date(j.vorortT)) : ""}"></label><label>Ende<input class="input" type="time" name="ende" value="${t(now)}"></label><label>Einsatzkräfte<input class="input" type="number" min="0" max="99" name="kraefte" value="" style="width:6em"></label></div>
    <div class="mass">${MASS.map((m) => `<label class="check"><input type="checkbox" name="mass" value="${esc(m)}"> ${esc(m)}</label>`).join("")}</div>
    <label>Weitere Maßnahmen / Bemerkung<textarea class="input" name="text" rows="3"></textarea></label>
    <label>Gruppenführer<input class="input" name="gf" value="${esc(((_a3 = V.reg) == null ? void 0 : _a3.gf) || "")}"></label>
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
    var _a4;
    const i2 = (_a4 = ev.target.closest("[data-rm]")) == null ? void 0 : _a4.dataset.rm;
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
async function flushOut() {
  var _a3;
  if (flushing || !((_a3 = prefs.unit) == null ? void 0 : _a3.id)) return;
  flushing = true;
  try {
    const items2 = await idbAll("out").catch(() => []);
    if (!items2.length) return;
    await client();
    for (const it of items2) {
      let ok = true;
      for (const r of it.rows) {
        const { error } = await sb2.from("lk_items").upsert([{ unit: prefs.unit.id, room: it.room, id: r.id, kind: "afs", data: r.data, u: Date.now(), deleted: false }]);
        if (error) {
          ok = false;
          break;
        }
      }
      if (!ok) break;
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
  var _a3;
  if (!V) return;
  if (V.watch != null) navigator.geolocation.clearWatch(V.watch);
  V.watch = null;
  clearInterval(V.gpsT);
  try {
    (_a3 = V.wake) == null ? void 0 : _a3.release();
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
var STATUS, FMS, TOOLS2, toolTags, fmsTag, PRIO2, prioOf2, prioTag, MASS, GPS_MOVE, GPS_MAX, nr32, hhmm, XR, dbP, idbGet, idbPut, idbDel, idbAll, photo, sb2, A, hooks3, redraw, fmsOf, swOn, dispFms, vehicles, vehOf, canTake, lacks, vehOpts, hidden, pulling, ORDER, busy2, ACTIVE, byPrio, jobCounts, crewTotal, jobCard, V, vehicleActive, crewFields, AC, hapEl, signal, curJob, flushing;
var init_afs = __esm({
  "js/afs.js"() {
    init_state();
    init_util();
    init_sync();
    init_e2e();
    init_afspdf();
    STATUS = {
      offen: { name: "offen", c: "#c8102e" },
      zugewiesen: { name: "zugewiesen", c: "#f5a623" },
      uebernommen: { name: "übernommen", c: "#0a84ff" },
      vorort: { name: "an Einsatzstelle", c: "#5b21b6" },
      erledigt: { name: "erledigt", c: "#34c759" }
    };
    FMS = {
      1: { name: "Einsatzbereit Funk", c: "#f5c400", tc: "#7a5d00", on: "#1b1b1b" },
      2: { name: "Auf Wache", c: "#2e9e4f" },
      3: { name: "Einsatz übernommen", c: "#f08c00" },
      4: { name: "Einsatzstelle an", c: "#c8102e" },
      5: { name: "Sprechwunsch", c: "#0a84ff" },
      6: { name: "Außer Dienst", c: "#5f6368" }
    };
    TOOLS2 = { ms: "Motorsäge", ws: "Wassersauger", tp: "Tauchpumpe" };
    toolTags = (t = []) => t.filter((k) => TOOLS2[k]).map((k) => `<span class="tool-tag">${TOOLS2[k]}</span>`).join("");
    fmsTag = (n, sm = "") => FMS[n] ? `<span class="fms-tag ${sm}" style="--c:${FMS[n].c};--on:${FMS[n].on || "#fff"}"><b>${n}</b>${FMS[n].name}</span>` : "";
    PRIO2 = { 1: { name: "Sofort", c: "#c8102e" }, 2: { name: "Dringend", c: "#f08c00" }, 3: { name: "Normal", c: "#2e9e4f" } };
    prioOf2 = (j) => (j == null ? void 0 : j.prio) === "dringend" ? 2 : PRIO2[+(j == null ? void 0 : j.prio)] ? +j.prio : 3;
    prioTag = (j) => {
      const p = prioOf2(j);
      return `<span class="prio-tag p${p}" style="--pc:${PRIO2[p].c}">${PRIO2[p].name}</span>`;
    };
    MASS = [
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
    GPS_MOVE = 50;
    GPS_MAX = 6e4;
    nr32 = (n) => String(n).padStart(3, "0");
    hhmm = (t) => t ? fmtTime(t) : "–";
    XR = (room2) => room2 + ":x";
    dbP = null;
    idbGet = (s, k) => idb(s, "readonly", (st2) => st2.get(k));
    idbPut = (s, k, v) => idb(s, "readwrite", (st2) => st2.put(v, k));
    idbDel = (s, k) => idb(s, "readwrite", (st2) => st2.delete(k));
    idbAll = (s) => idb(s, "readonly", (st2) => st2.getAll());
    photo = (id) => idbGet("p", id).catch(() => null);
    sb2 = null;
    A = null;
    hooks3 = { isHost: () => false, readFax: null, approve: null, pending: () => 0 };
    initAfsPdf({ vehicles: () => vehicles(), photo: (id) => photo(id), csv: (e) => csvBlob(e) });
    redraw = () => window.dispatchEvent(new Event("lk:afs"));
    fmsOf = (v) => FMS[v == null ? void 0 : v.fms] && +v.fms !== 5 ? +v.fms : 1;
    swOn = (v) => !!((v == null ? void 0 : v.sw) && !((A == null ? void 0 : A.q.get(v.uid)) >= v.sw));
    dispFms = (v) => swOn(v) ? 5 : fmsOf(v);
    vehicles = () => A ? [...A.veh.values()].sort((a, b) => dispFms(a) - dispFms(b) || String(a.label).localeCompare(String(b.label), "de")) : [];
    vehOf = (vuid) => (A == null ? void 0 : A.veh.get(vuid)) || null;
    canTake = (v) => fmsOf(v) <= 2;
    lacks = (v, tools = []) => tools.filter((k) => !(v.tools || []).includes(k));
    vehOpts = (vs, j, tools = j.tools || []) => vs.filter((v) => v.uid === j.veh || canTake(v) && !lacks(v, tools).length).map((v) => `<option value="${esc(v.uid)}" ${v.uid === j.veh ? "selected" : ""}>${dispFms(v)} · ${esc(v.label)}${v.typ ? " · " + esc(v.typ) : ""}${busy2(v.uid, j.id) ? " (hat Auftrag)" : ""}</option>`).join("");
    hidden = (vs, j, tools = j.tools || []) => {
      const n = vs.filter((v) => v.uid !== j.veh && !(canTake(v) && !lacks(v, tools).length)).length;
      return n ? `${n} Fahrzeug${n > 1 ? "e" : ""} ausgeblendet (Status 3–6${tools.length ? " oder Werkzeug fehlt" : ""})` : "";
    };
    pulling = false;
    ORDER = ["offen", "zugewiesen", "uebernommen", "vorort", "erledigt"];
    busy2 = (vuid, except) => {
      var _a3;
      return (((_a3 = S.e) == null ? void 0 : _a3.jobs) || []).some((j) => j.veh === vuid && j.id !== except && ["zugewiesen", "uebernommen", "vorort"].includes(j.status));
    };
    ACTIVE = ["zugewiesen", "uebernommen", "vorort"];
    byPrio = (a, b) => prioOf2(a) - prioOf2(b) || a.nr - b.nr;
    jobCounts = (e = S.e) => {
      const j = (e == null ? void 0 : e.jobs) || [];
      return { open: j.filter((x) => x.status === "offen").length, run: j.filter((x) => ACTIVE.includes(x.status)).length, done: j.filter((x) => x.status === "erledigt").length, all: j.length };
    };
    crewTotal = (e = S.e) => {
      const vs = vehicles(), sum2 = (a) => a.reduce((x, y) => x + (+y || 0), 0);
      const fBy = new Map(((e == null ? void 0 : e.forces) || []).filter((f) => f.afsUid).map((f) => [f.afsUid, f]));
      return sum2(vs.map((v) => {
        var _a3;
        return +v.staerke || sum2(((_a3 = fBy.get(v.uid)) == null ? void 0 : _a3.staerke) || []);
      })) + sum2(((e == null ? void 0 : e.forces) || []).filter((f) => (!f.afsUid || !vs.some((v) => v.uid === f.afsUid)) && f.status !== "ab").map((f) => sum2(f.staerke || [])));
    };
    jobCard = (j, vs) => {
      var _a3, _b2;
      return `<div class="afs-job ${j.status}" data-job="${j.id}" style="--c:${STATUS[j.status].c}">
    <div class="afs-jh"><b class="afs-nr">${nr32(j.nr)}</b><b>${esc(j.title || "Einsatzstelle")}</b>${prioTag(j)}${toolTags(j.tools)}<span class="afs-st">${STATUS[j.status].name}</span></div>
    <div class="afs-adr">${esc(j.adr || "")}${j.ll ? "" : j.adr ? ' <small class="warn">(Adresse nicht gefunden)</small>' : ""}</div>
    <div class="afs-jf"><select class="input small" data-assign><option value="">– Fahrzeug –</option>${vehOpts(vs, j)}${j.veh && !vs.some((v) => v.uid === j.veh) ? `<option value="${esc(j.veh)}" selected>${esc(j.vehName)} (abgemeldet)</option>` : ""}</select>
      <small>${((_a3 = j.ts) == null ? void 0 : _a3.zugewiesen) ? "zugew. " + hhmm(j.ts.zugewiesen) : "eingegangen " + hhmm(j.t)}${((_b2 = j.ts) == null ? void 0 : _b2.vorort) ? " · vor Ort " + hhmm(j.ts.vorort) : ""}</small></div></div>`;
    };
    V = null;
    vehicleActive = () => !!V;
    crewFields = (r = {}) => `<label>Mannstärke (Einsatzkräfte inkl. Gruppenführer)<input class="input" type="number" inputmode="numeric" min="1" max="60" name="staerke" value="${+r.staerke || ""}" placeholder="z. B. 9"></label>
  <div class="lv-pick"><span class="lv-pick-t">Gerät an Bord</span><div class="tool-pick">${Object.entries(TOOLS2).map(([k, n]) => `<label class="check"><input type="checkbox" name="tools" value="${k}" ${(r.tools || []).includes(k) ? "checked" : ""}> ${n}</label>`).join("")}</div></div>`;
    AC = null;
    for (const t of ["pointerdown", "touchend", "click"]) document.addEventListener(t, unlockAudio, { capture: true, passive: true });
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && AC) AC.resume().catch(() => {
      });
    });
    hapEl = null;
    signal = {
      job: () => {
        var _a3;
        tones([[880, 0, 0.25], [660, 0.3, 0.25], [880, 0.6, 0.25], [660, 0.9, 0.25]]);
        try {
          (_a3 = navigator.vibrate) == null ? void 0 : _a3.call(navigator, [300, 150, 300]);
        } catch (e) {
        }
      },
      // Töne nach Simons Aufnahme eines BOS-Funkgeräts (2026-12-15): kurzer Piep 1500 Hz / 0,11 s und Ton 770 Hz / 0,5 s,
      // beide nahezu reine Sinustöne
      // Simon: beide Töne mit etwa 1 s Abstand als eine Folge, sobald der Status bei der AFS angekommen ist
      ok: () => tones([[1500, 0, 0.11], [770, 1.1, 0.5]], 0.5, "sine"),
      err: () => {
        var _a3;
        tones([[300, 0, 0.22], [300, 0.3, 0.22]]);
        try {
          (_a3 = navigator.vibrate) == null ? void 0 : _a3.call(navigator, [200, 100, 200]);
        } catch (e) {
        }
      }
    };
    curJob = () => [...V.jobs.values()].filter((j) => !j.done).sort((a, b) => prioOf2(a) - prioOf2(b) || b.t - a.t)[0];
    flushing = false;
    window.addEventListener("online", () => flushOut());
  }
});

// vendor/taktische-zeichen/einheiten.js
var einheiten;
var init_einheiten = __esm({
  "vendor/taktische-zeichen/einheiten.js"() {
    einheiten = [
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
  }
});

// vendor/taktische-zeichen/font-widths.js
var letterSpacing, widths, styles;
var init_font_widths = __esm({
  "vendor/taktische-zeichen/font-widths.js"() {
    letterSpacing = 1;
    widths = {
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
    styles = {
      "font-family": "Roboto Slab",
      "font-weight": "bold",
      "font-size": "30px",
      "letter-spacing": "-1px"
    };
  }
});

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
  return Object.entries(styles).reduce((element2, [key2, value]) => element2.style(key2, value), element);
}
function calculateTextWidth(text) {
  const width = text.split("").map((char) => {
    var _a3;
    return (_a3 = widths[char]) != null ? _a3 : widths[defaultChar];
  }).reduce((a, b) => a + b, 0);
  return width + text.length - 1 * letterSpacing;
}
var defaultChar;
var init_font = __esm({
  "vendor/taktische-zeichen/font.js"() {
    init_font_widths();
    defaultChar = "x";
  }
});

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
var init_text = __esm({
  "vendor/taktische-zeichen/text.js"() {
    init_font();
  }
});

// vendor/taktische-zeichen/symbole.js
function applyProps(element, props) {
  return element.attr("fill", props == null ? void 0 : props.fill);
}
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
var drehleiter, hebegeraet, bagger, bruecke, raeumgeraet, sprengmittel, technischeHilfeleistung, seelsorge, bergung, ausfall25, ausfall50, ausfall75, ausfall100, tendenzSteigend, tendenzFallend, tendenzUnveraendert, beleuchtung, bett, verpflegung, verbrauchsgueter, trinkwasser, brauchwasser, elektrizitaet, geraete, sprengung, transport, fahrzeug, fahrrad, kraftrad, zweirad, flugzeug, hubschrauber, beschaedigt, teilzerstoert, zerstoert, teilblockiert, blockiert, entstehungsbrand, fortentwickelterBrand, vollbrand, sirene, lautsprecher, warnung, zelt, sichten, sammeln, sammelplatzBetroffene, veterinaerwesen, schlachten, tierVerletzt, tierTot, person, personVerletzt, personTot, personVermisst, personVerschuettet, personGerettet, personZuTransportieren, personTransportiert, abc, dekontamination, dekontaminationPersonen, dekontaminationGeraete, wasser, wasserfahrzeug, hund, pumpe, vermutung, akut, funk, bilduebertragung, bilduebertragungFunk, datenuebertragung, datenuebertragungFunk, fax, faxFunk, fernsprechen, fernsprechenFunk, fernschreiben, fernschreibenFunk, festbilduebertragung, festbilduebertragungFunk, relaisfunkbetrieb, richtbetrieb, kabelbau, drohne, symbole;
var init_symbole = __esm({
  "vendor/taktische-zeichen/symbole.js"() {
    init_text();
    drehleiter = {
      size: [35, 35],
      render: (svg) => svg.path("M1,34 L24,11 H34 V1 H24 V11")
    };
    hebegeraet = {
      size: [20, 30],
      render: (svg) => svg.path("M1,30 v-29 h8 a5 5 0 0 0 10 0")
    };
    bagger = {
      size: [35.5, 23],
      render: (svg) => svg.path("M1,22 l20.5,-20.5 l5,5 a5 5 0 0 0 8 8")
    };
    bruecke = {
      size: [41, 16],
      render: (svg) => svg.path("M.5,1 l10,5 h20 l10,-5 M.5,15 l10,-5 h20 l10,5")
    };
    raeumgeraet = {
      size: [30, 19],
      render: (svg) => svg.path("M0,9 h21 m0,-9 v14 l8,4")
    };
    sprengmittel = {
      size: [16, 17],
      render: (svg) => svg.g().push(svg.circle([8, 9], 1).attr("fill", "currentColor")).push(svg.circle([8, 9], 7)).push(svg.path("M4,2.5 l-1,-2 M11.5,2.5 l1,-2"))
    };
    technischeHilfeleistung = {
      size: [38, 10],
      render: (svg) => svg.path("M1,1 l11,3 M1,9 l11,-3 M12,2 h15 v6 h-15 Z M27,4 c3,-3 7,-3 10,0 M27,7 c3,-3 7,-3 10,0")
    };
    seelsorge = {
      size: [20, 27],
      render: (svg) => svg.path("M8,0 V27 m4,0 V0 M0,8 H20 m0,4 H0")
    };
    bergung = {
      size: [75, 45],
      render: (svg) => svg.path("M0,15 H15 A22.5 20 180 1 0 60 15 H75")
    };
    ausfall25 = {
      size: [45, 45],
      render: (svg) => svg.g().push(svg.rect([1, 1], [43, 43]).attr("fill", "green")).push(svg.rect([22, 1], [22, 22]).attr("fill", "red")).push(svg.circle([22, 22], 10).attr("fill", "white")).push(svg.registerText().textNode("text", "1").attr("x", "18").attr("y", "27").attr("stroke", "none").attr("fill", "black"))
    };
    ausfall50 = {
      size: [45, 45],
      render: (svg) => svg.g().push(svg.rect([1, 1], [43, 43]).attr("fill", "green")).push(svg.rect([22, 1], [22, 43]).attr("fill", "red")).push(svg.circle([22, 22], 10).attr("fill", "white")).push(svg.registerText().textNode("text", "2").attr("x", "18").attr("y", "27").attr("stroke", "none").attr("fill", "black"))
    };
    ausfall75 = {
      size: [45, 45],
      render: (svg) => svg.g().push(svg.rect([1, 1], [43, 43]).attr("fill", "red")).push(svg.rect([1, 1], [21, 21]).attr("fill", "green")).push(svg.circle([22, 22], 10).attr("fill", "white")).push(svg.registerText().textNode("text", "3").attr("x", "18").attr("y", "27").attr("stroke", "none").attr("fill", "black"))
    };
    ausfall100 = {
      size: [45, 45],
      render: (svg) => svg.g().push(svg.rect([1, 1], [43, 43]).attr("fill", "red")).push(svg.circle([22, 22], 10).attr("fill", "white")).push(svg.registerText().textNode("text", "4").attr("x", "18").attr("y", "27").attr("stroke", "none").attr("fill", "black"))
    };
    tendenzSteigend = {
      size: [45, 45],
      render: (svg) => svg.g().push(svg.path("M5,40 L38,7")).push(svg.path("M40,5 l-8,3 l5,5 l3,-8").attr("fill", "black").attr("stroke-width", 0)).push(svg.rect([1, 1], [43, 43]))
    };
    tendenzFallend = {
      size: [45, 45],
      render: (svg) => svg.g().push(svg.path("M5,5 L38,38")).push(svg.path("M40,40 l-8,-3 l5,-5 l3,8").attr("fill", "black").attr("stroke-width", 0)).push(svg.rect([1, 1], [43, 43]))
    };
    tendenzUnveraendert = {
      size: [45, 45],
      render: (svg) => svg.g().push(svg.path("M5,23 L38,23")).push(svg.path("M40,23 l-8,4 l0,-8 l8,4").attr("fill", "black").attr("stroke-width", 0)).push(svg.rect([1, 1], [43, 43]))
    };
    beleuchtung = {
      size: [15, 20],
      render: (svg) => svg.g().push(svg.path("M1,20 v-14 a5 5 0 0 1 10 0")).push(svg.circle([11, 9], 3))
    };
    bett = {
      size: [30, 18],
      render: (svg) => svg.path("M1,0 v18 m0,-5 h28 m0,5 v-18 m0,15 c0,-8 -28,-8 -28,0")
    };
    verpflegung = {
      size: [17.8, 20],
      render: (svg) => svg.path("M10,10 l6.36,-6.36 a9 9 0 1 0 0 12.72 z")
    };
    verbrauchsgueter = {
      size: [18, 24],
      render: (svg) => svg.path("M7,24 v-14 l-7,-10 h18 l-7,10 v14")
    };
    trinkwasser = {
      size: [28, 14],
      render: (svg) => svg.path("M1,14 v-3 a7 7 0 0 1 7 -7 h20 m-15,-3 v7 m-4,-7 h8")
    };
    brauchwasser = {
      size: [50, 17],
      render: (svg) => svg.path("M1,9 c0,-10 16,-10 16,-1 0,10 16,10 16,1 0,-10 16,-10 16,0")
    };
    elektrizitaet = {
      size: [17, 24],
      render: (svg) => svg.g().push(svg.path("M14.5,1 l-10,10 h10 l-10,10")).push(svg.path("M4.5,21 l5,2 l-8,0 l2,-7 Z").attr("fill", "black"))
    };
    geraete = {
      size: [37, 14],
      render: (svg) => svg.path("M6,7 l25,0 m6,-6 a6 6 0 0 0 0 12 M0,1 a6 6 0 0 1 0 12")
    };
    sprengung = {
      size: [10, 17],
      render: (svg) => svg.path("M1,1 c0,5 3,15 4,15 1,0 4,-10 4,-15 Z").attr("fill", "black")
    };
    transport = {
      size: [30, 30],
      render: (svg) => svg.g().push(svg.circle([15, 15], 14)).push(svg.path("M1,15 h28 M15,1 v28 M5,5 l20,20  M5,25 l20,-20"))
    };
    fahrzeug = {
      size: [75, 45],
      render: (svg, props) => applyProps(svg.path("M1,44 V1 Q37.5,10 74,1 V44 Z"), props)
    };
    fahrrad = {
      size: [42, 45],
      render: (svg) => svg.path("M1,21 a20 20 0 0 1 40 0 m-20,-20 v45"),
      deprecated: "Ersetzt durch 'zweirad'"
    };
    kraftrad = {
      size: [42, 45],
      render: (svg) => svg.path("M1,21 a20 20 0 0 1 40 0 m-20,-20 v45 m-10,-20 h20"),
      deprecated: "Ersetzt durch 'zweirad'"
    };
    zweirad = {
      size: [42, 45],
      render: (svg) => svg.path("M1,21 a20 20 0 0 1 40 0 m-22,-20 v45 m4,0 v-45")
    };
    flugzeug = {
      size: [38, 15],
      render: (svg, props) => svg.g().push(svg.path("M19,0 v15")).push(applyProps(svg.path("M5,3.5 h10 a4 4 0 0 1 0 8 h-10 a4 4 0 0 1 0 -8 Z"), props)).push(applyProps(svg.path("M23,3.5 h10 a4 4 0 0 1 0 8 h-10 a4 4 0 0 1 0 -8 Z"), props))
    };
    hubschrauber = {
      size: [38, 23],
      render: (svg, props) => svg.g().push(svg.path("M19,2 v20 m-10,0 h20")).push(applyProps(svg.path("M5,1 h10 a4 4 0 0 1 0 8 h-10 a4 4 0 0 1 0 -8 Z"), props)).push(applyProps(svg.path("M23,1 h10 a4 4 0 0 1 0 8 h-10 a4 4 0 0 1 0 -8 Z"), props))
    };
    beschaedigt = {
      size: [30, 30],
      render: (svg) => svg.path("M1,1 L29,29 M1,29 L29,1")
    };
    teilzerstoert = {
      size: [30, 30],
      render: (svg) => svg.path("M9,1 L29,20 M1,20 L20,1 M1,9 L20,29 M9,29 L29,9")
    };
    zerstoert = {
      size: [30, 30],
      render: (svg) => svg.path("M9,1 L29,20 M1,20 L20,1 M1,9 L20,29 M9,29 L29,9 M5,5 L25,25 M5,25 L25,5")
    };
    teilblockiert = {
      size: [6, 30],
      render: (svg) => svg.path("M1,0 V30 M5,0 V30")
    };
    blockiert = {
      size: [14, 30],
      render: (svg) => svg.path("M1,0 V30 M5,0 V30 M9,0 V30 M13,0 V30")
    };
    entstehungsbrand = {
      size: [13, 34],
      render: (svg) => svg.g().push(svg.clipPath("tz_brand-clip").push(svg.path("M13,0 v34 h-12.5 Z"))).push(svg.path("M12,5 v28 h-10 l12,-33").attr("clip-path", "url(#tz_brand-clip)").attr("stroke", "#cc0000"))
    };
    fortentwickelterBrand = {
      size: [23, 34],
      render: (svg) => svg.g().push(entstehungsbrand.render(svg).attr("id", "tz_brand")).push(svg.use("#tz_brand").attr("x", 10))
    };
    vollbrand = {
      size: [33, 34],
      render: (svg) => svg.g().push(entstehungsbrand.render(svg).attr("id", "tz_brand")).push(svg.use("#tz_brand").attr("x", 10)).push(svg.use("#tz_brand").attr("x", 20))
    };
    sirene = {
      size: [30, 20],
      render: (svg) => svg.path("M2,8.5 a15 15 0 0 1 26 0 Z M15,8.5 v11.5")
    };
    lautsprecher = {
      size: [27, 23],
      render: (svg) => svg.path("M1,3.5 l5,3 v10 l-5,3 Z m5,3 l20,-5 v20 l-20,-5 Z")
    };
    warnung = {
      size: [38.5, 23],
      render: (svg) => svg.path("M1,3.5 l5,3 v10 l-5,3 Z m5,3 l20,-5 v20 l-20,-5 Z M30,4 a25 25 0 0 1 0 16 m5,-18 a25 25 0 0 1 0 20")
    };
    zelt = {
      size: [30, 30],
      render: (svg) => svg.path("M13,1 l15,28 h-26 l15,-28")
    };
    sichten = {
      size: [30, 30],
      render: (svg) => svg.path("M7,3 l-3,2 l3,2 Z m0,2 h16 m0,-2 l3,2 l-3,2 Z").attr("fill", "black")
    };
    sammeln = {
      size: [42, 12],
      render: (svg) => svg.path("M0,6 h30 m-5,-5 l5,5 -5,5 m6,-5.1 a5 5 0 1 1 0 .2 Z")
    };
    sammelplatzBetroffene = {
      size: [35, 46],
      render: (svg) => svg.g().push(svg.path("M5,10 l-3,2 l3,2 Z m0,2 h25 m0,-2 l3,2 l-3,2 Z").attr("fill", "currentColor")).push(svg.path("M17.5,0 v30 l-15,15 m30,0 l-15,-15"))
    };
    veterinaerwesen = {
      size: [30, 30],
      render: (svg) => svg.path("M0,1 h5 l10,26 l10,-26 h5")
    };
    schlachten = {
      size: [45, 12],
      render: (svg) => svg.path("M0,1 h45 m-39,0 l-4,10 h15 l-4,-10")
    };
    tierVerletzt = {
      size: [30, 35],
      render: (svg) => svg.path("M0,6 h5 l10,26 l10,-26 h5 M15,0 v20")
    };
    tierTot = {
      size: [30, 35],
      render: (svg) => svg.path("M0,6 h5 l10,26 l10,-26 h5 M15,0 v20 m-5,-14 h10")
    };
    person = {
      size: [45, 45],
      render: (svg) => svg.path("M22.5,1.5 L43.5,22.5 L22.5,43.5 L1.5,22.5 Z")
    };
    personVerletzt = {
      size: [45, 45],
      render: (svg) => svg.path("M22.5,1.5 L43.5,22.5 L22.5,43.5 L1.5,22.5 Z M22.5,1.5 v42")
    };
    personTot = {
      size: [45, 45],
      render: (svg) => svg.path("M22.5,1.5 L43.5,22.5 L22.5,43.5 L1.5,22.5 Z M22.5,1.5 v42 M14,10 h17")
    };
    personVermisst = {
      size: [49, 49],
      render: (svg) => svg.g().push(svg.path("M22.5,1.5 L43.5,22.5 L22.5,43.5 L1.5,22.5 Z").attr("transform", "translate(2,2)")).push(svg.path("M1,23 L23,1 M26,48 L48,26"))
    };
    personVerschuettet = {
      size: [45, 45],
      render: (svg) => svg.path("M22.5,1.5 L43.5,22.5 L22.5,43.5 L1.5,22.5 Z M0,1 h45")
    };
    personGerettet = {
      size: [45, 45],
      render: (svg) => svg.path("M22.5,1.5 L43.5,22.5 L22.5,43.5 L1.5,22.5 Z M0,44 h45")
    };
    personZuTransportieren = {
      size: [45, 48],
      render: (svg) => svg.path("M22.5,1.5 L43.5,22.5 L22.5,43.5 L1.5,22.5 Z M0,44 h43 m-3,-2 l3,2 l-3,2 Z")
    };
    personTransportiert = {
      size: [45, 48],
      render: (svg) => svg.path("M22.5,1.5 L43.5,22.5 L22.5,43.5 L1.5,22.5 Z M0,44 h43 m-3,-2 l3,2 l-3,2 Z m4,-2 v8")
    };
    abc = {
      size: [30, 30],
      render: (svg) => svg.g().push(svg.circle([4, 4], 3).attr("fill", "black")).push(svg.circle([26, 4], 3).attr("fill", "black")).push(svg.path("M5.7,1.5 L29,29 M24.3,1.5 L1,29"))
    };
    dekontamination = {
      size: abc.size,
      render: (svg) => svg.g().push(abc.render(svg)).push(svg.path("M5.7,1.5 L29,29 M22.3,27.8 l6.7,1 -1,-6.7 M24.3,1.5 L1,29 M7.9,27.8 l-6.7,1 1,-6.7"))
    };
    dekontaminationPersonen = {
      size: abc.size,
      render: (svg) => svg.g().push(dekontamination.render(svg)).push(svg.path("M13.5,30 v-9 h2 a2 2 0 0 1 0 4.5 h-2"))
    };
    dekontaminationGeraete = {
      size: abc.size,
      render: (svg) => svg.g().push(dekontamination.render(svg)).push(svg.path("M18.5,23 a4 4 0 1 0 0 4 m-3,-1 h3 v4"))
    };
    wasser = {
      size: [32, 12.5],
      render: (svg) => svg.path("M1,3.5 a7 7 0 0 1 10 0 a7 7 0 0 0 10 0 a7 7 0 0 1 10 0 M1,9 a7 7 0 0 1 10 0 a7 7 0 0 0 10 0 a7 7 0 0 1 10 0")
    };
    wasserfahrzeug = {
      size: [42, 22],
      render: (svg) => svg.path("M1,1 a20 20 0 0 0 40 0 Z")
    };
    hund = {
      size: [33, 19],
      render: (svg) => svg.path("M2,10 h10 l-5,-8 Z m10,0 h15 l5,-8 m-10,16 l5,-8 5,8 m-15,0 l-5,-8 -5,8")
    };
    pumpe = {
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
    vermutung = {
      size: [15, 22],
      render: (svg) => renderText(svg, "?").attr("y", 21.5).attr("fill", "currentColor")
    };
    akut = {
      size: [5, 33],
      render: (svg) => svg.path("M1,1 v10 l1,15 h1 l1,-15 v-10 Z m0,28 h3 v3 h-3 Z").attr("fill", "currentColor")
    };
    funk = {
      size: [62, 12.5],
      render: (svg) => svg.path("M1,1.5 l10,10 10,-10 10,10 10,-10 10,10 10,-10")
    };
    bilduebertragung = {
      size: [42, 27],
      render: (svg) => svg.path("M1,6 a5 5 0 0 1 5 -5 h30 a5 5 0 0 1 5 5 v15 a5 5 0 0 1 -5 5 h-30 a5 5 0 0 1 -5 -5 Z")
    };
    bilduebertragungFunk = mitFunk(bilduebertragung);
    datenuebertragung = {
      size: [45, 17],
      render: (svg) => svg.path("M0,1 h15 v15 h15 v-15 h15")
    };
    datenuebertragungFunk = mitFunk(datenuebertragung);
    fax = {
      size: [50, 22],
      render: (svg) => renderText(svg, "Fax").attr("y", 21.5).attr("fill", "black")
    };
    faxFunk = mitFunk(fax);
    fernsprechen = {
      size: [45, 2],
      render: (svg) => svg.path("M0,1 h45")
    };
    fernsprechenFunk = mitFunk(fernsprechen);
    fernschreiben = {
      size: [45, 6],
      render: (svg) => svg.path("M0,1 h45 M0,5 h45")
    };
    fernschreibenFunk = mitFunk(fernschreiben);
    festbilduebertragung = {
      size: [40, 40],
      render: (svg) => svg.path("M0,8 h40 m-40,8 h40 m-40,8 h40 m-40,8 h40 M8,0 v40 m8,-40 v40 m8,-40 v40 m8,-40 v40")
    };
    festbilduebertragungFunk = mitFunk(festbilduebertragung);
    relaisfunkbetrieb = {
      size: [45, 11.5],
      render: (svg) => svg.g().push(svg.path("M0,1 h45")).push(svg.path("M1,1.5 l10,10 10,-10 10,10 10,-10 10,10 10,-10 M-3,1.5 a7 7 0 0 1 0 11 M65,1.5 a7 7 0 0 0 0 11").attr("transform", "scale(0.65) translate(3.7 4)"))
    };
    richtbetrieb = {
      size: [22, 36],
      render: (svg) => svg.path("M0,1 h12 m-6,0 v20 l15,-10 v25")
    };
    kabelbau = {
      size: [22, 35],
      render: (svg) => svg.path("M1,0 a10 10 0 0 0 20 0 m-10,10 v25")
    };
    drohne = {
      size: [40, 13],
      render: (svg) => svg.path("M0,0 l20,5 20,-5 v3 l-20,10 -20,-10 z").attr("stroke", "none").attr("fill", "currentColor")
    };
    symbole = [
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
  }
});

// vendor/taktische-zeichen/svg.js
var Element, Leaf, Container, TextNode, SVG;
var init_svg = __esm({
  "vendor/taktische-zeichen/svg.js"() {
    init_font();
    Element = class {
      constructor(name) {
        __publicField(this, "name");
        __publicField(this, "attributes", {});
        __publicField(this, "styles", {});
        this.name = name;
      }
      attr(key2, value) {
        if (value !== void 0)
          this.attributes[key2] = value.toString();
        return this;
      }
      style(key2, value) {
        if (value !== void 0)
          this.styles[key2] = value.toString();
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
        const style = Object.entries(this.styles).sort((a, b) => a[0].localeCompare(b[0])).map(([key2, value]) => `${key2}:${value}`).join(";");
        if (style)
          attrs.style = style;
        return Object.entries(attrs).sort((a, b) => a[0].localeCompare(b[0])).map(([key2, value]) => `${key2}="${value}"`).join(" ");
      }
    };
    Leaf = class extends Element {
      render() {
        return this.renderTag(true);
      }
    };
    Container = class extends Element {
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
    TextNode = class extends Element {
      constructor(name, text) {
        super(name);
        __publicField(this, "text");
        this.text = text;
      }
      render() {
        return this.renderTag(false) + "<![CDATA[" + this.text + `]]></${this.name}>`;
      }
    };
    SVG = class extends Container {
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
        var _a3;
        if (!this.isTextRegistered && !((_a3 = this.options) == null ? void 0 : _a3.skipFontRegistration)) {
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
  }
});

// vendor/taktische-zeichen/utils.js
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
  var _a3;
  const [paddingTop, paddingRight, paddingBottom, paddingLeft] = resolvePadding(padding);
  const paintableArea = (_a3 = parent.paintableArea) != null ? _a3 : [[0, 0], parent.size];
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
var fromByteArray, ImageImpl;
var init_utils = __esm({
  "vendor/taktische-zeichen/utils.js"() {
    init_svg();
    fromByteArray = (bytes) => btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(""));
    ImageImpl = class {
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
  }
});

// vendor/taktische-zeichen/fachaufgaben.js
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
function symbolFachaufgabe(symbol) {
  return {
    size: symbol.size,
    render: (svg) => symbol.render(svg)
  };
}
var brandbekaempfung, logistik, erkunden, fachaufgaben;
var init_fachaufgaben = __esm({
  "vendor/taktische-zeichen/fachaufgaben.js"() {
    init_symbole();
    init_utils();
    brandbekaempfung = (svg) => svg.path("M0,22.5 H75 M75,0 L50,22.5 L75,45");
    logistik = {
      size: [74, 45],
      paintableArea: [
        [0, 0],
        [74, 37]
      ],
      render: (svg) => svg.rect([0, 37], [75, 8]).attr("fill", "black")
    };
    erkunden = (svg) => svg.path("M0,45 L75,0");
    fachaufgaben = [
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
  }
});

// vendor/taktische-zeichen/funktionen.js
var funktionen;
var init_funktionen = __esm({
  "vendor/taktische-zeichen/funktionen.js"() {
    funktionen = [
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
  }
});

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
var nameHeight, fahrzeugAccepts, fahrzeugGrundzeichen, grundzeichen;
var init_grundzeichen = __esm({
  "vendor/taktische-zeichen/grundzeichen.js"() {
    init_symbole();
    init_text();
    nameHeight = 6;
    fahrzeugAccepts = [
      "fachaufgabe",
      "symbol",
      "organisation",
      "name",
      "typ"
    ];
    fahrzeugGrundzeichen = {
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
    grundzeichen = [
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
  }
});

// vendor/taktische-zeichen/organisationen.js
var organisationen;
var init_organisationen = __esm({
  "vendor/taktische-zeichen/organisationen.js"() {
    organisationen = [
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
  }
});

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
var verwaltungsstufen;
var init_verwaltungsstufen = __esm({
  "vendor/taktische-zeichen/verwaltungsstufen.js"() {
    verwaltungsstufen = [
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
  }
});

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
  var _a3, _b2, _c, _d, _e, _f, _g, _h, _i, _j;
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
    svg.attr("color", (_b2 = (_a3 = accepts(grund, "farbe") && farbe ? farbe : grund.defaultColor) != null ? _a3 : accepts(grund, "organisation") ? org == null ? void 0 : org.textColor : void 0) != null ? _b2 : "black");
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
var init_taktisches_zeichen = __esm({
  "vendor/taktische-zeichen/taktisches-zeichen.js"() {
    init_einheiten();
    init_fachaufgaben();
    init_funktionen();
    init_grundzeichen();
    init_organisationen();
    init_svg();
    init_symbole();
    init_text();
    init_utils();
    init_verwaltungsstufen();
  }
});

// js/symbols.js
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
function symbolInner(id, opts = {}) {
  return symbolById(id).svg(opts);
}
function symbolSVG(id, opts = {}, attrs = "") {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" ${attrs}>${symbolInner(id, opts)}</svg>`;
}
var ORG, STROKE, font, place, danger, boxed, smoke, nozzle, hydrant, marker, stairs, lift, bolt, tzCache, dv, KFZ, fwKfz, fwEinheit, gefahr, stelle, sym, CATEGORIES, SYMBOLS, byId, symbolById;
var init_symbols = __esm({
  "js/symbols.js"() {
    init_taktisches_zeichen();
    ORG = {
      fw: { fill: "#c8102e", text: "#ffffff", name: "Feuerwehr" },
      rd: { fill: "#ffffff", text: "#c8102e", name: "Rettungsdienst" },
      thw: { fill: "#0057b8", text: "#ffffff", name: "THW" },
      pol: { fill: "#009640", text: "#ffffff", name: "Polizei" },
      fue: { fill: "#ffd500", text: "#111111", name: "Führung" },
      sonst: { fill: "#ff7f00", text: "#111111", name: "Sonstige" }
    };
    STROKE = "#111";
    font = 'font-family="Helvetica, Arial, sans-serif" font-weight="700"';
    place = (fill, color, label) => (o) => `
    <circle cx="32" cy="32" r="27" fill="${fill}" stroke="${STROKE}" stroke-width="2.5"/>
    ${txt(o.text || label, 32, 33, color, 40)}`;
    danger = (label, extra = "") => (o) => `
    <path d="M32 4 L61 58 L3 58 Z" fill="#ffd500" stroke="${STROKE}" stroke-width="3" stroke-linejoin="round"/>
    ${extra || txt(o.text || label, 32, 42, "#111", 28, 20)}`;
    boxed = (fill, color, label) => (o) => `
    <rect x="4" y="12" width="56" height="40" rx="4" fill="${fill}" stroke="${STROKE}" stroke-width="2.5"/>
    ${txt(o.text || label, 32, 32, color, 50)}`;
    smoke = () => `
  <path d="M14 46 C6 46 6 34 14 34 C14 24 28 22 30 30 C34 20 50 22 50 34 C60 34 60 46 50 46 Z" fill="#8a8f98" stroke="#111" stroke-width="2.5"/>
  <path d="M20 54 L44 54" stroke="#8a8f98" stroke-width="4" stroke-linecap="round"/>`;
    nozzle = (label) => (o) => `
  <path d="M4 26 L34 26 L60 20 L60 44 L34 38 L4 38 Z" fill="${ORG.fw.fill}" stroke="#111" stroke-width="2.5" stroke-linejoin="round"/>
  ${txt(o.text || label, 22, 32, "#fff", 26, 16)}`;
    hydrant = (label) => (o) => `
  <circle cx="32" cy="32" r="26" fill="#0057b8" stroke="#111" stroke-width="2.5"/>
  <circle cx="32" cy="32" r="9" fill="#fff"/>
  ${txt(o.text || label, 32, 52, "#fff", 30, 11)}`;
    marker = (fill) => () => `
  <path d="M32 60 C20 42 12 34 12 24 A20 20 0 0 1 52 24 C52 34 44 42 32 60 Z" fill="${fill}" stroke="#111" stroke-width="2.5"/>
  <circle cx="32" cy="24" r="7" fill="#fff"/>`;
    stairs = () => `
  <rect x="4" y="4" width="56" height="56" rx="3" fill="#fff" stroke="#111" stroke-width="2.5"/>
  <path d="M12 52 L12 42 L22 42 L22 32 L32 32 L32 22 L42 22 L42 12 L52 12" fill="none" stroke="#111" stroke-width="3.5"/>`;
    lift = () => `
  <rect x="4" y="4" width="56" height="56" rx="3" fill="#fff" stroke="#111" stroke-width="2.5"/>
  <path d="M24 26 L32 12 L40 26 Z M24 38 L32 52 L40 38 Z" fill="#111"/>`;
    bolt = (bg) => () => `
  <path d="M32 4 L61 58 L3 58 Z" fill="${bg}" stroke="#111" stroke-width="3" stroke-linejoin="round"/>
  <path d="M35 20 L24 41 L32 41 L28 54 L41 32 L33 32 Z" fill="#111"/>`;
    tzCache = /* @__PURE__ */ new Map();
    dv = (spec, text = "") => (o) => {
      const t = (o && o.text != null && o.text !== "" ? o.text : text) || void 0;
      const key2 = JSON.stringify(spec) + "|" + (t || "");
      let out = tzCache.get(key2);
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
        tzCache.set(key2, out);
      }
      return out;
    };
    KFZ = "kraftfahrzeug-landgebunden";
    fwKfz = (fachaufgabe, text) => dv({ grundzeichen: KFZ, organisation: "feuerwehr", fachaufgabe }, text);
    fwEinheit = (einheit, text, fachaufgabe = "brandbekaempfung") => dv({ grundzeichen: "taktische-formation", organisation: "feuerwehr", fachaufgabe, einheit }, text);
    gefahr = (extra, text) => dv({ grundzeichen: "gefahr", ...extra }, text);
    stelle = (extra, text) => dv({ grundzeichen: "stelle", ...extra }, text);
    sym = (id) => dv({ symbol: id });
    CATEGORIES = [
      { id: "fzg", name: "Fahrzeuge" },
      { id: "einh", name: "Einheiten & Führung" },
      { id: "gef", name: "Gefahren & Schaden" },
      { id: "pers", name: "Personen" },
      { id: "stelle", name: "Stellen & Maßnahmen" },
      { id: "geb", name: "Gebäude" }
    ];
    SYMBOLS = [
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
    byId = new Map(SYMBOLS.map((s) => [s.id, s]));
    symbolById = (id) => byId.get(id) || byId.get("pin-rot");
  }
});

// js/kraefte.js
function totals(e = E()) {
  const act = forcesOf(e).filter((f) => f.status !== "ab" && f.status !== "anfahrt");
  const s = [0, 1, 2].map((i2) => act.reduce((a, f) => a + (+(f.staerke || [])[i2] || 0), 0));
  const by = {};
  for (const f of forcesOf(e)) by[f.status] = (by[f.status] || 0) + 1;
  return { s, pa: act.reduce((a, f) => a + (+f.pa || 0), 0), n: act.length, by, all: forcesOf(e).length };
}
function forceSym(f) {
  if (f.sym) return f.sym;
  const org = f.org || "fw", typ = (f.typ || "").toUpperCase().replace(/[^A-Z]/g, "");
  const hit = SYMBOLS.filter((s) => s.cat === "fzg" && s.id.startsWith(org)).sort((a, b) => b.name.length - a.name.length).find((s) => typ.startsWith(s.name));
  return (hit == null ? void 0 : hit.id) || { fw: "sonst-fzg", rd: "rd-rtw", thw: "thw-fzg", pol: "pol-fzg" }[org] || "sonst-fzg";
}
function renderForces() {
  if (!S.e || document.body.dataset.mode !== "forces") return;
  const v = $("#forceView");
  if (!forceInit) {
    forceInit = true;
    v.addEventListener("click", (e2) => {
      var _a3;
      const a = (_a3 = e2.target.closest("[data-a]")) == null ? void 0 : _a3.dataset.a;
      if (a === "add") return editForce(null);
      const sw = e2.target.closest("[data-sw]");
      if (sw) {
        const x = vehOf(sw.dataset.sw);
        if (x) quitSw(x);
        return;
      }
      const st2 = e2.target.closest("[data-status]");
      if (st2) return statusDlg(st2.dataset.status);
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
    var _a3, _b2, _c;
    return `<tr data-force="${f.id}" class="${f.status === "ab" ? "gone" : ""}">${e.afs ? `<td>${((v2) => v2 ? `<span class="fms-tag sm" style="--c:${FMS[fmsOf(v2)].c};--on:${FMS[fmsOf(v2)].on || "#fff"}"><b>${fmsOf(v2)}</b>${FMS[fmsOf(v2)].name}</span>` : "")(fv(f))}</td>` : ""}
        <td><button class="st-chip" data-status="${f.id}" style="--c:${((_a3 = STATUS2[f.status]) == null ? void 0 : _a3.color) || "#888"}">${((_b2 = STATUS2[f.status]) == null ? void 0 : _b2.name) || f.status}</button></td>
        <td class="unit">${symbolSVG(forceSym(f), { text: symText(f) }, 'width="34" height="34"')}<div><b>${esc(f.name || f.typ || "Einheit")}</b><small>${esc([f.name ? f.typ : "", ORGS[f.org] && f.org !== "fw" ? ORGS[f.org] : "", f.funk, !e.afs && f.fms ? `FMS ${f.fms.s}` : "", f.vehKey || f.guestKey ? "📱 Tablet an Bord" : "", carrierOf(e, f) ? "auf " + forceLabel(carrierOf(e, f)) : "", leadersOn(e, f.id).length ? "👤 " + leadersOn(e, f.id).map((l) => l.typ || l.name || "Führungskraft").join(", ") : ""].filter(Boolean).join(" · "))}</small></div></td>
        <td class="num">${stText((f.staerke || [0, 0, 0]).map((x) => +x || 0))}</td><td class="num">${+f.pa || ""}</td>
        <td>${secName(f.sec) ? `<span class="sec-tag" style="--c:${((_c = (e.sections || []).find((s) => s.id === f.sec)) == null ? void 0 : _c.color) || "#ffd500"}">${esc(secName(f.sec))}</span>` : '<span class="muted">nicht zugeordnet</span>'}</td>
        <td class="num">${f.ankunft ? fmtTime(f.ankunft) : ""}</td><td>${esc(f.auftrag || "")}</td></tr>`;
  }).join("")}
    </tbody></table></div>` : `<div class="empty-state"><p>Noch keine Einheiten erfasst.</p><p class="hint">Mit „+ Einheit“ anlegen. Fahrzeuge, die auf der Lagekarte stehen, erscheinen hier automatisch.</p></div>`}
    <p class="hint">Stärke zählt nur Einheiten am Einsatzort, im Einsatz oder in Bereitstellung. Statuswechsel werden mit Uhrzeit im Einsatzverlauf vermerkt.</p>
  </div>`;
}
function brBlock(e) {
  const brs = brSections(e);
  if (!brs.length) return "";
  return `<div class="br-sum">${brs.map((b) => {
    const us = brUnits(e, b.id);
    const st2 = [0, 1, 2].map((i2) => us.reduce((a, f) => a + (+(f.staerke || [])[i2] || 0), 0));
    return `<div class="br-card"><div class="br-head">${symbolSVG(BR_SYM, { text: "BR" }, 'width="34" height="34"')}<div><b>${esc(b.name)}</b><small>${us.length} Einheit${us.length === 1 ? "" : "en"} · Stärke ${stText(st2)} · PA ${us.reduce((a, f) => a + (+f.pa || 0), 0)}${b.leiter ? " · Leiter " + esc(b.leiter) : ""}</small></div></div>
      <div class="br-units">${us.map((f) => `<button class="br-unit" data-force="${f.id}">${symbolSVG(forceSym(f), { text: symText(f) }, 'width="26" height="26"')}${esc(f.name || f.typ || "Einheit")}</button>`).join("") || '<span class="muted">noch leer – auf der Lagekarte Fahrzeuge auf das BR-Zeichen ziehen</span>'}</div></div>`;
  }).join("")}</div>`;
}
function renderAfsForces(v, e) {
  const vs = vehicles(), fBy = new Map((e.forces || []).filter((f) => f.afsUid).map((f) => [f.afsUid, f]));
  const sum2 = (a) => a.reduce((x, y) => x + y, 0);
  const crew2 = (x) => {
    var _a3;
    return +x.staerke || sum2((((_a3 = fBy.get(x.uid)) == null ? void 0 : _a3.staerke) || []).map((z) => +z || 0));
  };
  const other = (e.forces || []).filter((f) => !f.afsUid || !vs.some((x) => x.uid === f.afsUid)).filter((f) => f.status !== "ab");
  const otherCrew = sum2(other.map((f) => sum2((f.staerke || []).map((z) => +z || 0))));
  const total = sum2(vs.map(crew2)) + otherCrew, avail = vs.filter((x) => dispFms(x) <= 2);
  const job = (x) => (e.jobs || []).find((j) => j.veh === x.uid && ["zugewiesen", "uebernommen", "vorort"].includes(j.status));
  const tool3 = (k) => vs.filter((x) => (x.tools || []).includes(k));
  const card = (x) => {
    var _a3;
    const f = fBy.get(x.uid), j = job(x);
    return `<div class="fc-card" ${f ? `data-force="${f.id}"` : ""}>${symbolSVG(f ? forceSym(f) : "sonst-fzg", { text: f ? symText(f) : void 0 }, 'width="30" height="30"')}
      <div><b>${esc(x.label)}</b><small>${esc([x.typ, crew2(x) ? crew2(x) + " Kräfte" : ""].filter(Boolean).join(" · "))}</small>
      ${((_a3 = x.tools) == null ? void 0 : _a3.length) ? `<span class="fc-tools">${x.tools.filter((k) => TOOLS2[k]).map((k) => `<span class="tool-tag">${TOOLS2[k]}</span>`).join("")}</span>` : ""}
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
    var _a3;
    return `<div class="fc-card" data-force="${f.id}">${symbolSVG(forceSym(f), { text: symText(f) }, 'width="30" height="30"')}<div><b>${esc(f.name || f.typ || "Einheit")}</b><small>${esc([f.name ? f.typ : "", sum2((f.staerke || []).map((z) => +z || 0)) + " Kräfte", (_a3 = STATUS2[f.status]) == null ? void 0 : _a3.name].filter(Boolean).join(" · "))}</small></div></div>`;
  }).join("")}</div>` : ""}
    <p class="hint">Den Status setzen die Fahrzeuge selbst über ihre Statustasten. Mannstärke und Gerät geben sie bei der Anmeldung an. Fahrzeug antippen zum Bearbeiten.</p>
  </div>`;
}
function statusDlg(id) {
  const f = E().forces.find((x) => x.id === id);
  if (!f) return;
  const sh = sheet({ title: forceLabel(f), body: `<div class="list">${ORDER2.map((k) => `<button class="list-btn st-pick ${k === f.status ? "on" : ""}" data-k="${k}"><span class="st-dot" style="--c:${STATUS2[k].color}"></span>${STATUS2[k].name}</button>`).join("")}</div>` });
  sh.body.addEventListener("click", (ev) => {
    var _a3;
    const k = (_a3 = ev.target.closest("[data-k]")) == null ? void 0 : _a3.dataset.k;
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
      var _a3;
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
        const at2 = d.get("at");
        if (at2 && at2 !== x.at) attachLeader(ev, x.id, at2);
        else if (!at2 && x.at) detachLeader(ev, x);
        else if (at2 && (x.sec || null) !== (((_a3 = carrierOf(ev, x)) == null ? void 0 : _a3.sec) || null)) detachLeader(ev, x);
      }
      if (!id) ev.log.push({ id: uid(), t: Date.now(), text: `${forceLabel(x)} erfasst (${STATUS2[x.status].name}, ${stText(x.staerke)})` });
      else if (before !== x.status) ev.log.push({ id: uid(), t: Date.now(), text: `${forceLabel(x)}: ${STATUS2[x.status].name}` });
    });
  } }];
  if (id) buttons.unshift({ label: "Löschen", cls: "danger", onClick: () => commit((ev) => {
    var _a3;
    const o = (_a3 = ev.forces.find((y) => y.id === id)) == null ? void 0 : _a3.obj;
    ev.forces = ev.forces.filter((y) => y.id !== id);
    if (o) ev.map.objects = ev.map.objects.filter((x) => x.id !== o);
  }) });
  sheet({ title: id ? "Einheit bearbeiten" : "Einheit erfassen", body, buttons, wide: true });
}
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
function followVehicle(f, v) {
  f.sec = v.sec || null;
  if (v.status === "bereit") f.status = "bereit";
  else if (["bereit", "anfahrt"].includes(f.status) && v.status !== "ab") f.status = v.status;
  if (f.status !== "anfahrt" && !f.ankunft) f.ankunft = Date.now();
}
function attachLeader(e, fid, vid) {
  var _a3;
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
  if (was !== v.id) e.log.push({ id: uid(), t: Date.now(), text: `${forceLabel(f)} → auf ${forceLabel(v)}${f.sec ? " (" + (f.sec === "el" ? "Einsatzleitung" : ((_a3 = (e.sections || []).find((s) => s.id === f.sec)) == null ? void 0 : _a3.name) || "Abschnitt") + ")" : ""}` });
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
function syncBR(e) {
  var _a3;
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
    const last2 = (_a3 = s._n) != null ? _a3 : s.name;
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
  var _a3;
  const br = brOf(e, f.sec);
  if (!br) return;
  f.sec = sec;
  if (f.status === "bereit") f.status = "einsatz";
  e.log.push({ id: uid(), t: Date.now(), text: `${forceLabel(f)} aus ${br.name} in den Einsatz${sec ? " → " + (sec === "el" ? "Einsatzleitung" : ((_a3 = e.sections.find((s) => s.id === sec)) == null ? void 0 : _a3.name) || "Abschnitt") : ""}` });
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
function secFromArea(e, f, ll, log = true) {
  var _a3;
  const sec = areaSecAt(e, ll);
  if (!sec || sec === f.sec || !(unassigned(e, f) || isLeader(f))) return false;
  if (f.sec && f.sec === ((_a3 = waterSec(e)) == null ? void 0 : _a3.id)) dropFromRoutes(f);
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
  var _a3;
  const e = E(), q = (v) => `"${String(v != null ? v : "").replace(/"/g, '""')}"`;
  const rows = [["Status", "Fahrzeug", "Funkrufname", "Organisation", "Führer", "Unterführer", "Mannschaft", "Gesamt", "PA", "Einsatzabschnitt", "Ankunft", "Funk", "Auftrag"]];
  for (const f of e.forces || []) {
    const s = (f.staerke || [0, 0, 0]).map((x) => +x || 0);
    rows.push([(_a3 = STATUS2[f.status]) == null ? void 0 : _a3.name, f.typ, f.name, ORGS[f.org], ...s, sum(f), f.pa || 0, secName(f.sec), f.ankunft ? fmtDateTime(f.ankunft) : "", f.funk, f.auftrag]);
  }
  const t = totals(e);
  rows.push([], ["Summe vor Ort", "", "", "", ...t.s, t.s[0] + t.s[1] + t.s[2], t.pa]);
  const csv = "\uFEFF" + rows.map((r) => r.map(q).join(";")).join("\r\n");
  shareOrDownload(new Blob([csv], { type: "text/csv" }), `${safeName(e.title)}_Kraefte.csv`);
}
function renderRadio() {
  if (!S.e || document.body.dataset.mode !== "radio") return;
  const v = $("#radioView");
  if (!radioInit) {
    radioInit = true;
    v.addEventListener("click", (e2) => {
      var _a3;
      if (drag == null ? void 0 : drag.moved) return;
      const a = (_a3 = e2.target.closest("[data-a]")) == null ? void 0 : _a3.dataset.a;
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
    var _a3, _b2;
    return `<div class="pool-card" data-drag="${p.k}" data-k="${p.k}">
            ${symbolSVG(p.sym, { text: p.symText }, 'width="36" height="36"')}
            <div><b>${esc(p.title)}</b><small>${esc(p.sub)}</small></div>
            <span class="st-dot" style="--c:${((_a3 = STATUS2[p.status]) == null ? void 0 : _a3.color) || "#888"}" title="${((_b2 = STATUS2[p.status]) == null ? void 0 : _b2.name) || ""}"></span></div>`;
  }).join("") || '<div class="hint">Alle Fahrzeuge sind verteilt. Neue Fahrzeuge (auch die auf der Lagekarte) landen zuerst hier.</div>'}</div>
      </aside>
      <div class="radio-wrap">${svg}</div>
    </div>
    <p class="hint">Fahrzeuge mit dem Finger aus „Alarmierte Mittel“ auf einen Abschnitt oder die Einsatzleitung ziehen. Zurückziehen in „Alarmierte Mittel“ hebt die Zuordnung auf. Eine Führungskraft (z. B. KBM) auf einem Abschnitt wird dessen Abschnittsleiter, auf der Einsatzleitung Einsatzleiter. Antippen öffnet die Einheit, Abschnitte und Einsatzleitung zum Bearbeiten. Abschnitte lassen sich auf der Lagekarte als Bereich einzeichnen: nach dem Zeichnen eines Bereichs den Abschnitt wählen (oder später Bereich antippen). Fahrzeuge, die im Bereich stehen, kommen automatisch in den Abschnitt; ein Kartensymbol am Abschnitt zeigt, dass er einen Bereich hat.</p>
  </div>`;
}
function poolItems() {
  const e = E(), ids = /* @__PURE__ */ new Set(["el", ...(e.sections || []).map((s) => s.id)]);
  const list = (e.forces || []).filter((f) => f.status !== "ab" && !ids.has(f.sec)).map((f) => {
    var _a3;
    return { k: "force:" + f.id, sym: forceSym(f), symText: symText(f), title: f.name || f.typ || "Einheit", sub: [f.name ? f.typ : "", stText((f.staerke || [0, 0, 0]).map((z) => +z || 0)), (_a3 = STATUS2[f.status]) == null ? void 0 : _a3.name].filter(Boolean).join(" · "), status: f.status, t: f.ankunft || f.t };
  });
  return list.sort((a, b) => (a.t || 0) - (b.t || 0));
}
function bindDrag(root) {
  root.addEventListener("pointerdown", (ev) => {
    const src = ev.target.closest("[data-drag]");
    if (!src || ev.button > 0) return;
    drag = { k: src.dataset.drag, x: ev.clientX, y: ev.clientY, src, ghost: null, moved: false, over: null, id: ev.pointerId };
  });
  root.addEventListener("pointermove", (ev) => {
    var _a3, _b2, _c;
    if (!drag || ev.pointerId !== drag.id) return;
    if (!drag.moved) {
      if (Math.hypot(ev.clientX - drag.x, ev.clientY - drag.y) < 8) return;
      drag.moved = true;
      const g = document.createElement("div");
      g.className = "drag-ghost";
      g.innerHTML = drag.src.tagName === "g" ? ((_a3 = drag.src.querySelector("text")) == null ? void 0 : _a3.textContent) || "" : drag.src.innerHTML;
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
    var _a3, _b2;
    if (!drag || ev.pointerId !== drag.id) return;
    const d = drag;
    (_a3 = d.ghost) == null ? void 0 : _a3.remove();
    d.src.classList.remove("dragging");
    (_b2 = d.over) == null ? void 0 : _b2.classList.remove("drop-on");
    if (d.moved && d.over) assign2(d.k, d.over.dataset.drop);
    setTimeout(() => {
      if (drag === d) drag = null;
    }, 0);
  };
  root.addEventListener("pointerup", end);
  root.addEventListener("pointercancel", end);
}
function assign2(key2, target) {
  const [k, id] = key2.split(":");
  const [t, tid] = target.split(":");
  const sec = t === "pool" ? null : t === "el" ? "el" : tid;
  commit((e) => {
    const f = (e.forces || []).find((x) => x.id === id);
    if (f) setSec(e, f, sec);
  });
}
function setSec(e, f, sec) {
  var _a3, _b2;
  if ((f.sec || null) === sec) return;
  const fromBR = brOf(e, f.sec), toBR = brOf(e, sec);
  if (f.at) detachLeader(e, f);
  const prev2 = f.sec;
  if (prev2 && prev2 === ((_a3 = waterSec(e)) == null ? void 0 : _a3.id)) dropFromRoutes(f);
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
function setSectionLead(e, f, from, to) {
  const box = (id) => id === "el" ? e.el || (e.el = {}) : (e.sections || []).find((s) => s.id === id);
  const old = from && box(from);
  if (old && old.leiterF === f.id) {
    logLead(e, old, from === "el", old.leiter, "");
    old.leiter = "";
    delete old.leiterF;
  }
  const nb = to && box(to);
  if (!nb) return;
  const was = nb.leiter || "";
  nb.leiter = leadName(f);
  nb.leiterF = f.id;
  logLead(e, nb, to === "el", was, nb.leiter);
}
function logLead(e, box, isEl, was, now) {
  was = (was || "").trim();
  now = (now || "").trim();
  if (was === now) return;
  const role = isEl ? "Einsatzleiter" : box.br ? `Leiter ${box.name || "Bereitstellungsraum"}` : `Abschnittsleiter ${box.name || "Abschnitt"}`;
  const text = !was ? `${role} bestimmt: ${now}` : !now ? `${role} ausgetragen (bisher ${was})` : `${role} gewechselt: ${was} → ${now}`;
  e.log.push({ id: uid(), t: Date.now(), text });
}
function wrapText(s, n) {
  s = String(s || "");
  return s.length > n ? s.slice(0, n - 1) + "…" : s;
}
function radioSVG(forExport = false) {
  var _a3, _b2, _c, _d;
  const e = E(), el2 = e.el || {};
  const forces = forcesOf(e).filter((f) => f.status !== "ab");
  const objs = ((_a3 = S.view) == null ? void 0 : _a3.objects) || ((_b2 = e.map) == null ? void 0 : _b2.objects) || [];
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
  var _a3;
  const el2 = E().el || {};
  const body = `<form class="form">
    <label>Einsatzleiter (Name / Funkrufname)<input class="input" name="leiter" value="${esc(el2.leiter || "")}" placeholder="z. B. Kdt. Huber, Florian Musterstadt 1"></label>
    <label>Führungskanal Einsatzleitung ↔ Abschnitte<input class="input" name="fk" list="lkFk" value="${esc((_a3 = el2.fk) != null ? _a3 : "ZA-ED")}" placeholder="ZA-ED"></label>
    <datalist id="lkFk"><option value="ZA-ED"></datalist>
    <div class="hint">Empfehlung: ZA-ED. Wird in der Funkskizze über den Abschnitten angezeigt.</div>
    <label>Funk zur Leitstelle<input class="input" name="funk" value="${esc(el2.funk || "")}" placeholder="z. B. TMO-Gruppe der ILS"></label>
    <label>Zusammenarbeitsfunkgruppe (aus dem Alarmfax)<input class="input" name="za" value="${esc(el2.za || "")}" placeholder="z. B. TMO BR_ED"></label>
    <label>Standort Einsatzleitung<input class="input" name="ort" value="${esc(el2.ort || "")}" placeholder="z. B. ELW am Marktplatz"></label></form>`;
  sheet({ title: "Einsatzleitung", body, buttons: [{ label: "Abbrechen" }, { label: "Speichern", cls: "primary", onClick: (api2) => {
    const d = new FormData(api2.body.querySelector("form"));
    commit((e) => {
      const prev2 = e.el || {}, leiter = d.get("leiter").trim();
      e.el = { leiter, fk: d.get("fk").trim(), funk: d.get("funk").trim(), za: d.get("za").trim(), ort: d.get("ort").trim() };
      if (prev2.leiterF && prev2.leiter === leiter) e.el.leiterF = prev2.leiterF;
      logLead(e, e.el, true, prev2.leiter, leiter);
    });
  } }] });
}
function editSection(id, after, name = "") {
  var _a3;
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
  (_a3 = body.querySelector("[data-name]")) == null ? void 0 : _a3.addEventListener("click", (ev) => {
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
      logLead(ev, x, false, was, x.leiter);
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
  sheet({ title: s.br ? "Bereitstellungsraum" : id ? "Einsatzabschnitt" : "Neuer Einsatzabschnitt", body, buttons });
}
async function exportRadio(asBlob = false) {
  if (!asBlob) toast("Export wird erstellt…");
  const { svg, W, H: H2 } = radioSVG(true);
  const img = await loadImage(svgDataUrl(svg));
  const SC = 2, cv = document.createElement("canvas");
  cv.width = W * SC;
  cv.height = H2 * SC;
  const ctx3 = cv.getContext("2d");
  ctx3.scale(SC, SC);
  ctx3.drawImage(img, 0, 0, W, H2);
  const blob = await new Promise((r) => cv.toBlob(r, asBlob ? "image/jpeg" : "image/png", 0.85));
  if (asBlob) return blob;
  await shareOrDownload(blob, `${safeName(E().title)}_Funkskizze.png`);
}
var STATUS2, ORDER2, ORGS, SEC_COLORS, TYPES, E, forcesOf, sectionsOf, sum, stText, symText, forceLabel, secName, forceInit, isVehicleObj, unplacedForces, ROLE_RX, ROLE_ABBR, personFields, isLeader, leadersOn, carrierOf, canCarry, BR_SYM, BR_COLOR, brOf, brSections, brUnits, brForObj, unassigned, secNameOf, radioInit, drag, poolCount, leadName, radioReportBlob;
var init_kraefte = __esm({
  "js/kraefte.js"() {
    init_state();
    init_afs();
    init_symbols();
    init_util();
    init_foerder();
    STATUS2 = {
      anfahrt: { name: "Anfahrt", color: "#8a8f98" },
      vorort: { name: "Am Einsatzort", color: "#0a84ff" },
      einsatz: { name: "Im Einsatz", color: "#c8102e" },
      bereit: { name: "Bereitstellung", color: "#f5a623" },
      ab: { name: "Abgerückt", color: "#3a3d44" }
    };
    ORDER2 = ["einsatz", "vorort", "bereit", "anfahrt", "ab"];
    ORGS = { fw: "Feuerwehr", rd: "Rettungsdienst", thw: "THW", pol: "Polizei", sonst: "Sonstige" };
    SEC_COLORS = ["#c8102e", "#0057b8", "#009640", "#ff7f00", "#7b2cbf", "#00a3a3", "#c2185b", "#6d4c41"];
    TYPES = {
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
    E = () => S.e;
    forcesOf = (e) => S.view && S.view.forces || e.forces || [];
    sectionsOf = (e) => S.view && S.view.sections || e.sections || [];
    sum = (f) => (f.staerke || [0, 0, 0]).reduce((a, b) => a + (+b || 0), 0);
    stText = (s) => `${s[0]}/${s[1]}/${s[2]}/${s[0] + s[1] + s[2]}`;
    symText = (f) => (f.typ || "").replace(/\s.*$/, "") || void 0;
    forceLabel = (f) => [f.typ, f.name].filter(Boolean).join(" · ") || "Einheit";
    secName = (id) => {
      var _a3;
      return id === "el" ? "Einsatzleitung" : ((_a3 = (E().sections || []).find((s) => s.id === id)) == null ? void 0 : _a3.name) || "";
    };
    forceInit = false;
    isVehicleObj = (o) => o.kind === "symbol" && (symbolById(o.sym).cat === "fzg" || symbolById(o.sym).cat === "einh" && !["el", "ea"].includes(o.sym));
    hooks.reconcile = reconcile;
    unplacedForces = (e = S.e) => ((e == null ? void 0 : e.forces) || []).filter((f) => !f.obj && f.status !== "ab" && !brOf(e, f.sec) && !f.at);
    ROLE_RX = /\b(KBR|KBI|KBM|KDT|ÖEL|UG-?ÖEL|FBI|ELRD|OrgL|LNA|Kreisbrand(?:rat|inspektor|meister)|Kommandant|Einsatzleiter|Verbandsführer|Zugführer|Fachberater)\b/i;
    ROLE_ABBR = { kreisbrandrat: "KBR", kreisbrandinspektor: "KBI", kreisbrandmeister: "KBM", kommandant: "KDT", elrd: "ELRD", orgl: "OrgL", lna: "LNA" };
    personFields = (r) => ({ person: true, sym: "fw-fk", typ: r.typ || "", staerke: [1, 0, 0], pa: 0 });
    isLeader = (f) => !!f && (!!f.person || forceSym(f) === "fw-fk");
    leadersOn = (e, vid) => ((e == null ? void 0 : e.forces) || []).filter((f) => f.at === vid && f.status !== "ab");
    carrierOf = (e, f) => (f == null ? void 0 : f.at) && ((e == null ? void 0 : e.forces) || []).find((v) => v.id === f.at) || null;
    canCarry = (f) => !!f && !isLeader(f) && f.status !== "ab";
    BR_SYM = "bereitst";
    BR_COLOR = "#f5a623";
    brOf = (e, sec) => sec && ((e == null ? void 0 : e.sections) || []).find((s) => s.id === sec && s.br) || null;
    brSections = (e = S.e) => ((e == null ? void 0 : e.sections) || []).filter((s) => s.br);
    brUnits = (e, sid) => ((e == null ? void 0 : e.forces) || []).filter((f) => f.sec === sid && f.status !== "ab");
    brForObj = (e, oid) => ((e == null ? void 0 : e.sections) || []).find((s) => s.br && s.obj === oid) || null;
    unassigned = (e, f) => !!f && !f.at && f.status !== "ab" && (!f.sec || !(f.sec === "el" || (e.sections || []).some((s) => s.id === f.sec)));
    secNameOf = (e, id) => {
      var _a3;
      return id === "el" ? "Einsatzleitung" : ((_a3 = (e.sections || []).find((s) => s.id === id)) == null ? void 0 : _a3.name) || "Abschnitt";
    };
    radioInit = false;
    drag = null;
    poolCount = () => S.e ? poolItems().length : 0;
    leadName = (f) => {
      const t = (f.typ || "").trim(), n = (f.name || "").trim();
      return (!t ? n : !n || n === t ? t : n.toLowerCase().startsWith(t.toLowerCase()) ? n : `${t} ${n}`) || "Führungskraft";
    };
    radioReportBlob = () => exportRadio(true);
  }
});

// foerderstrecke/js/calc.js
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
function slice(pts, a, b) {
  const c = cumLen(pts);
  return [pointAt(pts, c, a), ...pts.filter((_, i2) => c[i2] > a && c[i2] < b), pointAt(pts, c, b)];
}
var HOSE, R, rad, stepLen;
var init_calc = __esm({
  "foerderstrecke/js/calc.js"() {
    HOSE = 20;
    R = 63710088e-1;
    rad = (d) => d * Math.PI / 180;
    stepLen = (extra) => HOSE / (1 + (extra || 0) / 100);
  }
});

// foerderstrecke/js/norm.js
var L2, NORM, MODULE;
var init_norm = __esm({
  "foerderstrecke/js/norm.js"() {
    L2 = (b, p = 0, s = 0, d = 0) => ({ b, p, d, s });
    NORM = {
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
    MODULE = { "GW-L2": { name: "Modul Wasserversorgung", ...L2(100, 1, 4) } };
  }
});

// foerderstrecke/js/team.js
function vkey(s) {
  s = String(s || "").toLowerCase().trim();
  const m = s.replace(/\([^)]*\)/g, " ").match(/([a-zäöüß][a-zäöüß.-]*)?\s*(\d{1,3})\s*\/\s*(\d{1,2})\b/);
  if (!m) return s.replace(/\s+/g, " ");
  const place2 = (m[1] || "").replace(/[.-]+$/, "");
  return `${["fl", "florian", "flo"].includes(place2) ? "" : place2} ${+m[2]}/${+m[3]}`;
}
function slots(r) {
  var _a3;
  const c = r.calc;
  if (!c) return [];
  const a = c.pumps.map((p, i2) => ({ k: String(i2), name: `Pumpe ${i2 + 1}`, ll: p.ll, m: p.m, pin: p.pin, pout: p.pout, bad: p.bad }));
  a.push({ k: "e", name: "Einsatzstelle", ll: r.pts[r.pts.length - 1], m: c.len, pin: c.end, pout: null, bad: false, tank: !!((_a3 = r.opt) == null ? void 0 : _a3.open) });
  return a.map((s, i2) => {
    var _a4, _b2;
    return {
      ...s,
      prev: a[i2 - 1] || null,
      next: a[i2 + 1] || null,
      toNext: a[i2 + 1] ? a[i2 + 1].m - s.m : 0,
      hoses: a[i2 + 1] ? Math.ceil((a[i2 + 1].m - s.m) / stepLen(((_a4 = r.opt) == null ? void 0 : _a4.extra) || 0) - 0.05) * (((_b2 = r.opt) == null ? void 0 : _b2.lines) || 1) : 0
    };
  });
}
function assign3(r, k, v) {
  var _a3;
  if (k === "x" ? allVeh(r).some((x) => sameVeh(x, v)) : has(r, v, k)) return;
  r.veh || (r.veh = {});
  if (k !== "x") drop(r, "x", v);
  ((_a3 = r.veh)[k] || (_a3[k] = [])).push({ id: v.id || null, name: v.name || "", typ: v.typ || "" });
}
function drop(r, k, v) {
  var _a3;
  if (!((_a3 = r.veh) == null ? void 0 : _a3[k])) return;
  r.veh[k] = r.veh[k].filter((x) => !sameVeh(x, v));
  if (!r.veh[k].length) delete r.veh[k];
}
function unassign(r, v, k = null) {
  for (const q of k == null ? Object.keys(r.veh || {}) : [k]) drop(r, q, v);
  if (k != null) assign3(r, "x", v);
}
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
function progress(r, mark2) {
  const a = slots(r), on = (f) => a.filter((s) => mark2(s.k)[f] && !(f === "p" && moved(s, mark2(s.k)))).length;
  return { n: a.length, p: on("p"), w: on("w"), sections: a.length - 1, l: a.filter((s) => s.next && mark2(s.k).l).length };
}
var sameVeh, vehLabel, slotName, allVeh, has, secOf, findForce, gone, moved, SEC;
var init_team = __esm({
  "foerderstrecke/js/team.js"() {
    init_calc();
    init_norm();
    sameVeh = (a, b) => !!a.id && a.id === b.id || !!a.name && vkey(a.name) === vkey(b.name);
    vehLabel = (v) => [v.typ, v.name].filter(Boolean).join(" · ") || "Fahrzeug";
    slotName = (r, k) => {
      var _a3;
      return k === "x" ? "ohne feste Pumpe" : ((_a3 = slots(r).find((s) => s.k === k)) == null ? void 0 : _a3.name) || "Pumpe";
    };
    allVeh = (r) => Object.entries(r.veh || {}).flatMap(([k, l]) => l.map((v) => ({ ...v, k })));
    has = (r, v, k) => {
      var _a3;
      return (((_a3 = r.veh) == null ? void 0 : _a3[k]) || []).some((x) => sameVeh(x, v));
    };
    secOf = (sections) => (sections || []).find((s) => !s.br && String(s.name || "").toLowerCase().includes(SEC.toLowerCase())) || null;
    findForce = (forces, v) => forces.find((f) => v.id && f.id === v.id) || forces.find((f) => !f.person && f.status !== "ab" && sameVeh({ name: f.name }, { name: v.name }));
    gone = (v, forces, sec) => {
      const f = sec && findForce(forces, v);
      return !!(f == null ? void 0 : f.fs) && f.sec !== sec.id;
    };
    moved = (s, m) => !!m.p && m.m != null && Math.abs(m.m - s.m) > 30;
    SEC = "Wasserförderung";
  }
});

// js/foerder.js
function initFoerder(fn) {
  redraw2 = fn;
  fn();
}
function track() {
  var _a3, _b2;
  const e = S.e, room2 = ((_a3 = prefs.unit) == null ? void 0 : _a3.id) && ((_b2 = e == null ? void 0 : e.sync) == null ? void 0 : _b2.room) || null;
  if (((F == null ? void 0 : F.eid) || null) === ((e == null ? void 0 : e.id) || null) && ((F == null ? void 0 : F.room) || null) === room2) return;
  if (F == null ? void 0 : F.ch) dropChannel(F.ch);
  F = e ? { eid: e.id, room: room2, ch: null, list: new Map(Object.entries(e.fs || {})), busy: false } : null;
  load();
}
async function load() {
  var _a3;
  const f = F;
  if (!(f == null ? void 0 : f.room) || f.busy || navigator.onLine === false || !hasKey()) return;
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
      var _a4;
      return !h.deleted && ((_a4 = f.list.get(h.id)) == null ? void 0 : _a4.u) !== h.u;
    }).map((h) => h.id);
    if (want.length) {
      const r = await sb4.from("lk_items").select("id,data,u").eq("room", f.room + ":fs").in("id", want);
      if (r.error || F !== f) return;
      for (const x of (await openRows(r.data)).rows) if (x.data) {
        f.list.set(x.id, { u: x.u, data: x.data });
        ch = true;
      }
    }
    if (F !== f || !ch || ((_a3 = S.e) == null ? void 0 : _a3.id) !== f.eid) return;
    S.e.fs = Object.fromEntries(f.list);
    saveEinsatz(S.e);
    redraw2();
    renderRadio();
  } catch (e) {
  } finally {
    f.busy = false;
  }
}
function drawFoerder(L3, layer) {
  var _a3, _b2;
  layer.clearLayers();
  if (!S.e || (F == null ? void 0 : F.eid) !== S.e.id || prefs.foerder === false) return;
  if (F.list.size || S.e.fs) S.e.fs = Object.fromEntries(F.list);
  for (const r of routes()) {
    if (!(((_a3 = r.pts) == null ? void 0 : _a3.length) > 1)) continue;
    const two = ((_b2 = r.opt) == null ? void 0 : _b2.lines) === 2, info = () => infoDlg(r), ln = (color, weight, o = {}) => L3.polyline(r.pts, { color, weight, interactive: false, pane: "hyd", ...o }).addTo(layer);
    ln("#fff", two ? 11 : 8, { opacity: 0.9 });
    ln("#0b63ce", two ? 8 : 5);
    if (two) ln("#fff", 2);
    const sl = slots(r), mark2 = markOf(r), st2 = (i2) => {
      const m = sl[i2] && mark2(sl[i2].k);
      return !m ? "" : m.w ? " ok wm" : m.p && !moved(sl[i2], m) ? " ok" : "";
    };
    for (const s of sl) if (s.next && mark2(s.k).l) L3.polyline(slice(r.pts, s.m, s.next.m), { color: "#1f9d55", weight: two ? 8 : 5, interactive: false, pane: "hyd" }).addTo(layer);
    ln("#000", 26, { opacity: 0, interactive: true }).on("click", info);
    const mk = (ll, cls, t) => L3.marker(ll, { pane: "hyd", keyboard: false, icon: L3.divIcon({ className: "fs-pin", html: `<span class="${cls}">${t}</span>`, iconSize: [28, 28], iconAnchor: [14, 14] }) }).on("click", info).addTo(layer);
    mk(r.pts[r.pts.length - 1], "e" + st2(sl.length - 1), "");
    if (r.calc) r.calc.pumps.forEach((p, i2) => mk(p.ll, (p.bad ? "bad" : i2 ? "" : "w") + st2(i2), i2 + 1));
    else mk(r.pts[0], "w", "");
  }
}
function waterBox() {
  const b = document.createElement("div"), l = routes();
  if (!l.length) return b;
  b.className = "sec-units";
  b.innerHTML = `<b>Förderstrecken</b>${l.map((r, i2) => `<button type="button" class="btn" data-r="${i2}">${esc(r.name || "Förderstrecke")}: Pumpen und Stand</button>`).join("")}`;
  b.addEventListener("click", (e) => {
    var _a3;
    const i2 = (_a3 = e.target.closest("[data-r]")) == null ? void 0 : _a3.dataset.r;
    if (i2) infoDlg(l[i2]);
  });
  return b;
}
async function writeRoute(id, fn) {
  var _a3, _b2, _c, _d;
  const f = F, key2 = "fs:" + id;
  try {
    const sb4 = await api(), q = await sb4.from("lk_items").select("id,data,u,deleted").eq("room", f.room + ":fs").eq("id", key2);
    if (q.error) throw q.error;
    if (!q.data[0] || q.data[0].deleted) throw new Error("Strecke gibt es nicht mehr");
    const x = (await openRows(q.data)).rows[0], data = x.data, was = JSON.stringify(data.veh || {});
    fn(data);
    if (JSON.stringify(data.veh || {}) === was) return true;
    const u = Math.max(Date.now(), x.u + 1);
    data.updated = u;
    const { error } = await sb4.from("lk_items").upsert([{ unit: prefs.unit.id, room: f.room + ":fs", id: key2, kind: "fs", data: await seal(data), u, deleted: false }]);
    if (error) throw error;
    f.list.set(key2, { u, data });
    (_c = (_b2 = (_a3 = f.ch) == null ? void 0 : _a3.send({ type: "broadcast", event: "m", payload: { t: u } })) == null ? void 0 : _b2.catch) == null ? void 0 : _c.call(_b2, () => {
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
  var _a3, _b2, _c, _d;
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
  (_c = (_b2 = (_a3 = f.ch) == null ? void 0 : _a3.send({ type: "broadcast", event: "m", payload: { t: Date.now() } })) == null ? void 0 : _b2.catch) == null ? void 0 : _c.call(_b2, () => {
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
      if (on.includes(i2)) assign3(d, k, v);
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
    <div class="hint">Dazu kommt die Pumpe an der Einsatzstelle. Planungshilfe ohne Gewähr, maßgeblich sind die Manometer vor Ort. Geändert wird die Strecke in der Förderstrecken-App.</div>` : "<p>Für diese Strecke liegt noch keine Berechnung vor.</p>", buttons: S.view ? [] : [...canWrite() ? [{ label: "Löschen", cls: "danger", onClick: async () => {
    if (!await confirmDlg(`„${r.name || "Förderstrecke"}“ löschen? Sie verschwindet bei allen Geräten im Einsatz. Die Fahrzeuge bleiben im Abschnitt.`, "Löschen", true)) return false;
    if (!await removeRoute(r)) {
      toast("Nicht gelöscht: keine Verbindung zum Server", 4e3);
      return false;
    }
  } }] : [], { label: "Fahrzeuge zuordnen", cls: "primary", onClick: () => {
    openWater();
  } }] });
  s.body.addEventListener("click", (e) => {
    var _a3;
    const k = (_a3 = e.target.closest("[data-p]")) == null ? void 0 : _a3.dataset.p;
    if (k != null) {
      s.close();
      pumpDlg(r, k);
    }
  });
}
var F, redraw2, num, bar, routes, markOf, foerderCount, waterSec, isWater, WATER, openWater, crew, canWrite, chain, patchRoute;
var init_foerder = __esm({
  "js/foerder.js"() {
    init_state();
    init_util();
    init_sync();
    init_e2e();
    init_kraefte();
    init_team();
    init_calc();
    F = null;
    redraw2 = () => {
    };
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
    num = (v) => Math.round(v).toLocaleString("de-DE");
    bar = (v) => v.toFixed(1).replace(".", ",") + " bar";
    routes = () => [...(F == null ? void 0 : F.list) || []].filter(([id]) => id.startsWith("fs:")).map(([id, x]) => ({ ...x.data, id: id.slice(3) }));
    markOf = (r) => (k) => {
      var _a3;
      return ((_a3 = F == null ? void 0 : F.list.get(`fp:${r.id}:${k}`)) == null ? void 0 : _a3.data) || {};
    };
    foerderCount = () => routes().length;
    waterSec = (e) => secOf(e == null ? void 0 : e.sections);
    isWater = (s) => !!secOf([s]);
    WATER = SEC;
    openWater = () => {
      var _a3;
      return editSection(((_a3 = waterSec(S.e)) == null ? void 0 : _a3.id) || null, null, SEC);
    };
    crew = (r) => crewOf(r, S.e.forces || [], S.e.sections || [], routes());
    canWrite = () => {
      var _a3;
      return !!(F == null ? void 0 : F.room) && ((_a3 = prefs.unit) == null ? void 0 : _a3.role) !== "guest";
    };
    chain = Promise.resolve();
    patchRoute = (id, fn) => chain = chain.then(() => writeRoute(id, fn));
  }
});

// js/wetter.js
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
  var _a3, _b2, _c, _d, _e, _f, _g, _h, _i, _j, _k;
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
  if (cur.status === "fulfilled" && ((_a3 = cur.value) == null ? void 0 : _a3.weather)) {
    const w = cur.value.weather, st2 = (cur.value.sources || []).find((s) => s.id === w.source_id) || (cur.value.sources || [])[0];
    wx.obs = Date.parse(w.timestamp) || now;
    wx.station = st2 ? `${st2.station_name}${st2.distance != null ? ` (${(st2.distance / 1e3).toFixed(1).replace(".", ",")} km)` : ""}` : "";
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
async function refreshWeather(manual = false) {
  var _a3, _b2;
  const e = S.e;
  if (!e || loading) return;
  const at2 = wxPlace(e);
  if (!at2) {
    if (manual) toast("Kein Einsatzort – bitte zuerst auf der Lagekarte die Adresse suchen.", 4e3);
    return;
  }
  loading = true;
  renderWeather();
  try {
    const wx = await fetchWeather(at2[0], at2[1]);
    if (((_a3 = S.e) == null ? void 0 : _a3.id) !== e.id) return;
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
function windText(wx) {
  var _a3;
  const c = wx == null ? void 0 : wx.cur;
  if (!c || c.wspd == null) return "";
  return `aus ${dirName2(c.wdir)} (${(_a3 = c.wdir) != null ? _a3 : "–"}°), ${c.wspd} km/h (Bft ${bft(c.wspd)})${c.gust ? `, Böen ${c.gust} km/h` : ""}`;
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
function renderWeather() {
  var _a3, _b2, _c, _d, _e, _f, _g, _h, _i, _j;
  if (!S.e || document.body.dataset.mode !== "weather") return;
  const v = $("#weatherView");
  if (!init) {
    init = true;
    v.addEventListener("click", (e) => {
      var _a4;
      const a = (_a4 = e.target.closest("[data-a]")) == null ? void 0 : _a4.dataset.a;
      if (a === "refresh") refreshWeather(true);
      if (a === "log") {
        const wx2 = S.e.weather;
        if (!(wx2 == null ? void 0 : wx2.cur)) return;
        commit((ev) => ev.log.push({ id: uid(), t: Date.now(), text: `Wetter (${fmtTime(wx2.obs || wx2.t)}): ${weatherLine(wx2)}` }));
        toast("Im Einsatzverlauf eingetragen");
      }
    });
    v.addEventListener("change", (e) => {
      if (e.target.name === "windmap") {
        prefs.windOnMap = e.target.checked;
        savePrefs();
      }
    });
  }
  const wx = S.e.weather, c = wx == null ? void 0 : wx.cur, at2 = wxPlace();
  const age = wx ? Math.round((Date.now() - wx.t) / 6e4) : null;
  const card = (label, val, sub = "") => `<div class="kpi"><span>${label}</span><b>${val != null ? val : "–"}</b><small>${sub}</small></div>`;
  const de = (v2) => v2 == null ? "–" : String(v2).replace(".", ",");
  v.innerHTML = `<div class="page">
    <div class="page-head"><h2>Wetter am Einsatzort</h2>
      <div class="row"><button class="btn" data-a="log" ${c ? "" : "disabled"}>In Einsatzverlauf</button><button class="btn primary" data-a="refresh" ${loading ? "disabled" : ""}>${loading ? "Lädt…" : "Aktualisieren"}</button></div></div>
    ${!at2 ? '<div class="empty-state"><p>Noch kein Einsatzort.</p><p class="hint">Auf der Lagekarte die Adresse suchen oder hinzoomen, dann hier aktualisieren.</p></div>' : ""}
    ${c ? `<div class="wx-main">
      <div class="wx-wind">${windArrow(170, c.wdir)}
        <div><span class="lbl">Wind</span><b class="big">${(_a3 = c.wspd) != null ? _a3 : "–"} km/h</b><div>aus <b>${dirName2(c.wdir)}</b> (${(_b2 = c.wdir) != null ? _b2 : "–"}°) · Bft ${(_c = bft(c.wspd)) != null ? _c : "–"}</div>
        <div>Böen <b>${(_d = c.gust) != null ? _d : "–"} km/h</b></div><div class="hint">Pfeil zeigt, wohin Rauch und Gase ziehen.</div></div></div>
      <div class="kpis">
        ${card("Temperatur", `${de(c.temp)} °C`, `Taupunkt ${de(c.dew)} °C`)}
        ${card("Luftfeuchte", `${(_e = c.hum) != null ? _e : "–"} %`)}
        ${card("Niederschlag", `${de((_f = c.prec) != null ? _f : 0)} mm`, "letzte Stunde")}
        ${card("Bewölkung", `${(_g = c.cloud) != null ? _g : "–"} %`, esc(c.cond || ""))}
        ${card("Sicht", c.vis != null ? c.vis >= 1e4 ? "> 10 km" : (c.vis / 1e3).toFixed(1).replace(".", ",") + " km" : "–")}
        ${card("Luftdruck", `${(_h = c.press) != null ? _h : "–"} hPa`)}
      </div></div>` : at2 ? `<div class="empty-state"><p>${loading ? "Wetterdaten werden geladen…" : "Noch keine Wetterdaten."}</p></div>` : ""}
    ${((_i = wx == null ? void 0 : wx.alerts) == null ? void 0 : _i.length) ? `<h3 class="sub">Warnungen des DWD</h3>${wx.alerts.map((a) => `<div class="wx-alert" style="--c:${(SEV[a.sev] || SEV.minor)[1]}"><b>${esc(a.head || a.ev)}</b>
      <small>${a.onset ? fmtDateTime(a.onset) : ""}${a.expires ? " bis " + fmtDateTime(a.expires) : ""}</small><p>${esc(a.desc || "")}</p>${a.instr ? `<p class="hint">${esc(a.instr)}</p>` : ""}</div>`).join("")}` : wx && c ? '<p class="hint">Keine aktuellen DWD-Warnungen für diesen Ort.</p>' : ""}
    ${((_j = wx == null ? void 0 : wx.hours) == null ? void 0 : _j.length) ? `<h3 class="sub">Nächste Stunden</h3><div class="tbl-wrap"><table class="ftable wx-hours"><thead><tr><th>Zeit</th><th>Wind</th><th>Böen</th><th>Temp.</th><th>Niederschlag</th><th></th></tr></thead><tbody>
      ${wx.hours.map((h) => {
    var _a4, _b3, _c2, _d2;
    return `<tr><td class="num">${fmtTime(h.t)}</td><td><span class="mini-arrow" style="transform:rotate(${((_a4 = h.wdir) != null ? _a4 : 0) + 180}deg)">↑</span> ${dirName2(h.wdir)} ${(_b3 = h.wspd) != null ? _b3 : "–"} km/h</td><td class="num">${(_c2 = h.gust) != null ? _c2 : "–"}</td><td class="num">${de(h.temp)} °C</td><td class="num">${de((_d2 = h.prec) != null ? _d2 : 0)} mm${h.pp != null ? ` (${h.pp} %)` : ""}</td><td>${esc(h.cond || "")}</td></tr>`;
  }).join("")}
    </tbody></table></div>` : ""}
    <label class="check"><input type="checkbox" name="windmap" ${prefs.windOnMap !== false ? "checked" : ""}> Windpfeil auf der Lagekarte anzeigen</label>
    <p class="hint">${wx ? `Stand ${fmtDateTime(wx.obs || wx.t)}${wx.station ? " · Station " + esc(wx.station) : ""} · abgerufen vor ${age} min · Quelle: ${esc(wx.src)}. ` : ""}Wird alle 15 Minuten automatisch aktualisiert, solange Internet da ist; offline bleibt der letzte Stand sichtbar. Dreht der Wind um 45° oder mehr, wird das im Einsatzverlauf vermerkt.</p>
  </div>`;
}
var BS, DIRS2, dirName2, bft, ICONS, SEV, r1, r0, loading, init;
var init_wetter = __esm({
  "js/wetter.js"() {
    init_afspdf();
    init_state();
    init_util();
    BS = "https://api.brightsky.dev";
    DIRS2 = ["N", "NNO", "NO", "ONO", "O", "OSO", "SO", "SSO", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
    dirName2 = (d) => d == null ? "–" : DIRS2[Math.round((d % 360 + 360) % 360 / 22.5) % 16];
    bft = (k) => k == null ? null : [1, 6, 12, 20, 29, 39, 50, 62, 75, 89, 103, 118].findIndex((x) => k < x) + 1 || 12;
    ICONS = { "clear-day": "klar", "clear-night": "klar", "partly-cloudy-day": "teils bewölkt", "partly-cloudy-night": "teils bewölkt", cloudy: "bewölkt", fog: "Nebel", wind: "windig", rain: "Regen", sleet: "Schneeregen", snow: "Schnee", hail: "Hagel", thunderstorm: "Gewitter" };
    SEV = { minor: ["Wetterwarnung", "#ffd500"], moderate: ["Markante Wetterwarnung", "#ff9500"], severe: ["Unwetterwarnung", "#c8102e"], extreme: ["Extremes Unwetter", "#8b008b"] };
    r1 = (v) => v == null ? null : Math.round(v * 10) / 10;
    r0 = (v) => v == null ? null : Math.round(v);
    loading = false;
    setInterval(() => {
      var _a3;
      if (S.e && !S.view && navigator.onLine !== false && Date.now() - (((_a3 = S.e.weather) == null ? void 0 : _a3.t) || 0) > 15 * 6e4 && wxPlace()) refreshWeather(false);
    }, 6e4);
    init = false;
  }
});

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
    var _a3;
    mode = "nav";
    nav0 = navState();
    (_a3 = h.onNavStart) == null ? void 0 : _a3.call(h, nav0.c);
  };
  el2.addEventListener("pointerdown", (e) => {
    var _a3, _b2, _c, _d, _e;
    if (e.button > 0) return;
    e.preventDefault();
    try {
      el2.setPointerCapture(e.pointerId);
    } catch (e2) {
    }
    const p = pos(e);
    pts.set(e.pointerId, p);
    if (pts.size >= 2) {
      if (mode === "stroke") (_a3 = h.onStrokeCancel) == null ? void 0 : _a3.call(h);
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
    var _a3, _b2, _c, _d, _e;
    if (!pts.has(e.pointerId)) {
      (_a3 = h.onHover) == null ? void 0 : _a3.call(h, pos(e), e);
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
    var _a3, _b2, _c;
    if (!pts.has(e.pointerId)) return;
    const p = pos(e);
    pts.delete(e.pointerId);
    if (mode === "stroke" && e.pointerId === strokeId) {
      mode = null;
      if (cancel) (_a3 = h.onStrokeCancel) == null ? void 0 : _a3.call(h);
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
    var _a3;
    e.preventDefault();
    (_a3 = h.onWheel) == null ? void 0 : _a3.call(h, pos(e), e);
  }, { passive: false });
  el2.addEventListener("contextmenu", (e) => e.preventDefault());
}
var init_gestures = __esm({
  "js/gestures.js"() {
  }
});

// js/plaene.js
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
    }
    cache2.sort((a, b) => a.name.localeCompare(b.name, "de"));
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
  var _a3, _b2;
  if (!cloudOn() || navigator.onLine === false) return;
  const sb4 = await api(), unit3 = unitId();
  const { data: r, error: e0 } = await sb4.rpc("lk_plan_rights", { p_unit: unit3 });
  if (e0) {
    syncErr = /lk_plan|does not exist|could not find/i.test(e0.message) ? "Das SQL der App ist noch nicht aktuell (Feuerwehrpläne)" : e0.message;
    return;
  }
  if (!(r == null ? void 0 : r.ok)) return;
  prefs.planRights = { unit: unit3, edit: !!r.edit, add: !!r.add, all: !!r.all };
  savePrefs();
  if (r.edit || r.add) await pushPending(sb4);
  const { data: rows, error } = await sb4.from("lk_plans").select("id,u,deleted").eq("unit", unit3);
  if (error) {
    syncErr = errText(error);
    return;
  }
  const local = new Map(plans().map((p) => [p.id, p])), seen = /* @__PURE__ */ new Set();
  let n = 0;
  for (const row of rows) {
    seen.add(row.id);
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
  for (const l of local.values()) if (l.cloud && !l.pending && !seen.has(l.id)) {
    await dropLocal(l.id);
    n++;
  }
  syncErr = "";
  prefs.planSyncAt = { unit: unit3, t: Date.now() };
  savePrefs();
  if (n) {
    await loadPlans();
    if (r.all) (_b2 = (_a3 = navigator.storage) == null ? void 0 : _a3.persist) == null ? void 0 : _b2.call(_a3).catch(() => {
    });
  }
}
async function fetchPlan(sb4, id, old) {
  var _a3;
  const { data, error } = await sb4.from("lk_plans").select("meta,u").eq("unit", unitId()).eq("id", id);
  if (error || !((_a3 = data == null ? void 0 : data[0]) == null ? void 0 : _a3.meta)) return;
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
  const dels = rights().edit ? (prefs.planDel || []).filter((d) => d.unit === unitId()) : [];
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
async function upload(sb4, p) {
  var _a3;
  const u = Date.now(), ed = !!rights().edit;
  if (p.pending === "all" || !p.fv) {
    p.fv = u;
    const enc2 = await sealBytes(new Uint8Array(await p.file.arrayBuffer()));
    const { error: error2 } = await sb4.storage.from(BUCKET).upload(path(p.id), new Blob([enc2], { type: "application/octet-stream" }), { upsert: ed, contentType: "application/octet-stream", cacheControl: "0" });
    if (error2 && !(!ed && /exist|duplicate|409/i.test(error2.message + " " + (error2.statusCode || "")))) throw new Error(`Plan „${p.name}“ konnte nicht hochgeladen werden: ${error2.message}`);
  }
  const meta = await seal({ ...metaOf(p), type: ((_a3 = p.file) == null ? void 0 : _a3.type) || "application/pdf", by: who() });
  const row = { unit: unitId(), id: p.id, meta, size: p.size || 0, u, deleted: false, by_name: who() };
  const { error } = ed ? await sb4.from("lk_plans").upsert([row]) : await sb4.from("lk_plans").insert([row]);
  if (error && !(!ed && error.code === "23505")) throw new Error(`Plan „${p.name}“ konnte nicht gespeichert werden: ${error.message}`);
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
  const list = plans().filter((p) => !p.cloud && !p.pending);
  for (const p of list) {
    p.pending = "all";
    p.unit = unitId();
    await putPlan(p);
  }
  await loadPlans();
  toast(`${list.length} Plan${list.length === 1 ? " wird" : "e werden"} hochgeladen…`, 3e3);
  await syncPlans();
  toast(syncErr ? syncErr : "Pläne sind jetzt auf allen Geräten der Einheit", 5e3);
}
function shareSoon() {
  clearTimeout(shareT);
  shareT = setTimeout(share, 2e3);
}
async function share() {
  var _a3, _b2;
  const e = S.e, a = (_a3 = prefs.unitActive) == null ? void 0 : _a3.a;
  if (!e || !cloudOn() || !rights().all || !a || ((_b2 = e.sync) == null ? void 0 : _b2.room) !== a.room) return;
  const ids = [objPlan(e), gasPlanFor(e)].filter((x) => x == null ? void 0 : x.cloud).map((x) => x.id);
  if (!ids.length) return;
  const key2 = a.room + "|" + ids.join(",");
  if (key2 === shareKey) return;
  shareKey = key2;
  try {
    const { error } = await (await api()).rpc("lk_plan_share_set", { p_unit: unitId(), p_ids: ids });
    if (error) shareKey = "";
  } catch (e2) {
    shareKey = "";
  }
}
function distM(a, b) {
  const R2 = 6371e3, r = Math.PI / 180, dLat = (b[0] - a[0]) * r, dLng = (b[1] - a[1]) * r;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R2 * Math.asin(Math.sqrt(x));
}
function einsatzPos(e = S.e) {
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
  const at2 = einsatzPos(e);
  if (!at2) return [];
  return plans().filter((p) => p.ll && !isGas(p) && distM(at2, p.ll) <= r).sort((a, b) => distM(at2, a.ll) - distM(at2, b.ll));
}
async function lib4() {
  if (!pdfjs) {
    pdfjs = await import("../vendor/pdfjs/pdf.min.mjs");
    pdfjs.GlobalWorkerOptions.workerSrc = new URL("../vendor/pdfjs/pdf.worker.min.mjs", import.meta.url).href;
  }
  return pdfjs;
}
async function openDoc(p) {
  if (docs.has(p.id)) return docs.get(p.id);
  const d = (await lib4()).getDocument({ data: new Uint8Array(await p.file.arrayBuffer()), isEvalSupported: false }).promise;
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
  const added = [];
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
        p.pending = rights().edit ? "all" : "hold";
        p.unit = unitId();
      }
      await savePlan(p);
      n++;
      added.push(p.id);
    } catch (err) {
      toast(`${f.name} konnte nicht gelesen werden`, 4e3);
    }
  }
  if (!n) return;
  if (cloudOn() && !rights().edit) {
    toast(`${n} Plan${n === 1 ? "" : "e"} hinzugefügt – bitte die Objektdaten prüfen und mit „Speichern und hochladen“ bestätigen`, 5e3);
    editPlan(added[0]);
    return;
  }
  toast(`${n} Plan${n === 1 ? "" : "e"} hinzugefügt – Objektdaten bitte kurz prüfen${cloudOn() ? ". Wird für alle Geräte der Einheit hochgeladen." : ""}`, 4e3);
  if (cloudOn()) syncPlans();
}
async function geocode(q) {
  const r = await (await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=de&accept-language=de&q=${encodeURIComponent(q)}`)).json();
  return r.length ? [+(+r[0].lat).toFixed(6), +(+r[0].lon).toFixed(6)] : null;
}
function syncLine() {
  const i2 = planSyncInfo();
  if (!i2.on) return "";
  const local = plans().filter((p) => !p.cloud && !p.pending).length, wait = plans().filter((p) => p.pending).length + (prefs.planDel || []).filter((d) => d.unit === unitId()).length;
  const st2 = i2.busy ? "Wird abgeglichen…" : i2.at ? `Zuletzt abgeglichen: ${fmtDateTime(i2.at)}` : "Noch nicht abgeglichen";
  const mode = i2.all ? "Alle Pläne der Einheit liegen offline auf diesem Gerät." : "Dieses Gerät bekommt nur den Plan des laufenden Einsatzes (wird nach Einsatzende gelöscht).";
  return `<div class="plan-sync ${planStale() || i2.err ? "warn" : ""}"><div><b>Zentral für die Einheit</b> · ${mode}<br><small>${esc(st2)}${wait ? ` · ${wait} Änderung${wait === 1 ? "" : "en"} warte${wait === 1 ? "t" : "n"} auf Upload` : ""}${planStale() ? " · <b>Länger nicht abgeglichen – Pläne evtl. veraltet</b>" : ""}${i2.err ? ` · <b>${esc(i2.err)}</b>` : ""}</small></div>
    <button class="btn small" data-a="sync" ${i2.busy ? "disabled" : ""}>Jetzt abgleichen</button></div>
    ${(i2.edit || i2.add) && local ? `<div class="plan-sync"><div>${local} Plan${local === 1 ? " liegt" : "e liegen"} bisher nur auf diesem Gerät.</div><button class="btn small primary" data-a="up">Für die Einheit hochladen</button></div>` : ""}`;
}
function planLibDlg() {
  const body = document.createElement("div");
  libSheet = sheet({ title: "Feuerwehrpläne", body, wide: true });
  if (cloudOn()) syncPlans();
  const draw = () => {
    const at2 = einsatzPos(), list = plans().slice(), ed = canEdit(), add = canAdd(), cl = cloudOn();
    if (at2) list.sort((a, b) => (a.ll ? distM(at2, a.ll) : 1e9) - (b.ll ? distM(at2, b.ll) : 1e9));
    const empty = cl && !add ? `<p class="hint">${rights().all ? "Sobald ein Gerät der Einheit Pläne hochlädt, erscheinen sie hier automatisch." : "Für den laufenden Einsatz ist kein Feuerwehrplan freigegeben."}</p>` : `<p class="hint">PDFs aus der Dateien-App hinzufügen (mehrere auf einmal möglich), danach je Objekt die Adresse eintragen. ${cl ? "Die Pläne werden verschlüsselt für alle Geräte der Einheit hochgeladen und liegen dort offline." : "Die Pläne liegen nur auf diesem Gerät und funktionieren offline. Mit „Alle als Datei weitergeben“ (AirDrop) kommen sie auf die anderen Tablets."}</p>`;
    body.innerHTML = `${syncLine()}${add ? `<div class="row plan-actions">
        <button class="btn primary" data-a="add">+ Plan hinzufügen (PDF)</button>
        ${ed ? `<button class="btn" data-a="export" ${list.length ? "" : "disabled"}>Alle als Datei weitergeben</button>
        <button class="btn" data-a="import">Pläne-Datei laden</button>` : ""}</div>
        ${ed ? "" : '<div class="hint">Neue Pläne kann dieses Gerät anlegen. Ändern und löschen können danach nur Führungskräfte und Admins.</div>'}` : ""}
      <div class="plan-list">${list.map((p) => {
      const d = at2 && p.ll ? distM(at2, p.ll) : null;
      const tag = !cl ? "" : p.pending === "hold" ? " · <em>Daten prüfen, dann hochladen</em>" : p.pending ? ` · <em>wartet auf Upload</em>${planErr[p.id] ? `<br><em>Fehler: ${esc(planErr[p.id])}</em>` : ""}` : p.cloud ? ` · Stand ${fmtDate(p.u)}` : " · <em>nur auf diesem Gerät</em>";
      return `<div class="plan-card" data-id="${p.id}">
          <img src="${p.thumb || ""}" alt="">
          <div class="pc-main"><b>${esc(p.name)}</b><span>${esc(p.adresse || "")}</span>
            <small>${p.pages} Seite${p.pages === 1 ? "" : "n"} · ${(p.size / 1048576).toFixed(1).replace(".", ",")} MB${tag}${p.ll ? "" : " · <em>keine Position</em>"}${d != null ? ` · ${d < 1e3 ? Math.round(d) + " m" : (d / 1e3).toFixed(1).replace(".", ",") + " km"} vom Einsatzort` : ""}</small></div>
          ${ed || !p.cloud ? `<button class="btn small" data-edit="${p.id}">Daten</button>` : ""}</div>`;
    }).join("") || `<div class="empty-state"><p>Noch keine Feuerwehrpläne.</p>${empty}</div>`}</div>`;
  };
  body.addEventListener("click", async (e) => {
    var _a3, _b2, _c;
    const a = (_a3 = e.target.closest("[data-a]")) == null ? void 0 : _a3.dataset.a;
    if (a === "sync") {
      syncPlans().then(() => syncErr && toast(syncErr, 5e3));
      return;
    }
    if (a === "up") return uploadLocal();
    if (a === "add" || a === "import") {
      const inp = document.createElement("input");
      inp.type = "file";
      inp.multiple = a === "add";
      inp.accept = a === "add" ? "application/pdf,.pdf,image/*" : ".lkplaene,application/octet-stream";
      inp.onchange = async () => {
        if (!inp.files.length) return;
        toast("Wird geladen…");
        if (a === "add") await addFiles([...inp.files]);
        else await importBundle(inp.files[0]);
        draw();
      };
      inp.click();
      return;
    }
    if (a === "export") return exportBundle();
    const ed = (_b2 = e.target.closest("[data-edit]")) == null ? void 0 : _b2.dataset.edit;
    if (ed) return editPlan(ed, draw);
    const id = (_c = e.target.closest("[data-id]")) == null ? void 0 : _c.dataset.id;
    if (id) {
      libSheet.close();
      openViewer(id);
    }
  });
  draw();
  window.addEventListener("lk:plans", draw);
}
function editPlan(id, after) {
  var _a3, _b2, _c;
  const p = plans().find((x) => x.id === id);
  if (!p) return;
  if (p.cloud && !canEdit()) return toast("Pläne der Einheit ändern und löschen nur Führungskräfte und Admins", 4e3);
  const hold = p.pending === "hold";
  const i2 = p.info || {};
  const body = document.createElement("form");
  body.className = "form";
  body.onsubmit = (ev) => ev.preventDefault();
  body.innerHTML = `${hold ? '<div class="hint">Bitte die Objektdaten prüfen. Nach dem Hochladen können sie nur noch Führungskräfte und Admins ändern.</div>' : ""}
    <label>Art<select class="input" name="typ"><option value="fwp">Feuerwehrplan (Objekt)</option><option value="gas" ${isGas(p) ? "selected" : ""}>Gasschieberplan (ganzer Ort)</option></select></label>
    <label data-gas ${isGas(p) ? "" : "hidden"}>Öffnet automatisch bei Stichwort/ABEK mit (durch Komma getrennt)<input class="input" name="trig" value="${esc((_a3 = p.trig) != null ? _a3 : "Gas")}" placeholder="z. B. Gas, #T1234#"></label>
    <label>${isGas(p) ? "Bezeichnung" : "Objekt"}<input class="input" name="name" value="${esc(p.name)}"></label>
    <label>Adresse<div class="search-row"><input class="input" name="adresse" value="${esc(p.adresse || "")}" placeholder="Straße Nr, Ort"><button type="button" class="btn" data-a="geo">Position suchen</button></div></label>
    <div class="hint" data-pos>${p.ll ? `Position: ${p.ll[0].toFixed(5)}, ${p.ll[1].toFixed(5)}` : "Noch keine Position – ohne Position erscheint der Plan nicht auf der Karte."}</div>
    ${((_c = (_b2 = S.e) == null ? void 0 : _b2.map) == null ? void 0 : _c.center) ? '<button type="button" class="btn small" data-a="here">Position = aktuelle Kartenmitte</button>' : ""}
    <div class="grid2">
      <label>BMA / Meldergruppe<input class="input" name="bma" value="${esc(i2.bma || "")}"></label>
      <label>Schlüsseldepot (FSD)<input class="input" name="fsd" value="${esc(i2.fsd || "")}"></label>
    </div>
    <label>Zufahrt / Aufstellflächen<input class="input" name="zufahrt" value="${esc(i2.zufahrt || "")}"></label>
    <label>Ansprechpartner<input class="input" name="kontakt" value="${esc(i2.kontakt || "")}"></label>
    <label>Hinweise (Gefahren, Besonderheiten)<textarea class="input" name="notiz" rows="2">${esc(i2.notiz || "")}</textarea></label>`;
  let ll = p.ll || null;
  const pos = body.querySelector("[data-pos]");
  body.querySelector("[name=typ]").addEventListener("change", (ev) => {
    body.querySelector("[data-gas]").hidden = ev.target.value !== "gas";
  });
  body.addEventListener("click", async (ev) => {
    var _a4;
    const a = (_a4 = ev.target.closest("[data-a]")) == null ? void 0 : _a4.dataset.a;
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
    { label: hold ? "Verwerfen" : "Löschen", cls: "danger", onClick: async () => {
      if (await confirmDlg(p.cloud ? `Plan „${p.name}“ für alle Geräte der Einheit löschen?` : `Plan „${p.name}“ von diesem Gerät löschen?`, "Löschen", true)) {
        await deletePlanShared(p);
        after == null ? void 0 : after();
      }
    } },
    { label: hold ? "Speichern und hochladen" : "Speichern", cls: "primary", onClick: async () => {
      const d = new FormData(body);
      Object.assign(p, {
        typ: d.get("typ") === "gas" ? "gas" : "fwp",
        trig: String(d.get("trig") || "").trim() || "Gas",
        name: cleanText(d.get("name")) || p.name,
        adresse: cleanText(d.get("adresse")),
        ll,
        info: { bma: d.get("bma").trim(), fsd: d.get("fsd").trim(), zufahrt: d.get("zufahrt").trim(), kontakt: d.get("kontakt").trim(), notiz: d.get("notiz").trim() }
      });
      if (p.cloud || p.pending) await savePlanShared(p, "meta");
      else await savePlan(p);
      after == null ? void 0 : after();
    } }
  ] });
}
async function exportBundle() {
  const list = plans();
  if (!list.length) return;
  toast("Datei wird erstellt…");
  const head = list.map((p) => ({ ...metaOf(p), bytes: p.file.size, type: p.file.type }));
  const hb = new TextEncoder().encode(JSON.stringify({ v: 1, plans: head }));
  const len = new Uint8Array(4);
  new DataView(len.buffer).setUint32(0, hb.length);
  const blob = new Blob([new TextEncoder().encode("LKPL"), len, hb, ...list.map((p) => p.file)], { type: "application/octet-stream" });
  await shareOrDownload(blob, `Feuerwehrplaene_${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.lkplaene`);
}
async function importBundle(f) {
  try {
    const buf = await f.arrayBuffer(), u8 = new Uint8Array(buf);
    if (new TextDecoder().decode(u8.slice(0, 4)) !== "LKPL") throw new Error("Keine Pläne-Datei");
    const hl = new DataView(buf).getUint32(4), head = JSON.parse(new TextDecoder().decode(u8.slice(8, 8 + hl)));
    let off = 8 + hl, n = 0;
    for (const m of head.plans) {
      const file = new Blob([u8.slice(off, off + m.bytes)], { type: m.type });
      off += m.bytes;
      const { bytes, type, ...rest } = m;
      const old = plans().find((x) => x.id === m.id);
      if (old && old.t >= m.t && old.size === m.size) continue;
      const rec = { ...rest, file };
      if (cloudOn() && rights().edit) {
        rec.pending = "all";
        rec.unit = unitId();
      }
      await tx("readwrite", (s) => s.put(rec));
      docs.delete(m.id);
      n++;
    }
    await loadPlans();
    if (n && cloudOn()) syncPlans();
    toast(n ? `${n} Plan${n === 1 ? "" : "e"} übernommen` : "Alle Pläne waren schon vorhanden", 3500);
  } catch (err) {
    toast("Pläne-Datei konnte nicht gelesen werden: " + err.message, 4500);
  }
}
async function openViewer(id, pageNo = 1, opt = {}) {
  var _a3, _b2;
  const p = plans().find((x) => x.id === id);
  if (!p) return toast("Plan nicht gefunden");
  (_a3 = $("#planViewer")) == null ? void 0 : _a3.remove();
  const v = document.createElement("div");
  v.id = "planViewer";
  v.className = "plan-viewer";
  const i2 = p.info || {};
  const facts = [["BMA", i2.bma], ["FSD", i2.fsd], ["Zufahrt", i2.zufahrt], ["Kontakt", i2.kontakt], ["Hinweis", i2.notiz]].filter((x) => x[1]);
  v.innerHTML = `<header><button class="icon-btn" data-a="close" aria-label="Schließen">✕</button>
      <div class="pv-title"><b>${esc(p.name)}</b><span>${esc(p.adresse || "")}</span></div>
      <div class="pv-pages"><button class="btn small" data-a="prev">◀</button><span></span><button class="btn small" data-a="next">▶</button></div>
      ${isGas(p) ? `${p.geo && focusPos() ? '<button class="btn small" data-a="focus">Einsatzort</button>' : ""}${canEdit() ? `<button class="btn small" data-a="geo">${p.geo ? "Neu einmessen" : "Einmessen"}</button>` : ""}` : S.e ? '<button class="btn small" data-a="floor">Auf Grundriss legen</button>' : ""}</header>
    ${isGas(p) && !p.geo ? `<div class="pv-facts"><span>${canEdit() ? "Noch nicht eingemessen – mit „Einmessen“ drei Punkte im Plan und auf der Karte festlegen, dann zeigt die App den Einsatzort im Plan." : "Noch nicht eingemessen (Führungskraft/Admin)."}</span></div>` : ""}
    ${((_b2 = p.titles) == null ? void 0 : _b2.length) > 1 ? `<div class="pv-tabs">${p.titles.map((t, k) => `<button data-pg="${k + 1}">${esc(t)}</button>`).join("")}</div>` : ""}
    ${facts.length ? `<div class="pv-facts">${facts.map(([k, val]) => `<span><b>${k}:</b> ${esc(val)}</span>`).join("")}</div>` : ""}
    <div class="pv-stage"><canvas></canvas><div class="pv-busy">Plan wird geladen…</div></div>`;
  document.body.append(v);
  const stage = v.querySelector(".pv-stage"), cv = v.querySelector("canvas"), busy8 = v.querySelector(".pv-busy");
  let page = pageNo, T = { s: 1, x: 0, y: 0 }, base2 = null, fitS = 1;
  const apply = () => {
    cv.style.transform = `translate(${T.x}px, ${T.y}px) scale(${T.s})`;
  };
  const focusAt = (x, y, k) => {
    const r = stage.getBoundingClientRect(), s = Math.min(fitS * 12, fitS * k);
    T = { s, x: r.width / 2 - x * s, y: r.height / 2 - y * s };
    apply();
  };
  const fit2 = () => {
    const r = stage.getBoundingClientRect(), w = cv.width / 2, h = cv.height / 2;
    fitS = Math.min(r.width / w, r.height / h);
    T = { s: fitS, x: (r.width - w * fitS) / 2, y: (r.height - h * fitS) / 2 };
    apply();
  };
  const show2 = async () => {
    v.querySelector(".pv-pages span").textContent = `Seite ${page} / ${p.pages}`;
    v.querySelectorAll(".pv-tabs [data-pg]").forEach((b) => b.classList.toggle("on", +b.dataset.pg === page));
    busy8.hidden = false;
    try {
      const c = await renderPage(p, page, isGas(p) ? GAS_PX : 3e3);
      cv.width = c.width;
      cv.height = c.height;
      cv.style.width = c.width / 2 + "px";
      cv.style.height = c.height / 2 + "px";
      const ctx3 = cv.getContext("2d");
      ctx3.drawImage(c, 0, 0);
      fit2();
      const ll = opt.focus || (isGas(p) ? focusPos() : null), g = p.geo && page === p.geo.page && ll ? geoOf(p) : null;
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
        } else if (opt.focus) toast("Der Einsatzort liegt außerhalb dieses Plans", 3500);
      }
    } catch (err) {
      toast("Seite konnte nicht angezeigt werden", 3500);
    }
    busy8.hidden = true;
  };
  attachGestures(stage, {
    navFirst: () => true,
    onNavStart: () => {
      base2 = { ...T };
    },
    onNav: ({ c0, c, scale }) => {
      const s = Math.max(fitS * 0.5, Math.min(fitS * 12, base2.s * scale)), k = s / base2.s;
      T = { s, x: c[0] - (c0[0] - base2.x) * k, y: c[1] - (c0[1] - base2.y) * k };
      apply();
    },
    onWheel: (p0, e) => {
      const k = Math.exp(-e.deltaY / 300), s = Math.max(fitS * 0.5, Math.min(fitS * 12, T.s * k)), kk = s / T.s;
      T = { s, x: p0[0] - (p0[0] - T.x) * kk, y: p0[1] - (p0[1] - T.y) * kk };
      apply();
    }
  });
  let lastTap = 0, pickCb = null, down = null;
  stage.addEventListener("pointerdown", (e) => {
    down = [e.clientX, e.clientY];
  });
  stage.addEventListener("pointerup", (e) => {
    if (pickCb && down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 8) {
      const r = stage.getBoundingClientRect(), u = (e.clientX - r.left - T.x) / T.s / (cv.width / 2), vv = (e.clientY - r.top - T.y) / T.s / (cv.height / 2);
      if (u >= 0 && u <= 1 && vv >= 0 && vv <= 1) {
        const cb = pickCb;
        pickCb = null;
        cb([+u.toFixed(5), +vv.toFixed(5)]);
      }
      return;
    }
    const n = Date.now();
    if (n - lastTap < 320) fit2();
    lastTap = n;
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
    const bar2 = document.createElement("div");
    bar2.className = "pv-calib";
    v.append(bar2);
    const pts = [];
    try {
      for (let n = 1; n <= 3; n++) {
        bar2.innerHTML = `<b>Punkt ${n} von 3:</b> im Plan einen markanten Punkt antippen (z. B. Kreuzung, Gebäudeecke) – vorher zoomen. <button class="btn small" data-c="x">Abbrechen</button>`;
        const uv = await Promise.race([pickPlan(), new Promise((_, rej) => bar2.querySelector("[data-c=x]").onclick = () => rej(new Error("abgebrochen")))]);
        mark2(uv[0], uv[1], n);
        bar2.innerHTML = `<b>Punkt ${n} von 3:</b> jetzt denselben Punkt auf der Karte antippen.`;
        const ll = await pickMap(n, pts.map((x) => x.ll));
        if (!ll) throw new Error("abgebrochen");
        pts.push({ uv, ll });
      }
      const g = solveGeo({ page, pts });
      if (!g) throw new Error("Die drei Punkte liegen auf einer Linie – bitte weiter auseinanderliegende Punkte wählen");
      p.geo = { page, pts };
      await savePlanShared(p, "meta");
      toast("Plan eingemessen – bei Gas-Einsätzen zeigt die App jetzt den Einsatzort im Plan", 4500);
      bar2.remove();
      v.remove();
      openViewer(p.id, page);
    } catch (err) {
      bar2.remove();
      pickCb = null;
      if (err.message !== "abgebrochen") toast(err.message, 5e3);
      show2();
    }
  }
  v.addEventListener("click", async (e) => {
    var _a4, _b3, _c, _d, _e, _f;
    const a = (_a4 = e.target.closest("[data-a]")) == null ? void 0 : _a4.dataset.a;
    const pg = (_b3 = e.target.closest(".pv-tabs [data-pg]")) == null ? void 0 : _b3.dataset.pg;
    if (pg) {
      page = +pg;
      show2();
      return;
    }
    if (a === "close") v.remove();
    if (a === "geo") calibrate2();
    if (a === "focus") {
      opt.focus = focusPos();
      if (p.geo && page !== p.geo.page) page = p.geo.page;
      show2();
    }
    if (a === "prev" && page > 1) {
      page--;
      show2();
    }
    if (a === "next" && page < p.pages) {
      page++;
      show2();
    }
    if (a === "floor") {
      const t = ((_c = p.titles) == null ? void 0 : _c[page - 1]) || "", pg2 = /Geschoss|Übersicht|Sonder|Seite/.test(t) ? page : p.overview || page;
      toast("Plan wird vorbereitet…");
      try {
        const doc = await openDoc(p), pdfPage = await doc.getPage(pg2), vp = pdfPage.getViewport({ scale: 1 });
        const txt2 = (await pdfPage.getTextContent()).items.map((i3) => i3.str).join(" ");
        const m = txt2.match(/(?:M|Maßstab|Massstab)\.?\s*1\s*:\s*(\d{2,4})/i) || txt2.match(/\b1\s*:\s*(50|100|200|250|500|1000)\b/);
        const c = await renderPage(p, pg2, 2e3);
        const floorName = ((_e = (((_d = p.titles) == null ? void 0 : _d[pg2 - 1]) || "").match(/Geschossplan (.+)/)) == null ? void 0 : _e[1]) || "";
        window.dispatchEvent(new CustomEvent("lk:floorbg", { detail: {
          src: c.toDataURL("image/jpeg", 0.72),
          wPt: vp.width,
          hPt: vp.height,
          name: `${p.name} – ${((_f = p.titles) == null ? void 0 : _f[pg2 - 1]) || "Seite " + pg2}`,
          plan: p.id,
          page: pg2,
          scale: m ? +m[1] : null,
          floorName
        } }));
        v.remove();
      } catch (err) {
        toast("Seite konnte nicht übernommen werden: " + err.message, 4e3);
      }
    }
  });
  window.addEventListener("resize", fit2, { once: true });
  show2();
}
function gasPlanFor(e = S.e) {
  const t = e ? alarmText(e) : "";
  if (!t) return null;
  return plans().find((p) => isGas(p) && gasTriggers(p).some((k) => t.includes(k))) || null;
}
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
function geoOf(p) {
  const key2 = p.id + JSON.stringify(p.geo);
  if (!geoCache.has(key2)) geoCache.set(key2, solveGeo(p.geo));
  return geoCache.get(key2);
}
async function gasOverlay(p) {
  const key2 = p.id + ":" + (p.fv || p.u) + ":" + JSON.stringify(p.geo);
  if (ovCache.has(key2)) return ovCache.get(key2);
  const g = geoOf(p);
  if (!g) return null;
  const pg = await renderPage(p, p.geo.page, 4096), W = pg.width, H2 = pg.height;
  const C = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([u, v]) => g.toXY(u, v));
  const xmin = Math.min(...C.map((q) => q[0])), xmax = Math.max(...C.map((q) => q[0])), ymin = Math.min(...C.map((q) => q[1])), ymax = Math.max(...C.map((q) => q[1]));
  const sc = 4096 / Math.max(xmax - xmin, ymax - ymin), out = document.createElement("canvas");
  out.width = Math.max(1, Math.round((xmax - xmin) * sc));
  out.height = Math.max(1, Math.round((ymax - ymin) * sc));
  const { a, b, c, d, e, f, dd } = g.m, i11 = e / dd, i12 = -b / dd, i21 = -d / dd, i22 = a / dd;
  const ctx3 = out.getContext("2d");
  ctx3.setTransform(sc * i11 / W, -sc * i21 / W, sc * i12 / H2, -sc * i22 / H2, sc * (-i11 * c - i12 * f - xmin), sc * (ymax + i21 * c + i22 * f));
  ctx3.drawImage(pg, 0, 0);
  const blob = await new Promise((r) => out.toBlob(r, "image/png"));
  const res = { url: URL.createObjectURL(blob), bounds: [g.toLL([xmin, ymin]), g.toLL([xmax, ymax])] };
  ovCache.set(key2, res);
  return res;
}
async function pickMap(n, prev2) {
  const { BASES: BASES2 } = await Promise.resolve().then(() => (init_mapmode(), mapmode_exports));
  return new Promise((res) => {
    var _a3;
    const body = document.createElement("div");
    body.innerHTML = `<div class="hint">Punkt ${n}: denselben Punkt wie im Plan auf der Karte antippen (Zoomen mit zwei Fingern), dann „Übernehmen“.</div><div class="pick-map"></div>`;
    let ll = null, mk = null, done = false;
    const sh = sheet({ title: `Passpunkt ${n} auf der Karte`, body, wide: true, buttons: [
      { label: "Abbrechen", onClick: () => {
        done = true;
        res(null);
      } },
      { label: "Übernehmen", cls: "primary", onClick: () => {
        if (!ll) {
          toast("Bitte zuerst auf der Karte tippen");
          return false;
        }
        done = true;
        res(ll);
      } }
    ] });
    sh.onClose = () => {
      if (!done) res(null);
    };
    const el2 = body.querySelector(".pick-map");
    const start = prev2[prev2.length - 1] || focusPos() || ((_a3 = prefs.homeWx) == null ? void 0 : _a3.ll) || [48.3437, 12.1288];
    const m = L.map(el2, { zoomControl: true, attributionControl: false }).setView(start, prev2.length ? 17 : 16);
    for (const d of BASES2.hybrid.layers) L.tileLayer(d.url, { maxNativeZoom: d.maxNativeZoom, maxZoom: 21 }).addTo(m);
    prev2.forEach((q, i2) => L.circleMarker(q, { radius: 7, color: "#1565c0", fillOpacity: 0.8 }).bindTooltip(String(i2 + 1), { permanent: true }).addTo(m));
    m.on("click", (ev) => {
      ll = [+ev.latlng.lat.toFixed(7), +ev.latlng.lng.toFixed(7)];
      if (mk) mk.setLatLng(ll);
      else mk = L.marker(ll).addTo(m);
    });
    setTimeout(() => m.invalidateSize(), 250);
  });
}
function autoGas() {
  var _a3;
  const e = S.e;
  if (!e || S.view || e.closed) return;
  const p = gasPlanFor(e);
  if (!p) return;
  const k = e.id + ":" + p.id;
  if (k === lastAuto || (prefs.gasShown || []).includes(k)) return;
  lastAuto = k;
  prefs.gasShown = [...(prefs.gasShown || []).slice(-40), k];
  savePrefs();
  if (!$("#planViewer")) openViewer(p.id, ((_a3 = p.geo) == null ? void 0 : _a3.page) || 1, { focus: focusPos(e) });
}
function setGasLayer(on, op) {
  var _a3, _b2;
  gasOn = on;
  if (op != null) {
    prefs.gasOp = op;
    savePrefs();
  }
  window.dispatchEvent(new CustomEvent("lk:gaslayer", { detail: { on: gasOn, op: (_a3 = prefs.gasOp) != null ? _a3 : 0.7, plan: ((_b2 = gasPlanFor()) == null ? void 0 : _b2.id) || null } }));
}
function gasCardHTML(e = S.e) {
  const p = gasPlanFor(e);
  if (!p) return "";
  const st2 = gasLayerState();
  return `<div class="obj-card gas-card"><div class="oc-head"><span class="fwp gas">GAS</span><b>${esc(p.name)}</b></div>
    <div class="oc-foot"><button class="btn small" data-a="gasopen">Plan öffnen</button>${p.geo ? `<button class="btn small ${st2.on ? "primary" : ""}" data-a="gaslayer">${st2.on ? "Ebene aus" : "Auf Karte"}</button>
      ${st2.on ? `<input type="range" min="0.2" max="1" step="0.1" value="${st2.op}" data-a="gasop" aria-label="Deckkraft">` : ""}` : "<small>noch nicht eingemessen</small>"}</div></div>`;
}
function objPlan(e = S.e) {
  return (e == null ? void 0 : e.objPlan) && plans().find((p) => p.id === e.objPlan) || addrPlan(e) || nearPlans(e)[0] || null;
}
function addrPlan(e = S.e) {
  var _a3;
  const keys = [(_a3 = e == null ? void 0 : e.alarm) == null ? void 0 : _a3.strasse, e == null ? void 0 : e.ort].map(streetKey).filter(Boolean);
  if (!keys.length) return null;
  return plans().find((p) => !isGas(p) && keys.includes(streetKey(p.adresse))) || null;
}
function objCardHTML(e = S.e) {
  return objCardInner(e) + gasCardHTML(e);
}
function objCardInner(e) {
  const p = objPlan(e);
  if (!p) return "";
  const key2 = e.id + ":" + p.id;
  if (hiddenCards.has(key2)) return `<button class="plan-hint" data-a="show"><span class="fwp">FwP</span><span>Objektinfo: <b>${esc(p.name)}</b></span></button>`;
  const i2 = p.info || {}, small = prefs.objCardSmall;
  const rows = [["Adresse", p.adresse], ["BMA", i2.bma], ["FSD", i2.fsd], ["Zufahrt", i2.zufahrt], ["Kontakt", i2.kontakt], ["Hinweis", i2.notiz]].filter((x) => x[1]);
  const others = nearPlans(e).filter((x) => x.id !== p.id);
  return `<div class="obj-card ${small ? "small" : ""}">
    <div class="oc-head" data-drag><span class="fwp">FwP</span><b>${esc(p.name)}</b>
      <button class="oc-btn" data-a="small" aria-label="${small ? "Aufklappen" : "Zuklappen"}">${small ? "▾" : "▴"}</button><button class="oc-btn" data-a="hide" aria-label="Ausblenden">✕</button></div>
    ${small ? "" : `<dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join("")}</dl>
    <div class="oc-foot"><button class="btn small" data-a="open">Plan öffnen</button>${others.length ? `<select class="input oc-sel" data-a="pick"><option value="">Anderes Objekt…</option>${others.map((o) => `<option value="${o.id}">${esc(o.name)}</option>`).join("")}</select>` : ""}</div>`}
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
    var _a3, _b2, _c;
    const a0 = (_a3 = e.target.closest("[data-a]")) == null ? void 0 : _a3.dataset.a;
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
var DB, ST, NEAR_M, dbp, cache2, changed, plans, BUCKET, LOCAL_ONLY, unitId, cloudOn, rights, canEdit, canAdd, planSyncInfo, path, metaOf, syncing, syncErr, again, planErr, errText, who, shareKey, shareT, pdfjs, docs, PAGE_KINDS, FLOOR_RX, UML, cleanText, libSheet, STALE_MS, planStale, isGas, GAS_PX, focusPos, alarmText, gasTriggers, M_LAT, mLng, geoCache, ovCache, lastAuto, gasOn, gasLayerState, normStr, streetKey, hiddenCards;
var init_plaene = __esm({
  "js/plaene.js"() {
    init_state();
    init_util();
    init_gestures();
    init_sync();
    init_e2e();
    DB = "lagekarte-plaene";
    ST = "plans";
    NEAR_M = 300;
    dbp = null;
    cache2 = null;
    changed = () => window.dispatchEvent(new CustomEvent("lk:plans"));
    plans = () => cache2 || [];
    loadPlans();
    BUCKET = "lk-plans";
    LOCAL_ONLY = ["file", "cloud", "unit", "pending", "u", "synced"];
    unitId = () => {
      var _a3;
      return ((_a3 = prefs.unit) == null ? void 0 : _a3.id) || null;
    };
    cloudOn = () => {
      var _a3;
      return !!(unitId() && configured() && ((_a3 = prefs.unit) == null ? void 0 : _a3.ek));
    };
    rights = () => {
      var _a3;
      return ((_a3 = prefs.planRights) == null ? void 0 : _a3.unit) === unitId() && prefs.planRights || { edit: false, all: false };
    };
    canEdit = () => !cloudOn() || !!rights().edit;
    canAdd = () => !cloudOn() || !!rights().edit || !!rights().add;
    planSyncInfo = () => {
      var _a3;
      return { on: cloudOn(), ...rights(), at: ((_a3 = prefs.planSyncAt) == null ? void 0 : _a3.unit) === unitId() ? prefs.planSyncAt.t : 0, busy: !!syncing, err: syncErr };
    };
    path = (id) => `${unitId()}/${id}`;
    metaOf = (p) => {
      const m = {};
      for (const k in p) if (!LOCAL_ONLY.includes(k)) m[k] = p[k];
      return m;
    };
    syncing = null;
    syncErr = "";
    again = false;
    planErr = {};
    errText = (err) => !err ? "Unbekannter Fehler (keine Meldung vom Gerät)" : typeof err === "string" ? err : String(err.message || "").trim() ? (err.name && err.name !== "Error" && !String(err.message).includes(err.name) ? err.name + ": " : "") + err.message : err.name ? err.name : "Unbekannter Fehler";
    who = () => {
      var _a3;
      return ((_a3 = prefs.unit) == null ? void 0 : _a3.accName) || prefs.devName || "";
    };
    window.addEventListener("lk:unitok", () => syncPlans());
    window.addEventListener("online", () => syncPlans());
    window.addEventListener("lk:unitlost", async () => {
      const list = plans().filter((p) => p.cloud || p.pending);
      for (const p of list) await dropLocal(p.id);
      if (list.length) await loadPlans();
    });
    window.addEventListener("lk:unit", async () => {
      var _a3;
      if (((_a3 = prefs.unitActive) == null ? void 0 : _a3.a) || rights().all) return;
      const list = plans().filter((p) => p.cloud);
      for (const p of list) await dropLocal(p.id);
      if (list.length) await loadPlans();
      syncPlans();
    });
    shareKey = "";
    shareT = null;
    onChange(shareSoon);
    window.addEventListener("lk:plans", shareSoon);
    window.addEventListener("lk:unit", shareSoon);
    pdfjs = null;
    docs = /* @__PURE__ */ new Map();
    PAGE_KINDS = [
      [/objektinformation|allgemeine gebäudedaten/i, "Objektinformation"],
      [/planersteller|tragende bauteile/i, "Objektinformation 2"],
      [/übersichtsplan/i, "Übersichtsplan"],
      [/geschossplan/i, "Geschossplan"],
      [/wasserplan/i, "Wasserplan"],
      [/umgebungsplan/i, "Umgebungsplan"],
      [/sonderplan|detailplan/i, "Sonderplan"]
    ];
    FLOOR_RX = /(kellergeschoss|untergeschoss|erdgeschoss|obergeschoss|dachgeschoss|\b[0-9]\.\s?OG\b|\bEG\b|\bKG\b|\bUG\b|\bDG\b)/i;
    UML = { a: "ä", o: "ö", u: "ü", A: "Ä", O: "Ö", U: "Ü" };
    cleanText = (s) => String(s || "").normalize("NFC").replace(/([aouAOU])\s?[\u00A8\u0308]/g, (_, v) => UML[v]).replace(/[\u00A8]\s?([aouAOU])/g, (_, v) => UML[v]).replace(/\u00DF\s+(?=e\b|en\b)/g, "ß").replace(/[\u00A0\s]+/g, " ").replace(/^[\s:;,.\-–]+/, "").replace(/\s*,\s*:\s*/g, ", ").trim();
    libSheet = null;
    STALE_MS = 7 * 864e5;
    planStale = () => {
      const i2 = planSyncInfo();
      return i2.on && plans().some((p) => p.cloud) && (!i2.at || Date.now() - i2.at > STALE_MS);
    };
    isGas = (p) => (p == null ? void 0 : p.typ) === "gas";
    GAS_PX = 4600;
    focusPos = (e = S.e) => (e == null ? void 0 : e.ziel) || einsatzPos(e);
    alarmText = (e) => {
      var _a3, _b2;
      return [e == null ? void 0 : e.title, e == null ? void 0 : e.stichwort, (_a3 = e == null ? void 0 : e.alarm) == null ? void 0 : _a3.stichwort, (_b2 = e == null ? void 0 : e.alarm) == null ? void 0 : _b2.schlagwort].filter(Boolean).join(" ").toLowerCase();
    };
    gasTriggers = (p) => {
      var _a3;
      return String((_a3 = p == null ? void 0 : p.trig) != null ? _a3 : "Gas").split(/[,;\n]+/).map((x) => x.trim().toLowerCase()).filter(Boolean);
    };
    M_LAT = 110540;
    mLng = (lat) => Math.cos(lat * Math.PI / 180) * 111320;
    geoCache = /* @__PURE__ */ new Map();
    ovCache = /* @__PURE__ */ new Map();
    lastAuto = "";
    setInterval(autoGas, 3e3);
    gasOn = false;
    gasLayerState = () => {
      var _a3;
      return { on: gasOn, op: (_a3 = prefs.gasOp) != null ? _a3 : 0.7 };
    };
    normStr = (s) => String(s || "").normalize("NFC").toLowerCase().replace(/ß/g, "ss").replace(/strasse\b|str\.?(?=\s|\d|$)/g, "str").replace(/[^a-z0-9äöü]+/g, "");
    streetKey = (a) => {
      const m = String(a || "").split(",")[0].match(/^(.*?\D)\s*(\d+\s*[a-z]?)\b/i);
      return m ? normStr(m[1]) + "|" + normStr(m[2]) : "";
    };
    hiddenCards = /* @__PURE__ */ new Set();
  }
});

// js/icons.js
var i, ICON;
var init_icons = __esm({
  "js/icons.js"() {
    i = (d, extra = "") => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${extra}>${d}</svg>`;
    ICON = {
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
      ruler: i('<path d="M3 17 17 3l4 4L7 21Z"/><path d="m7 13 2 2M10 10l2 2M13 7l2 2"/>'),
      ghost: i('<rect x="3" y="3" width="13" height="13" stroke-dasharray="2 2"/><rect x="8" y="8" width="13" height="13"/>'),
      rec: i('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2"/><path d="M9 2h6"/>'),
      play: i('<path d="M7 4v16l13-8Z" fill="currentColor"/>'),
      pause: i('<path d="M7 4h4v16H7zM14 4h4v16h-4z" fill="currentColor"/>'),
      plus: i('<path d="M12 5v14M5 12h14"/>'),
      trash: i('<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>'),
      copy: i('<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>')
    };
  }
});

// js/hydranten.js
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
function load2() {
  if (db3) return db3;
  try {
    db3 = JSON.parse(localStorage.getItem(KEY)) || { cells: {} };
  } catch (e) {
    db3 = { cells: {} };
  }
  return db3;
}
function save() {
  const d = load2(), keys = Object.keys(d.cells);
  if (keys.length > 400) keys.sort((a, b) => d.cells[a].t - d.cells[b].t).slice(0, keys.length - 400).forEach((k) => delete d.cells[k]);
  try {
    localStorage.setItem(KEY, JSON.stringify(d));
  } catch (e) {
  }
}
function cellsOf(s, w, n, e) {
  const out = [];
  for (let i2 = Math.floor(s / CELL); i2 <= Math.floor(n / CELL); i2++) for (let j = Math.floor(w / CELL); j <= Math.floor(e / CELL); j++) out.push([i2, j]);
  return out;
}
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
  var _a3;
  const d = load2(), out = [], seen = /* @__PURE__ */ new Set();
  const add = (h) => {
    if (!seen.has(h[0]) && h[1] >= b.s && h[1] <= b.n && h[2] >= b.w && h[2] <= b.e) {
      seen.add(h[0]);
      out.push(h);
    }
  };
  for (const [i2, j] of cellsOf(b.s, b.w, b.n, b.e)) (((_a3 = d.cells[ck(i2, j)]) == null ? void 0 : _a3.h) || []).forEach(add);
  for (const v of Object.values(d.near || {})) v.h.forEach(add);
  return out;
}
var KEY, CELL, MAX_AGE, APIS, SEL, db3, ck, KIND, busy3, NEAR_R, NEAR_GRID, nearBusy, KIND_NAME;
var init_hydranten = __esm({
  "js/hydranten.js"() {
    KEY = "lk:hyd2";
    CELL = 0.02;
    MAX_AGE = 30 * 864e5;
    APIS = ["https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter"];
    SEL = (f) => `(node["emergency"~"^(fire_hydrant|suction_point|water_tank|fire_water_pond)$"]${f};node["highway"="emergency_access_point"]${f};);`;
    try {
      localStorage.removeItem("lk:hyd");
    } catch (e) {
    }
    db3 = null;
    ck = (i2, j) => `${i2},${j}`;
    KIND = (t) => t.highway === "emergency_access_point" ? "rtp" : t.emergency === "fire_hydrant" ? { underground: "uh", pillar: "ueh", wall: "wh", pipe: "rohr" }[t["fire_hydrant:type"]] || "h" : t.emergency === "suction_point" ? "saug" : t.emergency === "water_tank" ? "tank" : t.emergency === "fire_water_pond" ? "teich" : "h";
    busy3 = false;
    NEAR_R = 350;
    NEAR_GRID = 2e-3;
    nearBusy = /* @__PURE__ */ new Set();
    KIND_NAME = { uh: "Unterflurhydrant", ueh: "Überflurhydrant", wh: "Wandhydrant", rohr: "Steigrohr/Saugrohr", h: "Hydrant", saug: "Saugstelle", tank: "Löschwasserbehälter", teich: "Löschteich", rtp: "Rettungstreffpunkt" };
  }
});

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
  const C = [];
  let ci = 0;
  for (let i2 = 0; i2 < N; i2++) if (dist2[i2] > dist2[ci]) ci = i2;
  C.push([F3[ci * 3], F3[ci * 3 + 1], F3[ci * 3 + 2]]);
  for (let k = 1; k < K; k++) {
    const j = idx[Math.floor(k / K * idx.length)];
    C.push([F3[j * 3], F3[j * 3 + 1], F3[j * 3 + 2]]);
  }
  const lab = new Int8Array(N).fill(-1);
  for (let it = 0; it < 10; it++) {
    const S2 = C.map(() => [0, 0, 0, 0]);
    for (const i2 of idx) {
      let bk = 0, bd = Infinity;
      for (let k = 0; k < K; k++) {
        const d = (F3[i2 * 3] - C[k][0]) ** 2 + (F3[i2 * 3 + 1] - C[k][1]) ** 2 + (F3[i2 * 3 + 2] - C[k][2]) ** 2;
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
    for (let k = 0; k < K; k++) if (S2[k][3]) C[k] = [S2[k][0] / S2[k][3], S2[k][1] / S2[k][3], S2[k][2] / S2[k][3]];
  }
  for (let i2 = 0; i2 < N; i2++) {
    if (!inside[i2]) continue;
    let bk = 0, bd = Infinity;
    for (let k = 0; k < K; k++) {
      const d = (F3[i2 * 3] - C[k][0]) ** 2 + (F3[i2 * 3 + 1] - C[k][1]) ** 2 + (F3[i2 * 3 + 2] - C[k][2]) ** 2;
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
    const d = Math.hypot(C[k][1] - C[roof][1], C[k][2] - C[roof][2]);
    if (d < 18 && core[k] > rim[k] * 1.5 || core[k] / coreTot > 0.12 && core[k] > rim[k] * 1.2) use[k] = 1;
  }
  const far = (i2, c) => (F3[i2 * 3] - c[0]) ** 2 + (F3[i2 * 3 + 1] - c[1]) ** 2 + (F3[i2 * 3 + 2] - c[2]) ** 2 > 32 * 32;
  for (let k = 0; k < K; k++) if (k !== roof && C[k][0] < 70 && !(C[roof][0] < 95 && C[roof][0] - C[k][0] < 30) && !sameHue(C[k], C[roof])) use[k] = 0;
  for (let i2 = 0; i2 < N; i2++) B[i2] = lab[i2] >= 0 && use[lab[i2]] && !far(i2, C[lab[i2]]) ? 1 : 0;
  let pv = new Uint8Array(N);
  for (let i2 = 0; i2 < N; i2++) if (inside[i2] && (isPV(F3, i2) || F3[i2 * 3] < 70 && Math.abs(F3[i2 * 3 + 1]) < 12 && F3[i2 * 3 + 2] < 8 && F3[i2 * 3 + 2] > -14 && tex[i2] > 14)) pv[i2] = 1;
  pv = dilate(erode(pv, w, h, 2), w, h, 2);
  if (!isPVc(C[roof])) {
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
  refineEdge(M, F1, inside, w, h, pv, C.filter((c, k) => !use[k] && !isPVc(c)));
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
function refineEdge(M, F3, inside, w, h, pv, extraBg = []) {
  const N = w * h, inner = erode(M, w, h, 4), outer = dilate(M, w, h, 4);
  const mi = [0, 0, 0, 0], mo = [0, 0, 0, 0];
  for (let i2 = 0; i2 < N; i2++) {
    const t = inner[i2] ? mi : !outer[i2] && inside[i2] ? mo : null;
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
  const R2 = new Uint8Array(N);
  for (let i2 = 0; i2 < N; i2++) {
    if (inner[i2]) {
      R2[i2] = 1;
      continue;
    }
    if (!outer[i2] || !inside[i2]) continue;
    const dr = d2(i2, ci), db5 = Math.min(...bgs.map((c) => d2(i2, c)));
    R2[i2] = dr < db5 || pv && pv[i2] ? 1 : 0;
  }
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i2 = y * w + x;
    if (inner[i2] || !outer[i2]) {
      M[i2] = R2[i2];
      continue;
    }
    let s = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s += R2[i2 + dy * w + dx];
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
function trace(M, w, h) {
  let s = -1;
  for (let i2 = 0; i2 < M.length; i2++) if (M[i2]) {
    s = i2;
    break;
  }
  if (s < 0) return null;
  const dirs = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  const at2 = (x2, y2) => x2 >= 0 && y2 >= 0 && x2 < w && y2 < h && M[y2 * w + x2];
  let x = s % w, y = s / w | 0, d = 7;
  const sx = x, sy = y, pts = [];
  for (let n = 0; n < 2e5; n++) {
    pts.push([x + 0.5, y + 0.5]);
    let found = false;
    for (let k = 0; k < 8; k++) {
      const dd = (d + 6 + k) % 8, nx = x + dirs[dd][0], ny = y + dirs[dd][1];
      if (at2(nx, ny)) {
        x = nx;
        y = ny;
        d = dd;
        found = true;
        break;
      }
    }
    if (!found || x === sx && y === sy && pts.length > 2) break;
  }
  return pts;
}
var isPVc, isPV, dilate, erode;
var init_detect = __esm({
  "js/detect.js"() {
    isPVc = (c) => c[0] < 95 && c[2] < -14;
    isPV = (F3, i2) => F3[i2 * 3] < 95 && F3[i2 * 3 + 2] < -14;
    dilate = (B, w, h, r) => morph(B, w, h, r, true);
    erode = (B, w, h, r) => morph(B, w, h, r, false);
  }
});

// js/planrooms.js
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
function trace2(M, W, H2, s) {
  const inM = (x2, y2) => x2 >= 0 && y2 >= 0 && x2 < W && y2 < H2 && M[y2 * W + x2];
  const sx = s % W, sy = s / W | 0, pts = [[sx, sy]];
  let x = sx, y = sy, b = 4;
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
    if (x === sx && y === sy) break;
    pts.push([x, y]);
  }
  return pts;
}
async function detectRoom(bg, wx, wy) {
  const R2 = await raster(bg), { W, H: H2 } = R2;
  const pxm = W / bg.w;
  const px = Math.round((wx - bg.x) * pxm), py = Math.round((wy - bg.y) * H2 / bg.h);
  if (px < 0 || py < 0 || px >= W || py >= H2) return { error: "Außerhalb des Plans" };
  const r = Math.max(1, Math.min(6, Math.round(0.18 * pxm)));
  let bar2 = R2.grown.get(r);
  if (!bar2) {
    bar2 = dilate2(R2.dark, W, H2, r);
    R2.grown.set(r, bar2);
  }
  let s = py * W + px;
  if (bar2[s]) {
    s = -1;
    for (let k = 1; k < 4 * r && s < 0; k++) for (const [dx, dy] of D8) {
      const x = px + dx * k, y = py + dy * k;
      if (x >= 0 && y >= 0 && x < W && y < H2 && !bar2[y * W + x]) {
        s = y * W + x;
        break;
      }
    }
    if (s < 0) return { error: "Bitte in den Raum tippen, nicht auf eine Linie" };
  }
  const seen = new Uint8Array(W * H2), q = new Int32Array(W * H2);
  let qh = 0, qt = 0, n = 0;
  const limit = W * H2 * 0.25;
  seen[s] = 1;
  q[qt++] = s;
  while (qh < qt) {
    const i2 = q[qh++], x = i2 % W;
    n++;
    if (x === 0 || x === W - 1 || i2 < W || i2 >= W * (H2 - 1) || n > limit) return { error: "Raum ist nicht geschlossen (Linien im Plan haben Lücken) – Rechteck über den Raum ziehen" };
    for (const j of [i2 - 1, i2 + 1, i2 - W, i2 + W]) if (!bar2[j] && !seen[j]) {
      seen[j] = 1;
      q[qt++] = j;
    }
  }
  if (n / (pxm * pxm) < 0.5) return { error: "Fläche zu klein – bitte weiter in die Raummitte tippen" };
  const M = dilate2(seen, W, H2, r);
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
var cache3, D8;
var init_planrooms = __esm({
  "js/planrooms.js"() {
    init_util();
    cache3 = /* @__PURE__ */ new Map();
    D8 = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  }
});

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
function listRooms(e, areaFn) {
  var _a3, _b2;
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
      search: ((_a3 = it.search) == null ? void 0 : _a3.n) || 0,
      searchTimes: ((_b2 = it.search) == null ? void 0 : _b2.t) || []
    });
  }
  return out.sort((a, b) => a.level - b.level || String(a.nr).localeCompare(String(b.nr), "de", { numeric: true }));
}
function resolveRoomVars(text, e, areaFn) {
  const rooms = listRooms(e, areaFn);
  return String(text).replace(/\{raum:([^}]+)\}/g, (all, ref) => {
    const m = ref.match(/^(.*?)(?:\.(name|nr|geschoss|flaeche|label|status))?$/);
    const key2 = m[1], field = m[2] || "label";
    const r = rooms.find((x) => x.nr === key2 || x.id === key2) || rooms.find((x) => x.name.toLowerCase() === key2.toLowerCase());
    if (!r) return all;
    return { name: r.name, nr: r.nr, geschoss: r.floor, flaeche: r.area != null ? r.area.toFixed(1).replace(".", ",") + " m²" : "", label: r.label, status: ["nicht durchsucht", "1× durchsucht", "2× durchsucht"][r.search] }[field];
  });
}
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
function polyRegion(it) {
  const P = it.poly;
  let a = 0;
  for (let i2 = 0, j = P.length - 1; i2 < P.length; j = i2++) a += (P[j][0] + P[i2][0]) * (P[j][1] - P[i2][1]);
  return { area: Math.abs(a / 2), seen: null, path: "M" + P.map((q) => `${+q[0].toFixed(2)} ${+q[1].toFixed(2)}`).join("L") + "Z" };
}
function roomRegion(fl, it) {
  var _a3;
  if (((_a3 = it.poly) == null ? void 0 : _a3.length) > 2) return polyRegion(it);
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
      const seen = new Uint8Array(g.W * g.H), q = [s];
      seen[s] = 1;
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
          else if (!seen[j]) {
            seen[j] = 1;
            q.push(j);
          }
        }
        if (wallNb) edge++;
      }
      if (!leak) {
        const area2 = n * RES * RES + edge * RES * (g.r * RES - g.wallW / 2 + RES / 2);
        const d = Math.max(1, g.r - 1), M = new Uint8Array(g.W * g.H);
        for (let i2 = 0; i2 < seen.length; i2++) if (seen[i2]) {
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
        res = { area: area2, seen, path: path2 };
      }
    }
  }
  g.areas.set(k, res);
  return res;
}
function roomAt(fl, x, y) {
  var _a3;
  for (const it of fl.items) if (it.type === "room" && ((_a3 = it.poly) == null ? void 0 : _a3.length) > 2 && inPoly(x, y, it.poly)) return it;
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
var roomLabel, RES, EXTRA, cache4, cell, inPoly, roomArea, SEARCH;
var init_rooms = __esm({
  "js/rooms.js"() {
    roomLabel = (r) => [r.nr, r.name].filter(Boolean).join(" ");
    RES = 0.1;
    EXTRA = 0.15;
    cache4 = /* @__PURE__ */ new WeakMap();
    cell = (g, x, y) => {
      const cx = Math.round((x - g.x0) / RES), cy = Math.round((y - g.y0) / RES);
      return cx >= 0 && cy >= 0 && cx < g.W && cy < g.H ? cy * g.W + cx : -1;
    };
    inPoly = (x, y, P) => {
      let c = false;
      for (let i2 = 0, j = P.length - 1; i2 < P.length; j = i2++) {
        const [xi, yi] = P[i2], [xj, yj] = P[j];
        if (yi > y !== yj > y && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
      }
      return c;
    };
    roomArea = (fl, it) => {
      var _a3, _b2;
      return (_b2 = (_a3 = roomRegion(fl, it)) == null ? void 0 : _a3.area) != null ? _b2 : null;
    };
    SEARCH = [
      { n: 0, name: "nicht durchsucht", short: "offen", fill: "#c8102e", op: 0.1, mark: "" },
      { n: 1, name: "1× durchsucht", short: "1×", fill: "#f59e0b", op: 0.22, mark: "/" },
      { n: 2, name: "2× durchsucht", short: "2×", fill: "#16a34a", op: 0.22, mark: "X" }
    ];
  }
});

// js/floormode.js
function openFloor() {
  if (!inited) init2();
  if (!S.e.floors.length) S.e.floors.push(blankFloor("EG"));
  if (!FL().some((f) => f.id === floorId)) floorId = (FL().find((f) => f.name === "EG") || FL()[0]).id;
  setTool(F2().walls.length ? "hand" : "wall");
  requestAnimationFrame(() => {
    fit();
    render();
  });
}
function init2() {
  inited = true;
  const tb = $("#floorTools");
  tb.innerHTML = TOOLS3.map((t) => `<button class="tool" data-tool="${t.id}" title="${t.label}">${ICON[t.icon]}<span>${t.label}</span></button>`).join("") + `<div class="tool-sep"></div>
      <button class="tool act" data-act="convert" title="Skizze in Grundriss umwandeln">${ICON.magic}<span>Umwandeln</span></button>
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
  var _a3;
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
  (_a3 = chip.querySelector(".chip-x")) == null ? void 0 : _a3.addEventListener("click", () => setTool("hand"));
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
  svg.innerHTML = `
    <defs>
      <pattern id="gMin" width="1" height="1" patternUnits="userSpaceOnUse"><path d="M1 0H0V1" fill="none" stroke="#dfe5ec" stroke-width="${1 / V2.s}"/></pattern>
      <pattern id="gMaj" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M5 0H0V5" fill="none" stroke="#c3ccd6" stroke-width="${1.4 / V2.s}"/></pattern>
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
    var _a3;
    return !((_a3 = r2.search) == null ? void 0 : _a3.n);
  }).length} offen</span> <span class="srch s1">${rms.filter((r2) => {
    var _a3;
    return ((_a3 = r2.search) == null ? void 0 : _a3.n) === 1;
  }).length} einmal</span> <span class="srch s2">${rms.filter((r2) => {
    var _a3;
    return ((_a3 = r2.search) == null ? void 0 : _a3.n) === 2;
  }).length} zweimal</span>` : ""}`;
  $$("#floorTools [data-act=dims]").forEach((b) => b.classList.toggle("on", prefs.dims));
  $$("#floorTools [data-act=ghost]").forEach((b) => b.classList.toggle("on", prefs.ghost));
  $("#floorTools [data-act=convert]").classList.toggle("pulse", fl.sketch.length > 0);
  $("#floorTools [data-act=convert]").disabled = !fl.sketch.length;
}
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
  const R2 = box.getBoundingClientRect(), n = fls.length;
  let best = 1, bs = 0;
  for (let c = 1; c <= n; c++) {
    const rows = Math.ceil(n / c), k = Math.min((R2.width - 8 * (c + 1)) / c / gw, (R2.height - 8 * (rows + 1)) / rows / gh);
    if (k > bs) {
      bs = k;
      best = c;
    }
  }
  box.style.gridTemplateColumns = `repeat(${best}, minmax(0, 1fr))`;
  box.innerHTML = fls.map((f0, i2) => {
    const f = f0;
    const b = bb[i2], w = b[2] - b[0] + pad * 2, h = b[3] - b[1] + pad * 2;
    const rms = f.items.filter((i3) => i3.type === "room"), done = rms.filter((r) => {
      var _a3;
      return (((_a3 = r.search) == null ? void 0 : _a3.n) || 0) > 0;
    }).length;
    return `<figure class="pf"><svg viewBox="${f3(b[0] - pad)} ${f3(b[1] - pad)} ${f3(w)} ${f3(h)}" preserveAspectRatio="xMidYMid meet">${floorSVG(f, { dims: false })}</svg>
      <figcaption><b>${esc(f.name)}</b>${rms.length ? `<span>${done}/${rms.length} durchsucht</span>` : ""}</figcaption></figure>`;
  }).join("");
  V2.s = s0;
  LABK = 1;
  const north = NORTH();
  $("#presFloorsN").innerHTML = north ? `<svg viewBox="-34 -40 68 74" width="40" height="44">${compassSVG(0, 0, 26)}</svg>` : "";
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
function wallsSVG(fl, { ghost = false, sel } = {}) {
  let out = "";
  const col = ghost ? "#3d7bd9" : "#1b1d21";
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
      out += `<line x1="${f3(p[0])}" y1="${f3(p[1])}" x2="${f3(q[0])}" y2="${f3(q[1])}" stroke="${isSel ? "#c8102e" : col}" stroke-width="${WALL}" stroke-linecap="butt"/>`;
    }
    for (const p of [w.a, w.b]) out += `<rect x="${-WALL / 2}" y="${-WALL / 2}" width="${WALL}" height="${WALL}" fill="${isSel ? "#c8102e" : col}" transform="translate(${f3(p[0])} ${f3(p[1])}) rotate(${f3(inf.deg)})"/>`;
    if (ghost) continue;
    for (const o of ops) out += openingSVG(w, inf, o, sel && sel.type === "opening" && sel.id === o.id);
  }
  return out;
}
function openingSVG(w, inf, o, isSel) {
  const s0 = clamp(o.pos - o.w / 2, 0, inf.L), s1 = clamp(o.pos + o.w / 2, 0, inf.L);
  const A2 = at(w, inf, s0), B = at(w, inf, s1);
  const col = isSel ? "#c8102e" : "#1b1d21";
  const n = inf.n.map((v) => v * (o.side || 1));
  const P = (p) => `${f3(p[0])} ${f3(p[1])}`;
  const h = WALL / 2;
  const jamb = (p) => `<line x1="${f3(p[0] - inf.n[0] * h)}" y1="${f3(p[1] - inf.n[1] * h)}" x2="${f3(p[0] + inf.n[0] * h)}" y2="${f3(p[1] + inf.n[1] * h)}" stroke="${col}" stroke-width="0.03"/>`;
  if (o.type === "window") {
    const c = [A2, B, B, A2].map((p, i2) => [p[0] + inf.n[0] * h * (i2 < 2 ? 1 : -1), p[1] + inf.n[1] * h * (i2 < 2 ? 1 : -1)]);
    return `<polygon points="${c.map(P).join(" ")}" fill="#fff" stroke="${col}" stroke-width="0.03"/>
      <line x1="${f3(A2[0])}" y1="${f3(A2[1])}" x2="${f3(B[0])}" y2="${f3(B[1])}" stroke="${isSel ? "#c8102e" : "#3d7bd9"}" stroke-width="0.05"/>`;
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
  var _a3;
  const selC = isSel ? 'stroke="#c8102e" stroke-width="0.06"' : "";
  if (it.type === "symbol") {
    const s = it.size || 1.2;
    return `<g>${isSel ? `<rect x="${it.x - s / 2 - 0.08}" y="${it.y - s / 2 - 0.08}" width="${s + 0.16}" height="${s + 0.16}" fill="none" ${selC}/>` : ""}
      <svg x="${it.x - s / 2}" y="${it.y - s / 2}" width="${s}" height="${s}" viewBox="0 0 64 64">${symbolInner(it.sym, { text: it.text })}</svg>
      ${it.label ? `<text x="${it.x}" y="${it.y + s / 2 + 0.32}" font-size="0.3" text-anchor="middle" class="halo" font-weight="700">${esc(it.label)}</text>` : ""}</g>`;
  }
  if (it.type === "text") {
    return `<text x="${it.x}" y="${it.y}" font-size="${it.size || 0.45}" text-anchor="middle" dominant-baseline="central" class="halo" font-weight="${it.bold === false ? 400 : 700}" fill="${isSel ? "#c8102e" : "#1b1d21"}">${esc(it.text)}</text>`;
  }
  if (it.type === "room") {
    const fs = (it.size || 0.45) * LABK, a = fl && prefs.dims ? roomArea(fl, it) : null, col = isSel ? "#c8102e" : "#1b1d21";
    const lines = [it.name ? [it.name, fs, 700] : null, [it.nr, fs * (it.name ? 0.72 : 1), it.name ? 600 : 700], a ? [a.toFixed(1).replace(".", ",") + " m²", fs * 0.62, 400] : null].filter(Boolean);
    const lh = lines.map((l) => l[1] * 1.2), tot = lh.reduce((s, v) => s + v, 0);
    let y = it.y - tot / 2;
    const sn = ((_a3 = it.search) == null ? void 0 : _a3.n) || 0, st2 = SEARCH[sn], bw = Math.max(String(it.name || "").length, String(it.nr || "").length) * fs * 0.3 + fs * 0.9;
    const badge2 = sn ? `<g transform="translate(${f3(it.x + bw)} ${f3(it.y - tot / 2 + lh[0] / 2)})"><circle r="${f3(fs * 0.62)}" fill="${st2.fill}"/><text font-size="${f3(fs * 0.85)}" font-weight="800" fill="#fff" text-anchor="middle" dominant-baseline="central">${st2.mark}</text></g>` : "";
    return `<g>${badge2}${lines.map((l, i2) => {
      const yy = y + lh[i2] / 2;
      y += lh[i2];
      return `<text x="${it.x}" y="${f3(yy)}" font-size="${f3(l[1])}" text-anchor="middle" dominant-baseline="central" class="halo" font-weight="${l[2]}" fill="${i2 === 0 || l[2] > 600 ? col : "#4b5563"}">${esc(l[0])}</text>`;
    }).join("")}</g>`;
  }
  if (it.type === "stairs") {
    const w = it.w || 1.2, l = it.l || 3, n = Math.max(2, Math.round(l / 0.28));
    let steps = "";
    for (let i2 = 1; i2 < n; i2++) {
      const y = -l / 2 + l / n * i2;
      steps += `<line x1="${-w / 2}" y1="${f3(y)}" x2="${w / 2}" y2="${f3(y)}" stroke-width="0.025"/>`;
    }
    return `<g transform="translate(${it.x} ${it.y}) rotate(${it.rot || 0})" stroke="${isSel ? "#c8102e" : "#1b1d21"}">
      <rect x="${-w / 2}" y="${-l / 2}" width="${w}" height="${l}" fill="#fff" stroke-width="0.05"/>${steps}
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
    const busy8 = (q) => fl.walls.some((x) => x !== w && segDist(q, x.a, x.b) < 0.45);
    for (const sh of [0, 1, -1, 2, -2]) {
      const q = [m[0] + inf.u[0] * sh * 0.9, m[1] + inf.u[1] * sh * 0.9];
      if (Math.abs(sh * 0.9) > inf.L / 2 - 0.4) continue;
      if (!busy8(q)) {
        m = q;
        break;
      }
    }
    out += `<text x="${f3(m[0])}" y="${f3(m[1])}" font-size="${fs}" text-anchor="middle" dominant-baseline="central" fill="#3d7bd9" class="halo" transform="rotate(${f3(deg)} ${f3(m[0])} ${f3(m[1])})">${inf.L.toFixed(2).replace(".", ",")} m</text>`;
  }
  return out;
}
function floorSVG(fl, { dims = false, sel } = {}) {
  var _a3;
  const sk = fl.sketch.map((s) => `<polyline points="${s.pts.map((p) => p.map(f3).join(",")).join(" ")}" fill="none" stroke="#7d8894" stroke-width="${Math.max(0.05, 2.2 / V2.s)}" stroke-linecap="round" stroke-linejoin="round"/>`).join("");
  const items2 = fl.items.filter((i2) => i2.type === "stairs").map((i2) => itemSVG(i2, (sel == null ? void 0 : sel.id) === i2.id)).join("");
  const items22 = fl.items.filter((i2) => i2.type !== "stairs").map((i2) => itemSVG(i2, (sel == null ? void 0 : sel.id) === i2.id, fl)).join("");
  const fills = fl.items.filter((i2) => i2.type === "room").map((i2) => {
    var _a4;
    const r = roomRegion(fl, i2), st2 = SEARCH[((_a4 = i2.search) == null ? void 0 : _a4.n) || 0];
    return r ? `<path d="${r.path}" fill="${st2.fill}" fill-opacity="${st2.op}"/>` : "";
  }).join("");
  const bg = BG(fl), bgs = bg ? `<image href="${bg.src}" x="${f3(bg.x)}" y="${f3(bg.y)}" width="${f3(bg.w)}" height="${f3(bg.h)}" opacity="${(_a3 = bg.op) != null ? _a3 : 0.7}" preserveAspectRatio="none"/>` : "";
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
        if (hit && hit.type !== "wall" && hit.type !== "sketch") drag2 = { kind: "move", hit, start: w, sel: hit, snap: false };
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
        $("#fPreview").innerHTML = tool === "room" ? '<rect fill="rgba(227,6,19,.12)" stroke="#c8102e" stroke-width="2" stroke-dasharray="6 4"/>' : '<line stroke="#3d7bd9" stroke-width="3" stroke-linecap="round"/>';
        return;
      }
      if (tool === "sketch" || tool === "wall") {
        preview = [p];
        $("#fPreview").innerHTML = `<polyline fill="none" stroke="${tool === "wall" ? "#1b1d21" : "#7d8894"}" stroke-width="${tool === "wall" ? 3 : 2.2}" stroke-linecap="round" stroke-linejoin="round"/>`;
      }
    },
    onStrokeMove(p) {
      var _a3;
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
        } else (_a3 = $("#fPreview polyline")) == null ? void 0 : _a3.setAttribute("points", preview.map((q) => q.join(",")).join(" "));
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
      var _a3, _b2, _c;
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
      if (tool === "stairs") return commit(() => F2().items.push({ id: uid(), type: "stairs", x: snapG(w[0]), y: snapG(w[1]), w: 1.2, l: 3, rot: 0 }));
      if (tool === "search") {
        const rm = roomAt(F2(), w[0], w[1]) || (((_b2 = (_a3 = hitTest(w)) == null ? void 0 : _a3.it) == null ? void 0 : _b2.type) === "room" ? hitTest(w).it : null);
        if (rm) return setSearch(rm, ((((_c = rm.search) == null ? void 0 : _c.n) || 0) + 1) % 3);
        if (!BG(F2())) return toast("Hier ist kein nummerierter Raum – zuerst mit „Raum“ anlegen");
        return planRoomAt(w, true).then((poly) => {
          if (!poly) return;
          const it = { id: uid(), type: "room", x: f3(w[0]), y: f3(w[1]), nr: nextRoomNr(S.e, F2()), name: "", size: roomSize(poly), poly };
          commit(() => F2().items.push(it));
          setSearch(F2().items.find((x) => x.id === it.id), 1);
        });
      }
      if (tool === "text") return promptDlg("Text", "", "z. B. Whg. Müller, Gasabsperrung").then((t) => {
        if (t) commit(() => F2().items.push({ id: uid(), type: "text", x: w[0], y: w[1], text: t, size: 0.45 }));
      });
      if (tool === "symbol" && placingSym) return commit(() => F2().items.push({ id: uid(), type: "symbol", sym: placingSym, x: w[0], y: w[1], size: 1.2, label: "" }));
    }
  });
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
function strokeToWalls(pts, existing, scale = V2.s, opt = {}) {
  var _a3, _b2;
  const total = pathLen(pts);
  if (total < 0.3) return [];
  const eps = (_a3 = opt.eps) != null ? _a3 : Math.max(0.18, 9 / scale, Math.min(total * 0.035, 0.45));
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
    const ang = opt.ortho ? opt.strict || Math.abs(raw - k90) < 22 * Math.PI / 180 ? k90 : raw : snapAngle(raw);
    segs.push({ a, b, L: L3, ang, mx: (a[0] + b[0]) / 2 * L3, my: (a[1] + b[1]) / 2 * L3 });
  }
  const minL = (_b2 = opt.minL) != null ? _b2 : Math.max(0.2, Math.min(total * 0.04, 0.7));
  if (segs.length > 1) segs = segs.filter((s) => s.L >= minL);
  const isAxis = (a) => Math.abs(Math.sin(2 * a)) < 1e-6;
  if (!opt.keepHooks) segs = segs.filter((sg, i2) => {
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
  if (opt.jog && closed) {
    for (let guard = 0; guard < 200 && lines.length > 4; guard++) {
      const n2 = lines.length;
      let pick = -1, minLen = opt.jog;
      for (let i2 = 0; i2 < n2; i2++) {
        const A3 = lines[(i2 - 1 + n2) % n2], B2 = lines[(i2 + 1) % n2];
        if (Math.abs(A3.d[0] * B2.d[1] - A3.d[1] * B2.d[0]) < 1e-6 && A3.d[0] * B2.d[0] + A3.d[1] * B2.d[1] > 0) {
          const off = Math.abs((B2.p[0] - A3.p[0]) * -A3.d[1] + (B2.p[1] - A3.p[1]) * A3.d[0]);
          const notch = off < opt.jog * 1.6 && lines[i2].L < opt.jog * 1.6 && Math.min(A3.L, B2.L) < opt.jog * 1.6;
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
          if (depth < opt.jog && wid < opt.jog * 3 && par(A0, C0) && par(A0, b) && a.d[0] * c.d[0] + a.d[1] * c.d[1] < 0) {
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
    if (!closed && (vi === 0 || vi === verts.length - 1) && !opt.snapEnds) return [snapG(v[0]), snapG(v[1])];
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
function raySeg(p, u, a, b) {
  const d = [b[0] - a[0], b[1] - a[1]], den = cross(u, d);
  if (Math.abs(den) < 1e-9) return null;
  const w = [a[0] - p[0], a[1] - p[1]];
  const s = cross(w, d) / den, t = cross(w, u) / den;
  return t >= -0.03 && t <= 1.03 ? s : null;
}
function integrate(existing, walls, scale) {
  const R2 = Math.max(0.9, 30 / scale);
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
        if (sHit == null || Math.abs(sHit) > R2) continue;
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
  const seen = /* @__PURE__ */ new Set();
  fl.walls = fl.walls.filter((w) => {
    if (dist(w.a, w.b) < 0.1) return false;
    const k = [w.a.join(","), w.b.join(",")].sort().join("|");
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  const ids = new Set(fl.walls.map((w) => w.id));
  fl.openings = fl.openings.filter((o) => ids.has(o.wall));
}
function outlineTarget() {
  return S.e.floors.find((f) => f.name === "EG") || F2();
}
function importOutline(walls, replace, north = null) {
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
  var _a3;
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
    const st2 = { flip: o.flip, side: o.side };
    body.addEventListener("click", (e) => {
      var _a4;
      const a = (_a4 = e.target.closest("[data-act]")) == null ? void 0 : _a4.dataset.act;
      if (a === "flip") st2.flip = !st2.flip;
      if (a === "side") st2.side = -(st2.side || 1);
      if (a) commit(() => {
        const x = F2().openings.find((y) => y.id === o.id);
        x.flip = st2.flip;
        x.side = st2.side;
      });
    });
    return sheet({
      title: OPEN_NAME[o.type],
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
    (_a3 = body.querySelector("[data-act=rot]")) == null ? void 0 : _a3.addEventListener("click", () => commit(() => {
      const x = F2().items.find((y) => y.id === it.id);
      x.rot = ((x.rot || 0) + 90) % 360;
    }));
    return sheet({
      title: it.type === "text" ? "Text" : it.type === "stairs" ? "Treppe" : "Zeichen",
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
  const cur = F2();
  const i2 = S.e.floors.indexOf(cur);
  const body = `<div class="list">
    <button class="list-btn" data-act="rename">Umbenennen</button>
    <button class="list-btn" data-act="dup">Duplizieren (darüber)</button>
    <button class="list-btn" data-act="up" ${i2 === S.e.floors.length - 1 ? "disabled" : ""}>Nach oben verschieben</button>
    <button class="list-btn" data-act="down" ${i2 === 0 ? "disabled" : ""}>Nach unten verschieben</button>
    ${BG(cur) ? '<button class="list-btn" data-act="bg">Feuerwehrplan anpassen…</button>' : ""}
    <button class="list-btn" data-act="clear">Inhalt leeren</button>
    <button class="list-btn danger" data-act="del" ${S.e.floors.length < 2 ? "disabled" : ""}>Geschoss löschen</button></div>`;
  const sh = sheet({ title: "Geschoss " + cur.name, body });
  sh.body.addEventListener("click", async (e) => {
    var _a3;
    const a = (_a3 = e.target.closest("[data-act]")) == null ? void 0 : _a3.dataset.act;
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
    var _a3;
    const a = (_a3 = e.target.closest("[data-act]")) == null ? void 0 : _a3.dataset.act;
    if (!a) return;
    sh.close();
    exportFloors(a === "all" ? FL().slice().reverse() : [F2()]);
  });
}
function floorsReportBlob() {
  const fls = S.e.floors.filter((f) => contentBounds(f));
  return fls.length ? exportFloors(fls.slice().reverse(), true) : null;
}
async function exportFloors(floors, asBlob = false) {
  var _a3, _b2;
  if (!asBlob) toast("Export wird erstellt…");
  const PX = 50, PAD = 1.2, HEAD = 70, GAP = 50, WIDTH_MIN = 700;
  const parts = floors.map((fl) => {
    const b = contentBounds(fl) || [0, 0, 10, 8];
    return { fl, b, w: (b[2] - b[0] + PAD * 2) * PX, h: (b[3] - b[1] + PAD * 2) * PX + 40 };
  });
  const W = Math.max(WIDTH_MIN, ...parts.map((p) => p.w)), H2 = HEAD + parts.reduce((s, p) => s + p.h + GAP, 0);
  let y = HEAD;
  let body = "";
  for (const p of parts) {
    const { b, fl } = p;
    const tx3 = (W - p.w) / 2 + (PAD - b[0]) * PX, ty = y + 40 + (PAD - b[1]) * PX;
    body += `<text x="24" y="${y + 26}" font-size="22" font-weight="700" fill="#c8102e">${esc(fl.name)}</text>
      <g transform="matrix(${PX},0,0,${PX},${tx3},${ty})">${floorSVG(fl, { dims: prefs.dims })}</g>`;
    y += p.h + GAP;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H2}" viewBox="0 0 ${W} ${H2}" font-family="Helvetica, Arial, sans-serif">
    <style>.halo{paint-order:stroke;stroke:#fff;stroke-width:0.08px;stroke-linejoin:round}</style>
    <rect width="100%" height="100%" fill="#fff"/>
    <rect width="8" height="${HEAD - 10}" fill="#c8102e"/>
    <text x="22" y="32" font-size="24" font-weight="700">${esc(S.e.title)} – Grundriss</text>
    <text x="22" y="54" font-size="14" fill="#555">${esc([S.e.stichwort, S.e.ort].filter(Boolean).join(" · "))}</text>
    <text x="${W - 18}" y="32" font-size="14" text-anchor="end" fill="#555">Stand ${esc(fmtDateTime((_b2 = (_a3 = S.view) == null ? void 0 : _a3.t) != null ? _b2 : Date.now()))}</text>
    <text x="${W - 18}" y="54" font-size="12" text-anchor="end" fill="#888">Raster 1 m · Skizze, nicht maßstabsgetreu</text>
    ${compassSVG(W - 60, HEAD + 40, 30)}
    ${body}</svg>`;
  const img = await loadImage(svgDataUrl(svg));
  const SC = Math.min(2, 8e3 / Math.max(W, H2));
  const cv = document.createElement("canvas");
  cv.width = W * SC;
  cv.height = H2 * SC;
  const ctx3 = cv.getContext("2d");
  ctx3.scale(SC, SC);
  ctx3.drawImage(img, 0, 0, W, H2);
  const blob = await new Promise((r) => cv.toBlob(r, asBlob ? "image/jpeg" : "image/png", 0.85));
  if (asBlob) return blob;
  await shareOrDownload(blob, `${safeName(S.e.title)}_Grundriss${floors.length === 1 ? "_" + safeName(floors[0].name) : ""}.png`);
}
function compassSVG(cx, cy, r, deg = NORTH()) {
  return `<g transform="translate(${cx} ${cy}) rotate(${deg})">
    <circle r="${r}" fill="rgba(255,255,255,.92)" stroke="#1b1d21" stroke-width="${r * 0.05}"/>
    <path d="M0 ${-r * 0.82} L${r * 0.26} 0 L${-r * 0.26} 0Z" fill="#c8102e"/>
    <path d="M0 ${r * 0.82} L${r * 0.26} 0 L${-r * 0.26} 0Z" fill="#fff" stroke="#1b1d21" stroke-width="${r * 0.04}"/>
    <text y="${-r * 0.98}" font-size="${r * 0.42}" font-weight="700" text-anchor="middle" dominant-baseline="auto" fill="#1b1d21" class="halo" transform="rotate(${-deg} 0 ${-r * 1.12})">N</text></g>`;
}
function renderCompass() {
  const c = $("#floorCompass");
  if (!c) return;
  c.innerHTML = `<svg viewBox="-34 -40 68 74" width="68" height="74">${compassSVG(0, 0, 26)}</svg>`;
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
  sheet({ title: "Nordpfeil", body, buttons: [{ label: "Abbrechen" }, { label: "Übernehmen", cls: "primary", onClick: () => commit((e) => {
    e.north = +inp.value;
  }) }] });
}
function bgDlg() {
  var _a3;
  const fl = F2(), bg = BG(fl);
  if (!bg) return;
  const body = document.createElement("form");
  body.className = "form";
  body.innerHTML = `<div class="hint">${esc(bg.name || "Feuerwehrplan")}</div>
    <label>Deckkraft<input type="range" name="op" min="0.15" max="1" step="0.05" value="${(_a3 = bg.op) != null ? _a3 : 0.7}"></label>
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
  const sh = sheet({ title: "Feuerwehrplan anpassen", body, buttons: [{ label: "Fertig", cls: "primary", onClick: () => {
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
    var _a4;
    const a = (_a4 = e.target.closest("[data-act]")) == null ? void 0 : _a4.dataset.act;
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
  const fl = F2();
  const nr = it ? it.nr : nextRoomNr(S.e, fl);
  const body = document.createElement("form");
  body.className = "form";
  body.onsubmit = (e) => e.preventDefault();
  const a = it ? roomArea(fl, it) : w ? roomArea(fl, { x: w[0], y: w[1], poly }) : null;
  body.innerHTML = `<div class="row"><label style="flex:0 0 120px">Nummer<input class="input" name="nr" value="${esc(nr)}" autocomplete="off"></label>
      <label style="flex:1">Name<input class="input" name="name" value="${esc((it == null ? void 0 : it.name) || "")}" placeholder="optional, z. B. Küche" autocomplete="off"></label></div>
    ${it ? `<label>Durchsuchung<div class="seg-row">${SEARCH.map((x) => {
    var _a3, _b2;
    return `<label class="seg-btn ${x.n === (((_a3 = it.search) == null ? void 0 : _a3.n) || 0) ? "on" : ""}"><input type="radio" name="search" value="${x.n}" ${x.n === (((_b2 = it.search) == null ? void 0 : _b2.n) || 0) ? "checked" : ""}>${x.name}</label>`;
  }).join("")}</div></label>` : ""}
    <div class="chips">${ROOM_NAMES.map((n) => `<button type="button" class="name-chip" data-n="${esc(n)}">${esc(n)}</button>`).join("")}</div>
    <div class="hint">${a ? `Fläche ca. ${a.toFixed(1).replace(".", ",")} m² · ` : ""}Geschoss ${esc(fl.name)} · Nummer und Name stehen später als Variable zur Verfügung, z. B. <code>{raum:${esc(nr)}}</code>.</div>`;
  body.addEventListener("click", (e) => {
    const c = e.target.closest("[data-n]");
    if (c) body.querySelector("[name=name]").value = c.dataset.n;
  });
  wireRadios(body);
  const save2 = () => {
    var _a3;
    const f = new FormData(body), n = String(f.get("nr")).trim() || nr, name = String(f.get("name")).trim();
    if (it && f.has("search") && +f.get("search") !== (((_a3 = it.search) == null ? void 0 : _a3.n) || 0)) {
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
  sheet({ title: it ? `Raum ${it.nr}` : "Neuer Raum", body, onOpen: (api2) => setTimeout(() => api2.body.querySelector("[name=name]").focus(), 60), buttons: [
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
    var _a3;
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
    const a = (_a3 = e.target.closest("[data-a]")) == null ? void 0 : _a3.dataset.a;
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
  const fl = F2(), label = roomLabel(rm) || "Raum";
  commit((e) => {
    var _a3;
    const x = F2().items.find((y) => y.id === rm.id);
    if (!x) return;
    const t = (((_a3 = x.search) == null ? void 0 : _a3.t) || []).slice(0, n);
    while (t.length < n) t.push(Date.now());
    x.search = n ? { n, t } : void 0;
    if (!n) delete x.search;
    e.log.push({ id: uid(), t: Date.now(), text: `${fl.name} ${label}: ${n ? SEARCH[n].name : "Durchsuchung zurückgesetzt"}` });
  });
  toast(`${label}: ${SEARCH[n].name}`);
}
var WALL, GRID, TOOLS3, OPEN_NAME, inited, tool, placingSym, floorId, V2, drag2, preview, FL, NORTH, F2, BG, PT_M, toW, snapG, presenting, LABK, at, f3, unit2, cross, ROOM_NAMES, roomSize;
var init_floormode = __esm({
  "js/floormode.js"() {
    init_state();
    init_symbols();
    init_icons();
    init_gestures();
    init_mapmode();
    init_planrooms();
    init_rooms();
    init_util();
    WALL = 0.24;
    GRID = 0.25;
    TOOLS3 = [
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
    OPEN_NAME = { door: "Tür", window: "Fenster", gate: "Tor", opening: "Öffnung" };
    inited = false;
    tool = "wall";
    placingSym = null;
    floorId = null;
    V2 = { s: 40, ox: 0, oy: 0 };
    drag2 = null;
    preview = null;
    FL = () => {
      var _a3;
      return ((_a3 = S.view) == null ? void 0 : _a3.floors) || S.e.floors;
    };
    NORTH = () => {
      var _a3;
      return (S.view ? S.view.north : (_a3 = S.e) == null ? void 0 : _a3.north) || 0;
    };
    F2 = () => FL().find((f) => f.id === floorId) || FL()[0];
    BG = (fl) => {
      var _a3, _b2;
      return ((_b2 = (_a3 = S.e) == null ? void 0 : _a3.floorBg) == null ? void 0 : _b2[fl.id]) || null;
    };
    PT_M = 0.0254 / 72;
    toW = (p) => [(p[0] - V2.ox) / V2.s, (p[1] - V2.oy) / V2.s];
    snapG = (v) => Math.round(v / GRID) * GRID;
    presenting = () => document.body.dataset.mode === "present";
    LABK = 1;
    at = (w, inf, d) => [w.a[0] + inf.u[0] * d, w.a[1] + inf.u[1] * d];
    f3 = (v) => +v.toFixed(3);
    unit2 = (w) => {
      const L3 = dist(w.a, w.b) || 1e-9;
      return [(w.b[0] - w.a[0]) / L3, (w.b[1] - w.a[1]) / L3];
    };
    cross = (u, v) => u[0] * v[1] - u[1] * v[0];
    ROOM_NAMES = ["Flur", "Treppenraum", "Wohnen", "Küche", "Schlafen", "Kind", "Bad", "WC", "Abstellraum", "Büro", "Keller", "Heizung", "Technik", "Garage", "Lager"];
    window.addEventListener("lk:floorbg", (ev) => {
      var _a3;
      const d = ev.detail;
      if (!S.e) return;
      const fls = S.e.floors, guess = d.floorName && fls.find((f) => f.name.toUpperCase() === d.floorName.toUpperCase());
      const body = document.createElement("form");
      body.className = "form";
      body.innerHTML = `<label>Geschoss<select class="input" name="fl">${fls.slice().reverse().map((f) => {
        var _a4;
        return `<option value="${f.id}" ${(guess ? guess.id === f.id : f.id === ((_a4 = F2()) == null ? void 0 : _a4.id)) ? "selected" : ""}>${esc(f.name)}${BG(f) ? " (hat schon einen Plan)" : ""}</option>`;
      }).join("")}<option value="new">Neues Geschoss…</option></select></label>
    <label class="newfl" hidden>Name des neuen Geschosses<input class="input" name="nn" value="${esc(d.floorName || suggestName(((_a3 = F2()) == null ? void 0 : _a3.name) || "EG", 1))}"></label>
    <label>Maßstab des Plans<div class="row"><span style="align-self:center;font-weight:700">1 :</span><input class="input" name="sc" type="number" min="10" max="5000" step="1" value="${d.scale || 200}"></div></label>
    <div class="hint">${d.scale ? "Maßstab aus dem Plan gelesen." : "Kein Maßstab im Plan gefunden – Übersichtspläne meist 1:200 bis 1:500."} Später genau einmessen: Geschoss antippen › „Feuerwehrplan anpassen“ › „Mit bekannter Strecke einmessen“.</div>`;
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
            var _a4;
            return z.id === ((_a4 = F2()) == null ? void 0 : _a4.id);
          })) + 1, 0, nf);
          e.floorBg || (e.floorBg = {});
          e.floorBg[fid] = { src: d.src, wPt: d.wPt, hPt: d.hPt, scale: sc, x: f3(x), y: f3(y), w: f3(w), h: f3(h), op: 0.7, name: d.name, plan: d.plan, page: d.page };
          e.objPlan = d.plan;
        });
        floorId = fid;
        window.dispatchEvent(new CustomEvent("lk:mode", { detail: "floor" }));
        setTimeout(() => {
          fit();
          render();
        }, 80);
        toast("Plan liegt im Grundriss. Räume: Werkzeug „Raum“, Rechteck über den Raum ziehen – dann „Durchsucht“ antippen.", 6e3);
      } }] });
    });
    roomSize = (poly) => {
      const xs = poly.map((q) => q[0]), ys = poly.map((q) => q[1]);
      return f3(clamp(Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 7, 0.45, 4));
    };
  }
});

// js/mapmode.js
var mapmode_exports = {};
__export(mapmode_exports, {
  BASES: () => BASES,
  COLORS: () => COLORS,
  exportMap: () => exportMap,
  geocode: () => geocode2,
  hydIcon: () => hydIcon,
  locateEinsatz: () => locateEinsatz,
  mapReportBlob: () => mapReportBlob,
  navDlg: () => navDlg,
  openMap: () => openMap,
  openPalette: () => openPalette,
  preloadHyd: () => preloadHyd,
  render: () => render2,
  resizeMap: () => resizeMap,
  timelineEntries: () => timelineEntries,
  vehicleDlg: () => vehicleDlg,
  wireRadios: () => wireRadios
});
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
  var _a3;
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
      var _a4;
      map.invalidateSize();
      if (((_a4 = S.e) == null ? void 0 : _a4.map) === m) map.setView(c, z, { animate: false });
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
    map.setView(S.e.ziel, 18, { animate: false });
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
  preloadHyd(S.e.ziel || (S.e.map.center && ((_a3 = S.e.map.zoom) != null ? _a3 : 0) >= 15 ? S.e.map.center : null));
  hydSoon();
}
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
    map.setView(S.e.ziel, 18, { animate: false });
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
  window.addEventListener("lk:afs", () => {
    if (inited2) drawAfs(L, afsLayer);
  });
  map.on("moveend", hydSoon);
  window.addEventListener("lk:plans", () => {
    if (S.e) render2();
  });
  window.addEventListener("lk:gaslayer", () => drawGas());
  bindObjCard($("#planHint"));
  bindBRPanel();
  $("#placeBox").addEventListener("click", () => {
    if (unplacedForces().length) openMapPalette("kr");
  });
  map.on("moveend", () => {
    if (!S.e || skipSave) return;
    if (!["map", "present"].includes(document.body.dataset.mode) || document.body.dataset.screen !== "editor") return;
    const c = map.getCenter();
    S.e.map.center = [c.lat, c.lng];
    S.e.map.zoom = map.getZoom();
    persist();
  });
  buildToolbar();
  buildControls();
  bindOverlay();
  buildLog();
}
function tileFail() {
  if (++tileErrors < 6 || tileNoticeShown) return;
  tileNoticeShown = true;
  toast("Kartenhintergrund nicht verfügbar (offline oder Vorschau). Zeichnen funktioniert trotzdem.", 5e3);
}
function setBase(key2) {
  if (!BASES[key2]) key2 = "hybrid";
  for (const l of baseLayers) map.removeLayer(l);
  baseLayers = BASES[key2].layers.map((d, i2) => L.tileLayer(d.url, {
    maxNativeZoom: d.maxNativeZoom,
    maxZoom: 21,
    attribution: d.attr,
    crossOrigin: d.cors ? "anonymous" : void 0,
    keepBuffer: 4,
    zIndex: i2
  }).on("tileerror", tileFail).addTo(map));
  S.e.map.base = key2;
}
function buildToolbar() {
  const tb = $("#mapTools");
  tb.innerHTML = TOOLS4.map((t) => `<button class="tool" data-tool="${t.id}" title="${t.label}">${ICON[t.icon]}<span>${t.label}</span></button>`).join("") + `<div class="swatches">${COLORS.map(([c, n]) => `<button class="sw" data-color="${c}" title="${n}" style="--c:${c}"></button>`).join("")}</div>`;
  tb.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.tool === "symbol") return openMapPalette();
    if (b.dataset.tool) setTool2(b.dataset.tool);
    if (b.dataset.color) {
      prefs.color = b.dataset.color;
      savePrefs();
      markColor();
      if (tool2 === "select" || tool2 === "symbol") setTool2("line");
    }
  });
  markColor();
}
function openMapPalette(cat) {
  openPalette((id) => {
    placeQueue = [];
    placingForce = null;
    placingSym2 = id;
    setTool2("symbol");
  }, {
    cat,
    forces: {
      place(ids) {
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
        setTool2("select");
        map.flyTo(o.ll, Math.max(map.getZoom(), 18), { duration: 0.6 });
        toast("Schon auf der Karte – zum Verschieben das Zeichen ziehen");
      }
    }
  });
}
function clientToLL(x, y) {
  const r = $("#map").getBoundingClientRect();
  if (x < r.left || x > r.right || y < r.top || y > r.bottom) return null;
  return map.containerPointToLatLng(L.point(x - r.left, y - r.top));
}
function dropFromPalette(item, x, y, hot) {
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
    return true;
  }
  const sym2 = item.sym;
  if (!sym2) return false;
  if (!t) {
    addObj({ kind: "symbol", sym: sym2, ll: llArr(ll), size: prefs.symSize, label: "", text: "" });
    return true;
  }
  let nf = null;
  commit((e) => {
    var _a3;
    if (t.sid) {
      nf = forceFromSym(e, sym2, { status: "bereit", sec: t.sid, ankunft: Date.now() });
      e.log.push({ id: uid(), t: Date.now(), text: `${forceLabel(nf)} → ${((_a3 = brOf(e, t.sid)) == null ? void 0 : _a3.name) || "Bereitstellungsraum"}` });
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
  setTool2("select");
}
function markColor() {
  $$("#mapTools .sw").forEach((b) => b.classList.toggle("on", b.dataset.color === prefs.color));
}
function setTool2(t) {
  var _a3, _b2, _c;
  tool2 = t;
  if (t !== "symbol") {
    placingSym2 = null;
    placingForce = null;
  }
  $$("#mapTools .tool").forEach((b) => b.classList.toggle("on", b.dataset.tool === t));
  $("#mapDraw").classList.toggle("active", t !== "select");
  const chip = $("#mapChip");
  const hint = {
    symbol: placingSym2 ? (() => {
      const f = placingForce && S.e.forces.find((x) => x.id === placingForce);
      const head = `<span class="chip-sym">${symbolSVG(placingSym2, f ? { text: f.typ } : {})}</span> ${esc(f ? forceLabel(f) : symbolById(placingSym2).name)}: auf die Karte tippen`;
      return placeQueue.length ? `${head} <span class="chip-more">noch ${placeQueue.length}</span><button class="chip-opt" data-skip>Überspringen</button>` : head;
    })() : "",
    arrow: "Pfeil zeichnen (Vormarsch, Angriffsweg)",
    line: "Linie zeichnen (z. B. Schlauchleitung)",
    barrier: "Absperrung zeichnen",
    area: "Bereich umfahren (z. B. Gefahrenbereich)",
    building: "Gebäude mit dem Lasso umfahren",
    free: "Freihand zeichnen",
    text: "Tippen, um Text zu setzen"
  }[t];
  const autoBtn = t === "building" ? `<button class="chip-opt ${prefs.autoDetect !== false ? "on" : ""}" data-auto>Erkennung ${prefs.autoDetect !== false ? "an" : "aus"}</button>` : "";
  chip.innerHTML = hint ? `${hint} ${autoBtn}<button class="chip-x" aria-label="Beenden">✕</button>` : "";
  chip.classList.toggle("hidden", !hint);
  (_a3 = chip.querySelector(".chip-x")) == null ? void 0 : _a3.addEventListener("click", () => setTool2("select"));
  (_b2 = chip.querySelector("[data-skip]")) == null ? void 0 : _b2.addEventListener("click", () => nextForce());
  (_c = chip.querySelector("[data-auto]")) == null ? void 0 : _c.addEventListener("click", () => {
    prefs.autoDetect = prefs.autoDetect === false;
    savePrefs();
    setTool2("building");
    toast(prefs.autoDetect ? "Dach wird im Luftbild erkannt" : "Lasso-Linie wird direkt als Umriss verwendet");
  });
  render2();
}
function openPalette(onPick, opt = {}) {
  var _a3, _b2;
  const live = () => opt.forces && S.e && !S.view ? (S.e.forces || []).filter((f) => f.status !== "ab") : [];
  const onMap = (f) => !!(f.obj && S.e.map.objects.some((o) => o.id === f.obj));
  const parked = (f) => !!brOf(S.e, f.sec) || !!carrierOf(S.e, f);
  const nOpen = () => live().filter((f) => !onMap(f) && !parked(f)).length;
  const fav = !!opt.forces && !!S.e && !S.view;
  const catList = fav ? [{ id: "kr", name: "★ Favoriten" }, ...CATEGORIES] : CATEGORIES;
  let start = opt.cat || (fav ? "kr" : prefs.lastCat || "fzg");
  if (!catList.some((c) => c.id === start)) start = "fzg";
  const cats = catList.map((c) => `<button class="seg-btn ${c.id === "kr" ? "seg-kr" : ""}" data-cat="${c.id}">${c.name}${c.id === "kr" && nOpen() ? ` <span class="seg-badge">${nOpen()}</span>` : ""}</button>`).join("");
  const body = document.createElement("div");
  body.innerHTML = `<div class="seg-row">${cats}</div><div class="palette"></div>`;
  const pal = body.querySelector(".palette");
  const order = (f) => f.ankunft || f.t || 0;
  const showForces = () => {
    const list = live().map((f) => ({ f, on: onMap(f) })).sort((a, b) => a.on - b.on || parked(a.f) - parked(b.f) || order(a.f) - order(b.f));
    const n = list.filter((x) => !x.on && !parked(x.f)).length;
    pal.innerHTML = `<h4 class="fav-h">Führung &amp; Lage</h4>` + FAVS.map((id) => `<button class="pal-item" data-id="${id}">${symbolSVG(id)}<span>${esc(FAV_NAME[id] || symbolById(id).name)}</span></button>`).join("") + `<h4 class="fav-h">Alarmierte Kräfte${list.length ? ` <small>${list.length}</small>` : ""}</h4>` + (list.length ? "" : `<p class="hint kr-hint">Noch keine Kräfte – sie kommen aus Alarmfax, FE2 oder der Kräfteübersicht.</p>`) + (n > 1 ? `<button class="btn primary kr-all" data-all>Alle ${n} nacheinander platzieren</button>` : "") + list.map(({ f, on }) => {
      var _a4, _b3;
      return `<button class="pal-item kr-item ${on ? "placed" : ""}" data-f="${f.id}" title="${esc(forceLabel(f))}">
        ${symbolSVG(forceSym(f), { text: f.typ })}<span class="kr-name">${esc(f.name || f.typ || "Einheit")}</span>
        ${f.name && f.typ ? `<small>${esc(f.typ)}</small>` : ""}
        <i class="kr-st" style="--c:${((_a4 = STATUS2[f.status]) == null ? void 0 : _a4.color) || "#8a8f98"}">${esc(((_b3 = STATUS2[f.status]) == null ? void 0 : _b3.name) || "")}</i>
        ${on ? '<em class="kr-ok">✓ auf Karte</em>' : brOf(S.e, f.sec) ? `<em class="kr-ok kr-br">im ${esc(brOf(S.e, f.sec).name.length > 14 ? "BR" : brOf(S.e, f.sec).name)}</em>` : carrierOf(S.e, f) ? `<em class="kr-ok kr-at">auf ${esc(((c) => c.typ || c.name || "Fahrzeug")(carrierOf(S.e, f)))}</em>` : ""}</button>`;
    }).join("") + (list.length ? `<p class="hint kr-hint">Antippen, dann auf die Karte tippen – oder direkt auf die Karte ziehen: auf ein Bereitstellungsraum-Zeichen bzw. die Bereitstellungs-Leiste, Führungskräfte auch auf ein Fahrzeug. Name und Typ bleiben mit Kräfteübersicht und Funkskizze verknüpft. Bereits platzierte Kräfte sind grün markiert – Antippen zeigt sie auf der Karte.</p>` : "");
  };
  const show2 = (cat) => {
    if (cat !== "kr") {
      prefs.lastCat = cat;
      savePrefs();
    }
    $$(".seg-btn", body).forEach((b) => b.classList.toggle("on", b.dataset.cat === cat));
    pal.classList.toggle("kr-pal", cat === "kr");
    if (cat === "kr") return showForces();
    pal.innerHTML = SYMBOLS.filter((s) => s.cat === cat).map((s) => `<button class="pal-item" data-id="${s.id}">${symbolSVG(s.id)}<span>${esc(s.name)}</span></button>`).join("");
  };
  const sh = sheet({ title: fav ? "Zeichen wählen" : "Taktisches Zeichen wählen", body, wide: true });
  let drag3 = null, justDragged = false;
  body.addEventListener("click", (e) => {
    if (justDragged) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    const c = e.target.closest("[data-cat]");
    if (c) return show2(c.dataset.cat);
    if (e.target.closest("[data-all]")) {
      const ids = live().filter((f) => !onMap(f) && !parked(f)).sort((a, b) => order(a) - order(b)).map((f) => f.id);
      if (ids.length) {
        sh.close();
        opt.forces.place(ids);
      }
      return;
    }
    const fi = e.target.closest("[data-f]");
    if (fi) {
      const f = (S.e.forces || []).find((x) => x.id === fi.dataset.f);
      if (!f) return;
      sh.close();
      return onMap(f) ? opt.forces.show(f.obj) : opt.forces.place([f.id]);
    }
    const it = e.target.closest(".pal-item[data-id]");
    if (it) {
      sh.close();
      onPick(it.dataset.id);
    }
  });
  if ((_a3 = opt.forces) == null ? void 0 : _a3.drop) {
    const hotOff = () => {
      var _a4, _b3;
      (_b3 = (_a4 = drag3 == null ? void 0 : drag3.hot) == null ? void 0 : _a4.el) == null ? void 0 : _b3.classList.remove("br-hot");
      if (drag3) drag3.hot = null;
    };
    const begin = (ev) => {
      var _a4, _b3;
      drag3.on = true;
      clearTimeout(drag3.timer);
      const g = document.createElement("div");
      g.className = "drag-ghost pal-ghost";
      g.innerHTML = ((_a4 = drag3.src.querySelector("svg")) == null ? void 0 : _a4.outerHTML) + `<span>${esc(((_b3 = drag3.src.querySelector("span")) == null ? void 0 : _b3.textContent) || "")}</span>`;
      document.body.append(g);
      drag3.ghost = g;
      drag3.src.classList.add("dragging");
      sh.el.classList.add("drag-out");
      move(ev);
    };
    const move = (ev) => {
      var _a4, _b3;
      drag3.cx = ev.clientX;
      drag3.cy = ev.clientY;
      drag3.ghost.style.transform = `translate(${ev.clientX - 30}px, ${ev.clientY - 28}px)`;
      const t = opt.forces.target(drag3.item, ev.clientX, ev.clientY);
      if ((t == null ? void 0 : t.key) !== ((_a4 = drag3.hot) == null ? void 0 : _a4.key)) {
        hotOff();
        (_b3 = t == null ? void 0 : t.el) == null ? void 0 : _b3.classList.add("br-hot");
        drag3.hot = t;
      }
    };
    const stop = (ev, cancel) => {
      var _a4, _b3, _c, _d, _e;
      if (!drag3 || ev.pointerId !== drag3.id) return;
      const d = drag3;
      drag3 = null;
      clearTimeout(d.timer);
      if (!d.on) return;
      (_a4 = d.ghost) == null ? void 0 : _a4.remove();
      d.src.classList.remove("dragging");
      (_c = (_b3 = d.hot) == null ? void 0 : _b3.el) == null ? void 0 : _c.classList.remove("br-hot");
      justDragged = true;
      setTimeout(() => {
        justDragged = false;
      }, 50);
      const ok = !cancel && opt.forces.drop(d.item, (_d = ev.clientX) != null ? _d : d.cx, (_e = ev.clientY) != null ? _e : d.cy, d.hot);
      if (ok) sh.close();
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
  show2(start);
  if ((_b2 = opt.forces) == null ? void 0 : _b2.drop) {
    const fit2 = () => {
      const sb4 = sh.el.querySelector(".sheet-body");
      pal.classList.toggle("no-scroll", !!sb4 && sb4.scrollHeight <= sb4.clientHeight + 2);
    };
    requestAnimationFrame(fit2);
    body.addEventListener("click", () => requestAnimationFrame(fit2));
  }
}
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
      } else if (["arrow", "line", "barrier", "area", "free"].includes(tool2)) {
        svg.innerHTML = `<polyline fill="${tool2 === "area" ? prefs.color + "33" : "none"}" stroke="${prefs.color}" stroke-width="${WEIGHT[tool2]}" stroke-linecap="round" stroke-linejoin="round" ${tool2 === "barrier" ? 'stroke-dasharray="12 12"' : ""}/>`;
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
      if (tool2 === "symbol" && placingSym2 && placingForce) {
        const f = S.e.forces.find((x) => x.id === placingForce), fid = placingForce, oid = uid();
        const sd = symbolById(placingSym2);
        placeForceAt(fid, toLL(pts[0]), placingSym2, sd);
        nextForce();
        return;
      }
      if (tool2 === "symbol" && placingSym2) return addObj({ kind: "symbol", sym: placingSym2, ll: llArr(toLL(pts[0])), size: prefs.symSize, label: "", text: "" });
      if (tool2 === "text") {
        const ll = llArr(toLL(pts[0]));
        return promptDlg("Text auf der Karte", "", "z. B. Abschnitt Nord").then((t) => {
          if (t) addObj({ kind: "text", ll, label: t, color: prefs.color, size: "m" });
        });
      }
      if (isTap || pts.length < 3) return;
      if (tool2 === "building") return takeBuildingAuto(pts);
      const eps = tool2 === "free" ? 1.5 : 4;
      let simp = rdp(pts, eps);
      if (tool2 === "area" && simp.length < 3) return;
      if (simp.length < 2) return;
      addObj({ kind: tool2, pts: simp.map((q) => llArr(toLL(q))), color: prefs.color, label: "" });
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
  var _a3, _b2;
  const f = S.e.forces.find((x) => x.id === fid);
  if (!f) return;
  if (t.sid) {
    moveToBR(fid, t.sid);
    return toast(`${forceLabel(f)} → ${((_a3 = brOf(S.e, t.sid)) == null ? void 0 : _a3.name) || "Bereitstellungsraum"}`);
  }
  if (t.vid) {
    const v = S.e.forces.find((x) => x.id === t.vid);
    if (!v) return;
    commit((e) => attachLeader(e, fid, t.vid));
    toast(`${forceLabel(f)} ist jetzt auf ${forceLabel(v)}${v.sec ? " – " + (v.sec === "el" ? "Einsatzleitung" : ((_b2 = S.e.sections.find((s) => s.id === v.sec)) == null ? void 0 : _b2.name) || "Abschnitt") : ""}`, 3500);
  }
}
async function takeBuildingAuto(lasso) {
  var _a3;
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
      ctx3.globalAlpha = (_a3 = im.opacity) != null ? _a3 : 1;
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
function addObj(o) {
  o.id = uid();
  o.t = Date.now();
  commit((e) => e.map.objects.push(o));
  if (o.kind === "area" && secsOn()) areaSecDlg(o.id);
}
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
    var _a3;
    return id === "el" ? "Einsatzleitung" : ((_a3 = S.e.sections.find((x) => x.id === id)) == null ? void 0 : _a3.name) || "Abschnitt";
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
  planLayer.clearLayers();
  for (const p of plans()) if (p.ll && !isGas(p)) {
    L.marker(p.ll, { icon: L.divIcon({ className: "fwp-icon", iconSize: [34, 24], iconAnchor: [17, 12], html: `<div class="fwp" title="${esc(p.name)}">FwP</div>` }), keyboard: false, zIndexOffset: -100 }).on("click", () => openViewer(p.id)).addTo(planLayer);
  }
  $("#planHint").innerHTML = objCardHTML();
  const up = presenting2() || S.view ? [] : unplacedForces();
  $("#placeBox").innerHTML = up.length ? `<button class="plan-hint" data-a="place"><b>${up.length}</b>&nbsp;Einheit${up.length === 1 ? "" : "en"} noch nicht auf der Karte</button>` : "";
  const wb = $("#windBox");
  if (wb) wb.innerHTML = windBadge(S.e.weather);
  renderBRPanel();
  renderLog();
  ensurePlace();
}
async function drawGas() {
  if (!inited2) return;
  const st2 = gasLayerState(), p = st2.on && S.e ? gasPlanFor(S.e) : null;
  if (!(p == null ? void 0 : p.geo)) {
    if (gasLayer) {
      map.removeLayer(gasLayer);
      gasLayer = null;
      gasKey = "";
    }
    return;
  }
  const key2 = p.id + JSON.stringify(p.geo) + (p.fv || p.u);
  if (gasLayer && gasKey === key2) {
    gasLayer.setOpacity(st2.op);
    return;
  }
  toast("Gasschieberplan wird auf die Karte gelegt…");
  try {
    const ov = await gasOverlay(p);
    if (!ov) return;
    if (gasLayer) map.removeLayer(gasLayer);
    gasLayer = L.imageOverlay(ov.url, ov.bounds, { pane: "bgimg", opacity: st2.op, interactive: false }).addTo(map);
    gasKey = key2;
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
    const st2 = [0, 1, 2].map((i2) => us.reduce((a, f) => a + (+(f.staerke || [])[i2] || 0), 0));
    return `<div class="brp-br" data-br="${b.id}"><button class="brp-name" data-brp="go:${b.id}" title="Auf der Karte zeigen">${esc(b.name)}<small>${us.length} · ${stText(st2)}</small></button>
        ${us.map((f) => `<div class="brp-unit" data-bru="${f.id}">${symbolSVG(forceSym(f), { text: f.typ })}<span><b>${esc(f.name || f.typ || "Einheit")}</b>${f.name && f.typ ? `<small>${esc(f.typ)}</small>` : ""}</span></div>`).join("") || '<div class="brp-empty">Fahrzeuge auf das BR-Zeichen oder hierher ziehen</div>'}</div>`;
  }).join("")}
      <p class="brp-hint">Einheit auf die Karte ziehen = in den Einsatz. Antippen, dann auf die Karte tippen.</p></div>`}`;
}
function bindBRPanel() {
  const el2 = $("#brPanel");
  let d = null;
  el2.addEventListener("click", (ev) => {
    var _a3;
    if (d == null ? void 0 : d.moved) return;
    const a = (_a3 = ev.target.closest("[data-brp]")) == null ? void 0 : _a3.dataset.brp;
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
    if (!u || ev.button > 0) return;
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
    var _a3;
    if (!d || ev.pointerId !== d.id) return;
    const x = d;
    setTimeout(() => {
      if (d === x) d = null;
    }, 0);
    (_a3 = x.ghost) == null ? void 0 : _a3.remove();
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
  var _a3, _b2;
  const im = S.e.map.image;
  if (imgLayer && (!im || imgLayer._lkSrc !== im.src)) {
    map.removeLayer(imgLayer);
    imgLayer = null;
  }
  if (!im) return;
  if (!imgLayer) {
    imgLayer = L.imageOverlay(im.src, im.bounds, { pane: "bgimg", opacity: (_a3 = im.opacity) != null ? _a3 : 1, interactive: false });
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
  var _a3, _b2;
  if (o.sym === BR_SYM) return "";
  const v = (((_a3 = S.view) == null ? void 0 : _a3.forces) || S.e.forces || []).find((f) => f.obj === o.id);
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
function vehTargetAt(latlng, exceptFid) {
  var _a3;
  const p = map.latLngToContainerPoint(latlng);
  let best = null;
  for (const [oid, { mk, fid }] of vehMarkers) {
    if (fid === exceptFid) continue;
    const f = S.e.forces.find((x) => x.id === fid), o = find(oid);
    if (!canCarry(f) || !o) continue;
    const d = map.latLngToContainerPoint(o.ll).distanceTo(p);
    if (d <= 34 && (!best || d < best.d)) best = { d, key: "v" + fid, vid: fid, el: (_a3 = mk.getElement()) == null ? void 0 : _a3.querySelector(".sym") };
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
  var _a3, _b2, _c, _d;
  if (oe && "clientX" in oe || ((_a3 = oe == null ? void 0 : oe.touches) == null ? void 0 : _a3[0])) {
    const pt = ((_b2 = oe.touches) == null ? void 0 : _b2[0]) || ((_c = oe.changedTouches) == null ? void 0 : _c[0]) || oe;
    const box = document.elementsFromPoint(pt.clientX, pt.clientY).map((el2) => {
      var _a4;
      return (_a4 = el2.closest) == null ? void 0 : _a4.call(el2, "[data-br]");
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
  var _a3, _b2;
  const sel = tool2 === "select" && !presenting2();
  if (o.kind === "symbol" || o.kind === "text") {
    const mk = L.marker(o.ll, { icon: o.kind === "symbol" ? symIcon(o) : textIcon(o), draggable: sel, keyboard: false, autoPan: false });
    mk.on("click", () => {
      if (sel) editObj(o.id);
    });
    const fid = o.kind === "symbol" && o.sym !== BR_SYM && ((_b2 = (_a3 = S.e.forces) == null ? void 0 : _a3.find((f) => f.obj === o.id)) == null ? void 0 : _b2.id);
    if (o.sym === BR_SYM) brMarkers.set(o.id, mk);
    if (fid) vehMarkers.set(o.id, { mk, fid });
    let hot = null;
    mk.on("dragstart", () => {
      snapshot();
      hot = null;
    });
    if (fid) mk.on("drag", (ev) => {
      var _a4, _b3;
      const t = dropTargetAt(ev.target.getLatLng(), ev.originalEvent, { fid });
      if ((t == null ? void 0 : t.key) !== (hot == null ? void 0 : hot.key)) {
        (_a4 = hot == null ? void 0 : hot.el) == null ? void 0 : _a4.classList.remove("br-hot");
        (_b3 = t == null ? void 0 : t.el) == null ? void 0 : _b3.classList.add("br-hot");
        hot = t;
      }
    });
    mk.on("dragend", (ev) => {
      var _a4, _b3;
      (_a4 = hot == null ? void 0 : hot.el) == null ? void 0 : _a4.classList.remove("br-hot");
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
    if (sel) editObj(o.id);
  });
  hit.addTo(objLayer);
  if (o.label && prefs.showLabels) {
    const at2 = o.kind === "area" ? areaLabelAt(o) : o.pts[Math.floor(o.pts.length / 2)];
    L.marker(at2, { icon: L.divIcon({ className: "txt-icon", iconSize: [0, 0], html: `<div class="map-text small" style="color:#111">${esc(o.label)}</div>` }), interactive: false }).addTo(objLayer);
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
  var _a3;
  if (o.kind !== "symbol" || o.sym === BR_SYM) return "";
  const v = (_a3 = S.e.forces) == null ? void 0 : _a3.find((f) => f.obj === o.id);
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
  var _a3;
  const o = find(id);
  if (!o) return;
  const isSym = o.kind === "symbol";
  const sdef = isSym ? symbolById(o.sym) : null;
  const body = document.createElement("form");
  body.className = "form";
  body.onsubmit = (e) => e.preventDefault();
  body.innerHTML = `
    ${isSym ? `<div class="edit-head">${symbolSVG(o.sym, { text: o.text })}<b>${esc(sdef.name)}</b><button type="button" class="btn small" data-act="change">Zeichen ändern</button></div>` : ""}
    ${isSym && sdef.editableText ? `<label>Text im Zeichen<input class="input" name="text" value="${esc(o.text || "")}" placeholder="z. B. HLF 20"></label>` : ""}
    <label>${o.kind === "text" ? "Text" : "Beschriftung"}<input class="input" name="label" value="${esc(o.label || "")}" placeholder="${isSym ? "z. B. Florian Musterstadt 1/46-1" : ""}"></label>
    ${isSym || o.kind === "text" ? `<label>Größe${sizeRow(o.size)}</label>` : ""}
    ${o.kind === "area" && (secsOn() || o.sec) ? `<label>Einsatzabschnitt<select class="input" name="sec"><option value="">– kein Abschnitt –</option>${(S.e.sections || []).filter((s) => !s.br).map((s) => `<option value="${s.id}" ${s.id === o.sec ? "selected" : ""}>${esc(s.name)}</option>`).join("")}<option value="__new">+ Neuer Abschnitt…</option></select></label>` : ""}
    ${!isSym ? `<label>Farbe${colorRow(o.color)}</label>` : ""}
    ${leadBlock(o)}
    <label>Zeitpunkt<input class="input" type="datetime-local" name="t" value="${toLocalInput(o.t)}"></label>
    <label>Notiz<textarea class="input" name="note" rows="2">${esc(o.note || "")}</textarea></label>`;
  wireRadios(body);
  let newSym = null;
  (_a3 = body.querySelector('[data-act="change"]')) == null ? void 0 : _a3.addEventListener("click", () => openPalette((sid) => {
    newSym = sid;
    body.querySelector(".edit-head svg").outerHTML = symbolSVG(sid);
    body.querySelector(".edit-head b").textContent = symbolById(sid).name;
  }));
  body.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-unlead]");
    if (!b) return;
    ev.preventDefault();
    edSh == null ? void 0 : edSh.close();
    unloadLeader(b.dataset.unlead, o.id);
  });
  const edSh = sheet({
    title: isSym ? "Zeichen bearbeiten" : (KIND_NAME2[o.kind] || "Objekt") + " bearbeiten",
    body,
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
        e.map.objects.push(c);
      }) },
      { label: "Fertig", cls: "primary", onClick: () => {
        const f = new FormData(body);
        commit(() => {
          const x = find(id);
          if (!x) return;
          x.label = (f.get("label") || "").trim();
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
    <button class="fab" data-act="search" title="Adresse suchen">${ICON.search}</button>
    <button class="fab" data-act="layers" title="Kartenansicht">${ICON.layers}</button>
    <button class="fab" data-act="nav" title="Navigation zum Einsatzort">${ICON.nav}</button>
    <button class="fab" data-act="locate" title="Mein Standort">${ICON.locate}</button>
    <button class="fab" data-act="park" title="Fahrzeug hier abstellen">${ICON.park}</button>
    <button class="fab" data-act="log" title="Einsatzverlauf">${ICON.list}</button>`;
  c.addEventListener("click", (e) => {
    var _a3;
    const a = (_a3 = e.target.closest("[data-act]")) == null ? void 0 : _a3.dataset.act;
    if (a === "search") searchDlg();
    if (a === "layers") layerDlg();
    if (a === "locate") locate();
    if (a === "nav") navDlg();
    if (a === "park") parkVehicle();
    if (a === "log") {
      document.body.classList.toggle("log-open");
      setTimeout(() => map.invalidateSize(), 260);
    }
  });
}
function layerDlg() {
  var _a3;
  const body = Object.entries(BASES).map(([k, b]) => `<button class="list-btn ${k === S.e.map.base ? "on" : ""}" data-k="${k}">${esc(b.name)}</button>`).join("") + `<div class="hint">Kartenbereiche, die online angesehen wurden, bleiben offline verfügbar.</div><h4 class="sub">Eigenes Kartenbild</h4><div class="hint">Luftbild, Screenshot oder Feuerwehrplan (JPG/PNG) über den aktuellen Ausschnitt legen – funktioniert auch ohne Internet.</div>` + (S.e.map.image ? `<div class="row"><button class="btn" data-img="load">Anderes Bild…</button><button class="btn" data-img="fit">An Ausschnitt anpassen</button><button class="btn danger" data-img="del">Entfernen</button></div>
         <label class="check">Deckkraft <input type="range" name="opacity" min="0.2" max="1" step="0.05" value="${(_a3 = S.e.map.image.opacity) != null ? _a3 : 1}" style="flex:1"></label>` : `<button class="btn primary" data-img="load">Bild laden…</button>`) + `<label class="check"><input type="checkbox" name="labels" ${prefs.showLabels ? "checked" : ""}> Beschriftungen anzeigen</label><label class="check"><input type="checkbox" name="times" ${prefs.showTimes ? "checked" : ""}> Uhrzeiten an Zeichen anzeigen</label><label class="check"><input type="checkbox" name="hydrants" ${prefs.hydrants !== false ? "checked" : ""}> Hydranten und Rettungstreffpunkte (OpenStreetMap) anzeigen</label><div class="hint">Hydranten und Rettungstreffpunkte erscheinen ab Straßenebene. Einmal geladene Gebiete bleiben offline verfügbar. Daten ohne Gewähr.</div>` + (foerderCount() ? `<label class="check"><input type="checkbox" name="foerder" ${prefs.foerder !== false ? "checked" : ""}> Förderstrecken anzeigen</label>` : "");
  const sh = sheet({ title: "Kartenansicht", body });
  sh.body.addEventListener("click", (e) => {
    var _a4, _b2;
    const k = (_a4 = e.target.closest("[data-k]")) == null ? void 0 : _a4.dataset.k;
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
function hydIcon(kind, sz) {
  if (kind === "rtp") return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${sz}" height="${sz}"><rect x="4" y="4" width="56" height="56" rx="8" fill="#008a3e" stroke="#fff" stroke-width="5"/><path d="M26 14h12v12h12v12H38v12H26V38H14V26h12z" fill="#fff"/></svg>`;
  const lab = HYD_SYM[kind] || "H", round = !["wh", "saug", "tank", "teich"].includes(kind), fs = lab.length > 1 ? 25 : 32;
  const shape = round ? '<circle cx="32" cy="32" r="28" fill="#0057b8" stroke="#fff" stroke-width="5"/>' : `<rect x="5" y="5" width="54" height="54" rx="${kind === "wh" ? 4 : 14}" fill="${kind === "wh" ? "#0057b8" : "#2a9fd8"}" stroke="#fff" stroke-width="5"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${sz}" height="${sz}">${shape}<text x="32" y="${32 + fs * 0.36}" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-weight="800" font-size="${fs}" fill="#fff">${lab}</text></svg>`;
}
function preloadHyd(ll) {
  if (!ll || prefs.hydrants === false) return;
  near(ll).then((ok) => {
    if (ok && inited2 && S.e) drawHyd(false);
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
  var _a3, _b2;
  if (!e) return;
  const ll = e.ziel, addr = e.ort || [((_a3 = e.alarm) == null ? void 0 : _a3.strasse) || "", ((_b2 = e.alarm) == null ? void 0 : _b2.ort) || ""].filter(Boolean).join(", ");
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
        if (exact && !S.e.ziel) {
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
        var _a3;
        const i2 = (_a3 = ev.target.closest("[data-i]")) == null ? void 0 : _a3.dataset.i;
        if (i2 == null) return;
        const x = list[i2];
        map.setView([+x.lat, +x.lon], 18);
        if (!S.e.ziel) S.e.ziel = [+(+x.lat).toFixed(6), +(+x.lon).toFixed(6)];
        if (!S.e.ort) S.e.ort = q;
        persist();
        sh.close();
      };
    } catch (e2) {
      res.innerHTML = '<div class="hint">Suche nicht möglich (offline?).</div>';
    }
  });
}
function vehicleDlg(after, opt = {}) {
  const v = { sym: "fw-hlf", text: "", label: "", ...opt.value || prefs.myVeh || {} };
  const body = document.createElement("form");
  body.className = "form";
  body.onsubmit = (e) => e.preventDefault();
  const fz = SYMBOLS.filter((s) => s.cat === "fzg");
  body.innerHTML = `${opt.hint ? `<div class="hint"><b>${opt.hint}</b></div>` : ""}<div class="hint">Gilt dauerhaft für dieses Tablet. Bei jedem Einsatz wird das Tablet automatisch dem passenden Fahrzeug aus dem Alarmfax zugeordnet (gleicher Ort und gleiche Nummer im Funkrufnamen). Mit dem Knopf <b>Fahrzeug abstellen</b> wird das Fahrzeug am aktuellen GPS-Standort auf die Lagekarte gesetzt.</div>
    <div class="palette veh-pal">${fz.map((s) => `<button type="button" class="pal-item ${s.id === v.sym ? "on" : ""}" data-id="${s.id}">${symbolSVG(s.id)}<span>${esc(s.name)}</span></button>`).join("")}</div>
    <label>Text im Zeichen<input class="input" name="text" value="${esc(v.text || "")}" placeholder="z. B. HLF 20"></label>
    <label>Funkrufname<input class="input" name="label" value="${esc(v.label || "")}" placeholder="z. B. Florian Taufkirchen 40/1"></label>`;
  let sym2 = v.sym;
  body.querySelector(".veh-pal").addEventListener("click", (e) => {
    const it = e.target.closest(".pal-item");
    if (!it) return;
    sym2 = it.dataset.id;
    $$(".veh-pal .pal-item", body).forEach((b) => b.classList.toggle("on", b === it));
  });
  let saved = false;
  const sh = sheet({ title: opt.title || "Mein Fahrzeug", body, wide: true, buttons: [
    ...prefs.myVeh && !opt.required && !opt.onSave ? [{ label: "Entfernen", cls: "danger", onClick: () => {
      delete prefs.myVeh;
      savePrefs();
    } }] : [],
    { label: "Abbrechen" },
    { label: opt.ok || "Speichern", cls: "primary", onClick: () => {
      const f = new FormData(body);
      if (opt.required && !f.get("label").trim()) {
        toast("Bitte den Funkrufnamen eintragen", 3500);
        return false;
      }
      const nv = { key: v.key || Math.random().toString(36).slice(2, 10), sym: sym2, text: f.get("text").trim(), label: f.get("label").trim() };
      saved = true;
      if (opt.onSave) return after == null ? void 0 : after(opt.onSave(nv));
      prefs.myVeh = nv;
      savePrefs();
      after == null ? void 0 : after(true);
    } }
  ] });
  if (opt.required) sh.onClose = () => {
    if (!saved) after == null ? void 0 : after(false);
  };
}
function vehName(v) {
  var _a3;
  return v.text || ((_a3 = symbolById(v.sym)) == null ? void 0 : _a3.name) || "Fahrzeug";
}
function parkVehicle() {
  if (!prefs.myVeh) return vehicleDlg(parkVehicle);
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
  const st2 = body.querySelector(".gps-state");
  watch = navigator.geolocation.watchPosition((p) => {
    if (!best || p.coords.accuracy <= best.acc) best = { ll: [+p.coords.latitude.toFixed(7), +p.coords.longitude.toFixed(7)], acc: p.coords.accuracy };
    const a = Math.round(best.acc);
    st2.innerHTML = `Standort gefunden: Genauigkeit <b>± ${a} m</b>${a > 30 ? ' <span class="warn">– noch ungenau, kurz warten</span>' : " ✓"}`;
    if (fixBtn) fixBtn.disabled = false;
  }, (err) => {
    st2.textContent = err.code === 1 ? "Standortzugriff verweigert – bitte in den iPad-Einstellungen (Datenschutz › Ortungsdienste) erlauben." : "Standort konnte nicht ermittelt werden.";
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
  if (!navigator.geolocation) return toast("Standort nicht verfügbar");
  toast("Standort wird ermittelt…");
  navigator.geolocation.getCurrentPosition((p) => {
    const ll = [p.coords.latitude, p.coords.longitude];
    locLayer.clearLayers();
    L.circle(ll, { radius: p.coords.accuracy, color: "#0a84ff", weight: 1, fillOpacity: 0.1, interactive: false }).addTo(locLayer);
    L.circleMarker(ll, { radius: 7, color: "#fff", weight: 3, fillColor: "#0a84ff", fillOpacity: 1, interactive: false }).addTo(locLayer);
    map.setView(ll, Math.max(map.getZoom(), 18));
  }, () => toast("Standort konnte nicht ermittelt werden"), { enableHighAccuracy: true, timeout: 15e3 });
}
function objText(o) {
  if (o.kind === "symbol") {
    const n = symbolById(o.sym).name;
    return n + (o.text && o.text !== n ? " " + o.text : "") + (o.label ? " – " + o.label : "");
  }
  return (KIND_NAME2[o.kind] || o.kind) + (o.label ? ": " + o.label : "");
}
function buildLog() {
  const p = $("#logPanel");
  p.innerHTML = `<div class="panel-head"><h3>Einsatzverlauf</h3><button class="icon-btn" data-act="close">✕</button></div>
    <div class="log-list"></div>
    <form class="log-add"><input class="input" placeholder="Lagemeldung / Maßnahme eintragen…" autocomplete="off"><button class="btn primary">+</button></form>`;
  p.querySelector("[data-act=close]").onclick = () => {
    document.body.classList.remove("log-open");
    setTimeout(() => map.invalidateSize(), 260);
  };
  p.querySelector("form").addEventListener("submit", (e) => {
    e.preventDefault();
    const i2 = p.querySelector("form input");
    const text = i2.value.trim();
    if (!text) return;
    i2.value = "";
    commit((ev) => ev.log.push({ id: uid(), t: Date.now(), text }));
  });
  p.querySelector(".log-list").addEventListener("click", (e) => {
    const row = e.target.closest("[data-id]");
    if (!row) return;
    if (row.dataset.type === "obj") {
      const o = find(row.dataset.id);
      if (!o) return;
      if (o.ll) map.setView(o.ll, Math.max(map.getZoom(), 17));
      else map.fitBounds(L.polyline(o.pts).getBounds(), { maxZoom: 18, padding: [60, 60] });
      editObj(o.id);
    } else editLog(row.dataset.id);
  });
}
function editLog(id) {
  const l = S.e.log.find((x) => x.id === id);
  if (!l) return;
  const body = `<form class="form"><label>Zeitpunkt<input class="input" type="datetime-local" name="t" value="${toLocalInput(l.t)}"></label>
    <label>Eintrag<textarea class="input" name="text" rows="3">${esc(l.text)}</textarea></label></form>`;
  sheet({
    title: "Eintrag bearbeiten",
    body,
    buttons: [
      { label: "Löschen", cls: "danger", onClick: () => commit((e) => {
        e.log = e.log.filter((x) => x.id !== id);
      }) },
      { label: "Fertig", cls: "primary", onClick: (api2) => {
        const f = new FormData(api2.body.querySelector("form"));
        commit((e) => {
          const x = e.log.find((y) => y.id === id);
          x.text = f.get("text").trim();
          if (f.get("t") !== toLocalInput(x.t)) {
            const t = new Date(f.get("t")).getTime();
            if (!isNaN(t)) x.t = t;
          }
        });
      } }
    ]
  });
}
function timelineEntries() {
  var _a3, _b2;
  const lim = (_b2 = (_a3 = S.view) == null ? void 0 : _a3.t) != null ? _b2 : Infinity;
  return [
    ...S.e.log.filter((l) => l.t <= lim).map((l) => ({ id: l.id, t: l.t, type: "log", text: l.text })),
    ...OBJ().map((o) => ({ id: o.id, t: o.t, type: "obj", text: objText(o), o }))
  ].sort((a, b) => a.t - b.t);
}
function renderLog() {
  const list = $("#logPanel .log-list");
  if (!list) return;
  const rows = timelineEntries();
  let lastDay = "";
  list.innerHTML = rows.map((r) => {
    const day = new Date(r.t).toDateString();
    const dayHead = day !== lastDay ? `<div class="log-day">${new Date(r.t).toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit", year: "numeric" })}</div>` : "";
    lastDay = day;
    const ic = r.type === "obj" ? r.o.kind === "symbol" ? symbolSVG(r.o.sym, { text: r.o.text }) : `<span class="dot" style="background:${r.o.color}"></span>` : '<span class="dot msg"></span>';
    return `${dayHead}<div class="log-row" data-id="${r.id}" data-type="${r.type}" data-t="${r.t}">
      <span class="log-time">${fmtTime(r.t)}</span><span class="log-ic">${ic}</span><span class="log-text">${esc(r.text)}</span></div>`;
  }).join("") || '<div class="hint">Noch keine Einträge.</div>';
  list.scrollTop = list.scrollHeight;
}
async function exportMap(asBlob = false) {
  var _a3, _b2, _c;
  if (!asBlob) toast("Export wird erstellt…", 4e3);
  const size = map.getSize(), W = size.x, H2 = size.y;
  const HEAD = 76, SIDE = Math.round(clamp(W * 0.34, 300, 420)), SC = 2;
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
      ctx3.globalAlpha = (_a3 = im.opacity) != null ? _a3 : 1;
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
  const stand = (_c = (_b2 = S.view) == null ? void 0 : _b2.t) != null ? _c : Date.now();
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
  ctx3.fillText("Lage: " + fmtDateTime(stand), W + SIDE - 18, 34);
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
  drawSide(ctx3, W, HEAD, SIDE, H2, stand);
  const blob = await new Promise((r) => cv.toBlob(r, asBlob ? "image/jpeg" : "image/png", 0.85));
  if (asBlob) return blob;
  const d = new Date(stand);
  await shareOrDownload(blob, `${safeName(S.e.title)}_Lage_${d.toISOString().slice(0, 16).replace(/[:T]/g, "-")}.png`);
}
async function mapReportBlob() {
  const v = $("#mapView"), off = !["map", "present"].includes(document.body.dataset.mode);
  if (off) v.classList.add("offscreen");
  const keep = inited2 ? { c: map.getCenter(), z: map.getZoom() } : null;
  try {
    if (!inited2) openMap();
    else map.invalidateSize();
    const m = S.e.map, pts = m.objects.flatMap((o) => o.ll ? [o.ll] : o.pts || []);
    if (pts.length) map.fitBounds(L.latLngBounds(pts), { animate: false, padding: [70, 70], maxZoom: 19 });
    await new Promise((r) => setTimeout(r, 400));
    return await exportMap(true);
  } finally {
    if (keep) map.setView(keep.c, keep.z, { animate: false });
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
        const at2 = o.kind === "area" ? P(areaLabelAt(o)) : pts[Math.floor(pts.length / 2)];
        pill(ctx3, o.label, at2[0], at2[1], 13, "#111", "rgba(255,255,255,.9)");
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
  var _a3;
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
  const wc = (_a3 = S.e.weather) == null ? void 0 : _a3.cur;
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
function drawSide(ctx3, W, top, SW, H2, stand) {
  ctx3.fillStyle = "#f5f6f8";
  ctx3.fillRect(W, top, SW, H2);
  ctx3.fillStyle = "#111";
  ctx3.font = "700 16px Helvetica, Arial";
  ctx3.fillText("Einsatzverlauf", W + 16, top + 26);
  let y = top + 50;
  const rows = timelineEntries().filter((r) => r.t <= stand);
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
var ESRI, BASES, COLORS, TOOLS4, KIND_NAME2, WEIGHT, SYM_PX, map, objLayer, baseLayers, locLayer, planLayer, hydLayer, afsLayer, foerderLayer, imgLayer, inited2, tool2, placingSym2, placingForce, placeQueue, stroke, find, OBJ, defaultView, locTried, tileErrors, tileNoticeShown, FAVS, FAV_NAME, llArr, secsOn, gasLayer, gasKey, presenting2, brMarkers, vehMarkers, skipSave, HYD_MINZ, HYD_SYM, hydTimer;
var init_mapmode = __esm({
  "js/mapmode.js"() {
    init_afs();
    init_foerder();
    init_state();
    init_symbols();
    init_kraefte();
    init_wetter();
    init_plaene();
    init_icons();
    init_gestures();
    init_hydranten();
    init_detect();
    init_floormode();
    init_util();
    ESRI = "https://server.arcgisonline.com/ArcGIS/rest/services";
    BASES = {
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
    COLORS = [
      ["#c8102e", "Rot"],
      ["#0057b8", "Blau"],
      ["#ffd500", "Gelb"],
      ["#009640", "Grün"],
      ["#ff7f00", "Orange"],
      ["#7a1fa2", "Violett"],
      ["#111111", "Schwarz"],
      ["#ffffff", "Weiß"]
    ];
    TOOLS4 = [
      { id: "select", icon: "hand", label: "Bewegen" },
      { id: "symbol", icon: "symbol", label: "Zeichen" },
      { id: "arrow", icon: "arrow", label: "Pfeil" },
      { id: "line", icon: "line", label: "Linie" },
      { id: "barrier", icon: "barrier", label: "Absperrung" },
      { id: "area", icon: "area", label: "Bereich" },
      { id: "free", icon: "free", label: "Freihand" },
      { id: "building", icon: "wall", label: "Gebäude" },
      { id: "text", icon: "text", label: "Text" }
    ];
    KIND_NAME2 = { arrow: "Pfeil", line: "Linie", barrier: "Absperrung", area: "Bereich", free: "Skizze", text: "Text" };
    WEIGHT = { arrow: 6, line: 5, barrier: 7, free: 4, area: 3 };
    SYM_PX = { s: 34, m: 46, l: 64 };
    baseLayers = [];
    imgLayer = null;
    inited2 = false;
    tool2 = "select";
    placingSym2 = null;
    placingForce = null;
    placeQueue = [];
    stroke = null;
    find = (id) => S.e.map.objects.find((o) => o.id === id);
    OBJ = () => {
      var _a3;
      return ((_a3 = S.view) == null ? void 0 : _a3.objects) || S.e.map.objects;
    };
    defaultView = false;
    locTried = /* @__PURE__ */ new Set();
    tileErrors = 0;
    tileNoticeShown = false;
    FAVS = ["el", BR_SYM, "schadenstelle", "brand-entst", "brand", "brand-voll"];
    FAV_NAME = { schadenstelle: "Schadensort", "brand-entst": "Brand (Entstehung)", brand: "Brand", "brand-voll": "Vollbrand" };
    llArr = (ll) => [+ll.lat.toFixed(7), +ll.lng.toFixed(7)];
    secsOn = () => !!S.e && !S.e.afs && document.body.dataset.level === "gross";
    window.addEventListener("lk:showSec", (ev) => {
      var _a3;
      const areas = (((_a3 = S.e) == null ? void 0 : _a3.map.objects) || []).filter((o) => o.kind === "area" && o.sec === ev.detail);
      window.dispatchEvent(new CustomEvent("lk:mode", { detail: "map" }));
      if (!areas.length) return;
      setTimeout(() => {
        resizeMap();
        map.fitBounds(L.latLngBounds(areas.flatMap((o) => o.pts)), { padding: [60, 60], maxZoom: 19 });
      }, 80);
    });
    gasLayer = null;
    gasKey = "";
    presenting2 = () => document.body.dataset.mode === "present";
    brMarkers = /* @__PURE__ */ new Map();
    vehMarkers = /* @__PURE__ */ new Map();
    skipSave = false;
    HYD_MINZ = 15;
    HYD_SYM = { uh: "UH", ueh: "ÜH", wh: "WH", rohr: "SR", h: "H", saug: "S", tank: "LB", teich: "LT" };
    hydTimer = 0;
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
      function parseFax(text) {
        const out = { nr: "", schlagwort: "", stichwort: "", strasse: "", ort: "", objekt: "", mitteiler: "", einsatzmittel: "", bemerkung: "" };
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
          out.nr = take2(got, "nr")[0] || values.find((v) => /^[A-Z]{1,3}\s?\d[\d.]*\s+\d{4,}/.test(v)) || "";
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
          const extra = [...take2(got, "abschnitt"), ...take2(got, "plan").map((v) => "Plan " + v), ...take2(got, "station").map((v) => "Station " + v)];
          for (const v of values) {
            if (!ort && /^\d{5}\b/.test(v)) ort = v;
            else if (!str) str = v;
            else extra.push(v);
          }
          out.strasse = str;
          out.ort = ort;
          out.objekt = extra.join(", ");
        }
        {
          const { got, values } = fields(sec.grund);
          let sw = take2(got, "schlagwort")[0] || "", st2 = take2(got, "stichwort")[0] || "";
          for (const v of values) {
            if (!st2 && /^[A-Z]{1,4}\s?\d{1,2}\b.{0,12}$/.test(v) && !v.includes("#")) st2 = v;
            else if (!sw) sw = v;
          }
          out.schlagwort = sw;
          out.stichwort = st2;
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
init_mapmode();
init_floormode();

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
  const seen = seenList();
  if (seen.includes(id)) return;
  localStorage.setItem(SEEN, JSON.stringify([...seen, id].slice(-200)));
  playFiveTone();
}

// js/app.js
init_kraefte();
init_wetter();
init_plaene();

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
      var _a3;
      return (((_a3 = r.search) == null ? void 0 : _a3.n) || 0) > 0;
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
  if (!e || !prefs.recMin || S.view) return;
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
    const list = (await listSnaps(eid2).catch(() => [])).slice().reverse();
    let lastDay = "";
    body.innerHTML = `<div class="rec-head">
        <label>Automatisch aufzeichnen
          <select class="input" name="rec">${INTERVALS.map((m) => `<option value="${m}" ${m === prefs.recMin ? "selected" : ""}>${m ? `alle ${m} Minuten` : "aus"}</option>`).join("")}</select></label>
        <button class="btn primary" data-a="now">Jetzt aufzeichnen</button></div>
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
  var _a3;
  S.view = snap;
  (_a3 = recState.onView) == null ? void 0 : _a3.call(recState, snap);
}
function leaveSnap() {
  var _a3;
  if (!S.view) return;
  S.view = null;
  (_a3 = recState.onView) == null ? void 0 : _a3.call(recState, null);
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
    var _a3;
    const a = (_a3 = e.target.closest("[data-rec]")) == null ? void 0 : _a3.dataset.rec;
    if (!a) return;
    if (a === "prev") stepSnap(-1);
    if (a === "next") stepSnap(1);
    if (a === "list") recordDlg();
    if (a === "live") leaveSnap();
  });
}

// js/app.js
init_icons();
init_rooms();
init_afs();

// js/freemap.js
init_state();
init_util();
init_mapmode();
init_hydranten();
init_icons();
init_plaene();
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
  else map2.invalidateSize();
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
  if (!prev) return;
  const v = prefs.freeMap || {}, key2 = BASES[v.base] ? v.base : "hybrid";
  if (key2 !== prevKey) {
    prevBase.forEach((l) => l.remove());
    prevKey = key2;
    prevBase = BASES[key2].layers.map((d) => L.tileLayer(d.url, { maxNativeZoom: d.maxNativeZoom, maxZoom: 21, crossOrigin: d.cors ? "anonymous" : void 0 }).addTo(prev));
  }
  prev.invalidateSize();
  prev.setView(v.c || START.c, Math.min(v.z || START.z, 16), { animate: false });
}
window.addEventListener("resize", () => {
  if (prev && document.body.dataset.screen === "home") {
    clearTimeout(prev._rt);
    prev._rt = setTimeout(refreshPreview, 200);
  }
});
function init4() {
  var _a3;
  map2 = L.map("freeMapEl", { zoomControl: false, zoomSnap: 0, zoomDelta: 0.5, maxZoom: 21, minZoom: 3, tap: false, boxZoom: false });
  map2.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
  L.control.scale({ imperial: false, position: "bottomright", maxWidth: 160 }).addTo(map2);
  map2.createPane("hyd").style.zIndex = 380;
  hydLayer2 = L.layerGroup().addTo(map2);
  locLayer2 = L.layerGroup().addTo(map2);
  planLayer2 = L.layerGroup().addTo(map2);
  drawPlans(planLayer2, true);
  setBase2(((_a3 = prefs.freeMap) == null ? void 0 : _a3.base) || "hybrid");
  const v = prefs.freeMap || {};
  map2.setView(v.c || START.c, v.z || START.z);
  map2.on("moveend", () => {
    const c = map2.getCenter();
    prefs.freeMap = { ...prefs.freeMap, c: [c.lat, c.lng], z: map2.getZoom() };
    savePrefs();
    clearTimeout(hydTimer2);
    hydTimer2 = setTimeout(drawHyd2, 150);
  });
  drawHyd2();
  const fabs = $("#freeMapFabs");
  fabs.innerHTML = `<button class="fab" data-a="search" title="Adresse suchen">${ICON.search}</button>
    <button class="fab" data-a="base" title="Kartenart">${ICON.layers}</button>
    <button class="fab" data-a="locate" title="Mein Standort">${ICON.locate}</button>`;
  fabs.addEventListener("click", (e) => {
    var _a4;
    const a = (_a4 = e.target.closest("[data-a]")) == null ? void 0 : _a4.dataset.a;
    if (a === "search") search();
    if (a === "base") baseDlg();
    if (a === "locate") locate2();
  });
  $("#freeMapBack").addEventListener("click", close);
}
function setBase2(key2) {
  if (!BASES[key2]) key2 = "hybrid";
  baseLayers2.forEach((l) => l.remove());
  baseLayers2 = BASES[key2].layers.map((d) => L.tileLayer(d.url, { maxNativeZoom: d.maxNativeZoom, maxZoom: 21, attribution: d.attr, crossOrigin: d.cors ? "anonymous" : void 0 }).addTo(map2));
  prefs.freeMap = { ...prefs.freeMap, base: key2 };
  savePrefs();
}
function baseDlg() {
  var _a3;
  const cur = ((_a3 = prefs.freeMap) == null ? void 0 : _a3.base) || "hybrid";
  const sh = sheet({ title: "Kartenart", body: `<div class="list">${Object.entries(BASES).filter(([k]) => k !== "none").map(([k, b]) => `<button class="list-btn ${k === cur ? "on" : ""}" data-k="${k}">${esc(b.name)}</button>`).join("")}</div>
    <label class="check"><input type="checkbox" name="hyd" ${prefs.hydrants !== false ? "checked" : ""}> Hydranten und Rettungstreffpunkte (OpenStreetMap) anzeigen</label>` });
  sh.body.addEventListener("click", (e) => {
    var _a4;
    const k = (_a4 = e.target.closest("[data-k]")) == null ? void 0 : _a4.dataset.k;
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
    near([+x.lat, +x.lon]).then((ok) => ok && drawHyd2(false)).catch(() => {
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
init_wetter();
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
  tick2();
  setInterval(tick2, 1e3);
  renderWx();
  loadWx(false);
  setInterval(() => loadWx(false), 6e4);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) loadWx(false);
  });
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
  var _a3, _b2, _c;
  const el2 = $("#homeInfo [data-wx]");
  if (!el2) return;
  const wx = prefs.homeWx, c = wx == null ? void 0 : wx.cur;
  if (!c) {
    el2.innerHTML = `<span class="hi-muted">${loading2 ? "Wetter wird geladen…" : "Wetter nicht verfügbar – antippen zum Laden"}</span>`;
    return;
  }
  const num3 = (v) => String(v).replace(".", ",");
  const al = (_a3 = wx.alerts) == null ? void 0 : _a3[0];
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
  var _a3;
  return (_a3 = prefs.saverMin) != null ? _a3 : 5;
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

// js/unit.js
init_state();
init_util();
init_sync();
init_symbols();
init_kraefte();
init_e2e();
init_qr();
init_afs();

// js/fe2.js
init_state();
init_util();
init_kraefte();
init_sync();
init_e2e();

// js/faxocr.js
var norm = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/[^A-Z]/g, "");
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
    const w = norm(line);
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
  const words = [...line.match(/[A-ZÄÖÜ]{2,}(?:\s?[A-ZÄÖÜ]{2,})?/g) || [], ...line.match(/[A-ZÄÖÜ]{2,}/g) || []].map(norm).filter((w) => w.length >= 6 && w.length <= 15);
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
  const key2 = norm(m[1]);
  let best = null, bs = 0;
  for (const [k, l] of LABELS) {
    const s = Math.max(sim(key2, l), key2.length >= 4 && l.startsWith(key2) ? 0.9 : 0);
    if (s > bs) {
      bs = s;
      best = k;
    }
  }
  return bs >= 0.6 ? [best, m[2].trim()] : null;
}
var onlyLabel = (v) => /^[A-Za-zÄÖÜäöüß.\- ]{3,16}[:;|ı!]?$/.test(v.trim()) && LABELS.some(([, l]) => sim(norm(v), l) >= 0.75 || norm(v).length >= 4 && l.startsWith(norm(v)));
var junk = (l) => {
  const t = l.replace(/\s/g, "");
  return !t || /(www\.|https?:|\.(de|com|bayern|net)\b)/i.test(l) || (t.match(/[A-Za-zÄÖÜäöüß0-9]/g) || []).length / t.length < 0.7;
};
var clean = (s) => String(s || "").replace(/\s+/g, " ").replace(/^[\s:;|ı.,-]+|[\s:;|ı,-]+$/g, "").trim();
var UNIT_RX = /^(Florian|Fl\.?|FL|Rotkreuz|RK|Kater|Heros|Akkon|Johannes|Sama|Pelikan|Christoph|Polizei|Pol|THW|Heros|ELRD|OrgL|LNA|KBR|KBI|KBM|KDT|[A-ZÄÖÜ]{1,3}\s?-\s?[A-ZÄÖÜ]{1,2})\b/i;
var isMittel = (t) => !/[:]$/.test(t) && !/^(TMO|DMO)\b|=/i.test(t) && (UNIT_RX.test(t) || /\d{1,3}\s*\/\s*\d{1,2}\b/.test(t));
var mittelName = (t) => clean(t.replace(DT, "").replace(/\s*[:;]\s*$/, "")).replace(/\s*\/\s*/g, "/").replace(/,/g, " ");
function parseAlarmFax(text) {
  const out = { nr: "", schlagwort: "", stichwort: "", strasse: "", ort: "", objekt: "", mitteiler: "", einsatzmittel: "", bemerkung: "", prio: "" };
  let sec = "kopf", mittel = [], bem = [], koord = [], kNext = false, fbOrt = "", fbStr = "";
  let pending = [], hnr = "", funk2 = [];
  const phone = (t) => /^[+\d][\d\s/()-]{5,}$/.test(t);
  const fits = (k, t) => {
    var _a3;
    return (_a3 = {
      fax: phone(t),
      ruf: phone(t),
      nr: /^[A-Z]{1,3}\s?\d/.test(t) && !phone(t),
      einsatz: /^[A-Z]{1,3}\s?\d/.test(t) && !phone(t),
      termin: /\d{1,2}\.\d{1,2}\.\d{2,4}/.test(t),
      ort: /\b\d{5}\b/.test(t),
      prio: /^\D{0,2}[1-3]\b/.test(t) && t.length < 8,
      hausnr: /^\d{1,4}\s?[a-z]?(\s?[-/]\s?\d{1,4})?$/i.test(t),
      strasse: !/\b\d{5}\b/.test(t) && !phone(t),
      name: !phone(t),
      koord: /\d{5}/.test(t),
      schlagwort: !phone(t)
    }[k]) != null ? _a3 : true;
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
      const h = v.match(/^(.*?)\s+Hs\.?\s*Nr\.?\s*[:;|ı!]?\s*(.*)$/i) || v.match(/^(.*?)\s+Haus[^:;|ı!]*[:;|ı!]\s*(.*)$/i) || v.match(/^(.*?)\s+Haus\S*\s+(.*)$/i);
      out.strasse || (out.strasse = h ? clean(h[1] + " " + h[2]) : v);
    } else if (k === "ort") {
      const m = v.match(/(\d{5})\s+(.+)/);
      let o = m ? m[1] + " " + m[2] : v;
      const p = o.split(/\s+[-–]\s+/);
      if (p.length === 2 && sim(norm(p[0].replace(/^\d+/, "")), norm(p[1])) > 0.7) o = p[0];
      out.ort || (out.ort = clean(o));
    } else if (k === "objekt") out.objekt || (out.objekt = v);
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
    const kv = splitLabel(line.trim());
    const plz = !kv && sec !== "kopf" && sec !== "mitteiler" && line.match(/\b([0-9]{5})\s+([A-ZÄÖÜ][a-zäöüß]{2,}[^,;]*)/);
    if (plz && !fbOrt) fbOrt = clean(plz[1] + " " + plz[2].split(/\s+[-–]\s+/)[0]);
    if (!kv && sec === "ort" && !fbStr && /(stra(ß|ss|b)e|str\.|weg|platz|gasse|ring|allee|\bSt\s?\d)/i.test(line) && !plz) fbStr = clean(line.replace(/^\S{0,9}\s*[:;.,]?\s+/, "").replace(/\s+Haus\S*\s*[:;|ı!.,]?\s*/i, " "));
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
      if (!["alarmiert", "abschnitt", "station"].includes(k)) pending.push(k);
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
  if (hnr && out.strasse && !/\d/.test(out.strasse)) out.strasse += " " + hnr;
  if (koord.length) {
    out.koordText = clean(koord.join(" "));
    out.koord = parseKoord(out.koordText);
  }
  return out;
}
var RAD = Math.PI / 180;
function tmInv(E2, N, a, f, lon0, k0, FE) {
  const e2 = f * (2 - f), ep2 = e2 / (1 - e2), x = (E2 - FE) / k0;
  const M = N / k0, mu = M / (a * (1 - e2 / 4 - 3 * e2 * e2 / 64 - 5 * e2 ** 3 / 256));
  const e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2));
  const p1 = mu + (3 * e1 / 2 - 27 * e1 ** 3 / 32) * Math.sin(2 * mu) + (21 * e1 * e1 / 16 - 55 * e1 ** 4 / 32) * Math.sin(4 * mu) + 151 * e1 ** 3 / 96 * Math.sin(6 * mu) + 1097 * e1 ** 4 / 512 * Math.sin(8 * mu);
  const C1 = ep2 * Math.cos(p1) ** 2, T1 = Math.tan(p1) ** 2, N1 = a / Math.sqrt(1 - e2 * Math.sin(p1) ** 2);
  const R1 = a * (1 - e2) / (1 - e2 * Math.sin(p1) ** 2) ** 1.5, D = x / N1;
  const lat = p1 - N1 * Math.tan(p1) / R1 * (D * D / 2 - (5 + 3 * T1 + 10 * C1 - 4 * C1 * C1 - 9 * ep2) * D ** 4 / 24 + (61 + 90 * T1 + 298 * C1 + 45 * T1 * T1 - 252 * ep2 - 3 * C1 * C1) * D ** 6 / 720);
  const lon = (D - (1 + 2 * T1 + C1) * D ** 3 / 6 + (5 - 2 * C1 + 28 * T1 - 3 * C1 * C1 + 8 * ep2 + 24 * T1 * T1) * D ** 5 / 120) / Math.cos(p1);
  return [lat / RAD, lon0 + lon / RAD];
}
function dhdnToWgs([lat, lon]) {
  const a = 6377397155e-3, f = 1 / 299.1528128, e2 = f * (2 - f), p = lat * RAD, l = lon * RAD;
  const Nn = a / Math.sqrt(1 - e2 * Math.sin(p) ** 2);
  const X = Nn * Math.cos(p) * Math.cos(l), Y = Nn * Math.cos(p) * Math.sin(l), Z = Nn * (1 - e2) * Math.sin(p);
  const s = 1 + 67e-7, as = RAD / 3600, rx = 0.202 * as, ry = 0.045 * as, rz = -2.455 * as;
  const X2 = 598.1 + s * (X - rz * Y + ry * Z), Y2 = 73.7 + s * (rz * X + Y - rx * Z), Z2 = 418.2 + s * (-ry * X + rx * Y + Z);
  const A2 = 6378137, F3 = 1 / 298.257223563, E2 = F3 * (2 - F3), P = Math.hypot(X2, Y2);
  let la = Math.atan2(Z2, P * (1 - E2));
  for (let i2 = 0; i2 < 6; i2++) {
    const n = A2 / Math.sqrt(1 - E2 * Math.sin(la) ** 2);
    la = Math.atan2(Z2 + E2 * n * Math.sin(la), P);
  }
  return [la / RAD, Math.atan2(Y2, X2) / RAD];
}
var inDE = ([la, lo]) => la > 47 && la < 55.2 && lo > 5.5 && lo < 15.5;
function num2(s) {
  s = s.replace(/[oO]/g, "0").replace(/[lI|]/g, "1").replace(/\s/g, "");
  if (/^\d{1,3}([.,]\d{3}){2,}([.,]\d{1,3})?$/.test(s)) {
    const m = s.match(/^(.*?)([.,]\d{1,3})?$/);
    const dec = m[2] && !/^[.,]\d{3}$/.test(m[2]) ? m[2] : "";
    return parseFloat((dec ? s.slice(0, -dec.length) : s).replace(/[.,]/g, "") + (dec ? "." + dec.slice(1) : ""));
  }
  return parseFloat(s.replace(",", "."));
}
function parseKoord(text) {
  const t = String(text || "");
  const nums = (t.match(/\d[\d.,]*\d|\d/g) || []).map(num2).filter((n) => isFinite(n));
  const dec = nums.filter((n) => n % 1 !== 0 && n > 5 && n < 56);
  if (dec.length >= 2) {
    let [a, b] = dec;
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
  const ok = new Uint8Array(n);
  for (let i2 = 0; i2 < n; i2++) ok[i2] = L3[i2] >= thr && Sa[i2] < 0.28 ? 1 : 0;
  const lab = new Int32Array(n).fill(-1);
  let best = -1, bestN = 0, id = 0;
  for (let s0 = 0; s0 < n; s0++) {
    if (!ok[s0] || lab[s0] >= 0) continue;
    const st2 = [s0];
    lab[s0] = id;
    let cnt = 0;
    while (st2.length) {
      const p = st2.pop();
      cnt++;
      const px = p % gw, py = p / gw | 0;
      for (const q of [px > 0 ? p - 1 : -1, px < gw - 1 ? p + 1 : -1, py > 0 ? p - gw : -1, py < gh - 1 ? p + gw : -1]) if (q >= 0 && ok[q] && lab[q] < 0) {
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
  const R2 = { x: Math.max(0, (x0 - m) * sc), y: Math.max(0, (y0 - m) * sc) };
  R2.w = Math.min(full.width, (x1 + 1 + m) * sc) - R2.x;
  R2.h = Math.min(full.height, (y1 + 1 + m) * sc) - R2.y;
  R2.inside = (fx, fy) => {
    const py = Math.min(gh - 1, Math.max(0, fy / sc | 0)), px = fx / sc;
    for (let j = Math.max(0, py - 1); j <= Math.min(gh - 1, py + 1); j++) if (R0[j] >= 0 && px >= L0[j] - 1 && px <= R0[j] + 2) return true;
    return false;
  };
  return R2;
}
async function prepare(file, soft = false, rot = 0) {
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
  const pap = findPaper(full), R2 = pap || { x: 0, y: 0, w: full.width, h: full.height };
  const k = Math.min(3, (soft ? 1500 : 2200) / R2.w);
  const cv = document.createElement("canvas");
  cv.width = Math.round(R2.w * k);
  cv.height = Math.round(R2.h * k);
  const cx = cv.getContext("2d", { willReadFrequently: true });
  cx.imageSmoothingQuality = "high";
  cx.drawImage(full, R2.x, R2.y, R2.w, R2.h, 0, 0, cv.width, cv.height);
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
      const fx2 = Math.min(bw - 1.001, Math.max(0, (x + 0.5) * bw / W - 0.5)), x0 = fx2 | 0, tx3 = fx2 - x0, o = y0 * bw + x0;
      const bg = (P[o] * (1 - tx3) + P[o + 1] * tx3) * (1 - ty) + (P[o + bw] * (1 - tx3) + P[o + bw + 1] * tx3) * ty;
      const i2 = (y * W + x) * 4, l = 0.299 * d[i2] + 0.587 * d[i2 + 1] + 0.114 * d[i2 + 2];
      if (pap && !pap.inside(x / W * R2.w + R2.x, y / H2 * R2.h + R2.y)) {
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
  busy6 = true;
  try {
    const [w, cv] = await Promise.all([getWorker(progress2), prepare(file)]);
    let best = (await w.recognize(cv)).data.text, bq = faxQuality(best);
    if (faxReadable(bq)) return best;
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
    busy6 = false;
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
    if (w === worker && !busy6) {
      worker = null;
      await w.terminate();
    }
  } catch (e) {
    worker = null;
  }
}
var busy6 = false;
var TOK = (s) => String(s || "").split(/\s+/).filter(Boolean);
var OK2 = /^(Nr\.?|am|an|im|in|zu|de|St\.?|VU|RD|NA|BMA|BMZ|THL|ABC|RTW|KTW|NEF|HLF|LF|TLF|DLK|ELW|MTW|RW|GW|KdoW|PKW|LKW|OG|EG|UG|DG|KG|ÜH|UH|WH)$/;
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
var faxReadable = (q) => q.labels >= 3 && q.junk < 0.35;
var fieldOk = (v) => !v || junkShare(v) <= 0.25 && !/[\\|]/.test(v);

// js/fe2.js
var ctx2 = null;
var cfg = null;
var cfgT = 0;
var busy7 = false;
var again2 = false;
var waiting = [];
var AUTO_MAX = 60 * 6e4;
function initFe2(c) {
  ctx2 = c;
}
var UID = () => ctx2.unit().id;
var ROOM = () => UID() + ":fe2";
var EC = { name: "ECDH", namedCurve: "P-256" };
var enc = new TextEncoder();
var toB642 = (u8) => {
  let s = "";
  for (let i2 = 0; i2 < u8.length; i2 += 32768) s += String.fromCharCode(...u8.subarray(i2, i2 + 32768));
  return btoa(s);
};
var fromB642 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
var b64url = (u8) => toB642(u8).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
var hhmm2 = (t) => new Date(t).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
var sha256 = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");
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
var TPL = {
  alarm: ["stichwort", "schlagwort", "strasse", "hausnr", "plz", "ort", "ortsteil", "objekt", "lat", "lng", "einsatzmittel", "nr", "prio", "text"],
  status: [["art", "status"], "fz", "status", "nr"],
  fahrzeug: [["art", "fahrzeug"], "fz", "nr"]
};
var names = (c, f) => {
  var _a3, _b2;
  return String((_b2 = (_a3 = c == null ? void 0 : c.map) == null ? void 0 : _a3[f]) != null ? _b2 : FIELDS.find((x) => x[0] === f)[2]).split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
};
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
  const art = get2("art").toLowerCase(), fz = get2("fz"), st2 = get2("status");
  if (/status|fms/.test(art)) return "status";
  if (/fahrzeug|nach|buch|zusatz|vehicle|unit|einheit/.test(art)) return "book";
  if (/alarm|einsatz/.test(art)) return "alarm";
  const alarmy = ["stichwort", "schlagwort", "strasse", "ort", "text", "lat"].some((f) => get2(f));
  if (fz && /\d/.test(st2) && !alarmy) return "status";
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
  const { data, error } = await ctx2.sb().rpc("lk_fe2_get", { p_unit: UID() });
  if (error) {
    cfg = null;
    cfgT = 0;
    return { _err: error };
  }
  cfg = data ? await open(data).catch(() => null) : null;
  cfgT = Date.now();
  return cfg;
}
async function saveCfg(c) {
  const pub = c ? { kty: c.priv.kty, crv: c.priv.crv, x: c.priv.x, y: c.priv.y } : null;
  const { error } = await ctx2.sb().rpc("lk_fe2_setup", { p_unit: UID(), p_hash: c ? await sha256(c.token) : null, p_pub: pub, p_cfg: c ? await seal(c) : null });
  if (error) throw error;
  cfg = c;
  cfgT = Date.now();
}
async function newCfg(old) {
  const kp = await crypto.subtle.generateKey(EC, true, ["deriveBits"]);
  const priv = await crypto.subtle.exportKey("jwk", kp.privateKey);
  return { priv, token: b64url(crypto.getRandomValues(new Uint8Array(32))), map: (old == null ? void 0 : old.map) || {}, since: Date.now() };
}
async function openAlarm(d, c) {
  if ((d == null ? void 0 : d.e2e) !== 2) throw new Error("Format");
  const priv = await crypto.subtle.importKey("jwk", { ...c.priv, key_ops: ["deriveBits"] }, EC, false, ["deriveBits"]);
  const epkRaw = fromB642(d.epk);
  const epk = await crypto.subtle.importKey("raw", epkRaw, EC, false, []);
  const bits = await crypto.subtle.deriveBits({ name: "ECDH", public: epk }, priv, 256);
  const hk = await crypto.subtle.importKey("raw", bits, "HKDF", false, ["deriveKey"]);
  const key2 = await crypto.subtle.deriveKey({ name: "HKDF", hash: "SHA-256", salt: epkRaw, info: enc.encode("lk-fe2") }, hk, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
  const p = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB642(d.iv) }, key2, fromB642(d.c));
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
async function settle(w, ok) {
  if (ok) {
    made.add(w.id);
    await take(w.id);
  } else {
    failed.add(w.id);
    await release(w);
  }
  ctx2.notify();
}
var inE = () => {
  var _a3;
  const a = ctx2.active();
  return !!(a && S.e && !S.e.closed && ((_a3 = S.e.sync) == null ? void 0 : _a3.room) === a.room);
};
var norm2 = (v) => String(v || "").toLowerCase().replace(/\s+/g, " ").trim();
function onHint(p) {
  if ((p == null ? void 0 : p.s) && !inE()) return;
  checkFe2();
}
async function checkFe2() {
  var _a3, _b2;
  if (!(ctx2 == null ? void 0 : ctx2.fixed())) {
    if (waiting.length) {
      waiting = [];
      renderWaiting();
    }
    return;
  }
  if (busy7) {
    again2 = true;
    return;
  }
  busy7 = true;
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
      const kind = kindOf(a.p, c), at2 = a.at || r.u;
      if (kind === "test") {
        if (await take(r.id)) {
          toast(`FE2-Testalarm empfangen (${hhmm2(at2)}) – die Verbindung funktioniert`, 6e3);
          ctx2.notify();
        }
        continue;
      }
      if (kind === "status" || kind === "book") {
        if (!inE()) continue;
        const u = mapUpdate(a.p, c);
        if (at2 < (S.e.created || 0) - 10 * 6e4 || u.nr && ((_a3 = S.e.alarm) == null ? void 0 : _a3.nr) && norm2(u.nr) !== norm2(S.e.alarm.nr)) {
          await take(r.id);
          continue;
        }
        if (await take(r.id)) updates.push({ kind, u, at: at2 });
        continue;
      }
      const al = mapAlarm(a.p, c);
      if (inE() && al.nr && norm2(al.nr) === norm2((_b2 = S.e.alarm) == null ? void 0 : _b2.nr)) {
        if (await take(r.id)) updates.push({ kind: "book", u: { fz: al.einsatzmittel.split(/\s*,\s*/).filter(Boolean) }, at: at2 });
        continue;
      }
      list.push({ id: r.id, at: at2, r: al });
    }
    if (updates.length && inE()) commit((e) => {
      for (const x of updates) applyUpdate(e, x);
    });
    waiting = list;
    const last2 = list[list.length - 1];
    if (last2 && !failed.has(last2.id) && prefs.fe2Auto !== false && !ctx2.active() && !S.e && Date.now() - last2.at < AUTO_MAX) {
      waiting = list.slice(0, -1);
      if (await claim(last2.id)) {
        renderWaiting();
        let ok = false;
        try {
          ok = await ctx2.create(last2.r, last2.at, true);
        } catch (err) {
          console.error("FE2-Alarm anlegen:", err);
        }
        await settle(last2, ok);
        if (!ok) {
          waiting = list;
          renderWaiting();
          toast(`FE2-Alarm konnte hier nicht angelegt werden: ${summary(last2.r)} – bitte auf der Startseite anlegen`, 15e3);
        }
        return;
      }
    }
    renderWaiting();
    if (list.length && S.e) toast(`Neuer FE2-Alarm: ${summary(list[list.length - 1].r)} – auf der Startseite anlegen`, 8e3);
  } finally {
    busy7 = false;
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
var FUNK_TYP = [[/^10$/, "KdoW"], [/^11$/, "ELW 1"], [/^12$/, "ELW 2"], [/^14$/, "MTW"], [/^2\d$/, "TLF 3000"], [/^3\d$/, "DLK 23-12"], [/^4\d$/, "LF 20"], [/^61$/, "RW"]];
function findForce2(e, name) {
  const n = norm2(name), list = (e.forces || []).filter((f) => !f.person);
  const ex = (e.forces || []).find((f) => norm2(f.fe2) === n || norm2(f.name) === n);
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
function newForce(e, name, status, t) {
  var _a3;
  const m = name.match(/(\d{1,2})\/\d{1,2}/), typ = m && ((_a3 = FUNK_TYP.find(([rx]) => rx.test(m[1]))) == null ? void 0 : _a3[1]) || "";
  const d = TYPES[typ] || [0, 1, 2, 0];
  const pr = personRole(name);
  const f = { id: uid(), t, typ, name, org: "fw", staerke: d.slice(0, 3), pa: d[3], status, sec: null, funk: "", auftrag: "", fe2: name, ...pr ? personFields(pr) : {} };
  if (status !== "anfahrt") f.ankunft = t;
  (e.forces || (e.forces = [])).push(f);
  return f;
}
function applyUpdate(e, { kind, u, at: at2 }) {
  const t = Math.min(at2 || Date.now(), Date.now());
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
    const bar2 = document.getElementById("unitBar");
    if (!bar2) return;
    box = document.createElement("div");
    box.id = "fe2Bar";
    box.className = "fe2-bar";
    bar2.after(box);
    box.addEventListener("click", onWaitingClick);
  }
  box.innerHTML = waiting.map((w) => `<div class="fe2-alarm" data-id="${esc(w.id)}"><span class="fe2-tag">FE2-Alarm ${hhmm2(w.at)}</span>
    <b>${esc(summary(w.r))}</b><span class="fe2-act"><button class="btn small primary" data-f="new">Als Einsatz anlegen</button><button class="btn small" data-f="drop">Verwerfen</button></span></div>`).join("");
  box.hidden = !waiting.length;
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
  let ok = false;
  try {
    ok = await ctx2.create(w.r, w.at, false, async () => {
      claimed = await claim(w.id);
      waiting = waiting.filter((x) => x !== w);
      renderWaiting();
      return claimed;
    });
  } catch (err) {
    console.error("FE2-Alarm anlegen:", err);
  }
  if (!claimed) return;
  await settle(w, ok);
  if (!ok) {
    toast("Einsatz konnte nicht angelegt werden – der Alarm steht wieder auf der Startseite", 8e3);
    checkFe2();
  }
}
var fnUrl = () => `${prefs.sb.url.replace(/\/+$/, "")}/functions/v1/fe2-alarm`;
var adminUrl = (c, kind = "alarm") => `${fnUrl()}?k=${c.token}` + TPL[kind].map((f) => Array.isArray(f) ? `&${names(c, f[0])[0] || f[0]}=${f[1]}` : `&${names(c, f)[0] || f}=[${FIELDS.find((x) => x[0] === f)[1].replace(/\s*\(.*\)$/, "").replace(/ bei Status.*$/, "")}]`).join("");
var allUrls = (c) => `1) Alarm (Hausalarm-Schleife):
${adminUrl(c)}

2) Statusmeldung eines eigenen Fahrzeugs (bei jedem Statuswechsel):
${adminUrl(c, "status")}

3) Fahrzeug bucht sich auf den Einsatz (ohne Status):
${adminUrl(c, "fahrzeug")}`;
async function fe2Dlg() {
  if (!(ctx2 == null ? void 0 : ctx2.admin())) return toast("Die FE2-Anbindung kann nur ein Admin einrichten", 4e3);
  const c = await loadCfg(true);
  if (c == null ? void 0 : c._err) {
    const missing = /lk_fe2|function|schema cache|does not exist/i.test(c._err.message || "");
    return toast(missing ? "Bitte zuerst das aktuelle SQL im Supabase SQL Editor ausführen (⋯ → Supabase-Verbindung einrichten → SQL kopieren)" : sbError(c._err), 9e3);
  }
  if (!c) {
    const sh2 = sheet({
      title: "FE2-Alarmierung",
      body: `<div class="hint">Alamos FE2 kann bei jedem Alarm eine Adresse aufrufen (Baustein <b>„URL öffnen“</b>). Damit landet der Alarm automatisch auf den Tablets: Das erste Stammgerät, auf dem die App offen ist, legt den Einsatz an und bucht alle Tablets ein.</div>
      <div class="hint">Der Alarm wird auf dem Server sofort verschlüsselt. Lesen können ihn nur die Stammgeräte dieser Einheit. Vorher müssen das aktuelle SQL ausgeführt und die Funktion <b>fe2-alarm</b> in Supabase angelegt sein (siehe Anleitung).</div>`,
      buttons: [{ label: "Abbrechen" }, { label: "Einrichten", cls: "primary", onClick: () => {
        setup();
      } }]
    });
    return sh2;
  }
  const auto = prefs.fe2Auto !== false;
  const sh = sheet({ title: "FE2-Alarmierung", wide: true, body: `<div class="hint">Eingerichtet seit ${new Date(c.since || Date.now()).toLocaleDateString("de-DE")}. Diese Adressen bekommt der FE2-Admin (Baustein „URL öffnen“): eine für den Alarm, eine für Statusmeldungen der eigenen Fahrzeuge, eine für Fahrzeuge, die sich auf den Einsatz buchen. Die Teile in [eckigen Klammern] ersetzt er durch die passenden FE2-Platzhalter, nicht benötigte Teile darf er weglassen. <b>Die Adressen enthalten den Zugangsschlüssel – nur an den Admin weitergeben.</b></div>
    <textarea class="input mono fe2-url" rows="12" readonly>${esc(allUrls(c))}</textarea>
    <div class="row wrap"><button class="btn" data-a="copy">Adresse kopieren</button><button class="btn" data-a="share">Teilen…</button><button class="btn" data-a="test">Testalarm senden</button></div>
    <div class="list">
      <button class="list-btn" data-a="auto">Auf diesem Tablet Einsatz automatisch anlegen: <b>${auto ? "an" : "aus"}</b></button>
      <button class="list-btn" data-a="map">Zuordnung der FE2-Parameter anpassen</button>
      <button class="list-btn" data-a="renew">Neuen Zugangsschlüssel erzeugen (alte Adresse wird ungültig)</button>
      <button class="list-btn danger" data-a="off">FE2-Anbindung ausschalten</button></div>` });
  sh.body.addEventListener("click", async (ev) => {
    var _a3, _b2, _c;
    const a = (_a3 = ev.target.closest("[data-a]")) == null ? void 0 : _a3.dataset.a;
    if (!a) return;
    const url = allUrls(c);
    if (a === "copy") return (_b2 = navigator.clipboard) == null ? void 0 : _b2.writeText(url).then(() => toast("Adressen kopiert"), () => toast("Kopieren nicht möglich – bitte markieren"));
    if (a === "share") {
      if (navigator.share) navigator.share({ title: "FE2 → Führungsassistent", text: url }).catch(() => {
      });
      else (_c = navigator.clipboard) == null ? void 0 : _c.writeText(url).then(() => toast("Adresse kopiert"));
      return;
    }
    if (a === "test") return sendTest(c);
    sh.close();
    if (a === "auto") {
      prefs.fe2Auto = !auto;
      savePrefs();
      toast(`Automatisch anlegen auf diesem Tablet: ${prefs.fe2Auto ? "an" : "aus"}`);
      fe2Dlg();
    }
    if (a === "map") mapDlg(c);
    if (a === "renew" && await confirmDlg("Neuen Zugangsschlüssel erzeugen? Die bisherige Adresse in FE2 funktioniert dann nicht mehr – der Admin muss die neue Adresse eintragen.", "Erzeugen", true)) setup(c);
    if (a === "off" && await confirmDlg("FE2-Anbindung ausschalten? Alarme aus FE2 werden dann abgewiesen, offene Alarme gelöscht.", "Ausschalten", true)) {
      try {
        await saveCfg(null);
        toast("FE2-Anbindung ausgeschaltet");
      } catch (err) {
        toast(sbError(err), 6e3);
      }
    }
  });
}
async function setup(old) {
  try {
    const c = await newCfg(old);
    await saveCfg(c);
    toast("FE2-Anbindung eingerichtet", 3e3);
    fe2Dlg();
  } catch (err) {
    toast(/lk_fe2|function|schema cache/i.test(err.message || "") ? "Bitte zuerst das aktuelle SQL im Supabase SQL Editor ausführen" : sbError(err), 9e3);
  }
}
async function sendTest(c) {
  try {
    const r = await fetch(`${fnUrl()}?k=${encodeURIComponent(c.token)}&test=1`, { cache: "no-store" });
    if (r.ok) toast("Testalarm gesendet – gleich sollte „FE2-Testalarm empfangen“ erscheinen", 5e3);
    else if (r.status === 404) toast("Funktion „fe2-alarm“ nicht gefunden – bitte in Supabase anlegen (siehe Anleitung)", 8e3);
    else if (r.status === 401) toast("Supabase verlangt eine Anmeldung: bei der Funktion „fe2-alarm“ „Verify JWT“ ausschalten", 9e3);
    else toast(`Testalarm fehlgeschlagen (Fehler ${r.status})`, 6e3);
  } catch (e) {
    toast("Funktion nicht erreichbar – Internet oder Supabase prüfen", 6e3);
  }
}
function mapDlg(c) {
  const body = document.createElement("form");
  body.className = "form";
  body.onsubmit = (e) => e.preventDefault();
  body.innerHTML = `<div class="hint">Je Feld die Namen der Parameter in der FE2-Adresse, durch Komma getrennt (der erste Name wird in der Vorlage verwendet). Gilt für alle Stammgeräte.</div>` + FIELDS.map(([f, l, d]) => {
    var _a3, _b2;
    return `<label>${esc(l)}<input class="input mono" name="${f}" value="${esc((_b2 = (_a3 = c.map) == null ? void 0 : _a3[f]) != null ? _b2 : d)}" autocomplete="off" autocapitalize="off" spellcheck="false"></label>`;
  }).join("");
  sheet({ title: "Zuordnung der FE2-Parameter", body, wide: true, buttons: [
    { label: "Abbrechen" },
    { label: "Standard", onClick: async () => {
      try {
        await saveCfg({ ...c, map: {} });
        toast("Standard-Zuordnung");
        fe2Dlg();
      } catch (err) {
        toast(sbError(err), 6e3);
      }
    } },
    { label: "Speichern", cls: "primary", onClick: async () => {
      const f = new FormData(body), map3 = {};
      for (const [k, , d] of FIELDS) {
        const v = String(f.get(k) || "").trim();
        if (v && v !== d) map3[k] = v;
      }
      try {
        await saveCfg({ ...c, map: map3 });
        toast("Zuordnung gespeichert");
        fe2Dlg();
      } catch (err) {
        toast(sbError(err), 6e3);
      }
    } }
  ] });
}

// js/unit.js
var sb3 = null;
var chU = null;
var active = null;
var activeU = 0;
var online = [];
var members = [];
var ustate = "off";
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
var U = () => prefs.unit;
var ROOM2 = () => U().id + ":unit";
var unitReady = () => {
  var _a3;
  return !!(((_a3 = U()) == null ? void 0 : _a3.id) && configured() && ustate === "ok");
};
var myUid = () => sb3 == null ? void 0 : sb3._uid;
var isHost = () => !!active && !!myUid() && active.host === myUid();
var pendingCount = () => isFixed() ? members.filter((m) => m.status === "pending").length : 0;
var notHost = () => {
  var _a3, _b2;
  return !!active && ((_b2 = (_a3 = S.e) == null ? void 0 : _a3.sync) == null ? void 0 : _b2.room) === active.room && !isHost();
};
var isFixed = () => {
  var _a3;
  return ustate === "ok" && ["admin", "lead", "fixed"].includes((_a3 = U()) == null ? void 0 : _a3.role);
};
var isAdmin = () => {
  var _a3;
  return ustate === "ok" && ["admin", "fixed"].includes((_a3 = U()) == null ? void 0 : _a3.role);
};
var RN = { admin: "Admin", lead: "Führungskraft", fixed: "Stammgerät (alt)", guest: "Gast" };
var roleName = (r) => RN[r] || "Gerät";
function myName() {
  var _a3;
  const v = prefs.myVeh;
  if (prefs.devName) return prefs.devName;
  if (v) return v.label || v.text || ((_a3 = symbolById(v.sym)) == null ? void 0 : _a3.name) || "Fahrzeug";
  return "Tablet " + prefs.devId.slice(0, 4).toUpperCase();
}
var hhmm3 = (t) => new Date(t).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
async function initUnit(hooks4) {
  app = hooks4;
  initFe2({
    sb: () => sb3,
    unit: U,
    fixed: () => isFixed(),
    admin: () => isAdmin(),
    active: () => active,
    notify: () => chU == null ? void 0 : chU.send({ type: "broadcast", event: "unit", payload: { type: "fe2" } }).catch(() => {
    }),
    create: (r, at2, auto, claim2) => {
      var _a3;
      return (_a3 = app.alarm) == null ? void 0 : _a3.call(app, r, at2, auto, claim2);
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
    if (isFixed()) {
      loadMembers();
      if (document.visibilityState === "visible") checkFe2();
    }
  }, 3e4);
}
async function connectUnit() {
  var _a3;
  disconnectUnit();
  if (!((_a3 = U()) == null ? void 0 : _a3.id) || !configured()) return render4();
  ustate = "busy";
  uerr = "";
  render4();
  try {
    sb3 = await api();
  } catch (err) {
    return fail(sbError(err));
  }
  if (U().uid && U().uid === sb3._uid) {
    const { data: me, error: e0 } = await sb3.from("lk_members").select("status").eq("unit", U().id).eq("uid", sb3._uid);
    if (!e0 && !(me == null ? void 0 : me.length)) {
      removed();
      return;
    }
  }
  const { data, error } = await sb3.rpc("lk_join", { p_unit: U().id, p_key: U().key, p_dev: myName() });
  if (error) {
    if (/ungültig|unbekannt/i.test(error.message) && U().role === "guest") {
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
  prefs.unit = { ...U(), name: data.name, role: data.role, uid: sb3._uid };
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
  chU = sb3.channel(`lk:${U().id}:u`, { config: { private: true, broadcast: { self: false }, presence: { key: myUid() } } });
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
  var _a3;
  if (!sb3 || ustate !== "pending") return clearInterval(poll);
  const { data } = await sb3.from("lk_members").select("status,role").eq("unit", U().id).eq("uid", myUid());
  const st2 = (_a3 = data == null ? void 0 : data[0]) == null ? void 0 : _a3.status;
  if (st2 === "ok") {
    clearInterval(poll);
    toast("Freigegeben – dieses Tablet ist jetzt mit der Einheit verbunden", 4e3);
    await connectUnit();
    follow(true);
  }
  if (st2 === "blocked") {
    clearInterval(poll);
    unitLost();
    ustate = "blocked";
    render4();
  }
  if (!st2 && U().role === "guest") {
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
}
async function refresh() {
  var _a3;
  if (!((_a3 = U()) == null ? void 0 : _a3.id) || !configured()) return;
  if (ustate !== "ok") return connectUnit();
  const { data, error } = await sb3.from("lk_members").select("status").eq("unit", U().id).eq("uid", myUid());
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
var ACC_PREFS = ["myVeh", "guestAs", "asU", "devName", "saverMin", "recMin", "einsatzTon", "hydrants", "homeWx", "level"];
async function pushAccPrefs() {
  var _a3;
  if (((_a3 = U()) == null ? void 0 : _a3.kind) !== "device" || !sb3 || ustate !== "ok") return;
  const o = {};
  for (const k of ACC_PREFS) if (prefs[k] !== void 0) o[k] = prefs[k];
  const j = JSON.stringify(o);
  if (j === prefs.accPrefsSent) return;
  let enc2;
  try {
    enc2 = await seal(o);
  } catch (e) {
    return;
  }
  const { error } = await sb3.rpc("lk_acc_prefs", { p_unit: U().id, p_blob: enc2 });
  if (!error) {
    prefs.accPrefsSent = j;
    savePrefs();
  }
}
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
function guestDone() {
  var _a3, _b2, _c, _d;
  const n = ((_a3 = U()) == null ? void 0 : _a3.name) || "Einheit";
  if (vehicleActive()) stopVehicle();
  if (((_c = (_b2 = S.e) == null ? void 0 : _b2.sync) == null ? void 0 : _c.unit) === ((_d = U()) == null ? void 0 : _d.id)) app.home();
  leave(true);
  toast(`Gastzugang bei „${n}“ beendet – die Verbindung wurde getrennt`, 6e3);
}
function removed() {
  var _a3, _b2, _c, _d, _e;
  const n = ((_a3 = U()) == null ? void 0 : _a3.name) || "Einheit";
  if (vehicleActive()) stopVehicle();
  if (((_c = (_b2 = S.e) == null ? void 0 : _b2.sync) == null ? void 0 : _c.unit) === ((_d = U()) == null ? void 0 : _d.id)) app.home();
  leave(((_e = U()) == null ? void 0 : _e.role) === "guest");
  toast(`Dieses Tablet wurde aus der Einheit „${n}“ entfernt oder das Konto wurde gelöscht. Zum erneuten Beitritt bitte mit einem Benutzerkonto anmelden.`, 7e3);
}
function lostAccess() {
  var _a3, _b2, _c;
  if (((_b2 = (_a3 = S.e) == null ? void 0 : _a3.sync) == null ? void 0 : _b2.unit) === ((_c = U()) == null ? void 0 : _c.id)) {
    toast("Zugriff auf die Einheit wurde beendet", 5e3);
    app.home();
  }
}
function track2() {
  var _a3, _b2;
  if (!chU || ustate !== "ok") return;
  chU.track({ uid: myUid(), name: myName(), role: U().role, room: ((_b2 = (_a3 = S.e) == null ? void 0 : _a3.sync) == null ? void 0 : _b2.room) || null, at: Date.now() }).catch(() => {
  });
}
async function loadMembers() {
  const { data } = await sb3.from("lk_members").select("uid,name,role,status,updated").eq("unit", U().id);
  if (data) {
    members = data;
    render4();
    window.dispatchEvent(new Event("lk:afs"));
  }
}
async function fetchActive() {
  if (!sb3 || ustate !== "ok") return;
  const { data, error } = await sb3.from("lk_items").select("id,data,u,deleted").eq("room", ROOM2()).in("id", ["active"]);
  if (error) return;
  const r = data == null ? void 0 : data[0];
  if (r) setActive(r.deleted ? null : await open(r.data).catch(() => null), r.u);
  else setActive(null, 1);
}
function onMsg(p) {
  if ((p == null ? void 0 : p.type) === "active") open(p.data).then((d) => setActive(d, p.u), () => {
  });
  if ((p == null ? void 0 : p.type) === "members") refresh();
  if ((p == null ? void 0 : p.type) === "as" && p.uid === myUid()) pullAs();
  if ((p == null ? void 0 : p.type) === "fe2") onHint(p);
}
function setActive(a, u) {
  var _a3, _b2;
  if (u < activeU) return;
  const prev2 = active;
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
  if (!a && (prev2 == null ? void 0 : prev2.room) && ((_b2 = (_a3 = S.e) == null ? void 0 : _a3.sync) == null ? void 0 : _b2.room) === prev2.room) {
    toast(`Einsatz „${prev2.title}“ wurde vom Host beendet`, 5e3);
    app.home();
    return;
  }
  if (a && prev2 && prev2.room === a.room && prev2.host !== a.host) {
    toast(a.host === myUid() ? "Du bist jetzt Host dieses Einsatzes" : `Host ist jetzt ${a.hostName}`, 4e3);
  }
  follow();
}
async function follow(force = false, forceFull = false) {
  var _a3, _b2, _c;
  if (ustate !== "ok" || !(active == null ? void 0 : active.room) || ((_b2 = (_a3 = S.e) == null ? void 0 : _a3.sync) == null ? void 0 : _b2.room) === active.room || following === active.room) return;
  if (!force && prefs.unitFollowed === active.room) return;
  if (active.afs && ((_c = prefs.guestAs) == null ? void 0 : _c.kind) === "veh" && !forceFull) {
    prefs.unitFollowed = active.room;
    savePrefs();
    return openVehicle({ room: active.room, title: active.title, as: prefs.guestAs, myUid: myUid(), onEnd: () => app.home() });
  }
  following = active.room;
  prefs.unitFollowed = active.room;
  savePrefs();
  toast(`Eingebucht in Einsatz „${active.title}“`, 4e3);
  try {
    await join(active.room, U().id, (id) => {
      app.open(id);
      addAsForce();
    });
  } finally {
    following = null;
  }
}
var ROLES = ["KBR", "KBI", "KBM", "Kommandant (KDT)", "stv. Kommandant", "Einsatzleiter", "Verbandsführer", "Zugführer", "Gruppenführer", "Fachberater", "Örtl. Einsatzleiter (ÖEL)", "Pressesprecher", "Sonstige"];
var WORK = ["Lagekartenführer", "Melder", "Führungsassistent", "Führungsgehilfe", "Dokumentation", "Sachgebiet (S1–S6)", "Sonstige"];
var AS_KIND = { veh: "Fahrzeug", person: "Person", work: "Nur mitarbeiten" };
var asText = (g) => g ? `${AS_KIND[g.kind] || ""}: ${[g.label, g.typ].filter(Boolean).filter((x, i2, a) => a.indexOf(x) === i2).join(" · ")}` : "nicht eingetragen";
function asDlg(opt = {}) {
  return new Promise((res) => {
    let done = false;
    const cur = opt.cur || {};
    const sh = sheet({ title: opt.assign ? `${opt.who || "Tablet"} zuordnen` : "Als Einheit eintragen", body: `<div class="hint">${opt.assign ? "Das Tablet übernimmt die Zuordnung, sobald es online ist, auch dauerhaft für künftige Einsätze." : opt.guest ? "<b>Gast-Tablet:</b> Bitte zuerst eintragen, wer sich anmeldet. Damit wirst du in der Kräfteübersicht des Einsatzes geführt und kannst freigegeben werden." : "Wofür wird dieses Tablet genutzt? Die Angabe gilt dauerhaft und lässt sich unter <b>Einheit</b> ändern."}</div>
      <div class="list"><button class="list-btn" data-k="veh">🚒 Als Fahrzeug (Fahrzeugtyp und Funkrufname)</button>
      <button class="list-btn" data-k="person">👤 Als Person / Führungskraft (z. B. KBM, Kommandant)</button>
      <button class="list-btn" data-k="work">🗂️ Nur mitarbeiten (z. B. Lagekartenführer, Melder) – kein Eintrag in den Kräften</button></div>` });
    sh.onClose = () => {
      if (!done) res(null);
    };
    sh.body.addEventListener("click", (ev) => {
      var _a3, _b2;
      const k = (_a3 = ev.target.closest("[data-k]")) == null ? void 0 : _a3.dataset.k;
      if (!k) return;
      done = true;
      sh.close();
      const key2 = cur.key || Math.random().toString(36).slice(2, 10);
      if (k === "veh") {
        const value = opt.assign ? cur.kind === "veh" ? { sym: cur.sym, text: cur.typ, label: cur.label, key: key2 } : { key: key2 } : null;
        (_b2 = app.vehicle) == null ? void 0 : _b2.call(app, (v) => {
          if (!v) return res(null);
          if (v === true) v = prefs.myVeh;
          res((v == null ? void 0 : v.label) ? { kind: "veh", typ: v.text || "", label: v.label, key: v.key || key2, sym: v.sym } : null);
        }, {
          required: true,
          title: opt.assign ? `${opt.who || "Tablet"}: Fahrzeug` : "Als Fahrzeug eintragen",
          ok: "Weiter",
          hint: "Fahrzeug und Funkrufnamen mit Ort eintragen (z. B. Florian Taufkirchen 40/1).",
          ...opt.assign ? { value, onSave: (o) => o } : {}
        });
      } else formDlg(k, cur.kind === k ? cur : {}, key2, res);
    });
  });
}
function formDlg(kind, p, key2, res) {
  const list = kind === "person" ? ROLES : WORK;
  const body = document.createElement("form");
  body.className = "form";
  body.onsubmit = (e) => e.preventDefault();
  body.innerHTML = `<label>Funktion<select class="input" name="typ">${list.map((r) => `<option ${r === p.typ ? "selected" : ""}>${esc(r)}</option>`).join("")}</select></label>
    <label>Name bzw. Funkrufname${kind === "work" ? " (freiwillig)" : ""}<input class="input" name="label" value="${esc(p.label && p.label !== p.typ ? p.label : "")}" placeholder="${kind === "person" ? "z. B. Kater Erding 1/1 oder KBM Müller" : "z. B. Max Mustermann"}"></label>`;
  let done = false;
  const sh = sheet({ title: kind === "person" ? "Als Person eintragen" : "Nur mitarbeiten", body, buttons: [
    { label: "Abbrechen" },
    { label: "Weiter", cls: "primary", onClick: () => {
      const f = new FormData(body), label = f.get("label").trim(), typ = f.get("typ");
      if (!label && kind === "person") {
        toast("Bitte Name oder Funkrufnamen eintragen", 3500);
        return false;
      }
      done = true;
      res({ kind, typ, label: label || typ, key: key2 });
    } }
  ] });
  sh.onClose = () => {
    if (!done) res(null);
  };
}
function applyAs(as, u = Date.now()) {
  var _a3, _b2;
  prefs.guestAs = as;
  prefs.asU = u;
  prefs.devName = [as.label, as.typ].filter(Boolean).filter((x, i2, a) => a.indexOf(x) === i2).join(" · ");
  if (as.kind === "veh") prefs.myVeh = { key: ((_a3 = prefs.myVeh) == null ? void 0 : _a3.key) || as.key, sym: as.sym || ((_b2 = prefs.myVeh) == null ? void 0 : _b2.sym) || "fw-hlf", text: as.typ || "", label: as.label };
  else delete prefs.myVeh;
  savePrefs();
}
async function announceName() {
  var _a3;
  if (sb3 && ((_a3 = U()) == null ? void 0 : _a3.id) && ustate === "ok") await sb3.rpc("lk_join", { p_unit: U().id, p_key: U().key, p_dev: myName() }).then(() => {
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
  var _a3;
  const as = await asDlg({ cur: prefs.guestAs });
  if (!as) return;
  applyAs(as);
  await announceName();
  toast(`Dieses Tablet: ${asText(as)}`, 3500);
  if (S.e) {
    delete ((_a3 = prefs).asIn || (_a3.asIn = {}))[S.e.id];
    savePrefs();
    addAsForce();
  }
}
async function assignAs(m) {
  const cur = m.uid === myUid() ? prefs.guestAs : await fetchAs(m.uid);
  const as = await asDlg({ assign: true, cur, who: m.name });
  if (!as) return;
  if (m.uid === myUid()) {
    applyAs(as);
    await announceName();
    return toast(`Dieses Tablet: ${asText(as)}`);
  }
  let enc2;
  try {
    enc2 = await seal(as);
  } catch (err) {
    return toast(err.message, 6e3);
  }
  const { error } = await sb3.from("lk_items").upsert([{ unit: U().id, room: ROOM2(), id: "as:" + m.uid, kind: "unit", data: enc2, u: Date.now(), deleted: false }]);
  if (error) return toast(sbError(error), 5e3);
  chU == null ? void 0 : chU.send({ type: "broadcast", event: "unit", payload: { type: "as", uid: m.uid } }).catch(() => {
  });
  toast(`${m.name}: ${asText(as)} – wird übernommen, sobald das Tablet online ist`, 4500);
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
  var _a3, _b2;
  const v = prefs.myVeh, e = S.e;
  if (!(v == null ? void 0 : v.label) || !((_a3 = e == null ? void 0 : e.forces) == null ? void 0 : _a3.length) || e.closed || ((_b2 = U()) == null ? void 0 : _b2.role) === "guest") return;
  if (e.forces.some((f) => f.vehKey === v.key)) return;
  const f0 = matchForce(e, v.label);
  if (!f0) return;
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
  var _a3, _b2, _c;
  const g = prefs.guestAs, e = S.e, guest = ((_a3 = U()) == null ? void 0 : _a3.role) === "guest";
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
  const u = Date.now();
  let enc2;
  try {
    enc2 = await seal(a);
  } catch (err) {
    toast(err.message, 6e3);
    return false;
  }
  const { error } = await sb3.from("lk_items").upsert([{ unit: U().id, room: ROOM2(), id: "active", kind: "unit", data: enc2, u, deleted: !a }]);
  if (error) {
    toast("Einheit nicht erreichbar: " + error.message, 5e3);
    return false;
  }
  chU == null ? void 0 : chU.send({ type: "broadcast", event: "unit", payload: { type: "active", data: enc2, u } }).catch(() => {
  });
  setActive(a, u);
  return true;
}
var notifyMembers = () => chU == null ? void 0 : chU.send({ type: "broadcast", event: "unit", payload: { type: "members" } }).catch(() => {
});
async function beforeNew() {
  if (!unitReady()) return "local";
  await fetchActive();
  if (!active) return "new";
  return new Promise((res) => sheet({
    title: "Es läuft bereits ein Einsatz",
    body: `<div class="unit-active"><b>${esc(active.title)}</b>${active.ort ? `<span>${esc(active.ort)}</span>` : ""}<span>seit ${hhmm3(active.started)} · Host: ${esc(active.hostName)}</span></div>
      <div class="hint">Solange dieser Einsatz offen ist, arbeiten alle Tablets der Einheit darin. Ein neuer Einsatz kann erst nach dem Beenden für alle gestartet werden.</div>`,
    buttons: [
      { label: "Nur lokal (Übung)", onClick: () => res("local") },
      { label: "Abbrechen", onClick: () => res(null) },
      { label: "Beitreten", cls: "primary", onClick: () => {
        res("join");
        follow(true);
      } }
    ]
  }));
}
async function startForUnit(e) {
  e.sync = { room: U().id + ":" + newRoom(), unit: U().id };
  saveEinsatz(e);
  prefs.unitFollowed = e.sync.room;
  savePrefs();
  localStorage.removeItem("lk:sync:" + e.id);
  await connect(e);
  const ok = await writeActive({ room: e.sync.room, title: e.title, ort: e.ort || "", started: Date.now(), host: myUid(), hostName: myName(), ...e.afs ? { afs: true } : {} });
  if (ok) toast("Einsatz für die Einheit gestartet – alle Tablets werden eingebucht", 4e3);
  setTimeout(fetchActive, 2500);
}
async function endForAll() {
  var _a3, _b2;
  if (!active) return;
  if (!await confirmDlg(`Einsatz „${active.title}“ für alle Tablets beenden? Die Daten bleiben auf allen Geräten gespeichert, die Kopie auf dem Server wird gelöscht. Gast-Tablets werden komplett getrennt.`, "Beenden", true)) return;
  const t = active.title, room2 = active.room;
  if (((_b2 = (_a3 = S.e) == null ? void 0 : _a3.sync) == null ? void 0 : _b2.room) === active.room) commit((e) => e.log.push({ id: uid(), t: Date.now(), text: `Einsatz beendet (${myName()})` }));
  await new Promise((r) => setTimeout(r, 800));
  await beforeEnd(room2);
  if (await writeActive(null)) {
    if (isFixed()) await sb3.rpc("lk_end_guests", { p_unit: U().id });
    await sb3.from("lk_items").delete().eq("unit", U().id).in("room", [room2, room2 + ":fs"]);
    notifyMembers();
    toast(`Einsatz „${t}“ beendet`);
    app.home();
  }
}
async function handover(d) {
  var _a3, _b2;
  if (!active) return;
  if (((_b2 = (_a3 = S.e) == null ? void 0 : _a3.sync) == null ? void 0 : _b2.room) === active.room) commit((e) => e.log.push({ id: uid(), t: Date.now(), text: `Host an ${d.name} übergeben` }));
  await writeActive({ ...active, host: d.uid, hostName: d.name });
}
async function takeover() {
  var _a3, _b2;
  if (!active) return;
  if (!await confirmDlg(`Host-Rolle von ${active.hostName} übernehmen? (z. B. wenn das Host-Tablet ausgefallen ist)`, "Übernehmen")) return;
  if (((_b2 = (_a3 = S.e) == null ? void 0 : _a3.sync) == null ? void 0 : _b2.room) === active.room) commit((e) => e.log.push({ id: uid(), t: Date.now(), text: `Host übernommen von ${myName()}` }));
  await writeActive({ ...active, host: myUid(), hostName: myName() });
}
async function setMember(m, status) {
  var _a3, _b2;
  const { error } = await sb3.rpc("lk_set_member", { p_unit: U().id, p_uid: m.uid, p_status: status });
  if (error) return toast(error.message, 4e3);
  const txt2 = { ok: "freigegeben", blocked: "gesperrt", pending: "Freigabe entzogen" }[status];
  if (((_b2 = (_a3 = S.e) == null ? void 0 : _a3.sync) == null ? void 0 : _b2.room) && (active == null ? void 0 : active.room) === S.e.sync.room) commit((e) => e.log.push({ id: uid(), t: Date.now(), text: `Tablet ${m.name} ${txt2}` }));
  notifyMembers();
  await loadMembers();
  toast(`${m.name}: ${txt2}`);
}
async function inviteLink(kind) {
  const { data, error } = await sb3.rpc("lk_keys", { p_unit: U().id, p_renew: false });
  if (error) {
    toast(error.message, 4e3);
    return null;
  }
  const key2 = kind === "fixed" ? data.fixed_key : data.guest_key;
  return `${location.origin + location.pathname}#unit=${encodeURIComponent(U().id)}&k=${key2}&n=${encodeURIComponent(U().name)}&e=${U().ek}${kind === "guest" ? "&g=1" : ""}&sb=${encodeURIComponent(btoa(prefs.sb.url + "|" + prefs.sb.key))}`;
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
      const [url, key2] = atob(decodeURIComponent(sbm[1])).split("|");
      if (url && key2) prefs.sb = { url, key: key2 };
    } catch (e) {
    }
  }
  prefs.unit = { id: decodeURIComponent(m[1]), key: k[1], ek: ek[1], name: n ? decodeURIComponent(n[1]) : "Einheit", role: null };
  delete prefs.unitActive;
  delete prefs.unitFollowed;
  active = null;
  activeU = 0;
  savePrefs();
  if (!configured()) return setupDlg(() => connectUnit());
  await connectUnit();
  if (ustate === "ok") {
    toast(`Einheit „${U().name}“: dieses Tablet ist als ${U().role === "fixed" ? "Stammgerät" : "Gast"} verbunden`, 4e3);
    follow(true);
  } else if (ustate === "pending") toast("Beitritt angefragt – ein Stammgerät der Einheit muss dieses Tablet freigeben", 5e3);
  else if (ustate === "invalid") toast("Einladungslink ungültig oder erneuert", 5e3);
}
async function createUnit() {
  if (!configured()) return setupDlg(createUnit);
  const name = await promptDlg("Neue Einheit", "", "Name, z. B. FF Taufkirchen");
  if (!name) return;
  try {
    sb3 = await api();
  } catch (err) {
    return toast("Anmeldung fehlgeschlagen: " + sbError(err), 9e3);
  }
  const { data, error } = await sb3.rpc("lk_create_unit", { p_name: name, p_dev: myName() });
  if (error) return toast("Fehler: " + error.message, 6e3);
  prefs.unit = { id: data.id, key: data.fixed_key, ek: newKey(), name, role: "fixed" };
  delete prefs.unitActive;
  active = null;
  activeU = 0;
  savePrefs();
  await connectUnit();
  if (ustate === "ok") newAccountDlg({ bootstrap: true });
  else unitDlg();
}
function nameDlg() {
  promptDlg("Name dieses Tablets", prefs.devName || myName(), "z. B. ELW 1 oder Gruppenführer HLF").then(async (v) => {
    if (v == null) return;
    prefs.devName = v;
    savePrefs();
    if (sb3 && U()) await sb3.rpc("lk_join", { p_unit: U().id, p_key: U().key, p_dev: myName() });
    track2();
    notifyMembers();
    unitDlg();
  });
}
function leave(guest = false) {
  var _a3, _b2;
  if (!guest && sb3 && ((_a3 = U()) == null ? void 0 : _a3.id)) sb3.rpc("lk_leave", { p_unit: U().id }).then(() => {
  }, () => {
  });
  if (guest || ((_b2 = U()) == null ? void 0 : _b2.role) === "guest") {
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
  var _a3, _b2, _c;
  if (!((_a3 = U()) == null ? void 0 : _a3.id)) {
    const sh2 = sheet({ title: "Einheit", body: `<div class="hint">Eine <b>Einheit</b> verbindet die Geräte deiner Feuerwehr. Geräte der Einheit melden sich mit einem <b>Benutzerkonto</b> (Name + Passwort) an, das ein Admin angelegt hat. <b>Gast-Tablets</b> (z. B. Nachbarwehr, Kreisbrandmeister) kommen per Gast-Link und müssen freigegeben werden. Startet ein Gerät einen Einsatz, werden alle anderen automatisch eingebucht.</div>
      <div class="list"><button class="list-btn" data-a="login">👤 Mit Benutzerkonto anmelden (Name + Passwort)</button>
      <button class="list-btn" data-a="scan">📷 Als Gast beitreten: Einladungs-QR-Code scannen</button>
      <button class="list-btn" data-a="join">Einladungslink einfügen</button>
      <button class="list-btn" data-a="new">Neue Einheit anlegen (einmalig, auf dem ersten Gerät)</button></div>` });
    sh2.body.addEventListener("click", async (ev) => {
      var _a4;
      const a = (_a4 = ev.target.closest("[data-a]")) == null ? void 0 : _a4.dataset.a;
      if (!a) return;
      sh2.close();
      if (a === "new") createUnit();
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
    const sh2 = sheet({ title: "Einheit " + U().name, body: `<div class="hint">${msg}</div><div class="list">${ustate === "invalid" ? '<button class="list-btn" data-a="login">👤 Mit Benutzerkonto anmelden</button>' : ""}<button class="list-btn" data-a="retry">Erneut prüfen</button><button class="list-btn" data-a="name">Name dieses Tablets: ${esc(myName())}</button><button class="list-btn danger" data-a="leave">Einheit auf diesem Tablet verlassen</button></div>` });
    sh2.body.addEventListener("click", async (ev) => {
      var _a4;
      const a = (_a4 = ev.target.closest("[data-a]")) == null ? void 0 : _a4.dataset.a;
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
    const sh2 = sheet({ title: "Einheit " + U().name, body: `<div class="hint">Dieses Tablet (${roleName(U().role)}) ist gerade <b>${ustate === "busy" ? "beim Verbinden" : ustate === "offline" ? "offline" : "nicht mit der Einheit verbunden"}</b>.${uerr ? `<br>Grund: ${esc(uerr)}` : ""}</div>
      <div class="hint">Die App versucht es selbst erneut. Die Einheit und die Daten auf diesem Tablet bleiben erhalten.</div>
      <div class="list"><button class="list-btn" data-a="retry">Jetzt erneut verbinden</button><button class="list-btn" data-a="name">Name dieses Tablets: ${esc(myName())}</button><button class="list-btn danger" data-a="leave">Einheit auf diesem Tablet verlassen</button></div>` });
    sh2.body.addEventListener("click", async (ev) => {
      var _a4;
      const a = (_a4 = ev.target.closest("[data-a]")) == null ? void 0 : _a4.dataset.a;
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
      if (a === "leave" && await confirmDlg(`Einheit „${U().name}“ auf diesem Tablet verlassen?`, "Verlassen", true)) {
        leave();
        toast("Einheit verlassen");
      }
    });
    return;
  }
  if (isFixed()) await loadMembers();
  const host = isHost(), fixed = isFixed(), admin = isAdmin();
  let info = {};
  if (fixed) try {
    info = (await sb3.rpc("lk_info", { p_unit: U().id })).data || {};
  } catch (e) {
  }
  const canManage = (m) => m.role !== "admin" && (admin || fixed && m.role === "guest");
  const onl = new Set(online.map((o) => o.uid));
  const inE2 = new Set(online.filter((o) => active && o.room === active.room).map((o) => o.uid));
  const list = fixed ? members.slice() : online.map((o) => ({ uid: o.uid, name: o.name, role: o.role, status: "ok" }));
  const order = { pending: 0, ok: 1, blocked: 2 };
  list.sort((a, b) => order[a.status] - order[b.status] || onl.has(b.uid) - onl.has(a.uid) || String(a.name).localeCompare(b.name));
  const st2 = { ok: "verbunden", busy: "verbinde…", err: "nicht erreichbar", offline: "offline", off: "nicht verbunden" }[ustate];
  const row = (m) => `<div class="dev-row ${m.status}" data-uid="${esc(m.uid)}"><span class="sdot ${onl.has(m.uid) ? inE2.has(m.uid) ? "in" : "on" : ""}"></span>
      <b>${esc(m.name || "Tablet")}</b>${m.uid === myUid() ? " <small>(dieses Tablet)</small>" : ""}
      ${active && m.uid === active.host ? '<span class="host-chip">Host</span>' : ""}
      <span class="role-chip ${m.role}">${roleName(m.role)}</span>
      <span class="dev-act">${m.status === "pending" ? '<small class="warn">wartet auf Freigabe</small>' : m.status === "blocked" ? "<small>gesperrt</small>" : `<small>${onl.has(m.uid) ? inE2.has(m.uid) ? "im Einsatz" : "online" : "offline"}</small>`}
      ${canManage(m) && m.uid !== myUid() ? (m.status === "pending" ? '<button class="btn small primary" data-m="ok">Freigeben</button><button class="btn small" data-m="blocked">Ablehnen</button>' : m.status === "ok" ? '<button class="btn small" data-m="blocked">Sperren</button>' : '<button class="btn small" data-m="ok">Entsperren</button>') + '<button class="btn small danger" data-m="remove">Entfernen</button>' : ""}${fixed && m.status === "ok" ? '<button class="btn small" data-m="as">Zuordnen</button>' : ""}</span></div>`;
  const hostCands = list.filter((m) => ["admin", "lead", "fixed"].includes(m.role) && m.status === "ok" && m.uid !== myUid() && onl.has(m.uid));
  const legacy = U().role === "fixed";
  const body = `<div class="hint">Einheit <b>${esc(U().name)}</b> · ${st2} · ${U().acc ? `angemeldet als <b>${esc(U().accName || U().acc)}</b>` : "dieses Tablet"}: ${roleName(U().role)}</div>
    ${legacy && !info.has_admin ? `<div class="hint warn-box"><b>Neu: Benutzerkonten.</b> Lege zuerst dein persönliches Admin-Konto an. Dieses Gerät wird damit angemeldet. Danach legst du unter „Benutzerkonten“ die Konten für Führungskräfte und Geräte an.</div><button class="btn primary" data-a="boot">Admin-Konto anlegen</button>` : ""}
    ${legacy && info.has_admin ? '<div class="hint warn-box">Dieses Gerät nutzt noch einen alten Stammgerät-Link. Bitte mit einem Benutzerkonto anmelden – die alten Links werden bald abgeschaltet.</div><button class="btn primary" data-a="relogin">Mit Benutzerkonto anmelden</button>' : ""}
    ${active ? `<div class="unit-active"><b>${esc(active.title)}</b><span>seit ${hhmm3(active.started)} · Host: ${esc(active.hostName)}${host ? " (dieses Tablet)" : ""}</span></div>` : '<div class="hint">Kein Einsatz offen. Der nächste „Neuer Einsatz“ wird für alle Tablets gestartet.</div>'}
    <h4 class="sub">${fixed ? "Tablets der Einheit" : "Tablets online"}</h4>${fixed && list.filter((m) => m.status === "pending").length > 1 ? `<button class="btn primary" data-a="okall">Alle ${list.filter((m) => m.status === "pending").length} wartenden Geräte freigeben</button>` : ""}${list.map(row).join("") || '<div class="hint">Keine Tablets.</div>'}
    ${active && host && hostCands.length ? `<h4 class="sub">Host übergeben an</h4><div class="row wrap">${hostCands.map((d) => `<button class="btn" data-host="${esc(d.uid)}">${esc(d.name)}</button>`).join("")}</div>` : ""}
    <div class="list">
      ${active && ((_c = (_b2 = S.e) == null ? void 0 : _b2.sync) == null ? void 0 : _c.room) !== active.room ? '<button class="list-btn" data-a="open">Zum laufenden Einsatz</button>' : ""}
      ${active && !host && fixed ? '<button class="list-btn" data-a="take">Host-Rolle übernehmen</button>' : ""}
      ${active && host ? '<button class="list-btn danger" data-a="end">Einsatz für alle beenden</button>' : ""}
      ${legacy && !info.links_off ? '<button class="list-btn" data-a="inv-fixed">Stammgerät hinzufügen (alter Link – besser Benutzerkonto anlegen)</button>' : ""}
      ${fixed && active ? '<button class="list-btn" data-a="inv-guest">Gast-Tablet für diesen Einsatz einladen (Freigabe nötig)</button>' : ""}
      <button class="list-btn" data-a="as">Anmeldung dieses Tablets: ${esc(asText(prefs.guestAs))}</button>
      <button class="list-btn" data-a="name">Name dieses Tablets: ${esc(myName())}</button>
      ${admin ? '<button class="list-btn" data-a="acc">👤 Benutzerkonten verwalten (anlegen, Rolle, sperren, Passwort)</button>' : ""}
      ${admin ? '<button class="list-btn" data-a="fe2">FE2-Alarmierung (Alamos) – Alarme automatisch übernehmen</button>' : ""}
      ${admin ? '<button class="list-btn" data-a="renew">Einladungslinks erneuern (alte Links ungültig)</button>' : ""}
      ${U().role === "admin" && !info.links_off ? `<button class="list-btn" data-a="linksoff">Alte Stammgerät-Links abschalten${info.legacy ? ` (noch ${info.legacy} Gerät${info.legacy === 1 ? "" : "e"} ohne Konto)` : ""}</button>` : ""}
      ${U().acc ? '<button class="list-btn" data-a="pw">Eigenes Passwort ändern</button>' : ""}
      <button class="list-btn danger" data-a="leave">${U().acc ? `Abmelden (${esc(U().accName || U().acc)})` : "Einheit auf diesem Tablet verlassen"}</button>
    </div>`;
  const sh = sheet({ title: "Einheit", body, wide: true });
  sh.body.addEventListener("click", async (ev) => {
    var _a4, _b3, _c2, _d, _e;
    const mb = ev.target.closest("[data-m]");
    if (mb) {
      const m = list.find((x) => x.uid === mb.closest("[data-uid]").dataset.uid);
      if (!m) return;
      if (mb.dataset.m === "as") {
        sh.close();
        await assignAs(m);
        return;
      }
      if (mb.dataset.m === "remove") {
        if (!await confirmDlg(`${m.name} aus der Einheit entfernen? ${m.role === "fixed" ? "Mit einem gültigen Stammgerät-Link kann es wieder beitreten – soll das verhindert werden, vorher „Sperren“ oder danach Links erneuern." : m.role === "guest" ? "Das Gast-Tablet wird getrennt." : "Das Gerät wird abgemeldet. Mit dem Benutzerkonto kann es sich wieder anmelden – soll das verhindert werden, das Konto sperren."}`, "Entfernen", true)) return;
        const { error } = await sb3.rpc("lk_remove_member", { p_unit: U().id, p_uid: m.uid });
        if (error) return toast(sbError(error), 5e3);
        if (((_b3 = (_a4 = S.e) == null ? void 0 : _a4.sync) == null ? void 0 : _b3.room) && (active == null ? void 0 : active.room) === S.e.sync.room) commit((e) => e.log.push({ id: uid(), t: Date.now(), text: `Tablet ${m.name} entfernt` }));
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
    const a = (_c2 = ev.target.closest("[data-a]")) == null ? void 0 : _c2.dataset.a;
    if (!a) return;
    if (a === "inv-fixed" || a === "inv-guest") {
      const l = await inviteLink(a === "inv-fixed" ? "fixed" : "guest");
      if (!l) return;
      const title = a === "inv-fixed" ? `Lagekarte – Stammgerät ${U().name}` : `Lagekarte – Gast bei ${U().name}`;
      window.__lastInvite = l;
      showQR(
        a === "inv-fixed" ? "Stammgerät hinzufügen" : "Gast-Tablet einladen",
        l,
        `Auf dem neuen Tablet in der App: „Einheit einrichten“ → „Einladungs-QR-Code scannen“. ${a === "inv-fixed" ? "Der Code gibt vollen Zugriff – nicht fotografieren oder weitergeben." : "Das Gast-Tablet muss danach hier freigegeben werden. Der Gastzugang endet automatisch mit dem Einsatz."}`,
        [
          { label: "Link teilen…", onClick: () => {
            var _a5;
            if (navigator.share) navigator.share({ title, url: l }).catch(() => {
            });
            else (_a5 = navigator.clipboard) == null ? void 0 : _a5.writeText(l).then(() => toast("Link kopiert"), () => toast(l, 8e3));
            return false;
          } },
          { label: "Fertig", cls: "primary" }
        ]
      );
      return;
    }
    sh.close();
    if (a === "okall") {
      for (const m of list.filter((x) => x.status === "pending")) await sb3.rpc("lk_set_member", { p_unit: U().id, p_uid: m.uid, p_status: "ok" });
      if (((_e = (_d = S.e) == null ? void 0 : _d.sync) == null ? void 0 : _e.room) && (active == null ? void 0 : active.room) === S.e.sync.room) commit((e) => e.log.push({ id: uid(), t: Date.now(), text: `${list.filter((x) => x.status === "pending").length} Tablets freigegeben` }));
      notifyMembers();
      await loadMembers();
      unitDlg();
      return;
    }
    if (a === "open") follow(true);
    if (a === "fe2") fe2Dlg();
    if (a === "acc") accountsDlg();
    if (a === "boot") newAccountDlg({ bootstrap: true });
    if (a === "relogin") loginDlg(true);
    if (a === "pw") passwdDlg();
    if (a === "linksoff" && await confirmDlg(`Alte Stammgerät-Links abschalten? ${info.legacy ? `${info.legacy} Gerät${info.legacy === 1 ? "" : "e"} ohne Benutzerkonto verlier${info.legacy === 1 ? "t" : "en"} sofort den Zugriff und muss${info.legacy === 1 ? "" : "en"} sich mit einem Konto anmelden. ` : ""}Neue Geräte kommen danach nur noch über Benutzerkonten (und Gäste über Gast-Links) dazu.`, "Abschalten", true)) {
      const { error } = await sb3.rpc("lk_links_off", { p_unit: U().id, p_on: true });
      if (error) return toast(sqlHint(error), 6e3);
      notifyMembers();
      toast("Alte Stammgerät-Links abgeschaltet", 4e3);
    }
    if (a === "take") takeover();
    if (a === "end") endForAll();
    if (a === "name") nameDlg();
    if (a === "as") changeAs();
    if (a === "renew" && await confirmDlg("Neue Einladungslinks erzeugen? Bisherige Links funktionieren dann nicht mehr. Bereits verbundene Tablets bleiben verbunden.", "Erneuern")) {
      const { data, error } = await sb3.rpc("lk_keys", { p_unit: U().id, p_renew: true });
      if (error) return toast(error.message, 4e3);
      prefs.unit = { ...U(), key: data.fixed_key };
      savePrefs();
      toast("Einladungslinks erneuert");
    }
    if (a === "leave" && await confirmDlg(U().acc ? `Auf diesem Gerät abmelden? Zum erneuten Anmelden werden Kontoname und Passwort gebraucht.` : `Einheit „${U().name}“ auf diesem Tablet verlassen?`, U().acc ? "Abmelden" : "Verlassen", true)) {
      leave();
      toast("Abgemeldet");
    }
  });
}
var sqlHint = (e) => /lk_acc_|lk_info|lk_links|lk_plan|function .* does not exist|could not find the function/i.test((e == null ? void 0 : e.message) || "") ? "Das SQL der App ist noch nicht aktuell – bitte unter Einstellungen › Supabase-Verbindung das SQL kopieren und im Supabase SQL Editor erneut ausführen." : sbError(e);
var KIND2 = { person: "Person", device: "Gerät" };
async function accountsDlg() {
  const { data, error } = await sb3.rpc("lk_acc_list", { p_unit: U().id });
  if (error) return toast(sqlHint(error), 7e3);
  const when = (t) => t ? new Date(t).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" }) : "noch nie";
  const rows = (data || []).map((a) => `<div class="dev-row ${a.disabled ? "blocked" : "ok"}" data-login="${esc(a.login)}"><b>${esc(a.name)}</b>${a.mine ? " <small>(du)</small>" : ""}
      <span class="role-chip ${a.role}">${roleName(a.role)}</span><span class="role-chip">${KIND2[a.kind] || ""}</span>
      <span class="dev-act"><small>${a.devices} Gerät${a.devices === 1 ? "" : "e"} · zuletzt ${when(a.last_login)}${a.disabled ? ' · <b class="warn">gesperrt</b>' : ""}${a.must_change ? " · Startpasswort (noch nicht geändert)" : ""}${a.locked ? ' · <b class="warn">Fehlversuche – vorübergehend gesperrt</b>' : ""}</small>
      ${a.mine ? "" : `<button class="btn small" data-x="role">${a.role === "admin" ? "Zu Führungskraft" : "Zu Admin"}</button>`}
      <button class="btn small" data-x="pw">Neues Passwort</button>
      ${a.kind === "device" ? `<button class="btn small" data-x="plans" title="Feuerwehrpläne dauerhaft auf dem Gerät speichern">Pläne offline: ${a.plans_offline === false ? "aus" : "an"}</button>` : ""}
      ${a.mine ? "" : `<button class="btn small" data-x="${a.disabled ? "on" : "off"}">${a.disabled ? "Entsperren" : "Sperren"}</button><button class="btn small danger" data-x="del">Löschen</button>`}</span></div>`).join("");
  const sh = sheet({ title: "Benutzerkonten", wide: true, body: `<div class="hint"><b>Personenkonten</b> (z. B. Kommandant) melden sich auf beliebigen Geräten an und ab. <b>Gerätekonten</b> (z. B. HLF-iPad, Großbildschirm) bleiben dauerhaft angemeldet; Fahrzeug und Einstellungen werden verschlüsselt im Konto gesichert, eine Neuinstallation ist nach dem Anmelden sofort eingerichtet.<br><b>Admin</b>: Konten, Rollen, FE2 und Einladungslinks verwalten. <b>Führungskraft</b>: Einsätze anlegen, leiten und beenden, Gäste freigeben.<br><b>Feuerwehrpläne</b> neu anlegen dürfen alle Konten (auch Tablets), ändern und löschen nur Admins und Führungskräfte mit Personenkonto. Alle Geräte der Einheit halten die Pläne offline; bei Gerätekonten lässt sich das mit „Pläne offline“ ausschalten.<br>Anmelden: auf der Startseite <b>Anmelden</b>. Nach 5 falschen Passwörtern wird ein Konto vorübergehend gesperrt.</div>
    ${rows || '<div class="hint">Noch keine Benutzerkonten.</div>'}
    <div class="list"><button class="list-btn" data-a="new">+ Benutzerkonto anlegen</button></div>` });
  sh.body.addEventListener("click", async (ev) => {
    if (ev.target.closest('[data-a="new"]')) {
      sh.close();
      return newAccountDlg();
    }
    const b = ev.target.closest("[data-x]"), row = b == null ? void 0 : b.closest("[data-login]");
    if (!row) return;
    const a = (data || []).find((x2) => x2.login === row.dataset.login);
    if (!a) return;
    const x = b.dataset.x;
    let err;
    if (x === "pw") {
      sh.close();
      return resetDlg(a);
    }
    if (x === "plans") {
      const on = a.plans_offline === false;
      if (!on && !await confirmDlg(`Feuerwehrpläne auf „${a.name}“ nicht mehr dauerhaft speichern? Das Gerät löscht die Pläne beim nächsten Abgleich und bekommt dann nur noch den Plan des laufenden Einsatzes (nach Einsatzende wieder gelöscht).`, "Ausschalten", true)) return;
      const { error: e2 } = await sb3.rpc("lk_acc_plans", { p_unit: U().id, p_login: a.login, p_on: on });
      if (e2) return toast(sqlHint(e2), 6e3);
      sh.close();
      toast(on ? "Pläne werden auf dem Gerät wieder offline gespeichert" : "Pläne werden auf dem Gerät nicht mehr gespeichert");
      return accountsDlg();
    }
    if (x === "del") {
      if (!await confirmDlg(`Benutzerkonto „${a.name}“ löschen? ${a.devices ? `${a.devices} damit angemeldete${a.devices === 1 ? "s Gerät verliert" : " Geräte verlieren"} sofort den Zugriff.` : ""}`, "Löschen", true)) return;
      ({ error: err } = await sb3.rpc("lk_acc_delete", { p_unit: U().id, p_login: a.login }));
    } else {
      const role = x === "role" ? a.role === "admin" ? "lead" : "admin" : a.role, dis = x === "off" ? true : x === "on" ? false : a.disabled;
      if (x === "off" && !await confirmDlg(`Benutzerkonto „${a.name}“ sperren? ${a.devices ? "Die damit angemeldeten Geräte verlieren sofort den Zugriff. " : ""}Entsperren ist jederzeit möglich.`, "Sperren", true)) return;
      if (x === "role" && !await confirmDlg(`„${a.name}“ ${role === "admin" ? "zum Admin machen? Admins können Konten anlegen, sperren und Passwörter vergeben." : "zur Führungskraft machen (keine Kontoverwaltung mehr)?"}`, "Ändern")) return;
      ({ error: err } = await sb3.rpc("lk_acc_update", { p_unit: U().id, p_login: a.login, p_role: role, p_disabled: dis }));
    }
    if (err) return toast(sqlHint(err), 6e3);
    notifyMembers();
    sh.close();
    toast({ del: "Konto gelöscht", off: "Konto gesperrt", on: "Konto entsperrt", role: "Rolle geändert" }[x]);
    accountsDlg();
  });
}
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
var blobFor = (k) => sealWith(k.key, { unit: U().id, ek: U().ek, name: U().name });
function newAccountDlg(opt = {}) {
  const boot = !!opt.bootstrap;
  const body = document.createElement("form");
  body.className = "form";
  body.onsubmit = (e) => e.preventDefault();
  body.innerHTML = `<div class="hint">${boot ? "Dein persönliches <b>Admin-Konto</b>. Dieses Gerät wird anschließend damit angemeldet. " : ""}Das Passwort schützt den Schlüssel der Einheit – bitte mindestens 10 Zeichen. Es wird nirgends gespeichert. Vergisst jemand sein Passwort, vergibt ein Admin ein neues.</div>
    ${boot ? "" : `<label>Kontoart<select class="input" name="kind"><option value="person">Person (meldet sich an und ab)</option><option value="device">Gerät (bleibt angemeldet, z. B. HLF-iPad, Großbildschirm)</option></select></label>
    <label>Rolle<select class="input" name="role"><option value="lead">Führungskraft</option><option value="admin">Admin</option></select></label>`}
    <label>Kontoname<input class="input" name="name" placeholder="${boot ? "z. B. Simon" : "z. B. Kommandant oder HLF iPad"}" autocomplete="off"></label>
    <label>${boot ? "Passwort" : "Startpasswort"}<input class="input" name="pw" type="password" autocomplete="new-password"></label>
    <label>${boot ? "Passwort" : "Startpasswort"} wiederholen<input class="input" name="pw2" type="password" autocomplete="new-password"></label>
    ${boot ? "" : `<label class="check"><input type="checkbox" name="temp" checked> Beim ersten Anmelden ein eigenes Passwort verlangen</label>
    <label class="check"><input type="checkbox" name="std" ${prefs.accStartPw ? "checked" : ""}> Als Standard-Startpasswort für neue Konten merken (nur auf diesem Gerät)</label>`}`;
  if (!boot) {
    if (prefs.accStartPw) for (const n of ["pw", "pw2"]) body.querySelector(`[name="${n}"]`).value = prefs.accStartPw;
    body.querySelector('[name="kind"]').addEventListener("change", (e) => {
      body.querySelector('[name="temp"]').checked = e.target.value === "person";
    });
  }
  sheet({ title: boot ? "Admin-Konto anlegen" : "Benutzerkonto anlegen", body, buttons: [{ label: "Abbrechen" }, { label: "Anlegen", cls: "primary", onClick: async (api2) => {
    var _a3, _b2;
    const f = new FormData(body), name = String(f.get("name")).trim().replace(/\s+/g, " ");
    const role = boot ? "admin" : String(f.get("role")), kind = boot ? "person" : String(f.get("kind"));
    if (accLogin(name).length < 3) {
      toast("Bitte einen Kontonamen mit mindestens 3 Zeichen eingeben", 4e3);
      return false;
    }
    const pw = pwOk(f);
    if (!pw) return false;
    const btn = (_a3 = api2.el) == null ? void 0 : _a3.querySelector(".btn.primary");
    if (btn) {
      btn.disabled = true;
      btn.textContent = "Wird angelegt…";
    }
    const reset = () => {
      if (btn) {
        btn.disabled = false;
        btn.textContent = "Anlegen";
      }
    };
    try {
      const k = await accKeys(name, pw);
      const { error } = await sb3.rpc("lk_acc_create", { p_unit: U().id, p_login: accLogin(name), p_name: name, p_proof: k.proof, p_blob: await blobFor(k), p_role: role, p_kind: kind, p_temp: !boot && !!f.get("temp") });
      if (error) {
        toast(sqlHint(error), 6e3);
        reset();
        return false;
      }
      if (!boot) {
        if (f.get("std")) prefs.accStartPw = pw;
        else delete prefs.accStartPw;
        savePrefs();
      }
      (_b2 = api2.close) == null ? void 0 : _b2.call(api2);
      if (boot) {
        await accLogin2(name, pw, k);
        toast(`Admin-Konto „${name}“ angelegt – dieses Gerät ist damit angemeldet`, 5e3);
        unitDlg();
      } else {
        toast(`Benutzerkonto „${name}“ angelegt`, 4e3);
        accountsDlg();
      }
    } catch (err) {
      toast("Fehler: " + ((err == null ? void 0 : err.message) || err), 6e3);
      reset();
    }
    return false;
  } }] });
}
function resetDlg(a) {
  const body = document.createElement("form");
  body.className = "form";
  body.onsubmit = (e) => e.preventDefault();
  body.innerHTML = `<div class="hint">Neues Passwort für <b>${esc(a.name)}</b> (mindestens 10 Zeichen). Das alte Passwort gilt danach nicht mehr.</div>
    <label>Neues Passwort<input class="input" name="pw" type="password" autocomplete="new-password"></label>
    <label>Passwort wiederholen<input class="input" name="pw2" type="password" autocomplete="new-password"></label>
    ${a.mine ? "" : `<label class="check"><input type="checkbox" name="temp" ${a.kind === "person" ? "checked" : ""}> Beim nächsten Anmelden ein eigenes Passwort verlangen</label>
    <label class="check"><input type="checkbox" name="out"> Alle Geräte dieses Kontos abmelden (z. B. wenn das Passwort bekannt wurde)</label>`}`;
  sheet({ title: "Neues Passwort", body, buttons: [{ label: "Abbrechen" }, { label: "Speichern", cls: "primary", onClick: async (api2) => {
    var _a3;
    const f = new FormData(body), pw = pwOk(f);
    if (!pw) return false;
    try {
      const k = await accKeys(a.login, pw);
      const { error } = await sb3.rpc("lk_acc_reset", { p_unit: U().id, p_login: a.login, p_proof: k.proof, p_blob: await blobFor(k), p_logout: !!f.get("out") || !!f.get("temp"), p_temp: !!f.get("temp") });
      if (error) {
        toast(sqlHint(error), 6e3);
        return false;
      }
      if (f.get("out")) notifyMembers();
      toast(`Neues Passwort für „${a.name}“ gespeichert`, 4e3);
      (_a3 = api2.close) == null ? void 0 : _a3.call(api2);
      accountsDlg();
    } catch (err) {
      toast("Fehler: " + ((err == null ? void 0 : err.message) || err), 6e3);
    }
    return false;
  } }] });
}
function passwdDlg() {
  const body = document.createElement("form");
  body.className = "form";
  body.onsubmit = (e) => e.preventDefault();
  body.innerHTML = `<label>Bisheriges Passwort<input class="input" name="old" type="password" autocomplete="current-password"></label>
    <label>Neues Passwort (mind. 10 Zeichen)<input class="input" name="pw" type="password" autocomplete="new-password"></label>
    <label>Neues Passwort wiederholen<input class="input" name="pw2" type="password" autocomplete="new-password"></label>`;
  sheet({ title: "Passwort ändern", body, buttons: [{ label: "Abbrechen" }, { label: "Ändern", cls: "primary", onClick: async (api2) => {
    var _a3;
    const f = new FormData(body), pw = pwOk(f);
    if (!pw) return false;
    try {
      const old = await accKeys(U().acc, String(f.get("old"))), k = await accKeys(U().acc, pw);
      const { error } = await sb3.rpc("lk_acc_passwd", { p_login: U().acc, p_old: old.proof, p_proof: k.proof, p_blob: await blobFor(k) });
      if (error) {
        toast(sqlHint(error), 6e3);
        return false;
      }
      toast("Passwort geändert", 3500);
      (_a3 = api2.close) == null ? void 0 : _a3.call(api2);
    } catch (err) {
      toast("Fehler: " + ((err == null ? void 0 : err.message) || err), 6e3);
    }
    return false;
  } }] });
}
async function accLogin2(name, pw, k) {
  var _a3;
  sb3 = await api();
  k || (k = await accKeys(name, pw));
  const { data, error } = await sb3.rpc("lk_acc_login", { p_login: accLogin(name), p_proof: k.proof, p_dev: prefs.devName || name });
  if (error) throw new Error(sqlHint(error));
  if (data == null ? void 0 : data.error) throw new Error(data.error);
  const inner = await openWith(k.key, data.blob);
  if (((_a3 = U()) == null ? void 0 : _a3.id) && U().id !== data.unit) {
    disconnectUnit();
    delete prefs.unitActive;
    delete prefs.unitFollowed;
    active = null;
    activeU = 0;
  }
  prefs.unit = { id: data.unit, key: "konto", ek: inner.ek, name: data.unit_name || inner.name || "Einheit", role: data.role || "lead", acc: accLogin(name), accName: data.name || name, kind: data.kind || "device" };
  savePrefs();
  await restoreAccPrefs(data.prefs);
  return { mustChange: !!data.must_change, k };
}
function firstPwDlg(old) {
  return new Promise((res) => {
    let done = false;
    const body = document.createElement("form");
    body.className = "form";
    body.onsubmit = (e) => e.preventDefault();
    body.innerHTML = `<div class="hint">Du hast dich mit einem <b>Startpasswort</b> angemeldet. Bitte lege jetzt dein eigenes Passwort fest (mindestens 10 Zeichen). Nur du kennst es danach.</div>
      <label>Neues Passwort<input class="input" name="pw" type="password" autocomplete="new-password"></label>
      <label>Neues Passwort wiederholen<input class="input" name="pw2" type="password" autocomplete="new-password"></label>`;
    const sh = sheet({ title: "Eigenes Passwort festlegen", body, buttons: [{ label: "Abbrechen" }, { label: "Speichern", cls: "primary", onClick: async (api2) => {
      const f = new FormData(body), pw = pwOk(f);
      if (!pw) return false;
      try {
        const k = await accKeys(U().acc, pw);
        if (k.proof === old.proof) {
          toast("Bitte ein anderes Passwort als das Startpasswort wählen", 4e3);
          return false;
        }
        const { error } = await sb3.rpc("lk_acc_passwd", { p_login: U().acc, p_old: old.proof, p_proof: k.proof, p_blob: await blobFor(k) });
        if (error) {
          toast(sqlHint(error), 6e3);
          return false;
        }
        done = true;
        toast("Passwort gespeichert", 3e3);
        res(true);
      } catch (err) {
        toast("Fehler: " + ((err == null ? void 0 : err.message) || err), 6e3);
        return false;
      }
    } }] });
    sh.onClose = () => {
      if (!done) res(false);
    };
  });
}
function loginDlg(force = false) {
  var _a3;
  if (((_a3 = U()) == null ? void 0 : _a3.id) && ustate === "ok" && !force) return unitDlg();
  const body = document.createElement("form");
  body.className = "form";
  body.onsubmit = (e) => e.preventDefault();
  body.innerHTML = `<div class="hint">Mit dem Benutzerkonto anmelden, das ein Admin unter <b>Einheit › Benutzerkonten</b> angelegt hat.</div>
    <label>Kontoname<input class="input" name="name" autocomplete="username" autocapitalize="off"></label>
    <label>Passwort<input class="input" name="pw" type="password" autocomplete="current-password"></label>
    <div class="row wrap"><button type="button" class="btn small" data-link>Stattdessen Einladungslink einfügen (Gast)</button></div>`;
  let busy8 = false;
  const go = async (api2) => {
    var _a4, _b2;
    if (busy8) return false;
    const f = new FormData(body), name = String(f.get("name")).trim(), pw = String(f.get("pw"));
    if (!name || !pw) {
      toast("Bitte Kontoname und Passwort eingeben", 3500);
      return false;
    }
    if (!configured()) {
      toast("Keine Supabase-Verbindung eingerichtet", 5e3);
      return false;
    }
    const btn = (_a4 = api2.el) == null ? void 0 : _a4.querySelector(".btn.primary");
    busy8 = true;
    if (btn) {
      btn.disabled = true;
      btn.textContent = "Anmelden…";
    }
    const reset = () => {
      busy8 = false;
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
        toast(`Angemeldet als ${U().accName} (${roleName(U().role)}) · Einheit „${U().name}“`, 4500);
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
  var _a3, _b2, _c, _d, _e, _f;
  const bar2 = $("#unitBar"), tag = $("#hostTag");
  const pending = isFixed() ? members.filter((m) => m.status === "pending").length : 0;
  const chip = $("#unitChip");
  if (chip) {
    const v = prefs.myVeh, vname = v ? v.label || v.text || "" : "", vsub = (v == null ? void 0 : v.label) && v.text && v.text !== v.label ? v.text : "";
    const label = !((_a3 = U()) == null ? void 0 : _a3.id) ? "keine Einheit" : { pending: "wartet auf Freigabe", blocked: "gesperrt", invalid: "Link ungültig", err: "nicht erreichbar", offline: "offline", busy: "verbinde…" }[ustate] || `${online.length} online`;
    const sub = [vsub, ((_b2 = U()) == null ? void 0 : _b2.id) ? `Einheit ${esc(U().name)} · ${label}` : label].filter(Boolean).join(" · ");
    chip.innerHTML = `<div class="unit-show">${((_c = U()) == null ? void 0 : _c.id) ? `<span class="sdot" data-state="${ustate}"></span>` : ""}<span class="uc-t"><b>${vname ? esc(vname) : "Kein Fahrzeug"}</b><small>${vname ? sub : "Fahrzeug in den Einstellungen festlegen" + (sub ? " · " + sub : "")}${pending ? ` · <b class="warn">${pending} Freigabe${pending > 1 ? "n" : ""} offen</b>` : ""}</small></span></div>`;
  }
  if (bar2) {
    bar2.innerHTML = ((_d = U()) == null ? void 0 : _d.id) && active && ustate === "ok" ? `<button class="btn primary unit-go" data-go>Laufender Einsatz: ${esc(active.title)} – öffnen</button>` : "";
    bar2.hidden = !bar2.innerHTML;
  }
  if (tag) {
    const inUnit = active && ((_f = (_e = S.e) == null ? void 0 : _e.sync) == null ? void 0 : _f.room) === active.room;
    tag.hidden = !inUnit;
    tag.textContent = (isHost() ? "Host" : "Einheit") + (pending ? ` · ${pending} ⚠` : "");
    tag.classList.toggle("me", isHost());
  }
}
document.addEventListener("click", (e) => {
  if (e.target.closest("[data-unit]") || e.target.closest("#hostTag")) unitDlg();
  if (e.target.closest("[data-go]")) follow(true);
});

// js/feedback.js
init_state();
init_util();
init_sync();
init_e2e();
var QKEY = "lk:fbq";
var KINDS = { bug: "🐞 Fehler", idea: "💡 Verbesserungsvorschlag", other: "💬 Sonstiges" };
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
  var _a3;
  return (_a3 = prefs.unit) == null ? void 0 : _a3.id;
};
function area() {
  if (document.body.dataset.screen !== "editor") return "Startseite";
  return AREAS[document.body.dataset.mode] || document.body.dataset.mode || "";
}
function device() {
  var _a3, _b2;
  const ua = navigator.userAgent;
  const os = /iPad|Macintosh.*Mobile|Macintosh/.test(ua) && navigator.maxTouchPoints > 1 ? "iPad" : /iPhone/.test(ua) ? "iPhone" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows" : /Mac/.test(ua) ? "Mac" : "anderes";
  const osv = ((_a3 = ua.match(/OS (\d+)[._](\d+)/)) == null ? void 0 : _a3.slice(1).join(".")) || ((_b2 = ua.match(/Android (\d+(\.\d+)?)/)) == null ? void 0 : _b2[1]) || "";
  const br = /CriOS|Chrome/.test(ua) ? "Chrome" : /FxiOS|Firefox/.test(ua) ? "Firefox" : /Safari/.test(ua) ? "Safari" : "";
  const pwa = matchMedia("(display-mode: standalone)").matches || navigator.standalone ? "als App" : "im Browser";
  return `${os}${osv ? " " + osv : ""} · ${br} ${pwa} · ${screen.width}×${screen.height}`;
}
function myName2() {
  var _a3, _b2;
  return prefs.devName || ((_a3 = prefs.myVeh) == null ? void 0 : _a3.label) || ((_b2 = prefs.myVeh) == null ? void 0 : _b2.text) || "";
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
      var _a3;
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
      if (f.get("tech")) Object.assign(data, { ver: version, sys: device(), lvl: ((_a3 = S.e) == null ? void 0 : _a3.level) || "" });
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
    var _a3;
    if (e.target.name === "kind") form.querySelectorAll(".fb-kind .seg-btn").forEach((l) => l.classList.toggle("on", l.querySelector("input").checked));
    if (e.target.type === "file") {
      const file = (_a3 = e.target.files) == null ? void 0 : _a3[0];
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
function offerShare(d) {
  const text = asText2(d);
  setTimeout(() => {
    const sh = sheet({
      title: "Keine Einheit eingerichtet",
      body: `<div class="hint">Dieses Gerät gehört zu keiner Einheit, deshalb kann die App die Meldung nicht selbst übermitteln. Du kannst sie als Text per Mail oder Nachricht weitergeben${d.img ? " (das Bild bitte separat anhängen)" : ""}.</div>
      <textarea class="input mono" rows="8" readonly>${esc(text)}</textarea>`,
      buttons: [
        { label: "Kopieren", onClick: () => {
          var _a3;
          (_a3 = navigator.clipboard) == null ? void 0 : _a3.writeText(text).then(() => toast("Text kopiert"), () => toast("Kopieren nicht möglich – bitte markieren"));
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
var st = { reader: false, any: true, open: 0 };
var fbState = () => st;
async function refreshStatus() {
  if (!isFixed()) {
    st = { reader: false, any: true, open: 0, why: unitId2() ? "Rückmeldungen empfangen: nur auf einem Gerät der Einheit (mit Benutzerkonto), das gerade verbunden ist." : "Rückmeldungen empfangen: erst eine Einheit einrichten." };
    return st;
  }
  try {
    const sb4 = await api();
    const { data, error } = await sb4.rpc("lk_fb_status", { p_unit: unitId2() });
    if (error) throw error;
    if (data) st = { ...data, why: data.reader || !data.any ? "" : data.open === void 0 ? "Rückmeldungen empfangen: Supabase führt dieses Gerät nicht als freigegebenes Stammgerät der Einheit (unter „Einheit“ prüfen)." : "Rückmeldungen empfängt bereits ein anderes Gerät. Dort unter „Rückmeldungen ansehen“ › „Empfänger-Geräte“ dieses Gerät anhaken." };
  } catch (err) {
    const m = String((err == null ? void 0 : err.message) || err || "");
    st = { reader: false, any: true, open: 0, why: /could not find the function|lk_fb_status|schema cache/i.test(m) ? "Rückmeldungen: In Supabase fehlt das aktuelle SQL. Oben „Supabase-Verbindung einrichten…“ › „SQL kopieren“ und im Supabase SQL Editor ausführen." : "Rückmeldungen: Status nicht abrufbar – " + sbError(err) };
  }
  return st;
}
async function claimReader() {
  if (!await confirmDlg("Rückmeldungen nur auf diesem Gerät empfangen? Danach kann sie niemand sonst lesen; weitere eigene Geräte kannst du hier freischalten.", "Hier empfangen")) return;
  try {
    const sb4 = await api();
    const { error } = await sb4.rpc("lk_fb_grant", { p_unit: unitId2(), p_uid: sb4._uid, p_on: true });
    if (error) throw error;
    await refreshStatus();
    toast("Dieses Gerät empfängt jetzt die Rückmeldungen");
    feedbackList();
  } catch (err) {
    toast(sbError(err), 6e3);
  }
}
async function readersDlg() {
  try {
    const sb4 = await api();
    const [{ data: rd, error: e1 }, { data: mem, error: e2 }] = await Promise.all([
      sb4.rpc("lk_fb_readers_list", { p_unit: unitId2() }),
      sb4.from("lk_members").select("uid,name,role,status").eq("unit", unitId2()).in("role", ["fixed", "admin", "lead"]).eq("status", "ok")
    ]);
    if (e1 || e2) throw e1 || e2;
    const on = new Set((rd || []).map((r) => r.uid));
    const sh = sheet({ title: "Empfänger-Geräte", body: `<div class="hint">Nur angehakte Geräte sehen die Rückmeldungen. Hake nur deine eigenen Geräte an.</div>
      ${(mem || []).map((m) => `<label class="check"><input type="checkbox" data-uid="${esc(m.uid)}" ${on.has(m.uid) ? "checked" : ""}> ${esc(m.name || "Tablet")}${m.uid === sb4._uid ? " <small>(dieses Gerät)</small>" : ""}</label>`).join("")}` });
    sh.body.addEventListener("change", async (e) => {
      const u = e.target.dataset.uid;
      if (!u) return;
      const { error } = await sb4.rpc("lk_fb_grant", { p_unit: unitId2(), p_uid: u, p_on: e.target.checked });
      if (error) {
        e.target.checked = !e.target.checked;
        toast(sbError(error), 5e3);
      } else if (u === sb4._uid && !e.target.checked) {
        sh.close();
        await refreshStatus();
      }
    });
  } catch (err) {
    toast(sbError(err), 5e3);
  }
}
async function feedbackList() {
  if (!st.reader) return toast("Rückmeldungen sind nur auf den Empfänger-Geräten sichtbar");
  let rows = [], show2 = "open", bad = 0;
  const sh = sheet({ title: "Rückmeldungen", wide: true, body: '<div class="hint">Wird geladen…</div>' });
  async function load3() {
    try {
      const sb4 = await api();
      const { data, error } = await sb4.rpc("lk_fb_list", { p_unit: unitId2() });
      if (error) throw error;
      const r = await openRows(data);
      rows = r.rows;
      bad = r.bad;
      st.open = rows.filter((x) => x.status === "open").length;
      draw();
    } catch (err) {
      sh.body.innerHTML = `<div class="hint">Laden nicht möglich: ${esc(sbError(err))}</div>`;
    }
  }
  function draw() {
    const list = rows.filter((r) => r.status === show2);
    const n = (s) => rows.filter((r) => r.status === s).length;
    sh.body.innerHTML = `<div class="seg-row fb-tabs"><button type="button" class="seg-btn${show2 === "open" ? " on" : ""}" data-tab="open">Offen (${n("open")})</button><button type="button" class="seg-btn${show2 === "done" ? " on" : ""}" data-tab="done">Erledigt (${n("done")})</button><button type="button" class="btn small" data-a="new">+ Neue Meldung</button><button type="button" class="btn small" data-a="readers">Empfänger-Geräte…</button></div>
      ${bad ? `<div class="hint">${bad} Meldung(en) mit altem Schlüssel können nicht gelesen werden.</div>` : ""}
      ${list.length ? list.map((r) => {
      const d = r.data || {};
      return `<div class="fb-item" data-id="${esc(r.id)}">
        <div class="fb-head"><b>${esc(KINDS[d.kind] || "Meldung")}</b>${d.area ? ` <span class="lv-chip">${esc(d.area)}</span>` : ""}<span class="fb-time">${esc(fmtDateTime(new Date(r.created).getTime()))}</span></div>
        <div class="fb-text">${esc(d.text || "")}</div>
        ${d.img ? `<a href="${d.img}" target="_blank" rel="noopener"><img class="fb-thumb" src="${d.img}" alt="Bildschirmfoto"></a>` : ""}
        <div class="fb-meta">${esc([d.name && "Von: " + d.name, d.dev && "Gerät: " + d.dev, d.ver && "Version " + d.ver, d.sys].filter(Boolean).join(" · "))}</div>
        <div class="fb-act"><button type="button" class="btn small" data-a="copy">Text kopieren</button>
          <button type="button" class="btn small ${r.status === "open" ? "primary" : ""}" data-a="${r.status === "open" ? "done" : "open"}">${r.status === "open" ? "✓ Erledigt" : "Wieder öffnen"}</button>
          <button type="button" class="btn small danger" data-a="delete">Löschen</button></div></div>`;
    }).join("") : `<div class="hint">${show2 === "open" ? "Keine offenen Rückmeldungen." : "Noch nichts erledigt."}</div>`}`;
  }
  sh.body.addEventListener("click", async (e) => {
    var _a3, _b2, _c, _d;
    const tab = (_a3 = e.target.closest("[data-tab]")) == null ? void 0 : _a3.dataset.tab;
    if (tab) {
      show2 = tab;
      return draw();
    }
    const a = (_b2 = e.target.closest("[data-a]")) == null ? void 0 : _b2.dataset.a;
    if (!a) return;
    if (a === "new") {
      sh.close();
      return feedbackDlg();
    }
    if (a === "readers") {
      sh.close();
      return readersDlg();
    }
    const id = (_c = e.target.closest("[data-id]")) == null ? void 0 : _c.dataset.id, r = rows.find((x) => x.id === id);
    if (!r) return;
    if (a === "copy") return (_d = navigator.clipboard) == null ? void 0 : _d.writeText(asText2(r.data || {})).then(() => toast("Text kopiert"), () => toast("Kopieren nicht möglich"));
    if (a === "delete" && !await confirmDlg("Rückmeldung endgültig löschen?", "Löschen", true)) return;
    try {
      const sb4 = await api();
      const { error } = await sb4.rpc("lk_fb_set", { p_unit: unitId2(), p_id: id, p_status: a });
      if (error) throw error;
      if (a === "delete") rows = rows.filter((x) => x.id !== id);
      else r.status = a;
      st.open = rows.filter((x) => x.status === "open").length;
      draw();
    } catch (err) {
      toast(sbError(err), 5e3);
    }
  });
  load3();
}
function initFeedback(ver) {
  version = ver;
  window.addEventListener("lk:unit", () => {
    flush();
    refreshStatus();
  });
  window.addEventListener("online", () => setTimeout(flush, 3e3));
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) flush();
  });
  setTimeout(flush, 8e3);
}

// js/app.js
init_sync();
var import_fax = __toESM(require_fax());
init_util();

// js/neues.js
var BUILD = 120;
var NEUES = [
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
  var _a3;
  newsDlg(NEWS_KEY, NEUES);
  (_a3 = $("#newsLink .badge")) == null ? void 0 : _a3.remove();
};
document.addEventListener("submit", (e) => e.preventDefault(), true);
function showHome() {
  var _a3;
  document.body.dataset.screen = "home";
  (_a3 = window.__lkUpdate) == null ? void 0 : _a3.call(window);
  disconnect();
  stopAfs();
  S.e = null;
  S.view = null;
  document.body.classList.remove("afs");
  track2();
  render4();
  refreshPreview();
  const list = listEinsaetze();
  $("#einsatzList").innerHTML = list.length ? list.map((e) => `
    <li class="card" data-id="${e.id}">
      <div class="card-main"><b>${esc(e.title)}${e.closed ? ' <span class="closed-chip">abgeschlossen</span>' : ""}</b><span><span class="lv-chip">${LEVELS[lvOf(e)].name}</span> ${esc(e.ort || "")}</span></div>
      <div class="card-meta">${fmtDateTime(e.updated)}</div>
      <button class="icon-btn" data-act="more" aria-label="Optionen">${ICON.more}</button>
    </li>`).join("") : '<li class="empty">Noch keine Einsätze. Lege mit „Neuer Einsatz“ los.</li>';
}
$("#einsatzList").addEventListener("click", async (e) => {
  const li = e.target.closest("[data-id]");
  if (!li) return;
  const id = li.dataset.id;
  if (e.target.closest("[data-act=more]")) {
    const ein = loadEinsatz(id);
    const sh = sheet({ title: ein.title, body: `<div class="list">
      <button class="list-btn" data-a="open">Öffnen</button>
      <button class="list-btn" data-a="export">Als Datei sichern / teilen (.lagekarte)</button>
      <button class="list-btn danger" data-a="del">Löschen</button></div>` });
    sh.body.addEventListener("click", async (ev) => {
      var _a3;
      const a = (_a3 = ev.target.closest("[data-a]")) == null ? void 0 : _a3.dataset.a;
      if (!a) return;
      sh.close();
      if (a === "open") openEinsatz(id);
      if (a === "export") exportJSON(ein);
      if (a === "del" && await confirmDlg(`„${ein.title}“ endgültig löschen?`, "Löschen", true)) {
        deleteEinsatz(id);
        deleteSnaps(id);
        showHome();
      }
    });
    return;
  }
  openEinsatz(id);
});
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
      const st2 = api2.body.querySelector(".fax-st"), fm = api2.body.querySelector("form");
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
          st2.textContent = how === "foto" ? "Fax nicht sicher lesbar – nichts übernommen. Bitte erneut fotografieren: Fax flach hinlegen, gerade von oben, formatfüllend, gut ausgeleuchtet, scharf (kurz antippen zum Fokussieren)." : "Text nicht lesbar – nichts übernommen.";
          return;
        }
        const n = r ? Object.values(r).filter(Boolean).length : 0;
        if (n < 2) {
          st2.textContent = how === "foto" ? "Fax nicht lesbar – bitte gerade, formatfüllend und ohne Schatten fotografieren." : "Nichts erkannt – bitte prüfen.";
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
        st2.textContent = `${n} Angaben erkannt – bitte kurz prüfen`;
        if (r.koord && !(r.strasse || r.ort) && navigator.onLine !== false) {
          st2.textContent += " · Adresse wird aus den Koordinaten gesucht…";
          fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&accept-language=de&lat=${r.koord.lat.toFixed(5)}&lon=${r.koord.lng.toFixed(5)}`).then((x) => x.json()).then((g) => {
            const a = (g == null ? void 0 : g.address) || {}, str = [a.road, a.house_number].filter(Boolean).join(" "), ort = [a.postcode, a.village || a.town || a.city || a.municipality].filter(Boolean).join(" ");
            if (!fm.elements.ort.value.trim() && (str || ort)) fm.elements.ort.value = [str, ort].filter(Boolean).join(", ");
            st2.textContent = `${n} Angaben erkannt – Einsatzort aus Koordinaten ergänzt, bitte prüfen`;
          }).catch(() => {
            st2.textContent = `${n} Angaben erkannt – Einsatzort bitte eintragen`;
          });
        } else if (!(r.strasse || r.ort)) st2.textContent = `${n} Angaben erkannt – Einsatzort nicht lesbar, bitte eintragen`;
      };
      api2.body.querySelectorAll("[data-a=faxcam],[data-a=faxpick]").forEach((inp) => inp.addEventListener("change", async (ev) => {
        const file = ev.target.files[0];
        ev.target.value = "";
        if (!file) return;
        st2.textContent = "Fax wird gelesen…";
        try {
          const text = await readFaxImage(file, (m) => {
            if (m.status === "recognizing text") st2.textContent = m.retry ? `Schwer lesbar – weiterer Versuch (gedreht/weicher)… ${Math.round(m.progress * 100)} %` : `Fax wird gelesen… ${Math.round(m.progress * 100)} %`;
            else if (/load/.test(m.status)) st2.textContent = "Texterkennung wird vorbereitet…";
          });
          use(bestFax(text), "foto", text);
        } catch (err) {
          st2.textContent = "Texterkennung fehlgeschlagen: " + err.message;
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
  $(".home-actions").prepend(b);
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
async function exportJSON(e) {
  const snaps = await exportSnaps(e.id);
  const blob = new Blob([JSON.stringify(snaps.length ? { ...e, snaps } : e)], { type: "application/json" });
  shareOrDownload(blob, safeName(e.title) + ".lagekarte.json");
}
function openEinsatz(id, fresh = false) {
  const e = loadEinsatz(id);
  if (!e) return toast("Einsatz nicht gefunden");
  setCurrent(e);
  einsatzOpened(e.id);
  document.body.dataset.screen = "editor";
  $("#eTitle").textContent = e.title;
  applyLevel();
  setMode(e.afs ? "afs" : lvOf(e) === "doku" ? "doku" : "menu");
  connect(S.e);
  document.body.classList.toggle("afs", !!e.afs);
  if (e.afs) startAfs(e);
  startRecording();
  track2();
  render4();
  autoSearch = !!e.ort;
}
function setMode(m) {
  var _a3, _b2, _c, _d, _e, _f;
  if (S.e && !allowed(m)) {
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
    const ask = autoSearch && !((_a3 = S.e) == null ? void 0 : _a3.map.center) && !((_b2 = S.e) == null ? void 0 : _b2.ziel);
    openMap();
    if (ask) locateEinsatz(S.e.ort).then((ok) => {
      var _a4;
      if (!ok && document.body.dataset.mode === "map") (_a4 = $("#mapCtl [data-act=search]")) == null ? void 0 : _a4.click();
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
function bestFaxRaw(text) {
  const a = parseAlarmFax(text), b = window.parseFax ? window.parseFax(text) : {};
  const n = (r) => Object.values(r).filter(Boolean).length;
  const m = { ...a };
  for (const [k, v] of Object.entries(b)) if (v && !m[k]) m[k] = v;
  return n(a) >= 3 || n(a) >= n(b) ? m : { ...a, ...Object.fromEntries(Object.entries(b).filter(([, v]) => v)) };
}
var pendingFax = null;
var FUNK_TYP2 = [[/^10$/, "KdoW"], [/^11$/, "ELW 1"], [/^12$/, "ELW 2"], [/^14$/, "MTW"], [/^2\d$/, "TLF 3000"], [/^3\d$/, "DLK 23-12"], [/^4\d$/, "LF 20"], [/^61$/, "RW"]];
function applyFax(e, r, src = "Alarmfax") {
  var _a3, _b2;
  pendingFax = { id: e.id, data: r };
  e.alarm = { prio: r.prio || "", nr: r.nr || "", schlagwort: r.schlagwort || "", stichwort: r.stichwort || "", strasse: r.strasse || "", ort: r.ort || "", objekt: r.objekt || "", einsatzmittel: r.einsatzmittel || "", alarm: fmtDateTime(e.created) };
  if (r.koord) {
    e.alarm.koord = r.koordText || "";
    e.map.center = [+r.koord.lat.toFixed(6), +r.koord.lng.toFixed(6)];
    e.map.zoom = 18;
    e.ziel = [...e.map.center];
    preloadHyd(e.ziel);
  }
  if (r.funk) {
    e.el || (e.el = {});
    (_a3 = e.el).za || (_a3.za = String(r.funk).replace(/\s*\/\s*KW\s*=\s*/i, " · KW ").replace(/\s+/g, " ").trim());
  }
  e.forces || (e.forces = []);
  for (const name of String(r.einsatzmittel || "").split(/\s*,\s*/).filter(Boolean)) {
    const rd = /^(Rotkreuz|RK|Akkon|Johannes|Sama|Heros|Pelikan)\b/i.test(name);
    const m = name.match(/(\d{1,2})\/\d{1,2}/), typ = m && (rd ? /^7\d$/.test(m[1]) ? "RTW" : "" : (_b2 = FUNK_TYP2.find(([rx]) => rx.test(m[1]))) == null ? void 0 : _b2[1]) || "";
    const d = TYPES[typ] || [0, 1, 2, 0];
    const pr = !rd && personRole(name);
    e.forces.push({ id: uid(), t: Date.now(), typ, name, org: "fw", staerke: d.slice(0, 3), pa: d[3], status: "anfahrt", sec: null, funk: "", auftrag: "", ...rd ? { org: "rd" } : {}, ...pr ? personFields(pr) : {} });
  }
  e.log.push({ id: uid(), t: Date.now(), text: `${src} übernommen${r.nr ? " – Einsatz-Nr. " + r.nr : ""}${e.forces.length ? ` · ${e.forces.length} Einsatzmittel` : ""}` });
  saveEinsatz(e);
}
async function alarmEinsatz(r02, at2, auto, claim2) {
  const mode = await beforeNew();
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
  const t0 = new Date(at2 || Date.now());
  const e = createEinsatz({ title: alarmTitle(r) || "FE2-Alarm " + t0.toLocaleString("de-DE", { dateStyle: "short", timeStyle: "short" }), ort: [r.strasse, r.ort].filter(Boolean).join(", "), stichwort: r.stichwort || "", level: newLevel() });
  e.created = Math.min(e.created, t0.getTime());
  try {
    applyFax(e, r, "FE2-Alarm");
  } catch (err) {
    deleteEinsatz(e.id);
    throw err;
  }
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
    var _a3;
    return id === "el" ? "Einsatzleitung" : ((_a3 = (e.sections || []).find((s) => s.id === id)) == null ? void 0 : _a3.name) || "nicht zugeordnet";
  };
  const t = totals(e);
  const staerke = {
    rows: (e.forces || []).map((f) => {
      var _a3;
      return [forceLabel(f), secName2(f.sec), ((_a3 = STATUS2[f.status]) == null ? void 0 : _a3.name) || "", stText((f.staerke || [0, 0, 0]).map((z) => +z || 0)), String(+f.pa || 0)];
    }),
    total: `${stText(t.s)} · ${t.n} Einheiten vor Ort${t.pa ? ` · ${t.pa} PA-Träger` : ""}`
  };
  const wx = e.weather, wetter = (wx == null ? void 0 : wx.cur) ? [["Stand", fmtDateTime(wx.obs || wx.t)], ["Wetter", weatherLine(wx)], ["Quelle", [wx.src, wx.station].filter(Boolean).join(", ")], ...(wx.alerts || []).map((a) => ["Warnung", a.head || a.ev])].filter((x) => x[1]) : [];
  return { at: Date.now(), title: e.title, pages, staerke, wetter };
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
  const get2 = () => {
    var _a3, _b2;
    return (_b2 = (_a3 = $("#dokuView iframe")) == null ? void 0 : _a3.contentWindow) == null ? void 0 : _b2.EDEmbed;
  };
  if (!get2()) await new Promise((r) => {
    dokuWait.push(r);
    setTimeout(r, 12e3);
  });
  const ed = get2();
  if (!ed) {
    toast("Bitte zuerst die Dokumentation mit der PIN entsperren (bzw. beim ersten Mal eine PIN festlegen) – danach noch einmal versuchen.", 6e3);
    return;
  }
  return fn(ed);
}
function closeEinsatz() {
  withDoku((ed) => ed.close());
}
async function onClosed(id) {
  if (!S.e || S.e.id !== id) return;
  if (!S.e.closed) {
    commit((x) => {
      x.closed = Date.now();
      x.log.push({ id: uid(), t: Date.now(), text: "Einsatz abgeschlossen" });
    });
    capture(true).catch(() => {
    });
  }
  closedDlg(true);
}
function closedDlg(fresh = false) {
  const forAll = unitReady() && isHost();
  const sh = sheet({ title: fresh ? "Einsatz abgeschlossen" : "Abgeschlossener Einsatz", body: `
    <div class="hint">${fresh ? "Das Einsatztagebuch mit Lagekarte, Grundriss, Funkskizze, Stärkemeldung und Wetter ist erstellt. Ist OneDrive eingerichtet, lädt die Doku den Einsatzordner automatisch hoch." : `Abgeschlossen am ${fmtDateTime(S.e.closed)}.`} Zusätzlich kannst du die Daten hier aufs Gerät speichern:</div>
    <div class="list">
      <button class="list-btn" data-a="zip">Einsatzordner als ZIP speichern (Tagebuch-PDF, Fotos, Protokolle)</button>
      <button class="list-btn" data-a="json">Einsatzdatei sichern (zum späteren Öffnen/Teilen)</button>
      ${forAll ? '<button class="list-btn danger" data-a="end">Einsatz für alle Tablets beenden</button>' : ""}
    </div>`, buttons: [{ label: "Fertig", cls: "primary" }] });
  sh.body.addEventListener("click", (ev) => {
    var _a3;
    const a = (_a3 = ev.target.closest("[data-a]")) == null ? void 0 : _a3.dataset.a;
    if (!a) return;
    if (a === "zip") withDoku((ed) => ed.zip());
    if (a === "json") exportJSON(S.e);
    if (a === "end") {
      sh.close();
      endForAll();
    }
  });
}
var LEVELS = {
  doku: { n: 1, name: "Doku", sub: "Nur Dokumentation: Fotos, Einsatztagebuch, Messprotokoll" },
  karte: { n: 2, name: "Lagekarte", sub: "Lagekarte mit Grundriss, Feuerwehrplänen, Einsatzverlauf und Doku" },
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
  if (!S.e || !LEVELS[lv] || lvOf(S.e) === lv) return;
  const up = LEVELS[lv].n > LEVELS[lvOf(S.e)].n;
  commit((x) => {
    x.level = lv;
    x.log.push({ id: uid(), t: Date.now(), text: `${up ? "Lage erweitert" : "Umfang reduziert"}: ${LEVELS[lv].name}` });
  });
  applyLevel();
  if (go) setMode(lv === "doku" ? "doku" : "menu");
}
function levelDlg() {
  if (!S.e) return;
  const cur = lvOf(S.e);
  const sh = sheet({ title: "Umfang des Einsatzes", body: `
    <div class="hint">Für kleine Einsätze reicht oft die Doku oder die Lagekarte. Bei größeren Lagen schaltest du weitere Module dazu. Es geht nichts verloren: beim Zurückstufen werden Bereiche nur ausgeblendet.</div>
    <div class="list lv-list">${Object.entries(LEVELS).map(([k, l]) => `<button class="list-btn lv-opt${k === cur ? " on" : ""}" data-lv="${k}">${lvBars(k)}<span><b>Stufe ${l.n}: ${l.name}</b><small>${l.sub}</small></span>${k === cur ? "<em>aktuell</em>" : ""}</button>`).join("")}</div>
    ${unitReady() ? '<div class="hint">Die Stufe gilt für alle verbundenen Tablets dieses Einsatzes.</div>' : ""}` });
  sh.body.addEventListener("click", (ev) => {
    var _a3;
    const k = (_a3 = ev.target.closest("[data-lv]")) == null ? void 0 : _a3.dataset.lv;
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
  var _a3;
  if (!S.e || document.body.dataset.mode !== "menu") return;
  const e = S.e, t = totals(e);
  const rooms = e.floors.flatMap((f) => f.items.filter((i2) => i2.type === "room"));
  const done = rooms.filter((r) => {
    var _a4;
    return (((_a4 = r.search) == null ? void 0 : _a4.n) || 0) > 0;
  }).length;
  const veh = e.map.objects.filter((o) => o.kind === "symbol").length;
  const pool = poolCount(), last2 = e.log[e.log.length - 1];
  const start = e.created, dur = Math.max(0, Math.round((Date.now() - start) / 6e4));
  const tiles = [
    ...e.afs ? [
      ["afs", "Einsatzstellen", (() => {
        const c = jobCounts(e);
        return `${c.open} nicht bearbeitet · ${c.run} laufend · ${vehicles().length} Fahrzeuge`;
      })(), "#1b3360"],
      ["afsdone", "Abgeschlossen", `${jobCounts(e).done} Einsätze mit Kurzbericht`, "#2e9e4f"]
    ] : [],
    ["map", "Lagekarte", `${veh} Zeichen · Grundriss ${e.floors.length} Geschoss${e.floors.length === 1 ? "" : "e"}${rooms.length ? `, ${done}/${rooms.length} Räume durchsucht` : ""}`, "#c8102e"],
    ["forces", "Kräfte", e.afs ? `${crewTotal(e)} Einsatzkräfte · ${vehicles().length} Fahrzeuge` : t.all ? `Stärke ${stText(t.s)}${t.pa ? ` · PA ${t.pa}` : ""}` : "Noch keine Einheiten", "#0a84ff"],
    ...e.afs ? [] : [["radio", "Funkskizze", `${(e.sections || []).length} Abschnitt${(e.sections || []).length === 1 ? "" : "e"}${pool ? ` · ${pool} nicht verteilt` : ""}`, "#f5a623"]],
    ["weather", "Wetter", ((_a3 = e.weather) == null ? void 0 : _a3.cur) ? `Wind ${windText(e.weather).replace(/ \(\d+°\)/, "").replace(/ \(Bft \d+\)/, "")}` : "Wind, Temperatur, Warnungen", "#0057b8"],
    ["doku", "Dokumentation", "Fotos, Einsatztagebuch, Messprotokoll", "#5b21b6"],
    ["present", "Präsentation", "Alles auf einen Blick für den großen Bildschirm", "#34c759"],
    ["plans", "Feuerwehrpläne", (() => {
      const n = nearPlans(e);
      return n.length ? `In der Nähe: ${n.map((p) => p.name).join(", ")}` : `${plans().length} Objekt${plans().length === 1 ? "" : "e"} – keiner in der Nähe`;
    })(), "#c2185b"],
    ["log", "Einsatzverlauf", last2 ? hhmm4(last2.t) + " " + last2.text : "", "#6b7280"]
  ];
  $("#menuView").innerHTML = `<div class="page menu-page">
    <div class="menu-head">
      <div><h2>${esc(e.title)}</h2><p>${esc([e.stichwort, e.ort].filter(Boolean).join(" · ") || "Kein Einsatzort eingetragen")}</p>
      <p class="muted">angelegt ${fmtDateTime(start)} · seit ${dur >= 60 ? Math.floor(dur / 60) + " h " : ""}${dur % 60} min</p></div>
      <div class="menu-head-btns"><button class="btn" data-menu="nav">${ICON.nav} Navigation</button><button class="btn" data-menu="meta">Einsatzdaten</button>
      ${e.closed ? `<button class="btn" data-menu="closed">Abgeschlossen ${hhmm4(e.closed)} · Export</button>` : notHost() ? "" : '<button class="btn primary" data-menu="close">Einsatz abschließen</button>'}</div></div>
    <div class="tiles">${tiles.filter(([m]) => allowed(m === "plans" || m === "log" ? "map" : m)).map(([m, name, sub, c]) => `<button class="tile" ${m === "log" || m === "plans" ? `data-menu="${m}"` : `data-go="${m}"`} style="--c:${c}"><span class="tile-ic">${TILE_ICONS[m]}</span><b>${name}</b><small>${esc(sub)}</small></button>`).join("")}</div>
    ${allowed("map") ? `<div class="tiles small">
      <button class="tile" data-menu="rec" style="--c:#6b7280"><span class="tile-ic">${TILE_ICONS.rec}</span><b>Aufzeichnungen</b><small>${prefs.recMin ? `automatisch alle ${prefs.recMin} min` : "automatisch aus"}</small></button>
    </div>` : ""}
    ${lvOf(e) !== "gross" ? `<button class="lv-more" data-menu="level">${lvBars(lvOf(e))}<span><b>Lage größer? Weitere Module zuschalten</b><small>${lvOf(e) === "doku" ? "Lagekarte mit Grundriss und Feuerwehrplänen, später Kräfte, Funkskizze, Wetter, Präsentation" : "Kräfte, Funkskizze, Wetter und Präsentation"} – alle Daten bleiben erhalten</small></span><b class="lv-plus">+</b></button>` : ""}
    <p class="hint">Zwischen den Bereichen wechselst du jederzeit oben in der Leiste; das Kachel-Symbol ganz links bringt dich hierher zurück.</p></div>`;
}
$("#menuView").addEventListener("click", (e) => {
  var _a3, _b2;
  const go = (_a3 = e.target.closest("[data-go]")) == null ? void 0 : _a3.dataset.go;
  if (go) return setMode(go);
  const a = (_b2 = e.target.closest("[data-menu]")) == null ? void 0 : _b2.dataset.menu;
  if (a === "meta") editMeta();
  if (a === "level") levelDlg();
  if (a === "nav") navDlg();
  if (a === "rec") recordDlg();
  if (a === "plans") planLibDlg();
  if (a === "close") closeEinsatz();
  if (a === "closed") closedDlg();
  if (a === "log") {
    setMode("map");
    document.body.classList.add("log-open");
    setTimeout(resizeMap, 260);
  }
});
var hhmm4 = (t) => new Date(t).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
function renderPresent() {
  var _a3;
  if (document.body.dataset.mode !== "present" || !S.e) return;
  const e = S.e, rows = timelineEntries(), v = S.view;
  document.body.classList.toggle("viewing", !!v);
  const start = rows.length ? Math.min(e.created || Infinity, rows[0].t) : e.created;
  const dur = Math.max(0, Math.round((Date.now() - start) / 6e4));
  $("#presBar").innerHTML = (e.stichwort ? `<span class="pm">${esc(e.stichwort)}</span>` : "") + (e.ort ? `<span class="pm">${esc(e.ort)}</span>` : "") + (start ? `<span class="pm">seit ${hhmm4(start)} (${dur >= 60 ? Math.floor(dur / 60) + " h " : ""}${dur % 60} min)</span>` : "") + (e.afs ? (() => {
    const c = jobCounts(e);
    return `<span class="pm">Einsatzstellen <b>${c.open + c.run}</b> offen · <b>${c.done}</b> abgeschlossen</span><span class="pm">Einsatzkräfte <b>${crewTotal(e)}</b></span>`;
  })() : "") + (e.afs ? "" : (() => {
    const t = totals(e);
    return t.n ? `<span class="pm">Stärke <b>${stText(t.s)}</b>${t.pa ? ` · PA ${t.pa}` : ""}</span>` : "";
  })()) + (((_a3 = e.weather) == null ? void 0 : _a3.cur) && !v ? `<span class="pm">Wind ${esc(windText(e.weather).replace(/ \(\d+°\)/, ""))}</span>` : "") + (v ? viewBar() : '<button class="btn small" data-rec="list">Aufzeichnungen</button>') + `<span class="pc">${hhmm4(v ? v.t : Date.now())}</span>`;
  if (e.afs) renderPresAfs(rows);
  else renderPresPanels(rows);
  const last2 = rows.slice(-5).reverse();
  $("#presLog").innerHTML = last2.length ? `<h4>${v ? "Meldungen bis " + hhmm4(v.t) : "Letzte Meldungen"}</h4>` + last2.map((r) => `<div class="pr"><b>${hhmm4(r.t)}</b><span>${esc(r.text)}</span></div>`).join("") : "";
}
setInterval(renderPresent, 2e4);
function renderPresPanels(rows) {
  var _a3, _b2;
  const e = S.e, v = S.view, forces = (v && v.forces || e.forces || []).filter((f) => f.status !== "ab");
  const t = totals(e), secs = sectionsOf(e);
  presLayout(e, v, forces, secs);
  const st2 = (f) => stText((f.staerke || [0, 0, 0]).map((z) => +z || 0));
  const groups = [
    ...secs.map((s) => ({ name: s.name, color: s.color, funk: s.funk, units: forces.filter((f) => f.sec === s.id) })),
    { name: "Direkt Einsatzleitung", color: "#ffd500", units: forces.filter((f) => f.sec === "el") },
    { name: "Alarmierte Mittel", color: "#8a8f98", units: forces.filter((f) => !f.sec || f.sec !== "el" && !secs.some((s) => s.id === f.sec)) }
  ].filter((g) => g.units.length);
  $("#presForces").innerHTML = `<h3>Kräfte</h3>
    <div class="pp-big"><b>${stText(t.s)}</b><span>${t.pa ? `PA ${t.pa} · ` : ""}${t.n} Einheit${t.n === 1 ? "" : "en"} vor Ort</span></div>
    <div class="pp-scroll">${groups.map((g) => `<div class="pp-sec" style="--c:${g.color}"><b>${esc(g.name)}</b>${g.funk ? `<span>📻 ${esc(g.funk)}</span>` : ""}</div>
      ${g.units.map((f) => {
    var _a4;
    return `<div class="pp-unit"><i style="background:${((_a4 = STATUS2[f.status]) == null ? void 0 : _a4.color) || "#888"}"></i><span>${esc(f.name || f.typ)}${f.name && f.typ ? ` <small>${esc(f.typ)}</small>` : ""}</span><em>${st2(f)}</em></div>`;
  }).join("")}`).join("") || '<p class="muted">Noch keine Einheiten erfasst.</p>'}</div>`;
  const { svg } = radioSVG();
  $("#presRadio").innerHTML = `<h3>Funkskizze</h3><div class="pp-svg">${svg.replace(/ width="[\d.]+" height="[\d.]+"/, ' preserveAspectRatio="xMidYMid meet"')}</div>`;
  const wx = e.weather, c = wx == null ? void 0 : wx.cur;
  $("#presSide").innerHTML = `<h3>Wetter</h3>${c ? `<div class="pp-wx">${windArrow(86, c.wdir)}<div><b>${dirName2(c.wdir)} ${(_a3 = c.wspd) != null ? _a3 : "–"} km/h</b><span>Böen ${(_b2 = c.gust) != null ? _b2 : "–"} km/h · Bft ${c.wspd != null ? [1, 6, 12, 20, 29, 39, 50, 62, 75, 89, 103, 118].findIndex((x) => c.wspd < x) + 1 || 12 : "–"}</span>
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
  const show2 = [["#floorView", hasFloor], ["#presRadio", hasRadio], ["#presForces", forces.length > 0], ["#presSide", true]];
  const vis = show2.filter((x) => x[1]).map((x) => x[0]), hid = show2.filter((x) => !x[1]).map((x) => x[0]);
  const key2 = vis.join();
  if (key2 === presKey) return;
  presKey = key2;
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
  let st2 = document.getElementById("presLayout");
  if (!st2) {
    st2 = document.createElement("style");
    st2.id = "presLayout";
    document.head.append(st2);
  }
  st2.textContent = css;
  setTimeout(resizeMap, 50);
}
function renderPresAfs(rows) {
  var _a3, _b2;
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
  $("#presSide").innerHTML = `<h3>Wetter</h3>${cu ? `<div class="pp-wx">${windArrow(86, cu.wdir)}<div><b>${dirName2(cu.wdir)} ${(_a3 = cu.wspd) != null ? _a3 : "–"} km/h</b><span>Böen ${(_b2 = cu.gust) != null ? _b2 : "–"} km/h${cu.temp != null ? " · " + String(cu.temp).replace(".", ",") + " °C" : ""}${cu.cond ? " · " + esc(cu.cond) : ""}</span><small>Stand ${hhmm4(wx.obs || wx.t)}</small></div></div>
      ${(wx.alerts || []).slice(0, 2).map((a) => `<div class="pp-alert">${esc(a.head || a.ev)}</div>`).join("")}` : '<p class="muted">Noch keine Wetterdaten – unter „Wetter“ abrufen.</p>'}
    ${hrs.length ? `<h3>Nächste Stunden</h3><table class="pp-hours"><tr>${hrs.map((h) => `<th>${hhmm4(h.t)}</th>`).join("")}</tr>
      <tr>${hrs.map((h) => {
    var _a4, _b3;
    return `<td><span class="mini-arrow" style="display:inline-block;transform:rotate(${((_a4 = h.wdir) != null ? _a4 : 0) + 180}deg)">↑</span> ${(_b3 = h.wspd) != null ? _b3 : "–"}</td>`;
  }).join("")}</tr>
      <tr>${hrs.map((h) => {
    var _a4;
    return `<td class="gust">${(_a4 = h.gust) != null ? _a4 : "–"}</td>`;
  }).join("")}</tr>
      <tr>${hrs.map((h) => {
    var _a4;
    return `<td class="rain">${String((_a4 = h.prec) != null ? _a4 : 0).replace(".", ",")}</td>`;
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
  var _a3;
  const md = document.body.dataset.mode;
  if (md === "floor") return exportFloorDlg();
  if (md === "map") return exportMap();
  if (md === "forces") return exportForcesCSV();
  if (md === "radio") return exportRadio();
  if (md === "weather") return (_a3 = $("#weatherView [data-a=log]")) == null ? void 0 : _a3.click();
  if (md === "menu") return exportJSON(S.e);
  const sh = sheet({ title: S.view ? "Aufzeichnung " + fmtDateTime(S.view.t) + " exportieren" : "Exportieren", body: `<div class="list">
    <button class="list-btn" data-a="map">Lagekarte als Bild</button><button class="list-btn" data-a="floor">Grundriss als Bild</button></div>` });
  sh.body.addEventListener("click", (e) => {
    var _a4;
    const a = (_a4 = e.target.closest("[data-a]")) == null ? void 0 : _a4.dataset.a;
    if (!a) return;
    sh.close();
    if (a === "map") exportMap();
    else exportFloorDlg();
  });
});
$("#eTitle").addEventListener("click", editMeta);
$("#menuBtn").addEventListener("click", () => settingsDlg(true));
var _a;
(_a = $("#homeMenuBtn")) == null ? void 0 : _a.addEventListener("click", () => settingsDlg(false));
window.addEventListener("lk:unit", () => renderMenu());
function settingsDlg(inE2) {
  const E1 = inE2 && S.e;
  const sh = sheet({ title: "Einstellungen", body: `
    <h4 class="list-head">${E1 ? "Dieser Einsatz" : "Einsätze"}</h4>
    <div class="list">
      ${E1 ? `<button class="list-btn" data-a="level">Umfang des Einsatzes (Stufe: ${LEVELS[lvOf(S.e)].name})…</button>
      <button class="list-btn" data-a="doku">Dokumentation: Fahrzeug, OneDrive, PIN, Messgerät…</button>
      <button class="list-btn" data-a="rec">Aufzeichnungen (Lagekarte + Grundriss)…</button>
      <button class="list-btn" data-a="json">Einsatz als Datei sichern / teilen</button>` : ""}
      <button class="list-btn" data-a="import">Einsatz aus Datei öffnen…</button>
    </div>
    <h4 class="list-head">Gerät und Einheit</h4>
    <div class="list">
      <button class="list-btn" data-a="veh">Mein Fahrzeug (dieses Tablet)</button>
      <button class="list-btn" data-a="unit">Einheit (Tablets automatisch verbinden)…</button>
      <button class="list-btn" data-a="sb">Supabase-Verbindung einrichten…</button>
      <label class="check"><input type="checkbox" name="penOnly" ${prefs.penOnly ? "checked" : ""}> Nur Apple Pencil zeichnet <small>(Finger verschieben und zoomen immer)</small></label>
      <label class="check"><input type="checkbox" name="einsatzTon" ${prefs.einsatzTon !== false ? "checked" : ""}> Ton bei neuem Einsatz <small>(Fünftonfolge ${ALARM_CODE})</small> <button type="button" class="btn small" data-tone>Anhören</button></label>
      <label class="check">Bildschirmschoner auf der Startseite <select class="input small" name="saverMin">${SAVER_OPTS.map((m) => {
    var _a3;
    return `<option value="${m}" ${((_a3 = prefs.saverMin) != null ? _a3 : 5) === m ? "selected" : ""}>${m ? `nach ${m} min` : "aus"}</option>`;
  }).join("")}</select></label>
    </div>
    <h4 class="list-head">Hilfe und App</h4>
    <div class="list">
      <button class="list-btn" data-a="help">Kurzanleitung</button>
      <button class="list-btn" data-a="news">Was ist neu${newsUnread(NEWS_KEY, NEUES) ? ' <span class="badge">neu</span>' : ""}</button>
      <button class="list-btn" data-a="fb">🐞 Fehler melden / 💡 Verbesserung vorschlagen…</button>
      <div data-fbslot></div>
      <button class="list-btn" data-a="dsgvo">Datenschutz</button>
      <button class="list-btn" data-a="upd">App aktualisieren (Version ${APP_VERSION})</button>
    </div>` });
  const fbSlot = () => {
    const st2 = fbState(), el2 = sh.body.querySelector("[data-fbslot]");
    if (!el2) return;
    el2.innerHTML = st2.reader ? `<button class="list-btn" data-a="fblist">Rückmeldungen ansehen${st2.open ? ` <span class="badge">${st2.open} offen</span>` : ""}</button>` : !st2.any ? '<button class="list-btn" data-a="fbclaim">Rückmeldungen auf diesem Gerät empfangen…</button>' : st2.why ? `<div class="hint">${esc(st2.why)}</div>` : "";
  };
  fbSlot();
  refreshStatus().then(fbSlot);
  sh.body.addEventListener("change", (e) => {
    if (e.target.name === "penOnly") {
      prefs.penOnly = e.target.checked;
      savePrefs();
    }
    if (e.target.name === "saverMin") {
      prefs.saverMin = +e.target.value;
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
    var _a3;
    const a = (_a3 = e.target.closest("[data-a]")) == null ? void 0 : _a3.dataset.a;
    if (!a) return;
    sh.close();
    if (a === "sb") setupDlg();
    if (a === "level") levelDlg();
    if (a === "rec") recordDlg();
    if (a === "unit") unitDlg();
    if (a === "veh") vehicleDlg((ok) => {
      if (ok) {
        vehAsSaved();
        render4();
      }
    });
    if (a === "json") exportJSON(S.e);
    if (a === "help") help();
    if (a === "news") showNews();
    if (a === "dsgvo") privacy();
    if (a === "doku") withDoku((ed) => ed.settings());
    if (a === "upd") hardUpdate();
    if (a === "import") $("#importFile").click();
    if (a === "fb") feedbackDlg();
    if (a === "fblist") feedbackList();
    if (a === "fbclaim") claimReader();
  });
}
function editMeta() {
  const e = S.e;
  sheet({
    title: "Einsatzdaten",
    body: `<form class="form">
      <label>Einsatz / Stichwort<input class="input" name="title" value="${esc(e.title)}"></label>
      <label>Einsatzort<input class="input" name="ort" value="${esc(e.ort || "")}"></label>
      <label>Zusatz (z. B. Alarmstufe, Einsatznummer)<input class="input" name="stichwort" value="${esc(e.stichwort || "")}"></label></form>`,
    buttons: [{ label: "Abbrechen" }, { label: "Speichern", cls: "primary", onClick: (api2) => {
      const f = new FormData(api2.body.querySelector("form"));
      commit((x) => {
        x.title = f.get("title").trim() || x.title;
        if (x.ort !== f.get("ort").trim()) x.ziel = null;
        x.ort = f.get("ort").trim();
        x.stichwort = f.get("stichwort").trim();
      });
    } }]
  });
}
function privacy() {
  sheet({ title: "Datenschutz", wide: true, body: `<div class="help">
    <h4>Wo die Daten liegen</h4>
    <ul><li>Einsätze, Kräfte, Meldungen, Aufzeichnungen und Feuerwehrpläne werden nur auf diesem Gerät gespeichert. Kein Tracking, keine Werbung, keine Analyse.</li>
    <li>Schutz über die Geräteverschlüsselung: Das iPad muss mit Code gesperrt sein.</li>
    <li>Mit Supabase-Verbindung werden Einsatzdaten zwischen den Tablets der Einheit über Server in Frankfurt abgeglichen. Die Inhalte sind Ende-zu-Ende-verschlüsselt: Der Schlüssel steckt nur im Einladungslink, Supabase sieht keine Einsatzinhalte, nur Gerätenamen und Zeitpunkte. Beim Beenden für alle wird die Serverkopie gelöscht. Einladungslinks wie Passwörter behandeln. Ein Auftragsverarbeitungsvertrag mit Supabase ist trotzdem nötig (kostenlos). Feuerwehrpläne werden nicht hochgeladen – nur eine Planseite, die ihr auf den Grundriss legt, wird als Bild mit den Tablets geteilt.</li>
    <li><b>Feuerwehrpläne</b> der Einheit liegen Ende-zu-Ende-verschlüsselt (PDF und Objektdaten) bei Supabase in Frankfurt und offline auf den Geräten der Einheit. Neu anlegen dürfen alle Konten der Einheit (auch Tablets), ändern und löschen nur Admins und Führungskräfte mit Personenkonto; Gäste nichts davon. Gäste und Gerätekonten mit „Pläne offline“ aus bekommen nur den Plan des laufenden Einsatzes, der bei Einsatzende wieder gelöscht wird. Gesperrte oder abgemeldete Geräte löschen die Pläne beim nächsten Kontakt mit dem Server.</li>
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
    <li>Exportdateien (Einsatz, Pläne) sind nicht verschlüsselt: nur über dienstliche Wege weitergeben und nach Gebrauch löschen.</li>
    <li>Abgeschlossene Einsätze nach der Nachbereitung löschen (Startseite → Einsatz → Löschen).</li></ul>
  </div>` });
}
function help() {
  sheet({ title: "Kurzanleitung", wide: true, body: `<div class="help">
    <h4>AFS-Lage (Abschnittsführungsstelle)</h4>
    <ul><li>Beim „Neuer Einsatz“ die Einsatzart <b>AFS-Lage</b> wählen. Die AFS legt unter <b>Einsatzstellen</b> Aufträge an (Adresse, Hinweis, auch per Fax-Foto), jede bekommt eine laufende Nummer, und weist sie einem Fahrzeug zu.</li>
    <li>Fahrzeuge treten mit dem Gast-Link bei (QR-Code unter „Einheit“), melden sich als Fahrzeug an und tragen den Gruppenführer ein. Sie sehen nur ihre Aufträge: Navigation, Status, Kurzbericht mit Fotos. Auf den Fahrzeuggeräten wird nichts dauerhaft gespeichert.</li>
    <li>Solange ein Fahrzeug angemeldet ist, geht sein Standort an die AFS (📍 auf dem Gerät). Ende beim Ausbuchen oder Lageende.</li>
    <li>„Liste Landkreis (CSV)“ und „Berichte (PDF)“ fassen alle Einsatzstellen zusammen.</li></ul>
    <h4>Umfang (Stufen)</h4>
    <ul><li>Beim Anlegen wählst du den Umfang: <b>Doku</b> (nur Dokumentation), <b>Lagekarte</b> (Karte, Grundriss, Feuerwehrpläne, Einsatzverlauf + Doku) oder <b>Große Lage</b> (zusätzlich Kräfte, Funkskizze, Wetter, Präsentation).</li>
    <li>Wird die Lage größer: oben auf das Stufen-Symbol neben den Bereichen tippen und erweitern. Alles bisher Erfasste bleibt erhalten; der Wechsel steht im Einsatzverlauf und gilt für alle verbundenen Tablets.</li></ul>
    <h4>Lagekarte</h4>
    <ul><li><b>Zeichen</b>: Taktisches Zeichen wählen, dann auf die Karte tippen (mehrfach möglich).</li>
    <li><b>Pfeil, Linie, Absperrung, Bereich, Freihand</b>: mit Finger oder Apple Pencil zeichnen. Farbe unten in der Werkzeugleiste.</li>
    <li><b>Bewegen</b>: Karte verschieben, Zeichen ziehen, Objekt antippen zum Bearbeiten (Beschriftung, Uhrzeit, Löschen).</li>
    <li>Mit <b>zwei Fingern</b> kann man immer verschieben und zoomen.</li>
    <li><b>Einsatzverlauf</b> (Listen-Knopf): Meldungen mit Uhrzeit eintragen. Jedes Zeichen bekommt automatisch eine Uhrzeit.</li>
    </ul>
    <h4>Kräfteübersicht</h4>
    <ul><li><b>+ Einheit</b>: Fahrzeugtyp wählen (Besatzung und Atemschutzgeräteträger werden vorbelegt), Funkrufname, Status, Einsatzabschnitt, Auftrag.</li>
    <li>Fahrzeuge und Einheiten, die auf der Lagekarte stehen, erscheinen automatisch in der Übersicht.</li>
    <li>Status antippen: Anfahrt, Am Einsatzort, Im Einsatz, Bereitstellung, Abgerückt. Jeder Wechsel steht mit Uhrzeit im Einsatzverlauf. Oben steht die Stärke (Führer/Unterführer/Mannschaft/Gesamt) und die Zahl der PA-Träger vor Ort.</li></ul>
    <h4>Funkskizze &amp; Einsatzabschnitte</h4>
    <ul><li>Einsatzleitung und Abschnitte mit Leiter und Funkgruppe; die Einheiten erscheinen automatisch unter ihrem Abschnitt. Export als Bild über den Teilen-Knopf oben rechts.</li>
    <li>Auf der Lagekarte einen <b>Bereich</b> zeichnen, antippen und einen <b>Einsatzabschnitt</b> wählen: der Bereich bekommt Farbe und Namen des Abschnitts.</li></ul>
    <h4>Wetter</h4>
    <ul><li>Aktuelles Wetter des Deutschen Wetterdienstes für den Einsatzort (Kartenmitte): Wind mit Richtungspfeil, Böen, Temperatur, Feuchte, Niederschlag, Vorhersage der nächsten Stunden und DWD-Warnungen.</li>
    <li>Aktualisiert sich alle 15 Minuten. Der Windpfeil erscheint auch auf der Lagekarte und im Export; eine Winddrehung ab 45° wird im Einsatzverlauf vermerkt.</li></ul>
    <h4>Aufzeichnung</h4>
    <ul><li>Die App sichert Lagekarte und Grundriss automatisch <b>alle 15 Minuten</b> (einstellbar: aus, 5, 10, 15, 30, 60 min), solange der Einsatz geöffnet ist. Unveränderte Stände werden übersprungen.</li>
    <li>Über die Kachel <b>Aufzeichnungen</b> in der Einsatzübersicht oder ⋯ › Aufzeichnungen: Liste aller Stände, <b>Jetzt aufzeichnen</b>, Abstand ändern.</li>
    <li>Einen Stand antippen: er erscheint in der Präsentation (Karte und Innenansicht). Mit ◀ ▶ blättern, mit dem Export-Knopf als Bild sichern, „Zur aktuellen Lage“ beendet die Ansicht.</li>
    <li>Die Aufzeichnungen sind in „Als Datei sichern“ enthalten.</li></ul>
    <h4>Einheit (mehrere Tablets)</h4>
    <ul><li>Eigene Geräte melden sich auf der Startseite mit <b>Anmelden</b> (Benutzerkonto: Name + Passwort) an. Konten legt ein <b>Admin</b> unter ⋯ › <b>Einheit</b> › Benutzerkonten an: Personenkonten (melden sich an und ab) oder Gerätekonten (bleiben angemeldet, Einstellungen werden im Konto gesichert).</li>
    <li>Rollen: <b>Admin</b> verwaltet Konten, FE2 und Einladungslinks. <b>Führungskraft</b> legt Einsätze an, leitet und beendet sie und gibt Gäste frei. Passwort vergessen: ein Admin vergibt ein neues.</li>
    <li>Fremde Tablets (Nachbarwehr, KBM …) bekommen den <b>Gast-Link</b>. Sie erscheinen als „wartet auf Freigabe“; eine Führungskraft gibt sie mit einem Tipp frei. Nach Einsatzende ist die Gast-Freigabe automatisch wieder weg.</li>
    <li>Konten und Geräte können gesperrt werden (z. B. bei Verlust). <b>Einladungslinks erneuern</b> macht alte Links ungültig.</li>
    <li>Startet ein Tablet einen <b>Neuen Einsatz</b>, werden alle anderen automatisch eingebucht. Läuft schon einer, bietet die App das Beitreten an.</li>
    <li>Das startende Tablet ist <b>Host</b> (rotes Schild oben). Über das Schild: Host an ein anderes Gerät der Einheit übergeben, Host übernehmen (z. B. wenn das Tablet ausfällt) oder den Einsatz für alle beenden.</li></ul>
    <h4>Fahrzeug abstellen</h4>
    <ul><li>Unter ⋯ › <b>Mein Fahrzeug</b> einmal festlegen, zu welchem Fahrzeug dieses Tablet gehört (Zeichen, Text, Funkrufname).</li>
    <li>Am Einsatzort am Fahrzeug den Knopf <b>Fahrzeug abstellen</b> (rechts auf der Karte) drücken, Genauigkeit abwarten, <b>Hier fixieren</b>. Das Fahrzeug steht dann fest auf der Lagekarte, auch wenn das Tablet weggetragen wird. Erneut drücken versetzt es.</li></ul>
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
    <li>Alles wird nur auf diesem Gerät gespeichert. Sicherung über „Als Datei sichern“.</li></ul></div>` });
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
    var _a3;
    if (S.e) persist();
    (_a3 = reg0 == null ? void 0 : reg0.waiting) == null ? void 0 : _a3.postMessage("skip");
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
      var _a3, _b2, _c;
      try {
        (_c = (_b2 = (_a3 = reg == null ? void 0 : reg.update) == null ? void 0 : _a3.call(reg)) == null ? void 0 : _b2.catch) == null ? void 0 : _c.call(_b2, () => {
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
  var _a3, _b2;
  if (S.e) persist();
  toast("App wird neu geladen…");
  try {
    for (const r of await ((_b2 = (_a3 = navigator.serviceWorker) == null ? void 0 : _a3.getRegistrations) == null ? void 0 : _b2.call(_a3)) || []) await r.unregister();
    for (const k of await caches.keys()) if (!k.startsWith("lk-tiles")) await caches.delete(k);
  } catch (e) {
  }
  location.reload();
}
$(".home-foot").insertAdjacentHTML("beforeend", ` · Version ${APP_VERSION} · <a href="#" id="newsLink">Was ist neu${newsUnread(NEWS_KEY, NEUES) ? ' <span class="badge">neu</span>' : ""}</a> · <a href="#" id="hardUpdate">App aktualisieren</a>`);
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
var _a2, _b;
(_b = (_a2 = navigator.storage) == null ? void 0 : _a2.persist) == null ? void 0 : _b.call(_a2).catch(() => {
});
setTimeout(() => preload(), 15e3);
showHome();
window.Lagekarte = {
  rooms: () => S.e ? listRooms(S.e, roomArea) : [],
  // Einsatzdaten für die Doku (ohne Mitteiler/Bemerkung – die bleiben nur im Speicher, s. takeFax)
  einsatz: () => {
    var _a3, _b2;
    return S.e && { id: S.e.id, created: S.e.created, ...S.e.alarm || {}, stichwort: ((_a3 = S.e.alarm) == null ? void 0 : _a3.stichwort) || S.e.stichwort || S.e.title, strasse: ((_b2 = S.e.alarm) == null ? void 0 : _b2.strasse) || S.e.ort || "", closed: S.e.closed || null };
  },
  // Fahrzeug dieses Tablets – gilt für Lagekarte und Doku gemeinsam
  vehicle: () => prefs.myVeh ? prefs.myVeh.text || prefs.myVeh.label || "" : "",
  setVehicle: (name) => {
    var _a3, _b2, _c;
    name = String(name || "").trim();
    if (!name) return;
    prefs.myVeh = { key: ((_a3 = prefs.myVeh) == null ? void 0 : _a3.key) || Math.random().toString(36).slice(2, 10), sym: ((_b2 = prefs.myVeh) == null ? void 0 : _b2.sym) || "fw-hlf", label: ((_c = prefs.myVeh) == null ? void 0 : _c.label) || "", ...prefs.myVeh, text: name };
    savePrefs();
  },
  // Lagebericht für das Einsatztagebuch: Lagekarte, Grundriss, Funkskizze als Bilder, Stärkemeldung und Wetter
  report: async () => buildReport(),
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
      toast("Supabase-Zugangsdaten übernommen – jetzt „Einheit einrichten“", 5e3);
    }
  }
}
initUnit({ open: (id) => openEinsatz(id), home: () => showHome(), vehicle: (after, opt) => vehicleDlg(after, opt), alarm: alarmEinsatz });
checkJoinHash();
window.addEventListener("hashchange", checkJoinHash);
window.__lkReady = true;
