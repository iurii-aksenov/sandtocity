"""Gains that even out the winters of sandtocity/tone.py, from the layers as they were first drawn.

    uv run python scripts/build_tone.py <folder of pmtiles without the gains> [region ...]

Never from layers that already carry them. Writes data/<region>/tone/<year>.npz.
"""

from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from sandtocity import tone  # noqa: E402


def main() -> None:
    tiles = Path(sys.argv[1])
    for region in sys.argv[2:] or tone.YEARS:
        for year in tone.YEARS[region]:
            tone.build(region, year, tiles, ROOT.parent / "data" / region / "tone" / f"{year}.npz")
            print(region, year, flush=True)


if __name__ == "__main__":
    main()
