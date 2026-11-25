"""ALOS AVNIR-2 (10 m, winters 2007-2011) under a whole regional layer.

    uv run python scripts/layer_avnir.py fetch dubai          # scenes, cut to the region (12.5 GB down)
    uv run python scripts/layer_avnir.py build dubai [year ...]
    uv run python scripts/country_layer.py 2010 --region dubai --tiles --look --pan --fine

Same method as the place frames (fetch_avnir.py, build_avnir.py): the Landsat layer, which is
cloud-free, judges every scene. Writes data/<region>/fine_<year>/<x>_<y>.npy, zoom-11 chunks of 2048 px
at the zoom-14 pixel, reflectance, NaN where every date was cloudy.
"""

from __future__ import annotations

import io
import re
import sys
import warnings
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "scripts"))

import build_avnir  # noqa: E402
import fetch_avnir  # noqa: E402
import numpy as np  # noqa: E402
import rasterio  # noqa: E402
from PIL import Image  # noqa: E402
from pmtiles.reader import MmapSource, Reader  # noqa: E402

from sandtocity import country, detail, look  # noqa: E402
from sandtocity.config import Area, Settings  # noqa: E402

DATA = ROOT.parent / "data"
WINTERS = fetch_avnir.WINTERS
SCENES = 8  # dates per chunk, the nearest to mid-January that keep enough of it


def fetch(region: str) -> None:
    bbox = country.REGIONS[region]
    fetch_avnir.get_area = lambda name: Area(name, name, bbox)
    todo = {}
    for g in fetch_avnir.granules():
        near = min(abs((g["day"] - date(y, 1, 15)).days) for y in WINTERS)
        if near <= fetch_avnir.MAX_DAYS and fetch_avnir._share(g["ring"], bbox) > 0.02:
            todo[g["id"]] = {**g, "places": {region}}
    print(
        len(todo), "scenes", round(sum(g["mb"] for g in todo.values()) / 1000, 1), "GB", flush=True
    )
    settings = Settings.from_env()
    with ThreadPoolExecutor(5) as pool:
        done = pool.map(lambda g: fetch_avnir.get(g, settings), todo.values())
        for g, r in zip(todo.values(), done, strict=True):
            print(g["day"], g["id"], r, flush=True)


# Pixels built round a chunk and cut off: a scene moved by a few metres has none at its own edge, and the
# missing rows drew a hairline between chunks.
PAD = 16


def _padded(a: np.ndarray) -> np.ndarray:
    """(3, 512, 512) of the 38 m grid with PAD px of the zoom-14 one round it."""
    # A hole in the layer takes its nearest pixel: what two days of AVNIR-2 agree on may show there.
    a, _ = detail.fill_nearest(a)
    return detail.upsample(np.pad(a, ((0, 0), (PAD // 4,) * 2, (PAD // 4,) * 2), "edge"), 4)


def _reference(region: str, year: int, x: int, y: int) -> np.ndarray | None:
    """The Landsat layer on the zoom-11 chunk's grid."""
    f = DATA / region / f"then_{year}" / f"{x // 4}_{y // 4}.npy"
    if not f.exists():
        return _from_tiles(region, year, x, y)
    n = 512  # a quarter of the zoom-9 chunk's 2048
    a = np.load(f, mmap_mode="r")[:, (y % 4) * n : (y % 4 + 1) * n, (x % 4) * n : (x % 4 + 1) * n]
    return _padded(np.asarray(a, "float32"))


def _from_tiles(region: str, year: int, x: int, y: int) -> np.ndarray | None:
    """The same from the layer's tiles, for a region whose chunks are no longer on disk (pan_tiles.py):
    reflectance on the look's common scale."""
    lk = look.load(DATA / region)
    lo, hi = look.limits(lk)
    out = np.full((3, 512, 512), np.nan, "float32")
    file = ROOT.parent / "apps" / "web" / "public" / "tiles" / f"{region}_{year}.pmtiles"
    with file.open("rb") as f:
        tiles = Reader(MmapSource(f))
        for i in range(2):
            for j in range(2):
                t = tiles.get(12, x * 2 + i, y * 2 + j)
                if not t:
                    continue
                a = np.asarray(Image.open(io.BytesIO(t)).convert("RGBA"), "float32")
                rgb = (
                    a[..., :3].transpose(2, 0, 1) / 255 * (hi - lo)[:, None, None]
                    + lo[:, None, None]
                )
                rgb[:, a[..., 3] < 128] = np.nan
                out[:, j * 256 : (j + 1) * 256, i * 256 : (i + 1) * 256] = rgb
    return _padded(out) if np.isfinite(out).any() else None


def gain(job: tuple[str, int, Path]) -> tuple[str, float | None]:
    """The scene's gain over the Landsat layer: the median of the chunks that tell it clearly."""
    region, year, p = job
    country.use_s2()
    with rasterio.open(p) as s:
        b = rasterio.warp.transform_bounds(s.crs, "EPSG:4326", *s.bounds)
        a = s.read().astype("float32")
        a[a == 0] = np.nan
        grid = type("G", (), {"transform": s.transform, "crs": s.crs})
    found = []
    for x, y in country.chunks(b):
        ref = _reference(region, year, x, y)
        if ref is None:
            continue
        got = build_avnir._warp(
            a, grid, country._geobox(x, y).pad(PAD), rasterio.warp.Resampling.average
        )
        ok = np.isfinite(got).all(axis=0) & np.isfinite(ref).all(axis=0) & (ref[0] > 0.1)
        if ok.mean() < 0.2:
            continue
        # Over 300 m: clouds and a few metres of shift weigh little, towns against dunes decide.
        u, v = (build_avnir._smooth(q.mean(axis=0), ok, 16)[ok][::97] for q in (got, ref))
        k, c = build_avnir._fit(u, v)
        r = np.abs(v - (k * u + c))
        if np.corrcoef(u, v)[0, 1] > 0.6 and np.percentile(r, 60) < 0.02 and 0 < k < 0.02:
            found.append(k)
    return p.name, float(np.median(found)) if found else None


def gains(region: str, year: int, pool) -> dict[str, float]:
    jobs = [(region, year, p) for p in _scenes(region, year)]
    got = dict(pool.map(gain, jobs))
    known = [v for v in got.values() if v]
    usual = float(np.median(known)) if known else 0.0022
    # A cloudy day's fit is no guide: within a fifth of the usual one, or the usual one.
    out = {n: v if v and 0.8 < v / usual < 1.25 else usual for n, v in got.items()}
    print(
        year,
        "gains",
        round(usual, 5),
        {n[:8]: v and round(v, 5) for n, v in got.items()},
        flush=True,
    )
    return out


def _scenes(region: str, year: int) -> list[Path]:
    mid = date(year, 1, 15)
    out = []
    for p in (DATA / region / "avnir").glob("*.tif"):
        m = re.match(r"(\d{4})(\d\d)(\d\d)_", p.name)
        away = abs((date(*map(int, m.groups())) - mid).days)
        if away <= fetch_avnir.MAX_DAYS:
            out.append((away, p))
    return [p for _, p in sorted(out)]


def _agreed(whole: list[np.ndarray], ref: np.ndarray) -> np.ndarray:
    """What scenes of different days show alike although the layer does not: a district built that winter
    (or a blot in the layer), not a cloud. The median of those that agree, NaN elsewhere and at sea."""
    empty = np.full_like(ref, np.nan)
    if len(whole) < 2:
        return empty
    stack = np.stack(whole)
    ok = np.isfinite(stack).all(axis=1)
    bright = np.where(ok, stack.mean(axis=1), np.nan)
    coarse = np.stack(
        [build_avnir._smooth(np.nan_to_num(b), o, 4) for b, o in zip(bright, ok, strict=True)]
    )
    coarse[~ok] = np.nan
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")  # all-NaN pixels
        usual = np.nanmedian(coarse, axis=0)
        alike = ok & (np.abs(coarse - usual) < build_avnir.MAX_DIFF * 0.7)
        out = np.nanmedian(np.where(alike[:, None], stack, np.nan), axis=0)
    # Two of two, or most of more.
    enough = alike.sum(axis=0) >= np.maximum(2, (ok.sum(axis=0) + 1) // 2)
    return np.where(enough & (ref[0] > 0.08), out, np.nan)


def _chunk(job: tuple[str, int, int, int, dict]) -> str:
    region, year, x, y, scene_gain = job
    target = DATA / region / f"fine_{year}" / f"{x}_{y}.npy"
    if target.exists():
        return f"{x}/{y} there"
    country.use_s2()  # the zoom-14 grid
    ref = _reference(region, year, x, y)
    if ref is None:
        return f"{x}/{y} no Landsat"
    gbox = country._geobox(x, y).pad(PAD)
    box = rasterio.coords.BoundingBox(*gbox.extent.boundingbox.bbox)
    stack, notes, whole, days = [], [], [], set()
    for p in _scenes(region, year):
        with rasterio.open(p) as s:
            b = rasterio.warp.transform_bounds(s.crs, str(gbox.crs), *s.bounds)
        if b[0] > box.right or b[2] < box.left or b[1] > box.top or b[3] < box.bottom:
            continue
        try:
            # One of a day's overlapping scenes: the same cloud twice is not two days agreeing.
            new = p.name[:8] not in days
            out, note = build_avnir.one(p, ref, gbox, scene_gain[p.name], whole if new else None)
            if out is not None:
                days.add(p.name[:8])
        except (ValueError, np.linalg.LinAlgError, TypeError) as e:
            out, note = None, type(e).__name__
        notes.append(note.split(",")[0])
        if out is not None:
            stack.append(out)
        if len(stack) >= SCENES:
            break
    target.parent.mkdir(parents=True, exist_ok=True)
    if stack:
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")  # all-NaN pixels
            med = np.nanmedian(np.stack(stack), axis=0)
        med = np.where(np.isfinite(med), med, _agreed(whole, ref))[:, PAD:-PAD, PAD:-PAD]
    else:
        med = np.full((3, country.CHUNK_PX, country.CHUNK_PX), np.nan, "float32")
    tmp = target.with_name(target.name + ".part")
    with tmp.open("wb") as f:
        np.save(f, med.astype("float16"))
    tmp.replace(target)
    return f"{x}/{y} {len(stack)} scenes, {np.isfinite(med[0]).mean():.0%} ({'; '.join(notes)})"


def build(region: str, years: list[int]) -> None:
    country.use_s2()
    with ProcessPoolExecutor(6) as pool:
        by_year = {yr: gains(region, yr, pool) for yr in years}
        boxes = country.chunks(country.REGIONS[region])
        todo = [(region, yr, x, y, by_year[yr]) for yr in years for x, y in boxes]
        for job, r in zip(todo, pool.map(_chunk, todo), strict=True):
            print(job[1], r, flush=True)


def main() -> None:
    what, region, *years = sys.argv[1:]
    if what == "fetch":
        fetch(region)
    else:
        build(region, [int(y) for y in years] or list(WINTERS))


if __name__ == "__main__":
    main()
