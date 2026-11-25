import numpy as np

from sandtocity import detail


def test_sharpen_raises_edges_without_halo_and_leaves_water():
    img = np.full((40, 40, 3), 60, "uint8")
    img[:, 20:] = 160
    out = detail.sharpen(img, detail.FRAME_LANDSAT)
    over = detail.FRAME_LANDSAT.overshoot + 1
    assert out.min() >= 60 - over and out.max() <= 160 + over
    assert out[20, 21, 0] > 160 and out[20, 18, 0] < 60  # the edge got steeper
    flat = detail.sharpen(img, detail.FRAME_LANDSAT, np.zeros((40, 40), "float32"))
    assert np.abs(flat.astype(int) - img).max() <= 1


def test_upsample_keeps_holes_and_values():
    rgb = np.full((3, 8, 8), 0.3, "float32")
    rgb[:, 2, 2] = np.nan
    out = detail.upsample(rgb, 2)
    assert out.shape == (3, 16, 16)
    assert np.isnan(out[0, 4:6, 4:6]).all() and np.isnan(out[0]).sum() == 4
    assert np.allclose(out[:, 10:, 10:], 0.3, atol=1e-4)


def test_pan_adds_detail_but_keeps_the_mean_and_the_sea():
    rgb = np.full((3, 60, 60), 0.3, "float32")
    rgb[:, :, 30:] = 0.01
    pan = np.full((60, 60), 100, "float32")
    pan[::4] = 120
    out = detail.add_pan(rgb, pan, 10)
    assert out[0, 8:52, 5:25].std() > 0.005
    assert abs(out[0, 8:52, 5:25].mean() - 0.3) < 0.01
    assert np.array_equal(out[:, :, 30:], rgb[:, :, 30:])


def test_fine_layer_adds_detail_keeps_colour_and_leaves_gaps_alone():
    rgb = np.full((3, 120, 120), 0.3, "float32")
    fine = np.full((3, 120, 120), 0.5, "float32")  # another scale: only its detail may show
    fine[:, ::4] = 0.6
    fine[:, :, 80:] = np.nan
    out = detail.add_fine(rgb, fine, 10)
    inner = out[0, 20:100, 20:60]
    assert inner.std() > 0.02 and abs(inner.mean() - 0.3) < 0.01
    assert np.array_equal(out[:, :, 80:], rgb[:, :, 80:])
