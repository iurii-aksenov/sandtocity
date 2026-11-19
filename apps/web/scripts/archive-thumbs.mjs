// Small thumbnails of the archive photos for map pins, chips and "Nearby" strips.
//
// The pins used the full photos (up to 700 KB each, and on the Swipe screen twice, once per map),
// which made a place screen pull ~10 MB on a phone. A 240×180 WebP is a few KB.
// Runs before dev and build; redraws a thumbnail only when its photo is newer.
import { mkdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const PUBLIC = path.resolve(import.meta.dirname, "..", "public");
const OUT = path.join(PUBLIC, "archive", "thumb");

const mtime = async (p) => {
  try {
    return (await stat(p)).mtimeMs;
  } catch {
    return 0;
  }
};

const manifest = JSON.parse(await readFile(path.join(PUBLIC, "archive", "manifest.json"), "utf8"));
await mkdir(OUT, { recursive: true });
let made = 0;
let missing = 0;
for (const photo of manifest.photos) {
  const src = path.join(PUBLIC, photo.src);
  const out = path.join(OUT, `${photo.id}.webp`);
  const t = await mtime(src);
  if (!t) {
    missing++;
    continue;
  }
  if ((await mtime(out)) > t) continue;
  await sharp(src).rotate().resize(240, 180, { fit: "cover", position: "attention" }).webp({ quality: 70 }).toFile(out);
  made++;
}
console.log(`archive-thumbs: ${made} drawn${missing ? `, ${missing} photos missing` : ""}`);
