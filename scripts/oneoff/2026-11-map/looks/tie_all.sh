#!/bin/zsh
# north + east tied to Dubai per year: rs/ → rs2/, fields from rs2/, toned → tiles3/
set -e
C=/Users/iaksenov/Documents/projects/sandtocity/code; L="$C/!Temp/looks"; P=$C/pipeline/.venv/bin/python
cd /Users/iaksenov/Documents/projects/sandtocity/_worktrees/tone/pipeline; export PYTHONDONTWRITEBYTECODE=1 TONE_THREADS=12
mkdir -p "$L/rs2" "$L/tiles3"
for r in north east; do for y in {1986..2026}; do
  f=${r}_$y.pmtiles; [ -f "$L/rs2/$f" ] || nice -n 5 $P "$L/restretch.py" tie "$L/rs/$f" "$L/rs2/$f" "$L/ties_ne.json"
done; done
nice -n 5 $P scripts/build_tone.py "$L/rs2" north east
for r in north east; do nice -n 5 $P scripts/tone_layers.py "$L/rs2" "$L/tiles3" $r; done
echo "tie done $(date +%T)"
