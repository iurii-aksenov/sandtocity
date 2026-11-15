import json

import numpy as np
import rasterio
from affine import Affine

from sandtocity.config import AREAS, Secret, Settings, season_dates, season_range
from sandtocity.io import Grid, read_raster, write_cog


def test_secret_never_prints_value(monkeypatch):
    monkeypatch.setenv("CDSE_S3_SECRET_KEY", "super-secret-value-123")
    s = Settings.from_env()
    text = f"{s} {s!r} {s.cdse_secret_key} {[s.cdse_secret_key]}"
    assert "super-secret-value-123" not in text
    assert s.cdse_secret_key.get() == "super-secret-value-123"
    assert repr(Secret(None)) == "Secret(<unset>)"


def test_season_spans_new_year():
    start, end = season_dates(2017)
    assert (start.isoformat(), end.isoformat()) == ("2016-11-01", "2017-03-31")
    assert season_range(1990) == "1989-11-01/1990-03-31"


DUBAI_STORY = {
    "marina_palm",
    "dubai_south",
    "dubai_hills",
    "palm_jebel_ali",
    "downtown",
    "dubai_creek",
    "sobha_hartland",
    "jumeirah_world",
    "jvc",
    "intl_city",
    "arabian_ranches",
}
UAE_STORY = {
    "abu_dhabi_corniche",
    "sharjah_creek",
    "ajman_corniche",
    "uaq_creek",
    "rak_old_town",
    "fujairah_port",
    "saadiyat",
    "yas_island",
    "al_ain",
    "sharjah_aljada",
    "al_zorah",
    "rak_marjan",
    "masdar_city",
    "mina_al_arab",
}


def test_dubai_story_tiles_are_in_dubai():
    for name in DUBAI_STORY:
        x0, y0, x1, y1 = AREAS[name].bbox
        assert 54.8 < x0 < x1 < 55.7 and 24.6 < y0 < y1 < 25.4, name


def test_uae_story_tiles_span_emirates():
    for name in UAE_STORY:
        assert name in AREAS
        x0, y0, x1, y1 = AREAS[name].bbox
        assert x1 - x0 < 0.15 and y1 - y0 < 0.12, name  # stay laptop-sized


def test_all_areas_inside_uae_bbox():
    for a in AREAS.values():
        x0, y0, x1, y1 = a.bbox
        assert 51.4 < x0 < x1 < 56.6 and 22.5 < y0 < y1 < 26.3, a.name


def test_write_cog_roundtrip(tmp_path):
    grid = Grid("EPSG:32640", Affine(30, 0, 300000, 0, -30, 2780000), 64, 48)
    data = np.random.default_rng(1).random((2, 48, 64)).astype("float32")
    data[0, 0, 0] = np.nan
    p = write_cog(tmp_path / "x.tif", data, grid, ["red", "nir"], tags={"years": [1990, 2000]})
    with rasterio.open(p) as src:
        assert src.profile["tiled"] and src.crs.to_epsg() == 32640
    back, g2, names, tags = read_raster(p)
    assert names == ["red", "nir"]
    assert g2.transform == grid.transform
    assert np.isnan(back[0, 0, 0])
    np.testing.assert_allclose(back[1], data[1])
    assert json.loads(tags["years"]) == [1990, 2000]
