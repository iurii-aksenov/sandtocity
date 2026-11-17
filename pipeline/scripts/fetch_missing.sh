#!/usr/bin/env bash
# Download the winter composites that are still missing, and nothing else.
#
#   scripts/fetch_missing.sh dubai_creek saadiyat ...   (from pipeline/)
#
# Safe to stop and run again: a finished data/<area>/<sensor>/<sensor>_<year>.tif is skipped,
# a dropped connection is retried with a pause. Three downloads run at once.
set -uo pipefail

cd "$(dirname "$0")/.." || exit 1
data="../data"
# Override per run, space-separated; an empty list skips that sensor:
#   LANDSAT_YEARS="1986 1987 1988 1989" S2_YEARS="" scripts/fetch_missing.sh marina_palm
read -r -a landsat_years <<< "${LANDSAT_YEARS-1990 1995 2000 2002 2005 2008 2010 2013 2015}"
read -r -a s2_years <<< "${S2_YEARS-2016 2017 2018 2019 2020 2021 2022 2023 2024 2025 2026}"
jobs="${JOBS:-3}"

if [ "$#" -eq 0 ]; then
  echo "usage: scripts/fetch_missing.sh AREA [AREA ...]" >&2
  exit 2
fi

one() {
  local area=$1 sensor=$2 year=$3
  local out="$data/$area/$sensor/${sensor}_${year}.tif"
  local log="$data/$area/fetch.log"
  for attempt in 1 2 3 4 5; do
    if [ -s "$out" ]; then echo "ok    $area $sensor $year"; return 0; fi
    mkdir -p "$data/$area"
    if uv run sandtocity "$sensor" --area "$area" --years "$year" >>"$log" 2>&1; then
      if [ -s "$out" ]; then echo "done  $area $sensor $year"; else echo "none  $area $sensor $year (no usable scenes)"; fi
      return 0
    fi
    echo "retry $area $sensor $year ($attempt/5)"
    sleep $((60 * attempt))
  done
  echo "FAIL  $area $sensor $year, see $log"
}
export -f one
export data

for area in "$@"; do
  for y in "${landsat_years[@]+"${landsat_years[@]}"}"; do echo "$area landsat $y"; done
  for y in "${s2_years[@]+"${s2_years[@]}"}"; do echo "$area s2 $y"; done
done | xargs -P "$jobs" -L 1 bash -c 'one "$@"' _
