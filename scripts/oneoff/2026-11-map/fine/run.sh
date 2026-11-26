#!/bin/zsh
# region years... : 15 m layers into !Temp/fine/out, never over a phone's hotspot
cd /Users/iaksenov/Documents/projects/sandtocity/code/pipeline
out=../!Temp/fine/out; mkdir -p $out
region=$1; shift
for y in $@; do
  t=$out/${region}_$y.pmtiles
  [ -s $t ] && continue
  while ipconfig getsummary en0 | grep -q "IsExpensive : TRUE"; do echo "$(date +%T) hotspot, waiting"; sleep 120; done
  for k in 1 2 3; do
    echo "=== $region $y $(date +%T) try $k"
    nice -n 10 uv run python scripts/country_layer.py $y --region $region --tiles --look --pan --out $t.part 2>&1 > ../!Temp/fine/last.log; grep -E "pan [0-9]|Error|→" ../!Temp/fine/last.log; [ -s $t.part ] && mv $t.part $t && break
    sleep 20
  done
done
echo "=== finished $(date +%T)"
