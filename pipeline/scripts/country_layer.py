"""Build the whole-UAE Landsat "then" layer as PMTiles.

    uv run python scripts/country_layer.py 1990            # chunks (resumable), then tiles
    uv run python scripts/country_layer.py 1990 --tiles    # tiles only, from cached chunks

Output: apps/web/public/tiles/uae_<year>.pmtiles (not in git; upload with scripts/media.sh r2).
"""

from __future__ import annotations

import argparse
import logging
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from sandtocity import country  # noqa: E402
from sandtocity import sources as src  # noqa: E402


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("year", type=int)
    ap.add_argument("--tiles", action="store_true", help="skip downloading, tile cached chunks")
    ap.add_argument("--workers", type=int, default=3)
    args = ap.parse_args()
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(message)s")
    out_dir = ROOT.parent / "data" / "uae" / f"then_{args.year}"
    if not args.tiles:
        src.configure_public()
        country.build_chunks(args.year, out_dir, args.workers)
    target = ROOT.parent / "apps" / "web" / "public" / "tiles" / f"uae_{args.year}.pmtiles"
    country.write_pmtiles(args.year, out_dir, target)


if __name__ == "__main__":
    main()
