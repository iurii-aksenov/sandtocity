# Week 1: signal check

Question: can we tell **new construction from desert sand** reliably enough, for 1985–2015 (Landsat, 30 m) and 2016+ (Sentinel-2 + radar, 10 m)?

## Data coverage

- [x] `make coverage` for `marina_palm` → [`docs/coverage-marina_palm.md`](coverage-marina_palm.md)
- Sentinel-2 L2A for season 2016 available? **yes** (planetary 25/18 clear; earthsearch empty) → S2 timeline starts **2016 on planetary**, **2018 on earthsearch**
- Thin Landsat seasons (< 3 clear scenes): **1975, 1976, 1984, 2004, 2006, 2011, 2012, 2013**
- Default-year gaps: Landsat **2005/2010** often empty on marina (gap-filled with 2004/2006/2009); S2 **2017** empty on earthsearch

## Landsat model (`data/<area>/report_landsat.json`)

| Area | F1 | IoU | sand_fp | Looks right by eye? |
|---|---|---|---|---|
| marina_palm | 0.846 | 0.733 | **0.689** | Palm outline ok; bare sand heavily over-called as built |
| dubai_south | 0.766 | 0.620 | **0.212** | Sand better than marina; F1 below 0.8 |
| downtown | 0.799 | 0.666 | **0.340** | Dense core ok; sand/open land noisy |

Built year vs WSF Evolution (`report_built_year.json`):

| Area | agreement | median \|Δyear\| | years used |
|---|---|---|---|
| marina_palm | 0.904 | 3.0 | 1990,2000,2004,2006,2009,2015,2025 |
| dubai_south | 0.788 | 5.0 | 1990,2000,2015,2025 |
| downtown | 0.833 | 5.0 | 1990,2000,2005,2010,2015,2025 |

## Sentinel-2 + Sentinel-1 model (`report_s2.json`)

| Area | F1 | IoU | sand_fp | with S1? | Looks right? |
|---|---|---|---|---|---|
| dubai_south | 0.939 | 0.884 | **0.078** | yes | Best area; roads/airport clear, sand_fp still &gt; 5% |
| dubai_hills | 0.863 | 0.759 | **0.172** | yes | Built patches ok; sand false positives remain |
| palm_jebel_ali | 0.925 | 0.861 | **0.102** | yes | Reclaimed outline ok |
| marina_palm (extra) | 0.918 | 0.848 | 0.520 | yes | Palm ok; coastal sand bad |
| downtown (extra) | 0.838 | 0.721 | 0.322 | yes | Dense ok; open land noisy |

## Timelapse

- [x] `make gif` for all five areas → `data/<area>/timelapse_1990_2025.gif`
- [x] Palm Jumeirah appears across 2004→2009→2015 and is recognisable on marina gif/built-year map
- [~] colour jumps L7↔L8 / Landsat↔S2: not systematically checked (few transition-year composites)

## Decision

**NARROW** → ship **timelapse + then/now**, defer built-year address clicks.

- No area meets `sand_fp < 0.05`. Closest: dubai_south S2 at **7.8%**.
- F1 > 0.8 holds for marina Landsat and most S2 runs, but sand false positives dominate the go/no-go metric.
- Built-year maps roughly match Palm shape, but |Δyear| vs WSF is 3–6 years and sand bleed makes per-pixel years untrustworthy for “when was my building built?”.

Criteria: `sand_fp < 0.05` and F1 > 0.8 on at least two areas, and the built-year map for Marina/Palm matches known history (Palm 2001–2006, Marina 2003–2010) ± one epoch.
If only the timelapse works: narrow to "timelapse + then/now" without built-year clicks.

## Artefacts

All under `data/` (git-ignored): composites, `pred/*_preview.png`, `report_*.json`, timelapse GIFs for `marina_palm`, `dubai_south`, `downtown`, `dubai_hills`, `palm_jebel_ali`.
