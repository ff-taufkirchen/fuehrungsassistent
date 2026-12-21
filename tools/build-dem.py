#!/usr/bin/env python3
"""Höhendaten für die Förderstrecken-App erzeugen (foerderstrecke/data/dgm10.bin).

Quelle: Digitales Geländemodell 1 m (DGM1) der Bayerischen Vermessungsverwaltung, www.geodaten.bayern.de (CC BY 4.0).
Aus jeder 1-km-Kachel wird der Mittelwert je 10 x 10 m gebildet. Gebiet unten anpassen (UTM 32, km).
Aufruf: pip install numpy tifffile imagecodecs && python3 tools/build-dem.py
Format: siehe foerderstrecke/js/dem.js (deflate-raw, Höhe in dm, Differenzen in beide Richtungen, Bytes getrennt).
"""
import io, sys, time, urllib.request, zlib
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np, tifffile

E0, N0, KM = 722, 5349, 20            # Südwestecke und Kantenlänge: 20 x 20 km um Taufkirchen (Vils)
URL = 'https://download1.bayernwolke.de/a/dgm/dgm1/{}_{}.tif'
OUT = Path(__file__).resolve().parent.parent / 'foerderstrecke/data/dgm10.bin'

def tile(t):
    e, n = t
    for versuch in range(4):
        try:
            raw = urllib.request.urlopen(URL.format(e, n), timeout=90).read()
            a = tifffile.imread(io.BytesIO(raw)).astype('f8')
            assert a.shape == (1000, 1000), a.shape
            a[(a < -100) | (a > 3000)] = np.nan
            return t, np.nanmean(a.reshape(100, 10, 100, 10), axis=(1, 3))
        except Exception as err:
            letzter = err; time.sleep(2 * (versuch + 1))
    raise RuntimeError(f'Kachel {t}: {letzter}')

def main():
    n = KM * 100
    H = np.full((n, n), np.nan)                       # Zeile 0 = Norden
    tiles = [(E0 + i, N0 + j) for i in range(KM) for j in range(KM)]
    with ThreadPoolExecutor(8) as p:
        for k, ((e, no), a) in enumerate(p.map(tile, tiles), 1):
            r, c = (N0 + KM - 1 - no) * 100, (e - E0) * 100
            H[r:r + 100, c:c + 100] = a
            if k % 50 == 0: print(k, 'von', len(tiles), flush=True)
    assert not np.isnan(H).any(), f'{np.isnan(H).sum()} Lücken'
    q = np.rint(H * 10).astype('<i4')
    d = np.diff(np.diff(q, axis=1, prepend=0), axis=0, prepend=0).astype('<i2')
    planes = d.view('u1').reshape(n, n, 2).transpose(2, 0, 1).tobytes()
    z = zlib.compressobj(9, zlib.DEFLATED, -15); data = z.compress(planes) + z.flush()
    OUT.parent.mkdir(parents=True, exist_ok=True); OUT.write_bytes(data)
    print(f'{len(data) / 1e6:.2f} MB, Höhen {H.min():.1f} bis {H.max():.1f} m')

if __name__ == '__main__':
    sys.exit(main())
