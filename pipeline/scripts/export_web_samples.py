"""Export per-year frames (JPEG, WebP) and an MP4 timelapse per place into apps/web/public/samples."""

from __future__ import annotations

import hashlib
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import argparse  # noqa: E402

import numpy as np  # noqa: E402
from PIL import Image  # noqa: E402

from sandtocity import country, look  # noqa: E402
from sandtocity.config import AREA_EMIRATE, Settings, get_area  # noqa: E402
from sandtocity.gif import collect_frames, fine_cover, render  # noqa: E402

STORY = [
    "marina_palm",
    "dubai_south",
    "downtown",
    "dubai_hills",
    "palm_jebel_ali",
    "dubai_creek",
    "al_barsha",
    "al_furjan",
    "sobha_hartland",
    "jumeirah_world",
    "jvc",
    "intl_city",
    "arabian_ranches",
    "hatta",
    "al_qudra",
    "mushrif",
    "abu_dhabi_corniche",
    "saadiyat",
    "yas_island",
    "al_ain",
    "masdar_city",
    "mussafah",
    "ruwais",
    "sir_bani_yas",
    "liwa",
    "al_wathba",
    "jubail",
    "jebel_hafeet",
    "khalifa_port",
    "noor_solar",
    "barakah",
    "bu_tinah",
    "umm_al_zumul",
    "sharjah_creek",
    "sharjah_aljada",
    "khor_fakkan",
    "al_dhaid",
    "mleiha",
    "jebel_faya",
    "khor_kalba",
    "ajman_corniche",
    "al_zorah",
    "uaq_creek",
    "rak_old_town",
    "rak_marjan",
    "mina_al_arab",
    "rak_farms",
    "jebel_jais",
    "fujairah_port",
    "dibba",
    "wadi_wurayah",
]

# The winter a place opens on, next to today (the nearest one it has): the first that every place has without
# holes, with the 15 m band and before the Palm. The years before it are 30 m and stay on the timeline.
OPEN_YEAR = 2001

# Holes left in this share of a frame or less are filled from the years around, not left to the layer.
SMALL_HOLES = 0.05

# Years checked by eye and rejected.
SKIP_YEARS = {
    "marina_palm": {2009},  # 18 Nov 2026: Landsat 7 stripes and cloud-mask patches on the sea
    "downtown": {2009},  # 18 Nov 2026: black cloud-mask blob
    "dubai_hills": {1997, 1998},  # 18 Nov 2026: dark haze bands and a scene seam
    # 18 Nov 2026: 2010 rebuilt from 15 Landsat 7 scenes of the full year, stripes gone.
    "abu_dhabi_corniche": {1986},  # 1986: black cloud-mask blobs over the sea
    # Rechecked by eye on 16 Nov 2026: Sentinel-2 2016 is dark and blotchy on the northern tiles.
    "sharjah_creek": {2016},
    "ajman_corniche": {
        2003,
        2004,
        2016,
    },  # 18 Nov 2026 full-year review: Landsat 7 stripes on the sea
    "uaq_creek": {
        2003,
        2004,
        2005,
        2016,
    },  # 2005: faint Landsat 7 stripes over the sea; 18 Nov 2026 full-year review: Landsat 7 stripes on the sea
    "rak_old_town": {
        1990,
        1998,  # 26 Nov 2026: cloud-mask blocks on the sea
        2003,
        2004,
        2006,
        2016,
    },  # 18 Nov 2026 full-year review: Landsat 7 stripes on the sea
    "fujairah_port": {
        2003,
        2004,
        2005,
        2006,
        2007,
        2009,
        2010,
        2011,
        2012,
        2016,
    },  # 2005: L7 stripes on the sea; 2010: cloud-mask blobs; 18 Nov 2026 full-year review: Landsat 7 stripes on the sea
    # Landmark tiles, checked on 15 Nov 2026. Sentinel-2 2016 comes from a handful of
    # Planetary Computer scenes: brown-black or holed on these boxes, so it is left out.
    "dubai_creek": {1987, 2010, 2016},  # 1987: blue blob at the creek mouth; 2010: torn edge
    "sobha_hartland": {2016},
    "jumeirah_world": {2016},
    "jvc": {2016},
    "saadiyat": {
        1986,
        1990,
        1995,
        1999,
        2000,
        2016,
    },  # cloud-mask blocks; 2000 is empty; 18 Nov 2026: 1999 artefact patch / cloud-mask blobs
    "yas_island": {1990, 2000, 2002, 2016},  # cloud-mask holes in the lagoon
    "al_ain": {2016},
    "sharjah_aljada": {2016},
    "al_zorah": {1999, 2016},  # 18 Nov 2026: 1999 artefact patch / cloud-mask blobs
    "rak_marjan": {
        1990,
        1998,  # 26 Nov 2026: muddy sea in blocks, land burnt out
        2003,
        2004,
        2006,
        2016,
        2017,
    },  # black cloud-mask patches over the sea; 18 Nov 2026 full-year review: Landsat 7 stripes on the sea
    "intl_city": {2016},
    "arabian_ranches": {2016},
    "masdar_city": {2016, 2017},  # 2017: cloud-mask holes at the east edge
    "mina_al_arab": {
        1990,
        1998,  # 26 Nov 2026: muddy sea in blocks, land burnt out
        2003,
        2004,
        2006,
        2016,
        2017,
    },  # black cloud-mask patches over the sea; 18 Nov 2026 full-year review: Landsat 7 stripes on the sea
    # New places, reviewed by eye on 18 Nov 2026.
    "al_barsha": {1997, 1998, 1999},  # black cloud-mask patches
    "mussafah": {1986, 1996, 2009, 2012, 2017},  # cloud-mask holes; 2009: Landsat 7 stripes
    "ruwais": {2003, 2006, 2008, 2009, 2010, 2011, 2012, 2013},  # Landsat 7 stripes, black coast
    "khor_fakkan": {2004, 2006, 2008, 2011},  # Landsat 7 stripes on the sea
    "dibba": {2003, 2004, 2005, 2006, 2007, 2008, 2011, 2012, 2013},  # Landsat 7 stripes on the sea
    "hatta": {2003, 2004, 2005, 2006, 2007, 2008, 2012, 2013, 2017},  # L7 haze, S2 2017 hole
    # Nature places, cut from the regional layers (place_from_layer.py), reviewed by eye on
    # 25 Nov 2026: Landsat 7 stripes (2003-2011), cloud remains, 2013 haze, blots on the sea.
    "al_qudra": {1998, 2004, 2006, 2011},
    "mushrif": {2003, 2007, 2010},
    "sir_bani_yas": {2004, 2006, 2007, 2010, 2013},  # 2004: black sea, ragged shore
    "liwa": {2004, 2009, 2010, 2011},
    "al_wathba": {2003, 2011, 2013},
    "jubail": {2002, 2004, 2005, 2007, 2008, 2009, 2012, 2013, 2015},
    "jebel_hafeet": {2003, 2005, 2008, 2011},
    "al_dhaid": {2003, 2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011},
    "mleiha": {1992, 1996, 2003, 2004, 2006, 2007, 2008, 2009, 2010, 2011},
    "khor_kalba": {1996, 1998, 2003, 2016, 2017},
    "rak_farms": {1992, 2003, 2004, 2006, 2008, 2011},
    "jebel_jais": {2003, 2004, 2006, 2008, 2011, 2013},
    "wadi_wurayah": {1998, 2003, 2011, 2013},
    # Circles of the Places cover, reviewed by eye on 25 Nov 2026. Landsat from the layers; Sentinel-2
    # from fetch_missing.sh where the layer had smoothed the shoals away or showed chunk seams.
    "khalifa_port": {1986, 1991, 1993, 1996, 2002, 2003, 2004, 2010, 2014, 2015, 2019},
    "noor_solar": {1986, 1999, 2004, 2011, 2013, 2016, 2017},
    "barakah": {1986, 1992, 2004, 2005, 2006, 2007, 2009, 2010, 2012, 2013, 2014, 2016, 2019},
    "bu_tinah": {1986, 1987, 1990, 2003, 2004, 2006, 2007, 2008, 2011, 2013, 2014, 2017, 2019},
    "umm_al_zumul": {2006, 2010, 2011, 2013},
    "jebel_faya": {1992, 1998, 2003, 2004, 2006, 2007, 2008, 2009, 2010, 2011, 2013},
}

# Winters rejected above (or torn) that AVNIR-2 gives back: its colours and sea instead of the spoilt
# Landsat 7 ones. Reviewed by eye on 25 Nov 2026; the rest of 2007-2011 came out tinted or holed.
WHOLE_FINE = {
    "hatta": {2007, 2008},
    "al_qudra": {2011},
    "mushrif": {2010},
    "ruwais": {2010},
    "jebel_hafeet": {2008, 2011},
    "sharjah_aljada": {2008},
    "khor_fakkan": {2008},
    "al_zorah": {2008},
    "rak_farms": {2008, 2011},
    "fujairah_port": {2007, 2008, 2009, 2011},
}

MIN_VALID = 0.7

# Timelapse timing: each winter on screen for FRAME_MS, the last one held for HOLD_MS.
VIDEO_FPS = 25
FRAME_MS = 480
HOLD_MS = 1400


def write_mp4(images, path: Path) -> None:
    """Captioned frames → H.264 MP4. About 1 MB where the GIF of the same frames was 8–13 MB,
    and Instagram, WhatsApp and Telegram accept it as a video (they do not post GIF files)."""
    import imageio_ffmpeg

    first = images[0].convert("RGB")
    width, height = first.size
    repeats = [round(FRAME_MS * VIDEO_FPS / 1000)] * (len(images) - 1)
    repeats.append(round(HOLD_MS * VIDEO_FPS / 1000))
    cmd = [
        imageio_ffmpeg.get_ffmpeg_exe(), "-y", "-loglevel", "error",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{width}x{height}", "-r", str(VIDEO_FPS),
        "-i", "-",
        "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2",
        "-c:v", "libx264", "-preset", "slow", "-crf", "23", "-pix_fmt", "yuv420p",
        "-movflags", "+faststart", "-an", str(path),
    ]  # fmt: skip
    # Fixed argument list: the bundled ffmpeg and our own output path, no outside input.
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)  # noqa: S603
    assert proc.stdin is not None
    for im, n in zip(images, repeats, strict=True):
        raw = im.convert("RGB").resize((width, height)).tobytes()
        for _ in range(n):
            proc.stdin.write(raw)
    proc.stdin.close()
    if proc.wait() != 0:
        raise RuntimeError(f"ffmpeg failed for {path}")


# Longest side of the card thumbnails on /places: three columns of ~370 px on wide screens,
# so 800 keeps them sharp on 2x screens (frames smaller than that stay at their own size).
THUMB_PX = 800

# Landsat 7 after May 2003 loses ~22% of each scene to scan-line gaps. The gaps move
# from pass to pass, so a median of 8+ winter scenes fills them; fewer leaves stripes.
# These are the 2004-2012 frames where Palm Jumeirah and the Marina appear.
L7_MIN_SCENES = 8
L7_MIN_VALID = 0.98


def _coverage_ok(path, min_valid: float = MIN_VALID) -> bool:
    """Reject a frame whose swath misses a corner. That edge looks like a torn photo."""
    import numpy as np
    import rasterio

    with rasterio.open(path) as src:
        band = src.read(1).astype("float32")
        nodata = src.nodata
    if nodata is not None and not (isinstance(nodata, float) and np.isnan(nodata)):
        band[band == nodata] = np.nan
    valid = np.isfinite(band) & (band > 0)
    if valid.size == 0 or valid.mean() < min_valid:
        return False
    height, width = valid.shape
    quads = (
        valid[: height // 2, : width // 2],
        valid[: height // 2, width // 2 :],
        valid[height // 2 :, : width // 2],
        valid[height // 2 :, width // 2 :],
    )
    return min(float(quad.mean()) for quad in quads) >= 0.55


def _frame_ok(path, year: int, skip: set[int]) -> bool:
    if year in skip or "mss" in str(path):
        # Landsat MSS is a 60 m diagonal swath with scan-line striping. It reads as a torn photo.
        return False
    try:
        import rasterio

        with rasterio.open(path) as src:
            tags = src.tags()
        plats = json.loads(tags.get("platforms") or "{}")
        if year >= 2004 and set(plats) == {"landsat-7"}:
            # Too few striped scenes to fill the gaps: keep the file, not on the site.
            if sum(plats.values()) < L7_MIN_SCENES:
                return False
            return _coverage_ok(path, L7_MIN_VALID)
        return _coverage_ok(path)
    except Exception:
        return True


def _is_fine(frame: dict) -> bool:
    """AVNIR-2 covers nearly the whole frame, so it counts as 10 m."""
    path = frame["path"].parent.parent / "fine" / f"fine_{frame['year']}.tif"
    return frame["sensor"] == "landsat" and fine_cover(path) >= 0.8


# Regions with their own layer and look, in the order a place is matched to them.
REGION_LOOKS = ("dubai", "abu_dhabi", "north", "east")


def _holes(im) -> np.ndarray:
    """Transparent pixels of a frame (gif.render leaves holes see-through inside a layer)."""
    if im.mode != "RGBA":
        return np.zeros((im.height, im.width), bool)
    return np.asarray(im)[..., 3] < 128


def _fill_holes(ims: list, holes: list[np.ndarray]) -> list:
    """RGB frames with holes (cloud-masked sea, swath edges) filled from the nearest years.

    On the map a hole shows the layer, but the JPEG, the card and the video have none behind
    them and showed a dark blot. The layers fill their holes from neighbouring years too. Only
    frames of the same size count: Landsat and Sentinel-2 frames are on different pixel grids."""
    arrs = [np.asarray(im.convert("RGB")) for im in ims]
    out = []
    for i, a in enumerate(arrs):
        a, h = a.copy(), holes[i].copy()
        near = sorted(
            (j for j in range(len(arrs)) if j != i and arrs[j].shape == a.shape),
            key=lambda j: abs(j - i),
        )
        for j in near:
            if not h.any():
                break
            m = h & ~holes[j]
            a[m] = arrs[j][m]
            h &= ~m
        out.append(Image.fromarray(a))
    return out


def _region_look(b, looks: dict) -> dict | None:
    """Dubai if the place's box reaches into it; another region if the box's centre is inside."""
    for r, lk in looks.items():
        c = country.REGIONS[r]
        if r == "dubai":
            hit = b[0] < c[2] and b[2] > c[0] and b[1] < c[3] and b[3] > c[1]
        else:
            x, y = (b[0] + b[2]) / 2, (b[1] + b[3]) / 2
            hit = c[0] <= x <= c[2] and c[1] <= y <= c[3]
        if hit:
            return lk
    return None


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", help="comma-separated places to export; the rest keep their files")
    args = ap.parse_args()
    only = set(args.only.split(",")) if args.only else None
    settings = Settings.from_env()
    out_root = ROOT.parent / "apps" / "web" / "public" / "samples"
    out_root.mkdir(parents=True, exist_ok=True)
    catalog: list[dict] = []
    # A place inside a regional layer is drawn with that layer's look, so the frame and the land
    # around it match (sandtocity/look.py; country_layer.py --compute-look writes it). Dubai first:
    # a place that reaches into it sits on the Dubai layer, which is drawn on top.
    looks = {
        r: look.load(ROOT.parent / "data" / r)
        for r in REGION_LOOKS
        if (ROOT.parent / "data" / r / "look.json").exists()
    }

    for name in STORY:
        if only is not None and name not in only:
            kept = out_root / name / "manifest.json"
            if kept.exists():
                catalog.append(json.loads(kept.read_text()))
            continue
        area = get_area(name)
        skip = SKIP_YEARS.get(name, set())
        whole = WHOLE_FINE.get(name, set())
        frames = [
            {**f, "whole": f["year"] in whole}
            for f in collect_frames(area, settings)
            if f["year"] in whole or _frame_ok(f["path"], f["year"], skip)
        ]
        if len(frames) < 2:
            print(f"skip {name}: need ≥2 composites (have {len(frames)})")
            continue
        # No burned-in caption: the page labels the year. Drawn finer than the satellite's own pixel
        # (detail.DISPLAY_M): saved at 30 m, a frame was 300 px wide, WebP halved its colour, and the
        # browser's stretch made the swipe soft. The timelapse video is 720 px wide and captioned.
        place_look = _region_look(area.bbox, looks)
        images = render(
            frames,
            width=None,
            labels=False,
            sharpen=True,
            gamma=1.06,
            bbox=area.bbox,
            look=place_look,
        )
        video_images = render(frames, width=720, sharpen=True, bbox=area.bbox)
        holes = [_holes(im) for im in images]
        filled = _fill_holes(images, holes)
        video_images = _fill_holes(
            video_images,
            [
                np.asarray(Image.fromarray(h).resize(v.size, Image.NEAREST))
                for h, v in zip(holes, video_images, strict=True)
            ],
        )
        dest = out_root / name
        dest.mkdir(parents=True, exist_ok=True)
        # A rerun with a different year range leaves the old video and frames behind.
        for stale in [
            *dest.glob("timelapse_*.gif"),
            *dest.glob("timelapse_*.mp4"),
            *dest.glob("[0-9][0-9][0-9][0-9].jpg"),
            *dest.glob("[0-9][0-9][0-9][0-9]*.webp"),
        ]:
            stale.unlink()
        years: list[dict] = []
        for f, im, rgb in zip(frames, images, filled, strict=True):
            year = f["year"]
            # JPEG: downloads, link previews and search engines. WebP: what the page shows,
            # about 40 % lighter on mobile data.
            rgb.save(dest / f"{year}.jpg", quality=92)
            # RGBA for frames inside a layer: their holes are transparent (gif.render). Small ones are
            # filled as in the JPEG: the cover of a place has no layer behind it and showed them dark.
            solid = _holes(im).mean() < SMALL_HOLES
            (rgb if solid else im).save(dest / f"{year}.webp", "WEBP", quality=80, method=6)
            fine = _is_fine(f)
            years.append(
                {
                    "year": year,
                    "label": "Landsat + ALOS" if fine else f["label"],
                    "metres": 10 if fine else f["res"],
                    "src": f"/samples/{name}/{year}.jpg",
                    "webp": f"/samples/{name}/{year}.webp",
                    # Changes when either picture does, so browsers drop a cached old frame.
                    "v": hashlib.sha256(
                        (dest / f"{year}.jpg").read_bytes() + (dest / f"{year}.webp").read_bytes()
                    ).hexdigest()[:8],
                }
            )
        # One small picture of the newest winter for the card on /places (about 100 KB, not 0.5 MB).
        thumb = filled[-1].copy()
        thumb.thumbnail((THUMB_PX, THUMB_PX))
        thumb.save(dest / "thumb.webp", "WEBP", quality=76, method=6)
        video_name = f"timelapse_{years[0]['year']}_{years[-1]['year']}.mp4"
        write_mp4(video_images, dest / video_name)
        meta = {
            "id": name,
            "title": area.title,
            "emirate": AREA_EMIRATE.get(name, "dubai"),
            "bbox": list(area.bbox),
            "frames": years,
            "video": f"/samples/{name}/{video_name}",
            "thumb": f"/samples/{name}/thumb.webp",
            "defaultBefore": min((y["year"] for y in years), key=lambda y: abs(y - OPEN_YEAR)),
            "defaultAfter": years[-1]["year"],
        }
        (dest / "manifest.json").write_text(json.dumps(meta, indent=2) + "\n")
        catalog.append(meta)
        print(f"→ {name}: {len(years)} frames")

    (out_root / "catalog.json").write_text(
        json.dumps(
            {
                "region": "United Arab Emirates",
                "areas": catalog,
            },
            indent=2,
        )
        + "\n"
    )
    print(f"→ {out_root / 'catalog.json'}")


if __name__ == "__main__":
    main()
