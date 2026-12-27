"""Baut die kleine Ansichtskarte „Norddeich“ für Töwerland (Spec Töwerland, „Hafen Norddeich
(Version 0.19)“) aus den Overture/OSM-Daten.

Aufruf: python3 -I norddeich.py <ordner mit parquet-dateien> <ausgabeordner>
(Daten vorher mit: python3 -I overture.py <ordner> 2026-12-16.0 norddeich)

Ergebnis:
- norddeich.bin: wie insel.bin (Geländeart, Höhe Int16, Merkmale), danach 1 Byte „Deko“ je
  Kachel: 0 nichts, 1 Straße, 2 Bahn, 3 Landebahn/Rollweg/Vorfeld, 4 Parkplatz, 5 Gebäude,
  6 Mole/Steg.
- norddeich.json: Größe, Ausrichtung (wie Juist), Orte (Anleger, Bahnhof, Parkplatz, Wartehalle,
  Flugplatz), Fahrweg der Schiffe vom Kartenrand zum Anleger, Landebahn, Namen.
"""
import json
import math
import os
import sys

import numpy as np
import pyarrow.parquet as pq
import shapely
from pyproj import Transformer
from scipy import ndimage
from shapely import wkb
from shapely.geometry import LineString, Point

TILE = 15.0
SEE, PRIEL, WATT, STRAND, DUENE, SALZWIESE, WIESE, GEBUESCH, SUESSWASSER = range(9)
HAFEN = 2
STRASSE, BAHN, PISTE, PARKPLATZ, GEBAEUDE, MOLE = range(1, 7)

to_m = Transformer.from_crs(4326, 25832, always_xy=True).transform
to_ll = Transformer.from_crs(25832, 4326, always_xy=True).transform

ROADS = {"motorway", "trunk", "primary", "secondary", "tertiary", "residential", "unclassified",
         "living_street", "pedestrian"}


def load(folder, name):
    rows = pq.read_table(os.path.join(folder, name + ".parquet")).to_pylist()
    for r in rows:
        g = wkb.loads(r["geometry"])
        r["geom"] = shapely.transform(g, lambda c: np.column_stack(to_m(c[:, 0], c[:, 1])))
        st = r.get("source_tags") or {}
        r["tags"] = dict(st) if isinstance(st, list) else st
        r["name"] = (r.get("names") or {}).get("primary")
    return rows


def union(geoms):
    geoms = [g for g in geoms if g is not None and not g.is_empty]
    return shapely.union_all(geoms) if geoms else shapely.GeometryCollection()


def main(src, out):
    land = load(src, "land")
    land_use = load(src, "land_use")
    water = load(src, "water")
    infra = load(src, "infrastructure")
    seg = load(src, "segment")
    buildings = load(src, "building")

    insel = json.load(open(os.path.join(out, "insel.json"), encoding="utf-8"))
    angle = math.radians(insel["angleDeg"])
    ca, sa = math.cos(angle), math.sin(angle)

    terminal = next(r["geom"] for r in infra
                    if r["class"] == "ferry_terminal" and r["name"] == "Norddeich (Juist-Terminal)")
    station = next(r["geom"] for r in infra
                   if r["class"] == "railway_station" and r["name"] == "Norddeich")
    runway = max((r["geom"] for r in infra if r["class"] == "runway"), key=lambda g: g.length)
    cx, cy = terminal.x, terminal.y

    def to_grid(x, y):
        dx, dy = x - cx, y - cy
        return dx * ca + dy * sa, -(-dx * sa + dy * ca)

    # Ausschnitt: Hafen links, Flugplatz rechts, Wasser oben, Bahnhof unten
    ru, rv = to_grid(*np.array(runway.coords).T)
    su, sv = to_grid(station.x, station.y)
    u0, u1 = -450.0, max(ru.max(), 0) + 300.0
    v0, v1 = min(rv.min(), 0) - 250.0, max(sv, rv.max()) + 350.0
    w = int(math.ceil((u1 - u0) / TILE))
    h = int(math.ceil((v1 - v0) / TILE))

    gx, gy = np.meshgrid(np.arange(w), np.arange(h))
    uu = u0 + (gx + 0.5) * TILE
    vv = v0 + (gy + 0.5) * TILE
    mx = cx + uu * ca + vv * sa
    my = cy + uu * sa - vv * ca
    X, Y = mx.ravel(), my.ravel()

    def inside(geom):
        if geom.is_empty:
            return np.zeros(X.shape, bool)
        shapely.prepare(geom)
        return shapely.contains_xy(geom, X, Y)

    def lclass(rows, pred):
        return union([r["geom"] for r in rows if pred(r) and r["geom"].geom_type != "Point"])

    # Gelände
    mainland = lclass(land, lambda r: r["class"] == "peninsula")
    harbor = lclass(water, lambda r: r["name"] == "Hafen Norden-Norddeich")
    fairway = union([r["geom"].buffer(30) for r in water if r["class"] == "fairway"])
    terrain = np.full(X.shape, PRIEL, np.uint8)
    tidal = lclass(land, lambda r: r["tags"].get("wetland") == "tidalflat")
    terrain[inside(tidal)] = WATT
    terrain[inside(fairway)] = PRIEL
    on_land = inside(mainland) & ~inside(harbor)
    terrain[on_land] = WIESE
    marsh = lclass(land, lambda r: r["tags"].get("wetland") in ("saltmarsh", "marsh", "reedbed"))
    terrain[inside(marsh) & ~inside(harbor)] = SALZWIESE
    trees = lclass(land, lambda r: r["subtype"] in ("tree", "forest", "shrub"))
    terrain[on_land & inside(trees)] = GEBUESCH
    beach = lclass(land, lambda r: r["subtype"] == "sand")
    terrain[inside(beach)] = STRAND
    fresh = lclass(water, lambda r: r["class"] in ("water", "pond", "lake", "canal")
                   and r["geom"].area > 800 and r["name"] != "Hafen Norden-Norddeich")
    terrain[on_land & inside(fresh)] = SUESSWASSER
    is_harbor = inside(harbor.buffer(6))
    terrain[is_harbor] = PRIEL
    flags = np.zeros(X.shape, np.uint8)
    flags[is_harbor] |= HAFEN

    # Deko: erst Flächen, dann Linien (Linien liegen oben)
    deco = np.zeros(X.shape, np.uint8)
    built = union([r["geom"].buffer(2) for r in buildings])
    deco[on_land & inside(built)] = GEBAEUDE
    parking = lclass(infra, lambda r: r["class"] in ("parking", "surface", "multi-storey"))
    deco[on_land & inside(parking)] = PARKPLATZ
    roads = union([r["geom"].buffer(7) for r in seg
                   if r.get("subtype") == "road" and r.get("class") in ROADS])
    deco[on_land & inside(roads)] = STRASSE
    rails = union([r["geom"].buffer(6) for r in seg if r.get("subtype") == "rail"])
    deco[on_land & inside(rails)] = BAHN
    air = union([r["geom"].buffer(15 if r["class"] == "runway" else 7) for r in infra
                 if r["class"] in ("runway", "taxiway", "apron")])
    deco[inside(air)] = PISTE
    moles = union([r["geom"].buffer(5) for r in infra if r["class"] in ("pier", "breakwater")])
    m = inside(moles)
    deco[m] = MOLE
    terrain[m & (terrain != WIESE)] = PRIEL

    # Höhen (cm über NHN), geschätzt wie auf Juist
    T = terrain.reshape(h, w)
    height = np.zeros((h, w), np.float64)
    dist_channel = distance(T, lambda t: t == PRIEL)
    dist_wet = distance(T, lambda t: t in (SEE, PRIEL, WATT))
    rng = np.random.default_rng(11)
    noise = rng.standard_normal((h, w))
    noise = ndimage.uniform_filter(noise, 7)
    noise /= noise.std() or 1
    for code in range(9):
        msk = T == code
        if code == PRIEL:
            height[msk] = -250
        elif code == WATT:
            d = np.minimum(dist_channel[msk], 300) / 300
            height[msk] = -100 + d * 110 + noise[msk] * 12
        elif code == STRAND:
            height[msk] = 150
        elif code == SALZWIESE:
            height[msk] = 160 + noise[msk] * 10
        elif code == SUESSWASSER:
            height[msk] = 100
        else:
            # Deich am Wasser hoch, Hinterland niedrig (Marsch)
            near = np.clip(1 - dist_wet[msk] / 90, 0, 1)
            height[msk] = 120 + near * 700 + noise[msk] * 15
    height[flags.reshape(h, w) & HAFEN > 0] = -400

    def tile_of(x, y):
        a, b = to_grid(x, y)
        return [int((a - u0) // TILE), int((b - v0) // TILE)]

    # Fahrweg: vom Kartenrand das Fahrwasser entlang bis zum Anleger
    edge = shapely.box(*map(float, (X.min(), Y.min(), X.max(), Y.max())))
    fw = [r["geom"] for r in water if r["class"] == "fairway" and r["geom"].intersects(edge)]
    route = route_tiles(fw, terminal, tile_of, w, h)

    rw = np.array(runway.coords)
    pois = {
        # „hafen“: Startansicht der Karte (wie auf Juist)
        "hafen": tile_of(terminal.x, terminal.y),
        "anleger": tile_of(terminal.x, terminal.y),
        "bahnhof": tile_of(station.x, station.y),
        "piste": [tile_of(*rw[0]), tile_of(*rw[-1])],
    }
    # Wartehalle: Landkachel am nächsten beim Anleger
    land_idx = np.argwhere((T == WIESE) & (deco.reshape(h, w) != PISTE))
    a = np.array(pois["anleger"])[::-1]
    pois["wartehalle"] = land_idx[np.argmin(((land_idx - a) ** 2).sum(1))][::-1].tolist()
    park = [r["geom"] for r in infra if r["class"] in ("parking", "surface", "multi-storey")
            and r["geom"].geom_type != "Point"]
    if park:
        best = min(park, key=lambda g: g.centroid.distance(terminal) if g.area > 1500 else 1e9)
        pois["parkplatz"] = tile_of(best.centroid.x, best.centroid.y)
    labels = [
        {"name": "Hafen Norddeich", "tile": pois["anleger"]},
        {"name": "Bahnhof Norddeich Mole", "tile": pois["bahnhof"]},
        {"name": "Flugplatz Norddeich", "tile": tile_of(runway.centroid.x, runway.centroid.y)},
        {"name": "Wattenmeer", "tile": [w // 4, 6]},
    ]
    lon, lat = to_ll(cx, cy)
    meta = {
        "w": w,
        "h": h,
        "tile": TILE,
        "angleDeg": insel["angleDeg"],
        "center": [round(lon, 6), round(lat, 6)],
        "terrain": insel["terrain"],
        "deco": ["", "Straße", "Bahn", "Landebahn", "Parkplatz", "Gebäude", "Mole"],
        "heights": "geschätzt aus OSM-Flächen",
        "attribution": "© OpenStreetMap-Mitwirkende (ODbL), über Overture Maps",
        "pois": pois,
        "route": route,
        "labels": labels,
    }
    os.makedirs(out, exist_ok=True)
    with open(os.path.join(out, "norddeich.bin"), "wb") as f:
        f.write(terrain.tobytes())
        f.write(np.clip(np.round(height), -32000, 32000).astype("<i2").ravel().tobytes())
        f.write(flags.tobytes())
        f.write(deco.tobytes())
    with open(os.path.join(out, "norddeich.json"), "w", encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=2)
    counts = {meta["terrain"][i]: int((terrain == i).sum()) for i in range(9)}
    dc = {meta["deco"][i]: int((deco == i).sum()) for i in range(1, 7)}
    print(w, h, counts, dc)
    print(pois, len(route))


def route_tiles(fairways, terminal, tile_of, w, h):
    """Fahrweg vom Kartenrand zum Anleger als Kachelliste (vereinfacht)."""
    # das Fahrwasser, das dem Anleger am nächsten kommt
    best = min(fairways, key=lambda g: g.distance(terminal))
    pts = [tuple(c) for c in best.coords]
    # Richtung: vom Ende, das weiter weg vom Anleger liegt, zum Anleger hin
    if Point(pts[0]).distance(terminal) < Point(pts[-1]).distance(terminal):
        pts = pts[::-1]
    line = LineString(pts + [(terminal.x, terminal.y)])
    out = []
    n = int(line.length // (TILE * 2)) + 1
    for k in range(n + 1):
        p = line.interpolate(k / n, normalized=True)
        t = tile_of(p.x, p.y)
        if 0 <= t[0] < w and 0 <= t[1] < h and (not out or out[-1] != t):
            out.append(t)
    return out


def distance(T, pred):
    mask = np.vectorize(pred, otypes=[bool])(T)
    if not mask.any():
        return np.full(T.shape, 1e9)
    return ndimage.distance_transform_edt(~mask) * TILE


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
