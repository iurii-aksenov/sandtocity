#!/usr/bin/env bash
# Publish the site: exactly the commit on origin/main, never the working tree.
#
#   scripts/deploy.sh
#
# 1. This checkout must be on main, with no uncommitted changes to tracked files, and pushed.
# 2. A separate worktree (../_worktrees/deploy by default) is moved to that commit, so edits in
#    progress here never reach the site.
# 3. Media that is not in git (public/archive, public/about) is copied there from this checkout;
#    env files are copied only if the worktree has none.
# 4. Build, check that the photos are in the bundle, upload (pnpm run deploy).
#
# Override the worktree:  SANDTOCITY_DEPLOY_DIR=/path scripts/deploy.sh
set -euo pipefail

die() { echo "✖ $*" >&2; exit 1; }

root="$(cd "$(dirname "$0")/.." && pwd)"
wt="${SANDTOCITY_DEPLOY_DIR:-$(cd "$root/.." && pwd)/_worktrees/deploy}"
cd "$root"

[ "$(git branch --show-current)" = main ] || die "switch to main first"
if ! git diff --quiet || ! git diff --cached --quiet; then die "commit or set aside your changes first (git status)"; fi
git fetch -q origin main
[ "$(git rev-parse HEAD)" = "$(git rev-parse origin/main)" ] || die "main and origin/main differ: pull or push first"
sha="$(git rev-parse --short HEAD)"

if [ ! -d "$wt" ]; then
  echo "→ creating deploy worktree at $wt"
  git worktree add --detach "$wt" "$sha"
fi
git -C "$wt" diff --quiet || die "$wt has edits to tracked files; look at them before deploying"
git -C "$wt" checkout -q --detach "$sha"
echo "→ deploying $(git log --oneline -1 "$sha")"

# Media the build ships inside the Worker. Frames, link previews and tiles live in R2 (scripts/media.sh r2).
for dir in apps/web/public/archive apps/web/public/about; do
  [ -d "$root/$dir" ] || die "$dir is missing here: scripts/media.sh restore"
  rsync -a "$root/$dir/" "$wt/$dir/"
done
# The site card's hash becomes its ?v= (next.config.ts), so messengers fetch a redrawn card again.
# Only the hash is read here: public/og is not uploaded with the Worker (assets-ignore), it lives in R2.
if [ -f "$root/apps/web/public/og/site.jpg" ]; then
  mkdir -p "$wt/apps/web/public/og"
  cp "$root/apps/web/public/og/site.jpg" "$wt/apps/web/public/og/site.jpg"
fi
for env in .env.local .env.production.local; do
  if [ -f "$root/apps/web/$env" ] && [ ! -f "$wt/apps/web/$env" ]; then
    cp "$root/apps/web/$env" "$wt/apps/web/$env"
  fi
done

cd "$wt"
pnpm install --frozen-lockfile --prefer-offline >/dev/null
cd apps/web
pnpm exec opennextjs-cloudflare build
node scripts/assets-ignore.mjs

# The failure that already happened once: a build without the archive photos.
photos=$(find .open-next/assets/archive/thumb -name '*.webp' 2>/dev/null | wc -l | tr -d ' ')
[ "$photos" -gt 0 ] || die "no archive thumbnails in the build; nothing uploaded"
ls .open-next/assets/about/*.jpg >/dev/null 2>&1 || die "no author photos in the build; nothing uploaded"

pnpm exec opennextjs-cloudflare deploy
echo "✔ $sha is live ($photos archive photos). Check: swipe, Photos, a place search."
