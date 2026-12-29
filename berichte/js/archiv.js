// Archivdatei erstellen und prüfen. Aufbau der Datei und geöffnete Archive: ../../js/archiv.js
import { prefs, listEinsaetze } from '../../js/state.js';
import { api } from '../../js/sync.js';
import { laden } from '../../js/dokusync.js';
import * as A from '../../js/archiv.js';
import * as D from './daten.js';

const enc = new TextEncoder(), dec = new TextDecoder();
// Vorschlag, gut abzuschreiben: ohne Zeichen, die man verwechselt. 31^12 Möglichkeiten
export function pwVorschlag() {
  const z = 'abcdefghjkmnpqrstuvwxyz23456789', out = [];
  while (out.length < 12) for (const b of crypto.getRandomValues(new Uint8Array(24))) if (b < 248 && out.length < 12) out.push(z[b % 31]);
  return out.join('').replace(/(.{4})(?=.)/g, '$1-');
}
const lkVon = async doc => (await window.ED.Repo.einsaetze()).find(e => e.doc === doc)?.lk;
// Kennung der abgeschlossenen Lagekarte dieses Einsatzes auf diesem Gerät, null = hier nicht vorhanden
export async function lageKennung(doc) { const e = A.lageFinden(doc, await lkVon(doc)); return e?.closed ? e.id : null; }
// Abgeschlossene Einsätze, die nur auf diesem Gerät liegen (zum Beispiel aus der Zeit vor der gemeinsamen Doku). docs: alle auf dem Server
export async function nurHier(docs) {
  const da = new Set(docs.map(d => A.lageFinden(d)?.id)), lk = new Map((await window.ED.Repo.einsaetze()).filter(e => e.lk).map(e => [e.lk, e.doc])), s = new Set(docs);
  return listEinsaetze().filter(x => x.closed && !A.istLage(x) && !da.has(x.id) && !s.has(lk.get(x.id)));
}
const fotosVon = rows => rows.filter(r => r.id.startsWith('f:')).map(r => r.id.slice(2));

// Alles vom Server in eine Datei, dazu die vollständige Lagekarte: von diesem Gerät (mit Aufzeichnungen), sonst die beim Abschluss
// mitgespeicherte. Fehlt unterwegs ein Teil, gibt es keine Datei. Ergibt { blob, fotos, prots, karte, snaps }
export async function erstellen(doc, pw, prog = () => {}) {
  const rows = await D.rohzeilen(doc), kopf = rows.find(r => r.id === 'head')?.data;
  if (!kopf) throw new Error('Diesen Einsatz gibt es nicht mehr');
  if (D.laeuft(kopf)) throw new Error('Der Einsatz läuft noch');
  const sb = await api(), fotos = fotosVon(rows), teile = [];
  for (const id of fotos) for (const n of [id, id + '.t']) teile.push([n, () => laden(sb, doc, n)]);
  let karte = await A.lageHier(doc, await lkVon(doc));
  if (rows.some(r => r.id === 'lage')) {
    const { karte: k, ...lage } = JSON.parse(dec.decode(await laden(sb, doc, 'lage')));
    if (k && !karte?.e.closed) karte = { e: k, snaps: karte?.snaps || [], afs: karte?.afs || {} };
    teile.push(['lage', async () => enc.encode(JSON.stringify(lage))]);
  }
  if (karte) teile.push(['karte', async () => enc.encode(JSON.stringify(karte))]);
  const verz = { v: 1, doc, at: Date.now(), von: prefs.unit.accName || prefs.unit.acc || '', karte: !!karte, snaps: karte?.snaps.length || 0, rows: rows.map(({ id, data }) => ({ id, data })) };
  const blob = await A.packen(verz, teile, pw, (n, von) => prog(`Teil ${n + 1} von ${von}`, n / von));
  return { blob, fotos: fotos.length, prots: rows.filter(r => r.id.startsWith('p:')).length, karte: !!karte, snaps: verz.snaps };
}

// Stimmt das Archiv noch mit dem Server überein? Ergibt die Zahl der Teile, die dort neu oder anders sind
export async function abweichung(verz, doc) {
  const da = new Map(verz.rows.map(r => [r.id, JSON.stringify(r.data)]));
  return (await D.rohzeilen(doc)).filter(r => da.get(r.id) !== JSON.stringify(r.data)).length;
}
// Gespeicherte Datei prüfen: jeden Teil entschlüsseln, Archivpasswort ausprobieren und mit dem Server vergleichen.
// Ergibt das Verzeichnis der Datei oder null (abgebrochen), wirft bei jedem Mangel
export async function pruefen(file, doc, pw, fragePw, prog = () => {}) {
  const a = await A.oeffnen(file, fragePw); if (!a) return null;
  if (a.verz.doc !== doc) throw new Error('Diese Archivdatei gehört zu einem anderen Einsatz');
  const namen = a.verz.teile.map(t => t[0]); let n = 0;
  for (const name of namen) { prog(`Teil ${++n} von ${namen.length}`, n / (namen.length + 1)); await a.teil(name); }
  if (fotosVon(a.verz.rows).some(id => !namen.includes(id) || !namen.includes(id + '.t')) || (a.verz.rows.some(r => r.id === 'lage') && !namen.includes('lage'))) throw new Error('In der Archivdatei fehlen Fotos oder Kartenbilder');
  if (!pw || !await A.passt(file, pw)) throw new Error('Die Datei wurde mit einem anderen Archivpasswort erstellt. Bitte neu erstellen');
  const neu = await abweichung(a.verz, doc);
  if (neu) throw new Error(`Seit dem Erstellen ${neu === 1 ? 'hat sich 1 Eintrag' : `haben sich ${neu} Einträge`} geändert. Bitte die Archivdatei neu erstellen`);
  return a.verz;
}
