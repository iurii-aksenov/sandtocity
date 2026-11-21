"""Seasonal / annual composites → COG files under data/<area>/."""

from __future__ import annotations

import logging
from collections import Counter, defaultdict
from datetime import date, datetime
from pathlib import Path

import numpy as np

from . import rasterops as ro
from . import sources as src
from .config import Area, Settings, season_range
from .io import write_cog

log = logging.getLogger(__name__)

S2_BANDS = ["blue", "green", "red", "nir", "swir16", "swir22"]
LANDSAT_OUT_BANDS = [*ro.LANDSAT_BANDS, "lwir_k"]
S1_BANDS = ["vv_db", "vh_db"]


def _item_day(item) -> date:
    return (
        item.datetime.date()
        if item.datetime
        else datetime.fromisoformat(item.properties["start_datetime"].replace("Z", "+00:00")).date()
    )


# ── Sentinel-2 ────────────────────────────────────────────────────────────────


def _search_with_fallback(catalog, collection, area, year, max_cloud, query=None, min_scenes=3):
    """Winter first. If that window is thin, use the whole calendar year.

    Dubai is often clear outside winter, and a summer scene is still the place.
    """
    winter = season_range(year)
    items = src.search(catalog, collection, area, winter, max_cloud=max_cloud, query=query)
    window = winter
    if len(items) < min_scenes:
        full = f"{year}-01-01/{year}-12-31"
        wider = src.search(catalog, collection, area, full, max_cloud=max_cloud, query=query)
        if len(wider) > len(items):
            log.info(
                "%s %s: winter has %d scenes, using the full year (%d)",
                area.name,
                year,
                len(items),
                len(wider),
            )
            items, window = wider, full
    return items, window


def s2_season(area: Area, year: int, settings: Settings, max_cloud: float = 40) -> Path:
    backend = settings.backend
    if backend == "cdse":
        src.configure_cdse(settings)
    else:
        src.configure_public()
    catalog = backend
    items, window = _search_with_fallback(
        catalog, src.S2_COLLECTION[backend], area, year, max_cloud
    )
    if not items:
        raise SystemExit(f"S2 {year}: no scenes found for {area.name} on backend {backend}")
    log.info("S2 %s %s: %d scenes (%s, %s)", area.name, year, len(items), backend, window)

    assets = src.S2_ASSETS[backend]
    gbox = src.geobox_for(area, 10)
    ds = src.load(
        items,
        [assets[b] for b in [*S2_BANDS, "scl"]],
        gbox,
        resampling={"*": "bilinear", assets["scl"]: "nearest"},
    )
    # processing baseline per solar day (needed for the +1000 offset on non-harmonised backends)
    pb_by_day: dict[date, float] = {}
    for it in items:
        pb = it.properties.get("s2:processing_baseline")
        if pb is not None:
            pb_by_day[_item_day(it)] = float(pb)

    scl = ds[assets["scl"]].values  # (t, y, x)
    clear = ro.s2_clear_mask(scl)
    out = []
    for b in S2_BANDS:
        dn = ds[assets[b]].values
        refl = np.empty(dn.shape, dtype="float32")
        for t, ts in enumerate(ds.time.values):
            day = ts.astype("datetime64[D]").item()
            refl[t] = ro.s2_to_reflectance(dn[t], pb_by_day.get(day), src.S2_HARMONISED[backend])
        out.append(ro.masked_median(refl, clear, min_obs=2))
    comp = np.stack(out)
    frac = ro.valid_fraction(comp[2])
    path = settings.out(area.name, "s2", f"s2_{year}.tif")
    write_cog(
        path, comp, src.grid_of(gbox), S2_BANDS,
        tags={"sensor": "sentinel-2", "season": window, "backend": backend, "boa_offset": "removed",
              "scenes": len(items), "valid_fraction": round(frac, 4), "resolution_m": 10},
    )  # fmt: skip
    log.info("→ %s (valid %.0f%%)", path, frac * 100)
    return path


# ── Landsat (TM / ETM+ / OLI), harmonised to OLI ─────────────────────────────

SLC_OFF = date(2003, 5, 31)
# The web export shows a Landsat 7-only frame from 8 scenes up (export_web_samples.L7_MIN_SCENES).
L7_FILL_SCENES = 8
# Below this share of the box covered, a winter composite is rebuilt from the whole year.
MIN_COVERAGE = 0.95


def select_landsat(items: list, min_good: int = 5) -> list:
    """Prefer Landsat 4/5/8/9. Use SLC-off Landsat 7 only when there are too few other scenes.

    Five, not three: three Landsat 5 passes may all clip the box at the swath edge (Downtown
    2010 came out 7 % covered), while a median that also has the striped scenes fills it.
    """
    good = [
        it
        for it in items
        if it.properties.get("platform") != "landsat-7" or _item_day(it) < SLC_OFF
    ]
    return good if len(good) >= min_good else items


def _landsat_composite(area: Area, year: int, items: list):
    """Median of the clear pixels of ``items`` on the area's 30 m grid."""
    items = select_landsat(items)
    platforms = Counter(it.properties.get("platform") for it in items)
    log.info("Landsat %s %s: %d scenes %s", area.name, year, len(items), dict(platforms))

    gbox = src.geobox_for(area, 30)
    by_platform: dict[str, list] = defaultdict(list)
    for it in items:
        by_platform[it.properties["platform"]].append(it)

    stacks: dict[str, list[np.ndarray]] = {b: [] for b in LANDSAT_OUT_BANDS}
    clears: list[np.ndarray] = []
    for platform, its in by_platform.items():
        thermal = "lwir11" if platform in ("landsat-8", "landsat-9") else "lwir"
        ds = src.load(its, [*ro.LANDSAT_BANDS, thermal, "qa_pixel"], gbox)
        clear = ro.landsat_clear_mask(ds["qa_pixel"].values)
        clears.append(clear)
        for b in ro.LANDSAT_BANDS:
            refl = ro.landsat_sr(ds[b].values)
            stacks[b].append(ro.harmonise_to_oli(b, refl, platform))
        stacks["lwir_k"].append(ro.landsat_st_kelvin(ds[thermal].values))

    clear_all = np.concatenate(clears)
    comp = np.stack(
        [
            ro.masked_median(np.concatenate(stacks[b]), clear_all, min_obs=1)
            for b in LANDSAT_OUT_BANDS
        ]
    )
    frac = ro.valid_fraction(comp[2])
    return comp, frac, items, platforms, gbox


def landsat_season(area: Area, year: int, settings: Settings, max_cloud: float = 40) -> Path:
    src.configure_public()
    ls_query = {
        # Landsat 4 carries the same TM sensor as Landsat 5 and fills 1982–1989 winters.
        "platform": {"in": ["landsat-4", "landsat-5", "landsat-7", "landsat-8", "landsat-9"]},
        "landsat:collection_category": {"in": ["T1"]},
    }
    items, window = _search_with_fallback(
        "planetary", src.LANDSAT_L2, area, year, max_cloud, query=ls_query
    )
    if not items:
        raise SystemExit(f"Landsat {year}: no scenes found for {area.name}")
    # A thin winter leaves holes: Landsat 7 after May 2003 loses ~22 % of every scene to scan-line
    # gaps, and 3-4 passes may not cover the box. The gaps move from pass to pass, so the whole
    # calendar year (15-25 passes over the UAE, mostly clear) fills them. Same place, same year.
    only_l7 = {it.properties.get("platform") for it in items} == {"landsat-7"}
    if ("01-01" not in window) and (len(items) < 5 or (only_l7 and len(items) < L7_FILL_SCENES)):
        full = f"{year}-01-01/{year}-12-31"
        wider = src.search(
            "planetary", src.LANDSAT_L2, area, full, max_cloud=max_cloud, query=ls_query
        )
        if len(wider) > len(items):
            log.info(
                "%s %s: thin winter (%d scenes), using the full year (%d)",
                area.name,
                year,
                len(items),
                len(wider),
            )
            items, window = wider, full
    comp, frac, items, platforms, gbox = _landsat_composite(area, year, items)
    # Passes that all clip the box at a swath edge leave it part-empty (Downtown 2010: 62 %).
    if frac < MIN_COVERAGE and "01-01" not in window:
        full = f"{year}-01-01/{year}-12-31"
        wider = src.search(
            "planetary", src.LANDSAT_L2, area, full, max_cloud=max_cloud, query=ls_query
        )
        if len(wider) > len(items):
            log.info(
                "%s %s: winter covers %.0f%%, trying the full year", area.name, year, frac * 100
            )
            again = _landsat_composite(area, year, wider)
            if again[1] > frac:
                comp, frac, items, platforms, gbox = again
                window = full
    path = settings.out(area.name, "landsat", f"landsat_{year}.tif")
    write_cog(
        path, comp, src.grid_of(gbox), list(LANDSAT_OUT_BANDS),
        tags={"sensor": "landsat", "platforms": dict(platforms), "season": window,
              "scenes": len(items), "valid_fraction": round(frac, 4), "resolution_m": 30},
    )  # fmt: skip
    log.info("→ %s (valid %.0f%%)", path, frac * 100)
    return path


# ── Sentinel-1 RTC, calendar-year median in dB ───────────────────────────────


def s1_year(area: Area, year: int, settings: Settings) -> Path:
    src.configure_public()
    items = src.search("planetary", src.S1_RTC, area, f"{year}-01-01/{year}-12-31")
    if not items:
        raise SystemExit(f"S1 {year}: no scenes for {area.name} (Sentinel-1 starts Oct 2014)")
    log.info("S1 %s %s: %d scenes", area.name, year, len(items))
    gbox = src.geobox_for(area, 10)
    ds = src.load(items, ["vv", "vh"], gbox, resampling="bilinear")
    comp = []
    for b in ("vv", "vh"):
        lin = ds[b].values.astype("float32")
        clear = np.isfinite(lin) & (lin > 0)
        comp.append(ro.to_db(ro.masked_median(lin, clear, min_obs=3)))
    comp = np.stack(comp)
    path = settings.out(area.name, "s1", f"s1_{year}.tif")
    write_cog(
        path, comp, src.grid_of(gbox), S1_BANDS,
        tags={"sensor": "sentinel-1-rtc", "year": year, "scenes": len(items), "resolution_m": 10},
    )  # fmt: skip
    log.info("→ %s", path)
    return path


# ── Landsat MSS (1972–1984), intro frames only ───────────────────────────────


def mss_season(area: Area, year: int, settings: Settings, max_cloud: float = 30) -> Path:
    """Level-1 MSS digital numbers (no surface reflectance exists). Display only."""
    src.configure_public()
    # On Planetary Computer, landsat-c2-l1 holds only MSS (Landsat 1–5).
    items, window = _search_with_fallback(
        "planetary", src.LANDSAT_L1, area, year, max_cloud, min_scenes=1
    )
    if not items:
        raise SystemExit(f"MSS {year}: no scenes for {area.name}")
    gbox = src.geobox_for(area, 60)
    ds = src.load(items, ["green", "red", "nir08", "qa_pixel"], gbox)
    clear = ro.landsat_clear_mask(ds["qa_pixel"].values)
    comp = np.stack(
        [ro.masked_median(ds[b].values.astype("float32"), clear & (ds[b].values > 0)) for b in
         ("green", "red", "nir08")]
    )  # fmt: skip
    path = settings.out(area.name, "mss", f"mss_{year}.tif")
    write_cog(
        path,
        comp,
        src.grid_of(gbox),
        ["green", "red", "nir08"],
        tags={"sensor": "landsat-mss", "season": window, "resolution_m": 60},
    )
    return path
