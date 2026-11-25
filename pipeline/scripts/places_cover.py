"""The cover of Places: round cut-outs of the country, and the map they were cut from.

    uv run python scripts/places_cover.py                 # every circle, the map, the layout
    uv run python scripts/places_cover.py --only palm,yas # a few circles again
    uv run python scripts/places_cover.py --layout        # only the JSON (no download)

Writes apps/web/public/samples/places-cover/*.webp (not in git; upload with scripts/media.sh r2) and
apps/web/src/lib/places-cover.json (tracked).

A yearly frame is a median of many scenes, a little soft. A circle is one clear scene instead:
- Sentinel-2, 10 m, for anything two kilometres wide or more;
- Satellogic EarthView, 1 m, CC BY 4.0, taken in 2022, for a tower, a roof, a tank farm;
- the map under them is one clear morning of NASA Terra / MODIS, 250 m.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import os
import re
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
import rasterio
import requests
from PIL import Image, ImageFilter
from rasterio.io import MemoryFile
from rasterio.warp import transform
from rasterio.windows import from_bounds

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "apps/web/public/samples/places-cover"
JSON = ROOT / "apps/web/src/lib/places-cover.json"
CACHE = ROOT / "data/places_cover"

STAC = "https://earth-search.aws.element84.com/v1/collections/sentinel-2-c1-l2a/items"
EARTHVIEW = "https://satellogic-earthview.s3.us-west-2.amazonaws.com/"
GIBS = "https://wvs.earthdata.nasa.gov/api/v1/snapshot"

MAP_DATE = "2026-02-19"
MAP_LAYER = "MODIS_Terra_CorrectedReflectance_TrueColor"
# west, south, east, north. A desktop shows all of it, a phone the middle (PHONE).
MAP_BOX = (50.2, 22.52, 57.6, 26.17)
PHONE_LON = (50.95, 56.75)

# The point, the radius in km, where the pixels come from (s2: scenes laid in order; ev: an EarthView
# pass and any tile of its 384 m grid), the place page it opens, and the size of its circle.
CUTS: list[dict] = [
    dict(
        id="palm",
        at=(55.1365, 25.1175),
        km=3.25,
        s2=["S2B_T40RCN_20250318T070116_L2A"],
        place="marina_palm",
        size=1.3,
    ),
    dict(
        id="world",
        at=(55.167, 25.222),
        km=4.6,
        s2=["S2B_T40RCN_20250318T070116_L2A"],
        place="jumeirah_world",
        size=1.0,
    ),
    dict(
        id="burj",
        at=(55.2742, 25.1962),
        km=0.8,
        ev=("20220910_094832_SN31", 325995, 2787727),
        place="downtown",
        size=0.95,
    ),
    dict(
        id="solar",
        at=(55.433, 24.535),
        km=3.4,
        s2=["S2B_T40RCN_20250318T070116_L2A"],
        place="noor_solar",
        size=0.85,
    ),
    dict(
        id="hatta",
        at=(56.117, 24.783),
        km=2.2,
        s2=["S2A_T40RDN_20250112T065236_L2A"],
        place="hatta",
        size=0.72,
    ),
    dict(
        id="abudhabi",
        at=(54.355, 24.475),
        km=4.2,
        s2=["S2A_T39RZH_20250318T071214_L2A"],
        place="abu_dhabi_corniche",
        size=1.0,
    ),
    dict(
        id="jubail",
        at=(54.485, 24.525),
        km=4.6,
        s2=["S2A_T39RZH_20250318T071214_L2A"],
        place="jubail",
        size=1.05,
    ),
    dict(
        id="yas",
        at=(54.6072, 24.4835),
        km=0.8,
        ev=("20221119_095455_SN29", 257652, 2709939),
        place="yas_island",
        size=0.85,
    ),
    dict(
        id="port",
        at=(54.672, 24.818),
        km=4.6,
        s2=["S2A_T39RZH_20250318T071214_L2A"],
        place="khalifa_port",
        size=0.95,
    ),
    dict(
        id="butinah",
        at=(53.06, 24.62),
        km=8,
        s2=["S2A_T39RYH_20250318T071214_L2A"],
        place="bu_tinah",
        size=1.25,
    ),
    dict(
        id="sirbaniyas",
        at=(52.6, 24.318),
        km=6.7,
        s2=["S2B_T39RXH_20260316T070840_L2A", "S2B_T39QXG_20260316T070840_L2A"],
        place="sir_bani_yas",
        size=1.0,
    ),
    dict(
        id="barakah",
        at=(52.238, 23.968),
        km=2.6,
        s2=["S2C_T39QXG_20251101T071049_L2A"],
        place="barakah",
        size=0.75,
    ),
    dict(
        id="refinery",
        at=(52.7205, 24.1145),
        km=0.95,
        ev=("20220709_105430_SN21", 674763, 2668157),
        place="ruwais",
        size=0.72,
    ),
    dict(
        id="liwa",
        at=(53.765, 23.125),
        km=4,
        s2=["S2A_T39QYF_20260112T070325_L2A"],
        place="liwa",
        size=0.9,
    ),
    dict(
        id="dunes",
        at=(55.02, 22.73),
        km=7,
        s2=["S2B_T40QBL_20251113T065756_L2A"],
        place="umm_al_zumul",
        size=1.25,
    ),
    dict(
        id="hafeet",
        at=(55.775, 24.06),
        km=5.5,
        s2=["S2A_T40QCM_20251210T065318_L2A"],
        place="jebel_hafeet",
        size=1.05,
    ),
    dict(
        id="faya",
        at=(55.82, 25.095),
        km=4,
        s2=["S2B_T40RCN_20250318T070116_L2A"],
        place="jebel_faya",
        size=1.05,
    ),
    dict(
        id="wheat",
        at=(55.911, 25.089),
        km=2.3,
        s2=["S2B_T40RCN_20260221T065922_L2A"],
        place="mleiha",
        size=0.78,
    ),
    dict(
        id="uaq",
        at=(55.61, 25.575),
        km=4.8,
        s2=["S2C_T40RCP_20250412T070136_L2A"],
        place="uaq_creek",
        size=1.2,
    ),
    dict(
        id="zorah",
        at=(55.4905, 25.4335),
        km=1.5,
        s2=["S2C_T40RCP_20250412T070136_L2A"],
        place="al_zorah",
        size=0.55,
    ),
    dict(
        id="marjan",
        at=(55.744, 25.676),
        km=2.6,
        s2=["S2C_T40RCP_20250412T070136_L2A"],
        place="rak_marjan",
        size=0.85,
    ),
    dict(
        id="jais",
        at=(56.16, 25.95),
        km=5,
        s2=["S2A_T40RDP_20250112T065236_L2A"],
        place="jebel_jais",
        size=1.05,
    ),
    dict(
        id="tanks",
        at=(56.3535, 25.1865),
        km=0.75,
        ev=("20221207_092812_SN30", 434869, 2785592),
        place="fujairah_port",
        size=0.8,
    ),
]

# The two arrangements, picked by eye: a desktop, a phone.
SEEDS = (11, 12)

os.environ.update(
    AWS_NO_SIGN_REQUEST="YES", GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", GDAL_HTTP_MAX_RETRY="3"
)
HTTP = requests.Session()


def sentinel(cut: dict) -> np.ndarray:
    """Red, green, blue reflectance in a square round the point, 10 m a pixel."""
    lng, lat = cut["at"]
    half = cut["km"] * 1000
    n = round(2 * half / 10)
    out = np.zeros((n, n, 3), "f4")
    for item_id in cut["s2"]:
        r = HTTP.get(f"{STAC}/{item_id}", timeout=60)
        r.raise_for_status()
        assets = r.json()["assets"]
        bands = []
        for band in ("red", "green", "blue"):
            meta = assets[band].get("raster:bands", [{}])[0]
            with rasterio.open(assets[band]["href"]) as ds:
                (x,), (y,) = transform("EPSG:4326", ds.crs, [lng], [lat])
                win = from_bounds(x - half, y - half, x + half, y + half, ds.transform)
                a = ds.read(1, window=win, boundless=True, fill_value=0, out_shape=(n, n))
            bands.append(
                np.where(
                    a > 0, np.maximum(a * meta.get("scale", 1e-4) + meta.get("offset", 0), 1e-4), 0
                )
            )
        scene = np.stack(bands, -1)
        hole = out.max(-1) <= 0
        out[hole] = scene[hole]
    return out


def earthview(cut: dict) -> np.ndarray:
    """The same at 1 m: the 384 m tiles of one pass, laid edge to edge (reflectance above the air)."""
    lng, lat = cut["at"]
    half = cut["km"] * 1000
    shot, gx, gy = cut["ev"]
    day = f"{shot[:4]}-{shot[4:6]}-{shot[6:8]}"
    zone = "39" if lng < 54 else "40"
    (x,), (y,) = transform("EPSG:4326", f"EPSG:326{zone}", [lng], [lat])
    n = round(2 * half)
    out = np.zeros((n, n, 3), "f4")
    reach = math.ceil(half / 384) + 2
    cx, cy = gx + round((x - gx) / 384) * 384, gy + round((y - gy) / 384) * 384
    tiles = [
        (cx + i * 384, cy + j * 384)
        for i in range(-reach, reach + 1)
        for j in range(-reach, reach + 1)
    ]

    def fetch(tile: tuple[int, int]):
        prefix = f"data/tif/zone={zone}N/region={tile[0]}_{tile[1]}/date={day}/"
        listing = HTTP.get(EARTHVIEW, params={"list-type": "2", "prefix": prefix}, timeout=60).text
        for key in re.findall(r"<Key>([^<]+_TOA\.tif)</Key>", listing):
            if key.rsplit("/", 1)[1].startswith(shot):
                with MemoryFile(HTTP.get(EARTHVIEW + key, timeout=90).content) as m, m.open() as ds:
                    return ds.read([1, 2, 3]).astype("f4") / 1e4, ds.transform
        return None

    with ThreadPoolExecutor(8) as ex:
        got = [t for t in ex.map(fetch, tiles) if t]
    for a, t in got:
        x0, y0 = round(t.c - (x - half)), round((y + half) - t.f)
        h, w = a.shape[1:]
        xs, ys, xe, ye = max(0, x0), max(0, y0), min(n, x0 + w), min(n, y0 + h)
        if xs < xe and ys < ye:
            out[ys:ye, xs:xe] = np.moveaxis(a[:, ys - y0 : ye - y0, xs - x0 : xe - x0], 0, -1)
    return out


def tone(a: np.ndarray, per_band_haze: bool) -> np.ndarray:
    """One look for every circle: haze off, one range for the three bands, the water lifted."""
    lit = a.max(-1) > 0.0005
    low = np.array([np.percentile(a[..., k][lit], 0.4) for k in range(3)])
    b = np.clip(a - (low * 0.9 if per_band_haze else max(low.min(), 0) * 0.8), 0, None)
    x = np.clip(b / np.percentile(b.max(-1)[lit], 99.4), 0, 1) ** (0.56 if per_band_haze else 0.64)
    x = np.clip((x - 0.05) / 0.95, 0, 1)
    x = 0.55 * x + 0.45 * x * x * (3 - 2 * x)
    grey = (x @ np.array([0.3, 0.59, 0.11], "f4"))[..., None]
    return np.clip(grey + (x - grey) * (1.2 if per_band_haze else 1.1), 0, 1)


def save(im: Image.Image, name: str, quality: int) -> str:
    path = OUT / name
    im.save(path, quality=quality, method=6)
    return hashlib.sha256(path.read_bytes()).hexdigest()[:8]


def circle(cut: dict) -> tuple[str, str]:
    """Draws the square the page rounds off, for a desktop (640) and a phone (320): its hash and mean colour."""
    source = repr((cut["at"], cut["km"], cut.get("s2"), cut.get("ev")))
    cache = CACHE / f"{cut['id']}_{hashlib.sha256(source.encode()).hexdigest()[:8]}.npy"
    if cache.exists():
        a = np.load(cache).astype("f4")
    else:
        a = earthview(cut) if "ev" in cut else sentinel(cut)
        yy, xx = np.mgrid[-1 : 1 : a.shape[0] * 1j, -1 : 1 : a.shape[1] * 1j]
        hole = float((a.max(-1) <= 0)[(xx * xx + yy * yy) < 1].mean())
        if hole > 0.003:
            raise SystemExit(f"{cut['id']}: {hole:.1%} of the circle has no data")
        np.save(cache, a.astype("f4"))
    im = Image.fromarray((tone(a, "ev" in cut) * 255).astype("u1"))
    big = im.resize((640, 640), Image.LANCZOS).filter(ImageFilter.UnsharpMask(0.8, 60, 2))
    small = im.resize((320, 320), Image.LANCZOS).filter(ImageFilter.UnsharpMask(0.6, 50, 2))
    v = save(big, f"{cut['id']}.webp", 82)
    save(small, f"{cut['id']}-s.webp", 80)
    tint = "#{:02x}{:02x}{:02x}".format(*im.resize((1, 1), Image.BOX).getpixel((0, 0)))
    print(f"{cut['id']:12} {a.shape[0]:5} px", flush=True)
    return v, tint


def country() -> str:
    """The map: one morning of MODIS, with the haze of a 250 m picture taken off."""
    w, s, e, n = MAP_BOX
    width = 2880
    height = round(width * (n - s) / ((e - w) * math.cos(math.radians((n + s) / 2))))
    cache = CACHE / f"map_{MAP_DATE}_{width}x{height}.jpg"
    if not cache.exists():
        r = HTTP.get(
            GIBS,
            params=dict(
                REQUEST="GetSnapshot", TIME=MAP_DATE, BBOX=f"{s},{w},{n},{e}", CRS="EPSG:4326",
                LAYERS=MAP_LAYER, FORMAT="image/jpeg", WIDTH=width, HEIGHT=height,
            ),
            timeout=300,
        )  # fmt: skip
        r.raise_for_status()
        cache.write_bytes(r.content)
    x = np.asarray(Image.open(cache).convert("RGB")).astype("f4") / 255
    low = np.array([np.percentile(x[..., k], 0.5) for k in range(3)])
    x = np.clip((x - low * 0.7) / (np.percentile(x, 99.98) - low.mean() * 0.7), 0, 1)
    # Deep water stays a blue, not a black; the sand keeps its greys.
    x = 0.8 * x + 0.2 * x * x * (3 - 2 * x)
    x = x + np.array([0.012, 0.03, 0.06], "f4") * (1 - x) ** 4
    grey = (x @ np.array([0.3, 0.59, 0.11], "f4"))[..., None]
    x = np.clip(grey + (x - grey) * 1.06, 0, 1) ** 1.1
    im = Image.fromarray((x * 255).astype("u1"))
    v = save(im.filter(ImageFilter.UnsharpMask(1.6, 70, 2)), "map.webp", 80)
    save(
        im.resize((1440, round(1440 * height / width)), Image.LANCZOS).filter(
            ImageFilter.UnsharpMask(0.8, 60, 2)
        ),
        "map-s.webp",
        78,
    )
    return v


def layout(
    base: float, half_w: float, half_h: float, gap: float, columns: int, seed: int
) -> tuple[list[dict], float]:
    """
    Scatters the circles over a box, in units of the cover's width (100). They start in
    columns from west to east, each with its north up, so the field fills evenly and a circle still
    lies roughly over its hole. Every pair keeps a gap of its own,
    some nothing, some wide, so the paper between them is uneven, as if they were thrown on a table.
    """
    rng = np.random.default_rng(seed)
    n = len(CUTS)
    # The sizes drawn further apart than the list gives them: large ones lead, small ones fill.
    r = np.array([c["size"] ** 1.25 for c in CUTS]) * base
    at = np.array([c["at"] for c in CUTS])
    box = np.array([half_w, half_h])
    start = np.zeros((n, 2))
    west_to_east = np.argsort(at[:, 0])
    for k, column in enumerate(np.array_split(west_to_east, columns)):
        column = column[np.argsort(-at[column, 1])]
        x = (k + 0.5) / columns * 2 - 1
        # Outer columns are shorter: the field is round at its ends.
        tall = math.sqrt(1 - (x * 0.72) ** 2)
        start[column, 0] = x * half_w * 0.95
        start[column, 1] = ((np.arange(len(column)) + 0.5) / len(column) * 2 - 1) * half_h * tall
    # Thrown by hand: nobody's column shows.
    pos = start + rng.normal(0, 1, start.shape) * np.array([half_w / columns * 0.55, half_h * 0.16])
    home = pos.copy()
    gaps = rng.beta(1.4, 1.6, (n, n)) * gap * 2
    gaps = (gaps + gaps.T) / 2
    for _ in range(4000):
        pos += (home - pos) * 0.003
        d = pos[:, None] - pos[None]
        dist = np.hypot(d[..., 0], d[..., 1]) + np.eye(n) * 1e9
        short = np.clip(r[:, None] + r[None] + gaps - dist, 0, None)
        pos += (d / dist[..., None] * short[..., None] * 0.25).sum(1)
        # Inside the box, its corners cut off.
        edge = box - r[:, None]
        pos = np.clip(pos, -edge, edge)
        out = np.hypot(*(pos / (edge * 1.2)).T)
        pos = np.where(out[:, None] > 1, pos - pos * (1 - 1 / out)[:, None] * 0.3, pos)
    lo, hi = (pos - r[:, None]).min(0), (pos + r[:, None]).max(0)
    pos = pos - np.array([(lo[0] + hi[0]) / 2, lo[1]])
    out = [
        dict(x=round(50 + float(p[0]), 2), y=round(float(p[1]), 2), r=round(float(q), 2))
        for p, q in zip(pos, r, strict=True)
    ]
    return out, round(float(hi[1] - lo[1]), 2)


def taken(cut: dict) -> str:
    raw = cut["ev"][0][:8] if "ev" in cut else cut["s2"][0].split("_")[2][:8]
    return f"{raw[:4]}-{raw[4:6]}-{raw[6:8]}"


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", default="")
    ap.add_argument("--layout", action="store_true")
    args = ap.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    CACHE.mkdir(parents=True, exist_ok=True)
    old = json.loads(JSON.read_text()) if JSON.exists() else {"cuts": [], "map": {}}
    vs = {c["id"]: (c["v"], c["tint"]) for c in old["cuts"]}
    only = {i for i in args.only.split(",") if i}
    todo = [] if args.layout else [c for c in CUTS if not only or c["id"] in only]
    with ThreadPoolExecutor(3) as ex:
        vs |= dict(zip([c["id"] for c in todo], ex.map(circle, todo), strict=True))
    map_v = old["map"].get("v", "") if args.layout or only else country()

    desk, desk_h = layout(4.7, 46, 19, 1.2, 7, SEEDS[0])
    phone, phone_h = layout(7.1, 47, 37, 1.7, 5, SEEDS[1])
    w, s, e, n = MAP_BOX
    data = {
        "map": {
            "v": map_v,
            "date": MAP_DATE,
            "ratio": round(2880 / round(2880 * (n - s) / ((e - w) * math.cos(math.radians((n + s) / 2)))), 4),
            # The part of the width a phone shows, in percent of the map.
            "phone": [round((v - w) / (e - w) * 100, 2) for v in PHONE_LON],
        },
        "height": {"desk": desk_h, "phone": phone_h},
        "cuts": [
            {
                "id": c["id"], "lng": c["at"][0], "lat": c["at"][1], "km": c["km"], "date": taken(c),
                "metres": 1 if "ev" in c else 10, "place": c["place"], "v": vs[c["id"]][0], "tint": vs[c["id"]][1],
                "map": [round((c["at"][0] - w) / (e - w) * 100, 3), round((n - c["at"][1]) / (n - s) * 100, 3)],
                "desk": [d["x"], d["y"], d["r"]], "phone": [p["x"], p["y"], p["r"]],
            }
            for c, d, p in zip(CUTS, desk, phone, strict=True)
        ],
    }  # fmt: skip
    JSON.write_text(json.dumps(data, indent=1) + "\n")
    print(f"{len(CUTS)} circles, collage {desk_h} / {phone_h} of the width")


if __name__ == "__main__":
    main()
