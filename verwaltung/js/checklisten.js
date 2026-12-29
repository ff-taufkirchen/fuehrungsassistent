// Verwaltung › Checklisten (Admins, Führungskräfte mit Personenkonto): Vorlagen für die Doku ansehen, ändern, ausblenden und eigene anlegen.
// Oben die Einstellung für die ganze Einheit, ändern können sie nur Admins.
import { esc, toast, sheet, confirmDlg } from '../../js/util.js';
import { prefs } from '../../js/state.js';
import { sbError } from '../../js/sync.js';
import { VORLAGEN, lade, speichere, speichereEinst, lesePunkte, alsText } from '../../js/checklisten.js';

const ARTEN = [['alle', 'Alle Listen anbieten', 'Passende zum Einsatzstichwort stehen vorne.'], ['passend', 'Nur passende anbieten', 'Dazu Listen ohne Auslösewörter, z. B. „Einsatzende“. Ohne Stichwort stehen alle da.'], ['aus', 'Keine Checklisten', 'In der Doku lassen sich keine neuen beginnen. Bereits begonnene bleiben.']];

export async function checklistPage(box, here) {
  box.innerHTML = `<h2>Checklisten</h2><p class="hint">Die Listen stehen im Einsatz in der Doku und werden dort mit Uhrzeit abgehakt. Die mitgelieferten Listen sind Vorschläge: bitte prüfen und an eure Wehr anpassen. Bereits begonnene Listen in Einsätzen ändern sich nicht mehr.</p>
    <div data-e></div><h3>Listen</h3><div class="vw-bar"><button class="btn primary" data-neu>+ Eigene Checkliste anlegen</button></div><div data-l><p class="hint">Wird geladen…</p></div>`;
  const el = box.querySelector('[data-l]'), ein = box.querySelector('[data-e]'), admin = ['admin', 'fixed'].includes(prefs.unit?.role); let liste = [], einst = null, einstU = 0;
  const zeigEinst = () => {
    const zu = admin ? '' : 'disabled';
    ein.innerHTML = `<form class="form vw-cl"><h3>Verwendung in der ganzen Einheit</h3>
      <div class="vw-wahl">${ARTEN.map(([k, n, t]) => `<label class="check"><input type="radio" name="art" value="${k}" ${einst.art === k ? 'checked' : ''} ${zu}><span><b>${n}</b><small>${t}</small></span></label>`).join('')}</div>
      <label class="check"><input type="checkbox" name="eigene" ${einst.eigene ? 'checked' : ''} ${zu || (einst.art === 'aus' ? 'disabled' : '')}><span><b>Eigene Punkte und leere Listen im Einsatz erlauben</b></span></label>
      <p class="hint">${admin ? 'Wird sofort gespeichert und gilt' : 'Ändern können das nur Admins. Gilt'} für alle Tablets der Einheit. Im laufenden Einsatz kommt eine Änderung an, sobald die Doku neu geöffnet wird oder dort etwas Neues eintrifft.</p></form>`;
  };
  ein.addEventListener('submit', ev => ev.preventDefault());
  ein.addEventListener('change', async () => {
    const E = ein.querySelector('form').elements, neu = { art: E.art.value, eigene: E.eigene.checked };
    ein.querySelectorAll('input').forEach(i => { i.disabled = true; });
    if (await sichern(() => speichereEinst(neu, einstU))) toast('Gespeichert, gilt für alle Tablets der Einheit');
  });
  const laden = async () => {
    let eigene; try { const d = await lade(); eigene = d.list; einst = d.einst; einstU = d.einstU; } catch (err) { if (here()) { ein.innerHTML = ''; el.innerHTML = `<div class="vw-note"><span>${esc(sbError(err))}</span></div>`; } return; }
    if (!here()) return;
    zeigEinst();
    const m = new Map(VORLAGEN.map(v => [v.id, { ...v, fest: true }]));
    for (const e of eigene) m.set(e.id, { ...e, geaendert: m.has(e.id), fest: false });
    liste = [...m.values()];
    el.innerHTML = liste.map(v => `<button class="vw-row${v.aus ? ' off' : ''}" data-id="${esc(v.id)}"><span class="t"><b>${esc(v.name)}</b> <span class="role-chip">${v.fest ? 'mitgeliefert' : v.geaendert ? 'angepasst' : 'eigene'}${v.aus ? ', ausgeblendet' : ''}</span>
      <small>${v.p.filter(x => !x.k).length} Punkte${v.w ? ' · Auslösewörter: ' + esc(v.w) : ''}</small></span></button>`).join('');
  };
  const sichern = async f => { let ok = true; try { await f(); } catch (err) { ok = false; toast(err.code || err.name === 'TypeError' ? sbError(err) : err.message, 6000); } await laden(); return ok; };
  function dlg(v) {
    const b = document.createElement('form'); b.className = 'form'; b.onsubmit = e => e.preventDefault();
    b.innerHTML = `<label>Name<input class="input" name="name" maxlength="60" autocomplete="off" value="${esc(v?.name || '')}" placeholder="z. B. Unwetter"></label>
      <label>Auslösewörter, mit Komma getrennt<input class="input" name="w" maxlength="300" autocomplete="off" value="${esc(v?.w || '')}" placeholder="z. B. Unwetter, Sturm, Hochwasser"></label>
      <label>Punkte, je Zeile einer<textarea class="input" name="p" rows="14" placeholder="# Erkunden&#10;Rückmeldung an die Leitstelle">${esc(v ? alsText(v.p) : '')}</textarea></label>
      <p class="hint">Eine Zeile mit # am Anfang wird zur Zwischenüberschrift.</p>
      ${v ? `<label class="check" style="flex-direction:row;justify-content:flex-start;align-items:center"><input type="checkbox" name="aus" ${v.aus ? 'checked' : ''}> Im Einsatz nicht anbieten</label>` : ''}`;
    const E = b.elements;
    sheet({ title: v ? 'Checkliste ändern' : 'Eigene Checkliste anlegen', body: b, wide: true, buttons: [
      ...(v && !v.fest ? [{ label: v.geaendert ? 'Auf Vorlage zurücksetzen' : 'Löschen', cls: 'danger', onClick: async () => {
        if (!await confirmDlg(v.geaendert ? `Eure Fassung von „${v.name}“ verwerfen und die mitgelieferte nehmen?` : `Checkliste „${v.name}“ löschen?`, v.geaendert ? 'Zurücksetzen' : 'Löschen', true)) return false;
        return sichern(() => speichere(v, true));
      } }] : []),
      { label: 'Abbrechen' }, { label: 'Speichern', cls: 'primary', onClick: () => {
        const name = E.name.value.trim(), p = lesePunkte(E.p.value);
        if (!name) { toast('Bitte einen Namen eintragen', 3500); return false; }
        if (!p.some(x => !x.k)) { toast('Bitte mindestens einen Punkt eintragen', 3500); return false; }
        return sichern(() => speichere({ ...(v ? { id: v.id, u: v.u || 0 } : {}), name, w: E.w.value.trim(), p, ...(E.aus?.checked ? { aus: true } : {}) }));
      } }] });
  }
  box.querySelector('[data-neu]').onclick = () => dlg(null);
  el.addEventListener('click', ev => { const v = liste.find(x => x.id === ev.target.closest('[data-id]')?.dataset.id); if (v) dlg(v); });
  await laden();
}
