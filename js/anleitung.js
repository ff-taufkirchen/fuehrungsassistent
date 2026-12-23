// QuickStart-Anleitung mit Bildern, je App eine (fa, fs, adm). Inhalt liegt fertig in anleitung/ und wird von
// tools/build-anleitung.py erzeugt; die Bilder stehen in der Dateiliste von sw.js, damit alles ohne Netz geht.
import { sheet } from './util.js';

const ORDNER = new URL('../anleitung/', import.meta.url).href;

export function anleitungDlg(app, titel) {
  const sh = sheet({
    title: titel, wide: true, body: '<p>Anleitung wird geladen…</p>',
    buttons: [{ label: 'Zum Inhalt', onClick: api => { api.body.scrollTop = 0; return false; } }, { label: 'Schließen', cls: 'primary' }],
  });
  sh.el.classList.add('anl');
  sh.body.addEventListener('click', e => {
    const k = e.target.closest('[data-kap]');
    if (k) sh.body.querySelectorAll('h2')[+k.dataset.kap].scrollIntoView();
    const bild = e.target.closest('figure');
    if (bild) bild.classList.toggle('gross');
  });
  laden(app, sh);
  return sh;
}

async function laden(app, sh) {
  try {
    const res = await fetch(`${ORDNER}${app}.html`);
    if (!res.ok) throw new Error(res.status);
    const html = (await res.text()).replace(/<img src="/g, `<img src="${ORDNER}`);
    sh.body.innerHTML = `<nav></nav>${html}`;
    sh.body.querySelector('nav').append(...[...sh.body.querySelectorAll('h2')].map((h, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.dataset.kap = i; b.textContent = h.textContent;
      return b;
    }));
  } catch {
    sh.body.innerHTML = '<p>Die Anleitung ist auf diesem Gerät noch nicht gespeichert. Bitte einmal mit Internetverbindung öffnen.</p>';
  }
}
