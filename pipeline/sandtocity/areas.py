"""Area GeoJSON files in <repo>/areas (small, committed)."""

from __future__ import annotations

import json
import logging
from pathlib import Path

import requests

from .config import AREAS, REPO_DIR

log = logging.getLogger(__name__)

AREAS_DIR = REPO_DIR / "areas"
USER_AGENT = "sandtocity/0.1 (+https://github.com/iurii-aksenov/sandtocity)"


def bbox_feature(name: str) -> dict:
    a = AREAS[name]
    x0, y0, x1, y1 = a.bbox
    return {
        "type": "Feature",
        "properties": {"name": a.name, "title": a.title},
        "geometry": {
            "type": "Polygon",
            "coordinates": [[[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]],
        },
    }


def write_test_areas() -> Path:
    AREAS_DIR.mkdir(exist_ok=True)
    fc = {"type": "FeatureCollection", "features": [bbox_feature(n) for n in AREAS]}
    path = AREAS_DIR / "test_areas.geojson"
    path.write_text(json.dumps(fc, indent=2) + "\n")
    log.info("→ %s", path)
    return path


def fetch_emirate() -> Path:
    """Dubai emirate boundary from OpenStreetMap via Nominatim (© OpenStreetMap contributors, ODbL)."""
    r = requests.get(
        "https://nominatim.openstreetmap.org/search",
        params={
            "state": "Dubai",
            "country": "United Arab Emirates",
            "format": "geojson",
            "polygon_geojson": 1,
            "polygon_threshold": 0.0005,
            "limit": 1,
        },
        headers={"User-Agent": USER_AGENT},
        timeout=60,
    )
    r.raise_for_status()
    fc = r.json()
    if not fc.get("features"):
        raise SystemExit("Nominatim returned no boundary for the Dubai emirate")
    feat = fc["features"][0]
    feat["properties"] = {
        "name": "dubai_emirate",
        "osm_id": feat["properties"].get("osm_id"),
        "source": "© OpenStreetMap contributors, ODbL 1.0",
    }
    path = AREAS_DIR / "dubai_emirate.geojson"
    path.write_text(json.dumps({"type": "FeatureCollection", "features": [feat]}) + "\n")
    log.info("→ %s", path)
    return path
