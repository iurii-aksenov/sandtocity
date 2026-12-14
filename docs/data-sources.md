# Data sources

All anonymous unless marked. "Verify" = check on first real run, the endpoint/asset names drift.

| Layer | Years | Res. | Where | Key? | License |
|---|---|---|---|---|---|
| Sentinel-2 L2A (Collection 1) | 2015–now | 10 m | Earth Search `sentinel-2-c1-l2a` (AWS, Element 84) | no | Copernicus: free, incl. commercial; attribution |
| Sentinel-2 L2A | 2017–now (older via reprocessing) | 10 m | Planetary Computer `sentinel-2-l2a` | no (SAS token auto-signed) | same |
| Sentinel-2 L2A (fallback) | 2015–now | 10 m | Copernicus Data Space STAC + S3 | **yes**, S3 keys in `.env` | same |
| Landsat C2 L2 (TM, ETM+, OLI) | 1984–now | 30 m (thermal 100–120 m resampled) | Planetary Computer `landsat-c2-l2` | no | USGS: public domain; credit appreciated |
| Landsat 7 / 8 panchromatic (C1 L1) | 1999–2021 | 15 m | Google public bucket `gcp-public-data-landsat` (`fetch_pan.py`) | no | public domain |
| ALOS AVNIR-2 ORI | 2006–2011 | 10 m | ASF, found through NASA CMR (`fetch_avnir.py`) | **yes**, free NASA Earthdata login in `~/.netrc` | JAXA, [G-Portal terms](https://www.gportal.jaxa.jp/gpr/index/eula): free, name the source; notify JAXA before commercial use |
| Satellogic EarthView | Jul–Dec 2022 | 1 m | AWS `satellogic-earthview`, anonymous (`satellogic_layer.py`) | no | CC BY 4.0 |
| Landsat C2 L1 MSS | 1972–2013 | 60 m | Planetary Computer `landsat-c2-l1` | no | public domain |
| Sentinel-1 RTC | 2014–now | 10 m | Planetary Computer `sentinel-1-rtc` | no (verify) | Copernicus |
| ESA WorldCover | 2020, 2021 | 10 m | Planetary Computer `esa-worldcover` | no | CC BY 4.0 |
| WSF Evolution | 1985–2015 | 30 m | DLR `download.geoservice.dlr.de/WSF_EVO/` (verify tile naming) | no | CC BY 4.0 (verify) |
| GHSL built-up (optional) | 1975–2030, 5-yearly | 10/100 m | JRC `ghsl.jrc.ec.europa.eu` | no | CC BY 4.0 |
| Emirate boundary | — | — | OpenStreetMap via Nominatim | no | ODbL |
| Address search | — | — | Nominatim, proxied by `apps/web/src/app/api/geocode` (`countrycodes=ae`, 1 request/second) | no | ODbL. Public Nominatim is for light use; a busy site needs its own instance |
| “Now” and the Photos basemap | current | ~0.5 m in UAE cities | Esri World Imagery, live tiles, not copied to disk. `server.arcgisonline.com/.../World_Imagery/MapServer/tile/{z}/{y}/{x}` | no | Esri / Maxar. Attribution must stay on screen. Do not download or rehost the tiles |
| Satellogic EarthView | Jul–Dec 2022 | 1 m | `s3://satellogic-earthview` (4 circles on the cover of Places, `pipeline/scripts/places_cover.py`) | no | CC BY 4.0. Credit stays under the cover |
| MODIS Terra true colour | daily | 250 m | NASA Worldview snapshots (the map on the cover of Places) | no | public domain; credit appreciated |
| UAE 30 cm imagery | — | 0.3 m | FGIC NSDI `UAE_30cm_Imagery` | unknown | **Not usable.** The service answers “not started”. Do not claim national 30 cm |
| Archive photos | 1904–now | ground / aerial / Shuttle / ISS | Wikimedia Commons, NASA astronaut photos, Flickr incl. The National Archives UK on Flickr Commons, the US National Archives and the Ethnologisches Museum in Berlin ([how each licence was checked](photo-licenses.md)) (109 curated files in `apps/web/public/archive`) | Flickr search only (`FLICKR_API_KEY`, needs Flickr Pro) | per file: PD, CC0, CC BY, CC BY-SA, GFDL, no known copyright restrictions, No Copyright – United States; four files CC BY-NC-SA 4.0 |
| Archive video | sparse | ground | Wikimedia Commons (same licence filter) | no | per file |

## What a year means

Season **Y** is **1 Nov (Y−1) – 31 Mar Y**. The frame labelled **2026** is the winter that ended in March 2026 (Sentinel-2, 10 m). It is not “a photo taken today”. Winter **2027** starts 1 Nov 2026 and is not composited until enough clear scenes exist (usually late winter). Calendar year and frame year therefore differ by design from November through March.

If a winter window has fewer than three scenes, the composite uses the whole calendar year instead. Dubai is often clear outside winter, so a summer scene is still the place. The file tag `season` records which window was used.

## What is already downloaded

Story tiles only (one box per place, not a national mosaic). Rasters live in git-ignored `data/<area>/`. The site copies the display frames to `apps/web/public/samples` via `make web-samples`.

On the site (`apps/web/public/samples/catalog.json`), 25 places: `marina_palm`, `dubai_south`, `downtown`, `dubai_hills`, `palm_jebel_ali`, `abu_dhabi_corniche`, `sharjah_creek`, `ajman_corniche`, `uaq_creek`, `rak_old_town`, `fujairah_port`, plus the landmark tiles `dubai_creek` (Deira, Old Dubai + Creek Harbour), `sobha_hartland`, `jumeirah_world`, `jvc`, `intl_city`, `arabian_ranches`, `saadiyat`, `yas_island`, `al_ain`, `masdar_city`, `sharjah_aljada`, `al_zorah`, `rak_marjan`, `mina_al_arab`. The landmark tiles have every winter on disk; years rejected by eye (torn edges, cloud-mask holes, the thin Sentinel-2 2016) are listed in `export_web_samples.SKIP_YEARS`.

| Sensor | On disk | On the site |
|---|---|---|
| Landsat MSS, 60 m | 1975 everywhere; 1980 except Dubai South, Palm Jebel Ali, Abu Dhabi Corniche (no scenes in the archive) | not shown: a 60 m diagonal swath with scan stripes reads as a torn photo (`export_web_samples._frame_ok`) |
| Landsat, 30 m | 1990, 1995, 2000, 2005, 2010, 2015, plus denser years already fetched for Marina | same. A year whose only satellite is Landsat 7 after May 2003 is exported only when its median has ≥ 8 scenes and full coverage, so the stripes are filled; otherwise the GeoTIFF stays in `data/` |
| Sentinel-2, 10 m | every year 2016–2026 for every story tile | same |
| Sentinel-1, WorldCover, WSF | only the areas where `make reference` / `make s1` was run (Marina, Downtown, Dubai South, Dubai Hills, Palm Jebel Ali) | not shown. Built-year clicks stay paused |

The right-hand “Now” picture and the Photos map are Esri tiles fetched by the browser. They are not in `data/` and must not be vendored.

## Ground photos and video

Satellite frames stay anonymous (Planetary Computer / Earth Search). Ground media is a separate, curated layer:

| Source | Key? | What it adds | Why it is or isn’t in the app |
|---|---|---|---|
| Wikimedia Commons | no | Geotagged photos and short videos, open licences | **In the app.** Each pin stores shot location, subject, year, credit, licence, source page. |
| NASA / ISS Earth photos | no | Orbital stills (public domain), already via Commons | **In the app** (Palm Jumeirah, 2005). |
| Internet Archive | no | Older film and scans; rights vary per item | Search only. Add a file after the licence is checked. |
| Flickr | **API key** | Huge geotagged set, licence per photo | Not wired. A key would help discovery; each file still needs a Commons-compatible licence. |
| Mapillary | **client token** | Recent street-level sequences | Not historical “then”. Skip until a street-level mode exists. |
| YouTube / Vimeo | API key does not grant download | Modern clips, almost always all-rights-reserved | Link only. Do not download or rehost. |

Open clips that exist, and why most are not in the repo:

- **Burj Dubai Evolution** (Commons, CC BY-SA 3.0, ~8 MB Ogg) — poster pin in the app; the file stays on Commons because Ogg playback is uneven.
- **Ed Dur, Umm Al Quwain** (Commons, CC BY-SA 4.0, ~42 MB WebM) — too large to vendor; open the file page.
- **Dubai, UAE** and **Google Earth Timelapse: Dubai** (Commons, ~30–50 MB) — reference only. Do not rehost Google Earth frames.

Running the pipeline and the local site needs **no data key**. Publishing the site needs a Cloudflare login, not a satellite key. Full list and where to click: [TODO.md](TODO.md) and [deploy.md](deploy.md).

| Key | Get it from | Needed now? |
|---|---|---|
| Cloudflare (`wrangler login`, or `CLOUDFLARE_API_TOKEN` in the shell) | [dash.cloudflare.com](https://dash.cloudflare.com) | **Yes, to publish.** Never commit the token |
| `CDSE_S3_ACCESS_KEY` / `CDSE_S3_SECRET_KEY` | [Copernicus S3 key manager](https://eodata-s3keysmanager.dataspace.copernicus.eu), after a CDSE account. Put them only in `pipeline/.env` | No. Set `SANDTOCITY_BACKEND=cdse` only if Earth Search and Planetary Computer are both down |
| R2 token (`R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`) | Cloudflare R2, write-only, one bucket | No. Only when a country-wide PMTiles mosaic is built |
| Flickr API key | [flickr.com/services/api](https://www.flickr.com/services/api/) | No. Search only; each photo still needs an open licence |
| Mapillary client token | Mapillary developer dashboard | No. Street-level, not this archive |
| Esri Location Platform, with Mapbox or MapTiler as fallback | key, locked to the site domain, not in git | **Before launch.** Live “Now” picture. The key does not allow copying tiles into `public/` or R2. Open World Imagery without a key is not a licence |

`NEXT_PUBLIC_SITE_URL` and `NEXT_PUBLIC_TILES_URL` in `apps/web/.env.local` are public (they ship to the browser). They are not secrets. `TILES_URL` stays empty until the R2 mosaic exists.

## Looked at, and why most stay out

| Source | Licence | What it is | Decision |
|---|---|---|---|
| NASA Gateway to Astronaut Photography | US public domain, no key | ISS frames of Dubai, including night | **In the app:** `dubai_night_2009` (ISS020-E-39932) and `dubai_iss_2019` (ISS059-E-078929). More frames: [eol.jsc.nasa.gov](https://eol.jsc.nasa.gov/) search “Dubai” |
| NOAA / Colorado School of Mines VIIRS night lights, and older DMSP | Public domain, no key | Annual city lights, ~500 m, 1992–now | Right story for “the city turned the lights on”, wrong scale for a villa. A UAE-wide lights layer is a later mode, not another 10 m frame |
| MBRSC KhalifaSat / DubaiSat mosaics | Free for UAE government entities; commercial use is paid | 0.7 m mosaics of Dubai and Abu Dhabi | Not an open licence for a public site. Do not download |
| Humans in the Loop × MBRSC | CC0 | 72 small labelled Dubai tiles | The only MBRSC pixels that are public domain. A segmentation demo, not a map of the city |
| Dubai Pulse building registers | “License not specified” | Construction year, permits, addresses | Do not ingest until the licence is an open one. This is also not a revival of built-year clicks |
| Bayanat | CC BY 4.0, attribute “Bayanat Portal – UAE Open Data Platform” | Statistics and links to geo portals, not imagery | Fine for a chart later. No satellite pixels |
| OpenAerialMap | CC BY 4.0 per scene | 4 local drone scenes in the UAE | Too small to cover a story tile |
| FGIC `UAE_30cm_Imagery` | Terms not published while the service is down | National 30 cm | Still “not started” |

## How frames get their sharpness

The code and the numbers are in `pipeline/sandtocity/detail.py`. Nothing is invented: every step resamples, raises the contrast of edges that are there, or adds a band a satellite measured.

- **Grid.** Landsat frames are drawn at 10 m, Sentinel-2 at 6.7 m, with a Lanczos warp. At 30 m a frame was 300 px wide and WebP halved its colour again.
- **Edges.** On brightness only, limited to the neighbours' range plus a few levels (no halos), off over water.
- **False clouds.** `fill_false_clouds.py` gives back bridges, beaches and roofs the cloud mask takes in nearly every scene: a low percentile of the clearest scenes, in the holes only (`data/<place>/fill`).
- **2000–2015, 15 m.** `fetch_pan.py` (`data/<place>/pan`). Only the ratio of the band to its own blur is used. The band comes from Landsat Collection 1 (Google's bucket), the colour from Collection 2, which was re-registered to Sentinel-2: over the UAE the two lie 10–30 m apart, mostly east–west, and roads and roofs came out doubled. `pan.align` moves the band onto the colour before it is used (phase correlation in 9 km windows, a plane through the shifts per chunk or one shift per frame; open sea and bare desert give no match and keep the band as it is). Fixed 27 Nov 2026; the published layers took only the change of detail (aligned build minus plain build), so their colours stayed as they were.
- **Place composites sat half a Landsat pixel off.** Collection 2 pixel edges lie at 15 m past a multiple of 30 (UTM), and the place grid had its edges at multiples of 30. With nearest-pixel loading every composite sat 15 m east and 15 m south of the ground, and AVNIR 10 m, which is matched to it, sat there too. Frames jumped about 21 m between 2015 and 2016 and sat that far off the layer. `src.landsat_geobox` now loads on Landsat's own pixels. On 28 Nov 2026 the 993 files that measured (+15, −15) m (masked correlation against Sentinel-2 2024–2026 and the same year's layer) had their georeference moved back. Their pixels were untouched, and backups are in `data/_replaced_2026-11-28/halfpx`. Composites cut from a layer, and Abu Dhabi ones that mix two UTM zones, measured right and were left. Fill patches made on the old grid follow the composite's grid in `gif._onto_grid`.
- **2007–2011, 10 m.** `fetch_avnir.py`, then `build_avnir.py` (`data/<place>/fine`). The place's Landsat winter judges each scene: shift, colours, clouds. Dates are up to 150 days from mid-January. The Landsat frame stays where every date was cloudy; a frame covered by 80 % or more is labelled 10 m.
- **Winter 2023, 1 m.** `satellogic_layer.py`: one PMTiles file, zoom 13–17, over the frame. Colours and position come from the Sentinel-2 winter. It must be rebuilt when the 2023 layers change.
- **Layers.** Landsat layers are drawn one zoom finer (13) from the same 38 m chunks. Sentinel-2 layers are unchanged.
- **Colour casts** (`pipeline/sandtocity/tone.py`). `look.json` evens out a year by two patches (dunes, sea), but in some winters the patches themselves were off: the north's 1998 dunes darker, blue too strong in 2003 and 2008–2009, Landsat 8 yellow over cities in 2013–2015, blots of the cloud mask in the open sea. For the years in `tone.YEARS` smooth per-band gains (km scale, land and sea apart) bring each winter to the median of the winters around it, and the open sea takes their colour; land that rises in the next winters keeps its own. Fields: `build_tone.py <untoned pmtiles>` → `data/<region>/tone/<year>.npz`, built from layers that have not been toned (rebuild after a layer is drawn again). The frames take the gains in `gif.render`, the layers in `tone_layers.py` as their last step (the file is marked `toned` and refuses a second pass). Frames and layers must be published together, or boxes show on the map. Landsat 7 dashes on the 15 m band go through `pan.clean` in both.
- **Holes and blotches in finished layers** (`patch_layers.py`, 2 Dec 2026). Transparent spots left inside the layers (sand and white roofs the cloud mask took in every pass: Jubail, the Corniche islands, Masdar roofs, Al Ain, The World) and, in Landsat winters, near-black, wildly saturated or lilac specks that neither neighbouring winter has (Landsat 7 bad detectors around Saadiyat and Lulu in 2002). Each spot takes the same tile of the nearest winter that has it (same sensor first), scaled to the ring of pixels round it; what no winter has is painted in from its edge. It runs on the published, toned tiles as the very last step and only re-encodes the tiles it touched; the untoned sources in the backups still have the holes, so a re-tone needs it again afterwards. Enclosed see-through areas larger than about 130 × 130 px are the layer's outline (a chunk never built next to the fading edge) and stay. `--frame <place> <year> [box [refs]]` does the same on one place frame. Pure black (r+g+b under 30) is no-data, not water, wherever the other winter is clearly brighter (7 Dec 2026). `--box=lon0,lat0,lon1,lat1` also takes dark blocks over flats inside the box, unless no winter either side is 1.5× brighter (dark lagoons stay); used for Saadiyat 2002. Not fixed by it: AVNIR years falling back to Landsat where every date was cloudy (no other scene within 150 days; a neighbouring winter would show the wrong year's buildings).
- **Landsat 7 stripes and haze** (`country_layer.py --even`, 7 Dec 2026). Where a winter is built from several SLC-off Landsat 7 passes with different haze, the median shows their gap stripes. `--even` brings each pass to the median's haze before the median: a smooth additive offset per band (Gaussian σ 25 px, at most ±0.06 reflectance, two rounds). Rebuilt with it: north 2006–2009 and 2011, Dubai 2004, 2006–2008 and 2011, east 2004, 2008 and 2011, Abu Dhabi 2004, 2005 and 2009–2012. Dubai, north and east 2003 (rebuilt 14 Dec 2026 with `--window 2002-09-01/2003-05-30`): the winter has only four Landsat 7 passes there, two of them cloudy and one (19 Dec 2002) with thin cloud the mask misses, which left whitish and lilac blotches over Sharjah and Dubai. The wider window, still before SLC-off, adds the clear passes of 30 Sep 2002 and 28 May 2003. Their tone fields were built again from the new untoned layers (`tone.build` with the published neighbours). Old layers and fields: `to-drive/2026-12-14/backups/_replaced_2026-12-14`. In Abu Dhabi 2009 one chunk east of Al Ain (335/219) has no clear pass; its gap took the earlier, already patched 2009 layer, not a neighbouring winter.
- **One colour for the whole country** (26 Nov 2026). North, east and Abu Dhabi take Dubai's stretch (`look.STRETCH_FROM`): with their own, set by the red Ras Al Khaimah dunes, grey towns came out blue-white, and Abu Dhabi drew the same ground 15–37 levels darker than Dubai. On top of that each of their winters is tied to Dubai's: a per-band gain from the median of both layers on the ground where they overlap (zoom 9, land only), kept in the year's line of `data/<region>/look.json` (`"tied_to": "dubai"`; the gains in `data/<region>/ties_to_dubai.json`). Since then the regions agree within 1–3 levels on the same ground (before: up to 50). `country_layer.py --compute-look` would drop the tie: put the gains back on the lines after it (a' = g·a, b' = g·b + lo·(1 − g)). The existing layers were converted linearly from their tiles, not redrawn, so pixels the old stretch clipped to white stay flat. The 1 m layer was converted where it took its colours from north, east or Abu Dhabi.

Checked and left out: SPOT World Heritage (no UAE scenes in the GEODES L1C catalogue; the raw archive is not ortho-rectified), Maxar Open Data (no UAE event), AI upscaling (draws houses that were not there). Not checked: EO-1 ALI (10 m, EarthExplorer), JERS-1 VNIR and ADEOS AVNIR for the 1990s (G-Portal; the search hung).

## Gotchas

- **S2 processing baseline 04.00 (25 Jan 2022)** adds +1000 to L2A values. Earth Search C1 already removes it; on Planetary/CDSE the pipeline subtracts it per scene (`rasterops.s2_to_reflectance`).
- **Landsat 7 SLC-off** (after 31 May 2003): striped scenes. The pipeline only uses them when a season has < 3 scenes from other platforms (`composites.select_landsat`).
- **2012** is covered only by SLC-off Landsat 7 (Landsat 5 ended Nov 2011, Landsat 8 started Apr 2013). Expect gaps; mark the frame "partial" in the timelapse.
- **TM/ETM+ vs OLI**: harmonised with Roy et al. 2016 OLS coefficients, otherwise colours jump in 2013.
- **No radar before 2014.** The Landsat model uses the thermal band (concrete vs sand heat differently) instead.
- **Summer dust**: winter is preferred. A thin winter falls back to the calendar year (`composites._search_with_fallback`).
