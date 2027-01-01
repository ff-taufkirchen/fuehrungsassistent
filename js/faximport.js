// AFS-Lage: mehrere Einsatzfaxe auf einmal übernehmen (Dateien hineinziehen oder auswählen).
// Bilder und PDFs werden nacheinander auf dem Gerät gelesen und als Liste zum Prüfen gezeigt. Gespeichert werden
// nur die Angaben der angelegten Einsatzstellen, nicht die Faxe selbst.
import { sheet, toast, esc, uid } from './util.js';
import { readFaxImage, parseAlarmFax, faxQuality, faxReadable } from './faxocr.js';

// ---------------------------------------------------------------- Auswertung (ohne DOM testbar)
// Gelesenes Fax → Angaben einer Einsatzstelle
export function faxToJob(r) {
  const sw = String(r?.schlagwort || '').replace(/^#?[A-Z]{1,3}\d{3,5}#/, '').replace(/#/g, ' ').trim();
  return { title: [r?.stichwort, sw].filter(Boolean).join(' – '), adr: [r?.strasse, r?.ort].filter(Boolean).join(', '), hint: String(r?.bemerkung || '').slice(0, 300),
    lnr: r?.nr || '', ll: r?.koord ? [+r.koord.lat.toFixed(6), +r.koord.lng.toFixed(6)] : null };
}
// PDF-Seite: 'leer', 'weiter' (zweite Seite des Fax davor) oder 'neu'. Im Zweifel 'neu', damit kein Einsatz verschwindet
export function pageKind(text) {
  const t = String(text || '');
  if ((t.match(/\p{L}/gu) || []).length < 12) return 'leer';
  const r = parseAlarmFax(t);
  if (r.nr || r.strasse || r.ort || r.schlagwort || r.stichwort || r.koord || /einsatz\s*(ort|grund)|mitteiler|alarmfax/i.test(t)) return 'neu';
  return faxQuality(t).junk < 0.2 ? 'weiter' : 'neu';
}
// Seiten einer Datei zu Faxen zusammenfassen: [{ text, pages: [Index…] }]
export function groupPages(texts) {
  const out = [];
  texts.forEach((t, i) => {
    const k = pageKind(t), last = out[out.length - 1];
    if (k === 'leer') return;
    if (k === 'weiter' && last) { last.text += '\n' + t; last.pages.push(i); } else out.push({ text: t, pages: [i] });
  });
  return out;
}
const key = s => String(s || '').toLowerCase().replace(/[^\p{L}\d]/gu, '');
// Gleiches Fax? Über die Einsatznummer, ohne Nummer über Stichwort und Adresse
export function sameFax(a, b) {
  const nr = x => /\d{5,}/.test(key(x.lnr)) ? key(x.lnr) : '';
  if (nr(a) && nr(b)) return nr(a) === nr(b);
  return !!key(a.adr) && key(a.adr) === key(b.adr) && key(a.title) === key(b.title);
}
// Textebene eines PDF zeilenweise, Abstände bleiben als Leerzeichen erhalten (der Leser erkennt daran Spalten)
export function pdfLines(items) {
  const its = items.filter(i => i.str.trim()).map(i => ({ x: i.transform[4], y: i.transform[5], w: i.width || 0, s: i.str }));
  const lines = [];
  for (const i of its.sort((a, b) => b.y - a.y)) { const l = lines[lines.length - 1]; if (l && Math.abs(l.y - i.y) <= 3) l.its.push(i); else lines.push({ y: i.y, its: [i] }); }
  return lines.map(l => { let s = '', end = null;
    for (const i of l.its.sort((a, b) => a.x - b.x)) { const cw = i.w / i.s.length || 5, gap = end === null ? 0 : (i.x - end) / cw; s += (gap > 0.25 ? ' '.repeat(Math.max(1, Math.round(gap))) : '') + i.s; end = i.x + i.w; }
    return s; }).join('\n').normalize('NFC');
}

// ---------------------------------------------------------------- Dateien lesen
const isPdf = f => f.type === 'application/pdf' || /\.pdf$/i.test(f.name);
async function pdfPages(file, pdf, progress, on) {
  const doc = await (await pdf()).getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise, out = [];
  try {
    for (let n = 1; n <= doc.numPages && on(); n++) {
      const pre = doc.numPages > 1 ? `Seite ${n} von ${doc.numPages}: ` : '';
      progress(pre + 'wird gelesen…');
      const page = await doc.getPage(n), v0 = page.getViewport({ scale: 1 }), vp = page.getViewport({ scale: 2200 / Math.max(v0.width, v0.height) });
      const cv = document.createElement('canvas'); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
      const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height);
      await page.render({ canvasContext: cx, viewport: vp }).promise;
      const img = await new Promise((res, rej) => cv.toBlob(b => b ? res(b) : rej(new Error('Seite nicht darstellbar')), 'image/jpeg', 0.9));
      let text = pdfLines((await page.getTextContent()).items);
      if (!faxReadable(faxQuality(text)) && !(out.length && pageKind(text) === 'weiter')) text = await readFaxImage(img, ocr(t => progress(pre + t)));
      out.push({ text, img }); page.cleanup();
    }
  } finally { doc.destroy(); }
  return out;
}
const ocr = say => m => { if (m.status === 'recognizing text') say(`${m.retry ? 'schwer lesbar, neuer Versuch' : 'wird gelesen'}… ${Math.round(m.progress * 100)} %`); };

// ---------------------------------------------------------------- Dialog
let D = null;   // offener Dialog: { rows, queue, … }
const READ = 'read', OK = 'ok', BAD = 'bad';
// o: { parse(text) → Faxdaten, pdf() → pdf.js, prios: [[Wert, Name, Farbe]], jobs() → vorhandene Einsatzstellen, add(Liste) → false = abgelehnt }
export function importFaxes(files, o) {
  files = [...files]; if (!files.length) return;
  if (!D) open(o);
  for (const f of files) { const row = { id: uid(), st: READ, msg: 'wartet…', name: f.name || 'Fax', urls: [] }; D.rows.push(row); D.queue.push([row, f]); }
  draw(); work(D);
}
function open(o) {
  const body = document.createElement('div'); body.className = 'fxi';
  const d = D = { o, rows: [], queue: [], busy: false, body };
  d.sh = sheet({ title: 'Einsatzfaxe übernehmen', body, wide: true, buttons: [{ label: 'Schließen' }, { label: 'Anlegen', cls: 'primary', onClick: () => create(d) }] });
  d.btn = d.sh.el.querySelector('.sheet-foot .primary');
  // Tipp neben den Dialog schließt ihn hier nicht, sonst wären alle gelesenen Faxe weg
  d.sh.el.addEventListener('pointerdown', ev => { if (ev.target === d.sh.el) ev.stopImmediatePropagation(); }, true);
  d.sh.onClose = () => { for (const r of d.rows) r.urls.forEach(u => URL.revokeObjectURL(u)); d.rows = []; d.queue = []; d.off = true; if (D === d) D = null; };
  const row = ev => d.rows.find(r => r.id === ev.target.closest('[data-r]')?.dataset.r);
  body.addEventListener('input', ev => { const r = row(ev), n = ev.target.name; if (!r || !['title', 'adr', 'hint'].includes(n)) return;
    r[n] = ev.target.value; if (n === 'adr') r.ll = null;   // Koordinaten gehörten zur gelesenen Adresse
    if (r.st === BAD && n !== 'hint') { r.on = !!(r.title.trim() || r.adr.trim()); ev.target.closest('[data-r]').querySelector('[name=on]').checked = r.on; } foot(d); });
  body.addEventListener('change', ev => { const r = row(ev); if (!r) return; if (ev.target.name === 'on') { r.on = ev.target.checked; ev.target.closest('[data-r]').classList.toggle('off', !r.on); foot(d); } if (ev.target.name === 'prio') r.prio = +ev.target.value; });
  body.addEventListener('click', ev => { const r = row(ev); if (!r) return;
    if (ev.target.closest('[data-x]')) { r.urls.forEach(u => URL.revokeObjectURL(u)); d.rows = d.rows.filter(x => x !== r); d.queue = d.queue.filter(q => q[0] !== r); draw(); }
    if (ev.target.closest('[data-show]')) { r.show = !r.show; draw(); } });
}
const ready = d => d.rows.filter(r => r.st !== READ && r.on && (r.title.trim() || r.adr.trim()));
function foot(d) {
  const n = ready(d).length; d.btn.textContent = n === 1 ? '1 Einsatzstelle anlegen' : `${n} Einsatzstellen anlegen`; d.btn.disabled = !n;
}
function rowHtml(r, d) {
  if (r.st === READ) return `<div class="fxi-row read" data-r="${r.id}"><b>${esc(r.name)}</b><span class="hint" data-msg>${esc(r.msg)}</span><button class="icon-btn" data-x aria-label="Entfernen">✕</button></div>`;
  return `<div class="fxi-row ${r.on ? '' : 'off'}" data-r="${r.id}">
    <div class="fxi-h"><label class="check"><input type="checkbox" name="on" ${r.on ? 'checked' : ''}> anlegen</label><small>${esc([r.lnr, r.name].filter(Boolean).join(' · '))}</small>
      ${r.urls.length ? `<button class="btn small" data-show>${r.show ? 'Fax ausblenden' : 'Fax ansehen'}</button>` : ''}<button class="icon-btn" data-x aria-label="Entfernen">✕</button></div>
    ${r.note ? `<div class="fxi-note">${esc(r.note)}</div>` : ''}
    <div class="fxi-f"><input class="input" name="title" value="${esc(r.title)}" placeholder="Stichwort / Meldebild" aria-label="Stichwort" autocomplete="off"><input class="input" name="adr" value="${esc(r.adr)}" placeholder="Straße Hausnummer, Ort" aria-label="Adresse" autocomplete="off">
      <select class="input" name="prio" aria-label="Priorität">${d.o.prios.map(([v, n]) => `<option value="${v}" ${r.prio === v ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>
      <input class="input fxi-hint" name="hint" value="${esc(r.hint)}" placeholder="Hinweis an das Fahrzeug" aria-label="Hinweis an das Fahrzeug" autocomplete="off"></div>
    ${r.show ? r.urls.map(u => `<img class="fxi-img" src="${u}" alt="Fax">`).join('') : ''}</div>`;
}
// Nur geänderte Zeilen neu zeichnen, damit die Eingabe in anderen Zeilen nicht unterbrochen wird
function draw(d = D) {
  if (!d || d.off) return;
  if (!d.list) { d.body.innerHTML = '<div class="hint">Bitte kurz prüfen. Weitere Faxe kannst du jederzeit dazulegen.</div><div class="fxi-list"></div>'; d.list = d.body.querySelector('.fxi-list'); }
  const have = new Map([...d.list.children].map(el => [el.dataset.r, el]));
  let prev = null;
  for (const r of d.rows) {
    const sig = [r.st, r.show, r.note].join('|'); let el = have.get(r.id); have.delete(r.id);
    if (!el || el._sig !== sig) { const t = document.createElement('div'); t.innerHTML = rowHtml(r, d); const neu = t.firstElementChild; neu._sig = sig; if (el) el.replaceWith(neu); el = neu; }
    const at = prev ? prev.nextSibling : d.list.firstChild; if (at !== el) d.list.insertBefore(el, at);
    prev = el;
  }
  for (const el of have.values()) el.remove();
  foot(d);
}
async function work(d) {
  if (d.busy) return; d.busy = true;
  while (!d.off && d.queue.length) {
    const [row, f] = d.queue.shift();
    const say = t => { row.msg = t; const el = d.list?.querySelector(`[data-r="${row.id}"] [data-msg]`); if (el) el.textContent = t; };
    const on = () => !d.off && d.rows.includes(row);
    say('wird gelesen…');
    let neu;
    try {
      const pages = isPdf(f) ? await pdfPages(f, d.o.pdf, say, on)
        : /^text\//.test(f.type) ? [{ text: await f.text() }]
          : [{ text: await readFaxImage(f, ocr(say)), img: f }];
      // Ein Bild ist immer genau ein Fax, ein PDF kann mehrere enthalten
      const g = isPdf(f) ? groupPages(pages.map(p => p.text)) : [{ text: pages[0].text, pages: [0] }];
      neu = (g.length ? g : [{ text: '', pages: pages.map((_, i) => i) }]).map(x => fertig(d, f, d.o.parse(x.text), x.pages.map(i => pages[i].img).filter(Boolean), g.length > 1 ? `Seite ${x.pages.map(i => i + 1).join('+')}` : ''));
    } catch {
      neu = [{ ...leer(f.name), note: 'Datei kann hier nicht geöffnet werden. Möglich sind PDF und Bilder (JPG, PNG). Du kannst die Angaben auch von Hand eintragen.' }];
    }
    if (!on()) { neu.forEach(r => r.urls.forEach(u => URL.revokeObjectURL(u))); continue; }
    d.rows.splice(d.rows.indexOf(row), 1, ...neu);
    for (const r of neu) doppelt(d, r);
    draw(d);
  }
  d.busy = false;
}
const leer = name => ({ id: uid(), st: BAD, name: name || 'Fax', title: '', adr: '', hint: '', lnr: '', ll: null, prio: 3, on: false, urls: [], note: '' });
function fertig(d, f, r, imgs, seite) {
  const row = { ...leer([f.name, seite].filter(Boolean).join(', ')), urls: imgs.map(b => URL.createObjectURL(b)) };
  const j = r && !r._unreadable ? faxToJob(r) : null;
  if (!j || (!j.title && !j.adr)) return { ...row, show: true, note: 'Nicht sicher lesbar. Bitte Stichwort und Adresse vom Fax abtippen.' };
  return { ...row, ...j, st: OK, on: true, note: !j.adr ? 'Adresse nicht lesbar, bitte eintragen.' : !j.title ? 'Stichwort nicht lesbar, bitte eintragen.' : '' };
}
function doppelt(d, r) {
  if (r.st !== OK) return;
  const j = d.o.jobs().find(x => sameFax(x, r)), i = d.rows.indexOf(r), v = d.rows.slice(0, i).find(x => x.st === OK && sameFax(x, r));
  if (j || v) { r.on = false; r.dup = true; r.note = j ? `Schon angelegt als Einsatzstelle ${String(j.nr).padStart(3, '0')}.` : 'Dieses Fax ist in der Liste doppelt.'; }
}
function create(d) {
  const go = ready(d); if (!go.length) return false;
  if (d.o.add(go.map(r => ({ title: r.title.trim(), adr: r.adr.trim(), hint: r.hint.trim(), prio: r.prio, lnr: r.lnr, ll: r.ll }))) === false) return false;
  go.forEach(r => r.urls.forEach(u => URL.revokeObjectURL(u)));
  d.rows = d.rows.filter(r => !go.includes(r));
  toast(go.length === 1 ? '1 Einsatzstelle angelegt' : `${go.length} Einsatzstellen angelegt`, 3000);
  // Was noch gelesen wird oder nicht lesbar war, bleibt stehen
  if (d.rows.some(r => !r.dup)) { draw(d); return false; }
}

// ---------------------------------------------------------------- Ablegen per Ziehen
// active(): Ablegen gerade möglich? onFiles(Dateien)
export function wireDrop(active, onFiles) {
  const el = document.createElement('div'); el.className = 'fax-drop'; el.innerHTML = '<div><b>Einsatzfaxe hier ablegen</b><span>Mehrere auf einmal möglich, als PDF oder Bild</span></div>';
  let t = 0, intern = false;   // intern: ein Bild aus der App selbst wird gezogen
  window.addEventListener('dragstart', () => { intern = true; }); window.addEventListener('dragend', () => { intern = false; });
  const has = ev => !intern && active() && [...(ev.dataTransfer?.types || [])].includes('Files');
  const over = ev => { if (!has(ev)) return; ev.preventDefault(); ev.dataTransfer.dropEffect = 'copy'; if (!el.isConnected) document.body.append(el); clearTimeout(t); t = setTimeout(() => el.remove(), 400); };
  window.addEventListener('dragenter', over); window.addEventListener('dragover', over);
  window.addEventListener('drop', ev => { if (!has(ev)) return; ev.preventDefault(); clearTimeout(t); el.remove(); onFiles([...ev.dataTransfer.files]); });
}
