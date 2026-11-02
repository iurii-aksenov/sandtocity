# sandtocity

**How Dubai grew from sand to city, seen from space, 1985–2026.**
An open map with a timeline: type your address, drag the slider, see when your neighbourhood appeared.

Built entirely on free open data: Landsat (NASA/USGS) for 1985–2015, Copernicus Sentinel-2/-1 for 2016 onwards.

> Status: **week 1, signal check.** Can we tell new buildings from desert sand reliably? Results go to [`docs/week1-results.md`](docs/week1-results.md).

| | |
|---|---|
| `pipeline/` | Python: composites, built-up classifier, built-year map, GIFs. Runs on a laptop. |
| `apps/web/` | Next.js 16 + MapLibre + PMTiles, deployed to Cloudflare Workers (OpenNext). |
| `areas/` | GeoJSON of test areas (and the emirate boundary after `make areas`). |
| `labels/` | Hand-labelled points for training ([how to label](labels/README.md)). |
| `docs/` | How it works, data sources, coverage tables, weekly results. |
| `data/` | All rasters. **Git-ignored**, regenerate with `make`. |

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

All commands run from `pipeline/`. `AREA` is one of `marina_palm` (default), `dubai_south`, `dubai_hills`, `palm_jebel_ali`, `downtown`.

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
| `make test` | unit + synthetic end-to-end tests, no network | |

Season `Y` means **1 Nov (Y-1) – 31 Mar Y**: the clearest, least dusty months.

**Go / no-go** after week 1: `report_*.json → test.sand_fp`, the share of bare-sand pixels wrongly called "built", should be **< 5 %**, and the previews for Marina/Palm and Dubai South should look right by eye.

## Web

```bash
pnpm dev                 # http://localhost:3000
```

```bash
pnpm --filter web preview   # run the Cloudflare Workers build locally
```

```bash
pnpm wrangler login && pnpm --filter web deploy   # deploy (first time: opens browser)
```

`NEXT_PUBLIC_*` variables end up in the browser bundle: only public values (tile URL, site URL) go there. See `apps/web/.env.example`.

## Data & attribution

Contains modified Copernicus Sentinel data 2015–2026. Landsat imagery courtesy of NASA / U.S. Geological Survey. Reference layers: ESA WorldCover 2021 (CC BY 4.0), DLR World Settlement Footprint Evolution. Boundaries © OpenStreetMap contributors (ODbL). Details in [docs/data-sources.md](docs/data-sources.md).

Not affiliated with any government body.

## License

[MIT](LICENSE) © Iurii Aksenov
