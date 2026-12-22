// Verwaltung › Zugänge: festlegen, wofür ein Gerät da ist (Fahrzeug, Person oder nur mitarbeiten).
// Liegt verschlüsselt im Einheits-Raum (Zeile as:<uid>), das Gerät übernimmt die Zuordnung selbst (pullAs in js/unit.js).
import { prefs } from '../../js/state.js';
import { esc, toast, sheet } from '../../js/util.js';
import { api, sbError } from '../../js/sync.js';
import { ROLES, WORK, AS_KIND, asText } from '../../js/anmeldung.js';
import { loadFleet, symForType } from '../../js/fahrzeuge.js';
import * as E2E from '../../js/e2e.js';

// Alle hier hinterlegten Zuordnungen: { uid: { kind, typ, label, u } }
export async function loadAssigned() {
  const { data, error } = await (await api()).from('lk_items').select('id,data,u,deleted').eq('room', prefs.unit.id + ':unit').like('id', 'as:%');
  if (error) throw error;
  const { rows } = await E2E.openRows(data.filter(r => !r.deleted));
  return Object.fromEntries(rows.filter(r => r.data).map(r => [r.id.slice(3), { ...r.data, u: r.u }]));
}
export async function assignDlg(m, tell) {
  const room = prefs.unit.id + ':unit', id = 'as:' + m.uid; let cur = null, fleet = [];
  try {
    const { data, error } = await (await api()).from('lk_items').select('data,u,deleted').eq('room', room).eq('id', id); if (error) throw error;
    if (data?.[0] && !data[0].deleted) cur = await E2E.open(data[0].data).catch(() => null);
    fleet = (await loadFleet()).list;
  } catch (err) { return toast(sbError(err), 5000); }
  const c = cur || {}, opts = (l, v) => l.map(r => `<option ${r === v ? 'selected' : ''}>${esc(r)}</option>`).join('');
  const b = document.createElement('form'); b.className = 'form'; b.onsubmit = e => e.preventDefault();
  b.innerHTML = `<div class="hint">${cur ? `Zuletzt hier zugeordnet: ${esc(asText(cur))}.` : 'Hier noch nicht zugeordnet. Das Gerät kann sich im Führungsassistenten auch selbst eingetragen haben.'} Das Gerät übernimmt die Angabe, sobald es online ist, auch für künftige Einsätze.</div>
    <label>Verwendung<select class="input" name="kind">${Object.entries(AS_KIND).map(([k, n]) => `<option value="${k}" ${k === c.kind ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <div class="form" data-k="veh">${fleet.length ? `<label>Aus der Fahrzeugliste<select class="input" name="pick"><option value="">Von Hand eintragen</option>${fleet.map(f => `<option value="${esc(f.id)}" ${f.name === c.label ? 'selected' : ''}>${esc([f.name, f.typ].filter(Boolean).join(' · '))}</option>`).join('')}</select></label>` : ''}
      <label>Funkrufname<input class="input" name="vname" maxlength="60" value="${esc(c.kind === 'veh' ? c.label : '')}" placeholder="z. B. Florian Taufkirchen 40/1" autocomplete="off"></label>
      <label>Fahrzeugtyp<input class="input" name="vtyp" maxlength="30" value="${esc(c.kind === 'veh' ? c.typ : '')}" placeholder="z. B. HLF 20" autocomplete="off"></label></div>
    <div class="form" data-k="person"><label>Funktion<select class="input" name="role">${opts(ROLES, c.typ)}</select></label>
      <label>Name oder Funkrufname<input class="input" name="pname" maxlength="60" value="${esc(c.kind === 'person' ? c.label : '')}" placeholder="z. B. Kater Erding 1/1" autocomplete="off"></label></div>
    <div class="form" data-k="work"><label>Aufgabe<select class="input" name="job">${opts(WORK, c.typ)}</select></label>
      <label>Name (freiwillig)<input class="input" name="wname" maxlength="60" value="${esc(c.kind === 'work' && c.label !== c.typ ? c.label : '')}" autocomplete="off"></label></div>`;
  const E = b.elements, show = () => { for (const d of b.querySelectorAll('[data-k]')) d.hidden = d.dataset.k !== E.kind.value; };
  E.kind.addEventListener('change', show); show();
  E.pick?.addEventListener('change', () => { const f = fleet.find(x => x.id === E.pick.value); if (f) { E.vname.value = f.name; E.vtyp.value = f.typ || ''; } });
  sheet({ title: `${m.name || 'Gerät'} zuordnen`, body: b, buttons: [{ label: 'Abbrechen' }, { label: 'Zuordnen', cls: 'primary', onClick: async () => {
    const kind = E.kind.value, key = c.key || Math.random().toString(36).slice(2, 10), val = n => E[n].value.trim().replace(/\s+/g, ' ');
    const as = kind === 'veh' ? { kind, typ: val('vtyp'), label: val('vname'), key, sym: symForType(val('vtyp')) || (c.kind === 'veh' && c.typ === val('vtyp') && c.sym) || 'fw-hlf' }
      : kind === 'person' ? { kind, typ: E.role.value, label: val('pname'), key } : { kind, typ: E.job.value, label: val('wname') || E.job.value, key };
    if (!as.label) { toast(kind === 'veh' ? 'Bitte den Funkrufnamen eintragen' : 'Bitte Name oder Funkrufnamen eintragen', 3500); return false; }
    try {
      const { error } = await (await api()).from('lk_items').upsert([{ unit: prefs.unit.id, room, id, kind: 'unit', data: await E2E.seal(as), u: Date.now(), deleted: false }]);
      if (error) throw error;
    } catch (err) { toast(sbError(err), 5000); return false; }
    tell({ type: 'as', uid: m.uid }); toast(`${m.name || 'Gerät'}: ${asText(as)}`, 4000);
  } }] });
}
