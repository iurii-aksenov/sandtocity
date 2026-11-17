"""Pure numpy operations: masks, scaling, harmonisation, indices, compositing, built year.

Everything here is I/O-free so it can be unit-tested on synthetic arrays.
Reflectance convention after this module: float32 surface reflectance in [0, 1], NaN = no data.
"""

from __future__ import annotations

import warnings

import numpy as np

# ── Sentinel-2 ────────────────────────────────────────────────────────────────

# Scene Classification Layer classes to drop:
# 0 no data, 1 saturated/defective, 3 cloud shadow, 8 cloud medium, 9 cloud high, 10 thin cirrus.
S2_SCL_BAD = (0, 1, 3, 8, 9, 10)

S2_SCALE = 1e-4
# Since processing baseline 04.00 (25 Jan 2022) ESA adds +1000 to L2A digital numbers.
# Earth Search "sentinel-2-c1-l2a" is already harmonised; Planetary / CDSE items are not.
S2_BOA_OFFSET = 1000


def s2_clear_mask(scl: np.ndarray) -> np.ndarray:
    """True where the pixel is usable (not cloud / shadow / no data)."""
    return ~np.isin(scl, S2_SCL_BAD)


def s2_to_reflectance(
    dn: np.ndarray, processing_baseline: float | None, harmonised: bool
) -> np.ndarray:
    """Convert L2A digital numbers to reflectance, removing the PB≥4.00 offset if needed."""
    dn = dn.astype("float32")
    if not harmonised and processing_baseline is not None and processing_baseline >= 4.0:
        dn = dn - S2_BOA_OFFSET
    refl = dn * S2_SCALE
    refl[dn <= 0] = np.nan
    return refl


# ── Landsat Collection 2 Level-2 ──────────────────────────────────────────────

# QA_PIXEL bits: 0 fill, 1 dilated cloud, 2 cirrus (OLI only), 3 cloud, 4 cloud shadow, 5 snow.
LANDSAT_QA_BAD_BITS = (0, 1, 2, 3, 4, 5)

LANDSAT_SR_SCALE = 2.75e-5
LANDSAT_SR_OFFSET = -0.2
LANDSAT_ST_SCALE = 0.00341802
LANDSAT_ST_OFFSET = 149.0  # Kelvin

# Common band names used across TM / ETM+ / OLI after loading.
LANDSAT_BANDS = ("blue", "green", "red", "nir08", "swir16", "swir22")

# Roy et al. 2016 (RSE 185:57-70), Table 2, OLS ETM+ → OLI surface reflectance.
# TM is close enough to ETM+ to use the same transform.
ETM_TO_OLI = {
    "blue": (0.8474, 0.0003),
    "green": (0.8483, 0.0088),
    "red": (0.9047, 0.0061),
    "nir08": (0.8462, 0.0412),
    "swir16": (0.8937, 0.0254),
    "swir22": (0.9071, 0.0172),
}


def landsat_clear_mask(qa_pixel: np.ndarray) -> np.ndarray:
    qa = qa_pixel.astype("uint16")
    bad = np.zeros(qa.shape, dtype=bool)
    for bit in LANDSAT_QA_BAD_BITS:
        bad |= (qa >> bit) & 1 == 1
    return ~bad


def landsat_sr(dn: np.ndarray) -> np.ndarray:
    dn = dn.astype("float32")
    refl = dn * LANDSAT_SR_SCALE + LANDSAT_SR_OFFSET
    refl[dn == 0] = np.nan
    return np.clip(refl, -0.05, 1.5)


def landsat_st_kelvin(dn: np.ndarray) -> np.ndarray:
    dn = dn.astype("float32")
    k = dn * LANDSAT_ST_SCALE + LANDSAT_ST_OFFSET
    k[dn == 0] = np.nan
    return k


def harmonise_to_oli(band: str, refl: np.ndarray, platform: str) -> np.ndarray:
    """Bring TM / ETM+ reflectance onto the OLI scale; OLI (landsat-8/9) passes through."""
    if platform in ("landsat-8", "landsat-9"):
        return refl
    slope, intercept = ETM_TO_OLI[band]
    return refl * slope + intercept


# ── Sentinel-1 ────────────────────────────────────────────────────────────────


def to_db(linear: np.ndarray) -> np.ndarray:
    linear = linear.astype("float32")
    out = np.full(linear.shape, np.nan, dtype="float32")
    ok = np.isfinite(linear) & (linear > 0)
    out[ok] = 10.0 * np.log10(linear[ok])
    return out


# ── Compositing ───────────────────────────────────────────────────────────────


def masked_median(stack: np.ndarray, clear: np.ndarray, min_obs: int = 1) -> np.ndarray:
    """Per-pixel median over time.

    stack: (t, ...) float array; clear: (t, ...) bool mask, broadcastable to stack.
    Pixels with fewer than `min_obs` clear observations become NaN.
    """
    data = np.where(clear, stack, np.nan).astype("float32")
    count = np.sum(np.isfinite(data), axis=0)
    with warnings.catch_warnings():
        warnings.simplefilter("ignore", RuntimeWarning)  # all-NaN slices
        med = np.nanmedian(data, axis=0).astype("float32")
    med[count < min_obs] = np.nan
    return med


def valid_fraction(composite: np.ndarray) -> float:
    return float(np.mean(np.isfinite(composite)))


# ── Spectral indices ──────────────────────────────────────────────────────────


def _nd(a: np.ndarray, b: np.ndarray) -> np.ndarray:
    with np.errstate(divide="ignore", invalid="ignore"):
        out = (a - b) / (a + b)
    out = out.astype("float32")
    out[~np.isfinite(out)] = np.nan
    return out


def ndvi(nir: np.ndarray, red: np.ndarray) -> np.ndarray:
    return _nd(nir, red)


def ndbi(swir1: np.ndarray, nir: np.ndarray) -> np.ndarray:
    return _nd(swir1, nir)


def mndwi(green: np.ndarray, swir1: np.ndarray) -> np.ndarray:
    return _nd(green, swir1)


# ── Built year ────────────────────────────────────────────────────────────────

NOT_BUILT = 0


def built_year(built: np.ndarray, years: list[int], persist: int = 2) -> np.ndarray:
    """First year from which a pixel stays built for at least `persist` consecutive epochs.

    built: (t, y, x) bool or float with NaN for "no data" (NaN never counts as built,
           but also does not break a run: it is filled from the previous epoch).
    years: list of t years, ascending.
    Returns int16 (y, x): the year, or NOT_BUILT (0). A pixel already built in the first
    epoch gets years[0] ("at or before").

    Note: the last `persist - 1` epochs cannot start a run, so a pixel first built in the
    final year is reported as NOT_BUILT until the next year of data arrives.
    """
    if len(years) != built.shape[0]:
        raise ValueError("years and built time axis differ")
    if list(years) != sorted(years):
        raise ValueError("years must be ascending")

    b = np.asarray(built, dtype="float32")
    # forward-fill NaN gaps along time
    filled = b.copy()
    for t in range(1, filled.shape[0]):
        gap = ~np.isfinite(filled[t])
        filled[t][gap] = filled[t - 1][gap]
    filled = np.nan_to_num(filled, nan=0.0) > 0.5

    t_count = filled.shape[0]
    out = np.full(filled.shape[1:], NOT_BUILT, dtype="int16")
    found = np.zeros(filled.shape[1:], dtype=bool)
    for t in range(0, t_count - persist + 1):
        run = np.all(filled[t : t + persist], axis=0)
        new = run & ~found
        out[new] = years[t]
        found |= new
    return out


# ── Display ───────────────────────────────────────────────────────────────────


def stable_gains(
    stack: np.ndarray, max_gain: float = 1.2, stable_share: float = 0.2, min_pixels: int = 500
) -> np.ndarray:
    """Per-frame, per-band brightness factors from pixels that barely change over the years.

    stack: (frames, 3, y, x) reflectance of one place and one sensor family. Old town, untouched
    desert and open sea keep their colour for decades; new districts do not. The quietest
    ``stable_share`` of pixels (lowest year-to-year variation) anchor each frame to their median
    across frames, which removes a frame-wide brightness jump (Landsat 7 2004-2006) without
    touching what was built. Factors are clipped to [1/max_gain, max_gain]; too few stable
    pixels returns ones.
    """
    n = stack.shape[0]
    ones = np.ones((n, stack.shape[1]), dtype="float32")
    if n < 3:
        return ones
    valid = np.isfinite(stack).all(axis=(0, 1)) & (stack > 0).all(axis=(0, 1))
    if valid.sum() < min_pixels:
        return ones
    bright = stack.mean(axis=1)[:, valid]  # (frames, pixels)
    cv = bright.std(axis=0) / np.maximum(bright.mean(axis=0), 1e-6)
    stable = cv <= np.quantile(cv, stable_share)
    if stable.sum() < min_pixels:
        return ones
    per_frame = np.median(stack[:, :, valid][:, :, stable], axis=2)  # (frames, bands)
    target = np.median(per_frame, axis=0, keepdims=True)
    gains = target / np.maximum(per_frame, 1e-6)
    return np.clip(gains, 1 / max_gain, max_gain).astype("float32")


def stretch_rgb(
    rgb: np.ndarray, lo: np.ndarray | float, hi: np.ndarray | float, gamma: float = 1.0
) -> np.ndarray:
    """(3, y, x) reflectance → (y, x, 3) uint8 with fixed limits (shared between frames)."""
    x = (rgb - np.asarray(lo).reshape(-1, 1, 1)) / (
        np.asarray(hi).reshape(-1, 1, 1) - np.asarray(lo).reshape(-1, 1, 1)
    )
    x = np.clip(np.nan_to_num(x, nan=0.0), 0, 1) ** (1 / gamma)
    return (np.moveaxis(x, 0, -1) * 255).astype("uint8")


def percentile_limits(
    rgb: np.ndarray, p_lo: float = 2, p_hi: float = 98
) -> tuple[np.ndarray, np.ndarray]:
    flat = rgb.reshape(rgb.shape[0], -1)
    lo = np.nanpercentile(flat, p_lo, axis=1)
    hi = np.nanpercentile(flat, p_hi, axis=1)
    return lo, hi
