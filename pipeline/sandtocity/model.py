"""Built-up classifier (LightGBM), predictions, metrics, previews, built year.

Two models, because the eras have different sensors:
  * landsat – 30 m, 1985–today. Labels: WSF Evolution (≤2015), WorldCover (≥2019), manual points.
  * s2      – 10 m, 2017–today, Sentinel-2 + Sentinel-1. Labels: WorldCover 2021, manual points.

Evaluation uses a *spatial* hold-out (random 25 % of 32×32-pixel blocks), otherwise neighbouring
pixels leak between train and test and the scores look far better than reality.
The go/no-go number is `sand_fp`: share of bare, non-water, non-built test pixels that the model
calls built. That is exactly the "sand looks like concrete" failure.
"""

from __future__ import annotations

import json
import logging
import re
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

from . import rasterops as ro
from .config import REPO_DIR, Area, Settings
from .io import Grid, band, read_raster, write_cog
from .reference import WORLDCOVER_BUILT, wsf_built_in

log = logging.getLogger(__name__)

BLOCK = 32
TEST_SHARE = 0.25
MAX_PER_CLASS = 15000
THRESHOLD = 0.5
PROB_NODATA = 255

MANUAL_POINTS = REPO_DIR / "labels" / "manual_points.geojson"


# ── Features ──────────────────────────────────────────────────────────────────


def landsat_features(data: np.ndarray, names: list[str]) -> tuple[np.ndarray, list[str]]:
    b = {n: band(data, names, n) for n in names}
    lwir = b["lwir_k"]
    with np.errstate(invalid="ignore"):
        lwir_anom = lwir - np.nanmedian(lwir)  # season-independent: hotter/colder than the scene
    bsi = ro._nd(b["swir16"] + b["red"], b["nir08"] + b["blue"])
    feats = [
        *(b[n] for n in ro.LANDSAT_BANDS),
        ro.ndvi(b["nir08"], b["red"]),
        ro.ndbi(b["swir16"], b["nir08"]),
        ro.mndwi(b["green"], b["swir16"]),
        bsi,
        lwir_anom,
    ]
    return np.stack(feats).astype("float32"), [
        *ro.LANDSAT_BANDS,
        "ndvi",
        "ndbi",
        "mndwi",
        "bsi",
        "lwir_anom",
    ]


def s2_features(
    s2: np.ndarray, s2_names: list[str], s1: np.ndarray | None, s1_names: list[str] | None
) -> tuple[np.ndarray, list[str]]:
    b = {n: band(s2, s2_names, n) for n in s2_names}
    feats = [b[n] for n in s2_names]
    names = list(s2_names)
    feats += [
        ro.ndvi(b["nir"], b["red"]),
        ro.ndbi(b["swir16"], b["nir"]),
        ro.mndwi(b["green"], b["swir16"]),
        ro._nd(b["swir16"] + b["red"], b["nir"] + b["blue"]),
    ]
    names += ["ndvi", "ndbi", "mndwi", "bsi"]
    if s1 is not None and s1_names is not None:
        vv, vh = band(s1, s1_names, "vv_db"), band(s1, s1_names, "vh_db")
        feats += [vv, vh, vv - vh]
        names += ["vv_db", "vh_db", "vv_minus_vh"]
    return np.stack(feats).astype("float32"), names


def bare_land(feats: np.ndarray, names: list[str]) -> np.ndarray:
    """Sand / bare soil proxy: almost no vegetation, not water."""
    return (feats[names.index("ndvi")] < 0.15) & (feats[names.index("mndwi")] < 0)


# ── Labels ────────────────────────────────────────────────────────────────────


def manual_labels(grid: Grid, year: int, sensor: str, tolerance: int = 2) -> np.ndarray:
    """Rasterise labels/manual_points.geojson → float32 grid (1 built, 0 not, NaN unknown).

    A point is used for a composite if its `year` is within `tolerance` years and its
    `sensor` is "any" or matches.
    """
    out = np.full((grid.height, grid.width), np.nan, dtype="float32")
    if not MANUAL_POINTS.exists():
        return out
    from pyproj import Transformer

    fc = json.loads(MANUAL_POINTS.read_text())
    tr = Transformer.from_crs("EPSG:4326", grid.crs, always_xy=True)
    inv = ~grid.transform
    for f in fc.get("features", []):
        p = f.get("properties") or {}
        if p.get("label") not in (0, 1):
            continue
        if p.get("sensor", "any") not in ("any", sensor):
            continue
        if abs(int(p.get("year", 2025)) - year) > tolerance:
            continue
        lon, lat = f["geometry"]["coordinates"][:2]
        x, y = tr.transform(lon, lat)
        col, row = (int(v) for v in inv @ (x, y))
        if 0 <= row < grid.height and 0 <= col < grid.width:
            out[row, col] = float(p["label"])
    return out


def merge_labels(reference: np.ndarray | None, manual: np.ndarray) -> np.ndarray:
    lab = (
        np.full(manual.shape, np.nan, dtype="float32")
        if reference is None
        else reference.astype("float32")
    )
    has = np.isfinite(manual)
    lab[has] = manual[has]
    return lab


# ── Sampling / training ───────────────────────────────────────────────────────


def block_split(shape: tuple[int, int], rng: np.random.Generator) -> np.ndarray:
    """Bool (y, x): True = test pixel. Whole BLOCK×BLOCK blocks go to test together."""
    ny, nx = -(-shape[0] // BLOCK), -(-shape[1] // BLOCK)
    test_blocks = rng.random((ny, nx)) < TEST_SHARE
    return np.kron(test_blocks, np.ones((BLOCK, BLOCK), dtype=bool))[: shape[0], : shape[1]]


@dataclass
class Sample:
    X: np.ndarray
    y: np.ndarray
    bare: np.ndarray


def sample(
    feats: np.ndarray, labels: np.ndarray, mask: np.ndarray, bare: np.ndarray, rng: np.random.Generator,
    manual: np.ndarray | None = None,
) -> Sample:  # fmt: skip
    ok = mask & np.isfinite(labels) & np.all(np.isfinite(feats), axis=0)
    idx_parts = []
    for cls in (0, 1):
        idx = np.flatnonzero(ok & (labels == cls))
        if len(idx) > MAX_PER_CLASS:
            idx = rng.choice(idx, MAX_PER_CLASS, replace=False)
        idx_parts.append(idx)
    if manual is not None:  # always keep every hand-labelled pixel
        idx_parts.append(np.flatnonzero(ok & np.isfinite(manual)))
    idx = np.unique(np.concatenate(idx_parts))
    flat = feats.reshape(feats.shape[0], -1)
    return Sample(flat[:, idx].T, labels.ravel()[idx].astype("int8"), bare.ravel()[idx])


def concat(samples: list[Sample]) -> Sample:
    return Sample(
        np.concatenate([s.X for s in samples]),
        np.concatenate([s.y for s in samples]),
        np.concatenate([s.bare for s in samples]),
    )


def train_model(train: Sample, seed: int = 0):
    import lightgbm as lgb

    if len(np.unique(train.y)) < 2:
        raise SystemExit("training labels contain a single class; check reference layers")
    model = lgb.LGBMClassifier(
        n_estimators=400, learning_rate=0.05, num_leaves=31, subsample=0.8, subsample_freq=1,
        colsample_bytree=0.8, class_weight="balanced", random_state=seed, verbose=-1,
    )  # fmt: skip
    model.fit(train.X, train.y)
    return model


def metrics(y_true: np.ndarray, y_prob: np.ndarray, bare: np.ndarray) -> dict:
    pred = y_prob >= THRESHOLD
    t = y_true.astype(bool)
    tp, fp = int(np.sum(pred & t)), int(np.sum(pred & ~t))
    fn, tn = int(np.sum(~pred & t)), int(np.sum(~pred & ~t))
    prec = tp / (tp + fp) if tp + fp else 0.0
    rec = tp / (tp + fn) if tp + fn else 0.0
    sand = bare & ~t
    return {
        "n": int(len(t)),
        "accuracy": round((tp + tn) / max(len(t), 1), 4),
        "precision": round(prec, 4),
        "recall": round(rec, 4),
        "f1": round(2 * prec * rec / (prec + rec), 4) if prec + rec else 0.0,
        "iou": round(tp / (tp + fp + fn), 4) if tp + fp + fn else 0.0,
        "sand_fp": round(float(np.mean(pred[sand])), 4) if sand.any() else None,
        "sand_n": int(sand.sum()),
    }


def predict(model, feats: np.ndarray) -> np.ndarray:
    flat = feats.reshape(feats.shape[0], -1).T
    ok = np.all(np.isfinite(flat), axis=1)
    prob = np.full(flat.shape[0], np.nan, dtype="float32")
    if ok.any():
        prob[ok] = model.predict_proba(flat[ok])[:, 1]
    return prob.reshape(feats.shape[1:])


def prob_to_uint8(prob: np.ndarray) -> np.ndarray:
    out = np.full(prob.shape, PROB_NODATA, dtype="uint8")
    ok = np.isfinite(prob)
    out[ok] = np.round(prob[ok] * 100).astype("uint8")
    return out


# ── Previews ──────────────────────────────────────────────────────────────────


def _gray_to_red(prob: np.ndarray) -> np.ndarray:
    p = np.nan_to_num(prob, nan=0.0)
    rgb = np.stack([60 + 195 * p, 60 * (1 - p), 60 * (1 - p)], axis=-1)
    rgb[~np.isfinite(prob)] = 0
    return rgb.astype("uint8")


def _mask_img(mask: np.ndarray | None, like: np.ndarray) -> np.ndarray:
    if mask is None:
        return np.zeros((*like.shape, 3), dtype="uint8")
    m = np.nan_to_num(mask.astype("float32"), nan=0.0) > 0.5
    return np.where(m[..., None], np.array([255, 200, 0], "uint8"), np.array([40, 40, 40], "uint8"))


def preview(path: Path, panels: list[tuple[str, np.ndarray]], scale: int = 2) -> Path:
    imgs = []
    for title, arr in panels:
        im = Image.fromarray(arr).resize(
            (arr.shape[1] * scale, arr.shape[0] * scale), Image.NEAREST
        )
        ImageDraw.Draw(im).text((8, 8), title, fill=(255, 255, 255))
        imgs.append(im)
    w = sum(i.width for i in imgs) + 8 * (len(imgs) - 1)
    canvas = Image.new("RGB", (w, max(i.height for i in imgs)), (0, 0, 0))
    x = 0
    for im in imgs:
        canvas.paste(im, (x, 0))
        x += im.width + 8
    path.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(path)
    return path


# ── Orchestration ─────────────────────────────────────────────────────────────


def _years(folder: Path, prefix: str) -> dict[int, Path]:
    out = {}
    for p in sorted(folder.glob(f"{prefix}_*.tif")):
        m = re.fullmatch(rf"{prefix}_(\d{{4}})", p.stem)
        if m:
            out[int(m.group(1))] = p
    return out


def _ref(settings: Settings, area: Area, name: str):
    p = settings.data_dir / area.name / "reference" / name
    return read_raster(p) if p.exists() else None


def run(area: Area, settings: Settings, sensor: str, seed: int = 0) -> dict:
    rng = np.random.default_rng(seed)
    root = settings.data_dir / area.name
    if sensor == "landsat":
        composites = _years(root / "landsat", "landsat")
        wsf = _ref(settings, area, "wsf_evolution_30m.tif")
        wc = _ref(settings, area, "worldcover_2021_30m.tif")
    else:
        composites = _years(root / "s2", "s2")
        wsf = None
        wc = _ref(settings, area, "worldcover_2021_10m.tif")
    if not composites:
        raise SystemExit(f"no {sensor} composites in {root}; run `make {sensor}` first")

    stacks: dict[int, tuple[np.ndarray, list[str], Grid, np.ndarray]] = {}
    for year, path in composites.items():
        data, grid, names, _ = read_raster(path)
        if sensor == "landsat":
            feats, fnames = landsat_features(data, names)
        else:
            s1p = root / "s1" / f"s1_{year}.tif"
            s1 = read_raster(s1p) if s1p.exists() else None
            if s1 is None:
                log.warning("no S1 for %s, training S2 %s without radar", year, year)
            feats, fnames = s2_features(data, names, s1[0] if s1 else None, s1[2] if s1 else None)
        rgb = np.stack(
            [band(data, names, "red"), band(data, names, "green"), band(data, names, "blue")]
        )
        stacks[year] = (feats, fnames, grid, rgb)

    # all composites must share the feature set (e.g. S1 missing for one year → drop S1 everywhere)
    common = set.intersection(*(set(v[1]) for v in stacks.values()))
    for year, (feats, fnames, grid, rgb) in list(stacks.items()):
        keep = [i for i, n in enumerate(fnames) if n in common]
        stacks[year] = (feats[keep], [fnames[i] for i in keep], grid, rgb)

    def reference_for(year: int) -> np.ndarray | None:
        if wsf is not None and year <= 2015:
            return wsf_built_in(wsf[0][0], year).astype("float32")
        if (
            wc is not None
            and (sensor == "s2" or year >= 2019)
            and abs(year - 2021) <= (2 if sensor == "s2" else 4)
        ):
            cls = wc[0][0]
            ref = (cls == WORLDCOVER_BUILT).astype("float32")
            ref[~np.isfinite(cls) | (cls == 0)] = np.nan
            return ref
        return None

    train_s, test_s, refs = [], [], {}
    for year, (feats, fnames, grid, _) in stacks.items():
        ref = reference_for(year)
        man = manual_labels(grid, year, sensor)
        if ref is None and not np.isfinite(man).any():
            continue
        lab = merge_labels(ref, man)
        refs[year] = lab
        test_mask = block_split(lab.shape, rng)
        bare = bare_land(feats, fnames)
        train_s.append(sample(feats, lab, ~test_mask, bare, rng, man))
        test_s.append(sample(feats, lab, test_mask, bare, rng, man))
    if not train_s:
        raise SystemExit("no labels: run `make reference` and/or add labels/manual_points.geojson")

    train, test = concat(train_s), concat(test_s)
    log.info(
        "%s: training on %d px, testing on %d px (%d years)",
        sensor,
        len(train.y),
        len(test.y),
        len(refs),
    )
    model = train_model(train, seed)
    report = {
        "area": area.name,
        "sensor": sensor,
        "train_years": sorted(refs),
        "features": stacks[next(iter(stacks))][1],
        "test": metrics(test.y, model.predict_proba(test.X)[:, 1], test.bare),
        "feature_importance": dict(
            sorted(
                zip(
                    stacks[next(iter(stacks))][1],
                    (int(v) for v in model.feature_importances_),
                    strict=True,
                ),
                key=lambda kv: -kv[1],
            )
        ),
        "per_year": {},
    }

    pred_dir = root / "pred"
    for year, (feats, fnames, grid, rgb) in stacks.items():
        prob = predict(model, feats)
        write_cog(pred_dir / f"{sensor}_{year}_prob.tif", prob_to_uint8(prob), grid, ["built_prob_pct"],
                  nodata=PROB_NODATA, tags={"model": sensor, "year": year})  # fmt: skip
        lo, hi = ro.percentile_limits(rgb)
        panels = [(f"{year} RGB", ro.stretch_rgb(rgb, lo, hi)), ("P(built)", _gray_to_red(prob))]
        if year in refs:
            panels.append(("reference", _mask_img(refs[year], prob)))
            ok = np.isfinite(refs[year]) & np.isfinite(prob)
            bare = bare_land(feats, fnames)
            report["per_year"][year] = metrics(refs[year][ok], prob[ok], bare[ok])
        preview(pred_dir / f"{sensor}_{year}_preview.png", panels, scale=1 if sensor == "s2" else 3)

    out = root / f"report_{sensor}.json"
    out.write_text(json.dumps(report, indent=2) + "\n")
    log.info("→ %s\n%s", out, json.dumps(report["test"], indent=2))
    return report


# ── Built year (Landsat series) ───────────────────────────────────────────────

YEAR_STOPS = [(1985, (68, 1, 84)), (1995, (59, 82, 139)), (2005, (33, 145, 140)),
              (2015, (94, 201, 98)), (2026, (253, 231, 37))]  # fmt: skip


def year_colors(years: np.ndarray) -> np.ndarray:
    ys = [s[0] for s in YEAR_STOPS]
    cols = np.array([s[1] for s in YEAR_STOPS], dtype="float32")
    y = years.astype("float32")
    rgb = np.stack([np.interp(y, ys, cols[:, c]) for c in range(3)], axis=-1).astype("uint8")
    rgb[years == ro.NOT_BUILT] = (20, 20, 20)
    return rgb


def built_year_map(area: Area, settings: Settings, sensor: str = "landsat") -> Path:
    pred = settings.data_dir / area.name / "pred"
    files = {}
    for p in pred.glob(f"{sensor}_*_prob.tif"):
        m = re.fullmatch(rf"{sensor}_(\d{{4}})_prob", p.stem)
        if m:
            files[int(m.group(1))] = p
    if len(files) < 2:
        raise SystemExit(f"need ≥2 {sensor} prediction years in {pred}; run `make train` first")
    years = sorted(files)
    stack, grid = [], None
    for y in years:
        data, grid, _, _ = read_raster(files[y])
        prob = data[0].astype("float32")
        prob[prob == PROB_NODATA] = np.nan
        stack.append(prob / 100.0)
    built = np.stack(stack)
    built = np.where(np.isfinite(built), (built >= THRESHOLD).astype("float32"), np.nan)
    by = ro.built_year(built, years, persist=2)
    path = write_cog(pred / f"built_year_{sensor}.tif", by, grid, ["built_year"], nodata=None,
                     tags={"years": years, "rule": "first year built for >=2 consecutive epochs"})  # fmt: skip
    preview(pred / f"built_year_{sensor}.png", [(f"built year {years[0]}–{years[-1]}", year_colors(by))],
            scale=3 if sensor == "landsat" else 1)  # fmt: skip

    wsf = _ref(settings, area, "wsf_evolution_30m.tif")
    if wsf is not None and sensor == "landsat" and wsf[0].shape[1:] == by.shape:
        w = wsf[0][0]
        both = (w > 0) & (by != ro.NOT_BUILT) & (by <= 2015)
        agree_2015 = float(
            np.mean((by[w >= 0] != 0) & (by[w >= 0] <= 2015) == wsf_built_in(w, 2015)[w >= 0])
        )
        stats = {
            "years": years,
            "agreement_built_by_2015_vs_wsf": round(agree_2015, 4),
            "median_abs_year_diff_vs_wsf": float(np.median(np.abs(by[both] - w[both])))
            if both.any()
            else None,
        }
        (settings.data_dir / area.name / "report_built_year.json").write_text(
            json.dumps(stats, indent=2) + "\n"
        )
        log.info("built year vs WSF: %s", stats)
    log.info("→ %s", path)
    return path
