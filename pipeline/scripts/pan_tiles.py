"""The 15 m band on a layer already drawn, for a region whose colour chunks are no longer on disk.

    uv run python scripts/pan_tiles.py abu_dhabi 2005 out.pmtiles
    uv run python scripts/pan_tiles.py abu_dhabi 2010 out.pmtiles fine   # and layer_avnir.py's 10 m

Takes the tiles of apps/web/public/tiles/<region>_<year>.pmtiles and multiplies their brightness by the
detail of the band, as detail.add_pan does with reflectance: the look's stretch is a straight line, so
only the dark end differs a little. The band is downloaded per chunk and dropped once drawn (a year of
Abu Dhabi is 1.8 GB). Chunks of open sea keep their tiles.
"""

from __future__ import annotations

import io
import logging
import math
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import numpy as np  # noqa: E402
from PIL import Image  # noqa: E402
from pmtiles.reader import MmapSource, Reader  # noqa: E402

from sandtocity import country, detail, look, pan  # noqa: E402
from sandtocity import sources as src  # noqa: E402

log = logging.getLogger("pan_tiles")
TOP = 13
SIDE = 2 ** (TOP - 9)  # zoom-13 tiles on a side of a zoom-9 chunk
LAND = 0.03  # a chunk with less land than this keeps its tiles


def _twice(img: np.ndarray) -> np.ndarray:
    h, w = img.shape[:2]
    return np.asarray(Image.fromarray(img, "RGBA").resize((w * 2, h * 2), Image.Resampling.BICUBIC))


def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(message)s")
    region, year, target = sys.argv[1], int(sys.argv[2]), Path(sys.argv[3])
    fine = sys.argv[4:] == ["fine"]
    pan.MAX_SCENES = 7  # twenty-odd chunks a year
    bbox = country.REGIONS[region]
    data = ROOT.parent / "data" / region
    lk = look.load(data)
    lo, hi = look.limits(lk)
    src.configure_public()
    pan.setup()
    file = ROOT.parent / "apps" / "web" / "public" / "tiles" / f"{region}_{year}.pmtiles"
    with file.open("rb") as f:
        tiles = Reader(MmapSource(f))

        def stitched(cx: int, cy: int) -> np.ndarray:
            out = np.zeros((SIDE * 256, SIDE * 256, 4), "uint8")
            for i in range(SIDE):
                for j in range(SIDE):
                    t = tiles.get(TOP, cx * SIDE + i, cy * SIDE + j)
                    if t:
                        a = np.asarray(Image.open(io.BytesIO(t)).convert("RGBA"))
                        out[j * 256 : (j + 1) * 256, i * 256 : (i + 1) * 256] = a
            return out

        def draw(cx: int, cy: int) -> np.ndarray:
            img = stitched(cx, cy)
            # Reflectance in the year's common scale, near enough to tell land from water.
            red = img[..., 0] / 255 * (hi[0] - lo[0]) + lo[0]
            seen = img[..., 3] > 0
            if (detail.land_weight(red) * seen).mean() < LAND:
                return _twice(img) if fine else img
            got = pan.chunk(year, cx, cy)
            ten = country._fine_chunk(data / f"fine_{year}", cx, cy, 0) if fine else None
            if got is None and ten is None:
                return img if not fine else _twice(img)
            span = (hi - lo)[:, None, None].astype("float32")
            base = lo[:, None, None].astype("float32")
            refl = img[..., :3].transpose(2, 0, 1) / np.float32(255) * span + base
            metres = country.WORLD / 2 ** (TOP + 8)
            metres *= math.cos(math.radians(country._tile_lonlat(cx, cy, country.CHUNK_Z)[1]))
            alpha = img[..., 3]
            if got is not None:  # onto the tiles' colour first: Collection 1 lies 10-30 m off
                got = pan.align(
                    pan.clean(got, year), np.where(seen, refl.mean(axis=0), np.nan), metres
                )
            if fine:
                refl = detail.upsample(refl, 2)
                alpha = np.repeat(np.repeat(alpha, 2, axis=0), 2, axis=1)
                metres /= 2
            m = country.MARGIN * 4
            refl = np.pad(refl, ((0, 0), (m, m), (m, m)), "reflect")
            if got is not None:
                got = detail.upsample(got[None], 2)[0] if fine else got
                refl = detail.add_pan(refl, np.pad(got, m, mode="reflect"), metres)
            if ten is not None:
                ten = np.pad(ten, ((0, 0), (m, m), (m, m)), "reflect")
                refl = detail.add_fine(refl, ten, metres)
            rgb = (
                np.clip((refl - base) / span * 255 + 0.5, 0, 255).astype("uint8").transpose(1, 2, 0)
            )
            how = detail.LAYER_S2 if fine else detail.LAYER_PAN
            rgb = detail.sharpen(rgb, how, detail.land_weight(refl[0]))[m:-m, m:-m]
            return np.concatenate([rgb, alpha[..., None]], axis=-1)

        present = [c for c in country.chunks(bbox) if tiles.get(9, *c) is not None]
        tmp = target.with_name(target.name + ".part")
        country.pack(
            present,
            draw,
            TOP + fine,
            tmp,
            bbox,
            f"{region.title()} {year}",
            "Landsat courtesy of the U.S. Geological Survey",
            f"Landsat winter {year} median with the 15 m band, harmonised to OLI",
        )
        os.replace(tmp, target)


if __name__ == "__main__":
    main()
