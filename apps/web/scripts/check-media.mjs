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
for (const p of manifest.photos) paths.push(p.src, `/archive/thumb/${p.id}.webp`, `/archive/large/${p.id}.webp`);

const missing = [];
const queue = [...paths];
await Promise.all(
  Array.from({ length: 16 }, async () => {
    for (let p = queue.shift(); p; p = queue.shift()) {
      const res = await fetch(`${MEDIA}${p}`, { method: "HEAD" }).catch(() => null);
      if (!res?.ok) missing.push(`${p} (${res?.status ?? "no answer"})`);
    }
  }),
);
if (missing.length) {
  console.error(`check-media: ${missing.length} of ${paths.length} files are not in R2. Run scripts/media.sh r2, then push again:`);
  for (const m of missing.sort()) console.error(`  ${m}`);
  process.exit(1);
}
console.log(`check-media: all ${paths.length} photos are in R2`);
