// Bedienung der Lagekarte: große Leiste unten (barHTML) und die Auswahl beim Gedrückthalten der Karte (openHere),
// wahlweise als große Kacheln oder als Werkzeugrad. Hier steht nur die Darstellung; was ein Knopf tut, entscheidet mapmode.js.
// Knopf: { a: Aktion, l: Beschriftung, i: SVG, n: Zahl, k: Taste, cls }. Aktion „m:…“ öffnet die Unterauswahl gleichen Namens.
import { esc } from './util.js';

const key = b => (b.k ? `<kbd>${b.k}</kbd>` : '');
const inner = b => `${b.i || ''}<span>${esc(b.l)}</span>${b.n ? `<em class="kb-n">${b.n}</em>` : ''}${key(b)}`;
// Zifferntasten 1, 2, 3 … von links; Abbrechen und Fertig liegen auf Esc
export const withKeys = list => list.map((b, i) => ({ k: b.a === 'x' ? 'Esc' : i + 1, ...b }));
export const barHTML = list => list.map(b => `<button type="button" class="kb ${b.cls || ''}" data-a="${b.a}"${b.c ? ` style="--c:${b.c}" aria-label="${esc(b.l)}"` : ''}>${b.c ? key(b) : inner(b)}</button>`).join('');

// Farbmuster für Bereiche und Absperrung
export const swatch = c => `<i class="kb-sw" style="--c:${c}"></i>`;
export const BARRIER = '<i class="kb-bar"></i>';

// Ringsegmente eines Rads mit n Feldern um (cx, cy)
function wheel(list, cx, cy, r1, mid) {
  const n = list.length, st = 360 / n, r0 = r1 * 0.33, R = Math.PI / 180;
  const pt = (r, a) => `${(cx + r * Math.cos(a * R)).toFixed(1)} ${(cy + r * Math.sin(a * R)).toFixed(1)}`;
  let seg = '', lab = '';
  list.forEach((b, k) => {
    const c = -90 + k * st, a = c - st / 2, z = c + st / 2, m = r1 * 0.68;
    seg += `<path data-a="${b.a}" d="M${pt(r1, a)}A${r1} ${r1} 0 0 1 ${pt(r1, z)}L${pt(r0, z)}A${r0} ${r0} 0 0 0 ${pt(r0, a)}Z"/>`;
    lab += `<div class="kr-lab" style="left:${(cx + m * Math.cos(c * R)).toFixed(1)}px;top:${(cy + m * Math.sin(c * R)).toFixed(1)}px">${inner(b)}</div>`;
  });
  return `<svg class="kr-ring">${seg}<circle data-a="${mid === '✕' ? 'x' : 'back'}" cx="${cx}" cy="${cy}" r="${(r0 - 3).toFixed(1)}"/></svg>${lab}
    <div class="kr-mid" style="left:${cx}px;top:${cy}px">${mid}</div>`;
}

// Auswahl an der Stelle (x, y) in wrap. menus(name) liefert die Knöpfe, pick(aktion) führt aus.
export function openHere({ wrap, x, y, rad, menus, pick, onClose, held }) {
  const el = document.createElement('div');
  el.className = 'here' + (rad ? ' rad' : '');
  wrap.append(el);
  const W = wrap.clientWidth, H = wrap.clientHeight;
  let level = 'here', free = !held;
  const show = () => {
    const list = withKeys(menus(level)), main = level === 'here';
    if (rad) {
      const r = Math.min(214, (Math.min(W, H) - 16) / 2), c = (v, max) => Math.min(Math.max(v, r + 8), max - r - 8);
      const cx = c(x, W), cy = c(y, H), off = Math.hypot(cx - x, cy - y) > 4;
      el.classList.toggle('klein', r < 190);
      el.innerHTML = wheel(list, cx, cy, r, main ? '✕' : '‹') + (off ? `<div class="here-dot" style="left:${x}px;top:${y}px"></div>` : '');
      return;
    }
    el.innerHTML = `<div class="here-dot" style="left:${x}px;top:${y}px"></div><div class="here-box"><b>${main ? 'Was ist hier?' : 'Was willst du einzeichnen?'}</b>
      <div class="here-grid">${barHTML(list)}</div><button type="button" class="kb quer" data-a="${main ? 'x' : 'back'}">${main ? 'Abbrechen' : 'Zurück'}<kbd>Esc</kbd></button></div>`;
    // neben die Stelle, wenn dort Platz ist, sonst darüber oder darunter
    const box = el.querySelector('.here-box'), bw = box.offsetWidth, bh = box.offsetHeight, g = 52;
    const l = x + g + bw <= W - 8 ? x + g : x - g - bw >= 8 ? x - g - bw : Math.min(Math.max(x - bw / 2, 8), W - bw - 8);
    const side = l >= x + g || l + bw <= x - g;
    const t = side ? y - bh / 2 : y + g + bh <= H - 8 ? y + g : y - g - bh;
    box.style.left = l + 'px'; box.style.top = Math.min(Math.max(t, 8), Math.max(8, H - bh - 8)) + 'px';
  };
  const close = () => { if (!el.isConnected) return; el.remove(); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); onClose?.(); };
  // Der Finger liegt beim Öffnen noch auf der Karte: sein Loslassen darf nichts auslösen
  const up = () => setTimeout(() => { free = true; }, 80);
  if (held) { addEventListener('pointerup', up); addEventListener('pointercancel', up); }
  el.addEventListener('contextmenu', e => e.preventDefault());
  const choose = a => {
    if (a === 'back') { level = 'here'; return show(); }
    if (a?.startsWith('m:')) { level = a.slice(2); return show(); }
    close();
    if (a && a !== 'x') pick(a);
  };
  el.addEventListener('click', e => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (free && (a || !e.target.closest('.here-box'))) choose(a);
  });
  show();
  // Tastatur: Ziffer wählt das Feld, Esc geht zurück bzw. schließt
  return { close, key(k) { const b = k === 'Escape' ? { a: level === 'here' ? 'x' : 'back' } : menus(level)[k - 1]; if (b) choose(b.a); } };
}

// Gesten auf der Karte: gedrückt halten → onHold(x, y, held), kurz mit zwei Fingern tippen → onTwoTap()
export function mapGestures(wrap, { canHold, onHold, onTwoTap }) {
  const pts = new Map();
  let timer = 0, two = null;
  const onMap = t => t.closest?.('#map, #mapDraw');
  const stop = () => { clearTimeout(timer); timer = 0; };
  wrap.addEventListener('pointerdown', e => {
    if (!onMap(e.target)) return;
    if (e.isPrimary) pts.clear();
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    stop();
    if (pts.size === 2 && e.pointerType === 'touch') { two = { t: Date.now(), ok: true }; return; }
    if (pts.size > 1) { two = null; return; }
    two = null;
    if (e.button > 0 || e.target.closest('.leaflet-marker-icon, .leaflet-control') || !canHold()) return;
    timer = setTimeout(() => {
      timer = 0; if (!canHold()) return;
      const r = wrap.getBoundingClientRect(); onHold(e.clientX - r.left, e.clientY - r.top, true);
    }, 500);
  }, true);
  addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId); if (!p || Math.hypot(e.clientX - p[0], e.clientY - p[1]) < 14) return;
    stop(); if (two) two.ok = false;
  }, true);
  const end = e => {
    if (!pts.delete(e.pointerId)) return;
    stop();
    if (e.type === 'pointercancel') two = null;
    if (!pts.size && two) { const t = two; two = null; if (t.ok && Date.now() - t.t < 350) onTwoTap(); }
  };
  addEventListener('pointerup', end, true); addEventListener('pointercancel', end, true);
  // Rechte Maustaste am PC: gleiche Auswahl
  wrap.addEventListener('contextmenu', e => {
    if (!onMap(e.target)) return;
    e.preventDefault();
    if (e.pointerType === 'touch' || pts.size && e.button !== 2 || e.target.closest('.leaflet-marker-icon') || !canHold()) return;
    stop(); const r = wrap.getBoundingClientRect(); onHold(e.clientX - r.left, e.clientY - r.top, false);
  });
}
