// Phone-sized copies of the satellite pictures, next to the pictures themselves:
//   samples/<area>/<year>-s.webp    760 px wide (viewSmall, viewSrcSet in lib/catalog.ts)
//   samples/<area>/thumb-s.webp     400 px wide (thumbSmall): the card on /places
//   samples/<area>/<first|last year>{,-s}.avif, thumb{,-s}.avif   a third lighter: the covers and the cards
//   samples/places-cover/<cut>-xs.webp, map-m.webp   160 and 960 px wide: the cover of /places on a phone
// A full frame weighs 340 KB on average and a phone shows it 400 points wide: the page waited for pixels
// it threw away. Runs before dev and build and in `media.sh r2`; redraws a copy only when its picture is newer.
import { readdir, stat } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const SAMPLES = path.resolve(import.meta.dirname, "..", "public", "samples");

const mtime = async (p) => {
  try {
    return (await stat(p)).mtimeMs;
  } catch {
    return 0;
  }
};

const jobs = [];
for (const area of await readdir(SAMPLES, { withFileTypes: true }).catch(() => [])) {
  if (!area.isDirectory()) continue;
  const dir = path.join(SAMPLES, area.name);
  const files = await readdir(dir);
  const years = files.filter((f) => /^\d{4}\.webp$/.test(f)).sort();
  // AVIF 50 looks like WebP 58 at twice its size on screen. Only the pictures that open a page or fill a card.
  for (const file of [years[0], years.at(-1), files.includes("thumb.webp") && "thumb.webp"]) {
    if (!file) continue;
    const src = path.join(dir, file);
    jobs.push({ src, out: src.replace(".webp", ".avif"), avif: true });
    jobs.push({ src, out: src.replace(".webp", "-s.avif"), width: file === "thumb.webp" ? 400 : 760, avif: true });
  }
  for (const file of files) {
    if (/^\d{4}\.webp$/.test(file)) jobs.push({ src: path.join(dir, file), out: path.join(dir, file.replace(".webp", "-s.webp")), width: 760, quality: 58 });
    if (area.name === "places-cover") {
      const [, name] = /^([a-z]+)\.webp$/.exec(file) ?? [];
      if (name) jobs.push({ src: path.join(dir, file), out: path.join(dir, name === "map" ? "map-m.webp" : `${name}-xs.webp`), width: name === "map" ? 960 : 160, quality: name === "map" ? 70 : 66 });
    }
    if (file === "thumb.webp") jobs.push({ src: path.join(dir, file), out: path.join(dir, "thumb-s.webp"), width: 400, quality: 66 });
  }
}

let made = 0;
for (const { src, out, width, quality, avif } of jobs) {
  if ((await mtime(out)) > (await mtime(src))) continue;
  const picture = width ? sharp(src).resize({ width, withoutEnlargement: true }) : sharp(src);
  await (avif ? picture.avif({ quality: 50, effort: 6 }) : picture.webp({ quality, effort: 5 })).toFile(out);
  made++;
}
console.log(`small-images: ${made} of ${jobs.length} drawn`);
