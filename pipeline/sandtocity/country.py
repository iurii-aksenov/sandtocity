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

from . import detail
from . import rasterops as ro
from . import sources as src
from .config import Area, season_range

log = logging.getLogger(__name__)

# Land and coast of the UAE with a margin (lon_min, lat_min, lon_max, lat_max).
UAE_BBOX = (51.5, 22.6, 56.45, 26.15)
# Dubai from Jebel Ali to Ajman and inland past Al Qudra and Al Faya: a layer for every winter.
# Sharjah and Ajman are in it: their dunes follow Dubai's year by year within 1 %, so one look
# and one layer, with no seam between two (Khor Fakkan goes with the east coast).
DUBAI_BBOX = (54.85, 24.75, 56.05, 25.45)
# The emirate of Abu Dhabi from the Saudi border to Al Ain, with its islands.
ABU_DHABI_BBOX = (51.55, 22.6, 56.0, 24.95)
# Umm Al Quwain and Ras Al Khaimah up to the Musandam border.
NORTH_BBOX = (55.45, 25.45, 56.2, 26.1)
# The east coast: Fujairah, Kalba, Khor Fakkan and Dibba, and the Hatta enclave in the mountains.
EAST_BBOX = (56.0, 24.65, 56.45, 25.65)
REGIONS = {
    "uae": UAE_BBOX,
    "dubai": DUBAI_BBOX,
    "abu_dhabi": ABU_DHABI_BBOX,
    "north": NORTH_BBOX,
    "east": EAST_BBOX,
}
# Degrees over which a layer fades out at its outer edge. These are drawn over their neighbours and
# their look differs by a few per cent, so a hard edge shows as a straight seam. East and north too:
# zoomed out, their tiles reach under Dubai's fading edge.
FEATHER = {"dubai": 0.06, "east": 0.06, "north": 0.06}
CHUNK_Z = 9
MAX_Z = 12
MIN_Z = 6
CHUNK_PX = 256 * 2 ** (MAX_Z - CHUNK_Z)
WORLD = 2 * 20037508.342789244
RGB = ("red", "green", "blue")
# "landsat" (30 m, every year) or "s2" (Sentinel-2, 10 m, from 2016): see use_s2().
SENSOR = "landsat"
S2_FIRST = 2016
# Composite of the whole calendar year instead of the winter (see use_full_year()).
FULL_YEAR = False
# "start/end" in place of the winter, for the main composite only (fills are unchanged).
WINDOW: str | None = None


def use_s2() -> None:
    """Sentinel-2 on a finer grid: one chunk is one zoom-11 tile, 2048 px at the zoom-14 pixel
    size (9.6 m on the grid), tiles up to zoom 14, as sharp as the place frames of those years."""
    global SENSOR, CHUNK_Z, MAX_Z, CHUNK_PX
    SENSOR, CHUNK_Z, MAX_Z = "s2", 11, 14
    CHUNK_PX = 256 * 2 ** (MAX_Z - CHUNK_Z)


def use_landsat() -> None:
    """Back to the Landsat grid (zoom-9 chunks, tiles to zoom 12), for code that walks every year."""
    global SENSOR, CHUNK_Z, MAX_Z, CHUNK_PX
    SENSOR, CHUNK_Z, MAX_Z = "landsat", 9, 12
    CHUNK_PX = 256 * 2 ** (MAX_Z - CHUNK_Z)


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
    if EVEN:
        _even(stack, clear)
    return np.stack([ro.masked_median(stack[:, i], clear, min_obs=1) for i in range(3)])


# Landsat 7 after 2003 leaves every pass with gaps, so neighbouring pixels of the median come from
# different passes; a pass with more haze then shows as a band. With EVEN every pass is first brought
# to the haze of the median, at a scale far wider than a gap, so only the bands go.
EVEN = False
EVEN_SIGMA = 25  # px of the chunk, ~1 km: several gaps wide
EVEN_MAX = 0.06  # reflectance: the most a pass is moved


def _even(stack: np.ndarray, clear: np.ndarray, rounds: int = 2) -> None:
    from scipy import ndimage

    for _ in range(rounds):
        ref = np.stack([ro.masked_median(stack[:, i], clear) for i in range(3)])
        ok = np.isfinite(ref).all(axis=0)
        for t in range(stack.shape[0]):
            m = clear[t] & ok & np.isfinite(stack[t]).all(axis=0)
            if m.mean() < 0.02:
                continue
            w = ndimage.gaussian_filter(m.astype("float32"), EVEN_SIGMA)
            for b in range(3):
                diff = np.where(m, ref[b] - stack[t, b], 0).astype("float32")
                off = ndimage.gaussian_filter(diff, EVEN_SIGMA) / np.maximum(w, 1e-3)
                off = np.where(w > 0.05, np.clip(off, -EVEN_MAX, EVEN_MAX), 0)
                stack[t, b] += off


# Processing as the place frames (composites.s2_season): every scene under 40% cloud, a pixel
# needs two clear passes. Earth Search's harmonised archive over Dubai starts in December 2017
# and is thin until 2020; Planetary Computer has every winter. Per window, the richer one.
S2_BACKENDS = ("earthsearch", "planetary")


def _s2_composite(area: Area, window: str, gbox) -> np.ndarray | None:
    from .composites import _item_day

    found = {
        b: src.search(b, src.S2_COLLECTION[b], area, window, max_cloud=40) for b in S2_BACKENDS
    }
    backend = max(S2_BACKENDS, key=lambda b: len(found[b]))  # a tie keeps Earth Search
    items = found[backend]
    if not items:
        return None
    log.info("%s %s: %d scenes from %s", area.name, window, len(items), backend)
    assets = src.S2_ASSETS[backend]
    ds = src.load(
        items,
        [assets[b] for b in (*RGB, "scl")],
        gbox,
        resampling={"*": "bilinear", assets["scl"]: "nearest"},
    )
    baseline = {
        _item_day(it): float(it.properties["s2:processing_baseline"])
        for it in items
        if it.properties.get("s2:processing_baseline") is not None
    }
    clear = ro.s2_clear_mask(ds[assets["scl"]].values)
    out = []
    for b in RGB:
        dn = ds[assets[b]].values
        refl = np.empty(dn.shape, dtype="float32")
        for t, ts in enumerate(ds.time.values):
            day = ts.astype("datetime64[D]").item()
            refl[t] = ro.s2_to_reflectance(dn[t], baseline.get(day), src.S2_HARMONISED[backend])
        out.append(ro.masked_median(refl, clear, min_obs=2))
    return np.stack(out)


def use_full_year() -> None:
    """Build the calendar-year composite. A place frame whose winter was thin or cloudy is the
    whole year's median (composites._search_with_fallback); near such a frame the layer takes this
    variant, so the sand and the shore look the same on both sides of its edge."""
    global FULL_YEAR
    FULL_YEAR = True


def build_chunk(year: int, x: int, y: int, out_dir: Path) -> Path:
    out_dir.mkdir(parents=True, exist_ok=True)
    path = out_dir / f"{x}_{y}.npy"
    # A stopped run can leave a file with the header and no data: build that one again.
    if path.exists() and path.stat().st_size >= 3 * CHUNK_PX * CHUNK_PX * 2:
        return path
    bbox = _tile_lonlat(x, y, CHUNK_Z)
    area = Area(f"uae_{x}_{y}", f"UAE chunk {x}/{y}", bbox)
    gbox = _geobox(x, y)

    def composite(window: str, other: int) -> np.ndarray | None:
        if SENSOR == "s2":
            return _s2_composite(area, window, gbox)
        return _composite(area, window, gbox, other)

    full = f"{year}-01-01/{year}-12-31"
    comp = composite(WINDOW or (full if FULL_YEAR else season_range(year)), year)
    if comp is None:
        comp = np.full((3, CHUNK_PX, CHUNK_PX), np.nan, dtype="float32")
    holes = ~np.isfinite(comp).all(axis=0)
    # Cloud, a missing pass or Landsat 7 stripes: first the rest of the same year (the stripes move
    # from pass to pass), then the winters either side, nothing else.
    fills = [
        (season_range(year) if FULL_YEAR else full, year),
        (season_range(year - 1), year - 1),
        (season_range(year + 1), year + 1),
    ]
    for window, other in fills:
        if holes.mean() < 0.002:
            break
        fill = composite(window, other)
        if fill is None:
            continue
        comp = np.where(holes, fill, comp)
        holes = ~np.isfinite(comp).all(axis=0)
    log.info("chunk %s/%s: %.1f%% empty", x, y, holes.mean() * 100)
    tmp = path.with_name(path.name + ".part")  # not *.npy, so no glob picks it up
    with tmp.open("wb") as f:
        np.save(f, comp.astype("float16"))
    tmp.replace(path)  # whole or not at all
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

    k = 2 ** (MAX_Z - 12)  # the sizes above are for the 38 m grid
    red, _, blue = comp
    ok = np.isfinite(comp).all(axis=0)
    size = SEA_OPEN_PX * k
    sea = (ok & (red < SEA_RED) & (blue >= red)).astype("uint8")
    sea = ndimage.maximum_filter(ndimage.minimum_filter(sea, size), size)  # opening
    if sea.mean() < 0.01:
        return comp
    w = sea.astype("float32")
    # The seam itself is a thin brighter line that fails the test: close over it, so it is
    # blurred too and does not count as coast.
    sea = ndimage.minimum_filter(ndimage.maximum_filter(sea, size), size).astype(bool) & ok

    def blur(a: np.ndarray) -> np.ndarray:
        b = ndimage.gaussian_filter(a[::k, ::k], SEA_SIGMA_PX)
        return np.repeat(np.repeat(b, k, axis=0), k, axis=1)[: a.shape[0], : a.shape[1]]

    norm = blur(w)
    out = comp.copy()
    # Weight of the blur: 0 at the coast, 1 from SEA_COAST_PX offshore.
    off = np.clip(ndimage.distance_transform_edt(sea) / (SEA_COAST_PX * k), 0, 1) * sea
    for i in range(3):
        band = np.where(sea, comp[i], 0).astype("float32")
        smooth = blur(band) / np.maximum(norm, 1e-6)
        out[i] = np.where(sea, comp[i] * (1 - off) + smooth * off, comp[i])
    return out


def _rgba(comp: np.ndarray, lo, hi, gamma: float) -> np.ndarray:
    valid = np.isfinite(comp).all(axis=0)
    rgb = ro.stretch_rgb(np.where(valid, comp, np.nan), lo, hi, gamma=gamma)
    alpha = (valid * 255).astype("uint8")[..., None]
    return np.concatenate([rgb, alpha], axis=-1)


def _fade(cx: int, cy: int, px: int, edge, width: float) -> np.ndarray:
    """0 at the layer's outer edge to 1 ``width`` degrees inside, smoothstep, per chunk pixel."""
    lon0, lat0, lon1, lat1 = _tile_lonlat(cx, cy, CHUNK_Z)
    t = (np.arange(px) + 0.5) / px
    lon = lon0 + (lon1 - lon0) * t
    lat = lat1 + (lat0 - lat1) * t  # top row first; linear in latitude is close enough here
    dx = np.minimum(lon - edge[0], edge[2] - lon)
    dy = np.minimum(lat - edge[1], edge[3] - lat)
    d = np.minimum(dx[None, :], dy[:, None]) / width
    d = np.clip(d, 0, 1)
    return d * d * (3 - 2 * d)


def _half(rgba: np.ndarray) -> np.ndarray:
    img = Image.fromarray(rgba, "RGBA")
    return np.asarray(img.resize((img.width // 2, img.height // 2), Image.Resampling.BOX))


def _webp(tile: np.ndarray) -> bytes | None:
    if not tile[..., 3].any():
        return None
    buf = io.BytesIO()
    img = Image.fromarray(tile, "RGBA")
    if (tile[..., 3] == 255).all():  # a tile wholly inside the fading edge keeps its alpha
        img = img.convert("RGB")
    img.save(buf, "WEBP", quality=80, method=6)
    return buf.getvalue()


def _fill_from_years(comp: np.ndarray, out_dir: Path, year: int, name: str) -> np.ndarray:
    """Holes no scene of the year or the winters either side could fill (a pass Landsat 7 alone
    covered): take the same chunk of the nearest built year, so the map shows no gap."""
    for k in (1, -1, 2, -2):
        holes = ~np.isfinite(comp).all(axis=0)
        if holes.mean() < 0.0005:
            break
        prefix = out_dir.name.rsplit("_", 1)[0]
        other = out_dir.parent / f"{prefix}_{year + k}" / name
        if other.exists():
            comp = np.where(holes, np.load(other).astype("float32"), comp)
    return comp


# Pixels of the neighbouring chunks drawn with a chunk and cut off: without them the edge filter and
# the cubic upsampling meet a wall at every chunk border and leave a faint line there.
MARGIN = 8


def _with_margin(out_dir: Path, cx: int, cy: int, year: int) -> np.ndarray:
    """The chunk, holes filled from the nearest years, with MARGIN px of its neighbours."""
    name = f"{cx}_{cy}.npy"
    mid = _fill_from_years(np.load(out_dir / name).astype("float32"), out_dir, year, name)
    P, m = CHUNK_PX, MARGIN
    out = np.full((3, P + 2 * m, P + 2 * m), np.nan, "float32")
    out[:, m:-m, m:-m] = mid
    take = {-1: slice(P - m, P), 0: slice(0, P), 1: slice(0, m)}
    put = {-1: slice(0, m), 0: slice(m, m + P), 1: slice(m + P, P + 2 * m)}
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            f = out_dir / f"{cx + dx}_{cy + dy}.npy"
            if (dx or dy) and f.exists():
                out[:, put[dy], put[dx]] = np.load(f, mmap_mode="r")[:, take[dy], take[dx]]
    # No neighbour (the layer's outer edge): repeat the chunk's own border.
    edge = np.pad(mid, ((0, 0), (m, m), (m, m)), mode="edge")
    return np.where(np.isfinite(out), out, np.where(_ring(P, m), edge, np.nan))


def _pan_margin(pan_dir: Path, cx: int, cy: int, m: int) -> np.ndarray | None:
    """The chunk's 15 m band (pan.py, twice the chunk grid) with ``m`` px round it. Its own, mirrored:
    every chunk's band has its own brightness scale, so a neighbour's pixels drew a line there."""
    from . import pan

    f = pan_dir / f"{cx}_{cy}.npy"
    if not f.exists():
        return None
    return np.pad(pan.clean(np.load(f), int(pan_dir.name.split("_")[-1])), m, mode="reflect")


def _fine_chunk(fine_dir: Path, cx: int, cy: int, m: int) -> np.ndarray | None:
    """The 10 m colour (layer_avnir.py: zoom-11 chunks, zoom-14 pixels) under one zoom-9 chunk, with
    ``m`` px of its neighbours; None where nothing is built."""
    n = 2048
    size = 4 * n
    out = np.full((3, size + 2 * m, size + 2 * m), np.nan, "float32")
    found = False
    for x in range(cx * 4 - 1, cx * 4 + 5):
        for y in range(cy * 4 - 1, cy * 4 + 5):
            f = fine_dir / f"{x}_{y}.npy"
            if not f.exists():
                continue
            found = True
            left, top = (x - cx * 4) * n + m, (y - cy * 4) * n + m
            x0, y0 = max(left, 0), max(top, 0)
            x1, y1 = min(left + n, out.shape[2]), min(top + n, out.shape[1])
            if x1 > x0 and y1 > y0:
                a = np.load(f, mmap_mode="r")
                out[:, y0:y1, x0:x1] = a[:, y0 - top : y1 - top, x0 - left : x1 - left]
    return out if found else None


def _ring(p: int, m: int) -> np.ndarray:
    ring = np.ones((p + 2 * m, p + 2 * m), bool)
    ring[m:-m, m:-m] = False
    return ring


def write_pmtiles(
    year: int,
    out_dir: Path,
    target: Path,
    gamma: float = 1.2,
    bbox=UAE_BBOX,
    name: str = "UAE",
    limits_from: list[Path] | None = None,
    sea: bool = False,
    look: dict | None = None,
    feather: float = 0.0,
    pan_dir: Path | None = None,
    fine_dir: Path | None = None,
) -> int:
    """``look``: the city's look (look.py), shared with the place frames drawn inside it: the
    year's line onto the common scale, its stretch and the frames' unsharp mask, instead of this
    year's own limits."""
    from .look import limits as look_limits
    from .look import to_common

    if look:
        lo, hi = look_limits(look)
        gamma = look["gamma"]
    else:
        lo, hi = _limits(limits_from or out_dir)
    log.info("stretch limits lo=%s hi=%s", np.round(lo, 3), np.round(hi, 3))
    # Landsat is drawn one zoom finer than its chunks: smoother edges, and WebP's half-size colour
    # is then the chunk's own pixel. Sentinel-2 stays at zoom 14 (one more would be 6 GB).
    up = 2 if SENSOR == "landsat" else 1
    if fine_dir:
        up = 4  # AVNIR-2 winters: the zoom of the Sentinel-2 ones
    top_z = MAX_Z + {1: 0, 2: 1, 4: 2}[up]
    present = [(cx, cy) for cx, cy in chunks(bbox) if (out_dir / f"{cx}_{cy}.npy").exists()]
    # The layer's outer edge: the chunks it is cut from, not the region's box.
    edge = (
        _tile_lonlat(min(c[0] for c in present), 0, CHUNK_Z)[0],
        _tile_lonlat(0, max(c[1] for c in present), CHUNK_Z)[1],
        _tile_lonlat(max(c[0] for c in present), 0, CHUNK_Z)[2],
        _tile_lonlat(0, min(c[1] for c in present), CHUNK_Z)[3],
    )

    def draw(cx: int, cy: int) -> np.ndarray:
        comp = _with_margin(out_dir, cx, cy, year)
        comp = smooth_sea(comp) if sea else comp
        if up > 1:
            comp = detail.upsample(comp, up)
        red = comp[0]
        metres = WORLD / 2 ** (top_z + 8) * math.cos(math.radians(_tile_lonlat(cx, cy, CHUNK_Z)[1]))
        band = _pan_margin(pan_dir, cx, cy, MARGIN * 2) if pan_dir and up > 1 else None
        if band is not None:
            from . import pan

            # Onto the colour first (pan.align): Collection 1 lies 10-30 m off Collection 2.
            lum = np.nanmean(comp, axis=0)
            if up == 4:
                lum = lum.reshape(lum.shape[0] // 2, 2, lum.shape[1] // 2, 2).mean(axis=(1, 3))
            band = pan.align(band, lum, metres * up / 2, inner=MARGIN * 2)
            if up == 4:
                band = detail.upsample(band[None], 2)[0]
            comp = detail.add_pan(comp, band, metres)
        ten = _fine_chunk(fine_dir, cx, cy, MARGIN * up) if fine_dir else None
        if ten is not None:
            comp = detail.add_fine(comp, ten, metres)
        if look:
            comp = to_common(look, year, comp)
        img = _rgba(comp, lo, hi, gamma)
        if look:
            how = detail.LAYER_S2 if SENSOR == "s2" else detail.LAYER_LANDSAT
            if band is not None:
                how = detail.LAYER_PAN
            if up == 4:
                how = detail.LAYER_S2
            rgb = detail.sharpen(img[..., :3], how, detail.land_weight(red))
            img = np.concatenate([rgb, img[..., 3:]], axis=-1)
        m = MARGIN * up
        img = img[m:-m, m:-m]
        if feather:
            img[..., 3] = (img[..., 3] * _fade(cx, cy, img.shape[0], edge, feather)).astype("uint8")
        return img

    s2 = SENSOR == "s2"
    return pack(
        present,
        draw,
        top_z,
        target,
        bbox,
        f"{name} {year}",
        "Contains modified Copernicus Sentinel data"
        if s2
        else "Landsat courtesy of the U.S. Geological Survey",
        f"Sentinel-2 winter {year} median"
        if s2
        else f"Landsat winter {year} median, harmonised to OLI",
    )


def pack(
    present: list[tuple[int, int]],
    draw,
    top_z: int,
    target: Path,
    bbox,
    title: str,
    attribution: str,
    description: str,
) -> int:
    """Cut every chunk's picture (``draw(cx, cy)``: RGBA at ``top_z``) into tiles down to MIN_Z."""
    from pmtiles.tile import Compression, TileType, zxy_to_tileid
    from pmtiles.writer import Writer

    tiles: dict[int, bytes] = {}
    level9: dict[tuple[int, int], np.ndarray] = {}

    def put(z: int, x: int, y: int, tile: np.ndarray) -> None:
        data = _webp(tile)
        if data:
            tiles[zxy_to_tileid(z, x, y)] = data

    for cx, cy in present:
        img = draw(cx, cy)
        for z in range(top_z, CHUNK_Z - 1, -1):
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
    step = 2 ** (CHUNK_Z - MIN_Z)  # align to zoom 6
    x0, y0 = min(xs) // step * step, min(ys) // step * step
    w = (max(xs) - x0 + step) // step * step
    h = (max(ys) - y0 + step) // step * step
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
                "max_zoom": top_z,
                "min_lon_e7": int(lon0 * 1e7),
                "min_lat_e7": int(lat0 * 1e7),
                "max_lon_e7": int(lon1 * 1e7),
                "max_lat_e7": int(lat1 * 1e7),
                "center_zoom": 8,
                "center_lon_e7": int((lon0 + lon1) / 2 * 1e7),
                "center_lat_e7": int((lat0 + lat1) / 2 * 1e7),
            },
            {
                "name": title,
                "attribution": attribution,
                "description": description,
            },
        )
    log.info("→ %s: %d tiles, %.0f MB", target, len(tiles), target.stat().st_size / 1e6)
    return len(tiles)
