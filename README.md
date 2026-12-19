# sandtocity

**How the UAE grew from sand to city, seen from space, 1985–2026.**
Before/after, timelapse video and still photos from free Landsat (30 m) and Copernicus Sentinel-2 (10 m).

Built entirely on free open data. Product target: **all seven emirates**, tiled — not one giant raster.

Live at **[sandtocity.ae](https://sandtocity.ae)**: a satellite map of all seven emirates, every winter on a timeline, before | after swipe, timelapses and about 600 old and new photos pinned to the places, in eight languages. Week 1 notes, when the built-up classifier was tried and set aside: [`docs/week1-results.md`](docs/week1-results.md).

| | |
|---|---|
| `pipeline/` | Python: composites, built-up classifier, built-year map, timelapses. Runs on a laptop. |
| `apps/web/` | Next.js 16 + MapLibre + PMTiles, deployed to Cloudflare Workers (OpenNext). |
| `areas/` | GeoJSON of test areas (and the emirate boundary after `make areas`). |
| `labels/` | Hand-labelled points for training ([how to label](labels/README.md)). |
| `docs/` | Start with [stack.md](docs/stack.md) (what runs where, where files live, risks). Then how it works, data sources, coverage, weekly results. |
| `data/` | All rasters. **Git-ignored**, regenerate with `make`. |
| `scripts/media.sh` | Site media and rasters are not in git: `backup` / `restore` them to Google Drive. |

## Secrets: read first

The default pipeline needs **no keys at all**: every data source is anonymous. Optional keys (Copernicus Data Space, Cloudflare R2) live only in git-ignored `.env` files on your machine. A pre-commit hook and CI run [gitleaks](https://github.com/gitleaks/gitleaks). Rules and what to do if something leaks: [SECURITY.md](SECURITY.md).

## Setup (macOS)

```bash
brew install uv pnpm gitleaks
```

```bash
git clone git@github.com:iurii-aksenov/sandtocity.git && cd sandtocity
```

```bash
pnpm install            # web deps + installs git hooks (lefthook)
```

```bash
cd pipeline && uv sync  # Python deps (rasterio, odc-stac, lightgbm, …)
```

## Pipeline

All commands run from `pipeline/`. 25 story tiles on the site, at least one in every emirate: `marina_palm` (default), `dubai_south`, `dubai_hills`, `palm_jebel_ali`, `downtown`, `abu_dhabi_corniche`, `sharjah_creek`, `ajman_corniche`, `uaq_creek`, `rak_old_town`, `fujairah_port`, and the landmark tiles `dubai_creek` (Deira, Old Dubai + Creek Harbour), `sobha_hartland`, `jumeirah_world`, `jvc`, `intl_city`, `arabian_ranches`, `saadiyat`, `yas_island`, `al_ain`, `masdar_city`, `sharjah_aljada`, `al_zorah`, `rak_marjan`, `mina_al_arab`. To add or extend a tile: put it in `config.AREAS` and `export_web_samples.STORY`, cut its winters from the regional layers on disk with `uv run python scripts/place_from_layer.py <id>` (seconds, no download; `make fetch-missing NEW_TILES=...` downloads them instead), then `make web-samples`. Emirate-scale ids (`dubai`, `abu_dhabi`, … `uae`) are mosaics — do not `make all AREA=uae` on a laptop.

```bash
make help
```

```bash
make coverage AREA=marina_palm   # scenes per winter & sensor → docs/coverage-marina_palm.md
```

```bash
make all AREA=marina_palm        # everything below in one go
```

| Step | What it does | Output (`data/<area>/…`) |
|---|---|---|
| `make areas` | test bboxes + emirate boundary (OSM) | `areas/*.geojson` |
| `make coverage` | scene counts 1973–2026 per sensor, answers "is there S2 L2A for 2016?" | `docs/coverage-<area>.md` |
| `make landsat` | Landsat 5/7/8/9 winter composites, cloud-masked, harmonised to OLI | `landsat/landsat_<year>.tif` |
| `make s2` | Sentinel-2 L2A winter composites, SCL cloud mask | `s2/s2_<year>.tif` |
| `make s1` | Sentinel-1 RTC yearly medians VV/VH (dB) | `s1/s1_<year>.tif` |
| `make mss` | Landsat MSS 1970s intro frames (60 m) | `mss/mss_<year>.tif` |
| `make reference` | ESA WorldCover 2021 + DLR WSF Evolution (1985–2015) | `reference/*.tif` |
| `make train` | LightGBM on Landsat, spatial hold-out metrics, previews | `pred/landsat_<year>_{prob.tif,preview.png}`, `report_landsat.json` |
| `make train-s2` | LightGBM on Sentinel-2 + Sentinel-1 | `pred/s2_*`, `report_s2.json` |
| `make built-year` | first year a pixel stays built ≥2 epochs, compared with WSF | `pred/built_year_landsat.{tif,png}`, `report_built_year.json` |
| `make gif` | timelapse of all composites, year + sensor on each frame | `timelapse_<first>_<last>.gif` |
| `make fetch-missing` | only the missing winters of the landmark tiles (Landsat 1990–2015, Sentinel-2 2016–2026); skips finished files, retries dropped connections, safe to stop and rerun | `landsat/`, `s2/`, log in `fetch.log` |
| `scripts/fetch_pan.py`, `fetch_avnir.py`, `build_avnir.py`, `fill_false_clouds.py`, `satellogic_layer.py` | finer detail for the frames and the 1 m layer ([data-sources.md](docs/data-sources.md)) | `pan/`, `avnir/`, `fine/`, `fill/`, `data/satellogic/` |
| `make test` | unit + synthetic end-to-end tests, no network | |

Season `Y` means **1 Nov (Y-1) – 31 Mar Y**: the clearest, least dusty months.

The classifier steps (`train`, `built-year`) are from week 1 and do not feed the site; `report_*.json → test.sand_fp` is the share of bare sand wrongly called "built".

## Web

```bash
scripts/media.sh restore          # fresh clone: frames, archive photos, originals, data from Google Drive
```

```bash
cd pipeline && make web-samples   # or rebuild frames (JPEG, WebP) + MP4 timelapses → apps/web/public/samples
```

```bash
scripts/media.sh backup           # after a rebuild: copy media back to Google Drive
```

```bash
pnpm dev                 # http://localhost:3000 — Swipe · Animate · Photos
```

```bash
pnpm --filter web preview   # run the Cloudflare Workers build locally
```

```bash
pnpm --filter web exec wrangler login   # once; opens a browser, token stays outside the repo
git push                                    # CI deploys main to Cloudflare Workers (docs/deploy.md)
scripts/deploy.sh                           # or from the laptop: the pushed main, same checks
```

Publish steps, the domain, and which keys are actually required: [docs/deploy.md](docs/deploy.md). Open work and the keys still worth getting: [docs/TODO.md](docs/TODO.md).

UI languages: **English**, **Arabic** (RTL), **Hindi**, **Urdu** (RTL), **Russian**, **Chinese**, **Spanish**, **French**. English has no URL prefix, the others live under `/ar`, `/hi`, `/ur`, `/ru`, `/zh`, `/es`, `/fr`; the menu in the corner switches and a cookie remembers the choice. Modes (same split as Landsat Explorer / Wayback / Earth Timelapse): **Swipe** an old winter (left) against today or another winter (right), **Animate** every winter on a timeline drawn to scale, **Photos** — real pictures pinned across all seven emirates. Frames (JPEG) and the timelapse video (MP4) download from the Share sheet. Frame year **Y** is the winter ending in March Y, so the newest full frame is **2026** (Nov 2025–Mar 2026). A whole-country mosaic is still a later PMTiles job; the live samples are one story tile per emirate.

`NEXT_PUBLIC_*` variables end up in the browser bundle: only public values (tile URL, site URL) go there. See `apps/web/.env.example`.

## Data & attribution

Contains modified Copernicus Sentinel data 2015–2026. Landsat imagery courtesy of NASA / U.S. Geological Survey. AVNIR-2 data is from Japan Aerospace Exploration Agency. Satellogic EarthView (CC BY 4.0), colours matched to Sentinel-2. The live “Now” picture is Esri World Imagery (about 0.5 m in cities, not stored here). Reference layers: ESA WorldCover 2021 (CC BY 4.0), DLR World Settlement Footprint Evolution. Boundaries and address search © OpenStreetMap contributors (ODbL). What is downloaded, what stays live, and which keys are still optional: [docs/data-sources.md](docs/data-sources.md).

**Sources snapshot:** [docs/sources/](docs/sources/README.md) keeps, in git, every composite (sensor, season, backend, scene count) with the Landsat, Sentinel-2, pan, AVNIR-2 and Satellogic scene ids behind the frames and the regional layers, the layers' colour settings, all 677 photos with credit, licence and source page, and a size + sha256 list of every media file. Regenerate with `cd pipeline && uv run python scripts/sources_snapshot.py`, then `uv run python scripts/scene_ids.py`.

Not affiliated with any government body.

## License

Code: [MIT](LICENSE) © Iurii Aksenov

Imagery (composites, comparisons, timelapses): [CC BY 4.0](DATA-LICENSE.md), keep the credit line.
