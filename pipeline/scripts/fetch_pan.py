"""The 15 m panchromatic band of Landsat 7 and 8 for the places' Landsat frames.

    uv run python scripts/fetch_pan.py                 # every place, 2000-2015, skips what is there
    uv run python scripts/fetch_pan.py downtown jvc

Writes data/<place>/pan/pan_<year>.tif (one band, 15 m, digital numbers on one scale: only its
detail is used, detail.add_pan). Source: Landsat Collection 1 Level-1 on Google's public bucket,
anonymous; Planetary Computer has no panchromatic band. Landsat 5 and 4 never carried one, so years
before 1999 have none.
"""

from __future__ import annotations

import json
import logging
import os
import sys
import urllib.request
import warnings
from concurrent.futures import ThreadPoolExecutor
from functools import cache
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
os.environ.setdefault("GDAL_DISABLE_READDIR_ON_OPEN", "EMPTY_DIR")
os.environ.setdefault("GDAL_HTTP_TIMEOUT", "60")
os.environ.setdefault("GDAL_HTTP_MAX_RETRY", "3")

import numpy as np  # noqa: E402
import rasterio  # noqa: E402
from export_web_samples import STORY  # noqa: E402
from rasterio.vrt import WarpedVRT  # noqa: E402
from rasterio.warp import Resampling  # noqa: E402

from sandtocity import sources as src  # noqa: E402
from sandtocity.config import Settings, get_area, season_range  # noqa: E402
from sandtocity.io import write_cog  # noqa: E402

log = logging.getLogger("pan")
BUCKET = "https://storage.googleapis.com/gcp-public-data-landsat"
LIST = "https://storage.googleapis.com/storage/v1/b/gcp-public-data-landsat/o"
YEARS = range(2000, 2016)
MIN_SCENES = 3
FILL, CLOUD = 1, 16  # BQA bits, Collection 1


@cache
def scenes(sensor: str, path: int, row: int) -> tuple[str, ...]:
    """Every Tier 1 precision scene of a path/row, as bucket/…/SCENE prefixes."""
    url = f"{LIST}?prefix={sensor}/01/{path:03d}/{row:03d}/&delimiter=/&maxResults=1000&fields=prefixes"
    with urllib.request.urlopen(url, timeout=60) as r:  # noqa: S310 - fixed https host
        prefixes = json.load(r).get("prefixes", [])
    names = (p.rstrip("/") for p in prefixes)
    return tuple(f"{p}/{p.split('/')[-1]}" for p in names if "L1TP" in p and p.endswith("_T1"))


@cache
def path_rows(name: str) -> tuple[tuple[int, int], ...]:
    items = src.search(
        "planetary", src.LANDSAT_L2, get_area(name), "2014-01-01/2014-12-31", max_cloud=40
    )
    return tuple(
        sorted(
            {
                (int(i.properties["landsat:wrs_path"]), int(i.properties["landsat:wrs_row"]))
                for i in items
                if i.properties.get("landsat:wrs_type", "2") == "2"
            }
        )
    )


def _read(scene: str, gbox) -> np.ndarray | None:
    out = []
    try:
        for b, how in (("B8", Resampling.cubic), ("BQA", Resampling.nearest)):
            with (
                rasterio.open(f"/vsicurl/{BUCKET}/{scene}_{b}.TIF") as s,
                WarpedVRT(
                    s,
                    crs=str(gbox.crs),
                    transform=gbox.affine,
                    width=gbox.shape.x,
                    height=gbox.shape.y,
                    resampling=how,
                ) as v,
            ):
                out.append(v.read(1))
    except rasterio.RasterioIOError as e:
        log.warning("%s: %s", scene.split("/")[-1], str(e)[:80])
        return None
    qa = out[1].astype("uint16")
    ok = (out[0] > 0) & ((qa & FILL) == 0) & ((qa & CLOUD) == 0)
    return np.where(ok, out[0], np.nan).astype("float32") if ok.mean() > 0.3 else None


def build(name: str, year: int, settings: Settings) -> str:
    target = settings.data_dir / name / "pan" / f"pan_{year}.tif"
    frame = settings.data_dir / name / "landsat" / f"landsat_{year}.tif"
    if target.exists() or not frame.exists():
        return "skip"
    sensor = "LE07" if year < 2013 else "LC08"
    with rasterio.open(frame) as s:
        window = s.tags().get("season") or season_range(year)
    full = f"{year}-01-01/{year}-12-31"
    gbox = src.geobox_for(get_area(name), 15)
    for w in dict.fromkeys((window, full)):
        a, b = (d.replace("-", "") for d in w.split("/"))
        todo = [
            s
            for pr in path_rows(name)
            for s in scenes(sensor, *pr)
            if a <= s.split("/")[-1].split("_")[3] <= b
        ]
        with ThreadPoolExecutor(8) as pool:
            got = [g for g in pool.map(lambda s: _read(s, gbox), todo) if g is not None]
        if len(got) >= MIN_SCENES:
            break
    if len(got) < MIN_SCENES:
        return f"only {len(got)} scenes"
    stack = np.stack(got)
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")  # all-NaN pixels
        ref = np.nanmedian(stack, axis=0)
        for i, x in enumerate(stack):  # sun and haze differ: one line per scene onto the median
            m = np.isfinite(x) & np.isfinite(ref)
            if m.sum() > 1000 and x[m].std() > 0:
                k, c = np.polyfit(x[m], ref[m], 1)
                stack[i] = x * k + c
        med = np.nanmedian(stack, axis=0)
    if np.isfinite(med).mean() < 0.9:
        return f"covers {np.isfinite(med).mean():.0%}"
    write_cog(
        target,
        med.astype("float32"),
        src.grid_of(gbox),
        ["pan"],
        tags={"sensor": sensor, "scenes": len(got), "season": w, "resolution_m": 15},
    )
    return f"{len(got)} scenes"


def main() -> None:
    logging.basicConfig(level=logging.WARNING)
    logging.getLogger("rasterio").setLevel(logging.ERROR)
    settings = Settings.from_env()
    for name in sys.argv[1:] or STORY:
        for year in YEARS:
            try:
                r = build(name, year, settings)
            except Exception as e:  # one place's network trouble must not stop the night run
                r = f"failed: {type(e).__name__} {str(e)[:100]}"
            if r != "skip":
                print(name, year, r, flush=True)


if __name__ == "__main__":
    main()
