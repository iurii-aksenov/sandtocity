"""Frames of the UAE 55 film: the whole country and its coast, one picture per winter.

    uv run python scripts/uae_film.py                       # every frame, all three cameras
    uv run python scripts/uae_film.py --only 1986,2026      # a few years, for a look

Reads the regional layers already built for the map (apps/web/public/tiles/<region>_<year>.pmtiles,
country_layer.py) and writes apps/web/public/samples/uae55/{wide,mid,coast}[-s]/<year>.webp (not in git;
upload with scripts/media.sh r2, then bump FILM_V in apps/web/src/lib/uae55-film.ts).

The layers were made for a close view of one region. Side by side at country scale they flicker:
each region and winter has its own cast, and the sea changes with the tide. So every layer is first
matched to one picture of the country, then each pixel takes the median of the five winters around
it. A median keeps a step (desert, then city) where it happened and drops one-off haze and seams.
"""

from __future__ import annotations

import argparse
import io
import math
from pathlib import Path

import numpy as np
from PIL import Image
from pmtiles.reader import MmapSource, Reader
from scipy.ndimage import gaussian_filter, minimum_filter

ROOT = Path(__file__).resolve().parents[2]
TILES = ROOT / "apps/web/public/tiles"
OUT = ROOT / "apps/web/public/samples/uae55"

YEARS = range(1986, 2027)
# Bottom to top, as on the map (CITY_LAYERS): box, and the degrees its edge fades over.
REGIONS = {
    "abu_dhabi": ((51.55, 22.6, 56.0, 24.95), 0.10),
    "east": ((56.0, 24.65, 56.45, 25.65), 0.10),
    "north": ((55.45, 25.45, 56.2, 26.1), 0.08),
    "dubai": ((54.85, 24.75, 56.05, 25.45), 0.12),
}
# The layer under the regions: the Gulf to the north, Oman and Musandam. One year, it never changes.
BASE = "uae_2000"
# Cameras: box and tile zoom, the width of the full and the small picture. Each is as sharp as the
# screen needs while it is the one in front: the full set on a 1440 px Retina laptop (about 510,
# 960 and 1430 px a degree at the start, the middle and the end), the small set on a phone (150,
# 320, 510). The wide box reaches 56.95° E: the 2000 base is cut from whole chunks and has the Gulf
# of Oman out to there, so Fujairah's shore is in the picture, not in its fade.
WIDE = ((51.5, 22.6, 56.95, 26.15), 10, 2450, 1050)
# On the way down: from about 2000 to 2009 the view is this box, too close for the wide picture.
MID = ((52.8, 23.7, 56.45, 25.9), 11, 2850, 1200)
COAST = ((53.6, 24.05, 56.05, 25.65), 11, 2700, 1150)
# MID and COAST are laid over the wide picture, fading in over this share of their width at each
# edge. uae55-film.ts draws a layer under them only where it can show (EDGE there).
EDGE = 0.08
# The wide picture as it is written: the layers end where the country does, so past them the last
# pixels are smeared on and fade to black. These boxes (this one, MID and COAST) and EDGE must
# match uae55-film.ts.
PADDED = (51.1, 22.3, 57.25, 26.5)
WINDOW = 2
# Open sea varies by a few levels of green from winter to winter (tide, haze); built-up water by tens.
SEA_SPREAD = 7.0


def xy(lon: float, lat: float, z: int) -> tuple[float, float]:
    n = 256 * 2**z
    return (lon + 180) / 360 * n, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n


def size(bbox, z):
    x0, y0 = xy(bbox[0], bbox[3], z)
    x1, y1 = xy(bbox[2], bbox[1], z)
    return x0, y0, round(x1 - x0), round(y1 - y0)


def mosaic(name: str, bbox, z: int) -> tuple[np.ndarray, np.ndarray] | None:
    """The layer over the box: RGB 0..255 and where it has pixels."""
    path = TILES / f"{name}.pmtiles"
    if not path.exists():
        return None
    x0, y0, w, h = size(bbox, z)
    rgb = np.zeros((h, w, 3), np.uint8)
    alpha = np.zeros((h, w), np.uint8)
    with path.open("rb") as f:
        reader = Reader(MmapSource(f))
        for tx in range(int(x0 // 256), int((x0 + w) // 256) + 1):
            for ty in range(int(y0 // 256), int((y0 + h) // 256) + 1):
                data = reader.get(z, tx, ty)
                if not data:
                    continue
                tile = np.asarray(Image.open(io.BytesIO(data)).convert("RGBA"))
                ox, oy = round(tx * 256 - x0), round(ty * 256 - y0)
                sx, sy = max(0, -ox), max(0, -oy)
                ex, ey = min(256, w - ox), min(256, h - oy)
                if ex <= sx or ey <= sy:
                    continue
                part = tile[sy:ey, sx:ex]
                rgb[oy + sy : oy + ey, ox + sx : ox + ex] = part[..., :3]
                alpha[oy + sy : oy + ey, ox + sx : ox + ex] = part[..., 3]
    return rgb, alpha >= 250


def feather(bbox, z, box, degrees: float) -> np.ndarray:
    """0 at the edge of the region's box, 1 `degrees` inside it; a hair of the edge is cut off."""
    _, _, w, h = size(bbox, z)
    lon = np.linspace(bbox[0], bbox[2], w)
    lat = np.linspace(bbox[3], bbox[1], h)  # close enough to Mercator for a fade
    cut = 0.012
    ramp = lambda d: np.clip((d - cut) / degrees, 0, 1)  # noqa: E731
    fx = np.minimum(ramp(lon - box[0]), ramp(box[2] - lon))
    fy = np.minimum(ramp(lat - box[1]), ramp(box[3] - lat))
    m = np.minimum(fx[None, :], fy[:, None])
    return (m * m * (3 - 2 * m)).astype(np.float32)


def fit(src: np.ndarray, dst: np.ndarray) -> np.ndarray:
    """Per channel dst ≈ a + b·src over the pixels that did not change: refit without the outliers."""
    out = np.zeros((3, 2))
    for c in range(3):
        x, y = src[:, c].astype(float), dst[:, c].astype(float)
        keep = np.ones(len(x), bool)
        a, b = 0.0, 1.0
        for _ in range(6):
            b, a = np.polyfit(x[keep], y[keep], 1)
            res = np.abs(y - (a + b * x))
            keep = res < max(4.0, 2.0 * np.median(res[keep]))
        out[c] = a, b
    return out


def apply(rgb: np.ndarray, coef: np.ndarray) -> np.ndarray:
    return np.clip(
        rgb.astype(np.float32) * coef[:, 1].astype(np.float32) + coef[:, 0].astype(np.float32),
        0,
        255,
    )


def looks() -> dict[str, np.ndarray]:
    """How to bring every layer to one look, measured once at a low zoom and used by both cameras."""
    bbox, z = WIDE[0], 8
    base, _ = mosaic(BASE, bbox, z)
    # The look of the film: Abu Dhabi as the map draws it, the median of the middle winters.
    stack = []
    inside = None
    for year in range(1996, 2012):
        rgb, ok = mosaic(f"abu_dhabi_{year}", bbox, z)
        stack.append(rgb)
        inside = ok if inside is None else inside & ok
    target = np.median(np.stack(stack), axis=0)
    # The base is a stretch of its own (clipped whites, black sea): a curve per channel, not a line.
    luts = np.zeros((3, 256))
    for c in range(3):
        q = np.linspace(0.5, 99.5, 60)
        src, dst = np.percentile(base[inside][:, c], q), np.percentile(target[inside][:, c], q)
        src, idx = np.unique(src, return_index=True)
        luts[c] = np.interp(np.arange(256), src, dst[idx])
    out: dict[str, np.ndarray] = {BASE: luts}
    ref = curve(base, luts)
    ref = np.where(inside[..., None], target, ref)
    for region in REGIONS:
        for year in YEARS:
            got = mosaic(f"{region}_{year}", bbox, z)
            if not got:
                continue
            rgb, ok = got
            out[f"{region}_{year}"] = fit(rgb[ok], ref[ok])
    return out


def curve(rgb: np.ndarray, luts: np.ndarray) -> np.ndarray:
    return np.stack([luts[c][rgb[..., c]] for c in range(3)], axis=-1).astype(np.float32)


def grade(rgb: np.ndarray) -> np.ndarray:
    """A little more depth: the film is seen on black, full screen."""
    v = rgb / 255
    v = np.clip(v, 0, 1)
    v = v + 0.10 * (v - 0.5) * (1 - np.abs(2 * v - 1)) * 2
    grey = v.mean(axis=-1, keepdims=True)
    return np.clip((grey + (v - grey) * 1.08) * 255, 0, 255)


def smooth(t: np.ndarray) -> np.ndarray:
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def edge(w: int, h: int, share: float) -> np.ndarray:
    """1 inside, fading to 0 at the edges over `share` of the width (the same pixels top and bottom)."""
    m = share * w
    x = smooth(np.minimum(np.arange(w), np.arange(w)[::-1]) / m)
    y = smooth(np.minimum(np.arange(h), np.arange(h)[::-1]) / m)
    return x[None, :] * y[:, None]


def shade(w: int, h: int, box, inner, soft: float, radius: float) -> np.ndarray:
    """1 inside the rounded `inner` box, half at its edge, 0 `soft` degrees outside it."""
    lon = np.linspace(box[0], box[2], w)[None, :]
    lat = np.linspace(box[3], box[1], h)[:, None]
    qx = np.abs(lon - (inner[0] + inner[2]) / 2) - ((inner[2] - inner[0]) / 2 - radius)
    qy = np.abs(lat - (inner[1] + inner[3]) / 2) - ((inner[3] - inner[1]) / 2 - radius)
    out = (
        np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - radius
    )
    return smooth((soft - out) / (2 * soft))


def level(year: np.ndarray, whole: np.ndarray) -> np.ndarray:
    """The wide, slow colour casts of one winter (its region's season, its sensor) against all the
    others. What was built is local and far off in colour, so it hardly weighs here and stays."""
    step = max(1, year.shape[1] // 300)
    d = (whole[::step, ::step] - year[::step, ::step]).astype(np.float32)
    weight = np.exp(-((np.abs(d).max(axis=-1) / 14) ** 2)) + 1e-3
    sigma = 16
    norm = gaussian_filter(weight, sigma)
    out = np.empty_like(year, dtype=np.float32)
    for c in range(3):
        shift = gaussian_filter(d[..., c] * weight, sigma) / norm
        out[..., c] = np.asarray(
            Image.fromarray(shift).resize((year.shape[1], year.shape[0]), Image.BICUBIC)
        )
    return out


def pad(im: np.ndarray, bbox, box, width: int) -> np.ndarray:
    """The picture on a bigger box, its edges smeared outwards."""
    x0, y0, w, _ = size(bbox, 9)
    k = width / w
    bx, by, bw, bh = size(box, 9)
    left, top = round((x0 - bx) * k), round((y0 - by) * k)
    right, bottom = round(bw * k) - left - im.shape[1], round(bh * k) - top - im.shape[0]
    out = np.pad(im, ((top, bottom), (left, right), (0, 0)), mode="edge").astype(np.float32)
    soft = gaussian_filter(out, (40, 40, 0))
    inside = np.zeros(out.shape[:2], np.float32)
    inside[top + 6 : top + im.shape[0] - 6, left + 6 : left + im.shape[1] - 6] = 1
    inside = np.clip(gaussian_filter(inside, 4) * 2 - 1, 0, 1)[..., None]
    return out * inside + soft * (1 - inside)


def render(camera: str, spec, coefs, only: set[int] | None, out: Path) -> None:
    bbox, z, width, small = spec
    _, _, w, h = size(bbox, z)
    height = round(h * width / w)
    masks = {r: feather(bbox, z, box, d) for r, (box, d) in REGIONS.items()}
    base = curve(mosaic(BASE, bbox, z if z <= 12 else 12)[0], coefs[BASE])

    def shrink(a: np.ndarray) -> np.ndarray:
        im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
        return np.asarray(im.resize((width, height), Image.LANCZOS))

    # Every winter, one look, at the size it is shown: the stack fits in memory.
    stack = np.zeros((len(YEARS), height, width, 3), np.uint8)
    last: dict[str, tuple[np.ndarray, np.ndarray]] = {}
    for i, year in enumerate(YEARS):
        im = base.copy()
        for region, mask in masks.items():
            if not mask.any():
                continue
            key = f"{region}_{year}"
            got = mosaic(key, bbox, z)
            if got:
                last[region] = (apply(got[0], coefs[key]), got[1])
            if region not in last:
                continue
            rgb, ok = last[region]
            m = (mask * ok)[..., None]
            im = im * (1 - m) + rgb * m
        stack[i] = shrink(im)
        print(camera, year, flush=True)

    whole = np.median(stack, axis=0).astype(np.float32)
    for i in range(len(YEARS)):
        im = stack[i].astype(np.float32)
        stack[i] = np.clip(im + level(im, whole), 0, 255).astype(np.uint8)

    # Open sea: the same in every winter. Kept clear of anything that was land in any of them, so
    # an island made later never shows through before its time. Bluish is not enough: an island of
    # The World or the Palm's breakwater is narrower than a pixel of the wide picture and reads as
    # water every year, yet it comes and stays; there the winters differ, so steady water only.
    r, b = stack[..., 0].astype(np.int16), stack[..., 2].astype(np.int16)
    g = stack[..., 1]
    mean = g.mean(axis=0, dtype=np.float32)
    spread = np.sqrt(sum((g[i] - mean) ** 2 for i in range(len(YEARS))) / len(YEARS))
    bluish = ((b - r) > 12).mean(axis=0) > 0.97
    wet = bluish & (spread < SEA_SPREAD)
    print(
        camera,
        f"open sea {wet.mean():.1%}, {(bluish & ~wet).mean():.2%} left out as changing",
        flush=True,
    )
    away = minimum_filter(wet, size=max(5, width // 120))
    sea = np.clip(gaussian_filter(away.astype(np.float32), width / 900), 0, 1)[..., None]

    for i, year in enumerate(YEARS):
        if only and year not in only:
            continue
        near = stack[max(0, i - WINDOW) : i + WINDOW + 1]
        im = np.median(near, axis=0)
        im = grade(im * (1 - sea) + whole * sea)
        if camera == "wide":
            im = pad(im, bbox, PADDED, width)
            fade = shade(im.shape[1], im.shape[0], PADDED, bbox, 0.26, 0.7)
        else:
            fade = edge(width, height, EDGE)
        if camera == "wide":
            # On black: the page behind it is black too.
            pic = Image.fromarray((im * fade[..., None]).astype(np.uint8))
        else:
            # Laid over the wide picture: a soft edge.
            pic = Image.fromarray(np.dstack([im, fade * 255]).astype(np.uint8), "RGBA")
        for suffix, px in (("", width), ("-s", small)):
            folder = out / f"{camera}{suffix}"
            folder.mkdir(parents=True, exist_ok=True)
            shown = (
                pic
                if not suffix
                else pic.resize((px, round(pic.height * px / pic.width)), Image.LANCZOS)
            )
            shown.save(
                folder / f"{year}.webp",
                quality=72 if camera == "wide" else 66,
                method=6,
                alpha_quality=100,
            )


def main() -> None:
    global TILES
    ap = argparse.ArgumentParser()
    ap.add_argument("--tiles", type=Path, default=TILES)
    ap.add_argument("--out", type=Path, default=OUT)
    ap.add_argument(
        "--only", help="years to write, comma separated (all are read: the median needs them)"
    )
    ap.add_argument("--camera", choices=("wide", "mid", "coast"))
    args = ap.parse_args()
    TILES = args.tiles
    only = {int(y) for y in args.only.split(",")} if args.only else None
    coefs = looks()
    for camera, spec in (("wide", WIDE), ("mid", MID), ("coast", COAST)):
        if args.camera in (None, camera):
            render(camera, spec, coefs, only, args.out)


if __name__ == "__main__":
    main()
