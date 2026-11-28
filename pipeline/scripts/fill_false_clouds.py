"""Give back what the cloud mask took by mistake: bridges, beaches, breakwaters, white roofs.

    uv run python scripts/fill_false_clouds.py [place ...]

The Sentinel-2 scene classification calls some bright structures cloud in nearly every scene, so
they never pass the mask and the composite has a hole (Bluewaters bridge, the beaches of the Palm).
A real cloud is bright on a few dates only. So the holes, and only the holes, take a low percentile
of the clearest scenes without any mask. Writes data/<place>/fill/<sensor>_<year>.tif (RGB, only the
hole pixels), which gif.render lays under the composite.

What that leaves (too few scenes, holes too large for it) comes from the same year of the regional
layer, where its chunks are on disk: the layer has its holes filled already, from the rest of that year,
then the winters either side (country.build_chunk). On the map it showed through these holes anyway.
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
from affine import Affine  # noqa: E402
from export_web_samples import REGION_LOOKS, SKIP_YEARS, STORY, _region_look  # noqa: E402
from odc.geo.geobox import GeoBox  # noqa: E402
from rasterio.warp import Resampling, reproject  # noqa: E402

from sandtocity import country, look  # noqa: E402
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
LAYER_SHARE = 0.25  # the layer's own pixels, next to the frame's, may fill more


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


def _layer(area, year: int, grid, shape, settings: Settings) -> np.ndarray | None:
    """The regional layer's reflectance for that year on the place's own grid."""
    region = _region_look(area.bbox, {r: r for r in REGION_LOOKS})
    if region is None:
        return None
    folder = look._layer_dir(settings.data_dir / region, year)
    x0, y0, x1, y1 = look._box(area.bbox, country.MAX_Z)
    m = 8  # pixels around the box: the place's UTM rectangle is a little bigger
    layer = look._crop(folder, (x0 - m, y0 - m, x1 + m, y1 + m))
    res = country.WORLD / (256 * 2**country.MAX_Z)
    half = country.WORLD / 2
    out = np.full((3, *shape), np.nan, "float32")
    reproject(
        layer,
        out,
        src_transform=Affine(res, 0, (x0 - m) * res - half, 0, -res, half - (y0 - m) * res),
        src_crs="EPSG:3857",
        src_nodata=np.nan,
        dst_transform=grid.transform,
        dst_crs=grid.crs,
        dst_nodata=np.nan,
        resampling=Resampling.bilinear,
    )
    country.use_landsat()
    return out


def build(name: str, path: Path, settings: Settings) -> str:
    sensor, year = path.stem.split("_")
    target = settings.data_dir / name / "fill" / path.name
    data, grid, names, tags = read_raster(path)
    if "layer" in tags:  # cut from a regional layer: no holes by construction
        return "skip"
    rgb = np.stack([data[names.index(b)] for b in RGB])
    holes = ~np.isfinite(rgb).all(axis=0)
    if holes.sum() < MIN_PX:
        return "skip"
    if holes.mean() > LAYER_SHARE:
        return f"holes {holes.mean():.0%}, left"
    area = get_area(name)
    window = tags.get("season") or season_range(int(year))
    made = {"season": window}
    fill = np.full(rgb.shape, np.nan, "float32")
    if target.exists():
        fill = read_raster(target)[0]
    elif holes.mean() <= MAX_SHARE:
        # The composite's own grid: Landsat's is half a pixel off the default one (src.landsat_geobox).
        gbox = GeoBox(holes.shape, grid.transform, grid.crs)
        stack = (_s2 if sensor == "s2" else _landsat)(area, window, gbox)
        if stack is not None:
            with warnings.catch_warnings():
                warnings.simplefilter("ignore")
                fill = np.nanpercentile(stack, PERCENTILE, axis=1).astype("float32")
            made["percentile"] = PERCENTILE
    left = holes & ~np.isfinite(fill).all(axis=0)
    added = 0
    if left.sum() >= MIN_PX:
        layer = _layer(area, int(year), grid, holes.shape, settings)
        if layer is not None:
            got = left & np.isfinite(layer).all(axis=0)
            fill[:, got] = layer[:, got]
            added = int(got.sum())
            made["layer"] = str(added)
    if target.exists() and not added:
        return "skip"
    fill[:, ~holes] = np.nan
    fill[:, ~np.isfinite(fill).all(axis=0)] = np.nan
    if not np.isfinite(fill).any():
        return "nothing to fill from"
    write_cog(target, fill, grid, RGB, tags=made)
    return f"{np.isfinite(fill[0]).sum()} of {holes.sum()} px, {added} from the layer"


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
