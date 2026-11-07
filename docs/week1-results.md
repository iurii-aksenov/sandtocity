# Week 1: signal check (fill in after running the pipeline)

Question: can we tell **new construction from desert sand** reliably enough, for 1985–2015 (Landsat, 30 m) and 2016+ (Sentinel-2 + radar, 10 m)?

## Data coverage

- [x] `make coverage` for `marina_palm`, so `docs/coverage-marina_palm.md` exists
- Sentinel-2 L2A for season 2016 available? **yes** (planetary 25/18 clear; earthsearch empty) → timeline for S2 starts in **2016 on planetary**, **2018 on earthsearch**
- Thin Landsat seasons (< 3 clear scenes): **1975, 1976, 1984, 2004, 2006, 2011, 2012, 2013**
- Gaps in the default `LANDSAT_YEARS`: **2005 and 2010 returned 0 scenes** for marina_palm (use 2004/2006/2009 instead). Default `S2_YEARS` **2017** empty on earthsearch (use planetary or 2018+).

## Landsat model (`data/<area>/report_landsat.json`)

| Area | F1 | IoU | sand_fp | Looks right by eye? |
|---|---|---|---|---|
| marina_palm | 0.816 | 0.690 | **0.599** | Palm shape ok in 2015; bare sand heavily over-called as built (esp. 2000 sand_fp 0.95) |
| dubai_south | | | | pending |
| downtown | | | | pending |

Built year vs WSF Evolution (`report_built_year.json`): agreement **0.906**, median |Δyear| **6.0** (epochs only 1990/2000/2015/2025 — Palm construction years missing)

## Sentinel-2 + Sentinel-1 model (`report_s2.json`)

| Area | F1 | IoU | sand_fp | with S1? | Looks right? |
|---|---|---|---|---|---|
| marina_palm (extra) | 0.918 | 0.848 | **0.520** | yes | Palm ok; sand_fp still far above 5% |
| dubai_south | | | | | pending |
| dubai_hills | | | | | pending |
| palm_jebel_ali | | | | | pending |

## Timelapse

- [x] `make gif AREA=marina_palm` wrote `data/marina_palm/timelapse_1990_2025.gif` (5 frames: 1990, 2000, 2015, 2021, 2025)
- [ ] Palm Jumeirah appears 2001–2006 and is recognisable — **not yet**: no composites for 2001–2010 in this run
- [ ] colours do not jump between Landsat 7 and 8 (2013) or Landsat and Sentinel-2 (2016) — **not checked** (those transition years absent)

## Decision

**NARROW** (preliminary, marina_palm only): F1 clears 0.8, but **`sand_fp` is ~50–60% vs target &lt; 5%**. Timelapse/composites look usable; built-year clicks are not trustworthy until sand false positives drop and construction-era epochs exist.

Criteria: `sand_fp < 0.05` and F1 > 0.8 on at least two areas, and the built-year map for Marina/Palm matches known history (Palm 2001–2006, Marina 2003–2010) ± one epoch.
If only the timelapse works: narrow to "timelapse + then/now" without built-year clicks.

## Next runs (in progress)

1. Re-fill marina Landsat with `1990,2000,2004,2006,2009,2015,2025`, retrain + built-year + gif
2. `make all` for `dubai_south`, `downtown`, then S2 areas `dubai_hills`, `palm_jebel_ali`
