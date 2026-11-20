"""Whole-country "then" layer: one Landsat winter over the UAE as raster PMTiles.

The story frames cover 31 small boxes. This layer fills the rest of the country on the old
side of the swipe, so an address outside every box still shows how it looked.

Built straight on the Web Mercator tile grid: one chunk is one zoom-9 tile, 2048 px at the
zoom-12 pixel size (38 m on the grid, about 35 m on the ground at the UAE's latitude, close to
Landsat's 30 m). Chunks are cached in data/uae/then_<year>/, so a stopped run resumes.
"""

from __future__ import annotations

import io
import logging
import math
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image

from . import rasterops as ro
from . import sources as src
from .config import Area, season_range

log = logging.getLogger(__name__)

# Land and coast of the UAE with a margin (lon_min, lat_min, lon_max, lat_max).
UAE_BBOX = (51.5, 22.6, 56.45, 26.15)
# Dubai from Jebel Ali to the Sharjah line and inland past Al Qudra: a layer for every winter.
DUBAI_BBOX = (54.85, 24.75, 55.65, 25.37)
REGIONS = {"uae": UAE_BBOX, "dubai": DUBAI_BBOX}
CHUNK_Z = 9
MAX_Z = 12
MIN_Z = 6
CHUNK_PX = 256 * 2 ** (MAX_Z - CHUNK_Z)
WORLD = 2 * 20037508.342789244
RGB = ("red", "green", "blue")


def _query(year: int) -> dict:
    """Landsat 4/5 to 2012 (Landsat 7 too: before June 2003 whole, after it striped, used only
    where nothing else covers a pixel); Landsat 8/9 from 2013."""
    if year >= 2013:
        platforms = ["landsat-8", "landsat-9"]
    elif year >= 1999:
        platforms = ["landsat-5", "landsat-7"]
    else:
        platforms = ["landsat-4", "landsat-5"]
    return {"platform": {"in": platforms}, "landsat:collection_category": {"in": ["T1"]}}


def _tile_x(lon: float, z: int) -> int:
    return int((lon + 180) / 360 * 2**z)


def _tile_y(lat: float, z: int) -> int:
    r = math.radians(lat)
    return int((1 - math.log(math.tan(r) + 1 / math.cos(r)) / math.pi) / 2 * 2**z)


def _tile_lonlat(x: int, y: int, z: int) -> tuple[float, float, float, float]:
    n = 2**z
    lon0, lon1 = x / n * 360 - 180, (x + 1) / n * 360 - 180

    def lat(t: int) -> float:
        return math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * t / n))))

    return lon0, lat(y + 1), lon1, lat(y)


def chunks(bbox: tuple[float, float, float, float] = UAE_BBOX) -> list[tuple[int, int]]:
    lon0, lat0, lon1, lat1 = bbox
    xs = range(_tile_x(lon0, CHUNK_Z), _tile_x(lon1, CHUNK_Z) + 1)
    ys = range(_tile_y(lat1, CHUNK_Z), _tile_y(lat0, CHUNK_Z) + 1)
    return [(x, y) for y in ys for x in xs]


def _geobox(x: int, y: int):
    from affine import Affine
    from odc.geo.geobox import GeoBox

    size = WORLD / 2**CHUNK_Z
    res = size / CHUNK_PX
    x0 = -WORLD / 2 + x * size
    y1 = WORLD / 2 - y * size
    return GeoBox((CHUNK_PX, CHUNK_PX), Affine(res, 0, x0, 0, -res, y1), "EPSG:3857")


# Cap on scenes per window, least cloudy first (None: all). The whole country every year with
# every scene would take days; over desert ten clear passes make the same median.
MAX_SCENES: int | None = None

# Landsat 7 after the scan-line corrector failed: gaps up to ~14 px wide between scan lines.
SLC_OFF = np.datetime64("2003-05-31")
GAP_PX = 16
QA_FILL_BIT = 0
QA_WATER_BIT = 7


def _fill_water_gaps(bands: list[np.ndarray], qa: np.ndarray, clear: np.ndarray) -> None:
    """Close SLC-off gaps over water from the same scene, in place.

    Over land the other passes of the year fill the gaps well. Over the sea they do not: water
    changes from pass to pass (glint, haze, turbidity), so a gap filled from another date shows as
    a stripe. Water is smooth enough to take the nearest pixel of the same scene instead.
    """
    from scipy import ndimage

    for t in range(qa.shape[0]):
        present = (qa[t] >> QA_FILL_BIT) & 1 == 0
        if not present.any() or present.all():
            continue
        dist, (iy, ix) = ndimage.distance_transform_edt(~present, return_indices=True)
        near = (qa[t][iy, ix] >> QA_WATER_BIT) & 1 == 1
        gap = ~present & (dist <= GAP_PX) & near & clear[t][iy, ix]
        if not gap.any():
            continue
        for b in bands:
            b[t] = np.where(gap, b[t][iy, ix], b[t])
        clear[t] |= gap


def _composite(area: Area, window: str, gbox, year: int) -> np.ndarray | None:
    from .composites import select_landsat

    items = src.search("planetary", src.LANDSAT_L2, area, window, max_cloud=40, query=_query(year))
    if not items:
        return None
    # Striped SLC-off Landsat 7 only when there are too few whole scenes.
    items = select_landsat(items)
    if MAX_SCENES:
        items = sorted(items, key=lambda it: it.properties.get("eo:cloud_cover", 100))[:MAX_SCENES]
    stacks: list[np.ndarray] = []
    clears: list[np.ndarray] = []
    by_platform: dict[str, list] = {}
    for it in items:
        by_platform.setdefault(it.properties["platform"], []).append(it)
    for platform, its in by_platform.items():
        ds = src.load(its, [*RGB, "qa_pixel"], gbox)
        qa = ds["qa_pixel"].values.astype("uint16")
        clear = ro.landsat_clear_mask(qa)
        bands = [ro.harmonise_to_oli(b, ro.landsat_sr(ds[b].values), platform) for b in RGB]
        if platform == "landsat-7":
            striped = ds.time.values >= SLC_OFF
            if striped.any():
                sub = [b[striped] for b in bands]
                sub_clear = clear[striped]
                _fill_water_gaps(sub, qa[striped], sub_clear)
                for b, s in zip(bands, sub, strict=True):
                    b[striped] = s
                clear[striped] = sub_clear
        clears.append(clear)
        stacks.append(np.stack(bands, axis=1))
    stack = np.concatenate(stacks)  # (t, 3, y, x)
    clear = np.concatenate(clears)
    return np.stack([ro.masked_median(stack[:, i], clear, min_obs=1) for i in range(3)])


def build_chunk(year: int, x: int, y: int, out_dir: Path) -> Path:
    out_dir.mkdir(parents=True, exist_ok=True)
    path = out_dir / f"{x}_{y}.npy"
    if path.exists():
        return path
    bbox = _tile_lonlat(x, y, CHUNK_Z)
    area = Area(f"uae_{x}_{y}", f"UAE chunk {x}/{y}", bbox)
    gbox = _geobox(x, y)
    comp = _composite(area, season_range(year), gbox, year)
    if comp is None:
        comp = np.full((3, CHUNK_PX, CHUNK_PX), np.nan, dtype="float32")
    holes = ~np.isfinite(comp).all(axis=0)
    # Cloud, a missing pass or Landsat 7 stripes: first the rest of the same year (the stripes move
    # from pass to pass), then the winters either side, nothing else.
    fills = [
        (f"{year}-01-01/{year}-12-31", year),
        (season_range(year - 1), year - 1),
        (season_range(year + 1), year + 1),
    ]
    for window, other in fills:
        if holes.mean() < 0.002:
            break
        fill = _composite(area, window, gbox, other)
        if fill is None:
            continue
        comp = np.where(holes, fill, comp)
        holes = ~np.isfinite(comp).all(axis=0)
    log.info("chunk %s/%s: %.1f%% empty", x, y, holes.mean() * 100)
    np.save(path, comp.astype("float16"))
    return path


def build_chunks(year: int, out_dir: Path, workers: int = 3, bbox=UAE_BBOX) -> None:
    out_dir.mkdir(parents=True, exist_ok=True)
    todo = chunks(bbox)
    log.info("%d chunks of %d px", len(todo), CHUNK_PX)
    with ThreadPoolExecutor(workers) as pool:
        for p in pool.map(lambda c: build_chunk(year, *c, out_dir), todo):
            log.info("→ %s", p.name)


def _limits(out_dir: Path | list[Path]) -> tuple[np.ndarray, np.ndarray]:
    """2nd and 98th percentiles. Given several years, one stretch for all of them, so the timeline
    does not flicker between a pale year and a contrasty one."""
    dirs = out_dir if isinstance(out_dir, list) else [out_dir]
    parts = []
    for p in sorted(q for d in dirs for q in d.glob("*.npy")):
        a = np.load(p).astype("float32")[:, ::8, ::8].reshape(3, -1)
        parts.append(a[:, np.isfinite(a).all(axis=0)])
    allpx = np.concatenate(parts, axis=1)
    return np.percentile(allpx, 2, axis=1), np.percentile(allpx, 98, axis=1)


# Open sea: dark in red, a shade bluer than red, and wide (the Creek and pools stay as they are).
SEA_RED = 0.07
SEA_OPEN_PX = 9
SEA_COAST_PX = 25  # about 1 km of coastal water keeps its own detail
SEA_SIGMA_PX = 40  # about 1.5 km


def smooth_sea(comp: np.ndarray) -> np.ndarray:
    """Soften the open sea to a blur of itself.

    Two Landsat paths meet over the Gulf, and the water was imaged on different days on either
    side, so the median shows a straight seam in the sea. On land it does not show. A wide blur
    turns the seam into a gradient; shoals and the shore keep their detail through a feathered
    band along the coast.
    """
    from scipy import ndimage

    red, _, blue = comp
    ok = np.isfinite(comp).all(axis=0)
    sea = ok & (red < SEA_RED) & (blue >= red)
    sea = ndimage.binary_opening(sea, structure=np.ones((SEA_OPEN_PX, SEA_OPEN_PX)))
    if sea.mean() < 0.01:
        return comp
    w = sea.astype("float32")
    # The seam itself is a thin brighter line that fails the test: close over it, so it is
    # blurred too and does not count as coast.
    sea = ndimage.binary_closing(sea, structure=np.ones((SEA_OPEN_PX, SEA_OPEN_PX))) & ok
    norm = ndimage.gaussian_filter(w, SEA_SIGMA_PX)
    out = comp.copy()
    # Weight of the blur: 0 at the coast, 1 from SEA_COAST_PX offshore.
    off = np.clip(ndimage.distance_transform_edt(sea) / SEA_COAST_PX, 0, 1) * sea
    for i in range(3):
        band = np.where(sea, comp[i], 0).astype("float32")
        blur = ndimage.gaussian_filter(band, SEA_SIGMA_PX) / np.maximum(norm, 1e-6)
        out[i] = np.where(sea, comp[i] * (1 - off) + blur * off, comp[i])
    return out


def _rgba(comp: np.ndarray, lo, hi, gamma: float) -> np.ndarray:
    valid = np.isfinite(comp).all(axis=0)
    rgb = ro.stretch_rgb(np.where(valid, comp, np.nan), lo, hi, gamma=gamma)
    alpha = (valid * 255).astype("uint8")[..., None]
    return np.concatenate([rgb, alpha], axis=-1)


def _half(rgba: np.ndarray) -> np.ndarray:
    img = Image.fromarray(rgba, "RGBA")
    return np.asarray(img.resize((img.width // 2, img.height // 2), Image.Resampling.BOX))


def _webp(tile: np.ndarray) -> bytes | None:
    if not tile[..., 3].any():
        return None
    buf = io.BytesIO()
    img = Image.fromarray(tile, "RGBA")
    if tile[..., 3].all():
        img = img.convert("RGB")
    img.save(buf, "WEBP", quality=78, method=6)
    return buf.getvalue()


def _fill_from_years(comp: np.ndarray, out_dir: Path, year: int, name: str) -> np.ndarray:
    """Holes no scene of the year or the winters either side could fill (a pass Landsat 7 alone
    covered): take the same chunk of the nearest built year, so the map shows no gap."""
    for k in (1, -1, 2, -2):
        holes = ~np.isfinite(comp).all(axis=0)
        if holes.mean() < 0.0005:
            break
        other = out_dir.parent / f"then_{year + k}" / name
        if other.exists():
            comp = np.where(holes, np.load(other).astype("float32"), comp)
    return comp


def write_pmtiles(
    year: int,
    out_dir: Path,
    target: Path,
    gamma: float = 1.2,
    bbox=UAE_BBOX,
    name: str = "UAE",
    limits_from: list[Path] | None = None,
    sea: bool = False,
) -> int:
    from pmtiles.tile import Compression, TileType, zxy_to_tileid
    from pmtiles.writer import Writer

    lo, hi = _limits(limits_from or out_dir)
    log.info("stretch limits lo=%s hi=%s", np.round(lo, 3), np.round(hi, 3))
    tiles: dict[int, bytes] = {}
    level9: dict[tuple[int, int], np.ndarray] = {}

    def put(z: int, x: int, y: int, tile: np.ndarray) -> None:
        data = _webp(tile)
        if data:
            tiles[zxy_to_tileid(z, x, y)] = data

    for cx, cy in chunks(bbox):
        p = out_dir / f"{cx}_{cy}.npy"
        if not p.exists():
            continue
        comp = _fill_from_years(np.load(p).astype("float32"), out_dir, year, p.name)
        img = _rgba(smooth_sea(comp) if sea else comp, lo, hi, gamma)
        for z in range(MAX_Z, CHUNK_Z - 1, -1):
            n = img.shape[0] // 256
            k = 2 ** (z - CHUNK_Z)
            for ty in range(n):
                for tx in range(n):
                    put(
                        z,
                        cx * k + tx,
                        cy * k + ty,
                        img[ty * 256 : (ty + 1) * 256, tx * 256 : (tx + 1) * 256],
                    )
            if z > CHUNK_Z:
                img = _half(img)
        level9[(cx, cy)] = img

    # Zoom 8 and out: stitch the zoom-9 tiles into one picture and cut it again.
    xs = [c[0] for c in level9]
    ys = [c[1] for c in level9]
    x0, y0 = min(xs) & ~7, min(ys) & ~7  # align to zoom 6
    w, h = (max(xs) - x0 + 1 + 7) // 8 * 8, (max(ys) - y0 + 1 + 7) // 8 * 8
    big = np.zeros((h * 256, w * 256, 4), dtype="uint8")
    for (cx, cy), img in level9.items():
        big[(cy - y0) * 256 : (cy - y0 + 1) * 256, (cx - x0) * 256 : (cx - x0 + 1) * 256] = img
    for z in range(CHUNK_Z - 1, MIN_Z - 1, -1):
        big = _half(big)
        k = 2 ** (CHUNK_Z - z)
        for ty in range(big.shape[0] // 256):
            for tx in range(big.shape[1] // 256):
                put(
                    z,
                    x0 // k + tx,
                    y0 // k + ty,
                    big[ty * 256 : (ty + 1) * 256, tx * 256 : (tx + 1) * 256],
                )

    target.parent.mkdir(parents=True, exist_ok=True)
    with target.open("wb") as f:
        writer = Writer(f)
        for tid in sorted(tiles):
            writer.write_tile(tid, tiles[tid])
        lon0, lat0, lon1, lat1 = bbox
        writer.finalize(
            {
                "tile_type": TileType.WEBP,
                "tile_compression": Compression.NONE,
                "min_zoom": MIN_Z,
                "max_zoom": MAX_Z,
                "min_lon_e7": int(lon0 * 1e7),
                "min_lat_e7": int(lat0 * 1e7),
                "max_lon_e7": int(lon1 * 1e7),
                "max_lat_e7": int(lat1 * 1e7),
                "center_zoom": 8,
                "center_lon_e7": int((lon0 + lon1) / 2 * 1e7),
                "center_lat_e7": int((lat0 + lat1) / 2 * 1e7),
            },
            {
                "name": f"{name} {year}",
                "attribution": "Landsat courtesy of the U.S. Geological Survey",
                "description": f"Landsat winter {year} median, harmonised to OLI",
            },
        )
    log.info("→ %s: %d tiles, %.0f MB", target, len(tiles), target.stat().st_size / 1e6)
    return len(tiles)
