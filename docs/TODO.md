# TODO

Checked against the repo on 15 Nov 2026. **(you)** marks a step only the owner can do (an account, a payment, a key); the step-by-step guide for all of them, in Russian, is [ru/launch.md](ru/launch.md). Data sources and licences: [data-sources.md](data-sources.md). How to publish: [deploy.md](deploy.md).

## Keys to get

Nothing below is required to run `pnpm dev` or to rebuild the winter frames.

- [ ] **(you) Cloudflare account** with two-factor login, then `pnpm --filter web exec wrangler login`. Required to publish. Token stays out of git. [ru/launch.md](ru/launch.md) step 1.
- [ ] **(you) Domain** `sandtocity.ae`: Cloudflare does not sell `.ae`, so buy it from a `.ae` registrar and point its nameservers at Cloudflare; then `NEXT_PUBLIC_SITE_URL=https://sandtocity.ae` and redeploy. Step 2.
- [ ] **Copernicus Data Space S3 keys** (`CDSE_S3_ACCESS_KEY`, `CDSE_S3_SECRET_KEY` in `pipeline/.env`) only as a fallback. Get them at https://eodata-s3keysmanager.dataspace.copernicus.eu after a CDSE account. Use with `SANDTOCITY_BACKEND=cdse` if Earth Search and Planetary Computer are both down. The frames already on disk did not need this.
- [ ] **(you) Cloudflare R2 bucket `sandtocity-media`** for the winter frames, with the domain `media.sandtocity.ae`, a CORS rule and an R2 token for `rclone` (kept in rclone's config on the laptop, never in the repo). Step 4. The country mosaic, later, goes to R2 too (`pipeline/.env.example`).
- [ ] **Flickr API key** only if we go hunting for more geotagged photos. It does not grant a download right; each file still needs an open licence. Not wired.
- [ ] **(you) ArcGIS Location Platform key** before a public launch — the primary “Now” picture. Free developer account at [location.arcgis.com](https://location.arcgis.com), same World Imagery. Set the spending cap to $0. Free tier is 2 million tiles a month or 1,000 sessions (one session is one visitor and unlimited tiles for 12 hours); sessions are the predictable choice for a public map. Restrict the key to the site domain and keep it out of git. The key lets the browser request live tiles legally. Downloading them into `public/` or R2 stays forbidden. The open `server.arcgisonline.com` URL without a key is not a licence.
- [ ] **One fallback key: Mapbox Satellite or MapTiler Satellite**, not both. When the Esri free quota runs out, switch the whole basemap to the fallback URL and change the on-map credit to that provider. Do not mix tiles from different providers in one picture: the quotas do not add up, and the pictures are from different days. Restrict this key to the site domain and keep it out of git too.

## Publish

- [ ] **Wire the “Now” picture to these keys** before a public launch. The map currently calls the open `server.arcgisonline.com` URL with no key. Primary URL is ArcGIS Location Platform; fallback is whichever of Mapbox or MapTiler we picked. The credit on screen names the provider whose tiles are visible. Terms: [stack.md](stack.md#risk-1-licence-of-the-now-picture).
- [ ] **(you) Cloudflare Web Analytics**: the page loads the beacon as soon as `NEXT_PUBLIC_CF_BEACON_TOKEN` is set (`app/[lang]/layout.tsx`). Get the token, add it, redeploy. How to read the numbers: [ru/launch.md](ru/launch.md) step 6.
- [x] **Frames for mobile data** (15 Nov 2026): the page shows WebP (60 MB instead of 103 MB of JPEG for 406 frames), `/places` uses one 30–40 KB thumbnail per place (about 1 MB for the page instead of 10–15 MB, lazy-loaded), and Animate preloads the next winter. JPEG stays for downloads, link previews and search engines.

- [ ] **(you)** Deploy the Worker (`pnpm --filter web deploy`) and run the checklist in [ru/launch.md](ru/launch.md) step 3.
- [ ] **(you) Move the frames to R2 when needed**: frames are 194 MB in 888 files and the whole `public/` 299 MB, just under the ~300 MB in [stack.md](stack.md#when-to-move-to-r2). Wrangler only uploads changed assets, so there is no rush: move before adding more places, to update frames without a deploy, or for the country mosaic. Code is ready: `scripts/media.sh r2` uploads `public/samples`, `NEXT_PUBLIC_MEDIA_URL=https://media.sandtocity.ae` makes the site load frames from there, and `pnpm deploy` then leaves `public/samples` out of the Worker (`apps/web/scripts/assets-ignore.mjs`). Rollback: remove the variable and redeploy. Step 4.
- [x] `scripts/media.sh backup` ran on 15 Nov 2026: Google Drive holds the frames, archive photos (with both About portraits), `originals/` and `data/`. Run it again after every `make web-samples`.
- [x] **Timelapse is MP4, not GIF** (16 Nov 2026): 0.6–2.1 MB per place instead of 8–13 MB, 29 MB for all 25 instead of 184 MB. Instagram, WhatsApp and Telegram take MP4 as a video; Instagram does not take GIF files. Encoded with the ffmpeg from `imageio-ffmpeg` (`write_mp4` in `pipeline/scripts/export_web_samples.py`).

## Data still missing, and why

- [x] **14 landmark tiles** on the site since 15 Nov 2026 (Deira and Old Dubai with Creek Harbour, Sobha Hartland, City Walk / The World, JVC, International City + Silicon Oasis, Arabian Ranches, Saadiyat, Yas, Al Ain, Masdar City + the airport, University City + Aljada, Al Zorah, Al Marjan, Mina Al Arab): all 280 winters downloaded, frames checked by eye, rejected years in `export_web_samples.SKIP_YEARS`. Saadiyat and City Walk / The World have no frame between 2002 and 2015 (Landsat 7 stripes), so the reclamation of The World is not in their timelapse.
- [ ] **Winter 2027** (from 1 Nov 2026). Do not composite it yet.
- [ ] **1980 MSS** for Dubai South, Palm Jebel Ali, Abu Dhabi Corniche. The Landsat archive has no scene there. Nothing to download.
- [x] **Landsat 7-only years 2004–2012** are on the site when the winter median has at least 8 scenes and full coverage: the gaps move between passes and the median fills them (`pipeline/scripts/export_web_samples.py`, `L7_MIN_SCENES`). Marina + Palm now has 2004, 2005, 2006, 2010, 2011, 2012; Dubai South, Dubai Hills and Palm Jebel Ali have 2005 and 2010.
- [ ] **Still no 2001–2014 frame** for Downtown and Abu Dhabi Corniche, and only 2010 for the five northern tiles: their Landsat 7 winters have 4–5 scenes, so stripes stay. Fix: fetch every Landsat 7 scene of those winters (and the neighbouring winter) and re-run `make landsat`, then `make web-samples`. Downtown 2010 also holds only 7 % valid pixels.
- [ ] **UAE 30 cm** (`UAE_30cm_Imagery` on FGIC NSDI). Recheck when the service is actually started, then read the licence before displaying it. It was “not started” on 8 Nov 2026.
- [ ] **Night lights of the whole UAE** from NOAA VIIRS / DMSP (public domain, no key, about 500 m). A lights timelapse, not a sharper villa photo. Sources are listed in [data-sources.md](data-sources.md).
- [ ] **Dubai Pulse building tables** only after the licence stops saying “not specified”. Do not treat that as permission.
- [ ] **MBRSC 0.7 m mosaics** stay out. They are free for UAE government bodies, not an open licence for this site. The CC0 Humans-in-the-Loop set is 72 small tiles, not a basemap.
- [ ] **Sentinel-1 / WorldCover / WSF** for the six emirates that only have the story optical frames. Needed only if built-year training comes back. It is paused: sand false positives were too high.
- [ ] **Own Nominatim** (or another geocoder) before the site is busy. The public server allows about one request per second and is not a production dependency.

## Product

- [ ] Colour still jumps on Landsat 7 2004–2006 (brighter than the years around them). The dark, blotchy Sentinel-2 2016 composites were removed on 16 Nov 2026 wherever they looked off (the four northern tiles, Fujairah and every landmark tile; see `SKIP_YEARS`), as was Fujairah 2010 with its cloud-mask holes. TM/ETM+ and OLI already get separate stretches (`gif._stretch_group`); next step is per-frame matching to the newest frame.

- [ ] Country mosaic as PMTiles. Do not `make all AREA=uae` on a laptop.
- [ ] Built-year “click your villa” stays off until `sand_fp` is actually under 5 %.
- [ ] Animate plays our own frames (WebP), not the live Esri picture. That is intentional.
- [ ] Share on real devices: the iOS share sheet with picture + link already works in the simulator; still check Android Chrome / Samsung Internet, Copy, and Instagram via the share sheet.
- [x] Per-place share picture: `apps/web/scripts/og-images.mjs` draws one per place and year pair before every build (about 400 for 25 places; previews of years taken off the site are deleted), so a shared link previews the frame itself.
- [ ] **(you)** Native speakers check the Arabic, Hindi, Urdu, Chinese, Spanish and French texts (`messages.ts`, `photo-copy.ts`). They were written and proof-read without one.
