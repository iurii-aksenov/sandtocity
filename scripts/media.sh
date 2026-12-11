#!/usr/bin/env bash
# Site media and rasters are not in git. They live on the laptop and are copied to
# Google Drive (Drive for desktop syncs the folder in the background).
#
#   scripts/media.sh backup    laptop → Drive (adds and updates, never deletes in Drive)
#   scripts/media.sh restore   Drive → laptop (fresh clone or new machine)
#   scripts/media.sh status    sizes on both sides
#   scripts/media.sh r2        public/samples, og, tiles, archive and about → Cloudflare R2 (the site serves them from there)
#
# Override the destination:  SANDTOCITY_MEDIA_DIR="/path/to/folder" scripts/media.sh backup
# R2: uses an rclone remote named "r2" if configured, otherwise Wrangler (`wrangler login`, no key).
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
# Default: the first Google Drive for desktop account on this Mac.
drive_root="$(ls -d "$HOME"/Library/CloudStorage/GoogleDrive-* 2>/dev/null | head -1 || true)"
dest="${SANDTOCITY_MEDIA_DIR:-${drive_root:-$HOME/Google Drive}/My Drive/sandtocity-media}"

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
    # Archive and author photos go too: CI builds the site without them, the Worker reads them from R2.
    # Push the commit only after this: CI refuses to deploy while a photo of the manifest is missing in R2.
    bucket="${SANDTOCITY_R2_BUCKET:-sandtocity-media}"
    (cd "$root/apps/web" && node scripts/archive-thumbs.mjs && node scripts/small-images.mjs)
    # The site card's ?v= (next.config.ts): the hash of the card now in R2. Commit the file if it changed.
    og_version() {
      local card="$root/apps/web/public/og/site.jpg"
      [ -f "$card" ] && md5 -q "$card" | cut -c1-8 > "$root/apps/web/og-site.version"
      return 0
    }
    if command -v rclone >/dev/null && rclone listremotes | grep -qx "r2:"; then
      rclone copy "$root/apps/web/public/samples" "r2:$bucket/samples" \
        --exclude '.DS_Store' --exclude 'catalog.json' \
        --header-upload "Cache-Control: public, max-age=86400" \
        --transfers 8 --progress
      rclone copy "$root/apps/web/public/og" "r2:$bucket/og" \
        --exclude '.DS_Store' --header-upload "Cache-Control: public, max-age=86400" --transfers 8 --progress
      [ -d "$root/apps/web/public/tiles" ] && rclone copy "$root/apps/web/public/tiles" "r2:$bucket/tiles" \
        --header-upload "Cache-Control: public, max-age=86400" --progress
      for d in archive about; do
        rclone copy "$root/apps/web/public/$d" "r2:$bucket/$d" \
          --exclude '.DS_Store' --exclude 'manifest.json' --header-upload "Cache-Control: public, max-age=86400" --transfers 8 --progress
      done
      og_version
      echo "✓ uploaded to r2:$bucket (rclone)"
      exit 0
    fi
    # No rclone remote: upload with Wrangler, which uses the `wrangler login` session, so no
    # R2 access key is needed. Only files changed since the last successful run (the stamp).
    web="$root/apps/web"
    stamp="$web/.r2-uploaded"
    list="$(mktemp)"
    (cd "$web/public" && dirs="samples"; for d in og tiles archive about; do [ -d "$d" ] && dirs="$dirs $d"; done; if [ -f "$stamp" ]; then find $dirs -type f -newer "$stamp"; else find $dirs -type f; fi) \
      | grep -v -e '\.DS_Store$' -e '/catalog\.json$' -e '^archive/manifest\.json$' > "$list" || true
    total=$(wc -l < "$list" | tr -d ' ')
    [ "$total" = 0 ] && { og_version; echo "✓ nothing new to upload"; rm -f "$list"; exit 0; }
    echo "→ $total files to r2:$bucket via wrangler (8 at a time)"
    export bucket web
    failed=$(xargs -P 8 -I{} sh -c '
      f="$1"
      case "$f" in
        *.webp) ct=image/webp ;; *.avif) ct=image/avif ;; *.jpg|*.jpeg) ct=image/jpeg ;; *.png) ct=image/png ;;
        *.mp4) ct=video/mp4 ;; *.gif) ct=image/gif ;; *) ct=application/octet-stream ;;
      esac
      for i in 1 2 3; do
        "$web/node_modules/.bin/wrangler" r2 object put "$bucket/$f" --file "$web/public/$f" --remote \
          --content-type "$ct" --cache-control "public, max-age=86400" >/dev/null 2>&1 && exit 0
        sleep 2
      done
      echo "FAIL $f"' _ {} < "$list")
    rm -f "$list"
    if [ -n "$failed" ]; then echo "$failed" >&2; echo "✖ some uploads failed, run again" >&2; exit 1; fi
    touch "$stamp"
    og_version
    echo "✓ uploaded $total files to r2:$bucket (wrangler)"
    ;;
  *)
    sed -n '2,11p' "$0"
    exit 1
    ;;
esac
