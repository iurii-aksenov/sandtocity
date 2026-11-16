// Draws every app icon from the one source, src/app/icon.svg. Run by hand after editing it:
//   node scripts/brand-icons.mjs
// Outputs are committed (a few KB each), so builds and the Worker never render icons at runtime.
//   src/app/favicon.ico      16, 32, 48 px (old browsers, Windows; modern ones take icon.svg)
//   src/app/apple-icon.png   180 px, square and opaque: iOS rounds the corners itself
//   public/icon-192.png, public/icon-512.png       Android home screen (manifest.ts)
//   public/icon-maskable-512.png                   Android adaptive icon, art inside the safe zone

import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SVG = await readFile(path.join(ROOT, "src", "app", "icon.svg"));
const INK = "#0b1215";

const rounded = (size) => sharp(SVG, { density: 72 * Math.max(1, size / 16) }).resize(size, size).png().toBuffer();

// Square, edge to edge: the same art without the rounded tile, on the page colour.
const squareSvg = Buffer.from(String(SVG).replace(/ rx="14"/, ""));
const square = (size) => sharp(squareSvg, { density: 72 * (size / 16) }).resize(size, size).flatten({ background: INK }).png().toBuffer();

async function maskable(size) {
  // The safe zone is the central 80 %; the art fills it and the rest is the page colour.
  const inner = Math.round(size * 0.8);
  const art = await sharp(squareSvg, { density: 72 * (inner / 16) }).resize(inner, inner).png().toBuffer();
  const pad = Math.round((size - inner) / 2);
  return sharp({ create: { width: size, height: size, channels: 4, background: INK } })
    .composite([{ input: art, left: pad, top: pad }])
    .png()
    .toBuffer();
}

// ICO with PNG entries (supported everywhere since Windows Vista).
function ico(entries) {
  const header = Buffer.alloc(6 + 16 * entries.length);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(entries.length, 4);
  let offset = header.length;
  entries.forEach(({ size, png }, i) => {
    const at = 6 + 16 * i;
    header.writeUInt8(size >= 256 ? 0 : size, at);
    header.writeUInt8(size >= 256 ? 0 : size, at + 1);
    header.writeUInt16LE(1, at + 4); // colour planes
    header.writeUInt16LE(32, at + 6); // bits per pixel
    header.writeUInt32LE(png.length, at + 8);
    header.writeUInt32LE(offset, at + 12);
    offset += png.length;
  });
  return Buffer.concat([header, ...entries.map((e) => e.png)]);
}

const icoSizes = [16, 32, 48];
const icoEntries = await Promise.all(icoSizes.map(async (size) => ({ size, png: await rounded(size) })));
await writeFile(path.join(ROOT, "src", "app", "favicon.ico"), ico(icoEntries));
await writeFile(path.join(ROOT, "src", "app", "apple-icon.png"), await square(180));
await writeFile(path.join(ROOT, "public", "icon-192.png"), await rounded(192));
await writeFile(path.join(ROOT, "public", "icon-512.png"), await rounded(512));
await writeFile(path.join(ROOT, "public", "icon-maskable-512.png"), await maskable(512));
console.log("brand-icons: favicon.ico, apple-icon.png, icon-192/512, icon-maskable-512 written");
