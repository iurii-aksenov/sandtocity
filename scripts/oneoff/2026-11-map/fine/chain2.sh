#!/bin/zsh
# the north and the east: downloads first, the heavy part after Dubai
cd /Users/iaksenov/Documents/projects/sandtocity/code/pipeline
T=../!Temp/fine; mkdir -p $T/out10
wifi() { while ipconfig getsummary en0 | grep -q "IsExpensive : TRUE"; do sleep 120; done }
for r in north east; do
  for k in 1 2; do wifi; nice -n 10 uv run python scripts/layer_avnir.py fetch $r >> $T/avnir_$r.log 2>&1; done
  for y in {2000..2015}; do
    for k in 1 2 3; do wifi; nice -n 10 uv run python scripts/country_layer.py $y --region $r --tiles --pan --chunks-only > $T/$r.$y.pan.log 2>&1 && break; sleep 30; done
  done
  echo "$r downloaded $(date +%T)"
done
while pgrep -f "fine/chain1b.sh" >/dev/null; do sleep 30; done
for r in north east; do
  nice -n 10 uv run python scripts/layer_avnir.py build $r > $T/avnir_build_$r.log 2>&1
  for y in {2000..2015}; do
    if (( y >= 2007 && y <= 2011 )); then f=--fine; else f=; fi
    nice -n 10 uv run python scripts/country_layer.py $y --region $r --tiles --look --pan $f --out $T/out10/${r}_$y.pmtiles > $T/$r.$y.log 2>&1
  done
  echo "$r ready $(date +%T)"
done
