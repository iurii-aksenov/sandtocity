# TODO

Checked against the repo on 15 Nov 2026. Data sources and licences: [data-sources.md](data-sources.md). How to publish: [deploy.md](deploy.md).

## Keys to get

Nothing below is required to run `pnpm dev` or to rebuild the winter frames.

- [ ] **Cloudflare account**, then `pnpm --filter web exec wrangler login`. Required to publish. Token stays out of git. Steps: [deploy.md](deploy.md).
- [ ] **Domain** `sandtocity.ae` on that same Cloudflare account, then set `NEXT_PUBLIC_SITE_URL=https://sandtocity.ae` and redeploy.
- [ ] **Copernicus Data Space S3 keys** (`CDSE_S3_ACCESS_KEY`, `CDSE_S3_SECRET_KEY` in `pipeline/.env`) only as a fallback. Get them at https://eodata-s3keysmanager.dataspace.copernicus.eu after a CDSE account. Use with `SANDTOCITY_BACKEND=cdse` if Earth Search and Planetary Computer are both down. The frames already on disk did not need this.
- [ ] **Cloudflare R2** write token (one bucket) only when the country mosaic is built. Not used by the current site. Variables are already named in `pipeline/.env.example`.
- [ ] **Flickr API key** only if we go hunting for more geotagged photos. It does not grant a download right; each file still needs an open licence. Not wired.
- [ ] **ArcGIS Location Platform key** before a public launch — the primary “Now” picture. Free developer account at [location.arcgis.com](https://location.arcgis.com), same World Imagery. Set the spending cap to $0. Free tier is 2 million tiles a month or 1,000 sessions (one session is one visitor and unlimited tiles for 12 hours); sessions are the predictable choice for a public map. Restrict the key to the site domain and keep it out of git. The key lets the browser request live tiles legally. Downloading them into `public/` or R2 stays forbidden. The open `server.arcgisonline.com` URL without a key is not a licence.
- [ ] **One fallback key: Mapbox Satellite or MapTiler Satellite**, not both. When the Esri free quota runs out, switch the whole basemap to the fallback URL and change the on-map credit to that provider. Do not mix tiles from different providers in one picture: the quotas do not add up, and the pictures are from different days. Restrict this key to the site domain and keep it out of git too.

## Publish

- [ ] **Wire the “Now” picture to these keys** before a public launch. The map currently calls the open `server.arcgisonline.com` URL with no key. Primary URL is ArcGIS Location Platform; fallback is whichever of Mapbox or MapTiler we picked. The credit on screen names the provider whose tiles are visible. Terms: [stack.md](stack.md#risk-1-licence-of-the-now-picture).
- [ ] Cloudflare Web Analytics (free, cookie-less) to check devices, countries and the share order.
- [ ] Frames to WebP, timelapse to MP4/WebM (mobile data).

- [ ] Deploy the Worker (`pnpm --filter web deploy`) and click through Swipe, Animate, Photos, and one UAE address.
- [ ] Watch the Worker asset size (about 175 MB now, largest file a 13 MB GIF; Cloudflare caps one asset at 25 MiB). If Cloudflare rejects the upload, move `public/samples` to R2 and point the app at that public URL.
- [x] `scripts/media.sh backup` ran on 15 Nov 2026: Google Drive holds the frames, archive photos (with both About portraits), `originals/` and `data/`. Run it again after every `make web-samples`.
- [ ] Replace the timelapse GIFs (8–13 MB each) with MP4/WebM for the download, or shrink them. A GIF is the slowest way to ship 24 frames.

## Data still missing, and why

- [ ] **Landmark tiles**: Dubai Creek + Creek Harbour, Sobha Hartland + Meydan, City Walk / La Mer / The World, JVC, Saadiyat, Yas, Al Ain, University City + Aljada, Al Zorah, Al Marjan. 19 of 200 winters are on disk (stopped on 15 Nov 2026 on a slow connection). On a good connection: `cd pipeline && make fetch-missing`, then `make web-samples`, look at every new place by eye (torn edges, Landsat 7 stripes), `scripts/media.sh backup`, commit `catalog.json`. The “What it covers” text counts places from the catalogue, so it needs no edit.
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

- [ ] Colour still jumps on a few frames: Landsat 7 2004–2006 (brighter) and Sentinel-2 2016 in Sharjah / Ajman / RAK (darker, few scenes). TM/ETM+ and OLI already get separate stretches (`gif._stretch_group`); next step is per-frame matching to the newest frame.

- [ ] Country mosaic as PMTiles. Do not `make all AREA=uae` on a laptop.
- [ ] Built-year “click your villa” stays off until `sand_fp` is actually under 5 %.
- [ ] Animate still plays our JPEG stack, not the live Esri picture. That is intentional.
- [ ] Share on real devices: the iOS share sheet with picture + link already works in the simulator; still check Android Chrome / Samsung Internet, Copy, and Instagram via the share sheet.
- [ ] Per-place share picture (`opengraph-image` per area/year), so a shared link previews the frame itself instead of the generic card.
- [ ] Native speakers check the Arabic, Hindi, Urdu, Chinese, Spanish and French texts (`messages.ts`, `photo-copy.ts`). They were written and proof-read without one.
