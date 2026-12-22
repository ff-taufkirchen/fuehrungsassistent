// Geländehöhen.
// 1. Einsatzgebiet: amtliches Geländemodell (DGM1 der Bayerischen Vermessungsverwaltung, auf 10 m gemittelt),
//    liegt als Datei in der App und ist offline verfügbar. Erzeugt mit tools/build-dem.py.
// 2. Außerhalb: freie Höhenkacheln (Terrarium, in Deutschland EU-DEM mit rund 25 m Raster), einmal geladen auch offline.
const E0 = 722000, N1 = 5369000, CELL = 10, N = 2000;   // Nordwestecke in UTM 32, Zellgröße, Zellen je Seite
const FILE = new URL('../data/dgm10.bin', import.meta.url);
export const DEM_CACHE = 'fs-dem-v1';
const TILE = (x, y) => `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${x}/${y}.png`, Z = 13;

// WGS84 → UTM Zone 32 (Krüger-Reihe, Abweichung im Millimeterbereich)
export function utm32(lat, lon) {
  const a = 6378137, f = 1 / 298.257223563, n = f / (2 - f), k0 = 0.9996, e = Math.sqrt(f * (2 - f));
  const A = a / (1 + n) * (1 + n ** 2 / 4 + n ** 4 / 64);
  const al = [n / 2 - 2 * n ** 2 / 3 + 5 * n ** 3 / 16, 13 * n ** 2 / 48 - 3 * n ** 3 / 5, 61 * n ** 3 / 240];
  const p = lat * Math.PI / 180, l = (lon - 9) * Math.PI / 180, s = Math.sin(p);
  const t = Math.sinh(Math.atanh(s) - e * Math.atanh(e * s)), xi = Math.atan2(t, Math.cos(l)), eta = Math.atanh(Math.sin(l) / Math.sqrt(1 + t * t));
  let x = eta, y = xi;
  al.forEach((c, i) => { const j = 2 * (i + 1); x += c * Math.cos(j * xi) * Math.sinh(j * eta); y += c * Math.sin(j * xi) * Math.cosh(j * eta); });
  return [500000 + k0 * A * x, k0 * A * y];
}
// Datei → Höhen in dm: tiefe und hohe Bytes liegen getrennt, Werte sind Differenzen in beide Richtungen
export function decodeGrid(b) {
  const g = new Int16Array(N * N);
  for (let r = 0, i = 0; r < N; r++) for (let c = 0; c < N; c++, i++) {
    const d = (b[i] | (b[N * N + i] << 8)) << 16 >> 16;
    g[i] = d + (c ? g[i - 1] : 0) + (r ? g[i - N] : 0) - (r && c ? g[i - N - 1] : 0);
  }
  return g;
}
// Bilinear zwischen den Zellmitten; null außerhalb
export function sampleGrid(g, lat, lon) {
  const [e, n] = utm32(lat, lon), x = (e - E0) / CELL - 0.5, y = (N1 - n) / CELL - 0.5, i = Math.floor(x), j = Math.floor(y);
  if (i < 0 || j < 0 || i >= N - 1 || j >= N - 1) return null;
  const u = x - i, v = y - j, k = j * N + i;
  return ((g[k] * (1 - u) + g[k + 1] * u) * (1 - v) + (g[k + N] * (1 - u) + g[k + N + 1] * u) * v) / 10;
}

let grid = null, gridP = null;
export function loadGrid() {
  return gridP ||= (async () => {
    if (typeof DecompressionStream !== 'function') throw new Error('Browser zu alt für die Höhendaten');
    const res = await fetch(FILE); if (!res.ok) throw new Error('Höhendaten fehlen');
    const s = res.body.pipeThrough(new DecompressionStream('deflate-raw'));
    grid = decodeGrid(new Uint8Array(await new Response(s).arrayBuffer()));
  })().catch(err => { gridP = null; throw err; });
}

const tiles = new Map();
async function loadTile(x, y) {
  const url = TILE(x, y);
  let store = null, res = null;
  try { store = await caches.open(DEM_CACHE); res = await store.match(url); } catch { /* ohne Zwischenspeicher weiter */ }
  if (!res) {
    const ac = new AbortController(), to = setTimeout(() => ac.abort(), 12000);
    try { res = await fetch(url, { signal: ac.signal }); } finally { clearTimeout(to); }
    if (!res.ok) throw new Error('Höhenkachel fehlt');
    store?.put(url, res.clone()).catch(() => {});
  }
  const bmp = await createImageBitmap(await res.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  const cv = document.createElement('canvas'); cv.width = cv.height = 256;
  const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(bmp, 0, 0);
  const d = cx.getImageData(0, 0, 256, 256).data, h = new Float32Array(65536);
  for (let i = 0; i < 65536; i++) h[i] = d[4 * i] * 256 + d[4 * i + 1] + d[4 * i + 2] / 256 - 32768;
  return h;
}
const tile = (x, y) => { const k = x + '/' + y; if (!tiles.has(k)) tiles.set(k, loadTile(x, y).catch(e => { tiles.delete(k); throw e; })); return tiles.get(k); };
async function sampleTiles(lat, lon) {
  const n = 2 ** Z * 256, X = (lon + 180) / 360 * n - 0.5, Y = (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * n - 0.5;
  const i = Math.floor(X), j = Math.floor(Y), u = X - i, v = Y - j;
  const px = async (a, b) => (await tile(a >> 8, b >> 8))[(b & 255) * 256 + (a & 255)];
  const [a, b, c, d] = await Promise.all([px(i, j), px(i + 1, j), px(i, j + 1), px(i + 1, j + 1)]);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

// Höhen für eine Strecke. src: 'dgm' (amtlich), 'grob' (mindestens ein Teil aus den Kacheln) oder null (keine Daten).
// Eine Strecke nutzt durchgehend eine Quelle: beide Modelle können um einige Dezimeter bis Meter versetzt sein,
// ein Wechsel mittendrin ergäbe eine Stufe im Gelände.
export async function heights(lls) {
  try {
    await loadGrid();
    const h = lls.map(p => sampleGrid(grid, p[0], p[1]));
    if (h.every(v => v != null)) return { h, src: 'dgm' };
  } catch { /* Rückfall */ }
  try { return { h: await Promise.all(lls.map(p => sampleTiles(p[0], p[1]))), src: 'grob' }; }
  catch { return { h: null, src: null }; }
}
