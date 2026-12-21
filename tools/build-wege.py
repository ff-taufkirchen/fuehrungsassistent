#!/usr/bin/env python3
"""Wegenetz für die Förderstrecken-App erzeugen (foerderstrecke/data/wege.bin).

Quelle: ATKIS Basis-DLM plus der Bayerischen Vermessungsverwaltung, www.geodaten.bayern.de (CC BY 4.0), GeoPackage:
https://geodaten.bayern.de/odd/m/2/basisdlm/plus/by_basisdlm_plus.zip (rund 1,9 GB, entpackt 5,5 GB).
Übernommen werden Straßen, Feld- und Waldwege, Rad- und Fußwege, Pfade im selben Gebiet wie die Höhendaten, ohne Autobahn.
Aufruf: pip install numpy pyogrio shapely pyproj && python3 tools/build-wege.py by_basisdlm_plus.gpkg
Format (deflate-raw, Zahlen als Varint, Vorzeichen im Zickzack): Anzahl Linien, dann je Linie Klasse, Punktzahl,
Punkte als Differenz zum vorherigen Punkt in 1e-6 Grad (lat, lon). Klasse: 0 Straße/Fahrweg, 1 Rad-/Fußweg, 2 Pfad.
"""
import sys, zlib
from collections import defaultdict
from pathlib import Path
import pyogrio, shapely
from pyproj import Transformer

BOX = (722000, 5349000, 742000, 5369000)      # UTM 32, wie build-dem.py
MIN_NETZ = 5000                               # kleinere, nirgends angeschlossene Wegstücke weglassen (m)
OUT = Path(__file__).resolve().parent.parent / 'foerderstrecke/data/wege.bin'
T = Transformer.from_crs(25832, 4326, always_xy=True)

def read(layer, col):
    meta, _, geo, f = pyogrio.raw.read(sys.argv[1], layer=layer, bbox=BOX, columns=[col])
    return zip(shapely.from_wkb(geo), f[0])

lines = [(0, g) for g, w in read('L_42003_Strassenachse', 'WDM_widmung') if w != 'Bundesautobahn']
lines += [(0, g) for g, _ in read('L_42008_Fahrwegachse', 'FKT_funktion')]
lines += [(2 if a == 'Pfad' else 1, g) for g, a in read('L_53003_WegPfadSteig', 'ART_art')]

roh = []
for k, g in lines:
    for t in shapely.get_parts(g):
        xy = shapely.get_coordinates(t)
        lon, lat = T.transform(xy[:, 0], xy[:, 1])
        p = [(round(a * 1e6), round(o * 1e6)) for a, o in zip(lat, lon)]
        p = [q for i, q in enumerate(p) if not i or q != p[i - 1]]
        if len(p) > 1: roh.append((k, p, t.length))

# zusammenhängende Netze bestimmen
par = {}
def find(a):
    while par.setdefault(a, a) != a: par[a] = a = par[par[a]]
    return a
for _, p, _ in roh:
    for q in p[1:]: par[find(q)] = find(p[0])
netz = defaultdict(float)
for _, p, l in roh: netz[find(p[0])] += l
fertig = [(k, p) for k, p, _ in roh if netz[find(p[0])] >= MIN_NETZ]
print('Netze (km):', [round(v / 1000, 1) for v in sorted(netz.values(), reverse=True)][:12], 'insgesamt', len(netz))

out = bytearray()
def vi(v):
    while v > 127: out.append(v & 127 | 128); v >>= 7
    out.append(v)
zz = lambda v: v * 2 if v >= 0 else -v * 2 - 1
vi(len(fertig)); a = o = 0
for k, p in sorted(fertig, key=lambda x: (x[1][0][0] // 5000, x[1][0][1])):
    vi(k); vi(len(p))
    for la, lo in p: vi(zz(la - a)); vi(zz(lo - o)); a, o = la, lo
c = zlib.compressobj(9, zlib.DEFLATED, -15)
OUT.write_bytes(c.compress(bytes(out)) + c.flush())
print(len(fertig), 'Linien,', sum(len(p) for _, p in fertig), 'Punkte,', OUT.stat().st_size, 'Byte')
