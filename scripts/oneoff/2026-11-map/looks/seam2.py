"""Frame minus layer with a symmetric mask (mean of both decides land/sea), so pixel disagreement does not bias.
    python seam2.py <samples> <tiles> place [years]"""
import sys, json
from pathlib import Path
import numpy as np
from PIL import Image
sys.path.insert(0, "/Users/iaksenov/Documents/projects/sandtocity/code/!Temp/looks"); sys.path.insert(0, "scripts")
import audit as A
import export_web_samples as e
S, T, p = Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3]
reg = (e._region_look(e.get_area(p).bbox, {r: {"r": r} for r in e.REGION_LOOKS}) or {"r": None})["r"]
b = e.get_area(p).bbox; l, t = A.px(b[0], b[3]); r, bt = A.px(b[2], b[1])
man = json.loads((S / p / "manifest.json").read_text())
ys = [int(y) for y in sys.argv[4:]] or [f["year"] for f in man["frames"]]
for y in ys:
    L = A.layer(T / f"{reg}_{y}.pmtiles", l, t, r, bt)
    im = Image.open(S / p / f"{y}.webp").convert("RGBA")
    f = np.asarray(im.resize((L.shape[1], L.shape[0]), Image.Resampling.BOX)).astype("float32")
    ll = L.astype("float32"); both = (f[..., 3] > 200) & (ll[..., 3] > 200)
    m = (f[..., :3] + ll[..., :3]) / 2
    land = both & (m[..., 0] > 110); sea = both & (m.max(-1) < 90)
    d = lambda k: np.round(np.median(f[k][:, :3] - ll[k][:, :3], 0)).astype(int).tolist() if k.sum() > 300 else None
    print(y, "land", d(land), "sea", d(sea), flush=True)
