#!/usr/bin/env python3
"""Baut die Anleitungen in der App (anleitung/<app>.html und Bilder) aus den Word-Exporten der QuickStart-Dokumente.
Aufruf: python3 tools/build-anleitung.py fa=<datei.docx> fs=<datei.docx> adm=<datei.docx>   (auch einzeln)
Braucht pandoc und Pillow. Danach die Bilderlisten in sw.js, foerderstrecke/sw.js und verwaltung/sw.js prüfen (tools/test-offline.mjs)."""
import glob, os, re, subprocess, sys, tempfile
from PIL import Image

ZIEL = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'anleitung')
BREITE = 1200


def bauen(app, docx):
    with tempfile.TemporaryDirectory() as tmp:
        h = subprocess.check_output(['pandoc', '-f', 'docx', '-t', 'html', '--wrap=none', docx, '--extract-media', tmp]).decode()
        for alt in glob.glob(os.path.join(ZIEL, app + '-*.webp')):
            os.remove(alt)
        h = re.sub(r'^.*?</h1>\s*<p>.*?</p>', '', h, count=1, flags=re.S)   # Titel und Zeile mit Datum stehen im Fenster der App
        h = re.sub(r'<colgroup>.*?</colgroup>\s*|<!--.*?-->', '', h, flags=re.S)
        nr = 0

        def bild(m):
            nonlocal nr
            nr += 1
            text = re.search(r'alt="([^"]*)"', m[0], re.S)
            text = re.sub(r'\s+', ' ', text[1]).strip() if text else ''
            img = Image.open(re.search(r'src="([^"]*)"', m[0])[1]).convert('RGB')
            if img.width > BREITE:
                img = img.resize((BREITE, round(img.height * BREITE / img.width)), Image.LANCZOS)
            name = f'{app}-{nr:02d}.webp'
            img.save(os.path.join(ZIEL, name), quality=68, method=6)
            return (f'<figure><img src="{name}" width="{img.width}" height="{img.height}" loading="lazy" alt="{text}">'
                    f'<figcaption>{text}</figcaption></figure>')
        h = re.sub(r'<figure>.*?</figure>|<p>\s*<img[^>]*>\s*</p>', bild, h, flags=re.S)
        h = re.sub(r'<li><p>(.*?)</p>', r'<li>\1', h, flags=re.S)
        h = re.sub(r' (class="(header|odd|even)"|style="[^"]*"|type="1")', '', h)
        h = re.sub(r'<a href="http', '<a target="_blank" rel="noopener" href="http', h)
        assert '<img' not in re.sub(r'<figure>.*?</figure>', '', h, flags=re.S), 'Bild außerhalb einer Abbildung'
        with open(os.path.join(ZIEL, app + '.html'), 'w', encoding='utf-8') as f:
            f.write(h.strip() + '\n')
        print(app, nr, 'Bilder')


for a in sys.argv[1:]:
    bauen(*a.split('=', 1))
