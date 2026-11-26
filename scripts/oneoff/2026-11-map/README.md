# One-off map scripts, 24–26 Nov 2026

Kept as the record of how the live map layers got their look. They are not part of the
pipeline: paths are absolute, some expect the `_worktrees/tone` worktree and the old
`!Temp/<folder>/` layout they ran from. Read them before re-running anything; adapt paths.

The built outputs these scripts wrote (tiles, fields, restretched layers) were not kept
on the laptop. A rebuild starts from the downloaded rasters in `data/` (copy in Google
Drive, `sandtocity-media/data`) and from the published tiles in R2 / Drive.

| Folder | What it did |
|---|---|
| `fine/` | Sharper layers: 15 m pan 2000–2015 and AVNIR-2 10 m 2007–2011 per region (`chain*.sh` queues, `av.py`), upload of finished tiles to R2 (`put.sh <region> <years…>`). |
| `looks/` | Colour: tone fields (`runtone.py`, `tone.py`), north/east/Abu Dhabi moved onto Dubai's stretch (`restretch.py` modes layer/detail/tie, `restretch_all.sh`, `restretch_ad.sh`), per-year ties to Dubai (`tie_all.sh`, `tie_ad.sh`, `ties_*.json`), place frames redrawn (`render*.sh`), audits (`audit.py`, `map_audit.py`). `look_*_oldstretch.json` are the region looks before the move. |
| `wk/` | Edge fades and holes: `refade.py` gave Dubai's opaque edge tiles their fade back; `adpan*.py`, `adholes.py` checks for Abu Dhabi's pan band; the rest are zoom/compare helpers. |
| `mapq/` | Map quality comparisons by year. |
| `drive/` | `backup.sh`: rclone copy of the region rasters to Google Drive. |

How the current colours work and which steps are in the pipeline: `docs/data-sources.md`.
Order that matters: layer tiles → `pipeline/scripts/build_tone.py` → `pipeline/scripts/tone_layers.py`
(it refuses already toned layers, so a re-tone starts from untoned tiles).
