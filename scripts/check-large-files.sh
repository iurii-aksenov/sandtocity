#!/usr/bin/env bash
# Refuse to commit files over 1 MB: rasters, tiles, videos and site media belong on the
# laptop and in Google Drive (scripts/media.sh), not in git.
set -euo pipefail
limit=$((1024 * 1024))
bad=0
for f in "$@"; do
  [ -f "$f" ] || continue
  size=$(wc -c < "$f")
  if [ "$size" -gt "$limit" ]; then
    echo "✖ $f is $((size / 1024)) KB (limit 1024 KB). Media goes to Google Drive via scripts/media.sh, not git."
    bad=1
  fi
done
exit $bad
