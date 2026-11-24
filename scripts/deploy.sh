#!/usr/bin/env bash
# Publish from the laptop: the same as the CI deploy job, for when CI is down or you are in a hurry.
# Usually a push to main is enough (.github/workflows/ci.yml).
#
#   scripts/media.sh r2    # new photos, frames or previews go to R2 first
#   scripts/deploy.sh      # then the site
#
# It publishes exactly the commit on origin/main, never the working tree: a separate worktree
# (../_worktrees/deploy by default) is moved to that commit. The build needs no media from this
# checkout (photos come from R2), only the env files, copied when the worktree has none.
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

[ -d "$wt" ] || git worktree add --detach "$wt" "$sha"
git -C "$wt" diff --quiet || die "$wt has edits to tracked files; look at them before deploying"
git -C "$wt" checkout -q --detach "$sha"
echo "→ deploying $(git log --oneline -1 "$sha")"

for env in .env.local .env.production.local; do
  if [ -f "$root/apps/web/$env" ] && [ ! -f "$wt/apps/web/$env" ]; then cp "$root/apps/web/$env" "$wt/apps/web/$env"; fi
done

cd "$wt"
pnpm install --frozen-lockfile --prefer-offline >/dev/null
node apps/web/scripts/check-media.mjs
cd apps/web
pnpm exec opennextjs-cloudflare build
node scripts/assets-ignore.mjs
pnpm exec opennextjs-cloudflare deploy
echo "✔ $sha is live. Check: swipe, Photos, About."
