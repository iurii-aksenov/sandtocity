import numpy as np
import pytest

from sandtocity import rasterops as ro


def test_s2_clear_mask_drops_clouds_and_shadow():
    scl = np.array([0, 1, 3, 4, 5, 6, 8, 9, 10, 11])
    assert ro.s2_clear_mask(scl).tolist() == [
        False,
        False,
        False,
        True,
        True,
        True,
        False,
        False,
        False,
        True,
    ]


def test_s2_offset_only_for_new_baseline_and_non_harmonised():
    dn = np.array([2000, 0], dtype="uint16")
    old = ro.s2_to_reflectance(dn, 3.0, harmonised=False)
    new = ro.s2_to_reflectance(dn, 5.1, harmonised=False)
    es = ro.s2_to_reflectance(dn, 5.1, harmonised=True)
    assert old[0] == pytest.approx(0.2)
    assert new[0] == pytest.approx(0.1)
    assert es[0] == pytest.approx(0.2)
    assert np.isnan(old[1])


def test_landsat_qa_mask_bits():
    clear = 0b0000_0000_0100_0000  # bit 6 "clear" set, no bad bits
    cloud = 1 << 3
    shadow = 1 << 4
    fill = 1
    qa = np.array([clear, cloud, shadow, fill, clear | (1 << 7)], dtype="uint16")
    assert ro.landsat_clear_mask(qa).tolist() == [True, False, False, False, True]


def test_landsat_scaling():
    dn = np.array([0, 7273, 43636], dtype="uint16")
    sr = ro.landsat_sr(dn)
    assert np.isnan(sr[0])
    assert sr[1] == pytest.approx(0.0, abs=1e-3)
    assert sr[2] == pytest.approx(1.0, abs=1e-3)
    st = ro.landsat_st_kelvin(np.array([0, 44000], dtype="uint16"))
    assert np.isnan(st[0]) and 290 < st[1] < 305


def test_harmonise_passes_oli_and_scales_tm():
    x = np.array([0.2], dtype="float32")
    assert ro.harmonise_to_oli("red", x, "landsat-8") is x
    assert ro.harmonise_to_oli("red", x, "landsat-5")[0] == pytest.approx(0.2 * 0.9047 + 0.0061)


def test_masked_median_ignores_masked_and_min_obs():
    stack = np.array([[1.0, 5.0], [100.0, 7.0], [3.0, 9.0]], dtype="float32")  # (t=3, x=2)
    clear = np.array([[True, True], [False, False], [True, False]])
    med = ro.masked_median(stack, clear, min_obs=2)
    assert med[0] == pytest.approx(2.0)  # median(1, 3); the cloudy 100 is ignored
    assert np.isnan(med[1])  # only one clear observation


def test_indices():
    assert ro.ndvi(np.array([0.5]), np.array([0.1]))[0] == pytest.approx(0.4 / 0.6)
    assert ro.ndbi(np.array([0.3]), np.array([0.2]))[0] == pytest.approx(0.2)
    assert ro.mndwi(np.array([0.1]), np.array([0.1]))[0] == pytest.approx(0.0)
    assert np.isnan(ro.ndvi(np.array([0.0]), np.array([0.0]))[0])


def test_to_db():
    db = ro.to_db(np.array([1.0, 0.1, 0.0, np.nan]))
    assert db[0] == pytest.approx(0) and db[1] == pytest.approx(-10)
    assert np.isnan(db[2]) and np.isnan(db[3])


def test_built_year_rule():
    years = [2000, 2005, 2010, 2015, 2020]
    px = {
        "never": [0, 0, 0, 0, 0],
        "from_2010": [0, 0, 1, 1, 1],
        "flicker": [0, 1, 0, 1, 1],  # 2005 is noise, real start 2015
        "always": [1, 1, 1, 1, 1],
        "last_only": [0, 0, 0, 0, 1],  # not confirmed yet
        "gap": [0, 1, np.nan, 1, 1],  # NaN is forward-filled
    }
    built = np.array(list(px.values()), dtype="float32").T[:, :, None]  # (t, 6, 1)
    by = ro.built_year(built, years, persist=2)[:, 0]
    assert by.tolist() == [0, 2010, 2015, 2000, 0, 2005]


def test_built_year_validates_input():
    with pytest.raises(ValueError):
        ro.built_year(np.zeros((2, 1, 1)), [2000])
    with pytest.raises(ValueError):
        ro.built_year(np.zeros((2, 1, 1)), [2005, 2000])


def test_stretch_rgb_shape_and_range():
    rgb = np.random.default_rng(0).random((3, 4, 5)).astype("float32")
    rgb[0, 0, 0] = np.nan
    lo, hi = ro.percentile_limits(rgb)
    out = ro.stretch_rgb(rgb, lo, hi)
    assert out.shape == (4, 5, 3) and out.dtype == np.uint8


def test_stable_gains_undo_a_bright_frame_but_keep_new_buildings():
    rng = np.random.default_rng(0)
    base = rng.uniform(0.1, 0.3, size=(3, 40, 40)).astype("float32")
    frames = [base.copy() for _ in range(5)]
    for k, f in enumerate(frames):  # a district grows: the right half brightens every year
        f[:, :, 20:] += 0.05 * k
    frames[2] = frames[2] * 1.15  # one frame is 15 % too bright everywhere
    gains = ro.stable_gains(np.stack(frames), min_pixels=50)
    assert np.allclose(gains[2], 1 / 1.15, atol=0.02)
    assert np.allclose(gains[[0, 1, 3, 4]], 1.0, atol=0.02)


def test_stable_gains_are_clipped_and_neutral_for_few_frames():
    base = np.full((3, 30, 30), 0.2, dtype="float32")
    stack = np.stack([base, base, base * 2.0])
    assert ro.stable_gains(stack, min_pixels=10).max() <= 1.2 + 1e-6
    assert np.all(ro.stable_gains(stack[:2]) == 1)
