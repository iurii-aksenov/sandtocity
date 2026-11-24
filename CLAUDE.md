# Rules for agents in this repo

## Publish

Details: [docs/deploy.md](docs/deploy.md).

- **Media first, code second.** Photos, frames, previews and tiles are not in git. They go to R2 (`sandtocity-media`, `media.sandtocity.ae`) with `scripts/media.sh r2`, run on the laptop. If it changes `apps/web/og-site.version` (the site card's `?v=`), commit that file.
- **A push to `main` deploys.** The `deploy` job in `.github/workflows/ci.yml` runs after the checks. It needs the `CLOUDFLARE_API_TOKEN` secret. Without it the job is skipped, not failed. Redeploy without a commit: `gh workflow run ci`.
- **From the laptop:** `scripts/deploy.sh` on a clean, pushed `main`. It builds exactly `origin/main` in `../_worktrees/deploy` (created on the first run; safe to delete between deploys).
- Both deploys refuse to go out while any photo of `apps/web/public/archive/manifest.json` is missing in R2 (`apps/web/scripts/check-media.mjs`). Fix it with `scripts/media.sh r2`. Do not skip the check.
- **Never** run `pnpm run deploy` or `opennextjs-cloudflare deploy` in a working tree: it ships unfinished edits.
- Archive and author photos (`/archive/*`, `/about/*`) are served by `apps/web/worker.mjs` from R2 (binding `MEDIA`). The build has none of them. Do not add them back to the Worker assets.
- Roll back a bad version: `pnpm --filter web exec wrangler rollback`.
- Check after a deploy in a browser: Swipe, Photos (pictures load), About (portraits). `curl` gets 403 from bot protection on every page except `/`.

## GitHub

The active `gh` account on this Mac is a work one. `git push` works through a repo-local credential helper. For `gh` commands use `GH_TOKEN=$(gh auth token --user iurii-aksenov) gh ...`.
