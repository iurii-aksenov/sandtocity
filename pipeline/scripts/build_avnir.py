"""A cloud-free 10 m layer of AVNIR-2 for each place and winter 2007-2011.

    uv run python scripts/build_avnir.py [place ...]

Few dates, no cloud mask, no calibration: so the place's own Landsat winter, which is cloud-free,
judges every scene. Each is shifted to where it matches Landsat, brought to its reflectance by one
line per band, and the pixels that differ from it over ~100 m are cloud, shadow or haze and dropped.
The median of what is left keeps Landsat's colours and adds AVNIR-2's detail.

Writes data/<place>/fine/fine_<year>.tif (red, green, blue reflectance on 10 m UTM, NaN where every
date was cloudy); gif.render lays it over the Landsat frame (detail.add_fine).
"""

from __future__ import annotations

import re
import sys
import warnings
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import numpy as np  # noqa: E402
import rasterio  # noqa: E402
from export_web_samples import STORY  # noqa: E402
from fetch_avnir import MAX_DAYS, SCENES, WINTERS  # noqa: E402
from rasterio.warp import Resampling, reproject  # noqa: E402
from scipy import ndimage  # noqa: E402

from sandtocity import sources as src  # noqa: E402
from sandtocity.config import Settings, get_area  # noqa: E402
from sandtocity.io import read_raster, write_cog  # noqa: E402

RGB = ("red", "green", "blue")
COARSE = 4  # px (40 m): what Landsat and AVNIR-2 both see
REACH = 4  # px a scene may be off (40 m)
MAX_DIFF = 0.045  # reflectance a pixel may differ from Landsat over COARSE
GROW = 8  # px a cloud is widened by: its thin edge
MIN_KEEP = 0.2  # a scene that keeps less of the place is a cloudy day
MIN_CORR = 0.35
LEVEL = 16  # px
# Red, green, blue: the sensor's calibration over the sun's irradiance and the air's transmittance, so one
# number per scene turns its counts into surface reflectance. Fitted freely, a district of grey streets on
# pink sand came out with teal streets.
BAND_GAIN = (0.97, 1.0, 1.05)


def _warp(a, grid, gbox, how) -> np.ndarray:
    out = np.full((a.shape[0], gbox.shape.y, gbox.shape.x), np.nan, "float32")
    reproject(
        a.astype("float32"), out, src_transform=grid.transform, src_crs=grid.crs, src_nodata=np.nan,
        dst_transform=gbox.affine, dst_crs=str(gbox.crs), dst_nodata=np.nan, resampling=how,
    )  # fmt: skip
    return out


def _smooth(a: np.ndarray, ok: np.ndarray, s: float) -> np.ndarray:
    n = ndimage.gaussian_filter(ok.astype("float32"), s)
    return ndimage.gaussian_filter(np.where(ok, a, 0).astype("float32"), s) / np.maximum(n, 1e-3)


def _shift(a: np.ndarray, ref: np.ndarray, ok: np.ndarray) -> tuple[int, int, float]:
    """Pixels to move ``a`` by (down, right) to match ``ref``, and the correlation there."""

    def edges(x):
        x = ndimage.gaussian_filter(np.where(ok, x, np.nanmedian(x)), 1.5)
        return x - ndimage.gaussian_filter(x, 8)

    p, q = edges(a), edges(ref)
    # One saturated cloud must not decide: clip to the usual range.
    p, q = (np.clip(v / (np.percentile(np.abs(v), 90) + 1e-9), -2, 2) for v in (p, q))
    m = REACH
    core = q[m:-m, m:-m]
    best = (-1.0, 0, 0)
    for dy in range(-m, m + 1):
        for dx in range(-m, m + 1):
            w = p[m - dy : p.shape[0] - m - dy, m - dx : p.shape[1] - m - dx]
            c = float((w * core).mean() / (w.std() * core.std() + 1e-9))
            best = max(best, (c, dy, dx))
    return best[1], best[2], best[0]


def _fit(x: np.ndarray, y: np.ndarray) -> tuple[float, float]:
    """A line robust to clouds: twice, the second time without the worst third."""
    k, b = np.polyfit(x, y, 1)
    for _ in range(3):
        r = np.abs(y - (k * x + b))
        keep = r <= np.percentile(r, 60)
        k, b = np.polyfit(x[keep], y[keep], 1)
    return float(k), float(b)


def one(
    path: Path, ref: np.ndarray, gbox, gain: float | None = None, whole: list | None = None
) -> tuple[np.ndarray | None, str]:
    """``gain``: the scene's own, the same for the three bands and all over it (layer_avnir.py), instead
    of a line fitted here per band. ``whole`` gets the scene with nothing masked."""
    with rasterio.open(path) as s:
        a = s.read().astype("float32")
        a[(a == 0)] = np.nan
        grid = type("G", (), {"transform": s.transform, "crs": s.crs})
    sat = np.where(np.isfinite(a), (a >= 250).astype("float32"), np.nan)
    a = _warp(a, grid, gbox, Resampling.cubic)
    sat = _warp(sat.max(axis=0, keepdims=True), grid, gbox, Resampling.bilinear)[0] > 0.3
    ok = np.isfinite(a).all(axis=0) & np.isfinite(ref).all(axis=0)
    if ok.mean() < 0.1:
        return None, "outside"
    dy, dx, corr = _shift(a.mean(axis=0), ref.mean(axis=0), ok)
    if corr < MIN_CORR:
        return None, f"corr {corr:.2f}"
    a = np.roll(a, (dy, dx), (1, 2))
    sat = np.roll(sat, (dy, dx), (0, 1))
    for ax, d in ((1, dy), (2, dx)):  # what came round from the other side
        if d:
            sl = [slice(None)] * 3
            sl[ax] = slice(0, d) if d > 0 else slice(d, None)
            a[tuple(sl)] = np.nan
    ok = np.isfinite(a).all(axis=0) & np.isfinite(ref).all(axis=0)
    diff = np.zeros(ok.shape, "float32")
    out = np.empty_like(a)
    for i in range(3):
        x, y = _smooth(a[i], ok, COARSE), _smooth(ref[i], ok, COARSE)
        if gain is None:
            k, b = _fit(x[ok][::7], y[ok][::7])
        else:
            k = gain * BAND_GAIN[i]
            b = float(np.median((y - k * x)[ok][::7]))
        if not 0 < k < 0.02:
            return None, f"gain {k:.4f}"
        out[i] = a[i] * k + b
        diff = np.maximum(diff, np.abs(_smooth(out[i], ok, COARSE) - y))
    # A cloud is big; a new building is not. Sand storms and haze are bigger still.
    bad = ndimage.binary_opening(diff > MAX_DIFF, iterations=2) | ndimage.binary_opening(sat, iterations=3)  # fmt: skip
    bad = ndimage.binary_dilation(bad, iterations=GROW)
    keep = ok & ~bad
    share = keep.sum() / ok.sum()
    if share < MIN_KEEP:
        return None, f"cloudy, {share:.0%} left"
    level = [_smooth(out[i] - ref[i], keep, LEVEL) for i in range(3)] if gain is not None else None
    if level:
        # Onto the layer over ~150 m: an offset of its own per chunk showed as a line between two.
        out -= np.stack(level)
    if whole is not None:
        whole.append(np.where(ok, out, np.nan))
    out[:, ~keep] = np.nan
    return out, f"{share:.0%}, off {dx * 10},{dy * 10} m, corr {corr:.2f}"


def build(name: str, year: int, settings: Settings) -> str:
    root = settings.data_dir / name
    frame = root / "landsat" / f"landsat_{year}.tif"
    target = root / "fine" / f"fine_{year}.tif"
    if not frame.exists():
        return "no Landsat frame"
    if target.exists():
        return "skip"
    data, grid, names, _ = read_raster(frame)
    gbox = src.geobox_for(get_area(name), 10)
    ref = _warp(np.stack([data[names.index(b)] for b in RGB]), grid, gbox, Resampling.cubic)
    mid = date(year, 1, 15)
    found = []
    for p in sorted((root / "avnir").glob("*.tif")):
        m = re.match(r"(\d{4})(\d\d)(\d\d)_", p.name)
        away = abs((date(*map(int, m.groups())) - mid).days)
        if away <= MAX_DAYS:
            found.append((away, p))
    stack, notes = [], []
    for _, p in sorted(found)[: SCENES * 2]:
        out, note = one(p, ref, gbox)
        notes.append(f"{p.name[:8]} {note}")
        if out is not None:
            stack.append(out)
    if not stack:
        return f"nothing usable of {len(found)}: {'; '.join(notes)}"
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")  # all-NaN pixels
        med = np.nanmedian(np.stack(stack), axis=0).astype("float32")
    cover = float(np.isfinite(med[0]).mean())
    if cover < 0.1:
        return f"covers {cover:.0%}"
    write_cog(
        target, med, src.grid_of(gbox), list(RGB),
        tags={"sensor": "alos-avnir2", "scenes": len(stack), "cover": round(cover, 3), "resolution_m": 10},
    )  # fmt: skip
    return f"{len(stack)} scenes, covers {cover:.0%}: {'; '.join(notes)}"


def main() -> None:
    settings = Settings.from_env()
    for name in sys.argv[1:] or STORY:
        for year in WINTERS:
            try:
                r = build(name, year, settings)
            except (rasterio.RasterioIOError, ValueError, np.linalg.LinAlgError) as e:
                r = f"failed: {type(e).__name__} {str(e)[:100]}"
            if r != "skip":
                print(name, year, r, flush=True)


if __name__ == "__main__":
    main()
