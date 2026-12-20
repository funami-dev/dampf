"""Fahrplan des Ortsbusses O3 für „Mein Hilden“ (Spec specs/games/hilden.md, Version 2.3).

Eingabe: der freie Nahverkehrs-Fahrplan von gtfs.de (Daten DELFI e.V.), als ZIP-Datei
  https://download.gtfs.de/germany/nv_free/latest.zip
Ausgabe: public/data/o3.json

Aufruf:
  python3 -I o3.py <latest.zip> <o3.json> [<work>]
Mit <work> (Arbeitsordner von build.py, mit ov/segment.parquet) werden die Linienwege zwischen
zwei Haltestellen über das Straßennetz gesucht. Ohne <work> (z. B. im monatlichen GitHub-Ablauf)
werden die Wege aus der vorhandenen o3.json übernommen; neue Haltestellen-Paare bekommen eine
gerade Linie und eine Warnung.

Koordinaten: Meter in UTM32 relativ zum Mittelpunkt (CX, CY) wie in build.py.
"""
import csv
import heapq
import io
import json
import math
import os
import sys
import zipfile

from pyproj import Transformer

CX, CY = 355500.0, 5670500.0
LINE = "O3"
AGENCY = "Rheinbahn"
T = Transformer.from_crs(4326, 25832, always_xy=True)
NO_BUS = {"footway", "path", "cycleway", "track", "bridleway", "steps", "pedestrian"}


def table(z, name):
    with z.open(name) as f:
        yield from csv.DictReader(io.TextIOWrapper(f, encoding="utf-8-sig"))


def sec(t):
    h, m, s = (int(v) for v in t.split(":"))
    return h * 3600 + m * 60 + s


def stop_key(name, x, y):
    return f"{name}@{round(x / 5) * 5},{round(y / 5) * 5}"


# ---------------------------------------------------------------- Linienwege
class Roads:
    """Straßennetz als Graph (Punkte alle ≤ 10 m), kürzester Weg mit A*."""

    def __init__(self, work):
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        import build  # noqa: E402 (eigener Code im selben Ordner)
        import shapely

        self.adj = {}
        self.pts = []
        idx = {}

        def node(x, y):
            k = (round(x, 1), round(y, 1))
            if k not in idx:
                idx[k] = len(self.pts)
                self.pts.append(k)
                self.adj[idx[k]] = []
            return idx[k]

        for line, cls in build.road_lines(work):
            if cls in NO_BUS:
                continue
            c = list(shapely.segmentize(line, 10).coords)
            for a, b in zip(c, c[1:]):
                i, j = node(a[0] - CX, a[1] - CY), node(b[0] - CX, b[1] - CY)
                d = math.dist(a[:2], b[:2])
                self.adj[i].append((j, d))
                self.adj[j].append((i, d))
        # Raster für die Suche nach dem nächsten Punkt
        self.grid = {}
        for k, (x, y) in enumerate(self.pts):
            self.grid.setdefault((int(x // 50), int(y // 50)), []).append(k)

    def nearest(self, x, y):
        best, bd = None, 1e9
        gx, gy = int(x // 50), int(y // 50)
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                for k in self.grid.get((gx + dx, gy + dy), []):
                    d = math.dist((x, y), self.pts[k])
                    if d < bd:
                        best, bd = k, d
        return best, bd

    def route(self, a, b):
        (s, ds), (t, dt) = self.nearest(*a), self.nearest(*b)
        if s is None or t is None or ds > 40 or dt > 40:
            return None
        tx, ty = self.pts[t]
        h = lambda k: math.dist(self.pts[k], (tx, ty))  # noqa: E731
        dist = {s: 0.0}
        prev = {}
        q = [(h(s), s)]
        while q:
            _, k = heapq.heappop(q)
            if k == t:
                break
            for j, d in self.adj[k]:
                nd = dist[k] + d
                if nd < dist.get(j, 1e18):
                    dist[j] = nd
                    prev[j] = k
                    heapq.heappush(q, (nd + h(j), j))
        if t not in dist:
            return None
        path = [t]
        while path[-1] != s:
            path.append(prev[path[-1]])
        path.reverse()
        line = [list(a)] + [list(self.pts[k]) for k in path] + [list(b)]
        # Umweg-Schutz: viel länger als die Luftlinie → lieber gerade
        L = sum(math.dist(p, q) for p, q in zip(line, line[1:]))
        if L > 4 * math.dist(a, b) + 300:
            return None
        return line


def simplify(line, tol=0.5):
    """Douglas-Peucker ohne Abhängigkeiten."""
    if len(line) < 3:
        return line
    a, b = line[0], line[-1]
    dx, dy = b[0] - a[0], b[1] - a[1]
    L = math.hypot(dx, dy) or 1e-9
    far, fi = -1, 0
    for i in range(1, len(line) - 1):
        p = line[i]
        d = abs(dy * (p[0] - a[0]) - dx * (p[1] - a[1])) / L
        if d > far:
            far, fi = d, i
    if far <= tol:
        return [a, b]
    return simplify(line[: fi + 1], tol)[:-1] + simplify(line[fi:], tol)


# ---------------------------------------------------------------- Fahrplan
def main(zpath, out, work=None):
    z = zipfile.ZipFile(zpath)
    agencies = {r["agency_id"] for r in table(z, "agency.txt") if AGENCY in r["agency_name"]}
    routes = {
        r["route_id"]
        for r in table(z, "routes.txt")
        if r["route_short_name"] == LINE and r["agency_id"] in agencies
    }
    if not routes:
        sys.exit("Linie O3 nicht im Fahrplan gefunden")
    trips = {r["trip_id"]: r for r in table(z, "trips.txt") if r["route_id"] in routes}
    services = {t["service_id"] for t in trips.values()}
    times = {}
    for r in table(z, "stop_times.txt"):
        if r["trip_id"] in trips:
            times.setdefault(r["trip_id"], []).append(r)
    stop_ids = {r["stop_id"] for rs in times.values() for r in rs}
    stops_raw = {r["stop_id"]: r for r in table(z, "stops.txt") if r["stop_id"] in stop_ids}

    # Haltestellen (gleicher Name und Ort → eine)
    stops, stop_index, sid_to = [], {}, {}
    for sid, r in stops_raw.items():
        x, y = T.transform(float(r["stop_lon"]), float(r["stop_lat"]))
        name = r["stop_name"].removeprefix("Hilden ").strip() or r["stop_name"]
        key = stop_key(name, x - CX, y - CY)
        if key not in stop_index:
            stop_index[key] = len(stops)
            stops.append([name, round(x - CX, 1), round(y - CY, 1)])
        sid_to[sid] = stop_index[key]

    # Verkehrstage
    svc = {}
    for r in table(z, "calendar.txt"):
        if r["service_id"] in services:
            days = "".join(
                r[d]
                for d in (
                    "monday",
                    "tuesday",
                    "wednesday",
                    "thursday",
                    "friday",
                    "saturday",
                    "sunday",
                )
            )
            svc[r["service_id"]] = {
                "days": days,
                "from": r["start_date"],
                "to": r["end_date"],
                "add": [],
                "remove": [],
            }
    for r in table(z, "calendar_dates.txt"):
        if r["service_id"] in services:
            s = svc.setdefault(
                r["service_id"],
                {"days": "0000000", "from": r["date"], "to": r["date"], "add": [], "remove": []},
            )
            (s["add"] if r["exception_type"] == "1" else s["remove"]).append(r["date"])
    svc_ids = sorted(svc)
    svc_index = {s: i for i, s in enumerate(svc_ids)}

    # Muster (Haltestellenfolge) und Zeiten
    patterns, pat_index, timings, tim_index, out_trips = [], {}, [], {}, []
    for tid, rs in times.items():
        if trips[tid]["service_id"] not in svc_index:
            continue
        rs.sort(key=lambda r: int(r["stop_sequence"]))
        seq = []
        for r in rs:
            i = sid_to[r["stop_id"]]
            if seq and seq[-1] == i:
                continue
            seq.append(i)
        seq = tuple(seq)
        if len(seq) < 2:
            continue
        if seq not in pat_index:
            pat_index[seq] = len(patterns)
            patterns.append(seq)
        start = sec(rs[0]["departure_time"])
        tim, last = [], None
        for r in rs:
            i = sid_to[r["stop_id"]]
            a, d = sec(r["arrival_time"]) - start, sec(r["departure_time"]) - start
            if last == i:
                tim[-1] = d  # doppelte Haltestelle: Abfahrt der zweiten
                continue
            tim += [a, d]
            last = i
        tim = tuple(tim)
        if tim not in tim_index:
            tim_index[tim] = len(timings)
            timings.append(tim)
        out_trips.append(
            [pat_index[seq], svc_index[trips[tid]["service_id"]], start, tim_index[tim]]
        )
    out_trips.sort(key=lambda t: (t[1], t[2]))

    # Linienwege je Haltestellen-Paar
    old = {}
    if os.path.exists(out):
        try:
            old = json.load(open(out)).get("legs", {})
        except ValueError:
            old = {}
    roads = Roads(work) if work else None
    legs, warn = {}, []
    for seq in patterns:
        for a, b in zip(seq, seq[1:]):
            ka = stop_key(*stops[a])
            kb = stop_key(*stops[b])
            k = f"{ka}>{kb}"
            if k in legs:
                continue
            pa, pb = stops[a][1:], stops[b][1:]
            line = roads.route(pa, pb) if roads else None
            if line is None and k in old:
                line = old[k]
            if line is None:
                warn.append(f"{stops[a][0]} → {stops[b][0]}: gerade Linie")
                line = [pa, pb]
            legs[k] = [[round(p[0], 1), round(p[1], 1)] for p in simplify(line)]

    res = {
        "line": LINE,
        "attribution": "Fahrplan: DELFI e.V. / gtfs.de (CC BY 4.0)",
        "valid": [min(s["from"] for s in svc.values()), max(s["to"] for s in svc.values())],
        "stops": stops,
        "patterns": [
            {
                "stops": list(seq),
                "head": stops[seq[-1]][0],
                "legs": [f"{stop_key(*stops[a])}>{stop_key(*stops[b])}" for a, b in zip(seq, seq[1:])],
            }
            for seq in patterns
        ],
        "services": [svc[s] for s in svc_ids],
        "timings": [list(t) for t in timings],
        "trips": out_trips,
        "legs": legs,
    }
    with open(out, "w") as f:
        json.dump(res, f, ensure_ascii=False, separators=(",", ":"))
    print(
        f"O3: {len(stops)} Haltestellen, {len(patterns)} Muster, {len(out_trips)} Fahrten, "
        f"gültig {res['valid'][0]}–{res['valid'][1]}, {os.path.getsize(out) / 1e3:.0f} kB"
    )
    for w in warn:
        print("Warnung:", w)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else None)
