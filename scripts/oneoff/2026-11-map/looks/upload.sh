#!/bin/zsh
# uploads the files of upload.txt (paths under apps/web/public) to R2 one by one with wrangler
web=/Users/iaksenov/Documents/projects/sandtocity/code/apps/web; export web bucket=sandtocity-media
xargs -P 8 -I{} sh -c '
  f="$1"
  case "$f" in
    *.webp) ct=image/webp ;; *.avif) ct=image/avif ;; *.jpg) ct=image/jpeg ;; *.mp4) ct=video/mp4 ;; *.json) ct=application/json ;; *) ct=application/octet-stream ;;
  esac
  for i in 1 2 3 4; do
    "$web/node_modules/.bin/wrangler" r2 object put "$bucket/$f" --file "$web/public/$f" --remote \
      --content-type "$ct" --cache-control "public, max-age=86400" >/dev/null 2>&1 && exit 0
    sleep 3
  done
  echo "FAIL $f"' _ {} < "/Users/iaksenov/Documents/projects/sandtocity/code/!Temp/looks/upload.txt"
echo "upload done $(date +%T)"
