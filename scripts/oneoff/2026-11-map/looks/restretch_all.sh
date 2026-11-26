#!/bin/zsh
# north + east onto Dubai's stretch: untoned layers → rs/, fields from rs/, toned → tiles2/, satellogic → rs/
set -e
C=/Users/iaksenov/Documents/projects/sandtocity/code; L="$C/!Temp/looks"; P=$C/pipeline/.venv/bin/python
U=$C/data/_replaced_2026-11-26/tiles_untoned; T=$C/apps/web/public/tiles
cd /Users/iaksenov/Documents/projects/sandtocity/_worktrees/tone/pipeline; export PYTHONDONTWRITEBYTECODE=1 TONE_THREADS=12
mkdir -p "$L/rs" "$L/tiles2"
for r in north east; do for y in {1986..2026}; do
  f=${r}_$y.pmtiles; [ -f "$L/rs/$f" ] && continue
  src=$T/$f; [ -f $U/$f ] && src=$U/$f
  nice -n 5 $P "$L/restretch.py" layer $src "$L/rs/$f"
done; done
for part in east west; do f=satellogic_2022_$part.pmtiles; [ -f "$L/rs/$f" ] || nice -n 5 $P "$L/restretch.py" detail $T/$f "$L/rs/$f"; done
nice -n 5 $P scripts/build_tone.py "$L/rs" north east
for r in north east; do nice -n 5 $P scripts/tone_layers.py "$L/rs" "$L/tiles2" $r; done
echo "restretch done $(date +%T)"
