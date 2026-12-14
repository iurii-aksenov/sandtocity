"""Build the whole-UAE Landsat "then" layer as PMTiles.

    uv run python scripts/country_layer.py 1990            # chunks (resumable), then tiles
    uv run python scripts/country_layer.py 1990 --tiles    # tiles only, from cached chunks
    uv run python scripts/country_layer.py 2005 --region dubai   # Dubai only
    uv run python scripts/country_layer.py 2020 --region dubai --s2 --shared-limits   # 10 m
    uv run python scripts/country_layer.py 2005 --region dubai --full-year   # for whole-year frames
    uv run python scripts/country_layer.py --region dubai --compute-look   # after all years: look.json
    uv run python scripts/country_layer.py 2005 --region dubai --tiles --look   # as the place frames
    uv run python scripts/country_layer.py 2005 --region dubai --tiles --look --pan   # with the 15 m band
    uv run python scripts/country_layer.py 2005 --region abu_dhabi --patches   # only the look's patches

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
    ap.add_argument("year", type=int, nargs="?")
    ap.add_argument("--tiles", action="store_true", help="skip downloading, tile cached chunks")
    ap.add_argument("--workers", type=int, default=3)
    ap.add_argument("--region", choices=sorted(country.REGIONS), default="uae")
    ap.add_argument("--max-scenes", type=int, help="least cloudy scenes per window (default: all)")
    ap.add_argument("--s2", action="store_true", help="Sentinel-2 at 10 m (2016 on), zoom 14")
    ap.add_argument(
        "--pan",
        action="store_true",
        help="with the 15 m band of Landsat 7/8 (2000-2015; data/<region>/pan_<year>, downloaded "
        "first), on the chunks already built",
    )
    ap.add_argument(
        "--fine",
        action="store_true",
        help="with the 10 m AVNIR-2 colour of layer_avnir.py (winters 2007-2011), tiles to zoom 14",
    )
    ap.add_argument("--out", type=Path, help="write the PMTiles here instead of public/tiles")
    ap.add_argument(
        "--full-year",
        action="store_true",
        help="chunks of the calendar-year composite (data/<region>/<kind>_full_<year>), for frames",
    )
    ap.add_argument(
        "--compute-look",
        action="store_true",
        help="year gains and one stretch from every built year (data/<region>/look.json), then exit",
    )
    ap.add_argument(
        "--look", action="store_true", help="draw with look.json, as the place frames inside it"
    )
    ap.add_argument(
        "--patches",
        action="store_true",
        help="only the chunks under the region's look patches, so look.json can be computed "
        "before the whole region is built (a big region does not fit on disk for every year)",
    )
    ap.add_argument("--chunks-only", action="store_true", help="build chunks, do not tile")
    ap.add_argument(
        "--even",
        action="store_true",
        help="bring every pass to the median's haze before the median (Landsat 7 bands, 2003-2012)",
    )
    ap.add_argument(
        "--window",
        help="start/end of the main composite instead of the winter, e.g. 2002-09-01/2003-05-30 "
        "(2003: four cloudy winter passes over Dubai and the north)",
    )
    ap.add_argument("--no-sea", action="store_true", help="skip smoothing the sea seam")
    ap.add_argument(
        "--shared-limits",
        action="store_true",
        help="one colour stretch from every year built for the region (run after all years)",
    )
    args = ap.parse_args()
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(message)s")
    bbox = country.REGIONS[args.region]
    data = ROOT.parent / "data" / args.region
    if args.compute_look:
        from sandtocity import look

        print(look.compute(data))
        return
    if args.year is None:
        ap.error("year is required")
    country.MAX_SCENES = args.max_scenes
    country.EVEN = args.even
    country.WINDOW = args.window
    if args.s2:
        country.use_s2()
    kind = "s2" if args.s2 else "then"
    out_dir = data / f"{kind}_{args.year}"
    full_dir = data / f"{kind}_full_{args.year}"
    if args.full_year:
        # Only the chunks of the calendar-year composite; nothing is tiled from them.
        src.configure_public()
        country.use_full_year()
        country.build_chunks(args.year, full_dir, args.workers, bbox)
        return
    if args.patches:
        from sandtocity.look import PATCHES

        src.configure_public()
        for box in PATCHES[args.region]:
            country.build_chunks(args.year, out_dir, args.workers, box)
        return
    if not args.tiles:
        src.configure_public()
        country.build_chunks(args.year, out_dir, args.workers, bbox)
    pan_dir = data / f"pan_{args.year}" if args.pan and not args.s2 else None
    if pan_dir:
        from sandtocity import pan

        src.configure_public()
        pan.build_chunks(args.year, pan_dir, bbox)
    if args.chunks_only:
        return
    target = args.out or (
        ROOT.parent / "apps" / "web" / "public" / "tiles" / f"{args.region}_{args.year}.pmtiles"
    )
    name = "UAE" if args.region == "uae" else args.region.title()
    # The Landsat years set the stretch for Sentinel-2 too (both are surface reflectance), so the
    # layer and the place frames, rendered with the same limits, keep one look across 2015/2016.
    shared = (
        sorted((ROOT.parent / "data" / args.region).glob("then_[0-9]*"))
        if args.shared_limits
        else None
    )
    look = None
    if args.look:
        from sandtocity import look as look_mod

        look = look_mod.load(data)
    country.write_pmtiles(
        args.year,
        out_dir,
        target,
        bbox=bbox,
        name=name,
        limits_from=shared,
        sea=not args.no_sea,
        look=look,
        feather=country.FEATHER.get(args.region, 0.0),
        pan_dir=pan_dir,
        fine_dir=data / f"fine_{args.year}" if args.fine and not args.s2 else None,
    )


if __name__ == "__main__":
    main()
