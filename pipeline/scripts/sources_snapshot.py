"""Write a snapshot of every image source into docs/sources/ (tracked in git).

The rasters in data/ are git-ignored and the photo manifest changes, so this keeps a
plain-text record of what each frame and photo came from:

- composites.csv  one line per composite GeoTIFF in data/<area>/{landsat,s2,mss,pan,fine,s1}:
                  sensor, season, backend, scene count, platforms (read from the file tags)
- avnir-scenes.csv  every ALOS AVNIR-2 scene on disk (the scene id is the file name)
- satellogic-captures.csv  Satellogic EarthView captures used by the 1 m layer
- photos.csv      every photo in apps/web/public/archive/manifest.json with credit,
                  licence and source page

Run from pipeline/:  uv run python scripts/sources_snapshot.py
"""

from __future__ import annotations

import csv
import json
import re
from collections import defaultdict
from pathlib import Path

import rasterio

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "data"
OUT = ROOT / "docs" / "sources"
MANIFEST = ROOT / "apps" / "web" / "public" / "archive" / "manifest.json"
KINDS = ("landsat", "s2", "mss", "pan", "fine", "s1")
TAGS = (
    "sensor",
    "season",
    "backend",
    "scenes",
    "platforms",
    "resolution_m",
    "valid_fraction",
    "cover",
)


def areas() -> list[Path]:
    return sorted(p for p in DATA.iterdir() if p.is_dir() and not p.name.startswith("_"))


def composites() -> int:
    rows = []
    for area in areas():
        for kind in KINDS:
            for tif in sorted((area / kind).glob("*.tif")):
                m = re.search(r"(\d{4})", tif.stem)
                with rasterio.open(tif) as ds:
                    t = ds.tags()
                rows.append(
                    [area.name, kind, tif.name, m.group(1) if m else ""]
                    + [t.get(k, "") for k in TAGS]
                )
    with open(OUT / "composites.csv", "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["area", "kind", "file", "year", *TAGS])
        w.writerows(rows)
    return len(rows)


def avnir() -> int:
    scenes: dict[str, set[str]] = defaultdict(set)
    for area in areas():
        for tif in (area / "avnir").glob("*.tif"):
            scenes[tif.stem].add(area.name)
    with open(OUT / "avnir-scenes.csv", "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["date", "scene", "areas"])
        for stem in sorted(scenes):
            date, _, scene = stem.partition("_")
            w.writerow([date, scene, " ".join(sorted(scenes[stem]))])
    return len(scenes)


def satellogic() -> int:
    index = DATA / "satellogic" / "index.json"
    if not index.exists():
        return 0
    used: dict[str, int] = defaultdict(int)
    for tile in json.loads(index.read_text()):
        used[tile["cap"]] += 1
    with open(OUT / "satellogic-captures.csv", "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["capture", "tiles"])
        for cap in sorted(used):
            w.writerow([cap, used[cap]])
    return len(used)


def photos() -> int:
    items = json.loads(MANIFEST.read_text())["photos"]
    cols = [
        "id",
        "year",
        "date",
        "kind",
        "emirate",
        "title",
        "credit",
        "license",
        "sourcePage",
        "src",
    ]
    with open(OUT / "photos.csv", "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(cols)
        for p in sorted(items, key=lambda p: (p["year"], p["id"])):
            w.writerow([p.get(c, "") for c in cols])
    return len(items)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    print("composites", composites())
    print("avnir scenes", avnir())
    print("satellogic captures", satellogic())
    print("photos", photos())


if __name__ == "__main__":
    main()
