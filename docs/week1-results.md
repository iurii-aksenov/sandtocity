# Week 1: signal check (fill in after running the pipeline)

Question: can we tell **new construction from desert sand** reliably enough, for 1985–2015 (Landsat, 30 m) and 2016+ (Sentinel-2 + radar, 10 m)?

## Data coverage

- [ ] `make coverage` for `marina_palm`, so `docs/coverage-marina_palm.md` exists
- Sentinel-2 L2A for season 2016 available? **yes / no** → timeline for S2 starts in ____
- Thin Landsat seasons (< 3 clear scenes): ____

## Landsat model (`data/<area>/report_landsat.json`)

| Area | F1 | IoU | sand_fp | Looks right by eye? |
|---|---|---|---|---|
| marina_palm | | | | |
| dubai_south | | | | |
| downtown | | | | |

Built year vs WSF Evolution (`report_built_year.json`): agreement ____, median |Δyear| ____

## Sentinel-2 + Sentinel-1 model (`report_s2.json`)

| Area | F1 | IoU | sand_fp | with S1? | Looks right? |
|---|---|---|---|---|---|
| dubai_south | | | | | |
| dubai_hills | | | | | |
| palm_jebel_ali | | | | | |

## Timelapse

- [ ] `make gif AREA=marina_palm`: Palm Jumeirah appears 2001–2006 and is recognisable
- [ ] colours do not jump between Landsat 7 and 8 (2013) or Landsat and Sentinel-2 (2016)

## Decision

**GO / NARROW / STOP**: ____

Criteria: `sand_fp < 0.05` and F1 > 0.8 on at least two areas, and the built-year map for Marina/Palm matches known history (Palm 2001–2006, Marina 2003–2010) ± one epoch.
If only the timelapse works: narrow to "timelapse + then/now" without built-year clicks.
