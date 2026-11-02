# Data sources

All anonymous unless marked. "Verify" = check on first real run, the endpoint/asset names drift.

| Layer | Years | Res. | Where | Key? | License |
|---|---|---|---|---|---|
| Sentinel-2 L2A (Collection 1) | 2015–now | 10 m | Earth Search `sentinel-2-c1-l2a` (AWS, Element 84) | no | Copernicus: free, incl. commercial; attribution |
| Sentinel-2 L2A | 2017–now (older via reprocessing) | 10 m | Planetary Computer `sentinel-2-l2a` | no (SAS token auto-signed) | same |
| Sentinel-2 L2A (fallback) | 2015–now | 10 m | Copernicus Data Space STAC + S3 | **yes**, S3 keys in `.env` | same |
| Landsat C2 L2 (TM, ETM+, OLI) | 1984–now | 30 m (thermal 100–120 m resampled) | Planetary Computer `landsat-c2-l2` | no | USGS: public domain; credit appreciated |
| Landsat C2 L1 MSS | 1972–2013 | 60 m | Planetary Computer `landsat-c2-l1` | no | public domain |
| Sentinel-1 RTC | 2014–now | 10 m | Planetary Computer `sentinel-1-rtc` | no (verify) | Copernicus |
| ESA WorldCover | 2020, 2021 | 10 m | Planetary Computer `esa-worldcover` | no | CC BY 4.0 |
| WSF Evolution | 1985–2015 | 30 m | DLR `download.geoservice.dlr.de/WSF_EVO/` (verify tile naming) | no | CC BY 4.0 (verify) |
| GHSL built-up (optional) | 1975–2030, 5-yearly | 10/100 m | JRC `ghsl.jrc.ec.europa.eu` | no | CC BY 4.0 |
| Emirate boundary | — | — | OpenStreetMap via Nominatim | no | ODbL |
| Basemap | — | — | OpenFreeMap | no | OSM / ODbL |

## Gotchas

- **S2 processing baseline 04.00 (25 Jan 2022)** adds +1000 to L2A values. Earth Search C1 already removes it; on Planetary/CDSE the pipeline subtracts it per scene (`rasterops.s2_to_reflectance`).
- **Landsat 7 SLC-off** (after 31 May 2003): striped scenes. The pipeline only uses them when a season has < 3 scenes from other platforms (`composites.select_landsat`).
- **2012** is covered only by SLC-off Landsat 7 (Landsat 5 ended Nov 2011, Landsat 8 started Apr 2013). Expect gaps; mark the frame "partial" in the timelapse.
- **TM/ETM+ vs OLI**: harmonised with Roy et al. 2016 OLS coefficients, otherwise colours jump in 2013.
- **No radar before 2014.** The Landsat model uses the thermal band (concrete vs sand heat differently) instead.
- **Summer dust**: composites use only Nov–Mar.
