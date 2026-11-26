#!/bin/zsh
# Abu Dhabi on its tiles, two streams: the winters without AVNIR-2, and AVNIR-2 with its five winters
cd /Users/iaksenov/Documents/projects/sandtocity/code/pipeline
T=../!Temp/fine; r=abu_dhabi; mkdir -p $T/out10
wifi() { while ipconfig getsummary en0 | grep -q "IsExpensive : TRUE"; do sleep 120; done }
room() { while [ $(df -g /System/Volumes/Data | awk 'NR==2{print $4}') -lt 20 ]; do sleep 300; done }
one() {  # year [fine]
  o=$T/out10/${r}_$1.pmtiles; [ -s $o ] && return
  for k in 1 2 3; do
    wifi; room; nice -n 10 uv run python scripts/pan_tiles.py $r $1 $o $2 > $T/$r.$1.log 2>&1 && break
    sleep 30
  done
  echo "$r $1 $(date +%T)"
}
: # downloads side by side
( for y in 2005 2000 2001 2002 2003 2004 2006 2012 2013 2014 2015; do one $y; done ) &
for k in 1 2; do wifi; room; nice -n 10 uv run python scripts/layer_avnir.py fetch $r >> $T/avnir_$r.log 2>&1; done
echo "$r avnir downloaded $(date +%T)"
while pgrep -f "fine/chain1b.sh|fine/chain2.sh" >/dev/null; do sleep 30; done
nice -n 10 uv run python scripts/layer_avnir.py build $r > $T/avnir_build_$r.log 2>&1
echo "$r avnir built $(date +%T)"
for y in 2010 2007 2008 2009 2011; do one $y fine; done
wait
echo "abu_dhabi ready $(date +%T)"
