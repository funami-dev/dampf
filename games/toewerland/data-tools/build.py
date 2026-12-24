"""Baut das Kachelraster der Insel Juist für Töwerland aus den Overture/OSM-Daten.

Aufruf: python3 -I build.py <ordner mit parquet-dateien> <ausgabeordner>

Ergebnis (Spec Töwerland, Abschnitt „Karte“):
- insel.bin: je Kachel 1 Byte Geländeart, 2 Byte Höhe in cm über NHN (Int16, little endian),
  1 Byte Merkmale (Bit 0 = Ruhezone, Bit 1 = Hafenbecken). Reihenfolge: erst alle Geländearten,
  dann alle Höhen, dann alle Merkmale; Kacheln zeilenweise (y außen, x innen).
- insel.json: Größe, Ausrichtung, Orte, Quellenangabe.

Höhen sind GESCHÄTZT aus den Flächen (Priele tief, Watt flach ansteigend, Strand, Dünen), bis
offene Tiefendaten gefunden sind (Spec: Offene Punkte).
"""
import json
import math
import os
import sys

import numpy as np
import pyarrow.parquet as pq
import shapely
from scipy import ndimage
from pyproj import Transformer
from shapely import wkb

TILE = 15.0  # Meter je Kachel
NORTH_MARGIN = 600.0  # offene See nördlich des Strandes
SOUTH_MARGIN = 1500.0  # Watt südlich der Insel
END_MARGIN = 300.0  # an den Inselenden

# Geländearten (müssen zu src/logic/terrain.ts passen)
SEE, PRIEL, WATT, STRAND, DUENE, SALZWIESE, WIESE, GEBUESCH, SUESSWASSER = range(9)
RUHEZONE, HAFEN = 1, 2

to_m = Transformer.from_crs(4326, 25832, always_xy=True).transform
to_ll = Transformer.from_crs(25832, 4326, always_xy=True).transform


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
    buildings = load(src, "building")
    places = load(src, "place")

    island = next(r["geom"] for r in land if r["class"] == "island" and r["name"] == "Juist")

    # Ausrichtung: Hauptachse der Insel (West → Ost), Mittelpunkt = Schwerpunkt
    rect = island.minimum_rotated_rectangle
    pts = list(rect.exterior.coords)[:4]
    edges = [(pts[i], pts[(i + 1) % 4]) for i in range(4)]
    a, b = max(edges, key=lambda e: math.dist(e[0], e[1]))
    angle = math.atan2(b[1] - a[1], b[0] - a[0])
    if math.cos(angle) < 0:
        angle += math.pi
    cx, cy = island.centroid.x, island.centroid.y
    ca, sa = math.cos(angle), math.sin(angle)

    def to_grid(x, y):
        """Meter (UTM) → Gitterkoordinaten u (entlang, nach Osten), v (quer, nach Süden)."""
        dx, dy = x - cx, y - cy
        return dx * ca + dy * sa, -(-dx * sa + dy * ca)

    coords = np.array(island.exterior.coords)
    u, v = to_grid(coords[:, 0], coords[:, 1])
    u0, u1 = u.min() - END_MARGIN, u.max() + END_MARGIN
    v0, v1 = v.min() - NORTH_MARGIN, v.max() + SOUTH_MARGIN
    w = int(math.ceil((u1 - u0) / TILE))
    h = int(math.ceil((v1 - v0) / TILE))

    # Kachelmitten in Meter (UTM)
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

    def near(geom, dist):
        return inside(geom.buffer(dist)) if not geom.is_empty else np.zeros(X.shape, bool)

    def lclass(rows, pred):
        return union([r["geom"] for r in rows if pred(r) and r["geom"].geom_type != "Point"])

    terrain = np.full(X.shape, SEE, np.uint8)
    # Süden der Insel ist Wattenmeer: Wasser dort ist Priel, sonst offene See
    south = vv.ravel() > np.interp(uu.ravel(), *south_line(island, to_grid))
    tidal = lclass(land, lambda r: r["tags"].get("wetland") == "tidalflat")
    terrain[south] = PRIEL
    terrain[inside(tidal) & south] = WATT

    channels = union(
        [r["geom"].buffer(45) for r in water if r["class"] == "fairway"]
        + [r["geom"].buffer(20) for r in water if r["class"] == "tidal_channel"]
    )
    is_channel = inside(channels) & south
    terrain[is_channel] = PRIEL
    harbor = lclass(water, lambda r: r["class"] == "ocean" and r["geom"].area < 50000)
    is_harbor = near(harbor, 8)
    terrain[is_harbor] = PRIEL

    on_island = inside(island)
    terrain[on_island] = DUENE
    village = union(
        [r["geom"] for r in land_use if r["subtype"] in ("residential", "developed", "park",
                                                         "managed", "recreation", "education",
                                                         "cemetery", "horticulture",
                                                         "construction", "pedestrian")]
        + [r["geom"].buffer(40) for r in buildings]
    )
    rules = [
        (lambda r: r["subtype"] == "shrub" or r["class"] in ("wood", "forest", "tree"), GEBUESCH),
        (lambda r: r["subtype"] == "grass" or r["class"] in ("meadow",), WIESE),
        (lambda r: r["tags"].get("wetland") in ("saltmarsh", "marsh", "reedbed"), SALZWIESE),
        (lambda r: r["class"] in ("sand", "dune", "heath"), DUENE),
    ]
    for pred, code in rules:
        terrain[on_island & inside(lclass(land, pred))] = code
    terrain[on_island & inside(lclass(land_use, lambda r: r["subtype"] == "agriculture"))] = WIESE
    # Heller (Salzwiesen) liegen teils außerhalb des Inselumrisses
    marsh = lclass(land, lambda r: r["tags"].get("wetland") in ("saltmarsh", "marsh", "reedbed"))
    terrain[inside(marsh) & ~is_channel & ~is_harbor] = SALZWIESE
    terrain[on_island & inside(village)] = WIESE
    beach = lclass(land, lambda r: r["class"] == "beach")
    terrain[inside(beach) & ~south] = STRAND
    terrain[on_island & inside(beach)] = STRAND
    fresh = lclass(water, lambda r: r["class"] in ("water", "pond", "reservoir")
                   and r["geom"].area > 1000)
    terrain[on_island & inside(fresh)] = SUESSWASSER

    # Merkmale
    flags = np.zeros(X.shape, np.uint8)
    ruhe = lclass(land_use, lambda r: r["subtype"] == "protected"
                  and str(r["tags"].get("protect_class")) == "1"
                  and (r["name"] or "").startswith("Ruhezone"))
    flags[inside(ruhe)] |= RUHEZONE
    flags[is_harbor] |= HAFEN

    # Höhen (cm über NHN), geschätzt
    T = terrain.reshape(h, w)
    height = np.zeros((h, w), np.float64)
    dist_water = distance(T, lambda t: t in (SEE, PRIEL))
    dist_channel = distance(T, lambda t: t == PRIEL)
    dist_land = distance(T, lambda t: t not in (SEE, PRIEL, WATT))
    dist_beach = distance(T, lambda t: t in (SEE, PRIEL, WATT, STRAND))
    rng = np.random.default_rng(7)
    noise = smooth(rng.standard_normal((h, w)), 3)
    for code in range(9):
        m = T == code
        if code == SEE:
            height[m] = -150 - np.minimum(dist_land[m], 600) / 600 * 450
        elif code == PRIEL:
            height[m] = -180 - np.minimum(dist_channel_edge(T)[m], 60) / 60 * 170
        elif code == WATT:
            d = np.minimum(dist_channel[m], 500) / 500
            near_land = np.clip(1 - dist_land[m] / 300, 0, 1)
            height[m] = -110 + d * 120 + near_land * 60 + noise[m] * 15
        elif code == STRAND:
            height[m] = 20 + np.minimum(dist_water[m], 120) / 120 * 230
        elif code == DUENE:
            height[m] = 450 + np.minimum(dist_beach[m], 150) / 150 * 600 + noise[m] * 250
        elif code == SALZWIESE:
            height[m] = 150 + noise[m] * 10
        elif code == SUESSWASSER:
            height[m] = 180
        else:
            height[m] = 320 + noise[m] * 40
    hb = flags.reshape(h, w) & HAFEN > 0
    height[hb] = -160

    os.makedirs(out, exist_ok=True)
    with open(os.path.join(out, "insel.bin"), "wb") as f:
        f.write(terrain.tobytes())
        f.write(np.clip(np.round(height), -32000, 32000).astype("<i2").tobytes())
        f.write(flags.tobytes())

    def tile_of(x, y):
        uu_, vv_ = to_grid(x, y)
        return [int((uu_ - u0) // TILE), int((vv_ - v0) // TILE)]

    harbor_c = harbor.centroid
    pois = {"hafen": tile_of(harbor_c.x, harbor_c.y)}
    labels = []
    wanted = {"Juist", "Loog", "Bill", "Hammersee", "Kalfamer", "Ostdorf", "Westdorf",
              "Domäne Bill", "Billriff", "Haakdünen", "Juister Watt", "Hafen Juist"}
    for r in places + land + water:
        g = r["geom"]
        if r["name"] in wanted and not g.is_empty:
            p = g if g.geom_type == "Point" else g.representative_point()
            t = tile_of(p.x, p.y)
            if 0 <= t[0] < w and 0 <= t[1] < h and r["name"] not in [l["name"] for l in labels]:
                labels.append({"name": r["name"], "tile": t})
    ort = next((l for l in labels if l["name"] == "Juist"), None)
    if ort:
        pois["ort"] = ort["tile"]
    lon, lat = to_ll(cx, cy)
    meta = {
        "w": w,
        "h": h,
        "tile": TILE,
        "angleDeg": round(math.degrees(angle), 3),
        "center": [round(lon, 6), round(lat, 6)],
        "terrain": ["See", "Priel", "Watt", "Strand", "Düne", "Salzwiese", "Wiese", "Gebüsch",
                    "Süßwasser"],
        "heights": "geschätzt aus OSM-Flächen",
        "attribution": "© OpenStreetMap-Mitwirkende (ODbL), über Overture Maps",
        "pois": pois,
        "labels": sorted(labels, key=lambda l: l["tile"][0]),
    }
    with open(os.path.join(out, "insel.json"), "w", encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=2)
    counts = {meta["terrain"][i]: int((terrain == i).sum()) for i in range(9)}
    print(w, h, counts, "Ruhezone:", int((flags & RUHEZONE > 0).sum()), "Hafen:", int(hb.sum()))
    print(meta["pois"], [l["name"] for l in labels])


def south_line(island, to_grid):
    """Südkante der Insel als Linie v(u): Wasser südlich davon gehört zum Wattenmeer."""
    c = np.array(island.exterior.coords)
    u, v = to_grid(c[:, 0], c[:, 1])
    bins = np.linspace(u.min(), u.max(), 200)
    idx = np.digitize(u, bins)
    us, vs = [], []
    for i in range(1, len(bins)):
        sel = idx == i
        if sel.any():
            us.append(u[sel].mean())
            vs.append(v[sel].min() * 0.5 + v[sel].max() * 0.5)
    return np.array(us), np.array(vs)


def distance(T, pred):
    """Abstand in Metern zur nächsten Kachel, auf die pred zutrifft."""
    mask = np.vectorize(pred, otypes=[bool])(T)
    if not mask.any():
        return np.full(T.shape, 1e9)
    return ndimage.distance_transform_edt(~mask) * TILE


_edge_cache = {}


def dist_channel_edge(T):
    key = id(T)
    if key not in _edge_cache:
        _edge_cache[key] = distance(T, lambda t: t not in (SEE, PRIEL))
    return _edge_cache[key]


def smooth(a, r):
    k = np.ones(2 * r + 1) / (2 * r + 1)
    a = np.apply_along_axis(lambda m: np.convolve(m, k, mode="same"), 0, a)
    a = np.apply_along_axis(lambda m: np.convolve(m, k, mode="same"), 1, a)
    return a / (a.std() or 1)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
