# Sources: snapshot

A plain-text record of where every frame and photo came from, so it survives if `data/` (git-ignored) or the media backups are lost. Taken on 26 November 2026. Regenerate after a rebuild or a new photo batch:

```bash
cd pipeline && uv run python scripts/sources_snapshot.py
```

| File | Rows | What it holds |
|---|---|---|
| [composites.csv](composites.csv) | 3169 | Every composite GeoTIFF in `data/<area>/{landsat,s2,mss,pan,fine,s1}`: sensor, season window, STAC backend (`earthsearch`, `planetary`; empty = written before the tag existed), scene count, Landsat platforms, resolution, valid share |
| [avnir-scenes.csv](avnir-scenes.csv) | 470 | ALOS AVNIR-2 ORI scenes (JAXA, via ASF) by date and scene id, with the areas that use them |
| [satellogic-captures.csv](satellogic-captures.csv) | 40 | Satellogic EarthView captures (CC BY 4.0) behind the 1 m layer of winter 2023, with tile counts |
| [photos.csv](photos.csv) | 677 | Every photo on the site (`apps/web/public/archive/manifest.json`): year, title, credit, licence, source page |

## Where each kind of source is explained

- **Satellite services, licences, keys:** [../data-sources.md](../data-sources.md) (Landsat C2 L2/L1 and MSS on Planetary Computer, Landsat pan on the Google public bucket, Sentinel-2 L2A on Earth Search / Planetary Computer / CDSE, Sentinel-1 RTC, AVNIR-2, Satellogic EarthView, ESA WorldCover, DLR WSF Evolution, MODIS via NASA Worldview, Esri World Imagery live only, OpenStreetMap).
- **Credit line and imagery licence:** [../../DATA-LICENSE.md](../../DATA-LICENSE.md).
- **How each photo licence was checked**, and photos found but not published: [../photo-licenses.md](../photo-licenses.md).

## Photos in short

- 560 by **Arina Borovik**, used with her permission (no public source page; originals in Google Drive via `scripts/media.sh`).
- 117 from public archives: Wikimedia Commons (68), Flickr incl. The National Archives UK on Flickr Commons (31), NASA Gateway to Astronaut Photography (7), US National Archives (4), Ethnologisches Museum Berlin (4, **CC BY-NC-SA 4.0, non-commercial**), Qatar Digital Library / British Library (2), nasa.gov (1).
- Licences: Public domain 32, CC BY-SA 2.0 22, CC BY-SA 4.0 18, CC BY-SA 3.0 16, no known copyright restrictions 9, CC BY 3.0 5, CC BY-NC-SA 4.0 4, CC0 3, No Copyright – United States 3, CC BY 2.0 2, GFDL 1, CC BY 3.0 pl 1, OGL v3.0 1.

## Not in the snapshot

- The regional map layers (`data/dubai`, `north`, `east`, `abu_dhabi`: `then_*`, `s2_*`, `pan_*`, `fine_*` chunks) carry no tags; they are cut from the same Landsat / Sentinel-2 / pan / AVNIR searches over the region's box. Their colour settings are in `data/<region>/look.json` and `ties_to_dubai.json`.
- Individual Landsat and Sentinel-2 scene ids are not stored in the composites, only the count and the season. A rerun of the same season on the same backend finds the same scenes.
