"""Satellogic EarthView (1 m, July-December 2022, CC BY 4.0) as a layer of PMTiles.

    uv run python scripts/satellogic_layer.py index      # tiles over the UAE, one capture each
    uv run python scripts/satellogic_layer.py fetch      # → data/satellogic/toa (34 GB read, about 10 GB kept)
    uv run python scripts/satellogic_layer.py place      # how far each tile is off the map
    uv run python scripts/satellogic_layer.py alternates # then fetch and place again
    uv run python scripts/satellogic_layer.py tiles [--bbox=lon0,lat0,lon1,lat1]

EarthView comes as 384 m squares of raw top-of-atmosphere reflectance, and a capture can lie some
metres off. So the Sentinel-2 winter already on the map leads: every square is shifted to where it
matches that picture best, and takes its colours from it. Only detail finer than about 100 m is
Satellogic's. The winter is 2023 (Nov 2022 - Mar 2023), the nearest one. The ready-made VISUAL files
are no use: each square has a stretch of its own and the mosaic looks like a chessboard.

Source: https://registry.opendata.aws/satellogic-earthview/ (anonymous S3).
"""

from __future__ import annotations

import io
import json
import re
import sys
import urllib.request
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from functools import cache, lru_cache
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import numpy as np  # noqa: E402
from PIL import Image  # noqa: E402
from pyproj import Transformer  # noqa: E402
from scipy import ndimage  # noqa: E402

BUCKET = "https://satellogic-earthview.s3.us-west-2.amazonaws.com/"
ITEMS = BUCKET + "colab/satellogic-earthview-items.parquet"
OUT = ROOT.parent / "data" / "satellogic"
TILES = ROOT.parent / "apps" / "web" / "public" / "tiles"
YEAR = 2023
# Land of the UAE without the sand sea on the Saudi border and without Qatar.
BBOX = (52.5, 23.2, 56.45, 26.1)
REGIONS = ("dubai", "north", "east", "abu_dhabi")  # reference layers, the first with a tile wins
SIZE = 384
Z = 17  # 1.08 m on the ground at 25° N
MIN_Z = 13
WORLD = 2 * 20037508.342789244
LUMA = np.array([0.299, 0.587, 0.114], dtype="float32")


def _utm(zone: str) -> str:
    return f"EPSG:326{zone[:2]}"


@cache
def _tr(a: str, b: str) -> Transformer:
    return Transformer.from_crs(a, b, always_xy=True)


def load_index() -> list[dict]:
    return json.loads((OUT / "index.json").read_text())


# ── index ─────────────────────────────────────────────────────────────────────


def index() -> None:
    """Which capture each square comes from: as few captures as possible (a seam runs wherever two
    meet), the nearest to nadir and the latest in the year first."""
    import duckdb  # uv run --with duckdb; only this step needs it

    con = duckdb.connect()
    con.execute("install httpfs; load httpfs")
    rows = con.execute(
        f"select zone, region, json_path from read_parquet('{ITEMS}') where zone in ('39N','40N')"  # noqa: S608
    ).fetchall()
    squares: dict[tuple, dict[str, str]] = defaultdict(dict)
    for zone, region, path in rows:
        e, n = map(int, region.split("_"))
        lon, lat = _tr(_utm(zone), "EPSG:4326").transform(e, n)
        if BBOX[0] < lon < BBOX[2] and BBOX[1] < lat < BBOX[3]:
            cap = "_".join(path.split("/")[-1].split("_")[:3])
            squares[(zone, e, n, round(lon, 5), round(lat, 5))][cap] = path
    by_cap: dict[str, set] = defaultdict(set)
    for k, caps in squares.items():
        for c in caps:
            by_cap[c].add(k)

    def meta(c: str) -> tuple[str, dict]:
        k = next(iter(by_cap[c]))
        with urllib.request.urlopen(BUCKET + squares[k][c], timeout=60) as r:  # noqa: S310
            return c, json.load(r)["properties"]

    with ThreadPoolExecutor(8) as pool:
        props = dict(pool.map(meta, by_cap))

    def weight(c: str) -> float:
        tilt = props[c]["view:off_nadir"]
        return (1.0 if c[:8] >= "20221001" else 0.8) * max(0.2, 1 - tilt / 45)

    left, chosen = set(squares), {}
    while left:
        c = max(by_cap, key=lambda c: len(by_cap[c] & left) * weight(c))
        got = by_cap[c] & left
        if not got:
            break
        for k in got:
            chosen[k] = c
        left -= got
    out = [
        {"zone": k[0], "e": k[1], "n": k[2], "lon": k[3], "lat": k[4], "cap": c,
         "path": squares[k][c], "alts": {a: p for a, p in squares[k].items() if a != c}}
        for k, c in chosen.items()
    ]  # fmt: skip
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "index.json").write_text(json.dumps(out))
    (OUT / "captures.json").write_text(json.dumps({c: props[c] for c in set(chosen.values())}))
    used = defaultdict(int)
    for c in chosen.values():
        used[c] += 1
    print(len(out), "squares", len(used), "captures")
    for c, n in sorted(used.items(), key=lambda x: -x[1]):
        print(c, n, round(props[c]["view:off_nadir"], 1))


# ── fetch ─────────────────────────────────────────────────────────────────────


def local(sq: dict) -> Path:
    return OUT / "toa" / sq["cap"] / f"{sq['zone']}_{sq['e']}_{sq['n']}.png"


# Kept as 8-bit square roots: fine steps in the shadows, a third of the bytes.
TOP = 0.9


def _get(sq: dict) -> bool:
    import rasterio

    f = local(sq)
    if f.exists():
        return True
    url = BUCKET + sq["path"].replace("data/json/", "data/tif/").replace("_metadata.json", "_TOA.tif")  # fmt: skip
    for _ in range(3):
        try:
            with urllib.request.urlopen(url, timeout=60) as r:  # noqa: S310
                data = r.read()
            with rasterio.MemoryFile(data) as mem, mem.open() as src:
                dn = src.read([1, 2, 3]).astype("float32")
            refl = dn / 10000
            v = np.sqrt(np.clip(refl / TOP, 0, 1)) * 255
            v = np.where(dn > 0, np.clip(v + 0.5, 1, 255), 0).astype("uint8")
            f.parent.mkdir(parents=True, exist_ok=True)
            tmp = f.with_suffix(".part")
            Image.fromarray(np.moveaxis(v, 0, -1)).save(tmp, "PNG", compress_level=6)
            tmp.replace(f)
            return True
        except (OSError, rasterio.RasterioIOError):
            continue
    return False


def fetch(todo: list[dict]) -> None:
    ok = 0
    with ThreadPoolExecutor(32) as pool:
        for i, r in enumerate(pool.map(_get, todo)):
            ok += r
            if i % 2000 == 0:
                print(i, "/", len(todo), flush=True)
    print("got", ok, "of", len(todo))


def read(sq: dict) -> np.ndarray | None:
    """(SIZE, SIZE, 3) reflectance, NaN where the capture has no data."""
    f = local(sq)
    if not f.exists():
        return None
    v = np.asarray(Image.open(f)).astype("float32")
    if v.shape != (SIZE, SIZE, 3):
        return None
    out = (v / 255) ** 2 * TOP
    out[(v == 0).any(-1)] = np.nan
    return out


# ── the Sentinel-2 winter as reference ────────────────────────────────────────


@cache
def _reader(region: str):
    from pmtiles.reader import MmapSource, Reader

    return Reader(MmapSource((TILES / f"{region}_{YEAR}.pmtiles").open("rb")))


@lru_cache(maxsize=4096)
def _ref_tile(x: int, y: int) -> np.ndarray:
    for r in REGIONS:
        data = _reader(r).get(14, x, y)
        if data:
            return np.asarray(Image.open(io.BytesIO(data)).convert("RGB"))
    return np.zeros((256, 256, 3), "uint8")


def ref_window(x0: float, y0: float, w: int, h: int) -> np.ndarray:
    """Zoom-14 reference pixels, (h, w, 3) from integer pixel (x0, y0)."""
    out = np.zeros((h, w, 3), "uint8")
    for ty in range(y0 // 256, (y0 + h - 1) // 256 + 1):
        for tx in range(x0 // 256, (x0 + w - 1) // 256 + 1):
            t = _ref_tile(tx, ty)
            xa, ya = max(x0, tx * 256), max(y0, ty * 256)
            xb, yb = min(x0 + w, tx * 256 + 256), min(y0 + h, ty * 256 + 256)
            out[ya - y0 : yb - y0, xa - x0 : xb - x0] = t[
                ya - ty * 256 : yb - ty * 256, xa - tx * 256 : xb - tx * 256
            ]
    return out


def to_px(zone: str, e, n, z: int):
    x, y = _tr(_utm(zone), "EPSG:3857").transform(e, n)
    s = 256 * 2**z / WORLD
    return (np.asarray(x) + WORLD / 2) * s, (WORLD / 2 - np.asarray(y)) * s


# ── place: how far each square is off ─────────────────────────────────────────

STEP = 4  # m, the grid squares are compared on
REACH = 12  # steps searched each way: 48 m


def _highpass(a: np.ndarray) -> np.ndarray:
    return a - ndimage.gaussian_filter(a, 8)


def ref_on_utm(sq: dict, pad: int) -> np.ndarray:
    """Reference RGB on the square's own UTM grid, STEP metres, ``pad`` steps wider each way."""
    n = SIZE // STEP + 2 * pad
    ee = sq["e"] + (np.arange(n) - pad + 0.5) * STEP
    nn = sq["n"] - (np.arange(n) - pad + 0.5) * STEP
    E, N = np.meshgrid(ee, nn)
    px, py = to_px(sq["zone"], E, N, 14)
    x0, y0 = int(px.min()) - 3, int(py.min()) - 3
    win = ref_window(x0, y0, int(px.max()) - x0 + 5, int(py.max()) - y0 + 5).astype("float32")
    c = [py - y0 - 0.5, px - x0 - 0.5]
    return np.stack(
        [ndimage.map_coordinates(win[..., i], c, order=1, mode="nearest") for i in range(3)], -1
    )


def _measure(sq: dict) -> list | None:
    """[east, south, correlation, ref std, own coarse std, share empty, 3 gains, 3 offsets]"""
    a = read(sq)
    if a is None:
        return None
    empty = float(np.isnan(a[..., 0]).mean())
    if empty > 0.5:
        return None
    a = np.where(np.isfinite(a), a, np.nanmedian(a, axis=(0, 1)))
    small = a.reshape(SIZE // STEP, STEP, SIZE // STEP, STEP, 3).mean((1, 3))
    y = ndimage.gaussian_filter(small @ LUMA, 1.0)  # to the 10 m picture's blur
    wide = ref_on_utm(sq, REACH)
    ref = wide @ LUMA
    g = _highpass(y)
    n = y.shape[0]
    g = (g - g.mean()) / (g.std() + 1e-9)
    R = _highpass(ref)
    best = np.full((2 * REACH + 1,) * 2, -1.0)
    for dy in range(2 * REACH + 1):
        for dx in range(2 * REACH + 1):
            w = R[dy : dy + n, dx : dx + n]
            best[dy, dx] = ((w - w.mean()) / (w.std() + 1e-6) * g).mean()
    dy, dx = np.unravel_index(best.argmax(), best.shape)
    at = wide[dy : dy + n, dx : dx + n]
    gains, offsets = [], []
    for i in range(3):
        xb, yb = ndimage.gaussian_filter(small[..., i], 4), ndimage.gaussian_filter(at[..., i], 4)
        k = float(yb.std() / (xb.std() + 1e-6))
        gains.append(k)
        offsets.append((float(xb.mean()), float(yb.mean())))
    coarse = float(ndimage.gaussian_filter(y, 6).std() * 600)
    return [
        int(dx - REACH) * STEP, int(dy - REACH) * STEP, float(best.max()), float(ref.std()),
        coarse, empty, *gains, *[v for o in offsets for v in o],
    ]  # fmt: skip


# A square that does not look like the winter picture is cloud: built-up land that does not
# correlate, or bright blobs over what should be plain sea or sand.
MIN_CORR, BUILT_STD, PLAIN_STD, CLOUD_STD = 0.2, 16.0, 7.0, 18.0


def usable(m: dict) -> bool:
    if m["ref"] > BUILT_STD:
        return m["corr"] >= MIN_CORR
    return not (m["ref"] < PLAIN_STD and m["coarse"] > CLOUD_STD)


def key(sq: dict) -> str:
    return f"{sq['cap']}/{sq['zone']}_{sq['e']}_{sq['n']}"


def place(todo: list[dict]) -> None:
    """Writes shifts.json, per square: metres east and south, and the line per band that brings the
    capture onto the map's colours. Both are medians over the squares of the same capture around it,
    so neighbours get the same ones and no chessboard shows."""
    from concurrent.futures import ProcessPoolExecutor

    with ProcessPoolExecutor(2) as pool:
        raw = list(pool.map(_measure, todo, chunksize=32))
    by_cap = defaultdict(list)
    for sq, m in zip(todo, raw, strict=True):
        if m is not None:
            by_cap[(sq["cap"], sq["zone"])].append((sq, m))
    out = {}
    for (cap, _), items in by_cap.items():
        pos = np.array([(s["e"], s["n"]) for s, _ in items], float)
        m = np.array([v for _, v in items])
        good = (m[:, 2] > 0.45) & (m[:, 3] > 8)
        for i, (s, _) in enumerate(items):
            d = np.hypot(*(pos - pos[i]).T)
            near = good & (d < 2000)
            if near.sum() < 5:
                near = good & (d <= np.sort(d[good])[min(9, good.sum() - 1)]) if good.any() else good  # fmt: skip
            if near.any():
                dx, dy = np.median(m[near, :2], axis=0)
                k = np.median(m[near, 6:9], axis=0)
                x, y = np.median(m[near, 9:15:2], axis=0), np.median(m[near, 10:15:2], axis=0)
            else:
                dx = dy = 0.0
                k, x, y = m[i, 6:9].clip(0, 900), m[i, 9:15:2], m[i, 10:15:2]
            out[key(s)] = {
                "dx": float(dx), "dy": float(dy), "corr": round(float(m[i, 2]), 2),
                "ref": round(float(m[i, 3]), 1), "coarse": round(float(m[i, 4]), 1),
                "empty": round(float(m[i, 5]), 3), "k": [round(float(v), 2) for v in k],
                "b": [round(float(v), 2) for v in y - k * x],
            }  # fmt: skip
        print(cap, len(items), "good", int(good.sum()), flush=True)
    (OUT / "shifts.json").write_text(json.dumps(out))


def alternates(todo: list[dict]) -> list[dict]:
    """Second choices for squares whose capture is cloudy or runs out, two each, newest first."""
    shifts = json.loads((OUT / "shifts.json").read_text())
    out = []
    for s in todo:
        m = shifts.get(key(s))
        if m and usable(m) and m["empty"] < 0.01:
            continue
        for cap in sorted(s["alts"], reverse=True)[:2]:
            out.append({**s, "cap": cap, "path": s["alts"][cap], "alts": {}, "second": True})
    return out


# ── tiles ─────────────────────────────────────────────────────────────────────

BLOCK_Z = 13
BLOCK = 256 * 2 ** (Z - BLOCK_Z)
EDGE = 256  # px around a block, so fades and blurs meet at its border
SLIT = 14  # px
FADE = 48  # px over which the layer ends
SHORE = 26  # zoom-14 px, about 250 m
COLOUR_SIGMA = 6  # zoom-14 px (about 55 m): coarser than this the colours are Sentinel-2's


def _block(job: tuple) -> list[tuple[int, int, int, bytes]]:
    bx, by, squares, shifts = job
    n = BLOCK + 2 * EDGE
    ox, oy = bx * BLOCK - EDGE, by * BLOCK - EDGE
    img = np.zeros((n, n, 3), "float32")
    mask = np.zeros((n, n), bool)
    for sq in squares:
        m = shifts[key(sq)]
        if not usable(m):
            continue
        a = read(sq)
        if a is None:
            continue
        ok = np.isfinite(a[..., 0])
        if not ok.all():  # the end of the capture: a margin off it, and no black in the cubic
            ok = ndimage.binary_erosion(ok, iterations=3, border_value=1)
            a = np.where(np.isfinite(a), a, 0)
        a = a * m["k"] + m["b"]
        e0, n1 = sq["e"] + m["dx"], sq["n"] - m["dy"]
        cx, cy = to_px(sq["zone"], [e0, e0 + SIZE, e0, e0 + SIZE], [n1, n1, n1 - SIZE, n1 - SIZE], Z)  # fmt: skip
        xa, xb = max(0, int(cx.min() - ox)), min(n, int(cx.max() - ox) + 1)
        ya, yb = max(0, int(cy.min() - oy)), min(n, int(cy.max() - oy) + 1)
        if xa >= xb or ya >= yb:
            continue
        X, Y = np.meshgrid(np.arange(xa, xb) + ox + 0.5, np.arange(ya, yb) + oy + 0.5)
        s = WORLD / (256 * 2**Z)
        E, N = _tr("EPSG:3857", _utm(sq["zone"])).transform(X * s - WORLD / 2, WORLD / 2 - Y * s)
        col, row = E - e0 - 0.5, n1 - N - 0.5
        inside = (col > -0.6) & (col < SIZE - 0.4) & (row > -0.6) & (row < SIZE - 0.4)
        inside &= ok[np.clip(row + 0.5, 0, SIZE - 1).astype(int), np.clip(col + 0.5, 0, SIZE - 1).astype(int)]  # fmt: skip
        for i in range(3):
            v = ndimage.map_coordinates(a[..., i], [row, col], order=3, mode="nearest")
            part = img[ya:yb, xa:xb, i]
            part[inside] = v[inside]
        mask[ya:yb, xa:xb] |= inside
    if not mask[EDGE:-EDGE, EDGE:-EDGE].any():
        return []
    # Two captures shifted apart leave a slit: close it with the nearest pixel.
    if not mask.all():
        dist, (iy, ix) = ndimage.distance_transform_edt(~mask, return_indices=True)
        closed = ndimage.binary_closing(np.pad(mask, SLIT), iterations=SLIT)[SLIT:-SLIT, SLIT:-SLIT]
        fill = closed & ~mask & (dist <= SLIT)
        img[fill] = img[iy[fill], ix[fill]]
        mask |= fill
    # Coarse colours from the winter picture, across squares and captures alike.
    k = 2 ** (Z - 14)
    h = n // k
    m8 = w8 = mask.reshape(h, k, h, k).mean((1, 3))
    ref = ref_window(ox // k, oy // k, h, h).astype("float32")
    w8 = w8 * (ref.max(-1) > 0)  # a hole in the reference has no colour to give
    norm = np.maximum(ndimage.gaussian_filter(w8, COLOUR_SIGMA), 1e-3)
    for i in range(3):
        low = (img[..., i] * mask).reshape(h, k, h, k).mean((1, 3))
        diff = (
            ndimage.gaussian_filter((ref[..., i] - low / np.maximum(m8, 1e-3)) * w8, COLOUR_SIGMA)
            / norm
        )
        img[..., i] += ndimage.zoom(diff, k, order=1, grid_mode=True, mode="nearest")
    alpha = np.clip(ndimage.distance_transform_edt(mask) / FADE, 0, 1)
    # No reference there (outside every regional layer): nothing to take colours from.
    blank = ndimage.binary_opening(ref.max(-1) == 0, iterations=4)  # single black pixels are shadow
    blank = np.repeat(np.repeat(blank, k, 0), k, 1)
    alpha[blank] = 0
    # Open sea has no detail, only the squares' own brightness: the layer ends SHORE px off the land.
    water = (ref[..., 0] < 75) & (ref[..., 2] > ref[..., 0] + 8)
    water = ndimage.binary_opening(water, iterations=5)  # building shadows are small
    near = ndimage.gaussian_filter(
        (ndimage.distance_transform_edt(water) < SHORE).astype("float32"), 6
    )
    alpha *= ndimage.zoom(near, k, order=1, grid_mode=True, mode="nearest")
    rgba = np.dstack([np.clip(img, 0, 255), alpha * 255])[EDGE:-EDGE, EDGE:-EDGE].astype("uint8")
    out = []
    cur = Image.fromarray(rgba, "RGBA")
    for z in range(Z, BLOCK_Z - 1, -1):
        f = 2 ** (z - BLOCK_Z)
        arr = np.asarray(cur)
        for ty in range(f):
            for tx in range(f):
                t = arr[ty * 256 : ty * 256 + 256, tx * 256 : tx * 256 + 256]
                if not t[..., 3].any():
                    continue
                im = Image.fromarray(t, "RGBA")
                if t[..., 3].min() == 255:
                    im = im.convert("RGB")
                buf = io.BytesIO()
                im.save(buf, "WEBP", quality=74, method=4)
                out.append((z, bx * f + tx, by * f + ty, buf.getvalue()))
        cur = cur.resize((cur.width // 2, cur.height // 2), Image.Resampling.BOX)
    return out


def tiles(todo: list[dict], target: Path) -> None:
    from concurrent.futures import ProcessPoolExecutor

    from pmtiles.tile import zxy_to_tileid

    shifts = json.loads((OUT / "shifts.json").read_text())
    todo = [s for s in todo if key(s) in shifts]
    size = {}
    for s in todo:
        size[s["cap"]] = size.get(s["cap"], 0) + 1
    # Second choices at the bottom, the widest captures on top.
    todo.sort(key=lambda s: (not s.get("second"), size[s["cap"]], s["cap"]))
    blocks = defaultdict(list)
    for s in todo:
        cx, cy = to_px(s["zone"], [s["e"], s["e"] + SIZE], [s["n"], s["n"] - SIZE], Z)
        xs = range(int(cx.min() - EDGE - 60) // BLOCK, int(cx.max() + EDGE + 60) // BLOCK + 1)
        ys = range(int(cy.min() - EDGE - 60) // BLOCK, int(cy.max() + EDGE + 60) // BLOCK + 1)
        for bx in xs:
            for by in ys:
                blocks[(bx, by)].append(s)
    print(len(todo), "squares", len(blocks), "blocks", flush=True)
    done = {}
    jobs = [
        (bx, by, sq, {key(q): shifts[key(q)] for q in sq})
        for (bx, by), sq in sorted(blocks.items())
    ]
    with ProcessPoolExecutor(2) as pool:
        for i, part in enumerate(pool.map(_block, jobs)):
            for z, x, y, data in part:
                done[zxy_to_tileid(z, x, y)] = data
            if i % 50 == 0:
                print(i, "/", len(jobs), len(done), "tiles", flush=True)
    for part, (lon0, lon1) in PARTS.items():
        lo = int((lon0 + 180) / 360 * 2**BLOCK_Z)
        hi = int((lon1 + 180) / 360 * 2**BLOCK_Z)
        mine = {t: d for t, d in done.items() if lo <= _block_x(t) < hi}
        if mine:
            out = target.with_name(f"{target.stem}_{part}.pmtiles")
            _write(out, mine, [s for s in todo if lon0 - 0.1 <= s["lon"] < lon1 + 0.1])


# Two files: wrangler uploads to R2 up to 300 MB a file.
PARTS = {"west": (50.0, 54.95), "east": (54.95, 57.0)}


def _block_x(tile_id: int) -> int:
    from pmtiles.tile import tileid_to_zxy

    z, x, _ = tileid_to_zxy(tile_id)
    return x >> (z - BLOCK_Z)


def _write(target: Path, done: dict[int, bytes], squares: list[dict]) -> None:
    from pmtiles.tile import Compression, TileType
    from pmtiles.writer import Writer

    lons, lats = [s["lon"] for s in squares], [s["lat"] for s in squares]
    target.parent.mkdir(parents=True, exist_ok=True)
    with target.open("wb") as f:
        w = Writer(f)
        for tid in sorted(done):
            w.write_tile(tid, done[tid])
        w.finalize(
            {
                "tile_type": TileType.WEBP,
                "tile_compression": Compression.NONE,
                "min_zoom": MIN_Z,
                "max_zoom": Z,
                "min_lon_e7": int(min(lons) * 1e7),
                "min_lat_e7": int((min(lats) - 0.004) * 1e7),
                "max_lon_e7": int((max(lons) + 0.004) * 1e7),
                "max_lat_e7": int(max(lats) * 1e7),
                "center_zoom": 14,
                "center_lon_e7": int(sum(lons) / len(lons) * 1e7),
                "center_lat_e7": int(sum(lats) / len(lats) * 1e7),
            },
            {
                "name": "Satellogic EarthView 2022",
                "attribution": "Satellogic EarthView, CC BY 4.0",
                "description": "1 m, July-December 2022, colours matched to Sentinel-2",
            },
        )
    print(target, len(done), "tiles", round(target.stat().st_size / 1e6), "MB")


def main() -> None:
    step = sys.argv[1] if len(sys.argv) > 1 else ""
    bbox = None
    for a in sys.argv[2:]:
        m = re.fullmatch(r"--bbox=([\d.,]+)", a)
        if m:
            bbox = tuple(float(v) for v in m.group(1).split(","))
    if step == "index":
        return index()
    todo = load_index()
    if bbox:
        todo = [
            s for s in todo if bbox[0] <= s["lon"] <= bbox[2] and bbox[1] <= s["lat"] <= bbox[3]
        ]
    second = OUT / "second.json"
    if step == "alternates":  # after place; then fetch and place once more
        more = alternates(todo)
        second.write_text(json.dumps(more))
        print(len(more), "second choices")
        return
    if second.exists():
        todo += json.loads(second.read_text())
    if step == "fetch":
        fetch(todo)
    elif step == "place":
        place(todo)
    elif step == "tiles":
        tiles(
            todo, TILES / ("satellogic_2022.pmtiles" if bbox is None else "satellogic_test.pmtiles")
        )
    else:
        raise SystemExit(__doc__)


if __name__ == "__main__":
    main()
