#!/bin/zsh
cd /Users/iaksenov/Documents/projects/sandtocity/code/pipeline
T=../!Temp/fine
( for y in 2000 2001 2002 2003 2004 2005 2006 2012 2013 2014 2015; do nice -n 10 uv run python scripts/country_layer.py $y --region dubai --tiles --look --pan --out $T/prev_$y.pmtiles > $T/prev.$y.log 2>&1; echo "dubai $y $(date +%T)"; done ) &
for y in 2009 2007 2008 2010 2011; do
  rm -rf ../data/dubai/fine_$y
  nice -n 10 uv run python scripts/layer_avnir.py build dubai $y > $T/avnir_build_dubai_$y.log 2>&1
  nice -n 10 uv run python scripts/country_layer.py $y --region dubai --tiles --look --pan --fine --out $T/prev_$y.pmtiles > $T/prev.$y.log 2>&1
  echo "dubai $y $(date +%T)"
done
wait
echo "dubai ready $(date +%T)"
