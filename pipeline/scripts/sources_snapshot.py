"""Write a snapshot of every image source into docs/sources/ (tracked in git).

The rasters in data/ are git-ignored and the photo manifest changes, so this keeps a
plain-text record of what each frame and photo came from:

- composites.csv  one line per composite GeoTIFF in data/<area>/{landsat,s2,mss,pan,fine,s1}:
                  sensor, season, backend, scene count, platforms (read from the file tags)
- avnir-scenes.csv  every ALOS AVNIR-2 scene on disk (the scene id is the file name)
- satellogic-captures.csv  Satellogic EarthView captures used by the 1 m layer
- photos.csv      every photo in apps/web/public/archive/manifest.json with credit,
                  licence and source page
- satellogic-tiles.csv  which capture each 1 m tile took (data/satellogic/index.json, compact)
- regions/        colour settings of the regional layers (look.json, ties_to_dubai.json)
- media.csv       every published media file and original photo: size and sha256, to check a
                  restored backup against
Scene ids: scripts/scene_ids.py (network, after this script).

Run from pipeline/:  uv run python scripts/sources_snapshot.py
"""

from __future__ import annotations

import csv
import hashlib
import json
import re
import shutil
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
    "layer",
    "source",
)


PART = 900 * 1024  # the pre-commit hook refuses files over 1 MB


def write_csv(name: str, header: list, rows: list) -> None:
    """``name``.csv, or ``name``.1.csv, .2.csv … when it would pass PART (header in each)."""
    import io

    for old in OUT.glob(f"{name}*.csv"):
        if re.fullmatch(rf"{re.escape(name)}(\.\d+)?\.csv", old.name):
            old.unlink()
    parts, buf = [], io.StringIO()
    w = csv.writer(buf)
    w.writerow(header)
    for r in rows:
        w.writerow(r)
        if buf.tell() > PART:
            parts.append(buf.getvalue())
            buf = io.StringIO()
            w = csv.writer(buf)
            w.writerow(header)
    parts.append(buf.getvalue())
    if len(parts) == 1:
        (OUT / f"{name}.csv").write_text(parts[0])
    else:
        for i, text in enumerate(parts, 1):
            (OUT / f"{name}.{i}.csv").write_text(text)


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


def satellogic_tiles() -> int:
    index = DATA / "satellogic" / "index.json"
    if not index.exists():
        return 0
    tiles = json.loads(index.read_text())
    rows = [
        [t["zone"], t["e"], t["n"], t["lon"], t["lat"], t["cap"], len(t.get("alts", {}))]
        for t in tiles
    ]
    write_csv(
        "satellogic-tiles", ["zone", "e", "n", "lon", "lat", "capture", "other_captures"], rows
    )
    shutil.copy(DATA / "satellogic" / "captures.json", OUT / "satellogic-captures.json")
    return len(tiles)


def regions() -> int:
    n = 0
    for region in ("dubai", "north", "east", "abu_dhabi"):
        for name in ("look.json", "ties_to_dubai.json"):
            f = DATA / region / name
            if f.exists():
                (OUT / "regions").mkdir(exist_ok=True)
                shutil.copy(f, OUT / "regions" / f"{region}-{name}")
                n += 1
    return n


MEDIA = ("apps/web/public/tiles", "apps/web/public/samples", "apps/web/public/archive",
         "apps/web/public/about", "apps/web/public/og", "originals")  # fmt: skip


def media() -> int:
    rows = []
    for d in MEDIA:
        for f in sorted((ROOT / d).rglob("*")):
            if f.is_file() and f.name != ".DS_Store":
                h = hashlib.sha256()
                with open(f, "rb") as fh:
                    for block in iter(lambda: fh.read(1 << 20), b""):
                        h.update(block)
                rows.append([str(f.relative_to(ROOT)), f.stat().st_size, h.hexdigest()])
    write_csv("media", ["path", "bytes", "sha256"], rows)
    return len(rows)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    print("composites", composites())
    print("avnir scenes", avnir())
    print("satellogic captures", satellogic())
    print("photos", photos())
    print("satellogic tiles", satellogic_tiles())
    print("region settings", regions())
    print("media files", media())


if __name__ == "__main__":
    main()
