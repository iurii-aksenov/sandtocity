#!/bin/zsh
# Abu Dhabi: the striped winters without AVNIR-2 again, after chain3, with the final pan.clean
cd /Users/iaksenov/Documents/projects/sandtocity/code/pipeline
T=../!Temp/fine; mkdir -p $T/out11
while pgrep -f "fine/chain3.sh" >/dev/null; do sleep 30; done
for y in 2003 2004 2005 2006 2012; do
  for k in 1 2 3; do
    while ipconfig getsummary en0 | grep -q "IsExpensive : TRUE"; do sleep 120; done
    nice -n 10 uv run python scripts/pan_tiles.py abu_dhabi $y $T/out11/abu_dhabi_$y.pmtiles > $T/abu_dhabi.$y.b.log 2>&1 && break; sleep 30
  done
  echo "abu_dhabi $y $(date +%T)"
done
echo "abu_dhabi again ready"
