#!/usr/bin/env python3
"""Anfahrtswege für den Übungsmodus erzeugen (js/uebwege.js).

Quelle: ATKIS Basis-DLM plus der Bayerischen Vermessungsverwaltung (CC BY 4.0), siehe tools/build-wege.py. Hier nur
Straßen, damit niemand über Feldwege anfährt; Bundes-, Staats- und Kreisstraßen werden bevorzugt.
Aufruf: pip install numpy pyogrio shapely pyproj && python3 tools/build-uebwege.py by_basisdlm_plus.gpkg
Neue Szenarien: ZIEL ergänzen, Skript laufen lassen, Szenario in js/szenarien.js beschreiben.
"""
import heapq, json, math, sys
from collections import defaultdict
from pathlib import Path
import pyogrio, shapely
from pyproj import Transformer

BOX = (722000, 5349000, 742000, 5369000)      # UTM 32, wie build-wege.py
OUT = Path(__file__).resolve().parent.parent / 'js/uebwege.js'
ZIEL = {                                       # Einsatzstellen (lat, lng)
    'brand': (48.34734, 12.11615),             # Fichtenstraße
    'vu': (48.34752, 12.15685),                # B 388 östlich von Taufkirchen
    'abc': (48.32797, 12.12671),               # Gewerbepark Süd
}
START = {
    'tk': (48.3478, 12.1311),                  # Feuerwehrhaus Taufkirchen, Landshuter Straße
    'moosen': (48.34293, 12.18139),
    'dorfen': (48.2750, 12.1510),
    'rkdorfen': (48.26782, 12.14354),          # Rettungswache Dorfen
    'velden': (48.36679, 12.26688),            # Rettungswache Velden
    'erding': (48.3250, 12.0050),              # westlicher Rand des Gebiets, Richtung Erding
}
WEGE = {'brand': ['tk', 'moosen', 'rkdorfen'], 'vu': ['tk', 'moosen', 'dorfen', 'rkdorfen', 'velden'], 'abc': ['tk', 'dorfen', 'rkdorfen', 'erding']}

hin, her = Transformer.from_crs(4326, 25832, always_xy=True), Transformer.from_crs(25832, 4326, always_xy=True)
meta, _, geo, f = pyogrio.raw.read(sys.argv[1], layer='L_42003_Strassenachse', bbox=BOX, columns=['WDM_widmung'])
netz = defaultdict(list)
for g, w in zip(shapely.from_wkb(geo), f[0]):
    k = 1 if w and ('Bundes' in w or 'Land' in w or 'Staats' in w or 'Kreis' in w) else 1.4
    for t in shapely.get_parts(g):
        p = [(round(x, 1), round(y, 1)) for x, y in shapely.get_coordinates(t)[:, :2]]
        for a, b in zip(p, p[1:]):
            if a != b: d = math.dist(a, b) * k; netz[a].append((b, d)); netz[b].append((a, d))

def nah(ll):
    q = hin.transform(ll[1], ll[0]); return min(netz, key=lambda n: math.dist(n, q))
def weg(a, b):
    best, von, heap = {a: 0}, {}, [(0, a)]
    while heap:
        d, n = heapq.heappop(heap)
        if n == b: break
        if d > best[n]: continue
        for m, w in netz[n]:
            if d + w < best.get(m, math.inf): best[m] = d + w; von[m] = n; heapq.heappush(heap, (d + w, m))
    r = [b]
    while r[-1] != a: r.append(von[r[-1]])
    return r[::-1]

out = []
for z, ziel in ZIEL.items():
    zeilen = []
    for s in WEGE[z]:
        p = weg(nah(START[s]), nah(ziel)); line = shapely.LineString(p)
        pts = [[round(la, 5), round(lo, 5)] for lo, la in (her.transform(*c) for c in line.simplify(4).coords)]
        print(z, s, round(line.length), 'm', len(pts), 'Punkte', file=sys.stderr)
        zeilen.append(f"    {s}: {json.dumps(pts, separators=(',', ':'))},")
    out.append(f"  {z}: {{\n" + '\n'.join(zeilen) + '\n  },')
OUT.write_text('// AUTOMATISCH ERZEUGT mit tools/build-uebwege.py: Anfahrtswege der Übungen, je Einsatzstelle und Startort [lat, lng].\n'
    '// Straßen: Bayerische Vermessungsverwaltung – www.geodaten.bayern.de, ATKIS Basis-DLM (CC BY 4.0).\nexport const WEGE = {\n' + '\n'.join(out) + '\n};\n')
