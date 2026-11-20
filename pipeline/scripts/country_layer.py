"""Build the whole-UAE Landsat "then" layer as PMTiles.

    uv run python scripts/country_layer.py 1990            # chunks (resumable), then tiles
    uv run python scripts/country_layer.py 1990 --tiles    # tiles only, from cached chunks
    uv run python scripts/country_layer.py 2005 --region dubai   # Dubai only

Output: apps/web/public/tiles/<region>_<year>.pmtiles (not in git; upload with scripts/media.sh r2).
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
    ap.add_argument("--region", choices=sorted(country.REGIONS), default="uae")
    ap.add_argument("--max-scenes", type=int, help="least cloudy scenes per window (default: all)")
    ap.add_argument("--no-sea", action="store_true", help="skip smoothing the sea seam")
    ap.add_argument(
        "--shared-limits",
        action="store_true",
        help="one colour stretch from every year built for the region (run after all years)",
    )
    args = ap.parse_args()
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(message)s")
    bbox = country.REGIONS[args.region]
    country.MAX_SCENES = args.max_scenes
    out_dir = ROOT.parent / "data" / args.region / f"then_{args.year}"
    if not args.tiles:
        src.configure_public()
        country.build_chunks(args.year, out_dir, args.workers, bbox)
    target = (
        ROOT.parent / "apps" / "web" / "public" / "tiles" / f"{args.region}_{args.year}.pmtiles"
    )
    name = "UAE" if args.region == "uae" else args.region.title()
    shared = (
        sorted((ROOT.parent / "data" / args.region).glob("then_*")) if args.shared_limits else None
    )
    country.write_pmtiles(
        args.year, out_dir, target, bbox=bbox, name=name, limits_from=shared, sea=not args.no_sea
    )


if __name__ == "__main__":
    main()
