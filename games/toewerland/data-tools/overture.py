"""Lädt die OpenStreetMap-basierten Ebenen von Overture Maps (öffentlicher S3-Bucket) für Juist
mit Watt und Küstensee bzw. für Norddeich.
Aufruf: python3 -I overture.py <zielordner> [release] [juist|norddeich]

Overture enthält dieselben OSM-Daten (Lizenz ODbL, „© OpenStreetMap-Mitwirkende“), lässt sich aber
nach Ausschnitt filtern. Übernommen aus games/hilden/data-tools/overture.py.
"""
import os
import sys
import time

import pyarrow.compute as pc
import pyarrow.dataset as ds
import pyarrow.fs as pf
import pyarrow.parquet as pq

BOXES = {
    # Juist mit Watt und Küstensee
    "juist": (6.83, 7.13, 53.63, 53.72),
    # Norddeich: Fährhafen, Ort und Flugplatz Norddeich (Version 0.19)
    "norddeich": (7.12, 7.22, 53.60, 53.66),
}
TYPES = [
    "base/type=land",
    "base/type=land_use",
    "base/type=water",
    "base/type=infrastructure",
    "transportation/type=segment",
    "buildings/type=building",
    "places/type=place",
]


def main(out: str, release: str, box: str = "juist") -> None:
    W, E, S, N = BOXES[box]
    os.makedirs(out, exist_ok=True)
    kw = {"anonymous": True, "region": "us-west-2"}
    if os.environ.get("HTTPS_PROXY"):
        kw["proxy_options"] = os.environ["HTTPS_PROXY"]
    s3 = pf.S3FileSystem(**kw)
    root = f"overturemaps-us-west-2/release/{release}/theme="
    for t in TYPES:
        t0 = time.time()
        d = ds.dataset(root + t + "/", filesystem=s3, format="parquet")
        f = (
            (pc.field("bbox", "xmax") >= W)
            & (pc.field("bbox", "xmin") <= E)
            & (pc.field("bbox", "ymax") >= S)
            & (pc.field("bbox", "ymin") <= N)
        )
        tb = d.to_table(filter=f)
        name = t.split("/type=")[1]
        pq.write_table(tb, os.path.join(out, name + ".parquet"))
        print(t, tb.num_rows, f"{time.time() - t0:.0f}s", flush=True)


if __name__ == "__main__":
    main(
        sys.argv[1],
        sys.argv[2] if len(sys.argv) > 2 else "2026-12-16.0",
        sys.argv[3] if len(sys.argv) > 3 else "juist",
    )
