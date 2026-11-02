#!/usr/bin/env bash
# Refuse to commit files over 1 MB: rasters, tiles and videos belong in data/ (git-ignored) or R2.
set -euo pipefail
limit=$((1024 * 1024))
bad=0
for f in "$@"; do
  [ -f "$f" ] || continue
  size=$(wc -c < "$f")
  if [ "$size" -gt "$limit" ]; then
    echo "✖ $f is $((size / 1024)) KB (limit 1024 KB). Put data in data/ or R2, not git."
    bad=1
  fi
done
exit $bad
