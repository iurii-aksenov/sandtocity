"""Give back what the cloud mask took by mistake: bridges, beaches, breakwaters, white roofs.

    uv run python scripts/fill_false_clouds.py [place ...]

The Sentinel-2 scene classification calls some bright structures cloud in nearly every scene, so
they never pass the mask and the composite has a hole (Bluewaters bridge, the beaches of the Palm).
A real cloud is bright on a few dates only. So the holes, and only the holes, take a low percentile
of the clearest scenes without any mask. Writes data/<place>/fill/<sensor>_<year>.tif (RGB, only the
hole pixels), which gif.render lays under the composite.
"""

from __future__ import annotations

import logging
import sys
import warnings
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import numpy as np  # noqa: E402
import rasterio  # noqa: E402
from export_web_samples import SKIP_YEARS, STORY  # noqa: E402

from sandtocity import rasterops as ro  # noqa: E402
from sandtocity import sources as src  # noqa: E402
from sandtocity.composites import _item_day  # noqa: E402
from sandtocity.config import Settings, get_area, season_range  # noqa: E402
from sandtocity.io import read_raster, write_cog  # noqa: E402

RGB = ["red", "green", "blue"]
SCENES = 12
MIN_SCENES = 5
PERCENTILE = 30
# Fewer hole pixels than this is nothing to see; more than this share is a missing swath, not a
# bright roof, and the place's own rules (SKIP_YEARS, _fill_holes) deal with it.
MIN_PX, MAX_SHARE = 10, 0.15


def _s2(area, window: str, gbox) -> np.ndarray | None:
    found = {
        b: src.search(b, src.S2_COLLECTION[b], area, window, max_cloud=20)
        for b in ("earthsearch", "planetary")
    }
    backend = max(found, key=lambda b: len(found[b]))
    items = sorted(found[backend], key=lambda i: i.properties.get("eo:cloud_cover", 100))[:SCENES]
    if len(items) < MIN_SCENES:
        return None
    assets = src.S2_ASSETS[backend]
    ds = src.load(items, [assets[b] for b in RGB], gbox, resampling="bilinear")
    baseline = {
        _item_day(i): float(i.properties["s2:processing_baseline"])
        for i in items
        if i.properties.get("s2:processing_baseline") is not None
    }
    days = [ts.astype("datetime64[D]").item() for ts in ds.time.values]
    return np.stack(
        [
            np.stack(
                [
                    ro.s2_to_reflectance(dn, baseline.get(d), src.S2_HARMONISED[backend])
                    for d, dn in zip(days, ds[assets[b]].values, strict=True)
                ]
            )
            for b in RGB
        ]
    )


def _landsat(area, window: str, gbox) -> np.ndarray | None:
    items = src.search(
        "planetary",
        src.LANDSAT_L2,
        area,
        window,
        max_cloud=20,
        query={"landsat:collection_category": {"in": ["T1"]}},
    )
    items = sorted(items, key=lambda i: i.properties.get("eo:cloud_cover", 100))[:SCENES]
    if len(items) < MIN_SCENES:
        return None
    parts = []
    for platform in sorted({i.properties["platform"] for i in items}):
        ds = src.load([i for i in items if i.properties["platform"] == platform], RGB, gbox)
        parts.append(
            np.stack([ro.harmonise_to_oli(b, ro.landsat_sr(ds[b].values), platform) for b in RGB])
        )
    return np.concatenate(parts, axis=1)


def build(name: str, path: Path, settings: Settings) -> str:
    sensor, year = path.stem.split("_")
    target = settings.data_dir / name / "fill" / path.name
    if target.exists():
        return "skip"
    data, grid, names, tags = read_raster(path)
    if "layer" in tags:  # cut from a regional layer: no holes by construction
        return "skip"
    rgb = np.stack([data[names.index(b)] for b in RGB])
    holes = ~np.isfinite(rgb).all(axis=0)
    if holes.sum() < MIN_PX:
        return "skip"
    if holes.mean() > MAX_SHARE:
        return f"holes {holes.mean():.0%}, left"
    area = get_area(name)
    gbox = src.geobox_for(area, 10 if sensor == "s2" else 30)
    if (gbox.shape.y, gbox.shape.x) != holes.shape:
        return "other grid, left"
    window = tags.get("season") or season_range(int(year))
    stack = (_s2 if sensor == "s2" else _landsat)(area, window, gbox)
    if stack is None:
        return "too few scenes"
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        fill = np.nanpercentile(stack, PERCENTILE, axis=1).astype("float32")
    fill[:, ~holes] = np.nan
    fill[:, ~np.isfinite(fill).all(axis=0)] = np.nan
    write_cog(target, fill, grid, RGB, tags={"season": window, "percentile": PERCENTILE})
    return f"{holes.sum()} px"


def main() -> None:
    logging.basicConfig(level=logging.ERROR)
    src.configure_public()
    settings = Settings.from_env()
    for name in sys.argv[1:] or STORY:
        skip = SKIP_YEARS.get(name, set())
        root = settings.data_dir / name
        for path in [
            *sorted(root.glob("s2/s2_*.tif")),
            *sorted(root.glob("landsat/landsat_*.tif")),
        ]:
            year = int(path.stem.split("_")[1])
            if year in skip:
                continue
            try:
                r = build(name, path, settings)
            except (rasterio.RasterioIOError, OSError, RuntimeError, ValueError) as e:
                r = f"failed: {type(e).__name__} {str(e)[:100]}"
            if r != "skip":
                print(name, path.stem, r, flush=True)


if __name__ == "__main__":
    main()
