#!/bin/zsh
cd /Users/iaksenov/Documents/projects/sandtocity/code/pipeline
T=../!Temp/fine
while pgrep -f "layer_avnir.py fetch" >/dev/null; do sleep 20; done
nice -n 10 uv run python scripts/layer_avnir.py fetch dubai >> $T/avnir.log 2>&1   # what failed, again
echo "fetched $(date +%T)"
nice -n 10 uv run python scripts/layer_avnir.py build dubai > $T/avnir_build.log 2>&1
echo "built $(date +%T)"
while pgrep -f "run.sh dubai" >/dev/null; do sleep 20; done
mkdir -p $T/out10
for y in 2007 2008 2009 2010 2011; do
  nice -n 10 uv run python scripts/country_layer.py $y --region dubai --tiles --look --pan --fine --out $T/out10/dubai_$y.pmtiles > $T/fine_$y.log 2>&1; echo "fine $y $(date +%T)"
done
# drawn before the seam fix
nice -n 10 uv run python scripts/country_layer.py 2000 --region dubai --tiles --look --pan --out $T/out/dubai_2000.pmtiles > $T/redo.log 2>&1
echo "all done $(date +%T)"
