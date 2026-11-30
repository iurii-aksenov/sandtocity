"""What was new each winter, in white light, for the UAE 55 film (apps/web/src/lib/uae55-film.ts).

    uv run python scripts/uae_film_light.py

Reads the middle frames uae_film.py wrote (samples/uae55/mid/<year>.webp, the whole country) and
writes samples/uae55/light/<year>.webp (RGBA over the middle picture), light.json (the winters that
have light) and spots.json ({winter: [[lng, lat, reach in degrees], ...]}, the biggest places, for the
film to dim the rest round them). Upload them with the frames, then bump FILM_V.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd
from uae_film import MID, OUT, YEARS


def built(im: np.ndarray) -> np.ndarray:
    r, b = im[..., 0], im[..., 2]
    return ((b - r) <= 10) & ((r - b) < 32)


def white(mask: np.ndarray, path: Path) -> None:
    """New ground in white light: a fine bright rim round its shape, a faint fill and a soft halo."""
    m = mask.astype(np.float32)
    rim = mask & ~nd.binary_erosion(mask, iterations=1)
    alpha = np.clip(
        nd.gaussian_filter(rim.astype(np.float32), 0.6) * 1.6
        + nd.gaussian_filter(m, 0.7) * 0.3
        + nd.gaussian_filter(m, 6) * 0.9,
        0,
        1,
    )
    path.parent.mkdir(parents=True, exist_ok=True)
    rgb = np.full(mask.shape + (3,), 255, np.uint8)
    Image.fromarray(np.dstack([rgb, (alpha * 255).astype(np.uint8)]), "RGBA").save(
        path, quality=80, alpha_quality=90, method=6
    )


def country() -> list[int]:
    """The whole country (the middle picture): each pixel's winter of lasting change, kept where it
    ended up as town, plus new land out of the sea winter by winter (an island is thinner than the
    three-winter step sees). West of 53.55° E only seams of the layers change: left out."""
    camera = "mid"
    bbox = MID[0]
    ims = [Image.open(OUT / camera / f"{y}.webp").convert("RGB") for y in YEARS]
    w, h = ims[0].size
    best = np.zeros((h, w), np.float32)
    when = np.zeros((h, w), np.int16)
    k3 = 3
    for r0 in range(0, h, 256):
        r1 = min(h, r0 + 256)
        st = np.stack([np.asarray(im.crop((0, r0, w, r1))).astype(np.float32) for im in ims])
        sums = np.concatenate([np.zeros_like(st[:1]), np.cumsum(st, axis=0)])
        b, wh = best[r0:r1], when[r0:r1]
        for k in range(k3, len(YEARS) - k3 + 1):
            step = np.abs((sums[k + k3] - sums[k]) - (sums[k] - sums[k - k3])).max(axis=-1) / k3
            better = step > b
            b[better] = step[better]
            wh[better] = k
    last = np.asarray(ims[-1]).astype(np.float32)
    town = nd.binary_opening((best > 30) & built(last), iterations=1)
    frames = {
        y: nd.gaussian_filter(np.asarray(im).astype(np.float32), (0.7, 0.7, 0))
        for y, im in zip(YEARS, ims, strict=True)
    }
    wet = lambda a: ((a[..., 2] - a[..., 0]) > 10) & (a.mean(-1) < 85)  # noqa: E731
    island = np.zeros((h, w), np.int16)
    for prev, year in zip(YEARS[:-1], YEARS[1:], strict=True):
        a, b = frames[prev], frames[year]
        after = frames.get(year + 1, b)
        new = wet(a) & ~wet(b) & ~wet(after) & (b.mean(-1) > 80)
        island[new & (island == 0)] = year
    year_of = np.where(island > 0, island, np.where(town, YEARS[0] + when, 0))
    year_of[:, : round((53.55 - bbox[0]) / (bbox[2] - bbox[0]) * w)] = 0
    y0 = (1 - math.asinh(math.tan(math.radians(bbox[3]))) / math.pi) / 2
    y1 = (1 - math.asinh(math.tan(math.radians(bbox[1]))) / math.pi) / 2
    deg = (bbox[2] - bbox[0]) / w

    def lnglat(px: float, py: float) -> list[float]:
        my = y0 + (y1 - y0) * py / h
        lat = math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * my))))
        return [round(bbox[0] + deg * px, 4), round(lat, 4)]

    lit = []
    # The film dims the rest of the picture a little round the biggest places of each winter.
    focus: dict[int, list[list[float]]] = {}
    for year in YEARS:
        m = year_of == year
        if not m.any():
            continue
        lab, n = nd.label(nd.binary_closing(m, iterations=2))
        sizes = nd.sum(m, lab, range(1, n + 1))
        keep = np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s >= 30]) & m
        if keep.any():
            white(keep, OUT / "light" / f"{year}.webp")
            lit.append(year)
            near, k = nd.label(nd.binary_dilation(keep, iterations=10))
            area = nd.sum(keep, near, range(1, k + 1))
            centre = nd.center_of_mass(keep, near, range(1, k + 1))
            spots = sorted(zip(area, centre, strict=True), key=lambda t: -t[0])[:4]
            focus[year] = [
                [*lnglat(c[1], c[0]), round(max(0.06, math.sqrt(a) * deg * 2.2), 4)]
                for a, c in spots
                if a >= 60
            ]
    (OUT / "light.json").write_text(json.dumps(lit))
    (OUT / "spots.json").write_text(json.dumps(focus, separators=(",", ":")))
    return lit


if __name__ == "__main__":
    print("light", country())
