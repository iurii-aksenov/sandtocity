"""How a composite becomes a sharp picture: a finer grid, edges without halos, the 15 m band.

A Landsat frame used to be saved at its own 30 m pixels (about 300 px for a place) and the browser
stretched it. WebP keeps colour at half size, so at that size colour was 60 m. Drawn on a finer grid
with a Lanczos warp first, the same pixels show streets that were lost. Nothing is invented: the
steps only resample, raise the contrast of edges that are there, and add the panchromatic band the
satellite really measured.
"""

from __future__ import annotations

from dataclasses import dataclass

import numpy as np
from scipy import ndimage

# Display pixel, metres: Sentinel-2 at 5 m is a little crisper still, but 2.5 times the bytes, and
# the map loads every neighbouring place's frame too.
DISPLAY_M = {60: 60, 30: 10, 10: 20 / 3}

LUMA = np.array([0.299, 0.587, 0.114], dtype="float32")
# Red reflectance over which edges get the full effect. Over the sea there is nothing to sharpen
# but noise and Landsat 7 stripes.
WATER_RED, LAND_RED = 0.04, 0.10


@dataclass(frozen=True)
class Edge:
    radius: float  # px
    amount: float
    threshold: float  # levels of 255: below this a difference is noise
    overshoot: float  # levels an edge may go past its neighbours (more is a halo)
    window: int  # px, the neighbours


FRAME_LANDSAT = Edge(2.2, 1.6, 1.5, 10, 7)
FRAME_PAN = Edge(1.6, 1.2, 1.5, 10, 5)
FRAME_S2 = Edge(1.6, 1.4, 1.0, 10, 5)
LAYER_LANDSAT = Edge(1.5, 1.6, 1.5, 12, 3)  # drawn at twice the chunk grid
LAYER_PAN = Edge(1.3, 1.2, 1.5, 10, 5)  # the same with the 15 m band: less to add
LAYER_S2 = Edge(1.2, 1.0, 1.0, 10, 3)


def land_weight(red: np.ndarray) -> np.ndarray:
    """0 over water, 1 over land, from red reflectance."""
    return np.clip((np.nan_to_num(red) - WATER_RED) / (LAND_RED - WATER_RED), 0, 1)


def sharpen(img: np.ndarray, edge: Edge, weight: np.ndarray | None = None) -> np.ndarray:
    """(y, x, 3) uint8. Unsharp mask on brightness only, so edges get no colour fringe, kept within
    the neighbours' range plus ``overshoot``, so a bright roof gets no black ring."""
    a = img.astype("float32")
    y = a @ LUMA
    d = y - ndimage.gaussian_filter(y, edge.radius)
    d = np.sign(d) * np.maximum(np.abs(d) - edge.threshold, 0)
    lo = ndimage.minimum_filter(y, edge.window) - edge.overshoot
    hi = ndimage.maximum_filter(y, edge.window) + edge.overshoot
    dy = np.clip(y + edge.amount * d, lo, hi) - y
    if weight is not None:
        dy = dy * weight
    return np.clip(a + dy[..., None] + 0.5, 0, 255).astype("uint8")


def fill_nearest(rgb: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """(3, y, x) with every hole given its nearest valid pixel, and the (y, x) validity."""
    ok = np.isfinite(rgb).all(axis=0)
    if ok.all() or not ok.any():
        return np.nan_to_num(rgb), ok
    iy, ix = ndimage.distance_transform_edt(~ok, return_distances=False, return_indices=True)
    return rgb[:, iy, ix], ok


def upsample(rgb: np.ndarray, k: int) -> np.ndarray:
    """(3, y, x) ``k`` times finer, cubic; holes stay holes."""
    full, ok = fill_nearest(rgb)
    out = np.stack(
        [
            ndimage.zoom(b.astype("float32"), k, order=3, mode="nearest", grid_mode=True)
            for b in full
        ]
    )
    out[:, ~np.repeat(np.repeat(ok, k, axis=0), k, axis=1)] = np.nan
    return out


# The 15 m band over its own blur to a 30 m pixel; limits keep a car park's glint from exploding.
PAN_SIGMA_M = 16
PAN_LIMITS = (0.6, 1.6)


def add_pan(rgb: np.ndarray, pan: np.ndarray, metres: float) -> np.ndarray:
    """Detail of the panchromatic band on 30 m colour, both on the same ``metres`` grid.

    Only the ratio of the band to its own blur is used, so its brightness scale does not matter and
    colours and averages stay the composite's. Water keeps the composite as it is."""
    ok = np.isfinite(pan)
    if not ok.any():
        return rgb
    full, _ = fill_nearest(pan[None])
    p = np.maximum(full[0], 1e-6)
    low = ndimage.gaussian_filter(p, PAN_SIGMA_M / metres)
    ratio = np.clip(p / np.maximum(low, 1e-6), *PAN_LIMITS)
    # Fading in from the shore: at full strength the waterline came out as a string of beads.
    land = land_weight(rgb[0])
    land = np.minimum(land, ndimage.gaussian_filter(ndimage.minimum_filter(land, 3), 1.5))
    return rgb * (1 + (ratio - 1) * land * ok)


FINE_SIGMA_M = 45  # coarser than this the colours stay the composite's
FINE_FADE_M = 60  # the 10 m layer fades out over this at the edge of a cloud


def add_fine(rgb: np.ndarray, fine: np.ndarray, metres: float, whole: bool = False) -> np.ndarray:
    """A finer colour layer (AVNIR-2) over the 30 m composite, both reflectance on one grid.

    Colours coarser than FINE_SIGMA_M stay the composite's, so the frame keeps its look; detail is
    the layer's. Where the layer is empty the composite shows, with a soft change between them.
    ``whole``: colours and sea are the layer's too, for a winter whose composite is spoilt (Landsat 7
    stripes, cloud-mask blots)."""
    ok = np.isfinite(fine).all(axis=0)
    if not whole:
        ok &= np.isfinite(rgb).all(axis=0)
    if not ok.any():
        return rgb
    if whole:
        fade = np.clip(ndimage.distance_transform_edt(ok) * metres / FINE_FADE_M, 0, 1)
        base = np.where(np.isfinite(rgb), rgb, fine)
        return np.where(ok, base * (1 - fade) + fine * fade, rgb)
    s = FINE_SIGMA_M / metres
    norm = np.maximum(ndimage.gaussian_filter(ok.astype("float32"), s), 1e-3)
    fade = np.clip(ndimage.distance_transform_edt(ok) * metres / FINE_FADE_M, 0, 1)
    # The open sea has no detail, only the edges of dates and captures; the shore keeps its own.
    fade = fade * ndimage.gaussian_filter(ndimage.maximum_filter(land_weight(rgb[0]), 7), 2)
    out = rgb.copy()
    for i in range(3):
        diff = np.where(ok, rgb[i] - fine[i], 0)
        sharp = np.where(ok, fine[i], 0) + ndimage.gaussian_filter(diff, s) / norm
        out[i] = np.where(ok, rgb[i] * (1 - fade) + sharp * fade, rgb[i])
    return out
