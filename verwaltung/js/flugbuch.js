// Flugbuch des Flugchecks: abgeschlossene Checks löschen, nur für Admins. Sichtbar erst mit NUR_ADMIN (flugcheck/js/flugbuch.js).
// Der Flugcheck gleicht nichts ab, deshalb stehen hier nur die Einträge dieses Geräts.
import { esc, toast, confirmDlg, fmtDate } from '../../js/util.js';
import { eintraege, loeschen } from '../../flugcheck/js/flugbuch.js';
import { minuten, drohne } from '../../flugcheck/js/logik.js';

const name = x => x.titel || (x.art === 'uebung' ? 'Übung' : 'Einsatz');
const fluege = x => (x.fluege.length ? `${x.fluege.length === 1 ? '1 Flug' : x.fluege.length + ' Flüge'}, ${minuten(x)} min` : 'kein Flug');
export function logbookPage(box, here) {
  const draw = () => {
    const l = eintraege();
    box.innerHTML = `<h2>Flugbuch</h2><p class="hint">Abgeschlossene Flugchecks auf diesem Gerät. Nur Admins können sie löschen.</p>
      ${l.map(x => `<div class="vw-row"><span class="t"><b>${esc(name(x))}</b><small>${[fmtDate(x.created), drohne(x).kurz, x.art === 'uebung' ? 'Übung' : 'Einsatz', x.ort, x.pilot, fluege(x)].filter(Boolean).map(esc).join(' · ')}</small></span><button class="btn danger" data-del="${esc(x.id)}">Löschen</button></div>`).join('') || '<p class="hint">Auf diesem Gerät gibt es keine Einträge.</p>'}`;
  };
  box.addEventListener('click', async e => {
    const id = e.target.closest('[data-del]')?.dataset.del, x = id && eintraege().find(y => y.id === id); if (!x) return;
    if (!await confirmDlg(`Eintrag „${name(x)}“ vom ${fmtDate(x.created)} (${fluege(x)}) endgültig löschen? Das lässt sich nicht rückgängig machen.`, 'Löschen', true)) return;
    try { loeschen(id); toast('Eintrag gelöscht'); } catch { toast('Löschen fehlgeschlagen', 5000); }
    if (here()) draw();
  });
  draw();
}
