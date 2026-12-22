// Grundlagen: Hilfsfunktionen, IndexedDB, Verschlüsselung (AES-GCM, Schlüssel an das Gerät gebunden)
(function () {
  const C = window.ED = {};
  const enc = new TextEncoder(), dec = new TextDecoder();
  C.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  C.uid = () => { const a = crypto.getRandomValues(new Uint8Array(10)); return Date.now().toString(36) + [...a].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 10); };
  C.p2 = n => String(n).padStart(2, '0'); C.p3 = n => String(n).padStart(3, '0');
  C.fD = t => new Date(t).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
  C.fT = t => new Date(t).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  C.fDT = t => C.fD(t) + ' ' + C.fT(t);

  /* ---------- IndexedDB ---------- */
  let dbp;
  function open() {
    return dbp || (dbp = new Promise((res, rej) => {
      const r = indexedDB.open('einsatzdoku-v2', 1);
      r.onupgradeneeded = () => {
        const d = r.result;
        d.createObjectStore('einsaetze', { keyPath: 'id' });
        d.createObjectStore('fotos', { keyPath: 'id' }).createIndex('e', 'einsatzId');
        d.createObjectStore('notizen', { keyPath: 'id' }).createIndex('e', 'einsatzId');
        d.createObjectStore('kv');
      };
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    }));
  }
  async function tx(store, mode, fn) {
    const d = await open();
    return new Promise((res, rej) => {
      const t = d.transaction(store, mode); let out;
      const r = fn(t.objectStore(store)); if (r) r.onsuccess = () => { out = r.result; };
      t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
    });
  }
  const DB = C.DB = {
    get: (s, k) => tx(s, 'readonly', o => o.get(k)),
    put: (s, v, k) => tx(s, 'readwrite', o => o.put(v, k)),
    del: (s, k) => tx(s, 'readwrite', o => o.delete(k)),
    all: s => tx(s, 'readonly', o => o.getAll()),
    byE: (s, id) => tx(s, 'readonly', o => o.index('e').getAll(id)),
    keysByE: (s, id) => tx(s, 'readonly', o => o.index('e').getAllKeys(id)),
    count: (s, id) => tx(s, 'readonly', o => o.index('e').count(id)),
    async wipe() { const d = await open(); d.close(); dbp = null; await new Promise(r => { const q = indexedDB.deleteDatabase('einsatzdoku-v2'); q.onsuccess = q.onerror = q.onblocked = () => r(); }); }
  };

  /* ---------- Schlüssel ----------
     Jeder Einsatz hat einen eigenen Datenschlüssel (AES-256), abgelegt als kd: verschlüsselt mit dem
     Geräteschlüssel (nicht exportierbar, an dieses iPad gebunden).
     Altbestand: Früher gab es eine PIN. Hochgeladene Einsätze hatten danach kein kd mehr, sondern nur noch
     kp (Schlüssel im „vault“, mit der PIN verschlüsselt). unlockOld() stellt sie einmalig auf kd um. */
  const RSA = { name: 'RSA-OAEP', hash: 'SHA-256' }, AES = { name: 'AES-GCM', length: 256 };
  const cache = new Map();
  async function devKey() {
    let k = await DB.get('kv', 'devkey');
    if (!k) { k = await crypto.subtle.generateKey(AES, false, ['encrypt', 'decrypt', 'wrapKey', 'unwrapKey']); await DB.put('kv', k, 'devkey'); }
    return k;
  }
  async function kek(pin, salt, iter) {
    const base = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, base, AES, false, ['wrapKey', 'unwrapKey']);
  }
  const wrapDek = async dek => { const iv = crypto.getRandomValues(new Uint8Array(12)); return { iv, ct: await crypto.subtle.wrapKey('raw', dek, await devKey(), { name: 'AES-GCM', iv }) }; };
  // Alte PIN einmal eingeben: alle damit versiegelten Einsätze auf den Geräteschlüssel umstellen
  C.unlockOld = async pin => {
    const v = await DB.get('kv', 'vault');
    if (!v) throw new Error('Der Schlüssel zu diesem Einsatz fehlt auf diesem iPad.');
    if (v.until && Date.now() < v.until) throw Object.assign(new Error('wait'), { wait: v.until - Date.now() });
    let priv;
    try { priv = await crypto.subtle.unwrapKey('pkcs8', v.wrapped, await kek(pin, v.salt, v.iter), { name: 'AES-GCM', iv: v.iv }, RSA, false, ['unwrapKey']); }
    catch (e) {
      v.fails = (v.fails || 0) + 1;
      if (v.fails >= 5) v.until = Date.now() + Math.min(30 * 60e3, 30e3 * 2 ** (v.fails - 5));
      await DB.put('kv', v, 'vault');
      throw Object.assign(new Error('pin'), { fails: v.fails, wait: v.until ? v.until - Date.now() : 0 });
    }
    for (const r of await DB.all('einsaetze')) if (!r.kd) {
      r.kd = await wrapDek(await crypto.subtle.unwrapKey('raw', r.kp, priv, RSA, AES, true, ['encrypt', 'decrypt']));
      await DB.put('einsaetze', r);
    }
    await C.dropVault();
  };
  // Der alte PIN-Schlüssel wird nur aufgehoben, solange ihn noch ein versiegelter Einsatz braucht
  C.dropVault = async () => { if ((await DB.all('einsaetze')).every(r => r.kd)) await DB.del('kv', 'vault'); };
  async function keyOf(r) {
    const c = cache.get(r.id); if (c) return c;
    if (!r.kd) throw Object.assign(new Error('locked'), { locked: true });
    const key = await crypto.subtle.unwrapKey('raw', r.kd.ct, await devKey(), { name: 'AES-GCM', iv: r.kd.iv }, AES, false, ['encrypt', 'decrypt']);
    cache.set(r.id, key); return key;
  }
  async function newEinsatzKeys(id) {
    const dek = await crypto.subtle.generateKey(AES, true, ['encrypt', 'decrypt']), kd = await wrapDek(dek);
    cache.set(id, dek); return { kd };
  }
  async function sealWith(key, buf) { const iv = crypto.getRandomValues(new Uint8Array(12)); return { iv, ct: await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, buf) }; }
  const openWith = (key, s) => crypto.subtle.decrypt({ name: 'AES-GCM', iv: s.iv }, key, s.ct);
  const sealObj = (k, o) => sealWith(k, enc.encode(JSON.stringify(o)));
  const openObj = async (k, s) => JSON.parse(dec.decode(await openWith(k, s)));
  const sealBlob = async (k, b) => ({ ...(await sealWith(k, await b.arrayBuffer())), type: b.type });
  const openBlob = async (k, s) => new Blob([await openWith(k, s)], { type: s.type || 'image/jpeg' });
  const keyFor = async eid => { const r = await DB.get('einsaetze', eid); if (!r) throw new Error('Einsatz fehlt'); return keyOf(r); };
  // Anmeldedaten (OneDrive) mit dem Geräteschlüssel
  C.seal = async o => sealWith(await devKey(), enc.encode(JSON.stringify(o)));
  C.unseal = async s => JSON.parse(dec.decode(await openWith(await devKey(), s)));

  /* ---------- Verschlüsselte Datensätze ----------
     Einsatz: {id, start, status, uebung, kd, s}   (Beginn/Status unverschlüsselt für die Übersicht)
     Foto:    {id, einsatzId, nr, m, t, b}   Notiz: {id, einsatzId, s} */
  const PLAIN = ['start', 'status', 'uebung'];
  C.Repo = {
    async einsaetze() {
      return Promise.all((await DB.all('einsaetze')).map(async r => {
        const base = { id: r.id, start: r.start, status: r.status, uebung: !!r.uebung, locked: !r.kd };
        if (base.locked) return base;
        try { return { ...(await openObj(await keyOf(r), r.s)), ...base }; } catch (e) { return { ...base, locked: true }; }
      }));
    },
    async einsatz(id) { const r = await DB.get('einsaetze', id); if (!r) return null; return { ...(await openObj(await keyOf(r), r.s)), id, start: r.start, status: r.status, uebung: !!r.uebung }; },
    async saveEinsatz(e) {
      const { id, ...rest } = e; let r = await DB.get('einsaetze', id);
      if (!r) r = { id, ...(await newEinsatzKeys(id)) };
      for (const k of PLAIN) { r[k] = rest[k]; delete rest[k]; }
      delete rest.locked;
      r.s = await sealObj(await keyOf(r), rest); await DB.put('einsaetze', r);
    },
    async fotos(eid) { const k = await keyFor(eid); return (await Promise.all((await DB.byE('fotos', eid)).map(async r => ({ id: r.id, einsatzId: eid, nr: r.nr, ...(await openObj(k, r.m)) })))).sort((a, b) => a.nr - b.nr); },
    async addFoto(eid, nr, ts, full, thumb, tag = '', kommentar = '') { const k = await keyFor(eid), id = C.uid(); await DB.put('fotos', { id, einsatzId: eid, nr, m: await sealObj(k, { ts, kommentar, tag }), t: await sealBlob(k, thumb), b: await sealBlob(k, full) }); return id; },
    async saveFotoMeta(f) { const r = await DB.get('fotos', f.id); r.m = await sealObj(await keyFor(r.einsatzId), { ts: f.ts, kommentar: f.kommentar, tag: f.tag || '' }); await DB.put('fotos', r); },
    async thumb(id) { const r = await DB.get('fotos', id); return openBlob(await keyFor(r.einsatzId), r.t); },
    async full(id) { const r = await DB.get('fotos', id); return openBlob(await keyFor(r.einsatzId), r.b); },
    async notizen(eid) { const k = await keyFor(eid); return (await Promise.all((await DB.byE('notizen', eid)).map(async r => ({ id: r.id, ...(await openObj(k, r.s)) })))).sort((a, b) => a.ts - b.ts); },
    async addNotiz(eid, text, bemerkung = '') { const n = { id: C.uid(), ts: Date.now(), text, bemerkung }; await DB.put('notizen', { id: n.id, einsatzId: eid, s: await sealObj(await keyFor(eid), { ts: n.ts, text, bemerkung }) }); return n; },
    async saveNotiz(eid, n) { await DB.put('notizen', { id: n.id, einsatzId: eid, s: await sealObj(await keyFor(eid), { ts: n.ts, text: n.text, bemerkung: n.bemerkung || '', erfasst: n.erfasst || null }) }); },
    async counts(eid) { return [await DB.count('fotos', eid), await DB.count('notizen', eid)]; },
    async deleteEinsatz(eid) {
      for (const k of await DB.keysByE('fotos', eid)) await DB.del('fotos', k);
      for (const k of await DB.keysByE('notizen', eid)) await DB.del('notizen', k);
      await DB.del('einsaetze', eid); cache.delete(eid);
    },
  };
})();
