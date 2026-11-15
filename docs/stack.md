# Stack and storage

Updated 15 Nov 2026. Russian version: [ru/stack.md](ru/stack.md).

In short: **code and docs in git, pictures on the laptop and in Google Drive, the site on Cloudflare.** The live “Now” picture loads from Esri straight into the browser and is never stored here.

## How it fits

```
 laptop                                     internet
 ──────                                     ────────
 pipeline/ (Python)                         Planetary Computer, Earth Search
   │ make landsat / s2  ◀── downloads ────  (Landsat, Sentinel-2, no keys)
   ▼
 data/  GeoTIFF, 4.5 GB
   │ make web-samples
   ▼
 apps/web/public/  JPEG + WebP + GIF + photos, 456 MB
   │ pnpm --filter web deploy
   ▼
 Cloudflare Worker (site + pictures) ───────▶ visitor's browser
                                               ▲  ▲
            Esri World Imagery (“Now” picture) ┘  └ Nominatim (address search, via the Worker)

 scripts/media.sh backup ──▶ Google Drive (pictures, originals/, data/)
 git push                ──▶ GitHub (code, docs, JSON catalogues)
```

## Where things live

| What | Size | Lives in | Copy | If lost |
|---|---|---|---|---|
| Code, docs, `catalog.json`, `manifest.json` | < 1 MB | GitHub | clones | — |
| `data/` winter GeoTIFFs | 4.5 GB | laptop | Google Drive | rebuild with `make landsat s2`: hours of downloads |
| `originals/` archive photo sources | 48 MB | laptop | Google Drive | **hard**: picked and licence-checked by hand |
| `public/samples` JPEG frames (412, 25 places) | 105 MB, plus 61 MB of WebP copies and 25 thumbnails | laptop → Cloudflare | Google Drive | `make web-samples`, one minute with `data/` |
| `public/samples` GIFs (25) | 184 MB | laptop → Cloudflare | Google Drive | same |
| `public/archive` site photos | 40 MB | laptop → Cloudflare | Google Drive | from `originals/` |
| Secrets (`.env`, tokens) | — | laptop only | **none**, on purpose | reissue |
| Esri “Now” picture | — | Esri | — | storing it is not allowed |

Media stays out of git because git keeps every version of every picture forever. GitHub LFS gives about 1 GB free, less than `data/` alone. Google Drive is a **backup**, not hosting: never serve visitors from it. Commands: `scripts/media.sh backup | restore | status`.

## Updating frames

1. `cd pipeline && make landsat s2 AREA=...` for new years or places, or `make fetch-missing` for the landmark tiles (only what is missing; stop and rerun at will).
2. `make web-samples` (JPEG, WebP, thumbnails, GIF).
3. `scripts/media.sh r2` once the site loads frames from R2 ([ru/launch.md](ru/launch.md) step 4).
4. `scripts/media.sh backup`.
5. `pnpm --filter web deploy`; after the move to R2 only when the list of places or years changed.
6. `git commit` only when code or `catalog.json` changed.

## Stack: keep or change

| Part | Now | Decision |
|---|---|---|
| Site | Next.js 16 on Cloudflare Workers (OpenNext) | **Keep.** Free tier, own domain, one deploy. |
| Map | MapLibre | **Keep.** Open, no key. |
| “Now” picture | Esri World Imagery, no key | **Before launch:** an ArcGIS Location Platform key, plus one fallback (Mapbox or MapTiler). Below. |
| Frames | JPEG in Worker assets | Move to **WebP**: Sentinel-2 frames are 1.3–1.6 MB, WebP is about a third smaller. |
| Timelapse | GIF, 8–13 MB | Replace with **MP4/WebM** (~1 MB). |
| Picture hosting | inside the Worker | Move to **Cloudflare R2** past ~300 MB, for the country mosaic, or to update frames without a deploy. |
| Address search | public Nominatim via the Worker | Own or paid geocoder before real traffic: the public server allows about 1 request/second. |
| Analytics | none | Add **Cloudflare Web Analytics** (free, no cookies) to check devices, countries, and the share order. |

### Risk #1: licence of the “Now” picture

The tiles open without a key, but that is not a licence. Esri staff say the service needs an ArcGIS Online / Enterprise licence and is not for commercial use ([Esri community](https://community.esri.com/t5/arcgis-location-platform-developers-ques/inquiry-about-world-imagery/m-p/1569266)). Before launch, read the terms, then: **ArcGIS Location Platform** as the primary picture (Esri developer key, same World Imagery, 2 million free tiles a month or 1,000 sessions, spending cap $0, key locked to the site domain). **One fallback, Mapbox Satellite or MapTiler Satellite**, not both: when the Esri quota runs out, switch the whole basemap and its credit. Do not mix providers in one picture and do not store the tiles. **EOX Sentinel-2 cloudless** only if both keys are unavailable (free, but 10 m, non-commercial for recent years).

### When to move to R2

Now: `public/samples` is 352 MB in 900 files and the whole `public/` 456 MB in 1,350 files (the rest: 63 MB of link-preview images in `og/`, 40 MB of archive photos), well past that line. After the move only about 104 MB stays in the Worker. Free Worker limits: 20,000 files, 25 MiB per file ([Cloudflare](https://developers.cloudflare.com/workers/platform/limits)). R2 free tier: 10 GB stored, 10 M reads/month, no egress fees ([R2 pricing](https://developers.cloudflare.com/r2/pricing)). Move: bucket `sandtocity-media`, domain `media.sandtocity.ae`, upload with `rclone`, and a `NEXT_PUBLIC_MEDIA_URL` in the app instead of `/samples`.

## Mobile

Checked 8 Nov 2026 in iOS Safari (iPhone 17 Pro simulator) and Chromium mobile emulation: swipe by finger, search without auto-zoom (16 px input), system share with picture + link (iOS), animate and timeline scrub, photos and photo links, landscape (one-row panel), notch / home-indicator insets, home-screen icon and web manifest. Still to do on real devices: Android Chrome and Samsung Internet share sheet, copy, Instagram via the share sheet, download.

## Share order

Messengers first: most link shares happen in private chats. The order follows the site language: **EN** WhatsApp, Instagram, Facebook, Snapchat, LinkedIn, Telegram, X, email (UAE ad reach Jan 2025: Facebook 9.7 M, Instagram 7.6 M, Snapchat 5.1 M, X 3.0 M, [DataReportal](https://datareportal.com/reports/digital-2025-united-arab-emirates)); **AR** WhatsApp, Snapchat, X, Instagram, Facebook, Telegram, LinkedIn, email; **RU, ES, FR, HI, UR, ZH** are translations of the same UAE site and use the EN order (WeChat, like TikTok, has no web share link). TikTok (largest UAE reach, 11.3 M), iMessage and AirDrop take no web link: the **Share via…** button, primary on phones, covers them and sends the frame with the link. Treat the order as a hypothesis and check it against analytics after launch.

## Languages

Eight: English (no URL prefix), Arabic and Urdu (right to left), Hindi, Russian, Chinese, Spanish, French, each under its own prefix (`/ar`, `/ur`, …) so search engines index every one. All text is in `apps/web/src/lib/messages.ts` (interface, places, notes) and `photo-copy.ts` (photo captions); TypeScript refuses a language with a missing string. Fonts: Bricolage for the logo in every language, IBM Plex Sans Arabic, Noto Sans Devanagari (Hindi), Noto Nastaliq Urdu, IBM Plex Sans for Cyrillic, system CJK fonts for Chinese (a CJK web font weighs megabytes). The switch is a menu, not buttons: eight buttons do not fit next to the logo. The translations were written and proof-read without native speakers; have one check each before launch.
