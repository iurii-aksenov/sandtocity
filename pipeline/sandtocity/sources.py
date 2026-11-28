"""STAC backends and loading of satellite scenes onto a common grid.

Default backends are anonymous (no keys):
  * Earth Search (AWS, Element 84)   – Sentinel-2 L2A Collection 1
  * Microsoft Planetary Computer     – Landsat C2, Sentinel-1 RTC, ESA WorldCover, Sentinel-2
Optional:
  * Copernicus Data Space (CDSE)     – Sentinel-2 L2A, needs S3 keys in pipeline/.env
"""

from __future__ import annotations

import os
from collections.abc import Iterable
from dataclasses import dataclass

from odc.geo.geobox import GeoBox
from odc.geo.geom import box

from .config import CRS, Area, Settings
from .io import Grid

EARTHSEARCH = "https://earth-search.aws.element84.com/v1"
PLANETARY = "https://planetarycomputer.microsoft.com/api/stac/v1"
CDSE = "https://stac.dataspace.copernicus.eu/v1"

# Sentinel-2 asset keys per backend → common names.
S2_ASSETS: dict[str, dict[str, str]] = {
    "earthsearch": {
        "blue": "blue", "green": "green", "red": "red", "nir": "nir",
        "swir16": "swir16", "swir22": "swir22", "scl": "scl",
    },
    "planetary": {
        "blue": "B02", "green": "B03", "red": "B04", "nir": "B08",
        "swir16": "B11", "swir22": "B12", "scl": "SCL",
    },
    # CDSE STAC v1 asset keys (verify on first use; CDSE changes them occasionally).
    "cdse": {
        "blue": "B02_10m", "green": "B03_10m", "red": "B04_10m", "nir": "B08_10m",
        "swir16": "B11_20m", "swir22": "B12_20m", "scl": "SCL_20m",
    },
}  # fmt: skip
S2_COLLECTION = {
    "earthsearch": "sentinel-2-c1-l2a",
    "planetary": "sentinel-2-l2a",
    "cdse": "sentinel-2-l2a",
}
# Whether the digital numbers already lack the processing-baseline-04.00 offset (-1000). Earth Search
# Collection 1 is the archive reprocessed at baseline 05.00 and keeps the offset (its STAC lists
# offset -0.1): treated as harmonised, its sand came out 0.1 brighter than Planetary's and Landsat's.
S2_HARMONISED = {"earthsearch": False, "planetary": False, "cdse": False}

LANDSAT_L2 = "landsat-c2-l2"
LANDSAT_L1 = "landsat-c2-l1"  # MSS 1972–2013, used for the intro frames
S1_RTC = "sentinel-1-rtc"
WORLDCOVER = "esa-worldcover"


@dataclass(frozen=True)
class Catalog:
    name: str
    url: str
    signed: bool = False  # Planetary Computer: anonymous SAS signing of asset URLs


CATALOGS = {
    "earthsearch": Catalog("earthsearch", EARTHSEARCH),
    "planetary": Catalog("planetary", PLANETARY, signed=True),
    "cdse": Catalog("cdse", CDSE),
}


def open_catalog(name: str):
    import pystac_client

    cat = CATALOGS[name]
    if cat.signed:
        import planetary_computer

        return pystac_client.Client.open(cat.url, modifier=planetary_computer.sign_inplace)
    return pystac_client.Client.open(cat.url)


def search(
    catalog: str,
    collection: str,
    area: Area,
    datetime: str,
    max_cloud: float | None = None,
    query: dict | None = None,
    limit: int = 1000,
) -> list:
    q = dict(query or {})
    if max_cloud is not None:
        q["eo:cloud_cover"] = {"lt": max_cloud}
    client = open_catalog(catalog)
    res = client.search(
        collections=[collection],
        bbox=area.bbox,
        datetime=datetime,
        query=q or None,
        max_items=limit,
    )
    return list(res.items())


def configure_cdse(settings: Settings) -> None:
    """Point GDAL at CDSE's S3 endpoint. Keys are put into this process' env only."""
    import odc.stac

    if not (settings.cdse_access_key and settings.cdse_secret_key):
        raise SystemExit(
            "Backend 'cdse' needs CDSE_S3_ACCESS_KEY / CDSE_S3_SECRET_KEY in pipeline/.env "
            "(see pipeline/.env.example). The default backend 'earthsearch' needs no keys."
        )
    os.environ["AWS_ACCESS_KEY_ID"] = settings.cdse_access_key.get()
    os.environ["AWS_SECRET_ACCESS_KEY"] = settings.cdse_secret_key.get()
    odc.stac.configure_rio(
        cloud_defaults=True,
        AWS_S3_ENDPOINT="eodata.dataspace.copernicus.eu",
        AWS_VIRTUAL_HOSTING="FALSE",
        AWS_HTTPS="YES",
    )


def configure_public() -> None:
    import odc.stac

    odc.stac.configure_rio(cloud_defaults=True, aws={"aws_unsigned": True})


def geobox_for(area: Area, resolution: float, anchor: str = "default") -> GeoBox:
    bb = box(*area.bbox, crs="epsg:4326").to_crs(CRS).boundingbox
    return GeoBox.from_bbox(bb, CRS, resolution=resolution, anchor=anchor)


def landsat_geobox(area: Area) -> GeoBox:
    """The area's 30 m grid on Landsat's own pixels. Collection 2 pixel edges lie at 15 m past a
    multiple of 30 (UTM). On the default grid, edges at multiples of 30, the nearest-pixel load took
    each pixel from its diagonal neighbour: every place composite sat 15 m east and 15 m south of the
    ground (found 2026-11-28)."""
    return geobox_for(area, 30, anchor="center")


def grid_of(gbox: GeoBox) -> Grid:
    return Grid(crs=str(gbox.crs), transform=gbox.affine, width=gbox.shape.x, height=gbox.shape.y)


def load(items: Iterable, bands: list[str], gbox: GeoBox, resampling: str | dict = "nearest"):
    """Load items onto `gbox`, one time slice per solar day. Returns an xarray.Dataset."""
    import odc.stac

    return odc.stac.load(
        list(items),
        bands=bands,
        geobox=gbox,
        groupby="solar_day",
        resampling=resampling,
        chunks={"x": 2048, "y": 2048},
        fail_on_error=False,  # a single broken scene should not kill a season
        patch_url=_fresh_sas,
    )


def _fresh_sas(url: str) -> str:
    """Planetary Computer links carry a SAS token that lives 45 minutes. planetary_computer keeps
    using a cached token until a minute before it expires, so a chunk planned late in a token's
    life lost its last reads (403). odc-stac calls this when it plans the load, so the token is
    renewed here whenever it has under 40 minutes left, enough for a chunk's reads."""
    if ".blob.core.windows.net/" not in url:
        return url
    import planetary_computer
    from planetary_computer.sas import TOKEN_CACHE

    for key, token in list(TOKEN_CACHE.items()):
        if token.ttl() < 40 * 60:
            TOKEN_CACHE.pop(key, None)
    return planetary_computer.sign(url.split("?", 1)[0])
