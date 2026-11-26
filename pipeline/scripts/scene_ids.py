"""Scene ids behind every frame and layer, into docs/sources/ (tracked in git).

The composites keep only a scene count and the season in their tags. This repeats the searches
the pipeline made (same catalogue, box, window and filters; no pixels are read) and writes:

- scenes-places.csv   per place frame (data/<place>/{landsat,s2,mss,s1}): every scene id.
                      `match` = the search found as many scenes as the file's `scenes` tag
- scenes-pan.csv      Landsat 7/8 15 m scenes on the Google bucket in each pan file's window.
                      Candidates: fetch_pan.py drops scenes more than 70 % cloudy or missing
- scenes-regions.csv  the regional map layers: every scene over the region's box per winter and
                      calendar year (Landsat to 2015, Sentinel-2 from 2016, both backends).
                      Candidates: each chunk of a layer used the scenes over its own tile

    uv run python scripts/scene_ids.py            # after sources_snapshot.py (reads composites.csv)
"""

from __future__ import annotations

import csv
import logging
import sys
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "scripts"))

from fetch_pan import path_rows, scenes  # noqa: E402
from sources_snapshot import write_csv  # noqa: E402

from sandtocity import composites as comp  # noqa: E402
from sandtocity import country  # noqa: E402
from sandtocity import sources as src  # noqa: E402
from sandtocity.config import Area, get_area, season_range  # noqa: E402

OUT = ROOT.parent / "docs" / "sources"
LS_QUERY = {
    "platform": {"in": ["landsat-4", "landsat-5", "landsat-7", "landsat-8", "landsat-9"]},
    "landsat:collection_category": {"in": ["T1"]},
}
COLS = ["scene", "platform", "datetime", "cloud"]
log = logging.getLogger("scenes")


def describe(items: list) -> list[list]:
    return sorted(
        [
            it.id,
            it.properties.get("platform", ""),
            (it.properties.get("datetime") or it.properties.get("start_datetime") or "")[:19],
            it.properties.get("eo:cloud_cover", ""),
        ]
        for it in items
    )


_local = threading.local()


def _client(name: str):
    """One unsigned client per thread and catalogue: ids need no signed asset links, and
    opening the catalogue for every search doubles the requests (Planetary rate-limits)."""
    import pystac_client

    cache = _local.__dict__.setdefault("clients", {})
    if name not in cache:
        cache[name] = pystac_client.Client.open(src.CATALOGS[name].url)
    return cache[name]


def search(catalog, collection, area, datetime, max_cloud=None, query=None) -> list:
    q = dict(query or {})
    if max_cloud is not None:
        q["eo:cloud_cover"] = {"lt": max_cloud}
    for attempt in range(8):
        try:
            res = _client(catalog).search(
                collections=[collection], bbox=area.bbox, datetime=datetime,
                query=q or None, max_items=1000,
            )  # fmt: skip
            return list(res.items())
        except Exception as e:  # noqa: BLE001 - network: back off, then give up loudly
            log.warning("retry %d: %s", attempt + 1, str(e)[:100])
            _local.__dict__.get("clients", {}).pop(catalog, None)
            time.sleep(min(10 * 2**attempt, 300))
    raise RuntimeError(f"search failed: {catalog} {collection} {area.name} {datetime}")


def place_row(r: dict) -> list[list]:
    area, kind, season, want = get_area(r["area"]), r["kind"], r["season"], r["scenes"]
    if kind == "landsat":
        items = comp.select_landsat(
            search("planetary", src.LANDSAT_L2, area, season, max_cloud=40, query=LS_QUERY)
        )
        backend = "planetary"
    elif kind == "mss":
        items = search("planetary", src.LANDSAT_L1, area, season, max_cloud=30)
        backend = "planetary"
    elif kind == "s1":
        y = r["year"]
        items = search("planetary", src.S1_RTC, area, f"{y}-01-01/{y}-12-31")
        backend = "planetary"
    else:  # s2: the tag names the backend; older files have none, take the one that matches
        tried = [r["backend"]] if r["backend"] else ["earthsearch", "planetary"]
        for backend in tried:
            items = search(backend, src.S2_COLLECTION[backend], area, season, max_cloud=40)
            if str(len(items)) == want:
                break
    match = "yes" if want and str(len(items)) == want else ("" if not want else "no")
    head = [r["area"], kind, r["year"], season, backend, want, len(items), match]
    return [head + d for d in describe(items)] or [head + [""] * len(COLS)]


def places(rows: list[dict]) -> None:
    todo = [r for r in rows if r["kind"] in ("landsat", "s2", "mss", "s1")]
    for r in todo:
        if not r["season"]:
            y = int(r["year"])
            r["season"] = season_range(y) if r["kind"] != "s1" else f"{y}-01-01/{y}-12-31"
    with ThreadPoolExecutor(3) as pool:
        out = list(pool.map(place_row, todo))
    write_csv(
        "scenes-places",
        ["area", "kind", "year", "season", "backend", "tag_scenes", "found", "match", *COLS],
        [r for block in out for r in block],
    )
    bad = sum(1 for b in out if b[0][7] == "no")
    log.info("places: %d files, %d with another count than the tag", len(out), bad)


def pan(rows: list[dict]) -> None:
    out = []
    for r in (r for r in rows if r["kind"] == "pan"):
        a, b = (d.replace("-", "") for d in r["season"].split("/"))
        for pr in path_rows(r["area"]):
            for s in scenes(r["sensor"], *pr):
                sid = s.split("/")[-1]
                if a <= sid.split("_")[3] <= b:
                    out.append([r["area"], r["year"], r["season"], r["scenes"], sid])
    write_csv("scenes-pan", ["area", "year", "season", "tag_scenes_used", "scene"], out)
    log.info("pan: %d candidate scenes", len(out))


def region_job(job: tuple) -> list[list]:
    region, year, window, kind = job
    area = Area(region, region, country.REGIONS[region])
    if kind == "landsat":
        found = {
            "planetary": comp.select_landsat(
                search(
                    "planetary",
                    src.LANDSAT_L2,
                    area,
                    window,
                    max_cloud=40,
                    query=country._query(year),
                )
            )
        }
    else:
        found = {
            b: search(b, src.S2_COLLECTION[b], area, window, max_cloud=40)
            for b in country.S2_BACKENDS
        }
    return [[region, year, window, kind, b, *d] for b, its in found.items() for d in describe(its)]


def regions() -> None:
    jobs = []
    for region in ("dubai", "north", "east", "abu_dhabi"):
        for year in range(1986, 2027):
            kind = "landsat" if year < country.S2_FIRST else "s2"
            for window in (season_range(year), f"{year}-01-01/{year}-12-31"):
                jobs.append((region, year, window, kind))
    with ThreadPoolExecutor(3) as pool:
        out = list(pool.map(region_job, jobs))
    write_csv(
        "scenes-regions",
        ["region", "year", "window", "kind", "backend", *COLS],
        [r for block in out for r in block],
    )
    log.info("regions: %d searches, %d rows", len(jobs), sum(map(len, out)))


def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s %(message)s")
    logging.getLogger("sandtocity").setLevel(logging.WARNING)
    src.configure_public()
    rows = list(csv.DictReader(open(OUT / "composites.csv")))
    which = set(sys.argv[1:]) or {"places", "pan", "regions"}
    if "pan" in which:
        pan(rows)
    if "regions" in which:
        regions()
    if "places" in which:
        places(rows)


if __name__ == "__main__":
    main()
