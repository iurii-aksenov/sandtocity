"""Fill the holes and bad-pixel blotches left in finished regional layers, from the nearest winters.

    uv run python scripts/patch_layers.py <folder of pmtiles> <folder for the result> <region> [year ...] [--dry] [--no-bad] [--box=lon0,lat0,lon1,lat1]
    uv run python scripts/patch_layers.py --frame <place> <year> [x0,y0,x1,y1 [year,year]]

Works on the published tiles (toned, sharpened), so nothing has to be drawn again and the tone fields
stay valid. Two kinds of defect:

- holes: transparent spots inside the layer (bright sand and white roofs the cloud mask took in every
  pass, a missing pass). A transparent area counts as a hole when it is closed all round; the fading
  outer edge and the outside touch the border of the layer and stay as they are.
- bad pixels: near-black or wildly saturated specks (Landsat 7 bad detectors, saturated sand) that
  neither neighbouring winter has. Something real (Ferrari World's red roof, a new dark road) is there
  the next winter too, so it stays.

Each spot takes the same tile of the nearest winter that has it (same sensor first), scaled per channel
to the ring of pixels round the spot so it meets the colour around it; what no winter has is painted in
from its edge. Only the tiles touched are encoded again; all others are copied byte for byte.
"""

from __future__ import annotations

import io
import os
import sys
import time
from collections import OrderedDict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import numpy as np  # noqa: E402
from PIL import Image  # noqa: E402
from pmtiles.reader import MmapSource, Reader, all_tiles  # noqa: E402
from pmtiles.tile import zxy_to_tileid  # noqa: E402
from pmtiles.writer import Writer  # noqa: E402
from scipy import ndimage  # noqa: E402

from sandtocity import country  # noqa: E402

THREADS = int(os.environ.get("PATCH_THREADS", "6"))
MARK = "patched"
KEEP = [
    *("tile_type", "tile_compression", "min_zoom", "max_zoom", "center_zoom"),
    *("min_lon_e7", "min_lat_e7", "max_lon_e7", "max_lat_e7", "center_lon_e7", "center_lat_e7"),
]
OPAQUE = 250  # below this a pixel is see-through
POOL = 4  # top-zoom pixels per mask pixel: the masks live two zooms out
DARK = 36  # r+g+b below this: nearly black, never a source for filling
DIM = 150  # r+g+b below this: dark enough to be a defect where both winters either side are bright
BRIGHT = 240  # ... brighter than this and three times as bright
BLACK = 30  # r+g+b below this is no-data, not a surface: a defect where the other winter is above 4x this
LILAC = 40  # blue above red and green: bright lilac specks over flats and sand
COLOURED = 50  # inside a --box: saturation that counts as a colour (grey rock and sand are below)
DIM_BOX = 330  # inside a --box: r+g+b below this is a candidate too (dark blocks over flats)
BOX_RATIO = 1.5  # ... unless no winter either side is this many times brighter there
LOUD_SAT, LOUD_JUMP = 90, 45  # saturated, and far more than the 9 px round it
DIFF = 60  # r+g+b distance to a neighbouring winter that still counts as the same
RING = 8
SHIFT = 2  # px either way two winters may lie apart
# An enclosed see-through area bigger than this (top-zoom px, about 130 x 130) is no hole the cloud
# mask made but the layer's own outline: a chunk never built next to the fading edge.
MAX_HOLE = 16000
MAX_PAINT = 600  # what no winter has is painted in from its edge only up to this size
EIGHT = np.ones((3, 3), bool)


def group(year: int) -> int:
    """Which kind of picture a winter is: 30 m Landsat, 15 m Landsat, AVNIR-2 10 m, Sentinel-2."""
    if year <= 1999:
        return 0
    if 2007 <= year <= 2011:
        return 2
    return 3 if year >= 2016 else 1


def decode(data: bytes) -> np.ndarray:
    return np.array(Image.open(io.BytesIO(data)).convert("RGBA"))


class Layer:
    def __init__(self, path: Path):
        with path.open("rb") as f:
            src = MmapSource(f)
            reader = Reader(src)
            self.header, self.meta = reader.header(), reader.metadata()
            self.tiles = {k: d for k, d in all_tiles(src)}
        self.top = self.header["max_zoom"]

    def rgba(self, z: int, x: int, y: int) -> np.ndarray | None:
        """The tile, cut from a coarser one (bilinear) when the layer stops short of ``z``."""
        zz, xx, yy = z, x, y
        while zz > self.top:
            zz, xx, yy = zz - 1, xx // 2, yy // 2
        data = self.tiles.get((zz, xx, yy))
        if data is None:
            return None
        a = decode(data)
        if zz < z:
            s = 2 ** (z - zz)
            w = 256 // s
            crop = a[(y % s) * w : (y % s + 1) * w, (x % s) * w : (x % s + 1) * w]
            a = np.array(
                Image.fromarray(crop, "RGBA").resize((256, 256), Image.Resampling.BILINEAR)
            )
            a[..., 3] = np.where(a[..., 3] > 252, 255, a[..., 3])
        return a


class Layers:
    """The region's winters, a few kept in memory."""

    def __init__(self, folder: Path, region: str, keep: int = 8):
        self.folder, self.region, self.keep = folder, region, keep
        self.years = sorted(
            int(p.stem.rsplit("_", 1)[1])
            for p in folder.glob(f"{region}_*.pmtiles")
            if p.stem.rsplit("_", 1)[1].isdigit()
        )
        self.cache: OrderedDict[int, Layer] = OrderedDict()

    def get(self, year: int) -> Layer | None:
        if year not in self.years:
            return None
        if year in self.cache:
            self.cache.move_to_end(year)
            return self.cache[year]
        layer = Layer(self.folder / f"{self.region}_{year}.pmtiles")
        self.cache[year] = layer
        while len(self.cache) > self.keep:
            self.cache.popitem(last=False)
        return layer

    def order(self, year: int) -> list[int]:
        """The other winters, nearest first; at the same distance the same kind of picture first."""
        others = [y for y in self.years if y != year]
        return sorted(
            others,
            key=lambda y: (abs(y - year) + (0 if group(y) == group(year) else 0.5), y < year),
        )


def gain(cur: np.ndarray, other: np.ndarray, where: np.ndarray) -> np.ndarray:
    """Per channel, but never more than 10 % off the brightness gain: a ring of sea round an island
    otherwise tints the island."""
    a = np.median(cur[where].astype(np.float32), axis=0)
    b = np.median(other[where].astype(np.float32), axis=0)
    g = np.clip((a.sum() + 3) / (b.sum() + 3), 0.7, 1.4)
    return np.clip((a + 1) / (b + 1), g * 0.9, g * 1.1)


def small(mask: np.ndarray, most: int) -> np.ndarray:
    """``mask`` without its pieces bigger than ``most`` px."""
    if not mask.any():
        return mask
    lab, _ = ndimage.label(mask, structure=EIGHT)
    size = np.bincount(lab.ravel())
    size[0] = 0
    return mask & (size[lab] <= most)


def bad_pixels(a: np.ndarray, others, inside: np.ndarray | None = None) -> np.ndarray:
    """``others``: called for the winters either side (arrays like ``a``, or None), only when needed.
    ``inside``: pixels of a known blotch, where any clearly coloured pixel is a candidate."""
    rgb = a[..., :3].astype(np.float32)
    op = a[..., 3] == 255
    lum = rgb.sum(-1)
    dark = op & (lum < DIM)
    blue = rgb[..., 2] - rgb[..., :2].max(-1)
    lilac = op & (blue > LILAC) & (lum > 300)
    loud = np.zeros_like(dark)
    sat = rgb.max(-1) - rgb.min(-1)
    if (op & (sat > LOUD_SAT)).any():
        med = ndimage.median_filter(sat, size=9)
        loud = op & (sat > LOUD_SAT) & (sat - med > LOUD_JUMP)
    # Defects are specks and patches; a big saturated or dark area is a place (mangroves, a lake).
    cand = small(dark, 3000) | small(loud, 400) | small(lilac, 1500)
    if inside is not None:
        cand |= inside & op & ((sat > COLOURED) | (lum < DIM_BOX))
    if not cand.any():
        return cand
    checked = np.zeros(cand.shape, bool)
    agree = np.zeros(cand.shape, bool)
    for o in others():
        if o is None:
            continue
        ov = o[..., 3] == 255
        both = op & ov & ~cand
        if both.sum() < 500:
            continue
        other = o[..., :3] * gain(a[..., :3], o[..., :3], both)
        # Within SHIFT px: winters lie a pixel or two apart, and at the edge of a dark farm plot the
        # other winter has sand.
        d = np.full(lum.shape, np.inf, np.float32)
        for dy in range(-SHIFT, SHIFT + 1):
            for dx in range(-SHIFT, SHIFT + 1):
                moved = np.roll(other, (dy, dx), axis=(0, 1))
                d = np.minimum(d, np.abs(rgb - moved).sum(-1))
        checked |= ov
        # A dark pixel is a defect only where the other winter is far brighter there: dark lagoons,
        # deep water and mountain shadows are dark in every winter, just not equally.
        win = 2 * SHIFT + 1
        olum = ndimage.minimum_filter(other.sum(-1), win)
        dim = np.where(lum < BLACK, 4 * BLACK, np.maximum(BRIGHT, 3 * lum))
        if inside is not None:
            # Inside a --box the dark blocks are the defect: a pixel is real unless the other
            # winter is far brighter there (dark lagoons are dark in every winter).
            dim = np.where(inside, np.maximum(4 * BLACK, BOX_RATIO * lum), dim)
        same_dark = (dark | (inside if inside is not None else False)) & (olum < dim)
        oblue = ndimage.maximum_filter(other[..., 2] - other[..., :2].max(-1), win)
        same_blue = lilac & (oblue > LILAC / 2)
        agree |= ov & ((d < DIFF) | same_dark | same_blue)
    return cand & checked & ~agree


def lonlat_box(z: int, x: int, y: int, box) -> np.ndarray | None:
    """Pixels of tile z/x/y inside ``box`` (lon0, lat0, lon1, lat1), or None when none are."""
    n = 2**z
    t = (np.arange(256) + 0.5) / 256
    lon = (x + t) / n * 360 - 180
    lat = np.degrees(np.arctan(np.sinh(np.pi * (1 - 2 * (y + t) / n))))
    cols = (lon >= box[0]) & (lon <= box[2])
    rows = (lat >= box[1]) & (lat <= box[3])
    if not cols.any() or not rows.any():
        return None
    return rows[:, None] & cols[None, :]


def masks(layer: Layer, nbs: list[Layer], with_bad: bool, pool: ThreadPoolExecutor, box=None):
    """Hole and bad-pixel masks two zooms out from the top, over the whole layer."""
    top = layer.top
    keys = [(x, y) for (z, x, y) in layer.tiles if z == top]
    xs, ys = [k[0] for k in keys], [k[1] for k in keys]
    q = 256 // POOL
    tx0, ty0 = min(xs) // POOL - 1, min(ys) // POOL - 1  # one empty tile all round: the outside
    tx1, ty1 = max(xs) // POOL + 2, max(ys) // POOL + 2
    shape = ((ty1 - ty0) * 256, (tx1 - tx0) * 256)
    see = np.ones(shape, bool)
    bad = np.zeros(shape, bool)

    def work(k):
        x, y = k
        a = decode(layer.tiles[(top, x, y)])
        t = (a[..., 3] < OPAQUE).reshape(q, POOL, q, POOL).any(axis=(1, 3))
        b = None
        inside = lonlat_box(top, x, y, box) if box else None
        if with_bad or inside is not None:
            full = bad_pixels(a, lambda: [nb.rgba(top, x, y) for nb in nbs], inside)
            if full.any():
                b = full.reshape(q, POOL, q, POOL).any(axis=(1, 3))
        return x, y, t, b

    for x, y, t, b in pool.map(work, keys):
        oy, ox = y * q - ty0 * 256, x * q - tx0 * 256
        see[oy : oy + q, ox : ox + q] = t
        if b is not None:
            bad[oy : oy + q, ox : ox + q] |= b
    lab, n = ndimage.label(see, structure=EIGHT)
    outside = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    hole = see & ~np.isin(lab, outside)
    sizes = np.bincount(lab[hole], minlength=n + 1) if hole.any() else np.zeros(n + 1, int)
    too_big = np.nonzero(sizes * POOL * POOL > MAX_HOLE)[0]
    wide = np.zeros_like(hole)
    if len(too_big):
        wide = hole & np.isin(lab, too_big)
        hole &= ~wide
    big = int(sizes[sizes * POOL * POOL <= MAX_HOLE].max()) * POOL * POOL if hole.any() else 0
    stats = {
        "holes": int(((sizes > 0) & (sizes * POOL * POOL <= MAX_HOLE)).sum()),
        "skipped": len(too_big),
        "hole_px": int(hole.sum()) * POOL * POOL,
        "biggest": big,
        "bad_px": int(bad.sum()) * POOL * POOL,
    }
    hole = ndimage.binary_dilation(hole, iterations=1)
    wide = ndimage.binary_dilation(wide, iterations=1)
    bad = ndimage.binary_dilation(bad, structure=EIGHT, iterations=1)
    return (top - 2, tx0 * 256, ty0 * 256), hole, wide, bad, stats


def tile_mask(mask: np.ndarray, frame, z: int, x: int, y: int) -> np.ndarray:
    """The part of a mask-zoom mask under one tile of zoom ``z``, at 256 x 256."""
    zm, X0, Y0 = frame
    if z >= zm:
        s = 2 ** (z - zm)
        w = 256 // s
        c0, r0 = x * w - X0, y * w - Y0
        part = _crop(mask, r0, c0, w, w)
        return np.repeat(np.repeat(part, s, 0), s, 1)
    s = 2 ** (zm - z)
    c0, r0 = x * 256 * s - X0, y * 256 * s - Y0
    part = _crop(mask, r0, c0, 256 * s, 256 * s)
    return part.reshape(256, s, 256, s).any(axis=(1, 3))


def _crop(mask: np.ndarray, r0: int, c0: int, h: int, w: int) -> np.ndarray:
    out = np.zeros((h, w), bool)
    R0, C0 = max(r0, 0), max(c0, 0)
    R1, C1 = min(r0 + h, mask.shape[0]), min(c0 + w, mask.shape[1])
    if R1 > R0 and C1 > C0:
        out[R0 - r0 : R1 - r0, C0 - c0 : C1 - c0] = mask[R0:R1, C0:C1]
    return out


def tiles_under(mask: np.ndarray, frame, z: int) -> set[tuple[int, int]]:
    zm, X0, Y0 = frame
    rows, cols = np.nonzero(mask)
    if z >= zm:
        s = 2 ** (z - zm)
        w = 256 // s
        out = set()
        # A mask pixel covers s x s pixels in one tile.
        for r, c in zip(rows, cols, strict=True):
            out.add(((c + X0) // w, (r + Y0) // w))
        return out
    s = 256 * 2 ** (zm - z)
    return set(zip(((cols + X0) // s).tolist(), ((rows + Y0) // s).tolist(), strict=True))


def fill_tile(
    cur: np.ndarray, need: np.ndarray, full: np.ndarray, sources, paint: bool = True
) -> np.ndarray:
    """``need``: pixels to fill; ``full``: those replaced whole (bad pixels), the rest are blended
    under their own alpha. ``sources``: the other winters' tiles, best first."""
    rgb = cur[..., :3].astype(np.float32)
    alpha = cur[..., 3].astype(np.float32) / 255
    own = (cur[..., 3] == 255) & ~need
    fill = np.zeros_like(rgb)
    got = np.zeros(need.shape, bool)
    lab, n = ndimage.label(need, structure=EIGHT)
    boxes = ndimage.find_objects(lab)
    for o in sources:
        if got.sum() == need.sum():
            break
        if o is None:
            continue
        ov = (o[..., 3] == 255) & (o[..., :3].astype(np.int32).sum(-1) >= DARK)
        take = need & ~got & ov
        if not take.any():
            continue
        ref = own & ov
        whole = gain(cur[..., :3], o[..., :3], ref) if ref.sum() >= 200 else np.ones(3, np.float32)
        for i, box in enumerate(boxes, start=1):
            if box is None:
                continue
            r0, r1 = max(box[0].start - RING, 0), min(box[0].stop + RING, need.shape[0])
            c0, c1 = max(box[1].start - RING, 0), min(box[1].stop + RING, need.shape[1])
            comp = lab[r0:r1, c0:c1] == i
            t = take[r0:r1, c0:c1] & comp
            if not t.any():
                continue
            ring = (
                ndimage.binary_dilation(comp, structure=EIGHT, iterations=RING) & ref[r0:r1, c0:c1]
            )
            g = (
                gain(cur[r0:r1, c0:c1, :3], o[r0:r1, c0:c1, :3], ring)
                if ring.sum() >= 20
                else whole
            )
            f = fill[r0:r1, c0:c1]
            f[t] = o[r0:r1, c0:c1, :3][t] * g
            got[r0:r1, c0:c1] |= t
    left = need & ~got
    if left.any() and not paint:
        left[:] = False
    if left.any():
        ll, _ = ndimage.label(left, structure=EIGHT)
        size = np.bincount(ll.ravel())
        size[0] = 0
        left &= size[ll] <= MAX_PAINT
    if left.any():
        known = own | got
        if known.any():
            base = np.where(got[..., None], fill, rgb)
            _, (iy, ix) = ndimage.distance_transform_edt(~known, return_indices=True)
            near = base[iy, ix]
            soft = np.stack([ndimage.gaussian_filter(near[..., c], 3) for c in range(3)], -1)
            fill[left] = soft[left]
            got |= left
    w = np.where(full, 1.0, 1 - alpha)[..., None] * got[..., None]
    out = cur.copy()
    out[..., :3] = np.clip(rgb * (1 - w) + fill * w + 0.5, 0, 255).astype(np.uint8)
    out[..., 3] = np.where(got, 255, cur[..., 3])
    return out


def patch(layers: Layers, year: int, target: Path | None, with_bad: bool, box=None) -> dict:
    t0 = time.time()
    layer = layers.get(year)
    order = layers.order(year)
    nbs = [layers.get(y) for y in (year - 1, year + 1) if y in layers.years]
    with ThreadPoolExecutor(THREADS) as pool:
        frame, hole, wide, bad, stats = masks(layer, nbs, with_bad, pool, box)
        any_mask = hole | bad | wide
        stats["tiles"] = 0
        if target is None or not any_mask.any():
            stats["s"] = round(time.time() - t0)
            return stats
        srcs = [layers.get(y) for y in order[:6]]
        # Holes too big to be sure of (they may be the layer's outline): only the same kind of
        # picture fills them, and nothing is painted in.
        kin = [layers.get(y) for y in order if group(y) == group(year)][:4]
        new: dict[tuple[int, int, int], bytes | None] = {}
        lo = layer.header["min_zoom"]
        jobs = []
        for z in range(lo, layer.top + 1):
            for x, y in tiles_under(any_mask, frame, z):
                jobs.append((z, x, y))

        def work(j):
            z, x, y = j
            data = layer.tiles.get(j)
            cur = decode(data) if data else np.zeros((256, 256, 4), np.uint8)
            h = tile_mask(hole, frame, z, x, y) & (cur[..., 3] < 255)
            b = tile_mask(bad, frame, z, x, y) & (cur[..., 3] == 255)
            need = h | b
            out = cur
            if need.any():
                out = fill_tile(cur, need, b, (s.rgba(z, x, y) for s in srcs if s is not None))
            w = tile_mask(wide, frame, z, x, y) & (out[..., 3] < 255)
            if w.any():
                none = np.zeros_like(w)
                out = fill_tile(out, w, none, (s.rgba(z, x, y) for s in kin), paint=False)
            if (out == cur).all():
                return j, None, False
            return j, country._webp(out), True

        for j, data, changed in pool.map(work, jobs):
            if changed:
                new[j] = data
    stats["tiles"] = len(new)
    tiles = {**layer.tiles, **{k: v for k, v in new.items() if v}}
    target.parent.mkdir(parents=True, exist_ok=True)
    part = target.with_suffix(".part")
    with part.open("wb") as f:
        writer = Writer(f)
        for tid, data in sorted((zxy_to_tileid(*k), d) for k, d in tiles.items()):
            writer.write_tile(tid, data)
        note = f"{time.strftime('%Y-%m-%d')} holes {stats['hole_px']} px, bad {stats['bad_px']} px"
        writer.finalize({k: layer.header[k] for k in KEEP}, {**layer.meta, MARK: note})
    part.replace(target)
    stats["s"] = round(time.time() - t0)
    return stats


SAMPLES = ROOT.parent / "apps" / "web" / "public" / "samples"


def patch_frame(
    place: str,
    year: int,
    box: tuple[int, int, int, int] | None = None,
    refs: list[int] | None = None,
) -> int:
    """The same bad-pixel fix on one place frame (JPEG and WebP), from the frames either side; the
    frame's ``v`` in its manifest and the catalog follows. Phone copies: small-images.mjs.
    ``box`` (x0, y0, x1, y1 in px): a known blotch; inside it whatever both frames either side
    disagree with goes, whatever its colour. ``refs``: the frames to compare with and fill from, when
    the next winter has the same blotch (Sir Bani Yas 2002 and 2003)."""
    import hashlib
    import json

    dest = SAMPLES / place
    years = sorted(int(p.stem) for p in dest.glob("[0-9][0-9][0-9][0-9].jpg"))
    nearest = sorted((y for y in years if y != year), key=lambda y: (abs(y - year), y < year))
    sides = [y for y in (year - 1, year + 1) if y in years] or nearest[:1]
    if refs:
        sides = nearest = refs
    total = 0
    for ext in ("jpg", "webp"):
        img = Image.open(dest / f"{year}.{ext}")
        has_alpha = img.mode == "RGBA"
        cur = np.array(img.convert("RGBA"))

        def load(y: int, ext: str = ext) -> np.ndarray:
            return np.array(Image.open(dest / f"{y}.{ext}").convert("RGBA"))

        bad = bad_pixels(cur, lambda load=load: [load(y) for y in sides])
        if box:
            x0, y0, x1, y1 = box
            inside = np.zeros(bad.shape, bool)
            inside[y0:y1, x0:x1] = True
            off = inside.copy()
            for o in (load(y) for y in sides):
                ref = (cur[..., 3] == 255) & (o[..., 3] == 255) & ~inside
                d = np.abs(cur[..., :3] - o[..., :3] * gain(cur[..., :3], o[..., :3], ref)).sum(-1)
                off &= d > DIFF
            bad |= off
        bad = ndimage.binary_dilation(bad, structure=EIGHT, iterations=4) & (cur[..., 3] == 255)
        total = max(total, int(bad.sum()))
        if not bad.any():
            continue
        out = fill_tile(cur, bad, bad, (load(y) for y in nearest[:4]))
        if ext == "jpg":
            Image.fromarray(out[..., :3]).save(dest / f"{year}.jpg", quality=92)
        else:
            pic = Image.fromarray(out if has_alpha else out[..., :3])
            pic.save(dest / f"{year}.webp", "WEBP", quality=80, method=6)
    v = hashlib.sha256(
        (dest / f"{year}.jpg").read_bytes() + (dest / f"{year}.webp").read_bytes()
    ).hexdigest()[:8]
    for path in (dest / "manifest.json", SAMPLES / "catalog.json"):
        data = json.loads(path.read_text())
        areas = data["areas"] if "areas" in data else [data]
        for area in areas:
            if area["id"] == place:
                for f in area["frames"]:
                    if f["year"] == year:
                        f["v"] = v
        path.write_text(json.dumps(data, indent=2) + "\n")
    return total


def main() -> None:
    if sys.argv[1] == "--frame":
        place, year = sys.argv[2], int(sys.argv[3])
        box = tuple(int(v) for v in sys.argv[4].split(",")) if len(sys.argv) > 4 else None
        refs = [int(v) for v in sys.argv[5].split(",")] if len(sys.argv) > 5 else None
        print(place, year, "bad px", patch_frame(place, year, box, refs), flush=True)
        return
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    dry, with_bad = "--dry" in sys.argv, "--no-bad" not in sys.argv
    boxes = [a.split("=", 1)[1] for a in sys.argv if a.startswith("--box=")]
    box = tuple(float(v) for v in boxes[0].split(",")) if boxes else None
    source, target, region = Path(args[0]), Path(args[1]), args[2]
    layers = Layers(source, region)
    years = [int(y) for y in args[3:]] or layers.years
    for year in years:
        out = None if dry else target / f"{region}_{year}.pmtiles"
        if out is not None and out.exists():
            continue
        # Bad pixels are a Landsat thing; in AVNIR-2 and Sentinel-2 winters the rules took fountains
        # and tower shadows that differ from winter to winter.
        s = patch(layers, year, out, with_bad and group(year) <= 1, box)
        print(f"{region}_{year}", *(f"{k}={v}" for k, v in s.items()), flush=True)


if __name__ == "__main__":
    main()
