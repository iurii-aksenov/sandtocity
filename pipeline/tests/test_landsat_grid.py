"""Landsat composites sit on Landsat's own pixels; fill patches follow the composite's grid."""

import numpy as np
from affine import Affine

from sandtocity import gif
from sandtocity import sources as src
from sandtocity.config import get_area
from sandtocity.io import Grid


def test_landsat_geobox_on_collection2_pixels():
    # Collection 2 UTM pixel edges lie at 15 m past a multiple of 30 (e.g. LC08 160043: 202485)
    t = src.landsat_geobox(get_area("al_barsha")).affine
    assert (t.c % 30, t.f % 30) == (15.0, 15.0)
    assert t.a == 30


def test_patch_moves_onto_composite_grid():
    old = Grid("EPSG:32640", Affine(30, 0, 300000, 0, -30, 2800000), 8, 8)
    new = Grid("EPSG:32640", Affine(30, 0, 299985, 0, -30, 2800015), 8, 8)
    patch = np.full((3, 8, 8), np.nan, "float32")
    patch[:, 3:5, 3:5] = 0.2
    out = gif._onto_grid(patch, old, new)
    # the patch keeps its value, and half a pixel off it still covers its old pixels
    assert np.allclose(out[:, 3:5, 3:5], 0.2)
    assert np.isnan(out[:, 0, 0]).all()
