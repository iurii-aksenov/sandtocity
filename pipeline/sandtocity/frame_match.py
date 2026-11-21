"""Make the city layer look like the place frames around it.

Every place frame has its own colour stretch (gif.render: limits from that place's own years), so
no single stretch of the layer matches all of them. For each place drawn for the year, a per-band
curve maps the layer's reflectance to the frame's colours (quantile matching over the frame's
box). Across the map the curves blend by inverse distance to the boxes: at a box edge its own curve
rules, even with another place a few hundred metres away, so the frame sits in the layer without a
seam, and between places the colour moves smoothly from one to the next.

A frame whose winter was thin is the median of the whole year (composites._search_with_fallback),
and its sand and shore differ from the winter layer's. Near such a frame the layer takes its own
whole-year variant (country_layer.py --full-year), mixed in with the same distance weights.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

import numpy as np
from PIL import Image

from . import country as c
from .gif import _sharpen

Q = np.linspace(0.5, 99.5, 199)
# A place weighs 1 / d^POWER, d its distance to the box in grid pixels (at least 1). Measured on
# the box edges the layer touches: a slower falloff (1 / (d / 2 km + 1)^4) let places 300 m away
# tint the edge by 15-25 levels; this leaves ~2.
POWER = 3
WEIGHT_STEP = 4  # weights on a 4x coarser grid, then smoothly enlarged


def _px(lon: float, lat: float, z: int) -> tuple[float, float]:
    n = 2**z * 256
    r = math.radians(lat)
    return (lon + 180) / 360 * n, (1 - math.log(math.tan(r) + 1 / math.cos(r)) / math.pi) / 2 * n


def _crop(out_dir: Path, box: tuple[int, int, int, int]) -> np.ndarray:
    """Layer reflectance over pixel box (left, t, r, b) on the chunk grid."""
    left, t, r, b = box
    out = np.full((3, b - t, r - left), np.nan, "float32")
    P = c.CHUNK_PX
    for cx in range(left // P, (r - 1) // P + 1):
        for cy in range(t // P, (b - 1) // P + 1):
            f = out_dir / f"{cx}_{cy}.npy"
            if not f.exists():
                continue
            a = np.load(f, mmap_mode="r")
            x0, y0 = max(left, cx * P), max(t, cy * P)
            x1, y1 = min(r, (cx + 1) * P), min(b, (cy + 1) * P)
            out[:, y0 - t : y1 - t, x0 - left : x1 - left] = a[
                :, y0 - cy * P : y1 - cy * P, x0 - cx * P : x1 - cx * P
            ]
    return out


def _whole_year(data: Path | None, place: str, label: str, year: int) -> bool:
    """Whether the place's frame of the year is the median of the whole calendar year."""
    if data is None:
        return False
    kind = "s2" if label == "Sentinel-2" else "landsat"
    tif = data / place / kind / f"{kind}_{year}.tif"
    if not tif.exists():
        return False
    import rasterio

    with rasterio.open(tif) as f:
        return f.tags().get("season", "").startswith(f"{year}-01-01")


class FrameMatch:
    def __init__(
        self,
        year: int,
        out_dir: Path,
        samples: Path,
        bbox,
        data: Path | None = None,
        full_dir: Path | None = None,
    ) -> None:
        """``data``: the per-place composites (data/<place>/…), to tell whole-year frames;
        ``full_dir``: the layer's whole-year chunks, used near them when built."""
        z = c.MAX_Z
        cat = json.loads((samples / "catalog.json").read_text())
        has_full = full_dir is not None and any(full_dir.glob("*.npy"))
        self.full_dir = full_dir if has_full else None
        # (box in grid pixels, per-band curves, frame is whole-year)
        self.places: list[tuple[tuple[float, float, float, float], list, bool]] = []
        for area in cat["areas"]:
            b = area["bbox"]
            # The frame the site shows for the year (the catalog, not a stale file on disk).
            fr = next((f for f in area["frames"] if f["year"] == year), None)
            if fr is None or b[2] < bbox[0] or b[0] > bbox[2] or b[3] < bbox[1] or b[1] > bbox[3]:
                continue
            frame = samples.parent / fr["webp"].lstrip("/")
            if not frame.exists():
                continue
            full = has_full and _whole_year(data, area["id"], fr["label"], year)
            left, t = _px(b[0], b[3], z)
            r, bt = _px(b[2], b[1], z)
            box = (int(left), int(t), int(math.ceil(r)), int(math.ceil(bt)))
            img = np.asarray(Image.open(frame).convert("RGB")).astype("float32")
            lay = _crop(full_dir if full else out_dir, box)
            size = img.shape[1::-1]
            lay = np.stack(
                [
                    np.asarray(Image.fromarray(a).resize(size, Image.Resampling.BILINEAR))
                    for a in lay
                ]
            )
            ok = np.isfinite(lay).all(axis=0)
            if ok.mean() < 0.5:
                continue
            curves = [
                (np.percentile(lay[i][ok], Q), np.percentile(img[..., i][ok], Q)) for i in range(3)
            ]
            self.places.append(((left, t, r, bt), curves, full))
        if not self.places:
            raise SystemExit(f"no place frames of {year} inside the region")

    def _weights(self, cx: int, cy: int, P: int) -> np.ndarray:
        """Normalised place weights on a coarse grid over chunk (cx, cy): (places, g, g)."""
        s = WEIGHT_STEP
        gy, gx = np.mgrid[0:P:s, 0:P:s].astype("float32") + s / 2
        gx += cx * P
        gy += cy * P
        ws = []
        for (left, t, r, b), _, _ in self.places:
            dx = np.maximum(np.maximum(left - gx, gx - r), 0)
            dy = np.maximum(np.maximum(t - gy, gy - b), 0)
            ws.append(1 / np.maximum(np.hypot(dx, dy), 1) ** POWER)
        ws = np.stack(ws)
        return ws / ws.sum(axis=0)

    @staticmethod
    def _big(w: np.ndarray, P: int) -> np.ndarray:
        img = Image.fromarray(w.astype("float32"))
        return np.asarray(img.resize((P, P), Image.Resampling.BILINEAR))

    def mix(self, comp: np.ndarray, cx: int, cy: int) -> np.ndarray:
        """Near whole-year frames, the whole-year composite (before the sea is smoothed)."""
        if self.full_dir is None or not any(p[2] for p in self.places):
            return comp
        f = self.full_dir / f"{cx}_{cy}.npy"
        if not f.exists():
            return comp
        P = comp.shape[1]
        ws = self._weights(cx, cy, P)
        wf = sum(w for w, p in zip(ws, self.places, strict=True) if p[2])
        if wf.max() < 0.005:
            return comp
        wf = self._big(wf, P)
        alt = np.load(f).astype("float32")
        ok_alt = np.isfinite(alt).all(axis=0)
        mixed = np.where(np.isfinite(comp).all(axis=0), comp * (1 - wf) + alt * wf, alt)
        return np.where(ok_alt, mixed, comp)

    def rgba(self, comp: np.ndarray, cx: int, cy: int) -> np.ndarray:
        P = comp.shape[1]
        ws = self._weights(cx, cy, P)
        valid = np.isfinite(comp).all(axis=0)
        filled = np.nan_to_num(comp)
        rgb = np.zeros((3, P, P), "float32")
        tot = np.zeros((P, P), "float32")
        for w, (_, curves, _) in zip(ws, self.places, strict=True):
            if w.max() < 0.005:
                continue
            big = self._big(w, P)
            tot += big
            for i in range(3):
                rgb[i] += big * np.interp(filled[i], *curves[i])
        rgb /= np.maximum(tot, 1e-6)
        out = np.clip(rgb, 0, 255).astype("uint8").transpose(1, 2, 0)
        # The frames get an unsharp mask at their own pixel size after the stretch: the same here.
        out = np.asarray(_sharpen(Image.fromarray(out), 10 if c.SENSOR == "s2" else 30))
        alpha = (valid * 255).astype("uint8")[..., None]
        return np.concatenate([out, alpha], axis=-1)
