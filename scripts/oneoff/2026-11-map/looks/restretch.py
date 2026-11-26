"""North and east layers onto Dubai's stretch (one-off, 2026-11-26).

    python restretch.py layer <src.pmtiles> <dst.pmtiles>
    python restretch.py detail <src.pmtiles> <dst.pmtiles>   # satellogic: only where north/east gave the colour

Display is linear (gamma 1): v' = ((v/255)*(hi_n-lo_n) + lo_n - lo_d) / (hi_d-lo_d). Alpha stays.
Run from the worktree's pipeline/ (imports sandtocity).
"""

import io
import sys
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache
from pathlib import Path

import numpy as np
from PIL import Image
from pmtiles.reader import MmapSource, Reader, all_tiles
from pmtiles.tile import zxy_to_tileid
from pmtiles.writer import Writer

sys.path.insert(0, ".")
from sandtocity import country  # noqa: E402

import os

SRC = os.environ.get("SRC_REGION", "north")  # north/east share one old stretch; abu_dhabi its own
LO_N, HI_N = {
    "north": (np.array([0.0006, 0.005, 0.0012]), np.array([0.3219, 0.2435, 0.1699])),
    "abu_dhabi": (np.array([-0.0015, -0.0008, -0.0076]), np.array([0.4265, 0.3633, 0.2837])),
}[SRC]
LO_D, HI_D = np.array([0.0015, 0.0053, -0.0001]), np.array([0.3913, 0.3175, 0.2378])
A = (HI_N - LO_N) / (HI_D - LO_D)  # v' = A*v + B (v in 0..255)
B = (LO_N - LO_D) / (HI_D - LO_D) * 255
MARK = "stretch" if SRC == "north" else f"stretch_{SRC}"
KEEP = [
    *("tile_type", "tile_compression", "min_zoom", "max_zoom", "center_zoom"),
    *("min_lon_e7", "min_lat_e7", "max_lon_e7", "max_lat_e7", "center_lon_e7", "center_lat_e7"),
]
TILES = Path("/Users/iaksenov/Documents/projects/sandtocity/code/apps/web/public/tiles")


def convert(a: np.ndarray, where: np.ndarray | None = None) -> np.ndarray:
    v = a[..., :3].astype("float32")
    new = v * A + B
    if where is not None:
        new = np.where(where[..., None], new, v)
    rgb = np.clip(new + 0.5, 0, 255).astype("uint8")
    return np.dstack([rgb, a[..., 3]])


@lru_cache(maxsize=None)
def _reader(region: str):
    return Reader(MmapSource((TILES / f"{region}_2023.pmtiles").open("rb")))


@lru_cache(maxsize=None)
def _region(x14: int, y14: int) -> bool:
    """True where satellogic_layer.py took its colours from north or east: the first of dubai, north,
    east, abu_dhabi with a zoom-14 tile there gave them."""
    for r in ("dubai", "north", "east", "abu_dhabi"):
        if _reader(r).get(14, x14, y14):
            return r == SRC if SRC == "abu_dhabi" else r in ("north", "east")
    return False


GAIN = None  # tie mode: (3,) per-band gain for this file


def redraw_tie(data: bytes, z: int, x: int, y: int) -> bytes:
    a = np.asarray(Image.open(io.BytesIO(data)).convert("RGBA"))
    rgb = np.clip(a[..., :3].astype("float32") * GAIN + 0.5, 0, 255).astype("uint8")
    return country._webp(np.dstack([rgb, a[..., 3]]))


def redraw_layer(data: bytes, z: int, x: int, y: int) -> bytes:
    a = np.asarray(Image.open(io.BytesIO(data)).convert("RGBA"))
    return country._webp(convert(a))


def redraw_detail(data: bytes, z: int, x: int, y: int) -> bytes | None:
    a = np.asarray(Image.open(io.BytesIO(data)).convert("RGBA"))
    n = a.shape[0]
    if z >= 14:
        k = 2 ** (z - 14)
        if not _region(x // k, y // k):
            return None  # unchanged
        return country._webp(convert(a))
    # z 13 or less: a tile spans several zoom-14 tiles
    k = 2 ** (14 - z)
    step = n // k
    where = np.zeros(a.shape[:2], bool)
    for i in range(k):
        for j in range(k):
            where[j * step : (j + 1) * step, i * step : (i + 1) * step] = _region(x * k + i, y * k + j)
    if not where.any():
        return None
    return country._webp(convert(a, where))


def run(mode: str, source: Path, target: Path) -> None:
    with source.open("rb") as f:
        mem = MmapSource(f)
        reader = Reader(mem)
        header, meta = reader.header(), reader.metadata()
        mark = "tie" if mode == "tie" else MARK
        if meta.get(mark):
            raise SystemExit(f"{source}: already has {mark}")
        tiles = [(zxy_to_tileid(*k), *k, d) for k, d in all_tiles(mem)]
    fn = {"layer": redraw_layer, "detail": redraw_detail, "tie": redraw_tie}[mode]
    changed = 0
    with ThreadPoolExecutor(12) as pool:
        done = pool.map(lambda t: (t[0], t[4], fn(t[4], t[1], t[2], t[3])), sorted(tiles))
        target.parent.mkdir(parents=True, exist_ok=True)
        part = target.with_suffix(".part")
        with part.open("wb") as f:
            writer = Writer(f)
            for tid, old, new in done:
                if new is not None:
                    changed += 1
                writer.write_tile(tid, new if new is not None else old)
            writer.finalize({k: header[k] for k in KEEP}, {**meta, mark: "dubai"})
    part.replace(target)
    print(target.name, len(tiles), changed, target.stat().st_size, flush=True)


if __name__ == "__main__":
    if sys.argv[1] == "tie":  # tie <src> <dst> <ties.json>: gain by region and year from the file name
        import json

        region, year = Path(sys.argv[2]).stem.rsplit("_", 1)
        GAIN = np.clip(np.array(json.load(open(sys.argv[4]))[region][year]), 0.8, 1.25).astype("float32")
    run(sys.argv[1], Path(sys.argv[2]), Path(sys.argv[3]))
