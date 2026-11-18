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
CHUNK_Z = 9
MAX_Z = 12
MIN_Z = 6
CHUNK_PX = 256 * 2 ** (MAX_Z - CHUNK_Z)
WORLD = 2 * 20037508.342789244
RGB = ("red", "green", "blue")
QUERY = {
    "platform": {"in": ["landsat-4", "landsat-5"]},
    "landsat:collection_category": {"in": ["T1"]},
}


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


def chunks() -> list[tuple[int, int]]:
    lon0, lat0, lon1, lat1 = UAE_BBOX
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


def _composite(area: Area, window: str, gbox) -> np.ndarray | None:
    items = src.search("planetary", src.LANDSAT_L2, area, window, max_cloud=40, query=QUERY)
    if not items:
        return None
    stacks: list[np.ndarray] = []
    clears: list[np.ndarray] = []
    by_platform: dict[str, list] = {}
    for it in items:
        by_platform.setdefault(it.properties["platform"], []).append(it)
    for platform, its in by_platform.items():
        ds = src.load(its, [*RGB, "qa_pixel"], gbox)
        clears.append(ro.landsat_clear_mask(ds["qa_pixel"].values))
        stacks.append(
            np.stack(
                [ro.harmonise_to_oli(b, ro.landsat_sr(ds[b].values), platform) for b in RGB],
                axis=1,
            )
        )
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
    comp = _composite(area, season_range(year), gbox)
    if comp is None:
        comp = np.full((3, CHUNK_PX, CHUNK_PX), np.nan, dtype="float32")
    holes = ~np.isfinite(comp).all(axis=0)
    # Cloud or a missing pass: the winters either side fill the holes, nothing else.
    for other in (year - 1, year + 1):
        if holes.mean() < 0.002:
            break
        fill = _composite(area, season_range(other), gbox)
        if fill is None:
            continue
        comp = np.where(holes, fill, comp)
        holes = ~np.isfinite(comp).all(axis=0)
    log.info("chunk %s/%s: %.1f%% empty", x, y, holes.mean() * 100)
    np.save(path, comp.astype("float16"))
    return path


def build_chunks(year: int, out_dir: Path, workers: int = 3) -> None:
    out_dir.mkdir(parents=True, exist_ok=True)
    todo = chunks()
    log.info("%d chunks of %d px", len(todo), CHUNK_PX)
    with ThreadPoolExecutor(workers) as pool:
        for p in pool.map(lambda c: build_chunk(year, *c, out_dir), todo):
            log.info("→ %s", p.name)


def _limits(out_dir: Path) -> tuple[np.ndarray, np.ndarray]:
    parts = []
    for p in sorted(out_dir.glob("*.npy")):
        a = np.load(p).astype("float32")[:, ::8, ::8].reshape(3, -1)
        parts.append(a[:, np.isfinite(a).all(axis=0)])
    allpx = np.concatenate(parts, axis=1)
    return np.percentile(allpx, 2, axis=1), np.percentile(allpx, 98, axis=1)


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


def write_pmtiles(year: int, out_dir: Path, target: Path, gamma: float = 1.2) -> int:
    from pmtiles.tile import Compression, TileType, zxy_to_tileid
    from pmtiles.writer import Writer

    lo, hi = _limits(out_dir)
    log.info("stretch limits lo=%s hi=%s", np.round(lo, 3), np.round(hi, 3))
    tiles: dict[int, bytes] = {}
    level9: dict[tuple[int, int], np.ndarray] = {}

    def put(z: int, x: int, y: int, tile: np.ndarray) -> None:
        data = _webp(tile)
        if data:
            tiles[zxy_to_tileid(z, x, y)] = data

    for cx, cy in chunks():
        p = out_dir / f"{cx}_{cy}.npy"
        if not p.exists():
            continue
        img = _rgba(np.load(p).astype("float32"), lo, hi, gamma)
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
        lon0, lat0, lon1, lat1 = UAE_BBOX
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
                "name": f"UAE {year}",
                "attribution": "Landsat courtesy of the U.S. Geological Survey",
                "description": f"Landsat 4/5 winter {year} median, harmonised to OLI",
            },
        )
    log.info("→ %s: %d tiles, %.0f MB", target, len(tiles), target.stat().st_size / 1e6)
    return len(tiles)
