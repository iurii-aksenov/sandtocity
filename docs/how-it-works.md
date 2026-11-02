# How it works (technical)

1. **Composites.** For every winter season (Nov–Mar) all scenes over the area are loaded onto one UTM 40N grid (30 m Landsat, 10 m Sentinel-2), clouds and shadows are masked (Landsat `QA_PIXEL`, Sentinel-2 `SCL`), and the per-pixel median is taken. Landsat TM/ETM+ are harmonised to OLI.
2. **Features.** Reflectance bands, NDVI, NDBI, MNDWI, a bare-soil index; Landsat adds a thermal anomaly (surface temperature minus scene median), Sentinel-2 adds Sentinel-1 VV, VH and VV−VH in dB.
3. **Labels.** WSF Evolution (built-up year 1985–2015) for Landsat years, ESA WorldCover 2021 for recent years, plus ~200 hand-labelled points that focus on hard cases (bright sand, construction sites, reclaimed land).
4. **Model.** LightGBM, class-balanced. Evaluated on a spatial hold-out (whole 32×32-pixel blocks), with a dedicated metric `sand_fp`: the share of bare-land pixels predicted as built.
5. **Built year.** Per pixel, the first epoch from which it stays built for ≥ 2 consecutive epochs (`rasterops.built_year`). Single-epoch flickers are ignored; a pixel built only in the latest epoch is "not confirmed yet".
6. **Tiles (week 3).** Each frame → raster PMTiles (z8–14), built year → a separate PMTiles layer; hosted on Cloudflare R2, read directly by MapLibre in the browser, with no tile server.
