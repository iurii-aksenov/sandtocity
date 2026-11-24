/**
 * "One pixel, forty years" on How it works: the red of a grid of points in every yearly frame of one
 * place, read off the site's own frames (they are on one colour scale, so a point can be read through time).
 *
 *   node scripts/pixel-history.mjs   → src/lib/pixel-history.json (tracked; run again when the frames change)
 *
 * Needs public/samples on the laptop. One character per value: red / 4, six bits, year by year, row by row.
 */

import { readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const AREA = "marina_palm";
/** The frames at their Landsat size, 30 m a pixel; Sentinel-2 frames are brought down to it. */
const W = 302;
const H = 408;
/** A point every 6 pixels (180 m), the mean of the 3 × 3 pixels around it. */
const STEP = 6;
const TOP = 36;
const ROWS = 58;
const COLS = Math.floor(W / STEP);
const DIGITS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

const area = JSON.parse(readFileSync("public/samples/catalog.json", "utf8")).areas.find((a) => a.id === AREA);
const frames = [...area.frames].sort((a, b) => a.year - b.year);

let data = "";
for (const frame of frames) {
  const { data: rgb } = await sharp(`public${frame.webp}`).removeAlpha().resize(W, H, { fit: "fill", kernel: "cubic" }).raw().toBuffer({ resolveWithObject: true });
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const cx = Math.round((col + 0.5) * STEP);
      const cy = Math.round(TOP + (row + 0.5) * STEP);
      let sum = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) sum += rgb[((cy + dy) * W + cx + dx) * 3];
      data += DIGITS[Math.min(63, Math.round(sum / 9 / 4))];
    }
  }
}

const out = { area: AREA, width: W, height: H, step: STEP, top: TOP, cols: COLS, rows: ROWS, years: frames.map((f) => f.year), data };
writeFileSync("src/lib/pixel-history.json", `${JSON.stringify(out)}\n`);
console.log(`${frames.length} years, ${COLS} × ${ROWS} points, ${Math.round(data.length / 1024)} KB`);
