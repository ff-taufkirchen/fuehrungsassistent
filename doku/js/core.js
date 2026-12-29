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
  C.FIELDS = [['nr', 'Einsatznummer'], ['alarm', 'Alarmzeit'], ['schlagwort', 'Schlagwort'], ['stichwort', 'Stichwort'], ['strasse', 'Straße'], ['ort', 'Ort'], ['objekt', 'Abschnitt / Objekt'], ['mitteiler', 'Mitteiler'], ['einsatzmittel', 'Einsatzmittel', 'w'], ['bemerkung', 'Bemerkung', 'w']];

  /* ---------- Gemeinsame Doku: Einträge aus allen Quellen zusammenführen ----------
     notizen: nur auf diesem Gerät geschriebene; live: gemeinsame Liste der Lagekarte (js/tagebuch.js);
     e.verlauf: letzte Kopie davon; e.fern: aus der gemeinsamen Doku; e.weg: Gelöschtes (Kennung mit Vorsilbe, z. B. „l:…“).
     Steht ein Eintrag mehrfach da, gilt die jüngste Änderung (ed). */
  C.eintraege = (e, notizen, live) => {
    const weg = new Set(e.weg || []), m = new Map();
    const nimm = (id, n) => { const a = m.get(id); if (!weg.has('l:' + id) && (!a || (n.ed || 0) > a.ed)) m.set(id, { id, ts: n.ts, text: n.text, bemerkung: n.bemerkung || '', erfasst: n.erfasst || null, ed: n.ed || 0, von: n.von || '', ...(n.el !== undefined ? { el: n.el } : {}) }); };
    for (const [id, n] of Object.entries(e.fern || {})) nimm(id, n);
    for (const n of notizen) nimm(n.id, n);
    for (const n of live || e.verlauf || []) if (n.own) nimm(n.id, n);
    return [...m.values()].sort((a, b) => a.ts - b.ts);
  };
  // Wer neben dem Tagebuchführer unterschreibt: Berichte entstehen meist nur für die eigene Einheit, deshalb zuerst der Einheitsführer.
  // sig.el ist seine Unterschrift; ohne sig.rolle (vor FA 2.17) war das immer der Einsatzleiter
  C.ROLLEN = ['Einheitsführer', 'Einsatzleiter'];
  // Ohne Unterschrift gilt die Vorgabe: Einsatzleiter, wenn die eigene Wehr laut Fax örtlich zuständig ist (e.zust), sonst Einheitsführer
  C.sigRolle = ({ sig, zust }) => (sig && (sig.rolle || (sig.el && C.ROLLEN[1]))) || C.ROLLEN[zust ? 1 : 0];
  // Einsatzleiter aus dem Tagebuch, bei Wechsel mit Zeiten: „Huber (11:02 – 12:10 Uhr), Meier (ab 12:10 Uhr)“
  C.leitung = notes => {
    const l = notes.filter(n => n.el !== undefined).sort((a, b) => a.ts - b.ts), da = l.map((n, i) => ({ el: n.el, ab: n.ts, bis: l[i + 1] && l[i + 1].ts })).filter(x => x.el);
    return l.length === 1 ? l[0].el : da.map(x => `${x.el} (${x.bis ? `${C.fT(x.ab)} – ${C.fT(x.bis)}` : `ab ${C.fT(x.ab)}`} Uhr)`).join(', ');
  };
  // Logfile: Zeilen werden nur gesammelt, nie entfernt
  C.logzeilen = (e, live) => {
    const m = new Map();
    for (const n of [...(e.logF || []), ...(live || e.verlauf || [])]) if (!n.own) m.set(n.id, { id: n.id, ts: n.ts, text: n.text, ...(n.von ? { von: n.von } : {}), ...(n.pos ? { pos: n.pos } : {}) });
    return [...m.values()].sort((a, b) => a.ts - b.ts || (a.id < b.id ? -1 : 1));
  };
  // Kopie der gemeinsamen Liste in den Einsatz legen; was dort nicht mehr steht, wurde gelöscht. true = geändert
  C.uebernimm = (e, live) => {
    if (!live || JSON.stringify(live) === JSON.stringify(e.verlauf || [])) return false;
    const da = new Set(live.map(n => n.id));
    for (const n of e.verlauf || []) if (n.own && !da.has(n.id)) C.entferne(e, 'l:' + n.id);
    e.verlauf = live; return true;
  };
  const feld = v => { v = String(v ?? ''); if (/^[=+\-@\t]/.test(v)) v = "'" + v; return /[;"\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; };
  // Als Tabelle für Excel (Semikolon, BOM für Umlaute). liste: [{ ts, text, von, pos }]
  C.logCsv = liste => {
    const z = liste.map(l => { const d = new Date(l.ts); return [d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }), d.toLocaleTimeString('de-DE'), l.von || '', l.text, l.pos ? l.pos.join(', ') : ''].map(feld).join(';'); });
    return '\ufeff' + ['Datum;Uhrzeit;Tablet;Ereignis;Koordinaten', ...z].join('\r\n') + '\r\n';
  };
  C.entferne = (e, teil) => { if (!(e.weg || (e.weg = [])).includes(teil)) e.weg.push(teil); };
  // Neuer Doku-Einsatz zu einem Einsatz der Lagekarte. info: Lagekarte.einsatz(), fax: Angaben aus dem Alarmfax
  C.neuerEinsatz = (lkId, info, fax) => {
    const e = { id: 'lk-' + lkId, start: info.created || Date.now(), status: 'offen', lk: lkId, titel: info.titel || '', ...(info.ueb ? { uebung: true } : {}), ...(info.auf ? { forts: info.auf, auf: info.auf } : {}) };
    C.angaben(e, info, fax);
    if (!e.alarm) { e.alarm = C.fDT(e.start); e.auto.alarm = e.alarm; }
    return e;
  };
  // Einsatzdaten eintragen. e.auto: nur aus Titel und Ort abgeleitet, darf die echten Angaben eines anderen Tablets nicht verdrängen
  C.angaben = (e, info, fax) => {
    e.auto = e.auto || {};
    if (fax.zust || (info.sicher || {}).zust) e.zust = '1';
    for (const [k] of C.FIELDS) {
      const sicher = fax[k] || (info.sicher || {})[k], v = sicher || info[k];
      if (!v || (e[k] && !(sicher && e.auto[k] === e[k]))) continue;
      e[k] = v; if (sicher) delete e.auto[k]; else e.auto[k] = v;
    }
  };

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
  // C.onNeu(einsatzId): etwas wurde hier geändert und kann in die gemeinsame Doku (gesetzt von doku/js/app.js)
  const neu = eid => { if (C.onNeu) C.onNeu(eid); };
  // Fotos anderer Tablets werden erst bei Bedarf geladen: C.holen(fotoId, 't' | 'b') kommt aus js/dokusync.js
  async function bild(id, art) {
    const r = await DB.get('fotos', id);
    if (!r) throw new Error('Foto fehlt');
    if (r[art]) return openBlob(await keyFor(r.einsatzId), r[art]);
    if (!C.holen) throw new Error('Foto ist noch nicht auf diesem Gerät');
    return C.holen(id, art);
  }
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
      r.s = await sealObj(await keyOf(r), rest); await DB.put('einsaetze', r); neu(id);
    },
    async fotos(eid) { const k = await keyFor(eid); return (await Promise.all((await DB.byE('fotos', eid)).map(async r => ({ id: r.id, einsatzId: eid, up: !!r.up, da: !!r.b, ...(await openObj(k, r.m)) })))).sort((a, b) => a.ts - b.ts || (a.id < b.id ? -1 : 1)).map((f, i) => ({ ...f, nr: i + 1 })); },
    async addFoto(eid, nr, ts, full, thumb, tag = '', kommentar = '', von = '') { const k = await keyFor(eid), id = C.uid(); await DB.put('fotos', { id, einsatzId: eid, nr, m: await sealObj(k, { ts, kommentar, tag, von }), t: await sealBlob(k, thumb), b: await sealBlob(k, full) }); neu(eid); return id; },
    async saveFotoMeta(f) {
      const m = async r => sealObj(await keyFor(r.einsatzId), { ts: f.ts, kommentar: f.kommentar || '', tag: f.tag || '', von: f.von || '' });
      const r0 = await DB.get('fotos', f.id); if (!r0) return;
      const s = await m(r0), r = await DB.get('fotos', f.id); if (!r) return;   // zwischendurch gelöscht: nicht wieder anlegen
      r.m = s; await DB.put('fotos', r); neu(r.einsatzId);
    },
    // Foto von einem anderen Tablet: zuerst nur die Angaben, Bild und Vorschau kommen mit setFoto() nach
    async fernFoto(eid, id, m) { await DB.put('fotos', { id, einsatzId: eid, up: 1, m: await sealObj(await keyFor(eid), { ts: m.ts, kommentar: m.kommentar || '', tag: m.tag || '', von: m.von || '' }) }); },
    // x: { t: Vorschau, b: Bild, up: 1 = liegt in der gemeinsamen Doku }
    async setFoto(id, x) {
      const r0 = await DB.get('fotos', id); if (!r0) return;
      const k = await keyFor(r0.einsatzId), s = {};
      for (const f of ['t', 'b']) if (x[f]) s[f] = await sealBlob(k, x[f]);
      if (x.up) s.up = 1;
      const r = await DB.get('fotos', id); if (r) await DB.put('fotos', { ...r, ...s });
    },
    async thumb(id) { return bild(id, 't'); },
    async full(id) { return bild(id, 'b'); },
    async notizen(eid) { const k = await keyFor(eid); return (await Promise.all((await DB.byE('notizen', eid)).map(async r => ({ id: r.id, ...(await openObj(k, r.s)) })))).sort((a, b) => a.ts - b.ts); },
    async addNotiz(eid, text, bemerkung = '') { const n = { id: C.uid(), ts: Date.now(), text, bemerkung, von: C.von || '' }; await DB.put('notizen', { id: n.id, einsatzId: eid, s: await sealObj(await keyFor(eid), { ts: n.ts, text, bemerkung, von: n.von }) }); neu(eid); return n; },
    async saveNotiz(eid, n) { await DB.put('notizen', { id: n.id, einsatzId: eid, s: await sealObj(await keyFor(eid), { ts: n.ts, text: n.text, bemerkung: n.bemerkung || '', erfasst: n.erfasst || null, ed: n.ed || 0, von: n.von || '' }) }); neu(eid); },
    async counts(eid) { return [await DB.count('fotos', eid), await DB.count('notizen', eid)]; },
    async deleteEinsatz(eid) {
      for (const k of await DB.keysByE('fotos', eid)) await DB.del('fotos', k);
      for (const k of await DB.keysByE('notizen', eid)) await DB.del('notizen', k);
      await DB.del('einsaetze', eid); cache.delete(eid);
    },
  };
})();
