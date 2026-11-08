# Deploy

The site is a Next.js app on Cloudflare Workers via OpenNext. There is no database and no tile server of our own. Winter JPEGs, timelapse GIFs and the 27 archive photos ship inside the Worker assets (`apps/web/public/samples`, `apps/web/public/archive`, about 175 MB). They are **not in git**: they live on the laptop and in Google Drive. The sharp “Now” picture and the Photos basemap are Esri tiles loaded by the browser. Address search calls Nominatim from the Worker (`/api/geocode`).

Node **22 or newer**. Wrangler config is `apps/web/wrangler.jsonc` (name `sandtocity`). It deliberately has no account id and no secrets.

## What you need before the first publish

1. A Cloudflare account. This is the only login required to put the site on the internet.
2. The repo, with web dependencies installed: `pnpm install` from the root.
3. The media on disk. A fresh clone has only the JSON catalogues, so every frame and photo is missing. Restore them from Google Drive with `scripts/media.sh restore`, or rebuild the frames with `cd pipeline && uv sync && make web-samples` (needs `data/`; no API key, Planetary Computer and Earth Search are anonymous). Archive photos come only from Drive or `originals/`.
4. After a new `make web-samples`, run `scripts/media.sh backup` so Drive has the same frames as the site.

You do **not** need a Sentinel, Landsat, Esri, or Nominatim key for this deploy. Optional keys are listed in [data-sources.md](data-sources.md) and [TODO.md](TODO.md).

## Publish

From the repo root:

```bash
pnpm --filter web exec wrangler login
```

The first time this opens a browser and stores the OAuth token outside the repo. To deploy from CI instead, put `CLOUDFLARE_API_TOKEN` in the shell or the CI secret store, never in a file that is committed.

```bash
pnpm --filter web deploy
```

That builds with OpenNext and uploads the Worker. The URL looks like `https://sandtocity.<account>.workers.dev` until a custom domain is attached.

Check it: swipe opens, the right side is the live satellite, a year on the left is a winter JPEG, Photos shows pins, and an address inside the UAE flies to a point.

## sandtocity.com

1. Add the domain to the same Cloudflare account (the zone’s nameservers must be Cloudflare’s).
2. Workers → `sandtocity` → Settings → Domains & Routes → add `sandtocity.com` (and `www` if you want it).
3. Set the public site URL so share links and OG tags use it. In `apps/web/.env.local` (git-ignored) or in the Worker’s build env:

```bash
NEXT_PUBLIC_SITE_URL=https://sandtocity.com
```

This value is public. It is not a secret. Leave `NEXT_PUBLIC_TILES_URL` empty until a PMTiles mosaic exists.

Redeploy after changing it: `pnpm --filter web deploy`.

## Local check of the Workers build

```bash
pnpm --filter web preview
```

Day-to-day development stays `pnpm dev` (http://localhost:3000).

## What this deploy does not include

- A country-wide raster. Story tiles only. A national mosaic is a later R2 + PMTiles job and needs an R2 write token then, not now.
- Esri/Maxar pixels on our disk. If Esri blocks the tile URL, the “Now” side goes blank; the winter JPEGs still work.
- Secrets in the Worker. If one is ever required: `pnpm --filter web exec wrangler secret put NAME`, with a local copy in `apps/web/.dev.vars` (git-ignored).
