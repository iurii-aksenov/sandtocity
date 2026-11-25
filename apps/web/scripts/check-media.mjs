// Before a deploy (CI): every photo the site links to must already be in R2, because the build has
// none of them and the Worker serves /archive and /about from the bucket (worker.mjs). Once a commit
// with new photos went live before the files did, and every one of them was a 404.
// Upload with `scripts/media.sh r2` on the laptop, then push.
import { readFile } from "node:fs/promises";
import path from "node:path";

const MEDIA = (process.env.NEXT_PUBLIC_MEDIA_URL || "https://media.sandtocity.ae").replace(/\/+$/, "");
const PUBLIC = path.resolve(import.meta.dirname, "..", "public");
const manifest = JSON.parse(await readFile(path.join(PUBLIC, "archive", "manifest.json"), "utf8"));

const paths = ["/about/arina.jpg", "/about/yurii.jpg"];
for (const p of manifest.photos) paths.push(p.src, `/archive/thumb/${p.id}.webp`, `/archive/medium/${p.id}.webp`, `/archive/large/${p.id}.webp`);
// The small copies the pages show first (scripts/small-images.mjs): the cards, both ends of every place's series
// and the welcome reel. Not all 1,800: media.sh uploads them together, and each check is a read from R2.
const catalog = JSON.parse(await readFile(path.join(PUBLIC, "samples", "catalog.json"), "utf8"));
for (const area of catalog.areas) {
  const years = area.frames.map((f) => f.year);
  const ends = [Math.min(...years), Math.max(...years)];
  if (area.thumb) paths.push(...["-s.webp", ".avif", "-s.avif"].map((end) => area.thumb.replace(/\.webp$/, end)));
  for (const f of area.frames) {
    if (f.webp && (area.id === "marina_palm" || ends.includes(f.year))) paths.push(f.webp.replace(/\.webp$/, "-s.webp"));
    if (f.webp && ends.includes(f.year)) paths.push(...[".avif", "-s.avif"].map((end) => f.webp.replace(/\.webp$/, end)));
  }
}
// The cover of /places on a phone.
const cover = JSON.parse(await readFile(path.join(PUBLIC, "..", "src", "lib", "places-cover.json"), "utf8"));
for (const name of ["map-m", ...cover.cuts.map((c) => `${c.id}-xs`)]) paths.push(`/samples/places-cover/${name}.webp`);

const missing = [];
const queue = [...paths];
await Promise.all(
  Array.from({ length: 16 }, async () => {
    for (let p = queue.shift(); p; p = queue.shift()) {
      // A dropped connection is not a missing file: thousands of requests, so ask again before failing the deploy.
      let res = null;
      for (let i = 0; i < 4 && !res; i++) {
        res = await fetch(`${MEDIA}${p}`, { method: "HEAD", signal: AbortSignal.timeout(15000) }).catch(() => null);
      }
      if (!res?.ok) missing.push(`${p} (${res?.status ?? "no answer"})`);
    }
  }),
);
if (missing.length) {
  console.error(`check-media: ${missing.length} of ${paths.length} files are not in R2. Run scripts/media.sh r2, then push again:`);
  for (const m of missing.sort()) console.error(`  ${m}`);
  process.exit(1);
}
console.log(`check-media: all ${paths.length} pictures are in R2`);
