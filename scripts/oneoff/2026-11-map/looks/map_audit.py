"""The whole UAE map per winter: the four regional layers at zoom 9, how they agree where they overlap.

    python map_audit.py <tiles dir> <out dir> [year ...]

Writes <out>/<year>.jpg (the regions as the site stacks them, Dubai on top, small) and prints, per
pair of regions, the median difference (levels, R G B) on the same ground where both have pixels.
"""

import io
import math
import sys
from itertools import combinations
from pathlib import Path

import numpy as np
from PIL import Image
from pmtiles.reader import MmapSource, Reader

Z = 9
BOX = (51.5, 22.6, 56.5, 26.1)
ORDER = ("abu_dhabi", "east", "north", "dubai")  # bottom to top


def px(lon, lat, z=Z):
    n = 256 * 2**z
    s = math.sin(math.radians(lat))
    return (lon + 180) / 360 * n, (0.5 - math.log((1 + s) / (1 - s)) / (4 * math.pi)) * n


def region(path: Path):
    x0, y0 = px(BOX[0], BOX[3])
    x1, y1 = px(BOX[2], BOX[1])
    tx0, ty0, tx1, ty1 = int(x0 // 256), int(y0 // 256), int(x1 // 256), int(y1 // 256)
    out = np.zeros(((ty1 - ty0 + 1) * 256, (tx1 - tx0 + 1) * 256, 4), "uint8")
    if not path.exists():
        return out
    with path.open("rb") as f:
        r = Reader(MmapSource(f))
        for tx in range(tx0, tx1 + 1):
            for ty in range(ty0, ty1 + 1):
                d = r.get(Z, tx, ty)
                if d:
                    out[(ty - ty0) * 256 : (ty - ty0 + 1) * 256, (tx - tx0) * 256 : (tx - tx0 + 1) * 256] = np.asarray(
                        Image.open(io.BytesIO(d)).convert("RGBA")
                    )
    return out


def main():
    tiles, out = Path(sys.argv[1]), Path(sys.argv[2])
    out.mkdir(parents=True, exist_ok=True)
    years = [int(y) for y in sys.argv[3:]] or list(range(1986, 2027))
    for y in years:
        layers = {r: region(tiles / f"{r}_{y}.pmtiles") for r in ORDER}
        canvas = np.zeros(layers["dubai"].shape[:2] + (3,), "float32") + 30
        for r in ORDER:
            a = layers[r][..., 3:4] / 255
            canvas = canvas * (1 - a) + layers[r][..., :3] * a
        Image.fromarray(canvas.astype("uint8")).resize(
            (canvas.shape[1] // 2, canvas.shape[0] // 2), Image.Resampling.LANCZOS
        ).save(out / f"{y}.jpg", quality=85)
        notes = []
        for a, b in combinations(ORDER, 2):
            A, B = layers[a], layers[b]
            both = (A[..., 3] > 250) & (B[..., 3] > 250)
            if both.sum() < 200:
                continue
            land = both & (A[..., 0] > 100) & (B[..., 0] > 100)
            if land.sum() < 200:
                continue
            d = np.median(A[land][:, :3].astype(int) - B[land][:, :3].astype(int), 0)
            notes.append(f"{a}-{b} {int(land.sum())}px {d.astype(int).tolist()}")
        print(y, " | ".join(notes) or "no overlap", flush=True)


if __name__ == "__main__":
    main()
