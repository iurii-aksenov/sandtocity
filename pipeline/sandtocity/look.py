"""One look for a city layer and the place frames inside it, every year.

The place frames and the layer are the same surface reflectance (inside a frame's box they agree
within a few per cent), so drawn the same way they match without any blending. What varies from
year to year and from sensor to sensor is haze and the sensor itself, and not only by a factor:
open sea reads 0.035 in red on Landsat 5/7, 0.002 on Landsat 8/9 and 0.012 on Sentinel-2, while
the dunes read 0.33, 0.36 and 0.38. A gain alone turned grey Landsat 8 streets olive. So per year
and band a straight line takes two patches nobody built on, open sea and inland dunes, to their
medians over all years. Then one stretch for everything, set by the same two patches: the sea lands
on SEA_RGB and the dunes on SAND_RGB, which also sets the white balance.

A stretch from the 2/98 % of the city's pixels put the high end below the sand and turned the
desert white; per-place stretches turned the same sand grey in one frame and orange in the next.

A frame is not always the layer's composite: a thin winter's frame is the median of the whole
year, and some frames took other scenes or another Landsat. Such a frame is off the layer by up to
20 % and shows as a box. Each frame first gets gains per band so its land median and its sea
median inside the box match the layer's there (match_frame).

    look = compute(data_dir / "dubai")   # after every year's chunks are built; writes look.json
    look = load(data_dir / "dubai")
    rgb = to_common(look, year, rgb)     # then stretch with limits(look)
"""

from __future__ import annotations

import json
import math
from pathlib import Path

import numpy as np

from . import country as c

# Per region: inland dunes and open sea nobody built on in the 41 years (lon/lat boxes).
# Dubai: south-east of the city and off Jumeirah. Abu Dhabi: south of the city and 35 km off it
# (its own years agree with Ruwais and Al Ain within 4 %, with Dubai and the north not: 7-15 %).
PATCHES = {
    "dubai": ((55.42, 24.86, 55.52, 24.94), (54.95, 25.25, 55.0, 25.3)),
    "abu_dhabi": ((54.60, 23.95, 54.70, 24.03), (54.30, 24.80, 54.35, 24.85)),
    # Inland Ras Al Khaimah and off its coast (Umm Al Quwain is within 5 %).
    "north": ((55.78, 25.45, 55.88, 25.53), (55.70, 25.90, 55.75, 25.95)),
    # The gravel plain behind the mountains and the Gulf of Oman off Fujairah.
    "east": ((55.95, 24.90, 56.03, 24.98), (56.40, 25.15, 56.45, 25.20)),
}
# Stretch borrowed from Dubai, so the same ground has the same colour across regions. The east has
# no dunes: its land patch is gravel, darker than sand, and mapping it onto SAND_RGB clipped a quarter
# of every east frame to white. The north's dunes are red: on SAND_RGB they turned the grey towns of
# Ras Al Khaimah and Umm Al Quwain blue-white (blue 30-40 levels above red; Ajman next door, 0-10).
# Abu Dhabi's own stretch drew the same ground 15-37 levels darker than Dubai next door.
STRETCH_FROM = {"east": "dubai", "north": "dubai", "abu_dhabi": "dubai"}
SAND_RGB = np.array([222, 196, 160]) / 255
SEA_RGB = np.array([18, 30, 44]) / 255
GAMMA = 1.0
MAX_GAIN = 1.3  # a frame's gain toward the layer (its inverse too)
MAX_SLOPE = 1.8  # the year's line (Sentinel-2 blue needs about 1/1.63)
LAND_RED = 0.07  # red reflectance above this is land (the sea is darker)
MAX_TINT = 0.05  # a frame's band gains stay within 5 % of their mean
MIN_PX = 2000  # fewer land (or sea) pixels in a box: no gain for that part


def _px(lon: float, lat: float, z: int) -> tuple[float, float]:
    """Web Mercator pixel at zoom ``z`` (the chunk grid at MAX_Z)."""
    n = 2**z * 256
    r = math.radians(lat)
    return (lon + 180) / 360 * n, (1 - math.log(math.tan(r) + 1 / math.cos(r)) / math.pi) / 2 * n


def _crop(out_dir: Path, box: tuple[int, int, int, int]) -> np.ndarray:
    """Layer reflectance over pixel box (left, top, right, bottom) on the chunk grid."""
    left, t, r, b = box
    out = np.full((3, b - t, r - left), np.nan, "float32")
    P = c.CHUNK_PX
    for cx in range(left // P, (r - 1) // P + 1):
        for cy in range(t // P, (b - 1) // P + 1):
            f = out_dir / f"{cx}_{cy}.npy"
            if not f.exists():
                continue
            a = np.load(f, mmap_mode="r")
            x0, y0 = max(left, cx * P), max(t, cy * P)
            x1, y1 = min(r, (cx + 1) * P), min(b, (cy + 1) * P)
            out[:, y0 - t : y1 - t, x0 - left : x1 - left] = a[
                :, y0 - cy * P : y1 - cy * P, x0 - cx * P : x1 - cx * P
            ]
    return out


def _layer_dir(region_dir: Path, year: int) -> Path:
    """The year's chunks; switches country to that year's grid (call c.use_landsat() after)."""
    if year >= c.S2_FIRST:
        c.use_s2()
        return region_dir / f"s2_{year}"
    c.use_landsat()
    return region_dir / f"then_{year}"


def _box(bbox, z: int) -> tuple[int, int, int, int]:
    left, t = _px(bbox[0], bbox[3], z)
    r, b = _px(bbox[2], bbox[1], z)
    return int(left), int(t), int(r), int(b)


def _patch_median(d: Path, bbox) -> np.ndarray:
    x = _crop(d, _box(bbox, c.MAX_Z)).reshape(3, -1)
    x = x[:, np.isfinite(x).all(axis=0)]
    if x.shape[1] < 1000:
        raise SystemExit(f"{d}: patch {bbox} is not built")
    return np.median(x, axis=1)


def compute(region_dir: Path, years=range(1986, 2027)) -> dict:
    dunes_box, sea_box = PATCHES[region_dir.name]
    dunes, sea = {}, {}
    for y in years:
        d = _layer_dir(region_dir, y)
        if any(d.glob("*.npy")):
            dunes[y], sea[y] = _patch_median(d, dunes_box), _patch_median(d, sea_box)
    c.use_landsat()
    dt = np.median(np.stack(list(dunes.values())), axis=0)
    st = np.median(np.stack(list(sea.values())), axis=0)
    lines = {}
    for y in dunes:
        a = np.clip((dt - st) / (dunes[y] - sea[y]), 1 / MAX_SLOPE, MAX_SLOPE)
        lines[str(y)] = {"a": a.round(4).tolist(), "b": (dt - a * dunes[y]).round(4).tolist()}
    # (x - lo) / (hi - lo): the sea patch on SEA_RGB, the dunes on SAND_RGB (gamma 1).
    span = (dt - st) / (SAND_RGB - SEA_RGB)
    lo = st - SEA_RGB * span
    lo, hi = lo.round(4).tolist(), (lo + span).round(4).tolist()
    if region_dir.name in STRETCH_FROM:
        other = json.loads(
            (region_dir.parent / STRETCH_FROM[region_dir.name] / "look.json").read_text()
        )
        lo, hi = other["lo"], other["hi"]
    look = {
        "lo": lo,
        "hi": hi,
        "gamma": GAMMA,
        "years": lines,
    }
    (region_dir / "look.json").write_text(json.dumps(look, indent=1))
    return look


def load(region_dir: Path) -> dict:
    look = json.loads((region_dir / "look.json").read_text())
    look["dir"] = str(region_dir)
    return look


def to_common(look: dict, year: int, rgb: np.ndarray) -> np.ndarray:
    """(3, ...) reflectance of ``year`` onto the all-years scale of the sea and dune patches."""
    line = look["years"][str(year)]
    shape = (3,) + (1,) * (rgb.ndim - 1)
    a = np.asarray(line["a"], dtype="float32").reshape(shape)
    b = np.asarray(line["b"], dtype="float32").reshape(shape)
    return rgb * a + b


def limits(look: dict) -> tuple[np.ndarray, np.ndarray]:
    return np.asarray(look["lo"], dtype="float32"), np.asarray(look["hi"], dtype="float32")


def _median(rgb: np.ndarray, sea: bool) -> np.ndarray | None:
    x = rgb.reshape(3, -1)
    x = x[:, np.isfinite(x).all(axis=0) & (x > 0).all(axis=0)]
    x = x[:, (x[0] <= LAND_RED) if sea else (x[0] > LAND_RED)]
    return np.median(x, axis=1) if x.shape[1] >= MIN_PX else None


def _gain(ref: np.ndarray | None, own: np.ndarray | None) -> np.ndarray:
    if ref is None or own is None:
        return np.ones(3, dtype="float32")
    g = np.clip(ref / own, 1 / MAX_GAIN, MAX_GAIN)
    # Mostly brightness: a frame's few land pixels (shore, islands) can differ in kind from the
    # layer's, and a free per-band gain tinted such a frame pink.
    m = g.mean()
    return np.clip(g, m * (1 - MAX_TINT), m * (1 + MAX_TINT)).astype("float32")


def match_frame(look: dict, year: int, bbox, rgb: np.ndarray) -> np.ndarray:
    """The frame with its land and its sea each brought to the layer's medians inside ``bbox``,
    blended across the shore (red 0.04 to 0.10), so a frame from other scenes does not show."""
    layer = _crop(_layer_dir(Path(look["dir"]), year), _box(bbox, c.MAX_Z))
    c.use_landsat()
    land = _gain(_median(layer, False), _median(rgb, False)).reshape(3, 1, 1)
    sea = _gain(_median(layer, True), _median(rgb, True)).reshape(3, 1, 1)
    w = np.clip((np.nan_to_num(rgb[0]) - 0.04) / 0.06, 0, 1)[None]
    return rgb * (land * w + sea * (1 - w))
