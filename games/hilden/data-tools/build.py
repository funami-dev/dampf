"""Baut die Kacheln für „Mein Hilden“ (Spec specs/games/hilden.md).

Eingaben (Arbeitsordner):
  <work>/ov/*.parquet   – Overture/OSM-Ebenen (overture.py)
  <work>/lod2/*.json    – LoD2-Gebäude je km-Kachel (lod2.py)
Ausgabe: public/data/index.json und t_<i>_<j>.bin
index.json "stops": [x, y, Name, Häuschen-x, -y, Blickrichtung° (zur Straße, mathematisch) oder null]

Aufruf: python3 -I build.py <work> <ausgabeordner>

Koordinaten: Meter in UTM32 relativ zum Mittelpunkt (CX, CY); x = Ost, y = Nord.
Kachelformat (Little Endian), siehe src/logic/tile.ts:
  "HLT2"
  u16 Gebäudezahl, u16 davon „groß“ (stehen vorne; ferne Kacheln zeigen nur diese)
  je Gebäude: u8 Art, u8 Höhe in m, u16 Punktzahl, Punkte als int16 x,y,z (dm; x,y relativ zur
    Kachel-Südwestecke, z relativ zum Boden des Gebäudes), u8 Dachflächen,
    je Fläche: u8 Ringe, je Ring: u16 n, n × u16 Punktindex
  u8 Bodenebenen; je Ebene: u8 Klasse, u16 Punkte, int16 x,y (dm), u32 Indexzahl, u16 Indizes
  u32 Bäume; je Baum int16 x,y (dm), u8 Größe (dm/4)
  u32 Laternen; je Laterne int16 x,y (dm)
  u32 Kleinkram; je Stück int16 x,y (dm), u8 Art (1 Bank, 2 Poller, 3 Mülleimer, 4 Brunnen),
    u8 Winkel (0–255 = 0–360°)
Bodenklasse 13 = Gehweg (12 cm hoch), 14 = Fahrbahnmarkierung.
Es werden keine Adressen gelesen oder geschrieben.
"""
import glob
import json
import math
import os
import random
import re
import struct
import sys

import mapbox_earcut as earcut
import numpy as np
import pyarrow.parquet as pq
import shapely
import shapely.wkb as wkb
from pyproj import Transformer
from shapely.geometry import LineString, MultiLineString, Point, Polygon, box
from shapely.ops import linemerge, unary_union

CX, CY = 355500.0, 5670500.0
TILE = 500.0
GX0, GY0 = 352000.0, 5667000.0
COLS, ROWS = 16, 14
MARGIN = 250.0
HILDEN_GEM = "05158016"

T = Transformer.from_crs(4326, 25832, always_xy=True)


def to_utm(g):
    return shapely.transform(g, lambda a: np.column_stack(T.transform(a[:, 0], a[:, 1])))


def ll(lon, lat):
    x, y = T.transform(lon, lat)
    return x, y


def rows(work, name):
    return pq.read_table(os.path.join(work, "ov", name + ".parquet")).to_pylist()


def pname(r):
    return ((r.get("names") or {}).get("primary") or "").strip()


# ---------------------------------------------------------------- Grenze
def boundary(work):
    for r in rows(work, "division_area"):
        if pname(r) == "Hilden" and r["subtype"] == "locality":
            return to_utm(wkb.loads(r["geometry"]))
    raise SystemExit("Stadtgrenze Hilden fehlt")


# ---------------------------------------------------------------- Bodenklassen
GRASS, FOREST, FARM, WATER, PAVE, ROAD, MAJOR, PATH, RAIL, GREY, PITCH, PARKING = range(1, 13)
SIDEWALK, MARK = 13, 14
SIDEWALK_ROADS = {"primary", "secondary", "tertiary", "residential", "unclassified"}
SIDEWALK_W = 2.5
PROPS = {"bench": 1, "bollard": 2, "waste_basket": 3, "fountain": 4}

LANDUSE = {
    "park": GRASS,
    "recreation": GRASS,
    "managed": GRASS,
    "horticulture": GRASS,
    "protected": GRASS,
    "cemetery": GRASS,
    "agriculture": FARM,
    "pedestrian": PAVE,
    "developed": GREY,
}
ROAD_W = {
    "motorway": (MAJOR, 15),
    "trunk": (MAJOR, 12),
    "primary": (MAJOR, 11),
    "secondary": (MAJOR, 10),
    "tertiary": (ROAD, 8.5),
    "residential": (ROAD, 6.5),
    "unclassified": (ROAD, 6),
    "living_street": (ROAD, 5.5),
    "service": (ROAD, 3.5),
    "unknown": (ROAD, 4),
    "pedestrian": (PAVE, 6),
    "footway": (PATH, 2),
    "path": (PATH, 2),
    "cycleway": (PATH, 2),
    "track": (PATH, 2.5),
    "bridleway": (PATH, 2),
    "steps": (PATH, 2),
}
LABEL_ROADS = {
    "motorway",
    "trunk",
    "primary",
    "secondary",
    "tertiary",
    "residential",
    "unclassified",
    "living_street",
    "pedestrian",
    "service",
}
WATER_W = {"river": 6, "stream": 2, "canal": 2, "ditch": 1, "drain": 1}


def ground(work, region):
    parts = {}

    def add(cls, g):
        if g is None or g.is_empty:
            return
        parts.setdefault(cls, []).append(g)

    for r in rows(work, "land_use"):
        g = to_utm(wkb.loads(r["geometry"]))
        if g.geom_type not in ("Polygon", "MultiPolygon"):
            continue
        c = LANDUSE.get(r["subtype"])
        if r["class"] in ("pitch", "playground", "track"):
            c = PITCH
        if r["subtype"] == "residential":
            c = None
        if r["subtype"] == "education":
            c = None
        if c:
            add(c, g)
    for r in rows(work, "land"):
        g = to_utm(wkb.loads(r["geometry"]))
        if g.geom_type not in ("Polygon", "MultiPolygon"):
            continue
        if r["subtype"] == "forest":
            add(FOREST, g)
        elif r["subtype"] in ("grass", "shrub", "wetland"):
            add(GRASS, g)
    for r in rows(work, "water"):
        g = to_utm(wkb.loads(r["geometry"]))
        if r["subtype"] == "human_made" and r["class"] != "swimming_pool":
            continue
        if g.geom_type in ("Polygon", "MultiPolygon"):
            add(WATER, g)
        elif g.geom_type in ("LineString", "MultiLineString"):
            if (r.get("level") or 0) < 0 or r.get("is_underground"):
                continue
            add(WATER, g.buffer(WATER_W.get(r["subtype"], 1.5) / 2, quad_segs=2))
    for r in rows(work, "infrastructure"):
        if r["class"] in ("parking", "parking_space"):
            g = to_utm(wkb.loads(r["geometry"]))
            if g.geom_type in ("Polygon", "MultiPolygon"):
                add(PARKING, g)
    for r in rows(work, "segment"):
        g = to_utm(wkb.loads(r["geometry"]))
        flags = json.dumps([r.get("road_flags"), r.get("rail_flags"), r.get("level_rules")])
        if "is_tunnel" in flags or '"value": -' in flags:
            continue
        if r["subtype"] == "rail":
            add(RAIL, g.buffer(1.6, cap_style="flat", quad_segs=1))
            continue
        cw = ROAD_W.get(r["class"])
        if cw:
            cls = cw[0]
            if paved_stones(r) and cls in (ROAD, PATH):
                cls = PAVE  # Pflaster
            add(cls, g.buffer(cw[1] / 2, cap_style="round", quad_segs=2))
    out = {}
    for c, gs in parts.items():
        u = unary_union(gs).intersection(region).simplify(0.4)
        out[c] = u
        print("Boden", c, len(gs), f"{u.area / 1e6:.2f} km²")
    return out


def paved_stones(r):
    return any(
        (x or {}).get("value") in ("paving_stones", "sett", "cobblestone")
        for x in (r.get("road_surface") or [])
    )


def is_tunnel(r):
    flags = json.dumps([r.get("road_flags"), r.get("rail_flags"), r.get("level_rules")])
    return "is_tunnel" in flags or '"value": -' in flags


def footprints(blds):
    ps = []
    for b in blds:
        for r in b["roofs"]:
            if len(r) >= 3:
                p = Polygon([(q[0], q[1]) for q in r])
                if not p.is_valid:
                    p = p.buffer(0)
                ps.append(p)
    u = unary_union(ps)
    print("Grundrisse", len(ps))
    return u


def sidewalks(work, region, gnd, foot):
    """Gehwege beidseitig entlang bebauter Straßen (aus der Straßenbreite erzeugt)."""
    outer, inner = [], []
    for r in rows(work, "segment"):
        if r["subtype"] != "road" or r["class"] not in SIDEWALK_ROADS or is_tunnel(r):
            continue
        g = to_utm(wkb.loads(r["geometry"]))
        w = ROAD_W[r["class"]][1]
        outer.append(g.buffer(w / 2 + SIDEWALK_W, cap_style="flat", quad_segs=2))
    sw = unary_union(outer)
    blocked = [gnd.get(c) for c in (ROAD, MAJOR, PAVE, RAIL, WATER) if gnd.get(c) is not None]
    sw = sw.difference(unary_union(blocked + [foot]))
    sw = sw.intersection(foot.buffer(35)).intersection(region).simplify(0.3)
    # kleine Splitter weg
    sw = unary_union([p for p in polys(sw) if p.area > 4])
    print(f"Gehwege {sw.area / 1e6:.2f} km²")
    return sw


def rect(cx, cy, tx, ty, length, width):
    nx, ny = -ty, tx
    hl, hw = length / 2, width / 2
    return Polygon(
        [
            (cx - tx * hl - nx * hw, cy - ty * hl - ny * hw),
            (cx + tx * hl - nx * hw, cy + ty * hl - ny * hw),
            (cx + tx * hl + nx * hw, cy + ty * hl + ny * hw),
            (cx - tx * hl + nx * hw, cy - ty * hl + ny * hw),
        ]
    )


def road_lines(work):
    out = []
    for r in rows(work, "segment"):
        if r["subtype"] != "road" or r["class"] not in ROAD_W or is_tunnel(r):
            continue
        g = to_utm(wkb.loads(r["geometry"]))
        for line in lines_of(g):
            out.append((line, r["class"]))
    return out


def direction(line, p):
    d = line.project(p)
    a = line.interpolate(max(0, d - 2))
    b = line.interpolate(min(line.length, d + 2))
    dx, dy = b.x - a.x, b.y - a.y
    L = math.hypot(dx, dy) or 1
    return dx / L, dy / L


def markings(work, region, roads):
    """Gestrichelte Mittellinien und Überwege (Zebra/Ampel)."""
    marks = []
    for line, cls in roads:
        if cls not in ("primary", "secondary", "tertiary", "trunk"):
            continue
        L = line.length
        d = 2.0
        while d + 3 < L - 2:
            a = line.interpolate(d)
            b = line.interpolate(d + 3)
            seg = LineString([a, b])
            marks.append(seg.buffer(0.1, cap_style="flat"))
            d += 9
    tree = shapely.STRtree([l for l, _ in roads])
    crossings = []
    for r in rows(work, "infrastructure"):
        if r["class"] != "crossing":
            continue
        tags = dict(r.get("source_tags") or [])
        kind = tags.get("crossing")
        mk = tags.get("crossing:markings") or ""
        if "zebra" in (kind, mk) or kind == "marked" or mk in ("yes", "lines"):
            k = "z"
        elif kind == "traffic_signals" or "dashes" in mk:
            k = "d"
        else:
            continue
        p = to_utm(wkb.loads(r["geometry"]))
        if p.geom_type != "Point" or not region.contains(p):
            continue
        i = tree.query_nearest(p, max_distance=4)
        if len(i) == 0:
            continue
        line, cls = roads[int(i[0])]
        if cls in ("footway", "path", "cycleway", "steps", "bridleway", "track"):
            continue
        w = ROAD_W[cls][1]
        q = line.interpolate(line.project(p))
        tx, ty = direction(line, q)
        nx, ny = -ty, tx
        if k == "z":
            s_ = -w / 2 + 0.6
            while s_ <= w / 2 - 0.6:
                marks.append(rect(q.x + nx * s_, q.y + ny * s_, tx, ty, 3.2, 0.5))
                s_ += 1.0
        else:
            for off in (-1.6, 1.6):
                s_ = -w / 2 + 0.4
                while s_ <= w / 2 - 0.4:
                    marks.append(
                        rect(q.x + nx * s_ + tx * off, q.y + ny * s_ + ty * off, tx, ty, 0.5, 0.5)
                    )
                    s_ += 1.0
        crossings.append(
            [round(q.x - CX, 1), round(q.y - CY, 1), round(math.degrees(math.atan2(ty, tx))), k]
        )
    u = unary_union(marks).intersection(region)
    print("Markierungen", len(marks), "Überwege", len(crossings))
    return u, crossings


def props(work, region, roads):
    tree = shapely.STRtree([l for l, _ in roads])
    pr = shapely.prepared.prep(region)
    out = []
    for r in rows(work, "infrastructure"):
        k = PROPS.get(r["class"])
        if not k:
            continue
        g = to_utm(wkb.loads(r["geometry"]))
        if g.geom_type != "Point":
            g = g.centroid
        if not pr.contains(g):
            continue
        ang = 0.0
        if k == 1:
            i = tree.query_nearest(g, max_distance=20)
            if len(i):
                tx, ty = direction(roads[int(i[0])][0], g)
                ang = math.degrees(math.atan2(ty, tx))
        out.append((g.x, g.y, k, ang))
    print("Kleinkram", len(out))
    return out


DRIVE = {"motorway", "trunk", "primary", "secondary", "tertiary", "residential",
         "unclassified", "living_street", "service", "unknown"}


def bus_stops(work, region, roads, gnd, foot):
    """Bushaltestellen (OSM): Lage, Name ohne Ziffern, Wartehäuschen längs der Straße."""
    drv = [(l, c) for l, c in roads if c in DRIVE]
    tree = shapely.STRtree([l for l, _ in drv])
    pr = shapely.prepared.prep(region)
    blocked = shapely.prepared.prep(
        unary_union([gnd[c] for c in (ROAD, MAJOR) if gnd.get(c) is not None] + [foot])
    )
    cand = []
    for r in rows(work, "infrastructure"):
        if r["class"] != "bus_stop":
            continue
        g = to_utm(wkb.loads(r["geometry"]))
        if g.geom_type != "Point":
            g = g.centroid
        if not pr.contains(g):
            continue
        tags = dict(r.get("source_tags") or [])
        name = re.sub(r"\s+", " ", re.sub(r"\d", "", pname(r))).strip()
        if not name:
            continue
        cand.append((g, name, tags.get("shelter") == "yes", tags.get("public_transport")))
    out = []
    for g, name, shelter, pt in cand:
        if pt == "stop_position" and any(
            n == name and q.distance(g) < 40 for q, n, _, t in cand if t != "stop_position"
        ):
            continue
        if any(n == name and abs(x - g.x) < 3 and abs(y - g.y) < 3 for x, y, n, *_ in out):
            continue
        sh = [None, None, None]
        if shelter:
            i = tree.query_nearest(g, max_distance=30)
            if len(i):
                line, cls = drv[int(i[0])]
                q = line.interpolate(line.project(g))
                tx, ty = direction(line, q)
                nx, ny = -ty, tx
                side = 1 if (g.x - q.x) * nx + (g.y - q.y) * ny >= 0 else -1
                nx, ny = nx * side, ny * side
                w = ROAD_W[cls][1]
                d0 = max(q.distance(g), w / 2 + 0.8) + 1.0
                for d in (d0, d0 + 1, d0 + 2, d0 + 3):
                    cx, cy = q.x + nx * d, q.y + ny * d
                    if not blocked.intersects(rect(cx, cy, tx, ty, 3.6, 1.6)):
                        sh = [
                            round(cx - CX, 1),
                            round(cy - CY, 1),
                            round(math.degrees(math.atan2(-ny, -nx))) % 360,
                        ]
                        break
        out.append([round(g.x - CX, 1), round(g.y - CY, 1), name] + sh)
    print("Haltestellen", len(out), "Wartehäuschen", sum(1 for s in out if s[3] is not None))
    return out


def polys(g):
    if g.is_empty:
        return []
    if g.geom_type == "Polygon":
        return [g]
    if hasattr(g, "geoms"):
        return [p for x in g.geoms for p in polys(x)]
    return []


def triangulate(poly, ox, oy):
    rings = [poly.exterior] + list(poly.interiors)
    pts, ends = [], []
    for r in rings:
        c = list(r.coords)[:-1]
        if len(c) < 3:
            continue
        pts += c
        ends.append(len(pts))
    if not ends:
        return None, None
    a = np.array(pts, dtype=np.float64)
    idx = earcut.triangulate_float64(a, np.array(ends, dtype=np.uint32))
    q = np.round((a - [ox, oy]) * 10).astype(np.int16)
    return q, idx.astype(np.uint32)


# ---------------------------------------------------------------- Gebäude
def kind_of(fn, area, height):
    if area < 30 or height < 3.2 or fn.startswith("51") or fn.startswith("53"):
        return 3  # klein: Garage, Carport, Bauwerk
    if fn.startswith("31001_246"):
        return 3
    if fn.startswith("31001_30") or fn.startswith("31001_31") or fn.startswith("31001_32"):
        return 2  # öffentlich (Schule, Kirche, Rathaus …)
    if fn.startswith("31001_2"):
        return 1  # Gewerbe
    return 0  # Wohnen


def buildings(work, region, hilden):
    out = []
    for fp in sorted(glob.glob(os.path.join(work, "lod2", "*.json"))):
        for b in json.load(open(fp)):
            pts = [p for r in b["roofs"] for p in r]
            cx = sum(p[0] for p in pts) / len(pts)
            cy = sum(p[1] for p in pts) / len(pts)
            if not region.contains(Point(cx, cy)):
                continue
            g = b["g"]
            area = 0.0
            for r in b["roofs"]:
                if len(r) >= 3:
                    area += abs(Polygon([(p[0], p[1]) for p in r]).area)
            height = max(p[2] for p in pts) - g
            out.append(
                {
                    "c": (cx, cy),
                    "g": g,
                    "roofs": b["roofs"],
                    "area": area,
                    "h": height,
                    "k": kind_of(b["fn"], area, height),
                    "in": b["gem"] == HILDEN_GEM,
                }
            )
    print("Gebäudeteile", len(out), "davon in Hilden", sum(1 for b in out if b["in"]))
    return out


def roof_rings(roof):
    """Ringe einer Dachfläche: LoD2 liefert nur Außenringe; Innenhöfe kommen als eigene
    Flächen. Ein Ring = eine Fläche."""
    return [roof]


def encode_building(b, ox, oy, w):
    verts, index = [], {}
    polys_out = []
    for roof in b["roofs"]:
        rings = []
        for ring in roof_rings(roof):
            ids = []
            for p in ring:
                q = (
                    int(round((p[0] - ox) * 10)),
                    int(round((p[1] - oy) * 10)),
                    max(0, int(round((p[2] - b["g"]) * 10))),
                )
                if q not in index:
                    index[q] = len(verts)
                    verts.append(q)
                i = index[q]
                if not ids or ids[-1] != i:
                    ids.append(i)
            if len(ids) > 1 and ids[0] == ids[-1]:
                ids.pop()
            if len(ids) >= 3:
                rings.append(ids)
        if rings:
            polys_out.append(rings)
    if not polys_out or len(verts) > 65535 or len(polys_out) > 255:
        return False
    w.append(struct.pack("<BBH", b["k"], min(255, int(round(b["h"]))), len(verts)))
    w.append(np.array(verts, dtype=np.int16).tobytes())
    w.append(struct.pack("<B", len(polys_out)))
    for rings in polys_out:
        w.append(struct.pack("<B", len(rings)))
        for ids in rings:
            w.append(struct.pack("<H", len(ids)))
            w.append(np.array(ids, dtype=np.uint16).tobytes())
    return True


# ---------------------------------------------------------------- Bäume, Laternen
def trees(work, region):
    rnd = random.Random(7)
    out = []
    for r in rows(work, "land"):
        g = to_utm(wkb.loads(r["geometry"]))
        if r["subtype"] == "tree" and g.geom_type == "Point":
            out.append((g.x, g.y, rnd.uniform(5, 9)))
        elif r["subtype"] == "tree" and g.geom_type == "LineString":
            n = max(1, int(g.length / 9))
            for k in range(n + 1):
                p = g.interpolate(k / n, normalized=True)
                out.append((p.x, p.y, rnd.uniform(5, 8)))
        elif r["subtype"] == "forest" and g.geom_type in ("Polygon", "MultiPolygon"):
            g = g.intersection(region)
            if g.is_empty:
                continue
            x0, y0, x1, y1 = g.bounds
            step = 11.0
            prepared = shapely.prepared.prep(g)
            y = y0
            while y < y1:
                x = x0
                while x < x1:
                    px, py = x + rnd.uniform(-4, 4), y + rnd.uniform(-4, 4)
                    if prepared.contains(Point(px, py)):
                        out.append((px, py, rnd.uniform(7, 12)))
                    x += step
                y += step
    pr = shapely.prepared.prep(region)
    out = [t for t in out if pr.contains(Point(t[0], t[1]))]
    print("Bäume", len(out))
    return out


def lamps(work, region):
    pr = shapely.prepared.prep(region)
    out = []
    for r in rows(work, "infrastructure"):
        if r["class"] == "street_lamp":
            g = to_utm(wkb.loads(r["geometry"]))
            if g.geom_type == "Point" and pr.contains(g):
                out.append((g.x, g.y))
    osm = len(out)
    # Zusätzlich Lichtpunkte entlang der Straßen (abwechselnd links/rechts, etwa alle 35 m)
    lit = {"primary", "secondary", "tertiary", "residential", "unclassified", "living_street",
           "pedestrian", "trunk"}
    for r in rows(work, "segment"):
        if r["subtype"] != "road" or r["class"] not in lit:
            continue
        g = to_utm(wkb.loads(r["geometry"]))
        if g.geom_type != "LineString" or g.length < 20:
            continue
        off = ROAD_W[r["class"]][1] / 2 + 1.0
        n = max(1, int(g.length / 35))
        for k in range(n):
            d = (k + 0.5) * g.length / n
            p = g.interpolate(d)
            a = g.interpolate(max(0, d - 2))
            b = g.interpolate(min(g.length, d + 2))
            dx, dy = b.x - a.x, b.y - a.y
            L = math.hypot(dx, dy) or 1
            side = 1 if k % 2 == 0 else -1
            q = Point(p.x - dy / L * off * side, p.y + dx / L * off * side)
            if pr.contains(q):
                out.append((q.x, q.y))
    print("Laternen", osm, "aus OSM, gesamt", len(out))
    return out


# ---------------------------------------------------------------- Beschriftungen
NO_DIGITS = re.compile(r"\d")


def merge(g):
    if g.is_empty or g.geom_type == "LineString":
        return g
    ls = lines_of(g)
    return linemerge(ls) if ls else g


def lines_of(g):
    if g.is_empty:
        return []
    if g.geom_type == "LineString":
        return [g]
    if hasattr(g, "geoms"):
        return [x for p in g.geoms for x in lines_of(p)]
    return []


def street_labels(work, region):
    by = {}
    full = {}
    rank = {}
    order = [
        "motorway",
        "trunk",
        "primary",
        "secondary",
        "tertiary",
        "residential",
        "unclassified",
        "living_street",
        "pedestrian",
        "service",
    ]
    for r in rows(work, "segment"):
        n = pname(r)
        if not n or NO_DIGITS.search(n) or r["subtype"] != "road" or r["class"] not in LABEL_ROADS:
            continue
        g = to_utm(wkb.loads(r["geometry"]))
        full.setdefault(n, []).append(g)
        rank[n] = min(rank.get(n, 99), order.index(r["class"]))
    labels, streets = [], {}
    for n, gs in full.items():
        merged = merge(unary_union(gs))
        inside = merged.intersection(region)
        total = merged.length
        lin = inside.length
        if lin < 30:
            continue
        x0, y0, x1, y1 = inside.bounds
        mid = max(lines_of(merge(inside)), key=lambda l: l.length)
        mp = mid.interpolate(0.5, normalized=True)
        streets[n] = {
            "len": round(total),
            "lenIn": round(lin),
            "bbox": [round(x0 - CX), round(y0 - CY), round(x1 - CX), round(y1 - CY)],
            "mid": [round(mp.x - CX), round(mp.y - CY)],
        }
        for line in lines_of(merge(inside)):
            L = line.length
            if L < 60:
                continue
            ds = [L / 2] if L < 320 else [d for d in np.arange(150, L - 100, 300)]
            for d in ds:
                p = line.interpolate(d)
                a = line.interpolate(max(0, d - 8))
                b = line.interpolate(min(L, d + 8))
                ang = math.degrees(math.atan2(b.y - a.y, b.x - a.x))
                labels.append(
                    {
                        "t": "s",
                        "n": n,
                        "x": round(p.x - CX, 1),
                        "y": round(p.y - CY, 1),
                        "a": round(ang),
                        "p": rank[n],
                    }
                )
    print("Straßen", len(streets), "Straßen-Beschriftungen", len(labels))
    return labels, streets


def area_labels(work, region):
    out = []
    pr = shapely.prepared.prep(region)
    for r in rows(work, "land_use"):
        n = pname(r).split(" - ")[0].strip()
        if not n or NO_DIGITS.search(n) or "Verein" in n:
            continue
        g = to_utm(wkb.loads(r["geometry"]))
        if r["subtype"] == "park" and g.area > 4000:
            t = "p"
        elif r["class"] == "school" and g.area > 2500:
            t = "e"
        else:
            continue
        c = g.representative_point()
        if pr.contains(c):
            out.append({"t": t, "n": n, "x": round(c.x - CX, 1), "y": round(c.y - CY, 1)})
    water = {}
    for r in rows(work, "water"):
        n = pname(r)
        if n and not NO_DIGITS.search(n):
            g = to_utm(wkb.loads(r["geometry"]))
            if g.geom_type in ("LineString", "MultiLineString"):
                water.setdefault(n, []).append(g)
    for n, gs in water.items():
        inside = merge(unary_union(gs)).intersection(region)
        for line in lines_of(merge(inside)):
            if line.length < 250:
                continue
            for d in np.arange(line.length / 2 % 600 + 120, line.length, 600):
                p = line.interpolate(d)
                out.append({"t": "w", "n": n, "x": round(p.x - CX, 1), "y": round(p.y - CY, 1)})
    print("Flächen-Beschriftungen", len(out))
    return out


# Orte zum Hinspringen. Lage aus OSM (Straßen, Gewässer) bzw. fest (lon/lat aus OSM-Kartenansicht).
PLACES = [
    {
        "id": "alter-markt",
        "n": "Alter Markt",
        "ll": (6.93286, 51.16850),
        "h": 160,
    },
    {
        "id": "reformationskirche",
        "n": "Reformationskirche",
        "ll": (6.93255, 51.16826),
        "h": 140,
        "star": True,
        "info": "Die Reformationskirche ist das älteste Gebäude von Hilden – "
        "sie steht schon seit über 800 Jahren am Alten Markt.",
    },
    {"id": "mittelstrasse", "n": "Mittelstraße", "street": "Mittelstraße", "h": 420},
    {"id": "hofstrasse", "n": "Hofstraße", "street": "Hofstraße", "h": 420},
    {
        "id": "bahnhof",
        "n": "Bahnhof Hilden",
        "ll": (6.92246, 51.16715),
        "h": 220,
        "star": True,
        "info": "Am Bahnhof Hilden halten die S-Bahnen – "
        "in einer Viertelstunde bist du in Düsseldorf.",
    },
    {"id": "stadtpark", "n": "Stadtpark", "ll": (6.92928, 51.16640), "h": 300},
    {
        "id": "wilhelm-busch-schule",
        "n": "Wilhelm-Busch-Schule (Zur Verlach)",
        "ll": (6.94695, 51.15366),
        "h": 200,
    },
    {"id": "itter", "n": "Itter", "water": "Itter", "h": 360},
]


def places(work, streets, region):
    out = []
    itter = []
    for r in rows(work, "water"):
        if pname(r) == "Itter":
            g = to_utm(wkb.loads(r["geometry"]))
            if g.geom_type in ("LineString", "MultiLineString"):
                itter.append(g)
    for p in PLACES:
        if "ll" in p:
            x, y = ll(*p["ll"])
        elif "street" in p:
            m = streets[p["street"]]["mid"]
            x, y = m[0] + CX, m[1] + CY
        else:
            inside = merge(unary_union(itter)).intersection(region)
            # Punkt der Itter, der am nächsten an der Innenstadt (Alter Markt) liegt
            c = Point(ll(6.93286, 51.16850))
            q = inside.interpolate(inside.project(c)) if inside.geom_type == "LineString" else None
            if q is None:
                q = shapely.ops.nearest_points(inside, c)[0]
            x, y = q.x, q.y
        if not region.contains(Point(x, y)):
            raise SystemExit("Ort außerhalb: " + p["id"])
        e = {"id": p["id"], "n": p["n"], "x": round(x - CX, 1), "y": round(y - CY, 1), "h": p["h"]}
        if p.get("star"):
            e["star"] = True
            e["info"] = p["info"]
        out.append(e)
    return out


# ---------------------------------------------------------------- Hauptprogramm
def main(work, dst):
    os.makedirs(dst, exist_ok=True)
    for f in glob.glob(os.path.join(dst, "t_*.bin")):
        os.remove(f)
    hilden = boundary(work)
    region = hilden.buffer(MARGIN).simplify(5)
    blds = buildings(work, region, hilden)
    gnd = ground(work, region)
    foot = footprints(blds)
    gnd[SIDEWALK] = sidewalks(work, region, gnd, foot)
    roads = road_lines(work)
    gnd[MARK], crossings = markings(work, region, roads)
    prs = props(work, region, roads)
    stops = bus_stops(work, region, roads, gnd, foot)
    trs = trees(work, region)
    lms = lamps(work, region)
    labels, streets = street_labels(work, region)
    labels += area_labels(work, region)
    pls = places(work, streets, region)

    tiles = []
    total = 0
    count = 0
    for i in range(COLS):
        for j in range(ROWS):
            ox, oy = GX0 + i * TILE, GY0 + j * TILE
            cell = box(ox, oy, ox + TILE, oy + TILE)
            if not region.intersects(cell):
                continue
            inb = [
                b for b in blds if ox <= b["c"][0] < ox + TILE and oy <= b["c"][1] < oy + TILE
            ]
            inb.sort(key=lambda b: -(b["area"] * max(b["h"], 1)))
            big = sum(1 for b in inb if b["area"] >= 150 or b["h"] >= 12)
            w = [b"HLT2"]
            body = []
            n = 0
            nbig = 0
            for k, b in enumerate(inb):
                if encode_building(b, ox, oy, body):
                    n += 1
                    if k < big:
                        nbig += 1
            w.append(struct.pack("<HH", n, nbig))
            w += body
            layers = []
            for c in sorted(gnd):
                g = gnd[c].intersection(cell)
                chunk_v, chunk_i, nv = [], [], 0
                for p in polys(g):
                    if p.area < (0.2 if c == MARK else 1):
                        continue
                    q, idx = triangulate(p, ox, oy)
                    if q is None or len(idx) == 0:
                        continue
                    if nv + len(q) > 65535:
                        layers.append((c, chunk_v, chunk_i))
                        chunk_v, chunk_i, nv = [], [], 0
                    chunk_v.append(q)
                    chunk_i.append(idx + nv)
                    nv += len(q)
                if chunk_v:
                    layers.append((c, chunk_v, chunk_i))
            w.append(struct.pack("<B", len(layers)))
            for c, vs, ids in layers:
                v = np.concatenate(vs)
                ix = np.concatenate(ids).astype(np.uint16)
                w.append(struct.pack("<BH", c, len(v)))
                w.append(v.astype(np.int16).tobytes())
                w.append(struct.pack("<I", len(ix)))
                w.append(ix.tobytes())
            tt = [t for t in trs if ox <= t[0] < ox + TILE and oy <= t[1] < oy + TILE]
            w.append(struct.pack("<I", len(tt)))
            for t in tt:
                w.append(
                    struct.pack(
                        "<hhB",
                        int(round((t[0] - ox) * 10)),
                        int(round((t[1] - oy) * 10)),
                        min(255, int(round(t[2] * 10 / 4))),
                    )
                )
            ll_ = [p for p in lms if ox <= p[0] < ox + TILE and oy <= p[1] < oy + TILE]
            w.append(struct.pack("<I", len(ll_)))
            for p in ll_:
                w.append(
                    struct.pack("<hh", int(round((p[0] - ox) * 10)), int(round((p[1] - oy) * 10)))
                )
            pp = [p for p in prs if ox <= p[0] < ox + TILE and oy <= p[1] < oy + TILE]
            w.append(struct.pack("<I", len(pp)))
            for p in pp:
                w.append(
                    struct.pack(
                        "<hhBB",
                        int(round((p[0] - ox) * 10)),
                        int(round((p[1] - oy) * 10)),
                        p[2],
                        int(round((p[3] % 360) / 360 * 256)) % 256,
                    )
                )
            data = b"".join(w)
            name = f"t_{i}_{j}.bin"
            with open(os.path.join(dst, name), "wb") as f:
                f.write(data)
            tiles.append([i, j, n, len(data)])
            total += len(data)
            count += n

    outline = hilden.simplify(8)
    if outline.geom_type == "MultiPolygon":
        outline = max(outline.geoms, key=lambda p: p.area)
    index = {
        "version": 1,
        "center": [CX, CY],
        "grid": {"x0": GX0 - CX, "y0": GY0 - CY, "size": TILE, "cols": COLS, "rows": ROWS},
        "tiles": tiles,
        "buildings": count,
        "boundary": [[round(x - CX), round(y - CY)] for x, y in outline.exterior.coords],
        "places": pls,
        "streets": streets,
        "labels": labels,
        "crossings": crossings,
        "stops": stops,
        "attribution": "© OpenStreetMap-Mitwirkende · Overture Maps · Geobasis NRW",
    }
    with open(os.path.join(dst, "index.json"), "w") as f:
        json.dump(index, f, ensure_ascii=False, separators=(",", ":"))
    print(
        f"Kacheln {len(tiles)}, Gebäude {count}, Größe {total / 1e6:.2f} MB, "
        f"größte {max(t[3] for t in tiles) / 1e6:.2f} MB, "
        f"index.json {os.path.getsize(os.path.join(dst, 'index.json')) / 1e3:.0f} kB"
    )


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
