"""Audit of every frame: colour against neighbouring winters, match with its layer, stripes, holes.

    python audit.py <samples dir> <tiles dir> <out.tsv> [place ...]

Run from the worktree's pipeline/. One row per frame:
place region year sensor | land rgb | b-r | dlight (land brightness vs median of the 4 nearest winters)
| dcast (b-r vs the same) | seam land rgb | seam sea rgb (frame minus layer under it, levels) | stripes | holes %
"""

import io
import json
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from pmtiles.reader import MmapSource, Reader

sys.path.insert(0, "scripts")
import export_web_samples as e  # noqa: E402

Z = 12


def px(lon, lat, z=Z):
    n = 256 * 2**z
    s = math.sin(math.radians(lat))
    return (lon + 180) / 360 * n, (0.5 - math.log((1 + s) / (1 - s)) / (4 * math.pi)) * n


_readers = {}


def layer(path: Path, x0, y0, x1, y1):
    if path not in _readers:
        if not path.exists():
            return None
        _readers[path] = Reader(MmapSource(path.open("rb")))
    r = _readers[path]
    w, h = int(round(x1 - x0)), int(round(y1 - y0))
    out = np.zeros((h, w, 4), "uint8")
    for tx in range(int(x0 // 256), int(x1 // 256) + 1):
        for ty in range(int(y0 // 256), int(y1 // 256) + 1):
            d = r.get(Z, tx, ty)
            if not d:
                continue
            t = np.asarray(Image.open(io.BytesIO(d)).convert("RGBA"))
            ox, oy = int(round(tx * 256 - x0)), int(round(ty * 256 - y0))
            xa, ya = max(ox, 0), max(oy, 0)
            xb, yb = min(ox + 256, w), min(oy + 256, h)
            if xb > xa and yb > ya:
                out[ya:yb, xa:xb] = t[ya - oy : yb - oy, xa - ox : xb - ox]
    return out


def stripes(rgb, sea):
    """Bands on open sea along rows (Landsat 7 gaps run nearly along rows after the warp): brightness
    averaged 15 px along rows changes from row to row more than the same across columns. ~1 is clean."""
    from scipy import ndimage

    if sea.sum() < 4000:
        return float("nan")
    g = rgb.mean(-1) * sea
    m = sea.astype("float32")

    def avg(size):
        return ndimage.uniform_filter(g, size) / np.maximum(ndimage.uniform_filter(m, size), 1e-3)

    full = ndimage.uniform_filter(m, (15, 15)) > 0.99
    rows, cols = avg((1, 15)), avg((15, 1))
    dy = np.abs(rows[2:] - rows[:-2])[:, :][full[1:-1]]
    dx = np.abs(cols[:, 2:] - cols[:, :-2])[full[:, 1:-1]]
    if len(dy) < 1000 or len(dx) < 1000:
        return float("nan")
    return float(dy.mean() / max(dx.mean(), 0.05))


def main():
    samples, tiles, out = Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3]
    only = set(sys.argv[4:])
    looks = {r: {"r": r} for r in e.REGION_LOOKS}
    rows = []
    for p in e.STORY:
        if only and p not in only:
            continue
        man = json.loads((samples / p / "manifest.json").read_text())
        b = e.get_area(p).bbox
        reg = (e._region_look(b, looks) or {"r": None})["r"]
        l, t = px(b[0], b[3])
        r, bt = px(b[2], b[1])
        stats = {}
        for f in man["frames"]:
            y = f["year"]
            im = Image.open(samples / p / f"{y}.webp").convert("RGBA")
            a = np.asarray(im)
            holes = float((a[..., 3] < 128).mean() * 100)
            rgb = a[..., :3].astype("float32")
            ok = a[..., 3] >= 128
            land = ok & (rgb[..., 0] > 110)
            sea = ok & (rgb.max(-1) < 90) & (rgb[..., 2] >= rgb[..., 0])
            lm = np.median(rgb[land], 0) if land.sum() > 500 else np.full(3, np.nan)
            st = stripes(rgb, sea)
            seam_l = seam_s = np.full(3, np.nan)
            if reg:
                L = layer(tiles / f"{reg}_{y}.pmtiles", l, t, r, bt)
                if L is not None and (L[..., 3] > 200).mean() > 0.5:
                    small = np.asarray(im.resize((L.shape[1], L.shape[0]), Image.Resampling.BOX)).astype("float32")
                    both = (small[..., 3] > 200) & (L[..., 3] > 200)
                    fl = small[..., :3]
                    ll = L[..., :3].astype("float32")
                    la = both & (ll[..., 0] > 110)
                    se = both & (ll.max(-1) < 90) & (ll[..., 2] >= ll[..., 0])
                    if la.sum() > 300:
                        seam_l = np.median(fl[la] - ll[la], 0)
                    if se.sum() > 300:
                        seam_s = np.median(fl[se] - ll[se], 0)
            stats[y] = dict(sensor=str(f.get("metres", "-")), lm=lm, st=st, holes=holes, sl=seam_l, ss=seam_s)
        years = sorted(stats)
        for i, y in enumerate(years):
            s = stats[y]
            near = [stats[v]["lm"] for v in sorted(years, key=lambda v: abs(v - y))[1:5]]
            near = np.array([n for n in near if np.isfinite(n).all()])
            lm = s["lm"]
            if len(near) and np.isfinite(lm).all():
                ref = np.median(near, 0)
                dlight = float(lm.mean() - ref.mean())
                dcast = float((lm[2] - lm[0]) - (ref[2] - ref[0]))
            else:
                dlight = dcast = float("nan")
            rows.append(
                [p, reg, y, s["sensor"], *np.round(lm).tolist(), round(float(lm[2] - lm[0]), 1),
                 round(dlight, 1), round(dcast, 1), *np.round(s["sl"]).tolist(), *np.round(s["ss"]).tolist(),
                 round(s["st"], 2), round(s["holes"], 2)]
            )
        print(p, len(years), flush=True)
    head = "place region year m R G B b-r dlight dcast seamR seamG seamB seaR seaG seaB stripes holes"
    with open(out, "w") as fh:
        fh.write("\t".join(head.split()) + "\n")
        for row in rows:
            fh.write("\t".join(str(v) for v in row) + "\n")


if __name__ == "__main__":
    main()
