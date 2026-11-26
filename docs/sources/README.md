# Sources: snapshot

A plain-text record of where every frame, layer and photo came from, so it survives if `data/` (git-ignored) or the media backups are lost. Taken on 26 November 2026. Regenerate after a rebuild or a new photo batch (the first is local and takes seconds; the second asks the STAC catalogues again, about half an hour):

```bash
cd pipeline && uv run python scripts/sources_snapshot.py
```

```bash
cd pipeline && uv run python scripts/scene_ids.py
```

A file over 900 KB is split into `name.1.csv`, `name.2.csv`, … with the header in each part (the pre-commit hook refuses files over 1 MB).

## What each file holds

| File | Rows | What it holds |
|---|---|---|
| `composites.csv` | 3169 | Every composite GeoTIFF in `data/<area>/{landsat,s2,mss,pan,fine,s1}`: sensor, season window, STAC backend (`earthsearch`, `planetary`; empty = written before the tag existed), scene count, Landsat platforms, resolution, valid share |
| `scenes-places.*.csv` | 37909 | **Scene ids** of every place frame (Landsat, Sentinel-2, MSS, Sentinel-1): id, platform, date, cloud cover. Found by repeating the pipeline's search (same catalogue, box, window, cloud limit, filters, and for Landsat the same SLC-off rule). `match` = `yes` when the search found as many scenes as the file says it used; of 2119 files 1357 match, 11 do not (Landsat 2010 in eleven places from Dubai Creek north; the cause was not checked), and 751 have no count to check (frames cut from the regional layers by `place_from_layer.py`, their region in the `layer` column of composites.csv, and MSS: for those the rows are the scenes the same search finds today). 9730 distinct scenes |
| `scenes-pan.*.csv` | 11931 | Landsat 7/8 Collection 1 scenes on Google's public bucket in the window of each 15 m pan file. Candidates: `fetch_pan.py` dropped scenes more than 70 % cloudy or unreadable, `tag_scenes_used` says how many it kept |
| `scenes-regions.*.csv` | 73295 | The regional map layers (`dubai`, `north`, `east`, `abu_dhabi`), per year, for the winter and for the calendar year: every scene over the region's box (Landsat C2 L2 T1 to 2015 with the layer's platform rule; Sentinel-2 L2A from 2016 on both Earth Search and Planetary Computer, the layer took the richer one per chunk). 41 909 distinct scenes. Candidates: each chunk used the scenes over its own tile, and neighbouring winters filled its holes |
| `avnir-scenes.csv` | 470 | ALOS AVNIR-2 ORI scenes (JAXA, via ASF) by date and scene id, with the areas that use them |
| `satellogic-captures.csv`, `satellogic-captures.json` | 40 | Satellogic EarthView captures (CC BY 4.0) behind the 1 m layer of winter 2023, with tile counts and capture metadata |
| `satellogic-tiles.*.csv` | 27426 | Which capture each 1 m tile took (UTM zone, easting, northing) and how many others were on offer |
| `regions/` | 7 | Colour settings of the regional layers: `look.json` (stretch and year gains) and `ties_to_dubai.json` (gains tying north, east and Abu Dhabi to Dubai) |
| `photos.csv` | 677 | Every photo on the site (`apps/web/public/archive/manifest.json`): year, title, credit, licence, source page |
| `media.*.csv` | 13800 | Every published media file (tiles, frames, video, archive and author photos, share cards) and every original photo in `originals/`: path, size, sha256. Check a restored backup or R2 against it |

Not kept here: the per-scene Satellogic shifts (`data/satellogic/shifts.json`, 5 MB) and the tone fields (`data/<region>/tone/*.npz`); both are rebuilt from the layers. The pipeline settings that pick scenes (cloud limits, skipped years, place boxes) are in the code: `pipeline/sandtocity/config.py`, `composites.py`, `country.py`, `pipeline/export_web_samples.py`.

## Where each kind of source is explained

- **Satellite services, licences, keys:** [../data-sources.md](../data-sources.md).
- **Credit line and imagery licence:** [../../DATA-LICENSE.md](../../DATA-LICENSE.md).
- **How each photo licence was checked**, and photos found but not published: [../photo-licenses.md](../photo-licenses.md).
- **Where the media lives:** R2 bucket `sandtocity-media` and Google Drive `sandtocity-media` ([../../scripts/media.sh](../../scripts/media.sh), [../deploy.md](../deploy.md)).

## Photos in short

- 560 by **Arina Borovik**, used with her permission (no public source page). The site copies are in `apps/web/public/archive` and R2; 35 full-size originals are in `originals/arina`; the camera files came from her folders “01 dubai web” (2010, 2012, 2017, no GPS) and “dubai scape” (2023–2026, iPhone GPS); those folders are not part of the repo or of `scripts/media.sh`.
- 117 from public archives: Wikimedia Commons (68), Flickr incl. The National Archives UK on Flickr Commons (31), NASA Gateway to Astronaut Photography (7), US National Archives (4), Ethnologisches Museum Berlin (4, **CC BY-NC-SA 4.0, non-commercial**), Qatar Digital Library / British Library (2), nasa.gov (1).
- Licences: Public domain 32, CC BY-SA 2.0 22, CC BY-SA 4.0 18, CC BY-SA 3.0 16, no known copyright restrictions 9, CC BY 3.0 5, CC BY-NC-SA 4.0 4, CC0 3, No Copyright – United States 3, CC BY 2.0 2, GFDL 1, CC BY 3.0 pl 1, OGL v3.0 1.
