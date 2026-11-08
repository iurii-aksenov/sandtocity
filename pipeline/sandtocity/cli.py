"""Command line: `uv run sandtocity <command> --area dubai_south --years 2017,2021,2025`."""

from __future__ import annotations

import argparse
import logging

from .config import AREAS, Settings, get_area


def _years(s: str) -> list[int]:
    out: list[int] = []
    for part in s.split(","):
        if "-" in part:
            a, b = part.split("-")
            out += list(range(int(a), int(b) + 1))
        elif part:
            out.append(int(part))
    return out


def main(argv: list[str] | None = None) -> None:
    p = argparse.ArgumentParser(prog="sandtocity", description=__doc__)
    p.add_argument("-v", "--verbose", action="store_true")
    sub = p.add_subparsers(dest="cmd", required=True)

    def cmd(name: str, help: str, years: str | None = None):
        sp = sub.add_parser(name, help=help)
        sp.add_argument("--area", default="dubai_south", choices=sorted(AREAS))
        if years is not None:
            sp.add_argument(
                "--years", type=_years, default=_years(years), help="e.g. 1990,2000 or 2017-2025"
            )
        return sp

    sp = sub.add_parser(
        "areas", help="write areas/test_areas.geojson (+ --emirate boundary from OSM)"
    )
    sp.add_argument("--emirate", action="store_true")
    cmd("coverage", "scene counts per winter season and sensor → docs/coverage-<area>.md")
    cmd("landsat", "Landsat TM/ETM+/OLI winter composites (30 m)", "1990,2000,2005,2010,2015,2026")
    cmd("s2", "Sentinel-2 L2A winter composites (10 m)", "2017,2021,2026")
    cmd("s1", "Sentinel-1 RTC annual medians (10 m)", "2017,2021,2026")
    cmd("mss", "Landsat MSS intro frames (60 m)", "1975,1980")
    cmd("reference", "WorldCover 2021 + WSF Evolution cut to the area")
    sp = cmd("train", "train classifier, write probabilities, previews and metrics")
    sp.add_argument("--sensor", choices=["landsat", "s2"], default="landsat")
    sp = cmd("built-year", "year of first construction from the prediction series")
    sp.add_argument("--sensor", choices=["landsat", "s2"], default="landsat")
    sp = cmd("gif", "timelapse GIF of all composites")
    sp.add_argument("--width", type=int, default=720)
    sp.add_argument("--from-year", type=int, default=None)

    a = p.parse_args(argv)
    logging.basicConfig(
        level=logging.DEBUG if a.verbose else logging.INFO, format="%(levelname)s %(message)s"
    )
    for noisy in ("rasterio", "urllib3", "botocore"):
        logging.getLogger(noisy).setLevel(logging.WARNING)
    settings = Settings.from_env()

    if a.cmd == "areas":
        from .areas import fetch_emirate, write_test_areas

        write_test_areas()
        if a.emirate:
            fetch_emirate()
        return

    area = get_area(a.area)
    if a.cmd == "coverage":
        from .coverage import coverage

        coverage(area)
    elif a.cmd in ("landsat", "s2", "s1", "mss"):
        from . import composites as c

        fn = {"landsat": c.landsat_season, "s2": c.s2_season, "s1": c.s1_year, "mss": c.mss_season}[
            a.cmd
        ]
        failed = []
        for y in a.years:
            try:
                fn(area, y, settings)
            except SystemExit as e:  # keep going: one empty year must not stop the batch
                logging.warning("%s", e)
                failed.append(y)
        if failed:
            logging.warning("%s: no output for %s", a.cmd, failed)
    elif a.cmd == "reference":
        from .reference import worldcover, wsf_evolution

        worldcover(area, settings, 2021, 10)
        worldcover(area, settings, 2021, 30)
        wsf_evolution(area, settings, 30)
    elif a.cmd == "train":
        from .model import run

        run(area, settings, a.sensor)
    elif a.cmd == "built-year":
        from .model import built_year_map

        built_year_map(area, settings, a.sensor)
    elif a.cmd == "gif":
        from .gif import make_gif

        make_gif(area, settings, width=a.width, from_year=a.from_year)


if __name__ == "__main__":
    main()
