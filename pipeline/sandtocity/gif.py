"""Timelapse GIF from every composite of an area: MSS → Landsat → Sentinel-2.

Each frame: year + sensor + pixel size bottom-left, domain bottom-right.
Brightness limits are shared per sensor so frames do not flicker.
"""

from __future__ import annotations

import json
import logging
import re
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

from . import detail
from . import look as look_mod
from . import pan as pan_mod
from . import rasterops as ro
from . import tone as tone_mod
from .config import DOMAIN, Area, Settings
from .io import band, read_raster

log = logging.getLogger(__name__)

# (folder, file prefix, RGB band names, label, metres per pixel)
SENSORS = [
    ("mss", "mss", ("nir08", "red", "green"), "Landsat MSS", 60),  # false colour: no blue band
    ("landsat", "landsat", ("red", "green", "blue"), "Landsat", 30),
    ("s2", "s2", ("red", "green", "blue"), "Sentinel-2", 10),
]


def _font(size: int):
    try:
        return ImageFont.load_default(size=size)
    except TypeError:  # Pillow < 10.1
        return ImageFont.load_default()


def collect_frames(area: Area, settings: Settings, from_year: int | None = None) -> list[dict]:
    """One frame per year; for overlapping years the sharper sensor wins."""
    root = settings.data_dir / area.name
    by_year: dict[int, dict] = {}
    for folder, prefix, rgb_names, label, res in SENSORS:  # later (sharper) sensors overwrite
        for p in sorted((root / folder).glob(f"{prefix}_*.tif")):
            m = re.fullmatch(rf"{prefix}_(\d{{4}})", p.stem)
            if not m:
                continue
            year = int(m.group(1))
            if from_year and year < from_year:
                continue
            by_year[year] = {"year": year, "path": p, "rgb": rgb_names, "label": label, "res": res,
                             "sensor": folder}  # fmt: skip
    return [by_year[y] for y in sorted(by_year)]


def _platform_label(tags: dict, default: str) -> str:
    try:
        plats = json.loads(tags.get("platforms", "{}"))
    except json.JSONDecodeError:
        return default
    if not plats:
        return default
    top = max(plats, key=plats.get)
    return top.replace("landsat-", "Landsat ")


def _stretch_group(frame: dict) -> str:
    """Frames that share one colour stretch.

    TM / ETM+ (Landsat 5 and 7, up to 2012) come out of Collection 2 surface reflectance
    noticeably brighter than OLI (Landsat 8/9, 2013 on), even after harmonisation. One shared
    stretch made 1990-2012 about 1.5x brighter than 2014+, a visible flash in the timelapse.
    Each instrument family gets its own 2-98 % limits; years inside a family stay comparable.
    """
    if frame["sensor"] == "landsat":
        return "landsat-oli" if frame["year"] >= 2013 else "landsat-tm"
    return frame["sensor"]


# A 10 m layer (build_avnir.py) over less of the frame than this reads as a patch, not as detail.
FINE_MIN_COVER = 0.5


def fine_cover(path: Path) -> float:
    """Share of the frame the 10 m layer covers (0 without one)."""
    if not path.exists():
        return 0.0
    import rasterio

    with rasterio.open(path) as src:
        return float(src.tags().get("cover", 0))


def _onto_grid(data: np.ndarray, src_grid, dst_grid) -> np.ndarray:
    """(b, y, x) moved onto another grid of the same pixel size; holes keep their shape."""
    from rasterio.warp import Resampling, reproject

    full, ok = detail.fill_nearest(data)
    to = dict(src_transform=src_grid.transform, src_crs=src_grid.crs,
              dst_transform=dst_grid.transform, dst_crs=dst_grid.crs)  # fmt: skip
    out = np.full((data.shape[0], dst_grid.height, dst_grid.width), np.nan, dtype="float32")
    reproject(full.astype("float32"), out, resampling=Resampling.bilinear, **to)
    inside = np.zeros((dst_grid.height, dst_grid.width), dtype="float32")
    reproject(ok.astype("float32"), inside, resampling=Resampling.bilinear, **to)
    # Any overlap counts: a patch only ever fills the composite's holes, and half a pixel off it
    # would leave their rims open.
    out[:, inside <= 0] = np.nan
    return out


def to_map_grid(
    rgb: np.ndarray, grid, bbox: tuple[float, float, float, float], metres: float
) -> np.ndarray:
    """Warp a UTM frame onto Web Mercator, exactly inside the lon/lat ``bbox``.

    The site pins each frame to the four lon/lat corners of its box, and MapLibre stretches an
    image linearly in Web Mercator. A UTM raster is a slightly bigger, slightly rotated
    rectangle (the envelope of the box), so pinned as-is it lands up to a few pixels off the
    map and off the whole-country layer. Pixel size is about ``metres`` on the ground. Lanczos:
    bilinear blurred a 30 m pixel into its neighbours. Holes are filled before the warp and cut
    again after it, so they keep their shape.
    """
    import math

    from rasterio.transform import from_bounds
    from rasterio.warp import Resampling, reproject, transform_bounds

    x0, y0, x1, y1 = transform_bounds("EPSG:4326", "EPSG:3857", *bbox)
    scale = 1 / math.cos(math.radians((bbox[1] + bbox[3]) / 2))  # ground metres → map metres
    width = max(1, round((x1 - x0) / (metres * scale)))
    height = max(1, round((y1 - y0) / (metres * scale)))
    full, ok = detail.fill_nearest(rgb)
    to = dict(
        src_transform=grid.transform,
        src_crs=grid.crs,
        dst_transform=from_bounds(x0, y0, x1, y1, width, height),
        dst_crs="EPSG:3857",
    )
    dst = np.full((rgb.shape[0], height, width), np.nan, dtype="float32")
    reproject(full.astype("float32"), dst, dst_nodata=np.nan, resampling=Resampling.lanczos, **to)
    inside = np.zeros((height, width), dtype="float32")
    reproject(ok.astype("float32"), inside, resampling=Resampling.bilinear, **to)
    dst[:, inside < 0.5] = np.nan
    # Lanczos rings below zero next to bright roofs; zero and below reads as nodata further on.
    return np.maximum(dst, 1e-4)


def render(
    frames: list[dict],
    width: int | None = 720,
    *,
    labels: bool = True,
    sharpen: bool = False,
    gamma: float = 1.2,
    bbox: tuple[float, float, float, float] | None = None,
    look: dict | None = None,
) -> list[Image.Image]:
    """``look``: the city layer's look (look.py) instead of the place's own gains and stretch, so
    each frame matches the layer drawn around it."""
    # load + shared limits per sensor
    loaded = []
    for f in frames:
        data, grid, names, tags = read_raster(f["path"])
        rgb = np.stack([band(data, names, n) for n in f["rgb"]])
        if bbox is not None:
            fine = f["path"].parent.parent / "fine" / f"fine_{f['year']}.tif"
            f["fine"] = f["sensor"] == "landsat" and fine_cover(fine) >= FINE_MIN_COVER
            metres = detail.DISPLAY_M[10 if f["fine"] else f["res"]]
            patch = f["path"].parent.parent / "fill" / f["path"].name
            if patch.exists():  # what the cloud mask took by mistake (fill_false_clouds.py)
                extra, xgrid, _, _ = read_raster(patch)
                if xgrid.transform != grid.transform:  # made before the composite's grid moved
                    extra = _onto_grid(extra, xgrid, grid)
                rgb = np.where(np.isfinite(rgb), rgb, extra)
            rgb = to_map_grid(rgb, grid, bbox, metres)
            pan = f["path"].parent.parent / "pan" / f"pan_{f['year']}.tif"
            f["pan"] = f["sensor"] == "landsat" and pan.exists()
            if f["pan"]:
                band15, pgrid, _, _ = read_raster(pan)
                # Landsat 7's dashes, cleaned as in the layer (pan.clean)
                band15 = pan_mod.clean(band15[0], f["year"])[None]
                band15 = to_map_grid(band15, pgrid, bbox, metres)[0]
                # Collection 1 lies 10-30 m off the Collection 2 colour (pan.align)
                band15 = pan_mod.align(band15, np.nanmean(rgb, axis=0), metres)
                rgb = detail.add_pan(rgb, band15, metres)
            if f["fine"]:  # ALOS AVNIR-2, 10 m (build_avnir.py), over the 15 m detail
                layer, fgrid, _, _ = read_raster(fine)
                layer = to_map_grid(layer, fgrid, bbox, metres)
                rgb = detail.add_fine(rgb, layer, metres, whole=f.get("whole", False))
        loaded.append([f, rgb, tags])
    # One frame brighter than its neighbours (Landsat 7 2004-2006) flashes in the timelapse.
    # Anchor each frame to the pixels that did not change over the years (ro.stable_gains).
    groups: dict[tuple, list[int]] = {}
    for i, (f, rgb, _) in enumerate(loaded):
        if look is not None and f["sensor"] != "mss":
            nodata = ~(np.isfinite(rgb).all(axis=0) & (rgb > 0).all(axis=0))
            if bbox is not None:
                rgb = look_mod.match_frame(look, f["year"], bbox, rgb)
            # The year's line has an offset: the darkest water can go below zero, which the
            # validity test below would take for nodata (black blots along the shore).
            rgb = np.maximum(look_mod.to_common(look, f["year"], rgb), 1e-4)
            rgb[:, nodata] = np.nan
            loaded[i][1] = rgb
        elif f["sensor"] != "mss":
            groups.setdefault((_stretch_group(f), rgb.shape), []).append(i)
    for idx in groups.values():
        gains = ro.stable_gains(np.stack([loaded[i][1] for i in idx]))
        for i, g in zip(idx, gains, strict=True):
            loaded[i][1] = loaded[i][1] * g.reshape(3, 1, 1)
    limits: dict[str, list[np.ndarray]] = {}
    for f, rgb, _ in loaded:
        limits.setdefault(_stretch_group(f), []).append(rgb.reshape(3, -1))
    lims = {}
    for s, parts in limits.items():
        allpx = np.concatenate(parts, axis=1)
        lims[s] = (np.nanpercentile(allpx, 2, axis=1), np.nanpercentile(allpx, 98, axis=1))

    images = []
    for f, rgb, tags in loaded:
        # MSS digital numbers are not on one scale across years. A shared stretch
        # turns a dim year into a flat blue slab. Each MSS frame gets its own limits.
        if f["sensor"] == "mss":
            flat = np.where(np.isfinite(rgb), rgb, np.nan).reshape(3, -1)
            lo, hi = np.nanpercentile(flat, 2, axis=1), np.nanpercentile(flat, 98, axis=1)
        elif look is not None:
            lo, hi = look_mod.limits(look)
            gamma = look["gamma"]
        else:
            lo, hi = lims[_stretch_group(f)]
        valid = np.isfinite(rgb).all(axis=0) & (rgb > 0).all(axis=0)
        # Holes get their nearest pixel until the edges are done, so none rings around a hole.
        full, _ = detail.fill_nearest(np.where(valid, rgb, np.nan))
        if look is not None and bbox is not None and f["sensor"] != "mss":
            full = tone_mod.even_out(full, look, f["year"], bbox)
        arr = ro.stretch_rgb(full, lo, hi, gamma=gamma)
        # Unsharp on a 60 m frame rings the swath edge into yellow and blue stripes.
        # Cut from layer tiles (place_from_layer.py): sharpened there.
        if sharpen and bbox is not None and int(f["res"]) < 60 and tags.get("sharpened") != "1":
            edge = detail.FRAME_S2 if f["res"] <= 10 else detail.FRAME_LANDSAT
            edge = detail.FRAME_PAN if f.get("pan") else edge
            edge = detail.FRAME_S2 if f.get("fine") else edge
            arr = detail.sharpen(arr, edge, detail.land_weight(full[0]))
        # The satellite swath is a diagonal. Black nodata reads as a torn photo.
        arr[~valid] = (10, 22, 36)
        im = Image.fromarray(arr)
        if look is not None and f["sensor"] != "mss":
            # Inside a city layer a hole shows the layer, not a dark blot (cloudy sea, swath edge).
            im.putalpha(Image.fromarray((valid * 255).astype("uint8")))
        if width:
            h = round(width * im.height / im.width)
            im = im.resize((width, h), Image.LANCZOS if f["res"] <= 10 else Image.BICUBIC)
        if labels:
            label_w = im.width
            d = ImageDraw.Draw(im)
            big, small = _font(max(18, label_w // 18)), _font(max(12, label_w // 45))
            label = _platform_label(tags, f["label"]) if f["sensor"] == "landsat" else f["label"]
            pad = max(8, label_w // 40)
            d.text((pad, im.height - pad - big.size - small.size - 6), str(f["year"]), font=big,
                   fill="white", stroke_width=2, stroke_fill="black")  # fmt: skip
            d.text((pad, im.height - pad - small.size), f"{label} · {f['res']} m", font=small,
                   fill="white", stroke_width=1, stroke_fill="black")  # fmt: skip
            tw = d.textlength(DOMAIN, font=small)
            d.text((im.width - pad - tw, im.height - pad - small.size), DOMAIN, font=small,
                   fill="white", stroke_width=1, stroke_fill="black")  # fmt: skip
        images.append(im)
    if not images or width is None:
        return images
    # GIF frames share one size (extents match; pixel snapping may differ by 1px)
    size = images[0].size
    return [im if im.size == size else im.resize(size) for im in images]


def make_gif(area: Area, settings: Settings, width: int = 720, frame_ms: int = 700,
             from_year: int | None = None) -> Path:  # fmt: skip
    frames = collect_frames(area, settings, from_year)
    if len(frames) < 2:
        raise SystemExit(f"need ≥2 composites for {area.name}; run `make landsat s2` first")
    images = render(frames, width)
    durations = [frame_ms] * len(images)
    durations[-1] = frame_ms * 3
    path = settings.out(area.name, f"timelapse_{frames[0]['year']}_{frames[-1]['year']}.gif")
    images[0].save(path, save_all=True, append_images=images[1:], duration=durations, loop=0,
                   optimize=True)  # fmt: skip
    log.info("→ %s (%d frames)", path, len(images))
    return path
