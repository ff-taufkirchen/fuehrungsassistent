// Nur Regeln, die echte Fehler finden – keine Stilregeln. Aufruf: npx eslint@10 .
const an = Object.fromEntries(['no-undef', 'no-unreachable', 'no-dupe-keys', 'no-dupe-args', 'no-dupe-else-if', 'no-duplicate-case', 'no-const-assign', 'no-import-assign', 'no-func-assign',
  'no-self-assign', 'no-unsafe-finally', 'no-unsafe-negation', 'no-unsafe-optional-chaining', 'no-invalid-regexp', 'no-sparse-arrays', 'no-this-before-super', 'no-obj-calls', 'getter-return',
  'use-isnan', 'valid-typeof', 'no-cond-assign', 'no-compare-neg-zero', 'no-loss-of-precision', 'no-eval', 'no-implied-eval'].map(r => [r, 'error']));
const namen = s => Object.fromEntries(s.split(' ').map(n => [n, 'readonly']));
const browser = namen('window self document navigator location history localStorage console alert crypto caches indexedDB performance screen fetch setTimeout clearTimeout setInterval clearInterval requestAnimationFrame cancelAnimationFrame queueMicrotask addEventListener removeEventListener dispatchEvent matchMedia getComputedStyle devicePixelRatio innerWidth innerHeight atob btoa structuredClone createImageBitmap globalThis URL URLSearchParams Blob File FileReader FormData Request Response Headers AbortController Image Audio Event CustomEvent TextEncoder TextDecoder DOMParser XMLSerializer Worker OffscreenCanvas ImageData Path2D ResizeObserver IntersectionObserver MutationObserver Notification AudioContext DeviceOrientationEvent IDBKeyRange HTMLElement Element Node DOMMatrix DecompressionStream CompressionStream BarcodeDetector L');
export default [
  { ignores: ['**/vendor/**', 'js/app.legacy.js'] },
  { files: ['**/*.js', '**/*.mjs'], languageOptions: { ecmaVersion: 2024, sourceType: 'module', globals: browser }, linterOptions: { reportUnusedDisableDirectives: false }, rules: an },
  { files: ['doku/**/*.js'], languageOptions: { sourceType: 'script', globals: namen('module PDFLib parseFax ED DB Repo Cloud Media') } },
  { files: ['tools/**'], languageOptions: { globals: namen('process Buffer') } },
];
