"""The 15 m panchromatic band of Landsat 7 and 8 over a region's chunks, at twice their grid.

Landsat Collection 1 Level-1 on Google's public bucket, anonymous; Planetary Computer has no
panchromatic band. Landsat 4 and 5 never carried one and the bucket ends in 2021, so years before
2000 have none. Only the detail is used (detail.add_pan), so the digital numbers stay as they are.
scripts/fetch_pan.py does the same for the place frames.
"""

from __future__ import annotations

import json
import logging
import os
import urllib.request
import warnings
from concurrent.futures import ThreadPoolExecutor
from functools import cache
from pathlib import Path

import numpy as np
from scipy import ndimage

from . import country as c
from . import sources as src
from .config import Area, season_range

log = logging.getLogger(__name__)

BUCKET = "https://storage.googleapis.com/gcp-public-data-landsat"
LIST = "https://storage.googleapis.com/storage/v1/b/gcp-public-data-landsat/o"
FIRST, LAST = 2000, 2015
MIN_SCENES = 3
# The clearest ones: a winter of Landsat 8 has 46 scenes of 260 MB, and ten make the same median.
MAX_SCENES = 10
GRID = 2  # the pan grid over the chunk grid: 19 m over 38 m
FILL, CLOUD = 1, 16  # BQA bits, Collection 1
SLC_OFF = range(2003, 2013)  # winters of Landsat 7 with missing stripes


@cache
def scenes(sensor: str, path: int, row: int) -> tuple[str, ...]:
    """Every Tier 1 precision scene of a path/row, as bucket/…/SCENE prefixes."""
    url = f"{LIST}?prefix={sensor}/01/{path:03d}/{row:03d}/&delimiter=/&maxResults=1000&fields=prefixes"
    with urllib.request.urlopen(url, timeout=60) as r:  # noqa: S310 - fixed https host
        prefixes = json.load(r).get("prefixes", [])
    names = (p.rstrip("/") for p in prefixes)
    return tuple(f"{p}/{p.split('/')[-1]}" for p in names if "L1TP" in p and p.endswith("_T1"))


def _path_rows(area: Area) -> list[tuple[int, int]]:
    items = src.search("planetary", src.LANDSAT_L2, area, "2014-01-01/2014-12-31", max_cloud=40)
    return sorted(
        {
            (int(i.properties["landsat:wrs_path"]), int(i.properties["landsat:wrs_row"]))
            for i in items
            if i.properties.get("landsat:wrs_type", "2") == "2"
        }
    )


@cache
def _cloud(scene: str) -> float:
    """Cloud cover over land, per cent, from the scene's own metadata."""
    with urllib.request.urlopen(f"{BUCKET}/{scene}_MTL.txt", timeout=60) as r:  # noqa: S310
        for line in r.read().decode().splitlines():
            if line.strip().startswith("CLOUD_COVER ="):
                return float(line.split("=")[1])
    return 100.0


def _clearest(todo: list[str], rows: list[tuple[int, int]]) -> list[str]:
    """MAX_SCENES of every path/row that meets the chunk: each covers another part of it."""
    with ThreadPoolExecutor(16) as pool:
        cloud = dict(zip(todo, pool.map(_cloud, todo), strict=True))
    out: list[str] = []
    for path, row in rows:
        mine = [s for s in todo if f"_{path:03d}{row:03d}_" in s and cloud[s] < 40]
        out += sorted(mine, key=lambda s: cloud[s])[:MAX_SCENES]
    return out


def _read(scene: str, gbox) -> np.ndarray | None:
    import rasterio
    from rasterio.vrt import WarpedVRT
    from rasterio.warp import Resampling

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
    return np.where(ok, out[0], np.nan).astype("float32") if ok.mean() > 0.05 else None


def chunk(year: int, x: int, y: int, workers: int = 8) -> np.ndarray | None:
    """The winter's band over one chunk, or None when too few scenes saw it."""
    area = Area(f"pan_{x}_{y}", f"pan chunk {x}/{y}", c._tile_lonlat(x, y, c.CHUNK_Z))
    gbox = c._geobox(x, y).zoom_to((c.CHUNK_PX * GRID, c.CHUNK_PX * GRID))
    sensor = "LE07" if year < 2013 else "LC08"
    got: list[np.ndarray] = []
    rows = _path_rows(area)
    for w in (season_range(year), f"{year}-01-01/{year}-12-31"):
        a, b = (d.replace("-", "") for d in w.split("/"))
        todo = [
            s
            for pr in rows
            for s in scenes(sensor, *pr)
            if a <= s.split("/")[-1].split("_")[3] <= b
        ]
        todo = _clearest(todo, rows)
        with ThreadPoolExecutor(workers) as pool:
            got = [g for g in pool.map(lambda s: _read(s, gbox), todo) if g is not None]
        if len(got) >= MIN_SCENES:
            break
    if len(got) < MIN_SCENES:
        log.info("pan %s %s/%s: only %d scenes", year, x, y, len(got))
        return None
    stack = np.stack(got)
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")  # all-NaN pixels
        ref = np.nanmedian(stack, axis=0)
        for i, v in enumerate(stack):  # sun and haze differ: one line per scene onto the median
            m = np.isfinite(v) & np.isfinite(ref)
            if m.sum() > 1000 and v[m].std() > 0:
                k, q = np.polyfit(v[m], ref[m], 1)
                stack[i] = v * k + q
        med = np.nanmedian(stack, axis=0)
    log.info("pan %s %s/%s: %d scenes, %.0f%%", year, x, y, len(got), np.isfinite(med).mean() * 100)
    return med.astype("float32")


def build_chunk(year: int, x: int, y: int, out_dir: Path) -> None:
    path = out_dir / f"{x}_{y}.npy"
    if path.exists():
        return
    band = chunk(year, x, y)
    if band is None:
        return
    out_dir.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name(path.name + ".part")
    with tmp.open("wb") as f:
        np.save(f, band)
    tmp.replace(path)


def setup() -> None:
    os.environ.setdefault("GDAL_DISABLE_READDIR_ON_OPEN", "EMPTY_DIR")
    os.environ.setdefault("GDAL_HTTP_TIMEOUT", "60")
    os.environ.setdefault("GDAL_HTTP_MAX_RETRY", "3")
    logging.getLogger("rasterio").setLevel(logging.ERROR)


def build_chunks(year: int, out_dir: Path, bbox) -> None:
    if not FIRST <= year <= LAST:
        return
    setup()
    for x, y in c.chunks(bbox):
        build_chunk(year, x, y, out_dir)


# Collection 1 (this band) and Collection 2 (the colour, re-registered to Sentinel-2) lie 10-30 m
# apart over the UAE, mostly east-west: drawn together, roads and roofs came out doubled.
ALIGN_WINDOW_M = 9_000  # one phase correlation per window this wide, half-overlapping
ALIGN_MAX_M = 60  # a larger shift is a wrong match
ALIGN_SNR = 10  # the correlation peak over the noise of the rest of the surface
ALIGN_PLANE = 6  # windows needed for a tilted shift; fewer give one shift for all


def _edges(v: np.ndarray, metres: float) -> np.ndarray:
    """Streets and buildings at the band's own size: no light and shade, no pixel noise."""
    v = ndimage.gaussian_filter(v, 19 / metres)
    v = v - ndimage.gaussian_filter(v, 150 / metres)
    return v * np.outer(np.hanning(v.shape[0]), np.hanning(v.shape[1]))


def _shift(a: np.ndarray, b: np.ndarray, metres: float) -> tuple[float, float] | None:
    """(dy, dx) in pixels with a(y, x) ≈ b(y - dy, x - dx), to a tenth of a pixel; None if unsure."""
    f = np.fft.fft2(_edges(a, metres)) * np.conj(np.fft.fft2(_edges(b, metres)))
    r = np.fft.ifft2(f / (np.abs(f) + 1e-9)).real
    i, j = np.unravel_index(np.argmax(r), r.shape)
    if r[i, j] < ALIGN_SNR * r.std():
        return None
    out = []
    for k, n, lo, hi in (
        (i, r.shape[0], r[i - 1, j], r[(i + 1) % r.shape[0], j]),
        (j, r.shape[1], r[i, j - 1], r[i, (j + 1) % r.shape[1]]),
    ):
        den = lo - 2 * r[i, j] + hi
        out.append((k if k < n // 2 else k - n) + (0.5 * (lo - hi) / den if den else 0.0))
    return out[0], out[1]


def align(band: np.ndarray, lum: np.ndarray, metres: float, inner: int = 0) -> np.ndarray:
    """The band moved onto the colour's brightness ``lum`` (same grid, ``metres`` a pixel).

    Phase correlation of the edges in windows of ALIGN_WINDOW_M, then a plane through the shifts
    (a chunk is 80 km; the misfit was a few metres) or one shift where few windows match. Open sea
    and empty desert give no match: with none the band stays. ``inner``: a margin round both that
    is not measured (the band's is mirrored, the colour's is the neighbour)."""
    h, w = band.shape
    seen = np.isfinite(band)
    p = np.where(seen, band, np.nanmedian(band) if seen.any() else 0).astype("float32")
    q = np.where(np.isfinite(lum), lum, np.nanmedian(lum)).astype("float32")
    y0, y1, x0, x1 = inner, h - inner, inner, w - inner
    n = 2 ** int(np.log2(max(min(ALIGN_WINDOW_M / metres, y1 - y0, x1 - x0), 2)))
    if n < 32:
        return band
    pts = []
    for y in range(y0, y1 - n + 1, n // 2):
        for x in range(x0, x1 - n + 1, n // 2):
            win = (slice(y, y + n), slice(x, x + n))
            if seen[win].mean() < 0.8 or not np.isfinite(lum[win]).mean() >= 0.8:
                continue
            s = _shift(q[win], p[win], metres)
            if s and np.hypot(*s) * metres <= ALIGN_MAX_M:
                pts.append((y + n / 2, x + n / 2, *s))
    if not pts:
        return band
    a = np.array(pts)
    if len(a) >= ALIGN_PLANE:
        m = np.c_[np.ones(len(a)), a[:, 0] / h, a[:, 1] / w]
        for _ in range(2):  # once more without the windows far off the first plane
            ky = np.linalg.lstsq(m, a[:, 2], rcond=None)[0]
            kx = np.linalg.lstsq(m, a[:, 3], rcond=None)[0]
            bad = np.hypot(a[:, 2] - m @ ky, a[:, 3] - m @ kx) * metres > 10
            if bad.all() or not bad.any() or len(a) - bad.sum() < ALIGN_PLANE:
                break
            a, m = a[~bad], m[~bad]
    else:
        ky = np.array([np.median(a[:, 2]), 0, 0])
        kx = np.array([np.median(a[:, 3]), 0, 0])
    gy, gx = np.mgrid[0:h, 0:w].astype("float32")
    fy = ky[0] + ky[1] * gy / h + ky[2] * gx / w
    fx = kx[0] + kx[1] * gy / h + kx[2] * gx / w
    log.info(
        "pan moved %+.1f m east, %+.1f m south (%d windows)",
        float(fx.mean()) * metres,
        float(fy.mean()) * metres,
        len(a),
    )
    src_yx = [gy - fy, gx - fx]
    del gy, gx, fy, fx
    out = ndimage.map_coordinates(p, src_yx, order=3, mode="nearest")
    kept = ndimage.map_coordinates(seen.astype("float32"), src_yx, order=1, mode="nearest") > 0.5
    return np.where(kept, out, np.nan).astype(band.dtype)


def clean(band: np.ndarray, year: int) -> np.ndarray:
    """The band without the dark dashes along the edges of Landsat 7's missing stripes: there the
    warp mixed the empty pixels in. They are one row high and several pixels long; a pixel darker than
    both the one above and the one below, in a run, takes the darker of the two. Where a dash steps
    down a row its ends overlap, and along a stripe no scene filled the dashes break up: what is left
    there are dots, filled too. A road is neither."""
    if year not in SLC_OFF:
        return band

    def closed(size: tuple[int, int]) -> np.ndarray:
        """Dark features filled from both sides; NaN where a side is empty."""
        p = np.where(np.isfinite(band), band, -np.inf)
        out = ndimage.grey_closing(p, size=size)
        return np.where(np.isfinite(out), out, np.nan)

    seen = np.isfinite(band)
    # Above and below, or the one that is there at the edge of a stripe still empty.
    p = np.where(seen, band, np.inf)
    up, down = np.roll(p, 1, axis=0), np.roll(p, -1, axis=0)
    up[0] = down[-1] = np.inf
    side = np.minimum(up, down)
    with np.errstate(invalid="ignore"):
        dash = seen & np.isfinite(side) & (band < side * 0.94)
        dash = ndimage.binary_opening(dash, np.ones((1, 3), bool))
        ends = ndimage.binary_dilation(dash, np.ones((3, 5), bool))
        ends |= ndimage.binary_dilation(~seen, np.ones((5, 3), bool))  # by a stripe still empty
        band = np.where(dash, side, band)
        for _ in range(2):
            side = np.fmin(closed((5, 1)), closed((1, 5)))
            band = np.where(ends & seen & (band < side * 0.95), side, band)
        # Along a stripe no scene filled the edge is stepped and speckled: leave it to the colour.
        band = np.where(ndimage.binary_dilation(~seen, np.ones((7, 3), bool)), np.nan, band)
    return band
