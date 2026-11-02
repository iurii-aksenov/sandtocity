"""Raster I/O: write numpy arrays as Cloud-Optimized GeoTIFFs, read them back."""

from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path

import numpy as np
import rasterio
from affine import Affine
from rasterio.io import MemoryFile
from rio_cogeo.cogeo import cog_translate
from rio_cogeo.profiles import cog_profiles


@dataclass
class Grid:
    """Raster grid: what odc-stac loads onto and what we write."""

    crs: str
    transform: Affine
    width: int
    height: int


def write_cog(
    path: Path,
    data: np.ndarray,
    grid: Grid,
    band_names: list[str],
    nodata: float | int | None = None,
    tags: dict | None = None,
) -> Path:
    """data: (bands, y, x) or (y, x)."""
    if data.ndim == 2:
        data = data[np.newaxis]
    if data.shape[0] != len(band_names):
        raise ValueError("band_names length differs from band count")
    if nodata is None and np.issubdtype(data.dtype, np.floating):
        nodata = np.nan

    profile = {
        "driver": "GTiff",
        "dtype": data.dtype.name,
        "count": data.shape[0],
        "height": data.shape[1],
        "width": data.shape[2],
        "crs": grid.crs,
        "transform": grid.transform,
        "nodata": nodata,
    }
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    with MemoryFile() as mem:
        with mem.open(**profile) as dst:
            dst.write(data)
            for i, name in enumerate(band_names, start=1):
                dst.set_band_description(i, name)
            if tags:
                dst.update_tags(
                    **{k: json.dumps(v) if not isinstance(v, str) else v for k, v in tags.items()}
                )
        with mem.open() as src:
            cog_translate(
                src,
                str(path),
                cog_profiles.get("deflate"),
                in_memory=True,
                quiet=True,
                overview_resampling="average",
            )
    return path


def read_raster(path: Path) -> tuple[np.ndarray, Grid, list[str], dict]:
    with rasterio.open(path) as src:
        data = src.read().astype("float32") if src.dtypes[0].startswith("float") else src.read()
        if (
            src.nodata is not None
            and np.issubdtype(data.dtype, np.floating)
            and not np.isnan(src.nodata)
        ):
            data[data == src.nodata] = np.nan
        grid = Grid(src.crs.to_string(), src.transform, src.width, src.height)
        names = [d or f"b{i}" for i, d in enumerate(src.descriptions, start=1)]
        return data, grid, names, src.tags()


def band(data: np.ndarray, names: list[str], name: str) -> np.ndarray:
    return data[names.index(name)]
