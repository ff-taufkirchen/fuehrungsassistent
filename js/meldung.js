// Rückmeldungen: Text einer Meldung, gemeinsam für den Führungsassistenten (melden) und die Verwaltung (lesen).
export const KINDS = { bug: '🐞 Fehler', idea: '💡 Verbesserungsvorschlag', other: '💬 Sonstiges' };
export function asText(d) {
  return [`${KINDS[d.kind] || d.kind} – Führungsassistent`, d.area ? `Bereich: ${d.area}` : null, '', d.text, '',
    d.name ? `Von: ${d.name}` : null, d.ver ? `Version ${d.ver} · ${d.sys}` : null].filter(x => x != null).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
