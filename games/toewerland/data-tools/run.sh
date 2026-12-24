#!/bin/bash
# Inselkarte für Töwerland neu bauen (nur bei Datenupdates nötig).
# Braucht Python 3 mit: pip install pyarrow shapely pyproj scipy numpy
# Netz: der öffentliche Overture-Maps-Bucket auf S3 (OSM-Daten, ODbL).
# Aufruf: bash games/toewerland/data-tools/run.sh <arbeitsordner>
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
WORK="${1:?Arbeitsordner angeben}"
python3 -I "$HERE/overture.py" "$WORK/ov"
python3 -I "$HERE/build.py" "$WORK/ov" "$HERE/../public/data"
npx prettier --write "$HERE/../public/data/insel.json" >/dev/null
