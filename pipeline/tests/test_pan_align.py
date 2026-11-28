import numpy as np
from scipy import ndimage

from sandtocity import pan


def _city(n: int = 600, seed: int = 1) -> np.ndarray:
    """Blocks and streets at 19 m: something to correlate."""
    rng = np.random.default_rng(seed)
    v = ndimage.zoom(rng.random((n // 6, n // 6)), 6, order=0)
    v[::23, :] *= 0.5
    v[:, ::17] *= 0.5
    return ndimage.gaussian_filter(v, 0.8).astype("float32")


def test_align_brings_the_band_onto_the_colour():
    lum = _city()
    band = ndimage.shift(lum, (-0.4, 1.3), order=3, mode="nearest")  # 8 m north, 25 m east of it
    out = pan.align(band, lum, metres=19.0, inner=8)
    inner = (slice(40, -40), slice(40, -40))
    before = np.abs(band - lum)[inner].mean()
    after = np.abs(out - lum)[inner].mean()
    assert after < before * 0.25


def test_align_leaves_a_band_with_nothing_to_match():
    rng = np.random.default_rng(2)
    band = rng.random((300, 300)).astype("float32")
    lum = rng.random((300, 300)).astype("float32")
    assert np.array_equal(pan.align(band, lum, metres=19.0), band)


def test_align_keeps_holes():
    lum = _city()
    band = lum.copy()
    band[100:140, 200:260] = np.nan
    out = pan.align(band, lum, metres=19.0)
    assert np.isnan(out[110:130, 210:250]).all()
