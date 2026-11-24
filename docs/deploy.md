# Deploy

The site is a Next.js app on Cloudflare Workers via OpenNext. There is no database and no tile server of our own. Winter frames, link previews and country tiles are served from R2 (`media.sandtocity.ae`); archive and author photos are in the same bucket and the Worker serves them under `/archive/*` and `/about/*` (`worker.mjs`, binding `MEDIA`). None of it is **in git**: it lives on the laptop and in Google Drive, and goes to R2 with `scripts/media.sh r2`. The Worker itself is built from git alone, so CI can build and deploy it. The sharp “Now” picture and the Photos basemap are Esri tiles loaded by the browser. Address search calls Nominatim from the Worker (`/api/geocode`).

Node **22 or newer**. Wrangler config is `apps/web/wrangler.jsonc` (name `sandtocity`). It deliberately has no account id and no secrets.

> Step-by-step owner guide (Cloudflare account, domain, publish, frames to R2 with `NEXT_PUBLIC_MEDIA_URL`, analytics (Cloudflare automatic setup, no token), how to read the numbers): [ru/launch.md](ru/launch.md), in Russian.

## What you need before the first publish

1. A Cloudflare account. This is the only login required to put the site on the internet.
2. The repo, with web dependencies installed: `pnpm install` from the root.
3. The media on disk. A fresh clone has only the JSON catalogues, so every frame and photo is missing. Restore them from Google Drive with `scripts/media.sh restore`, or rebuild the frames with `cd pipeline && uv sync && make web-samples` (needs `data/`; no API key, Planetary Computer and Earth Search are anonymous). Archive photos come only from Drive or `originals/`.
4. After a new `make web-samples`, run `scripts/media.sh backup` so Drive has the same frames as the site.

You do **not** need a Sentinel, Landsat, Esri, or Nominatim key for this deploy. Optional keys are listed in [data-sources.md](data-sources.md) and [TODO.md](TODO.md).

## Publish

From the repo root:

Push to `main`. The `deploy` job in `.github/workflows/ci.yml` runs after the checks pass: it checks that every photo of `public/archive/manifest.json` (original, thumbnail, cover) and both author portraits are in R2, builds with OpenNext and uploads the Worker. One deploy at a time; a newer push waits for the running one. Redeploy the current `main` without a commit: `gh workflow run ci`.

New photos or a redrawn site card: `scripts/media.sh r2` first, then push. The script also writes `apps/web/og-site.version` (the card's `?v=`); commit it when it changes. A push before the upload fails the deploy with the list of missing files, and the site stays as it was.

GitHub secrets the job needs (Settings → Secrets and variables → Actions): `CLOUDFLARE_API_TOKEN` (template **Edit Cloudflare Workers**, this account only), `CLOUDFLARE_ACCOUNT_ID`, and the build values from `apps/web/.env.production.local` / `.env.local`: `NEXT_PUBLIC_MEDIA_URL` (required), `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SATELLITE_PROVIDER`, `NEXT_PUBLIC_TILES_URL`, `NEXT_PUBLIC_ARCGIS_KEY`, `NEXT_PUBLIC_MAPBOX_TOKEN`, `NEXT_PUBLIC_CF_BEACON_TOKEN`. A changed value goes live with the next deploy.

From the laptop, the same deploy without CI: `scripts/media.sh r2` (media) and `scripts/deploy.sh` (site). The script publishes exactly the pushed `origin/main` from the worktree `../_worktrees/deploy`, never the working tree, and runs the same R2 check. Needs `wrangler login` once.

Do not run `pnpm --filter web run deploy` on the laptop: it ships whatever is on disk, unfinished edits included. Roll back a bad version: `pnpm --filter web exec wrangler rollback`.

Check it: swipe opens, the right side is the live satellite, a year on the left is a winter JPEG, Photos shows pins, and an address inside the UAE flies to a point.

## sandtocity.ae

1. Add the domain to the same Cloudflare account (the zone’s nameservers must be Cloudflare’s).
2. Workers → `sandtocity` → Settings → Domains & Routes → add `sandtocity.ae` (and `www` if you want it).
3. Set the public site URL so share links and OG tags use it. In `apps/web/.env.local` (git-ignored) or in the Worker’s build env:

```bash
NEXT_PUBLIC_SITE_URL=https://sandtocity.ae
```

This value is public. It is not a secret. Leave `NEXT_PUBLIC_TILES_URL` empty until a PMTiles mosaic exists.

Redeploy after changing it: update the `NEXT_PUBLIC_SITE_URL` secret in GitHub, then `gh workflow run ci`.

4. Close the `workers.dev` address: add `"workers_dev": false` to `apps/web/wrangler.jsonc` and redeploy. Do it only after the domain opens the site, otherwise the site has no address at all.

## Protection against bots and quota abuse

Money is not at risk on the **Workers Free** plan: past 100,000 requests a day the site answers with error 1027 until midnight UTC, and no bill comes. Requests for files in `public/` (frames, videos, photos) are static assets and do not count. If you ever move to Workers Paid, set a usage notification in Billing first.

Already in the code:

- `/api/geocode` allows 20 lookups per visitor IP per minute (`ratelimits` → `GEOCODE_LIMITER` in `wrangler.jsonc`) and keeps answers for a day in the edge cache, so the same address never reaches Nominatim or Makani twice. The cache works only on the custom domain, not on `workers.dev`. On the Worker, a missing limiter or a missing visitor IP answers 429 instead of calling upstream. A browser request that says it comes from another site answers 403. `next dev` has no binding, so local search stays open.
- `preview_urls: false`: no public preview copy of every version.
- `robots.txt` closes `/api/` to everyone. The rest of the site is open to search engines and AI crawlers on purpose (GEO): being quoted by ChatGPT, Claude, Perplexity or Google AI Overviews is reach. Only polite bots obey it.

In the Cloudflare dashboard, once `sandtocity.ae` is a zone in the account (free plan):

1. **Security → Bots**: turn on **Bot Fight Mode**. Leave **Block AI bots** off: it would hide the site from AI answers, the opposite of `robots.txt`.
2. **Security → WAF → Rate limiting rules**: one rule, path starts with `/api/`, 30 requests per 10 seconds per IP → Block. A second layer in front of the Worker. The "Page rate limit" rule (300 per minute → Managed Challenge) must leave out `media.sandtocity.ae` (`and http.host ne "media.sandtocity.ae"`): every PMTiles tile is its own range request, so playing the years or zooming makes hundreds a minute, and a challenge answer has no CORS header, so the tiles fail and the map goes blurry and patchy.
3. **Scrape Shield → Hotlink Protection**: on, so other sites cannot embed the frames and videos directly.
4. Under attack: **Overview → Under Attack Mode**, one switch, turn it off afterwards.

Accounts: two-factor login (app or key, not SMS) on Cloudflare, GitHub and Google (Drive holds `originals/`). Deploy tokens for CI: **Edit Cloudflare Workers** on this one account only, never the Global API Key.

## Local check of the Workers build

```bash
pnpm --filter web preview
```

Day-to-day development stays `pnpm dev` (http://localhost:3000).

## What this deploy does not include

- A country-wide raster. Story tiles only. A national mosaic is a later R2 + PMTiles job and needs an R2 write token then, not now.
- Esri/Maxar pixels on our disk. If Esri blocks the tile URL, the “Now” side goes blank; the winter JPEGs still work.
- Secrets in the Worker. If one is ever required: `pnpm --filter web exec wrangler secret put NAME`, with a local copy in `apps/web/.dev.vars` (git-ignored).
