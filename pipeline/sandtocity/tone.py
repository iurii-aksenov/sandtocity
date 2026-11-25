"""Even out a winter whose colours stray from the winters around it.

The look (look.py) brings every year onto one scale with a line through two patches, the dunes and the
open sea. Where a patch itself changed (the dunes of Ras Al Khaimah turned green after the rains of
1998) or where the atmosphere was corrected differently from place to place (Landsat 8 over the cities,
2013-2015: yellow; dust and thin cloud, 2003, 2008, 2009) the whole region or a part of it keeps a cast.

Here the zoom-9 picture of the layer (about 280 m a pixel) is compared with the median of its
neighbouring winters. The ratio, smoothed over kilometres and without the pixels that changed (a new
district does not vote), becomes a gain per band, one for the land and one for the sea. It moves colour
and brightness only over kilometres, never detail. Open sea more than a kilometre from any shore takes the
neighbours' colour outright: Landsat 7 stripes and cloud-mask patches are all there is to see in it.

Layers and place frames are drawn in the same linear scale, so the same gains go on both, on the finished
picture: `apply`. The gains are built once from layers without them, by scripts/build_tone.py, and kept in
data/<region>/tone/<year>.npz.
"""

from __future__ import annotations

import io
import warnings
from functools import lru_cache
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates, maximum_filter, minimum_filter

from . import country as c

Z = 9
# Winters a region's gains are made for, and winters too far off to be anybody's neighbour.
YEARS = {
    "dubai": (1988, 1993, 1996, 1998, *range(2003, 2016)),
    "abu_dhabi": tuple(range(2003, 2016)),
    "north": (1988, 1990, 1993, 1998, *range(2003, 2016)),
    "east": (1986, 1998, *range(2003, 2016)),
}
# Good land, cloud-mask patches on the sea: the open sea alone.
SEA_ONLY = {"dubai": {1988, 1993, 1996}, "north": {1988, 1990, 1993}}
# Haze also flattens: the land's contrast is raised to its neighbours'.
HAZY = {"dubai": {2006, 2007, 2008, 2010}, "east": {1986, 2007, 2008, 2010, 2013}}


def open_sea(region: str, year: int) -> bool:
    """Stripes and patches end with Landsat 8; its first winter joins two passes on the sea."""
    return year <= 2012 or (year == 2013 and region in ("dubai", "north"))


OFF = {
    "dubai": {1998, 2003, 2006, 2013, 2014, 2015},
    "abu_dhabi": {2004, 2013, 2014, 2015},
    "north": {1998, 2003, 2005, 2008, 2009, 2013, 2014, 2015},
    "east": {1998, 2003, 2008, 2010, 2011, 2013, 2014, 2015, 2016},
}
SOFT = 6.0  # added before ratios, display levels: near-black bands would swing
CHROMA_PX, LIGHT_PX, SEA_PX = 6, 25, 10  # smoothing, zoom-9 pixels
CAP_LAND, CAP_SEA = 0.45, 0.5  # largest gain, natural log
TINT_SEA = 0.15
CAP_FRAME, MIN_FRAME_PX = 0.3, 60
CHANGED = 0.25  # a pixel this much brighter or darker than its neighbours' winters is a change
LAND_RED = 70.0  # display level of red above which the neighbours show land


def neighbours(region: str, year: int) -> list[list[int]]:
    """Groups of winters; the reference is the mean of the groups' medians."""
    off = OFF[region]
    if 2013 <= year <= 2015:  # between two satellites
        return [[y for y in range(2009, 2013) if y not in off], [2017, 2018, 2019]]
    near = range(max(1986, year - 4), min(2015, year + 4) + 1)
    return [[y for y in near if y != year and y not in off]]


def mosaic(path: Path, region: str) -> tuple[np.ndarray, tuple[int, int]]:
    """The layer at zoom 9, (H, W, 3) display levels with NaN outside, and its first tile."""
    from pmtiles.reader import MmapSource, Reader

    b = c.REGIONS[region]
    x0, x1 = c._tile_x(b[0], Z), c._tile_x(b[2], Z)
    y0, y1 = c._tile_y(b[3], Z), c._tile_y(b[1], Z)
    out = np.full(((y1 - y0 + 1) * 256, (x1 - x0 + 1) * 256, 3), np.nan, "float32")
    with path.open("rb") as f:
        reader = Reader(MmapSource(f))
        for x in range(x0, x1 + 1):
            for y in range(y0, y1 + 1):
                data = reader.get(Z, x, y)
                if data is None:
                    continue
                a = np.asarray(Image.open(io.BytesIO(data)).convert("RGBA")).astype("float32")
                part = a[..., :3].copy()
                part[a[..., 3] < 250] = np.nan
                t, left = (y - y0) * 256, (x - x0) * 256
                out[t : t + 256, left : left + 256] = part
    return out, (x0, y0)


def _blur(v: np.ndarray, s: float) -> np.ndarray:
    """Gaussian; a wide one on a thinned picture, which is as smooth and many times faster."""
    k = int(s // 6)
    if k < 2:
        return gaussian_filter(v, s, mode="nearest")
    h, w = v.shape
    full = np.pad(v, ((0, -h % k), (0, -w % k)), mode="edge")
    thin = full.reshape(full.shape[0] // k, k, full.shape[1] // k, k).mean((1, 3))
    thin = gaussian_filter(thin, s / k, mode="nearest").astype("float32")
    size = (full.shape[1], full.shape[0])
    return np.asarray(Image.fromarray(thin).resize(size, Image.Resampling.BILINEAR))[:h, :w]


def _smooth(v: np.ndarray, w: np.ndarray, s: float) -> np.ndarray:
    top = _blur((np.where(w > 0, v, 0) * w).astype("float32"), s)
    return top / np.maximum(_blur(w, s), 1e-6)


def _far(v: np.ndarray, w: np.ndarray, s: float) -> np.ndarray:
    """Smoothed; where nothing votes within reach, a wider and wider mean."""
    out = _smooth(v, w, s)
    for k in (4, 16):
        seen = _blur(w, s * k / 2) > 0.02
        near = _blur(w, s) > 0.02
        wide = _smooth(v, w, s * k)
        out = np.where(near, out, np.where(seen, wide, out if k == 4 else wide))
    return out


def gains(
    t: np.ndarray, ref: np.ndarray, soon: np.ndarray, *, land_too: bool, sea_too: bool, hazy: bool
) -> dict[str, np.ndarray]:
    ok = np.isfinite(t).all(-1) & np.isfinite(ref).all(-1)
    r, u = np.nan_to_num(ref), np.nan_to_num(t)
    lr = np.log((r + SOFT) / (u + SOFT))
    light = lr.mean(-1)
    land = r[..., 0] > LAND_RED
    out = {}
    for name, mask, s, cap in (
        ("land", land, CHROMA_PX, CAP_LAND),
        ("sea", ~land, SEA_PX, CAP_SEA),
    ):
        w = (ok & mask & (u.max(-1) < 252)).astype("float32")
        if w.sum() < 500 or not land_too:
            out[name] = np.zeros((*light.shape, 3), "float16")
            continue
        mid = np.median(light[w > 0])
        w *= np.exp(-(((light - mid) / (CHANGED if name == "land" else 2 * CHANGED)) ** 2))
        even = _far(light, w, LIGHT_PX if name == "land" else SEA_PX)
        tint = np.stack([_far(lr[..., i] - light, w, s) for i in range(3)], -1)
        if name == "sea":  # the open sea's tint turned harbours red
            tint = np.clip(tint, -TINT_SEA, TINT_SEA)
        else:  # an island far from the land that voted keeps its own colour
            tint = tint * np.clip(_blur(w, s) / 0.15, 0, 1)[..., None]
        out[name] = np.clip(even[..., None] + tint, -cap, cap).astype("float16")
    if hazy:
        out["mid"], out["flat"] = _contrast(u, r, ok & land)
    # Open sea: dark in the neighbours, and nothing but sea next to it. Where land rises in the next winters
    # the dredgers are at work already, and their traces stay.
    deep = sea_too & ok & (r[..., 0] < 50) & (r[..., 1] < 85) & (r[..., 2] < 105)
    out["open"] = gaussian_filter(
        minimum_filter(deep & ~maximum_filter(soon, size=3), size=3).astype("float32"), 1
    ).astype("float16")
    wd = (ok & (r[..., 0] < 50) & (r[..., 1] < 85)).astype("float32")
    out["water"] = np.stack([_far(r[..., i], wd, 5) for i in range(3)], -1).astype("float16")
    return out


def _contrast(u: np.ndarray, r: np.ndarray, land: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """The winter's own level over kilometres, and how much flatter it is than its neighbours."""
    w, s = land.astype("float32"), 10

    def spread(v: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
        m = _far(v, w, s)
        return m, np.sqrt(np.maximum(_far((v - m) ** 2, w, s), 1))

    mid, own = spread(u.mean(-1))
    ratio = spread(r.mean(-1))[1] / own
    return mid.astype("float16"), np.clip(ratio, 1, 1.5).astype("float16")


def build(region: str, year: int, tiles: Path, target: Path) -> None:
    t, origin = mosaic(tiles / f"{region}_{year}.pmtiles", region)
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        ref = np.mean(
            [
                np.nanmedian([mosaic(tiles / f"{region}_{y}.pmtiles", region)[0] for y in group], 0)
                for group in neighbours(region, year)
            ],
            0,
        )
    target.parent.mkdir(parents=True, exist_ok=True)
    later = [y for y in range(year + 1, min(2015, year + 4) + 1) if y not in OFF[region]]
    reds = [mosaic(tiles / f"{region}_{y}.pmtiles", region)[0][..., 0] for y in later]
    soon = (
        (np.nan_to_num(np.stack(reds)) > 80).sum(0) >= min(2, len(reds))
        if reds
        else t[..., 0] > 1e9
    )
    fields = gains(
        t,
        ref,
        soon,
        land_too=year not in SEA_ONLY.get(region, ()),
        sea_too=open_sea(region, year),
        hazy=year in HAZY.get(region, ()),
    )
    fields["origin"] = np.array(origin)
    h, w = t.shape[:2]
    x, y = origin[0] * 256, origin[1] * 256
    even = apply(np.nan_to_num(t), _floats(fields), (x, y, x + w, y + h))
    even[~np.isfinite(t).all(-1)] = 0  # nothing here
    np.savez_compressed(target, **fields, even=np.clip(even + 0.5, 0, 255).astype("uint8"))


def _floats(z) -> dict:
    return {k: np.asarray(z[k]).astype("uint8" if k == "even" else "float32") for k in z}


@lru_cache(maxsize=4)
def load(path: str) -> dict | None:
    p = Path(path)
    if not p.exists():
        return None
    with np.load(p) as z:
        return _floats({k: z[k] for k in z.files})


def apply(img: np.ndarray, tone: dict, px: tuple[float, float, float, float]) -> np.ndarray:
    """(H, W, 3) display levels, not clipped if the caller has them so; ``px``: left, top, right, bottom
    in world pixels at zoom 9. Returns float."""
    h, w = img.shape[:2]
    x0, y0 = tone["origin"] * 256
    xs = px[0] + (np.arange(w) + 0.5) * (px[2] - px[0]) / w - x0 - 0.5
    ys = px[1] + (np.arange(h) + 0.5) * (px[3] - px[1]) / h - y0 - 0.5
    # Sampled on a coarse net and enlarged: the fields are smooth, the picture is not.
    step = 8 if min(h, w) >= 64 else 1
    gx = np.linspace(xs[0], xs[-1], w // step + 2)
    gy = np.linspace(ys[0], ys[-1], h // step + 2)
    net = np.stack(np.meshgrid(gy, gx, indexing="ij"))

    def at(a: np.ndarray) -> np.ndarray:
        v = map_coordinates(a, net, order=1, mode="nearest").astype("float32")
        im = Image.fromarray(v, "F").resize((w, h), Image.Resampling.BILINEAR)
        return np.asarray(im)

    v = img[..., :3].astype("float32")
    red = v[..., 0]
    k = np.clip((red - 35) / 45, 0, 1)
    # Water: nearly black, or blue without being bright in red. Sand, roofs and grey breakwaters are neither.
    water = np.maximum(
        np.clip((60 - v.max(-1)) / 15, 0, 1),
        np.clip((v[..., 2] - red - 12) / 12, 0, 1) * np.clip((140 - red) / 30, 0, 1),
    )
    wet = at(tone["open"]) * water
    if "flat" in tone:  # around the local level, so a hue stays a hue
        light = v.mean(-1)
        mid = at(tone["mid"])
        lift = np.where(light > 25, (at(tone["flat"]) - 1) * (light - mid) * k, 0)
        v = v * np.clip((light + lift) / np.maximum(light, 1), 0.5, 1.6)[..., None]
    out = np.empty_like(v)
    for i in range(3):
        g = at(tone["land"][..., i]) * k + at(tone["sea"][..., i]) * (1 - k)
        x = (np.maximum(v[..., i], 0) + SOFT) * np.exp(g) - SOFT
        out[..., i] = x * (1 - wet) + at(tone["water"][..., i]) * wet
    return out


def even_out(rgb: np.ndarray, look: dict, year: int, bbox) -> np.ndarray:
    """A frame's (3, H, W) reflectance on the common scale (look.to_common), before the stretch: highlights
    the stretch would clip come back with a gain below one."""
    from .look import _px, limits

    tone = load(str(Path(look["dir"]) / "tone" / f"{year}.npz"))
    if tone is None:
        return rgb
    lo, hi = (v.reshape(3, 1, 1) for v in limits(look))
    img = ((rgb - lo) / (hi - lo) * 255).transpose(1, 2, 0)
    left, top = _px(bbox[0], bbox[3], Z)
    right, bottom = _px(bbox[2], bbox[1], Z)
    new = apply(img, tone, (left, top, right, bottom))
    new = _to_layer(new, tone, (left, top, right, bottom)).transpose(2, 0, 1)
    return np.maximum(new / 255 * (hi - lo) + lo, 1e-4).astype("float32")


def _to_layer(img: np.ndarray, tone: dict, px: tuple[float, float, float, float]) -> np.ndarray:
    """A frame of other scenes than the layer's took gains that were not made for it: its land and its
    sea, each as a whole, go to the layer's levels after the gains."""
    w, h = max(2, round(px[2] - px[0])), max(2, round(px[3] - px[1]))
    x0, y0 = (int(v) for v in tone["origin"] * 256)
    x, y = round(px[0]) - x0, round(px[1]) - y0
    there = tone["even"][max(y, 0) : y + h, max(x, 0) : x + w].astype("float32")
    if there.shape[:2] != (h, w):
        return img
    here = np.stack(
        [
            np.asarray(
                Image.fromarray(np.clip(img[..., i], 0, 255).astype("float32")).resize(
                    (w, h), Image.Resampling.BOX
                )
            )
            for i in range(3)
        ],
        -1,
    )
    seen = there.max(-1) > 0
    k = np.clip((img[..., 0] - 35) / 45, 0, 1)[..., None]
    g = np.zeros((2, 3), "float32")
    for n, mask in enumerate((there[..., 0] > LAND_RED, there[..., 0] < 50)):
        m = seen & mask & (here.max(-1) < 252)
        if m.sum() >= MIN_FRAME_PX:
            a, b = np.median(there[m], 0), np.median(here[m], 0)
            g[n] = np.clip(np.log((a + SOFT) / (b + SOFT)), -CAP_FRAME, CAP_FRAME)
    return (np.maximum(img, 0) + SOFT) * np.exp(g[0] * k + g[1] * (1 - k)) - SOFT
