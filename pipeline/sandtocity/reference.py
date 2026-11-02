"""Reference built-up layers, cut to our grids. Used as training labels and as a yardstick.

* ESA WorldCover 10 m (2020, 2021), Planetary Computer, class 50 = built-up, 60 = bare/sparse.
* WSF Evolution (DLR), 30 m, value = year a pixel first became settlement (1985–2015), 0 = never.
"""

from __future__ import annotations

import logging
import math
from pathlib import Path

import numpy as np
import rasterio
from rasterio.enums import Resampling
from rasterio.vrt import WarpedVRT

from . import sources as src
from .config import Area, Settings
from .io import write_cog

log = logging.getLogger(__name__)

WORLDCOVER_BUILT = 50
WORLDCOVER_BARE = 60
WORLDCOVER_WATER = 80

# DLR download service; tiles are 2°×2°, named by their lower-left corner.
WSF_EVO_URL = "https://download.geoservice.dlr.de/WSF_EVO/files/WSFevolution_v1_{lon}_{lat}.tif"


def wsf_tile_url(lon: float, lat: float) -> str:
    return WSF_EVO_URL.format(lon=int(math.floor(lon / 2) * 2), lat=int(math.floor(lat / 2) * 2))


def _warp_to(url: str, gbox, resampling: Resampling) -> np.ndarray:
    grid = src.grid_of(gbox)
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR"), rasterio.open(url) as ds:
        with WarpedVRT(
            ds, crs=grid.crs, transform=grid.transform, width=grid.width, height=grid.height,
            resampling=resampling,
        ) as vrt:  # fmt: skip
            return vrt.read(1)


def worldcover(area: Area, settings: Settings, year: int = 2021, resolution: int = 10) -> Path:
    src.configure_public()
    items = src.search("planetary", src.WORLDCOVER, area, f"{year}-01-01/{year}-12-31")
    if not items:
        raise SystemExit(f"WorldCover {year} not found")
    gbox = src.geobox_for(area, resolution)
    ds = src.load(items, ["map"], gbox, resampling="mode")
    data = ds["map"].values[0].astype("uint8")
    path = settings.out(area.name, "reference", f"worldcover_{year}_{resolution}m.tif")
    write_cog(
        path,
        data,
        src.grid_of(gbox),
        ["class"],
        nodata=0,
        tags={"source": f"ESA WorldCover {year}", "resolution_m": resolution},
    )
    log.info("→ %s", path)
    return path


def wsf_evolution(area: Area, settings: Settings, resolution: int = 30) -> Path:
    x0, y0, x1, y1 = area.bbox
    urls = {wsf_tile_url(x, y) for x in (x0, x1) for y in (y0, y1)}
    if len(urls) > 1:
        raise SystemExit(
            "area spans several WSF tiles; build a VRT first (not needed for test areas)"
        )
    url = "/vsicurl/" + urls.pop()
    gbox = src.geobox_for(area, resolution)
    log.info("WSF Evolution ← %s", url)
    data = _warp_to(url, gbox, Resampling.mode if resolution > 30 else Resampling.nearest)
    path = settings.out(area.name, "reference", f"wsf_evolution_{resolution}m.tif")
    write_cog(
        path,
        data.astype("uint16"),
        src.grid_of(gbox),
        ["first_year"],
        nodata=None,
        tags={"source": "DLR World Settlement Footprint Evolution", "resolution_m": resolution},
    )
    log.info("→ %s", path)
    return path


def wsf_built_in(first_year: np.ndarray, year: int) -> np.ndarray:
    """WSF first-year raster → built mask for `year` (only meaningful up to 2015)."""
    return (first_year > 0) & (first_year <= year)
