#!/bin/zsh
# Abu Dhabi onto Dubai's stretch: public untoned layers → rs/, satellogic (AD parts) → rs_ad/
set -e
C=/Users/iaksenov/Documents/projects/sandtocity/code; L="$C/!Temp/looks"; P=$C/pipeline/.venv/bin/python
T=$C/apps/web/public/tiles
cd /Users/iaksenov/Documents/projects/sandtocity/_worktrees/tone/pipeline; export PYTHONDONTWRITEBYTECODE=1 SRC_REGION=abu_dhabi
mkdir -p "$L/rs" "$L/rs_ad"
for y in {1986..2026}; do
  f=abu_dhabi_$y.pmtiles; [ -f "$L/rs/$f" ] || nice -n 5 $P "$L/restretch.py" layer $T/$f "$L/rs/$f"
done
for part in east west; do f=satellogic_2022_$part.pmtiles; [ -f "$L/rs_ad/$f" ] || nice -n 5 $P "$L/restretch.py" detail $T/$f "$L/rs_ad/$f"; done
echo "restretch ad done $(date +%T)"
