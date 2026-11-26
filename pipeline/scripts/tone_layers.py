"""Put the gains of sandtocity/tone.py on layers already drawn.

    uv run python scripts/tone_layers.py <folder of pmtiles without the gains> <folder for the result> <region> [year ...]

The last step for every layer of a year in tone.YEARS, after country_layer.py and pan_tiles.py: a layer
drawn again has to go through it again, and one that has been through it must not go twice. Alpha (holes,
the fading edge) stays as it is.
"""

from __future__ import annotations

import io
import os
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import numpy as np  # noqa: E402
from PIL import Image  # noqa: E402
from pmtiles.reader import MmapSource, Reader, all_tiles  # noqa: E402
from pmtiles.tile import zxy_to_tileid  # noqa: E402
from pmtiles.writer import Writer  # noqa: E402

from sandtocity import country, tone  # noqa: E402

THREADS = int(os.environ.get("TONE_THREADS", "3"))
MARK = "toned"
KEEP = [
    *("tile_type", "tile_compression", "min_zoom", "max_zoom", "center_zoom"),
    *("min_lon_e7", "min_lat_e7", "max_lon_e7", "max_lat_e7", "center_lon_e7", "center_lat_e7"),
]


def redraw(data: bytes, z: int, x: int, y: int, fields: dict) -> bytes | None:
    a = np.asarray(Image.open(io.BytesIO(data)).convert("RGBA"))
    s = 256 * 2.0 ** (tone.Z - z)  # the tile's side in zoom-9 pixels
    new = tone.apply(a, fields, (x * s, y * s, (x + 1) * s, (y + 1) * s))
    rgb = np.clip(new + 0.5, 0, 255).astype("uint8")
    return country._webp(np.dstack([rgb, a[..., 3]]))


def layer(source: Path, target: Path, fields: dict) -> int:
    with source.open("rb") as f:
        mem = MmapSource(f)
        reader = Reader(mem)
        header, meta = reader.header(), reader.metadata()
        if meta.get(MARK):
            raise SystemExit(f"{source}: already has the gains")
        tiles = [(zxy_to_tileid(*k), *k, d) for k, d in all_tiles(mem)]
    with ThreadPoolExecutor(THREADS) as pool:
        done = pool.map(lambda t: (t[0], redraw(t[4], t[1], t[2], t[3], fields)), sorted(tiles))
        target.parent.mkdir(parents=True, exist_ok=True)
        part = target.with_suffix(".part")
        with part.open("wb") as f:
            writer = Writer(f)
            for tid, data in done:
                if data:
                    writer.write_tile(tid, data)
            writer.finalize({k: header[k] for k in KEEP}, {**meta, MARK: "1"})
    part.replace(target)
    return len(tiles)


def main() -> None:
    source, target, region = Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3]
    for year in [int(y) for y in sys.argv[4:]] or tone.YEARS[region]:
        fields = tone.load(str(ROOT.parent / "data" / region / "tone" / f"{year}.npz"))
        name = f"{region}_{year}.pmtiles"
        if fields is None or (target / name).exists():
            continue
        n = layer(source / name, target / name, fields)
        print(name, n, (target / name).stat().st_size, flush=True)


if __name__ == "__main__":
    main()
