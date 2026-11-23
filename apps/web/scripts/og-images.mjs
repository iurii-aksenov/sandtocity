// Link-preview pictures for shared views: old winter | newest winter, split like Swipe mode.
// Writes public/og/<area>/<before>-<last>.jpg for every frame year of every area, and
// public/og/photos/<id>.jpg for every archive photo (the originals are up to 5 MB).
//
// Why files and not a runtime /og route: ImageResponse only makes PNG (about 2 MB for two
// satellite frames; WhatsApp drops previews that big), and rendering per request costs far more
// CPU than a Worker on the free plan gets. JPEG at build time is ~100 KB and free to serve.
//
// public/og/<area>/me-<year>.jpg is the "My year" card: the frame nearest to the year someone
// arrived in the UAE | newest winter, with "My first year in the UAE: <year>" on it. One per place
// and year from the place's first frame to the year before its newest one (ogMine in src/lib/my-year.ts
// uses the same rule). Earlier years fall back to the plain pair card.
//
// public/og/site.jpg is the card for pages that are not one place (home, /places, /about, /how-it-works).
//
// Incremental: an image is redrawn only when its frames or this script are newer.
// Runs before `next dev` and `next build` (package.json). Output is git-ignored.

import { mkdir, readdir, readFile, rm, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PUBLIC = path.join(ROOT, "public");
const OUT = path.join(PUBLIC, "og");
const W = 1200;
const H = 630;
const HALF = W / 2;
const SELF = fileURLToPath(import.meta.url);
const SITE_TS = path.join(ROOT, "src", "lib", "site.ts");
// The domain printed on the pictures comes from SITE.domain, the one place it is set.
const DOMAIN = (await readFile(SITE_TS, "utf8")).match(/domain:\s*"([^"]+)"/)?.[1] ?? "";

// Magazine palette (globals.css): ink and paper, greys between. Titles in a Didone serif the renderer
// finds on macOS (Instrument Serif, the site's own, is a web font only); small type in Helvetica capitals.
const INK = "#0a0a0a";
const LIGHT = "#ffffff";
// Quoted: an unquoted family with a number in it ("Bodoni 72") voids the whole list.
const SERIF = "'Bodoni 72', Didot, 'Times New Roman', serif";
const SANS = "Helvetica Neue, Helvetica, Arial, sans-serif";

// The brand mark "Meet" (src/app/icon.svg), drawn just before the domain, bottom right.
const MARK = '<path d="M10 10A22 22 0 0 1 10 54V44A12 12 0 0 0 10 20Z"/><path d="M54 10A22 22 0 0 0 54 54V44A12 12 0 0 1 54 20Z"/>';
const signature = (y) =>
  `<g transform="translate(${W - 36 - DOMAIN.length * 15.5 - 40} ${y - 22}) scale(0.5) translate(-8 -8)" fill="${LIGHT}">${MARK}</g>`;

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]);
// Emirate ids are snake_case of the English names ("umm_al_quwain" → "Umm Al Quwain").
const titleCase = (id) => id.split("_").map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");

async function mtime(file) {
  try {
    return (await stat(file)).mtimeMs;
  } catch {
    return 0;
  }
}

function chip(x, anchor, year) {
  // The year alone, big in the serif, on a square tag: no satellite names on a card people share.
  const w = 168;
  const left = anchor === "start" ? x : x - w;
  return `
    <rect x="${left}" y="28" width="${w}" height="76" fill="${INK}" fill-opacity="0.82"/>
    <text x="${left + w / 2}" y="88" font-family="${SERIF}" font-size="56" fill="${LIGHT}" text-anchor="middle">${year}</text>`;
}

function overlay({ name, emirate, before, after }) {
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="${SANS}">
  <defs>
    <linearGradient id="fade" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0" stop-color="${INK}" stop-opacity="0.94"/>
      <stop offset="0.55" stop-color="${INK}" stop-opacity="0.6"/>
      <stop offset="1" stop-color="${INK}" stop-opacity="0"/>
    </linearGradient>
  </defs>
  ${chip(28, "start", before.year)}
  ${chip(W - 28, "end", after.year)}
  <rect x="${HALF - 3}" y="0" width="6" height="${H}" fill="#ffffff"/>
  <rect x="${HALF - 40}" y="${H / 2 - 70}" width="80" height="80" fill="#ffffff"/>
  <path d="M${HALF - 23} ${H / 2 - 30} l14 -10 v20 z M${HALF + 23} ${H / 2 - 30} l-14 -10 v20 z" fill="${INK}"/>
  <rect x="0" y="${H - 210}" width="${W}" height="210" fill="url(#fade)"/>
  <text x="36" y="${H - 80}" font-family="${SERIF}" font-size="60" fill="#ffffff">${esc(name)}</text>
  <text x="38" y="${H - 38}" font-size="18" letter-spacing="2.5" fill="#ffffff" fill-opacity="0.8">${esc(emirate.toUpperCase())} · ${before.year} → ${after.year}</text>
  ${signature(H - 36)}
  <text x="${W - 36}" y="${H - 36}" font-size="20" letter-spacing="2.5" fill="${LIGHT}" text-anchor="end">${DOMAIN.toUpperCase()}</text>
</svg>`);
}

function mineOverlay({ name, since, before, after }) {
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="${SANS}">
  <defs>
    <linearGradient id="fade" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0" stop-color="${INK}" stop-opacity="0.96"/>
      <stop offset="0.6" stop-color="${INK}" stop-opacity="0.7"/>
      <stop offset="1" stop-color="${INK}" stop-opacity="0"/>
    </linearGradient>
  </defs>
  ${chip(28, "start", before.year)}
  ${chip(W - 28, "end", after.year)}
  <rect x="${HALF - 3}" y="0" width="6" height="${H}" fill="#ffffff"/>
  <rect x="${HALF - 40}" y="${H / 2 - 100}" width="80" height="80" fill="#ffffff"/>
  <path d="M${HALF - 23} ${H / 2 - 60} l14 -10 v20 z M${HALF + 23} ${H / 2 - 60} l-14 -10 v20 z" fill="${INK}"/>
  <rect x="0" y="${H - 290}" width="${W}" height="290" fill="url(#fade)"/>
  <text x="38" y="${H - 172}" font-size="20" letter-spacing="3" fill="${LIGHT}" fill-opacity="0.75">IN THE UAE SINCE</text>
  <text x="36" y="${H - 92}" font-family="${SERIF}" font-size="84" fill="#ffffff">${since} → <tspan font-style="italic">today</tspan></text>
  <text x="38" y="${H - 38}" font-size="18" letter-spacing="2.5" fill="#ffffff" fill-opacity="0.82">${esc(clip(name, 40).toUpperCase())} · WHAT’S YOUR YEAR?</text>
  ${signature(H - 36)}
  <text x="${W - 36}" y="${H - 36}" font-size="20" letter-spacing="2.5" fill="${LIGHT}" text-anchor="end">${DOMAIN.toUpperCase()}</text>
</svg>`);
}

/** Same rule as ogMine() in src/lib/my-year.ts: which "My year" cards exist for a place. */
function mineYears(frames) {
  const first = frames[0].year;
  const last = frames[frames.length - 1].year;
  const out = [];
  for (let since = first; since < last; since++) {
    const before = frames.reduce((best, f) => (Math.abs(f.year - since) < Math.abs(best.year - since) ? f : best));
    if (before.year !== last) out.push({ since, before });
  }
  return out;
}

async function panel(src) {
  return sharp(path.join(PUBLIC, src)).resize(HALF, H, { fit: "cover", position: "centre" }).toBuffer();
}

async function render(area, before, after, out, since) {
  const [left, right] = await Promise.all([panel(before.src), panel(after.src)]);
  const text =
    since != null
      ? mineOverlay({ name: area.title, since, before, after })
      : overlay({ name: area.title, emirate: titleCase(area.emirate ?? "dubai"), before, after });
  await sharp({ create: { width: W, height: H, channels: 3, background: INK } })
    .composite([
      { input: left, left: 0, top: 0 },
      { input: right, left: HALF, top: 0 },
      { input: text, left: 0, top: 0 },
    ])
    .jpeg({ quality: 72, mozjpeg: true })
    .toFile(out);
}

const clip = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

function photoOverlay(photo) {
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="${SANS}">
  <defs>
    <linearGradient id="fade" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0" stop-color="${INK}" stop-opacity="0.94"/>
      <stop offset="0.55" stop-color="${INK}" stop-opacity="0.6"/>
      <stop offset="1" stop-color="${INK}" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect x="28" y="28" width="170" height="76" fill="${INK}" fill-opacity="0.82"/>
  <text x="113" y="${photo.yearTo ? 82 : 88}" font-family="${SERIF}" font-size="${photo.yearTo ? 40 : 56}" fill="${LIGHT}" text-anchor="middle">${photo.yearTo ? `${photo.year}–${Math.floor(photo.year / 100) === Math.floor(photo.yearTo / 100) ? String(photo.yearTo).slice(2) : photo.yearTo}` : photo.year}</text>
  <rect x="0" y="${H - 210}" width="${W}" height="210" fill="url(#fade)"/>
  <text x="36" y="${H - 80}" font-family="${SERIF}" font-size="52" fill="#ffffff">${esc(clip(photo.title, 46))}</text>
  <text x="38" y="${H - 38}" font-size="17" letter-spacing="1.5" fill="#ffffff" fill-opacity="0.75">${esc(clip(`Photo: ${photo.credit} · ${photo.license}`, 60))}</text>
  ${signature(H - 36)}
  <text x="${W - 36}" y="${H - 36}" font-size="20" letter-spacing="2.5" fill="${LIGHT}" text-anchor="end">${DOMAIN.toUpperCase()}</text>
</svg>`);
}

async function photos(selfTime) {
  let manifest;
  try {
    manifest = JSON.parse(await readFile(path.join(PUBLIC, "archive", "manifest.json"), "utf8"));
  } catch {
    return { made: 0, missing: 0 };
  }
  await mkdir(path.join(OUT, "photos"), { recursive: true });
  let made = 0;
  let missing = 0;
  for (const photo of manifest.photos) {
    const src = path.join(PUBLIC, photo.src);
    const out = path.join(OUT, "photos", `${photo.id}.jpg`);
    const t = await mtime(src);
    if (!t) {
      missing++;
      continue;
    }
    if ((await mtime(out)) > Math.max(t, selfTime)) continue;
    await sharp(src)
      .rotate()
      .resize(W, H, { fit: "cover", position: "attention" })
      .composite([{ input: photoOverlay(photo), left: 0, top: 0 }])
      .jpeg({ quality: 72, mozjpeg: true })
      .toFile(out);
    made++;
  }
  return { made, missing };
}


// The site card: the Palm, sea in the first winter and a city in the last, split down the middle.
const HERO = "marina_palm";

async function siteCard(catalog, out) {
  const sorted = (a) => [...a.frames].sort((x, y) => x.year - y.year);
  const frames = sorted(catalog.areas.find((a) => a.id === HERO));
  const first = Math.min(...catalog.areas.map((a) => sorted(a)[0].year));
  const last = Math.max(...catalog.areas.map((a) => sorted(a).at(-1).year));
  // A magazine cover: the Palm's window in its first winter on the left, its last on the right, the title over both.
  const then = frames[0];
  const now = frames.at(-1);
  // A checkout without the frame JPEGs (the deploy worktree: frames and previews live in R2) keeps the card it has.
  if ((await Promise.all([then, now].map((f) => mtime(path.join(PUBLIC, f.src))))).some((t) => t === 0)) {
    console.warn("og-images: site card skipped (source JPEG missing)");
    return false;
  }
  // Landsat frames are smaller than Sentinel-2 ones: bring both to the larger size so the crop matches.
  const metas = await Promise.all([then, now].map((f) => sharp(path.join(PUBLIC, f.src)).metadata()));
  const FW = Math.max(...metas.map((m) => m.width));
  const FH = Math.max(...metas.map((m) => m.height));
  // A diptych: the same window, the Palm and the coast behind it, whole in each half.
  const cw = Math.round(FW * 0.64);
  const ch = Math.min(FH, Math.round((cw * H) / HALF));
  const cx = Math.round(FW * 0.34);
  const cy = Math.round(Math.max(0, Math.min(FH - ch, FH * 0.14)));
  const half = async (f) => {
    const full = await sharp(path.join(PUBLIC, f.src)).resize(FW, FH).toBuffer();
    return sharp(full).extract({ left: cx, top: cy, width: cw, height: ch }).resize(HALF, H).toBuffer();
  };
  const [left, right] = await Promise.all([half(then), half(now)]);

  const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="${SANS}">
  <defs>
    <radialGradient id="dim" cx="0.5" cy="0.5" r="0.75">
      <stop offset="0" stop-color="${INK}" stop-opacity="0.3"/>
      <stop offset="1" stop-color="${INK}" stop-opacity="0.7"/>
    </radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#dim)"/>
  <rect x="${HALF - 1}" y="0" width="2" height="${H}" fill="#ffffff"/>
  <g transform="translate(40 36) scale(0.4) translate(-8 -8)" fill="#ffffff">${MARK}</g>
  <text x="72" y="54" font-size="16" letter-spacing="3" fill="#ffffff" fill-opacity="0.9">SAND TO CITY</text>
  <text x="${W - 40}" y="54" font-size="16" letter-spacing="3" fill="#ffffff" fill-opacity="0.85" text-anchor="end">VOL. ${first}–${last}</text>
  <text x="${HALF}" y="300" font-family="${SERIF}" font-size="118" fill="#ffffff" text-anchor="middle">From sand</text>
  <text x="${HALF}" y="410" font-family="${SERIF}" font-size="118" font-style="italic" fill="#ffffff" text-anchor="middle">to city</text>
  <text x="${HALF}" y="470" font-size="17" letter-spacing="3.5" fill="#ffffff" fill-opacity="0.85" text-anchor="middle">THE UAE FROM SPACE, YEAR BY YEAR</text>
  <text x="40" y="${H - 40}" font-family="${SERIF}" font-size="54" fill="#ffffff">${then.year}</text>
  <text x="${W - 40}" y="${H - 40}" font-family="${SERIF}" font-size="54" font-style="italic" fill="#ffffff" text-anchor="end">${now.year}</text>
  <text x="${HALF}" y="${H - 48}" font-size="15" letter-spacing="3" fill="#ffffff" fill-opacity="0.7" text-anchor="middle">${esc(DOMAIN.toUpperCase())}</text>
</svg>`);

  await sharp({ create: { width: W, height: H, channels: 3, background: INK } })
    .composite([
      { input: left, left: 0, top: 0 },
      { input: right, left: HALF, top: 0 },
      { input: svg, left: 0, top: 0 },
    ])
    .jpeg({ quality: 82, mozjpeg: true })
    .toFile(out);
  return true;
}

async function main() {
  let catalog;
  try {
    catalog = JSON.parse(await readFile(path.join(PUBLIC, "samples", "catalog.json"), "utf8"));
  } catch {
    console.warn("og-images: no public/samples/catalog.json, skipped (run scripts/media.sh restore)");
    return;
  }
  // `node scripts/og-images.mjs --site`: only the site card, to try its layout without redrawing every preview.
  if (process.argv.includes("--site")) {
    await siteCard(catalog, path.join(OUT, "site.jpg"));
    console.log("og-images: site card drawn");
    return;
  }
  // Redraw everything when this script or the domain changes.
  const selfTime = Math.max(await mtime(SELF), await mtime(SITE_TS));
  let made = 0;
  let missing = 0;
  const wanted = new Set(); // every file this run should leave in public/og
  for (const area of catalog.areas) {
    const frames = [...area.frames].sort((a, b) => a.year - b.year);
    const last = frames[frames.length - 1];
    await mkdir(path.join(OUT, area.id), { recursive: true });
    for (const before of frames.slice(0, -1)) {
      const out = path.join(OUT, area.id, `${before.year}-${last.year}.jpg`);
      wanted.add(out);
      const [b, a] = [await mtime(path.join(PUBLIC, before.src)), await mtime(path.join(PUBLIC, last.src))];
      if (!b || !a) {
        missing++;
        continue;
      }
      if ((await mtime(out)) > Math.max(a, b, selfTime)) continue;
      await render(area, before, last, out);
      made++;
    }
    for (const { since, before } of mineYears(frames)) {
      const out = path.join(OUT, area.id, `me-${since}.jpg`);
      wanted.add(out);
      const [b, a] = [await mtime(path.join(PUBLIC, before.src)), await mtime(path.join(PUBLIC, last.src))];
      if (!b || !a) {
        missing++;
        continue;
      }
      if ((await mtime(out)) > Math.max(a, b, selfTime)) continue;
      await render(area, before, last, out, since);
      made++;
    }
  }
  // The site card: redrawn with any frame change (cheap, one file).
  const site = path.join(OUT, "site.jpg");
  const newestFrame = Math.max(...(await Promise.all(catalog.areas.flatMap((a) => a.frames.map((f) => mtime(path.join(PUBLIC, f.src)))))));
  if ((await mtime(site)) <= Math.max(newestFrame, selfTime)) {
    if (await siteCard(catalog, site)) made++;
  }
  const p = await photos(selfTime);
  made += p.made;
  missing += p.missing;
  // A year dropped from the site (SKIP_YEARS) or a removed place leaves its previews behind.
  let removed = 0;
  for (const dir of await readdir(OUT, { withFileTypes: true })) {
    if (!dir.isDirectory() || dir.name === "photos") continue;
    const folder = path.join(OUT, dir.name);
    if (!catalog.areas.some((a) => a.id === dir.name)) {
      await rm(folder, { recursive: true, force: true });
      removed++;
      continue;
    }
    for (const file of await readdir(folder)) {
      const full = path.join(folder, file);
      if (!wanted.has(full)) {
        await rm(full, { force: true });
        removed++;
      }
    }
  }
  console.log(
    `og-images: ${made} drawn${missing ? `, ${missing} skipped (source JPEG missing)` : ""}${removed ? `, ${removed} stale removed` : ""}`,
  );
}

await main();
