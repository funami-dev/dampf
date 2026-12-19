"""Lädt die OpenStreetMap-basierten Ebenen von Overture Maps (öffentlicher S3-Bucket) für den
Ausschnitt rund um Hilden. Aufruf: python3 -I overture.py <zielordner> [release]

Overture enthält dieselben OSM-Straßen, Gewässer, Flächen und Bäume wie OpenStreetMap
(Lizenz ODbL, „© OpenStreetMap-Mitwirkende“), liegt aber als Parquet vor und lässt sich nach
Ausschnitt filtern – der öffentliche Overpass-Server ist dafür oft zu überlastet.
"""
import os
import sys
import time

import pyarrow.compute as pc
import pyarrow.dataset as ds
import pyarrow.fs as pf
import pyarrow.parquet as pq

W, E, S, N = 6.86, 6.99, 51.13, 51.21
TYPES = [
    "divisions/type=division_area",
    "transportation/type=segment",
    "base/type=water",
    "base/type=land_use",
    "base/type=land",
    "base/type=infrastructure",
    "places/type=place",
]


def main(out: str, release: str) -> None:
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
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else "2026-12-16.0")
