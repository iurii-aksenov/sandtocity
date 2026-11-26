#!/bin/bash
# put.sh <region> <years…>: uploads those tiles, 4 at a time
cd /Users/iaksenov/Documents/projects/sandtocity/code/apps/web
up(){ k=tiles/$1.pmtiles; for i in 1 2 3; do node_modules/.bin/wrangler r2 object put "sandtocity-media/$k" --file public/$k --remote --content-type application/octet-stream --cache-control "public, max-age=86400" >/dev/null 2>&1 && { echo "ok $1"; return; }; sleep 3; done; echo "FAIL $1"; }
export -f up
r=$1; shift; for y in "$@"; do echo ${r}_$y; done | xargs -P4 -I{} bash -c 'up {}'
