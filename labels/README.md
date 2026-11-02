# Manual labels

`manual_points.geojson`: hand-labelled points, EPSG:4326. They are added to the reference labels and override them.

| property | values | meaning |
|---|---|---|
| `label` | `1` / `0` | built / not built (sand, soil, water, vegetation) |
| `year` | e.g. `2025` | year of the composite you looked at; used for composites within ±2 years |
| `sensor` | `any` (default), `landsat`, `s2` | restrict a point to one model |
| `note` | free text | optional: "construction site", "sand dune", … |

## How to label in QGIS (≈1 hour for 200 points)

1. Open `data/<area>/s2/s2_2025.tif` (and Google Satellite / Esri imagery as a visual aid).
2. Layer → Add layer → open `labels/manual_points.geojson`, toggle editing, add points.
3. Aim for **~100 built + ~100 not built**, and spend half of the "not built" ones on the
   **hard cases**: bright sand next to buildings, construction sites, gravel, salt flats (sabkha),
   fresh reclaimed land. Those are what the model gets wrong.
4. Add ~30 points on Landsat 2000 / 2010 composites with `year` set accordingly.

These are labels, not secrets: commit them.
