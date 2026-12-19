"""Liest eine LoD2-CityGML-Kachel (Geobasis NRW) und gibt pro Gebäude(teil) nur
Dachflächen, Bodenhöhe, Dachtyp und Gemeindeschlüssel aus. Adressen werden
nicht gelesen. Aufruf: python3 -I lod2.py <in.gml> <out.json>"""
import json
import sys
import xml.etree.ElementTree as ET

NS = {
    "bldg": "http://www.opengis.net/citygml/building/1.0",
    "gml": "http://www.opengis.net/gml",
    "gen": "http://www.opengis.net/citygml/generics/1.0",
}
B = "{%s}" % NS["bldg"]
G = "{%s}" % NS["gml"]


def rings(el):
    out = []
    for poly in el.iter(G + "Polygon"):
        ext = poly.find("gml:exterior//gml:posList", NS)
        if ext is None:
            continue
        v = [float(x) for x in ext.text.split()]
        pts = [(round(v[i], 2), round(v[i + 1], 2), round(v[i + 2], 2)) for i in range(0, len(v), 3)]
        if len(pts) > 1 and pts[0] == pts[-1]:
            pts = pts[:-1]
        if len(pts) >= 3:
            out.append(pts)
    return out


def part(el, gem, func):
    roofs, ground = [], None
    for bb in el.findall("bldg:boundedBy", NS):
        for surf in bb:
            tag = surf.tag[len(B):]
            if tag == "RoofSurface":
                roofs += rings(surf)
            elif tag == "GroundSurface":
                for r in rings(surf):
                    z = min(p[2] for p in r)
                    ground = z if ground is None else min(ground, z)
            elif tag == "WallSurface" and ground is None:
                pass
    if not roofs:
        return None
    if ground is None:
        ground = min(p[2] for r in roofs for p in r)
    rt = el.findtext("bldg:roofType", default="", namespaces=NS)
    h = el.findtext("bldg:measuredHeight", default="0", namespaces=NS)
    return {"g": ground, "rt": rt, "h": float(h or 0), "gem": gem, "fn": func, "roofs": roofs}


def main(src, dst):
    out = []
    for _, el in ET.iterparse(src, events=("end",)):
        if el.tag != B + "Building":
            continue
        gem = ""
        for a in el.findall("gen:stringAttribute", NS):
            if a.get("name") == "Gemeindeschluessel":
                gem = a.findtext("gen:value", default="", namespaces=NS)
        func = el.findtext("bldg:function", default="", namespaces=NS)
        p = part(el, gem, func)
        if p:
            out.append(p)
        for bp in el.iter(B + "BuildingPart"):
            q = part(bp, gem, func)
            if q:
                if not q["rt"]:
                    q["rt"] = el.findtext("bldg:roofType", default="", namespaces=NS)
                out.append(q)
        el.clear()
    with open(dst, "w") as f:
        json.dump(out, f, separators=(",", ":"))
    print(src, len(out), "Gebäudeteile")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
