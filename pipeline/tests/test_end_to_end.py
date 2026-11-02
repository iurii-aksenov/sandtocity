"""Synthetic 'city grows over sand' scene → composites → train → built year → GIF.

No network: we write fake Landsat composites and a fake WSF reference with the same
on-disk layout the real pipeline produces, then run the real model / gif code on them.
"""

import json

import numpy as np
import pytest
from affine import Affine

from sandtocity import model
from sandtocity.config import AREAS, Settings
from sandtocity.gif import make_gif
from sandtocity.io import Grid, read_raster, write_cog

YEARS = [1990, 2000, 2005, 2010, 2015, 2025]
H, W = 96, 96


def _scene(rng):
    """Per-pixel construction year: city spreading from the north-west corner + sea in the east."""
    yy, xx = np.mgrid[0:H, 0:W]
    dist = np.hypot(yy, xx) / np.hypot(H, W)
    built_year = np.where(
        dist < 0.15, 1988, np.where(dist < 0.3, 1998, np.where(dist < 0.5, 2008, 0))
    )
    built_year = np.where(dist < 0.62, np.where(built_year == 0, 2020, built_year), 0)
    sea = xx > W - 12
    built_year[sea] = 0
    return built_year.astype("int32"), sea


def _composite(rng, built, sea):
    """Sand: bright, warm in SWIR; concrete: darker NIR, hotter; sea: dark, cold."""
    n = lambda s: rng.normal(0, s, (H, W)).astype("float32")  # noqa: E731
    sand = {
        "blue": 0.25,
        "green": 0.32,
        "red": 0.40,
        "nir08": 0.45,
        "swir16": 0.55,
        "swir22": 0.45,
        "lwir_k": 305,
    }
    city = {
        "blue": 0.14,
        "green": 0.15,
        "red": 0.16,
        "nir08": 0.18,
        "swir16": 0.24,
        "swir22": 0.22,
        "lwir_k": 310,
    }
    water = {
        "blue": 0.08,
        "green": 0.07,
        "red": 0.04,
        "nir08": 0.02,
        "swir16": 0.01,
        "swir22": 0.01,
        "lwir_k": 297,
    }
    out = []
    for b in [*sand]:
        v = np.where(built, city[b], sand[b]).astype("float32")
        v[sea] = water[b]
        out.append(v + n(1.0 if b == "lwir_k" else 0.02))
    return np.stack(out)


@pytest.fixture
def synthetic(tmp_path, monkeypatch):
    monkeypatch.setenv("SANDTOCITY_DATA_DIR", str(tmp_path))
    monkeypatch.setattr(model, "MANUAL_POINTS", tmp_path / "none.geojson")
    rng = np.random.default_rng(42)
    area = AREAS["dubai_south"]
    grid = Grid("EPSG:32640", Affine(30, 0, 320000, 0, -30, 2760000), W, H)
    by, sea = _scene(rng)
    for y in YEARS:
        built = (by > 0) & (by <= y)
        write_cog(tmp_path / area.name / "landsat" / f"landsat_{y}.tif", _composite(rng, built, sea), grid,
                  ["blue", "green", "red", "nir08", "swir16", "swir22", "lwir_k"],
                  tags={"platforms": {"landsat-5": 3}})  # fmt: skip
    # WSF Evolution knows 1985–2015 only; pixels first built in 2020 are 0 there
    wsf = np.where((by > 0) & (by <= 2015), by, 0).astype("uint16")
    write_cog(
        tmp_path / area.name / "reference" / "wsf_evolution_30m.tif", wsf, grid, ["first_year"]
    )
    return area, Settings.from_env(), by


def test_train_predict_builtyear_gif(synthetic):
    area, settings, true_year = synthetic
    report = model.run(area, settings, "landsat")
    assert report["train_years"] == [
        1990,
        2000,
        2005,
        2010,
        2015,
    ]  # 2025 has no reference → not trained on
    assert report["test"]["f1"] > 0.9
    assert report["test"]["sand_fp"] < 0.05
    root = settings.data_dir / area.name
    for y in YEARS:
        assert (root / "pred" / f"landsat_{y}_prob.tif").exists()
        assert (root / "pred" / f"landsat_{y}_preview.png").exists()

    model.built_year_map(area, settings, "landsat")
    by, _, _, _ = read_raster(root / "pred" / "built_year_landsat.tif")
    by = by[0]
    # Expected under the ≥2-epochs rule with epochs YEARS: 1988→1990, 1998→2000, 2008→2010, 2020→2025*
    # (*2025 is the last epoch, so it cannot be confirmed yet → 0).
    expected = {1988: 1990, 1998: 2000, 2008: 2010, 2020: 0, 0: 0}
    exp = np.vectorize(expected.get)(true_year)
    assert np.mean(by == exp) > 0.95
    stats = json.loads((root / "report_built_year.json").read_text())
    assert stats["agreement_built_by_2015_vs_wsf"] > 0.95

    gif = make_gif(area, settings, width=240)
    assert gif.exists() and gif.stat().st_size > 1000


def test_manual_points_override(tmp_path, monkeypatch):
    pts = tmp_path / "pts.geojson"
    grid = Grid("EPSG:32640", Affine(30, 0, 320000, 0, -30, 2760000), 10, 10)
    from pyproj import Transformer

    lon, lat = Transformer.from_crs("EPSG:32640", "EPSG:4326", always_xy=True).transform(
        320000 + 45, 2760000 - 75
    )
    pts.write_text(json.dumps({"type": "FeatureCollection", "features": [
        {"type": "Feature", "geometry": {"type": "Point", "coordinates": [lon, lat]},
         "properties": {"label": 1, "year": 2025}},
        {"type": "Feature", "geometry": {"type": "Point", "coordinates": [lon, lat]},
         "properties": {"label": 0, "year": 1990}},
    ]}))  # fmt: skip
    monkeypatch.setattr(model, "MANUAL_POINTS", pts)
    m = model.manual_labels(grid, 2025, "landsat")
    assert m[2, 1] == 1 and np.isfinite(m).sum() == 1
    ref = np.zeros((10, 10), dtype="float32")
    merged = model.merge_labels(ref, m)
    assert merged[2, 1] == 1 and merged[0, 0] == 0
