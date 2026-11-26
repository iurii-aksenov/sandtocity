#!/bin/zsh
# after chain2: the winters of Landsat 7 with stripes again, without the dashes (pan.clean)
cd /Users/iaksenov/Documents/projects/sandtocity/code/pipeline
T=../!Temp/fine; mkdir -p $T/out11
draw() { nice -n 10 uv run python scripts/country_layer.py $2 --region $1 --tiles --look --pan ${=3} --out $T/out11/$1_$2.pmtiles > $T/$1.$2.b.log 2>&1; echo "$1 $2 $(date +%T)"; }
while pgrep -f "fine/chain2.sh" >/dev/null; do sleep 20; done
for r in dubai north; do for y in {2003..2012}; do if (( y>=2007 && y<=2011 )); then f=--fine; else f=; fi; draw $r $y "$f"; done; echo "$r again $(date +%T)"; done
