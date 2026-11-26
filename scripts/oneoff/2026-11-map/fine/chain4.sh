#!/bin/zsh
# Abu Dhabi, a second stream: the last winters of Landsat alone
cd /Users/iaksenov/Documents/projects/sandtocity/code/pipeline
T=../!Temp/fine; r=abu_dhabi
for y in 2015 2014 2013 2012; do
  while ipconfig getsummary en0 | grep -q "IsExpensive : TRUE"; do sleep 120; done
  o=$T/out10/${r}_$y.pmtiles
  for k in 1 2 3; do nice -n 10 uv run python scripts/pan_tiles.py $r $y $o > $T/$r.$y.log 2>&1 && break; sleep 30; done
  echo "$r $y $(date +%T)"
done
