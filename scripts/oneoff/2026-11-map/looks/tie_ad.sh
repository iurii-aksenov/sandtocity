#!/bin/zsh
# Abu Dhabi tied to Dubai per year: rs/ → rs2/, fields from rs2/, toned → tiles3/
set -e
C=/Users/iaksenov/Documents/projects/sandtocity/code; L="$C/!Temp/looks"; P=$C/pipeline/.venv/bin/python
cd /Users/iaksenov/Documents/projects/sandtocity/_worktrees/tone/pipeline; export PYTHONDONTWRITEBYTECODE=1 TONE_THREADS=12
mkdir -p "$L/rs2" "$L/tiles3"
for y in {1986..2026}; do
  f=abu_dhabi_$y.pmtiles; [ -f "$L/rs2/$f" ] || nice -n 5 $P "$L/restretch.py" tie "$L/rs/$f" "$L/rs2/$f" "$L/ties_ad.json"
done
mkdir -p $C/data/_replaced_2026-11-26/tone_ad_old; cp -pn $C/data/abu_dhabi/tone/*.npz $C/data/_replaced_2026-11-26/tone_ad_old/ 2>/dev/null || true
nice -n 5 $P scripts/build_tone.py "$L/rs2" abu_dhabi
nice -n 5 $P scripts/tone_layers.py "$L/rs2" "$L/tiles3" abu_dhabi
echo "tie ad done $(date +%T)"
