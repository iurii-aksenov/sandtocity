#!/usr/bin/env bash
# Site media and rasters are not in git. They live on the laptop and are copied to
# Google Drive (Drive for desktop syncs the folder in the background).
#
#   scripts/media.sh backup    laptop → Drive (adds and updates, never deletes in Drive)
#   scripts/media.sh restore   Drive → laptop (fresh clone or new machine)
#   scripts/media.sh status    sizes on both sides
#
# Override the destination:  SANDTOCITY_MEDIA_DIR="/path/to/folder" scripts/media.sh backup
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
dest="${SANDTOCITY_MEDIA_DIR:-$HOME/Library/CloudStorage/GoogleDrive-you@example.com/My Drive/sandtocity-media}"

# What goes to Drive, relative to the repo root.
# - public/samples: winter JPEGs + GIFs (rebuild: cd pipeline && make web-samples)
# - public/archive, public/about: photos the site shows (archive comes from originals/)
# - originals: untouched Commons / NASA files, the only copy that is hard to re-fetch
# - data: GeoTIFF composites, hours of downloading to rebuild
paths=(
  apps/web/public/samples
  apps/web/public/archive
  apps/web/public/about
  originals
  data
)

need_dest() {
  local parent
  parent="$(dirname "$dest")"
  if [ ! -d "$parent" ]; then
    echo "✖ $parent not found. Install Google Drive for desktop or set SANDTOCITY_MEDIA_DIR." >&2
    exit 1
  fi
}

case "${1:-}" in
  backup)
    need_dest
    mkdir -p "$dest"
    for p in "${paths[@]}"; do
      [ -e "$root/$p" ] || continue
      mkdir -p "$dest/$p"
      echo "→ $p"
      rsync -a --exclude '.DS_Store' "$root/$p/" "$dest/$p/"
    done
    echo "✓ copied to $dest (Drive uploads in the background)"
    ;;
  restore)
    need_dest
    for p in "${paths[@]}"; do
      [ -e "$dest/$p" ] || continue
      mkdir -p "$root/$p"
      echo "← $p"
      rsync -a --exclude '.DS_Store' "$dest/$p/" "$root/$p/"
    done
    echo "✓ restored from $dest"
    ;;
  status)
    for p in "${paths[@]}"; do
      here=$(du -sh "$root/$p" 2>/dev/null | cut -f1 || true)
      there=$(du -sh "$dest/$p" 2>/dev/null | cut -f1 || true)
      printf "%-28s laptop %-6s drive %s\n" "$p" "${here:--}" "${there:--}"
    done
    ;;
  *)
    sed -n '2,10p' "$0"
    exit 1
    ;;
esac
