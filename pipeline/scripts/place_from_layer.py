"""Cut a place's winters out of the regional layers already on disk, nothing to download.

    uv run python scripts/place_from_layer.py liwa al_dhaid ...

Writes data/<place>/landsat/landsat_<year>.tif and data/<place>/s2/s2_<year>.tif (RGB, Web
Mercator), which export_web_samples.py takes like any other composite. Source, per year: the layer's
chunks (data/<region>/then_<year>, s2_<year>); where they are not kept (Abu Dhabi is too big), its
tiles (apps/web/public/tiles/<region>_<year>.pmtiles) turned back from the region's look into
reflectance. Those are sharpened already: the `sharpened` tag keeps gif.render from doing it twice.
Layers have their clouds and Landsat 7 gaps filled, at the layer's own pixel size (35 m, 9 m).
"""

from __future__ import annotations

import io
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import numpy as np  # noqa: E402
from affine import Affine  # noqa: E402
from export_web_samples import REGION_LOOKS, _region_look  # noqa: E402
from PIL import Image  # noqa: E402

from sandtocity import country, look  # noqa: E402
from sandtocity.config import get_area  # noqa: E402
from sandtocity.io import Grid, write_cog  # noqa: E402

DATA = ROOT.parent / "data"
TILES = ROOT.parent / "apps" / "web" / "public" / "tiles"
MIN_VALID = 0.98
# Pixels around the box, so warping to the frame's grid has neighbours at the edge.
MARGIN = 4


def from_chunks(folder: Path, box) -> np.ndarray | None:
    out = look._crop(folder, box)
    return out if np.isfinite(out).all(axis=0).mean() >= MIN_VALID else None


def from_tiles(path: Path, box, lk: dict, year: int) -> np.ndarray | None:
    from pmtiles.reader import MmapSource, Reader

    if not path.exists():
        return None
    left, top, right, bottom = box
    rgb = np.full((3, bottom - top, right - left), np.nan, "float32")
    with path.open("rb") as f:
        reader = Reader(MmapSource(f))
        for tx in range(left // 256, (right - 1) // 256 + 1):
            for ty in range(top // 256, (bottom - 1) // 256 + 1):
                data = reader.get(country.MAX_Z, tx, ty)
                if data is None:
                    continue
                a = np.asarray(Image.open(io.BytesIO(data)).convert("RGBA")).astype("float32")
                a[a[..., 3] < 255] = np.nan
                x0, y0 = max(left, tx * 256), max(top, ty * 256)
                x1, y1 = min(right, tx * 256 + 256), min(bottom, ty * 256 + 256)
                part = a[y0 - ty * 256 : y1 - ty * 256, x0 - tx * 256 : x1 - tx * 256, :3]
                rgb[:, y0 - top : y1 - top, x0 - left : x1 - left] = part.transpose(2, 0, 1)
    if np.isfinite(rgb).all(axis=0).mean() < MIN_VALID:
        return None
    lo, hi = (v.reshape(3, 1, 1) for v in look.limits(lk))
    line = lk["years"][str(year)]
    a, b = (np.asarray(line[k], dtype="float32").reshape(3, 1, 1) for k in ("a", "b"))
    common = lo + (rgb / 255) ** lk["gamma"] * (hi - lo)
    # Zero and below reads as nodata further on.
    return np.where(np.isfinite(rgb), np.maximum((common - b) / a, 1e-4), np.nan)


def cut(name: str, years=range(1986, 2027)) -> None:
    area = get_area(name)
    region = _region_look(area.bbox, {r: r for r in REGION_LOOKS})
    if region is None:
        raise SystemExit(f"{name}: outside every regional layer")
    lk = look.load(DATA / region)
    done = {"chunks": 0, "tiles": 0}
    missing = []
    for year in years:
        folder = look._layer_dir(DATA / region, year)
        sensor = "s2" if year >= country.S2_FIRST else "landsat"
        x0, y0, x1, y1 = look._box(area.bbox, country.MAX_Z)
        box = (x0 - MARGIN, y0 - MARGIN, x1 + MARGIN, y1 + MARGIN)
        source, rgb = "chunks", from_chunks(folder, box)
        if rgb is None:
            source, rgb = "tiles", from_tiles(TILES / f"{region}_{year}.pmtiles", box, lk, year)
        if rgb is None:
            missing.append(year)
            continue
        done[source] += 1
        res = country.WORLD / (256 * 2**country.MAX_Z)
        t = Affine(
            res, 0, box[0] * res - country.WORLD / 2, 0, -res, country.WORLD / 2 - box[1] * res
        )
        write_cog(
            DATA / name / sensor / f"{sensor}_{year}.tif",
            rgb.astype("float32"),
            Grid("EPSG:3857", t, rgb.shape[2], rgb.shape[1]),
            ["red", "green", "blue"],
            tags={"layer": region, "source": source, "sharpened": str(int(source == "tiles"))},
        )
    country.use_landsat()
    print(
        f"→ {name} ({region}): {done['chunks']} from chunks, {done['tiles']} from tiles; missing {missing}"
    )


if __name__ == "__main__":
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    for place in sys.argv[1:]:
        cut(place)
