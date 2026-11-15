#!/usr/bin/env bash
# Site media and rasters are not in git. They live on the laptop and are copied to
# Google Drive (Drive for desktop syncs the folder in the background).
#
#   scripts/media.sh backup    laptop → Drive (adds and updates, never deletes in Drive)
#   scripts/media.sh restore   Drive → laptop (fresh clone or new machine)
#   scripts/media.sh status    sizes on both sides
#   scripts/media.sh r2        public/samples → Cloudflare R2 (the site serves frames from there)
#
# Override the destination:  SANDTOCITY_MEDIA_DIR="/path/to/folder" scripts/media.sh backup
# R2 needs an rclone remote named "r2" (rclone config, once) and a bucket: docs/ru/launch.md.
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
  r2)
    # Copies new and changed frames, deletes nothing in the bucket. Frames keep their year
    # as the file name, so a re-export must not be cached forever: one day.
    bucket="${SANDTOCITY_R2_BUCKET:-sandtocity-media}"
    command -v rclone >/dev/null || { echo "✖ rclone not found: brew install rclone" >&2; exit 1; }
    rclone listremotes | grep -qx "r2:" || { echo "✖ no rclone remote \"r2\": see docs/ru/launch.md" >&2; exit 1; }
    rclone copy "$root/apps/web/public/samples" "r2:$bucket/samples" \
      --exclude '.DS_Store' --exclude 'catalog.json' \
      --header-upload "Cache-Control: public, max-age=86400" \
      --transfers 8 --progress
    echo "✓ uploaded to r2:$bucket/samples"
    ;;
  *)
    sed -n '2,11p' "$0"
    exit 1
    ;;
esac
