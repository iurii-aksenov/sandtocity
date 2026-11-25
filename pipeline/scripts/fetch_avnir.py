"""ALOS AVNIR-2 (10 m colour, 2006-2011) over the places: ortho-rectified scenes from ASF.

    uv run python scripts/fetch_avnir.py list           # what would be downloaded
    uv run python scripts/fetch_avnir.py [place ...]    # download, cut to the places, drop the zips

Writes data/<place>/avnir/<date>_<scene>.tif (red, green, blue digital numbers, 10 m UTM), up to
SCENES dates per winter. scripts/build_avnir.py makes the winters' cloud-free layer from them.

Needs a free NASA Earthdata login in ~/.netrc (machine urs.earthdata.nasa.gov); curl reads it, this
script never does. Data: JAXA, free to use with the source named
(https://www.gportal.jaxa.jp/gpr/index/eula); credit "AVNIR-2 data is from Japan Aerospace
Exploration Agency".
"""

from __future__ import annotations

import json
import subprocess
import sys
import tempfile
import urllib.request
import zipfile
from concurrent.futures import ThreadPoolExecutor
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import numpy as np  # noqa: E402
import rasterio  # noqa: E402
from export_web_samples import STORY  # noqa: E402
from rasterio.windows import Window, from_bounds  # noqa: E402

from sandtocity.config import Settings, get_area  # noqa: E402

CMR = (
    "https://cmr.earthdata.nasa.gov/search/granules.json?short_name=ALOS_AVNIR_OBS_ORI"
    "&bounding_box=51.5,22.6,56.45,26.15&page_size=2000"
)
WINTERS = range(2007, 2012)
SCENES = 6  # dates per place and winter, the nearest to mid-January
MAX_DAYS = 150  # further from the winter than this the city has moved on
MARGIN = 300  # m around a place: shifts and blurs need neighbours


def granules() -> list[dict]:
    with urllib.request.urlopen(CMR, timeout=120) as r:  # noqa: S310 - fixed https host
        entries = json.load(r)["feed"]["entry"]
    out = []
    for e in entries:
        c = list(map(float, e["polygons"][0][0].split()))
        url = next(x["href"] for x in e["links"] if x["href"].endswith(".zip"))
        out.append(
            {"day": date.fromisoformat(e["time_start"][:10]), "url": url, "mb": float(e["granule_size"]),
             "id": e["title"], "ring": list(zip(c[1::2], c[0::2], strict=True))}
        )  # fmt: skip
    return out


def _share(ring, bbox) -> float:
    """Share of the box inside the footprint, on a 12 x 12 grid."""
    xs = np.linspace(bbox[0], bbox[2], 12)
    ys = np.linspace(bbox[1], bbox[3], 12)
    X, Y = np.meshgrid(xs, ys)
    inside = np.zeros(X.shape, bool)
    for (x1, y1), (x2, y2) in zip(ring, ring[1:], strict=False):
        if y1 == y2:
            continue
        cross = ((y1 > Y) != (y2 > Y)) & (X < (x2 - x1) * (Y - y1) / (y2 - y1) + x1)
        inside ^= cross
    return float(inside.mean())


def plan(names: list[str]) -> dict[str, dict]:
    """scene id → granule with the places it serves."""
    todo: dict[str, dict] = {}
    all_g = granules()
    for name in names:
        bbox = get_area(name).bbox
        mine = [(g, s) for g in all_g if (s := _share(g["ring"], bbox)) > 0.1]
        for y in WINTERS:
            mid = date(y, 1, 15)
            near = sorted(mine, key=lambda p: abs((p[0]["day"] - mid).days))
            got = 0.0
            for g, share in near:
                if abs((g["day"] - mid).days) > MAX_DAYS or got >= SCENES:
                    break
                got += share
                todo.setdefault(g["id"], {**g, "places": set()})["places"].add(name)
    return todo


def _target(settings: Settings, name: str, g: dict) -> Path:
    return settings.data_dir / name / "avnir" / f"{g['day']:%Y%m%d}_{g['id']}.tif"


def _cut(folder: Path, g: dict, settings: Settings) -> int:
    files = {b: next(folder.glob(f"IMG-0{b}-*.tif")) for b in (1, 2, 3)}
    done = 0
    for name in g["places"]:
        target = _target(settings, name, g)
        with rasterio.open(files[3]) as s:
            from rasterio.warp import transform_bounds

            b = transform_bounds("EPSG:4326", s.crs, *get_area(name).bbox)
            w = from_bounds(b[0] - MARGIN, b[1] - MARGIN, b[2] + MARGIN, b[3] + MARGIN, s.transform)
            w = w.round_offsets().round_lengths().intersection(Window(0, 0, s.width, s.height))
            prof = {
                "driver": "GTiff", "dtype": "uint8", "count": 3, "compress": "deflate", "nodata": 0,
                "width": int(w.width), "height": int(w.height), "crs": s.crs,
                "transform": s.window_transform(w),
            }  # fmt: skip
        bands = []
        for b in (3, 2, 1):
            with rasterio.open(files[b]) as s:
                bands.append(s.read(1, window=w))
        target.parent.mkdir(parents=True, exist_ok=True)
        tmp = target.with_suffix(".part")
        with rasterio.open(tmp, "w", **prof) as d:
            d.write(np.stack(bands))
            d.descriptions = ("red", "green", "blue")
        tmp.replace(target)
        done += 1
    return done


def get(g: dict, settings: Settings) -> str:
    g["places"] = {n for n in g["places"] if not _target(settings, n, g).exists()}
    if not g["places"]:
        return "there"
    with tempfile.TemporaryDirectory(dir=settings.data_dir) as tmp:
        z = Path(tmp) / "scene.zip"
        jar = Path(tmp) / "jar"
        # A fixed argument list: the URL comes from CMR, the login from ~/.netrc through curl itself.
        r = subprocess.run(  # noqa: S603
            ["/usr/bin/curl", "-fsSL", "-n", "-b", jar, "-c", jar, "--retry", "3", "-o", z, g["url"]],
            capture_output=True, text=True,
        )  # fmt: skip
        if r.returncode:
            return f"failed: {r.stderr.strip()[-120:]}"
        try:
            with zipfile.ZipFile(z) as f:
                names = [n for n in f.namelist() if n.startswith("IMG-0") and n[5] in "123" and "/" not in n]  # fmt: skip
                f.extractall(tmp, names)
            return f"{_cut(Path(tmp), g, settings)} places"
        except (zipfile.BadZipFile, rasterio.RasterioIOError, StopIteration, ValueError) as e:
            return f"failed: {type(e).__name__} {str(e)[:100]}"


def main() -> None:
    args = sys.argv[1:]
    listing = args[:1] == ["list"]
    settings = Settings.from_env()
    todo = plan([a for a in args if a != "list"] or STORY)
    print(len(todo), "scenes", round(sum(g["mb"] for g in todo.values()) / 1000, 1), "GB")
    if listing:
        return
    with ThreadPoolExecutor(3) as pool:
        for g, r in zip(todo.values(), pool.map(lambda g: get(g, settings), todo.values()), strict=True):  # fmt: skip
            print(g["day"], g["id"], r, flush=True)


if __name__ == "__main__":
    main()
