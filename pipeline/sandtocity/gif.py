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

from . import rasterops as ro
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


def render(frames: list[dict], width: int = 720) -> list[Image.Image]:
    # load + shared limits per sensor
    loaded = []
    limits: dict[str, list[np.ndarray]] = {}
    for f in frames:
        data, _, names, tags = read_raster(f["path"])
        rgb = np.stack([band(data, names, n) for n in f["rgb"]])
        loaded.append((f, rgb, tags))
        limits.setdefault(f["sensor"], []).append(rgb.reshape(3, -1))
    lims = {}
    for s, parts in limits.items():
        allpx = np.concatenate(parts, axis=1)
        lims[s] = (np.nanpercentile(allpx, 2, axis=1), np.nanpercentile(allpx, 98, axis=1))

    images = []
    for f, rgb, tags in loaded:
        lo, hi = lims[f["sensor"]]
        arr = ro.stretch_rgb(rgb, lo, hi, gamma=1.2)
        im = Image.fromarray(arr)
        h = round(width * im.height / im.width)
        im = im.resize((width, h), Image.LANCZOS if f["res"] <= 10 else Image.BICUBIC)
        d = ImageDraw.Draw(im)
        big, small = _font(max(18, width // 18)), _font(max(12, width // 45))
        label = _platform_label(tags, f["label"]) if f["sensor"] == "landsat" else f["label"]
        pad = width // 40
        d.text((pad, h - pad - big.size - small.size - 6), str(f["year"]), font=big, fill="white",
               stroke_width=2, stroke_fill="black")  # fmt: skip
        d.text((pad, h - pad - small.size), f"{label} · {f['res']} m", font=small, fill="white",
               stroke_width=1, stroke_fill="black")  # fmt: skip
        tw = d.textlength(DOMAIN, font=small)
        d.text((width - pad - tw, h - pad - small.size), DOMAIN, font=small, fill="white",
               stroke_width=1, stroke_fill="black")  # fmt: skip
        images.append(im)
    # all frames to the size of the first one (extents are equal, pixel snapping may differ by 1px)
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
