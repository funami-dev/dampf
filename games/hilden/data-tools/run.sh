#!/bin/bash
# Daten für „Mein Hilden“ neu bauen (nur bei Datenupdates nötig).
# Braucht Python 3 mit: pip install pyarrow shapely pyproj mapbox-earcut
# Netz: opengeodata.nrw.de (LoD2) und der öffentliche Overture-Maps-Bucket auf S3.
# Aufruf: bash games/hilden/data-tools/run.sh <arbeitsordner>
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
WORK="${1:?Arbeitsordner angeben}"
OUT="$HERE/../public/data"
mkdir -p "$WORK/lod2" "$WORK/gml"
python3 -I "$HERE/overture.py" "$WORK/ov"
# LoD2-Kacheln (1 km) rund um Hilden: Ost 351–359, Nord 5666–5674; leere werden übersprungen.
for e in $(seq 351 359); do
  for n in $(seq 5666 5674); do
    f="LoD2_32_${e}_${n}_1_NW"
    [ -s "$WORK/lod2/$f.json" ] && continue
    url="https://www.opengeodata.nrw.de/produkte/geobasis/3dg/lod2_gml/lod2_gml/$f.gml"
    if curl -fsS -A "dampf-map-builder/1.0" -o "$WORK/gml/$f.gml" "$url"; then
      python3 -I "$HERE/lod2.py" "$WORK/gml/$f.gml" "$WORK/lod2/$f.json"
      rm -f "$WORK/gml/$f.gml"
    fi
  done
done
python3 -I "$HERE/build.py" "$WORK" "$OUT"
npx prettier --write "$OUT/index.json" >/dev/null
