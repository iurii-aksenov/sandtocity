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

// The brand mark "Meet" (src/app/icon.svg), drawn just before the domain, bottom right.
const MARK = '<path d="M10 10A22 22 0 0 1 10 54V44A12 12 0 0 0 10 20Z"/><path d="M54 10A22 22 0 0 0 54 54V44A12 12 0 0 1 54 20Z"/>';
const signature = (y) =>
  `<g transform="translate(${W - 36 - DOMAIN.length * 13 - 42} ${y - 27}) scale(0.62) translate(-8 -8)" fill="#d3b98a">${MARK}</g>`;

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

function chip(x, anchor, year, sensor) {
  // Pill with the year big and the sensor small; width follows the sensor name.
  const w = 182 + sensor.length * 11;
  const left = anchor === "start" ? x : x - w;
  return `
    <rect x="${left}" y="28" width="${w}" height="76" rx="38" fill="#07100b" fill-opacity="0.8"/>
    <text x="${left + 26}" y="86" font-size="54" font-weight="700" fill="#efebe2">${year}</text>
    <text x="${left + 160}" y="84" font-size="20" fill="#efebe2" fill-opacity="0.75">${esc(sensor)}</text>`;
}

function overlay({ name, emirate, before, after }) {
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="Helvetica Neue, Helvetica, Arial, sans-serif">
  <defs>
    <linearGradient id="fade" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0" stop-color="#07100b" stop-opacity="0.94"/>
      <stop offset="0.55" stop-color="#07100b" stop-opacity="0.6"/>
      <stop offset="1" stop-color="#07100b" stop-opacity="0"/>
    </linearGradient>
  </defs>
  ${chip(28, "start", before.year, before.label)}
  ${chip(W - 28, "end", after.year, after.label)}
  <rect x="${HALF - 3}" y="0" width="6" height="${H}" fill="#ffffff"/>
  <circle cx="${HALF}" cy="${H / 2 - 30}" r="40" fill="#ffffff"/>
  <path d="M${HALF - 23} ${H / 2 - 30} l14 -10 v20 z M${HALF + 23} ${H / 2 - 30} l-14 -10 v20 z" fill="#07100b"/>
  <rect x="0" y="${H - 210}" width="${W}" height="210" fill="url(#fade)"/>
  <text x="36" y="${H - 78}" font-size="50" font-weight="700" fill="#ffffff">${esc(name)}</text>
  <text x="36" y="${H - 36}" font-size="26" fill="#ffffff" fill-opacity="0.82">${esc(emirate)} · seen from space · ${before.year} to ${after.year}</text>
  ${signature(H - 36)}
  <text x="${W - 36}" y="${H - 36}" font-size="28" font-weight="700" fill="#d3b98a" text-anchor="end">${DOMAIN}</text>
</svg>`);
}

function mineOverlay({ name, since, before, after }) {
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="Helvetica Neue, Helvetica, Arial, sans-serif">
  <defs>
    <linearGradient id="fade" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0" stop-color="#07100b" stop-opacity="0.96"/>
      <stop offset="0.6" stop-color="#07100b" stop-opacity="0.7"/>
      <stop offset="1" stop-color="#07100b" stop-opacity="0"/>
    </linearGradient>
  </defs>
  ${chip(28, "start", before.year, before.label)}
  ${chip(W - 28, "end", after.year, after.label)}
  <rect x="${HALF - 3}" y="0" width="6" height="${H}" fill="#ffffff"/>
  <circle cx="${HALF}" cy="${H / 2 - 60}" r="40" fill="#ffffff"/>
  <path d="M${HALF - 23} ${H / 2 - 60} l14 -10 v20 z M${HALF + 23} ${H / 2 - 60} l-14 -10 v20 z" fill="#07100b"/>
  <rect x="0" y="${H - 290}" width="${W}" height="290" fill="url(#fade)"/>
  <text x="36" y="${H - 168}" font-size="28" font-weight="700" fill="#d3b98a" letter-spacing="3">IN THE UAE SINCE</text>
  <text x="36" y="${H - 92}" font-size="76" font-weight="800" fill="#ffffff" letter-spacing="-1">${since} <tspan fill="#d3b98a">→</tspan> today</text>
  <text x="36" y="${H - 36}" font-size="28" fill="#ffffff" fill-opacity="0.85">${esc(clip(name, 40))} · What’s your year?</text>
  ${signature(H - 36)}
  <text x="${W - 36}" y="${H - 36}" font-size="28" font-weight="700" fill="#d3b98a" text-anchor="end">${DOMAIN}</text>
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
  await sharp({ create: { width: W, height: H, channels: 3, background: "#07100b" } })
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
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="Helvetica Neue, Helvetica, Arial, sans-serif">
  <defs>
    <linearGradient id="fade" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0" stop-color="#07100b" stop-opacity="0.94"/>
      <stop offset="0.55" stop-color="#07100b" stop-opacity="0.6"/>
      <stop offset="1" stop-color="#07100b" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect x="28" y="28" width="170" height="76" rx="38" fill="#07100b" fill-opacity="0.8"/>
  <text x="113" y="${photo.yearTo ? 80 : 86}" font-size="${photo.yearTo ? 38 : 54}" font-weight="700" fill="#efebe2" text-anchor="middle">${photo.yearTo ? `${photo.year}–${Math.floor(photo.year / 100) === Math.floor(photo.yearTo / 100) ? String(photo.yearTo).slice(2) : photo.yearTo}` : photo.year}</text>
  <rect x="0" y="${H - 210}" width="${W}" height="210" fill="url(#fade)"/>
  <text x="36" y="${H - 78}" font-size="44" font-weight="700" fill="#ffffff">${esc(clip(photo.title, 50))}</text>
  <text x="36" y="${H - 36}" font-size="22" fill="#ffffff" fill-opacity="0.75">${esc(clip(`Photo: ${photo.credit} · ${photo.license}`, 64))}</text>
  ${signature(H - 36)}
  <text x="${W - 36}" y="${H - 36}" font-size="28" font-weight="700" fill="#d3b98a" text-anchor="end">${DOMAIN}</text>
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


// One place per emirate for the site card's strip, in the order the site lists emirates.
const STRIP = [
  ["downtown", "Dubai"],
  ["yas_island", "Abu Dhabi"],
  ["sharjah_creek", "Sharjah"],
  ["ajman_corniche", "Ajman"],
  ["uaq_creek", "Umm Al Quwain"],
  ["rak_marjan", "Ras Al Khaimah"],
  ["fujairah_port", "Fujairah"],
];
const HERO = "marina_palm";

async function siteCard(catalog, out) {
  const byId = new Map(catalog.areas.map((a) => [a.id, a]));
  const sorted = (a) => [...a.frames].sort((x, y) => x.year - y.year);
  const hero = sorted(byId.get(HERO));
  const first = Math.min(...catalog.areas.map((a) => sorted(a)[0].year));
  const last = Math.max(...catalog.areas.map((a) => sorted(a).at(-1).year));

  // Hero: the Palm, 1990 | now, split like Swipe mode.
  const HX = 560;
  const HW = W - HX;
  const HH = 420;
  const half = HW / 2;
  const crop = (src, w, h) => sharp(path.join(PUBLIC, src)).resize(w, h, { fit: "cover", position: "centre" }).toBuffer();
  const [heroBefore, heroAfter] = await Promise.all([crop(hero[0].src, half, HH), crop(hero.at(-1).src, half, HH)]);

  // Strip: newest winter of one place per emirate.
  const GAP = 12;
  const SX = 48;
  const SY = 452;
  const TW = Math.floor((W - 2 * SX - GAP * (STRIP.length - 1)) / STRIP.length);
  const TH = 130;
  const tiles = [];
  for (const [i, [id]] of STRIP.entries()) {
    const area = byId.get(id);
    if (!area) continue;
    const img = await crop(sorted(area).at(-1).src, TW, TH);
    const mask = Buffer.from(`<svg width="${TW}" height="${TH}"><rect width="${TW}" height="${TH}" rx="14" fill="#fff"/></svg>`);
    const rounded = await sharp(img).composite([{ input: mask, blend: "dest-in" }]).png().toBuffer();
    tiles.push({ input: rounded, left: SX + i * (TW + GAP), top: SY });
  }

  const labels = STRIP.map(([, name], i) => {
    const x = SX + i * (TW + GAP);
    return `<rect x="${x}" y="${SY + TH - 40}" width="${TW}" height="40" rx="0" fill="url(#tileFade)"/>
      <text x="${x + 12}" y="${SY + TH - 13}" font-size="17" font-weight="700" fill="#ffffff">${esc(name)}</text>`;
  }).join("");

  const icon = await sharp(await readFile(path.join(ROOT, "src", "app", "icon.svg")), { density: 400 }).resize(60, 60).png().toBuffer();

  const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="Helvetica Neue, Helvetica, Arial, sans-serif">
  <defs>
    <linearGradient id="heroFade" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#07100b" stop-opacity="1"/>
      <stop offset="1" stop-color="#07100b" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="heroBottom" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0" stop-color="#07100b" stop-opacity="1"/>
      <stop offset="1" stop-color="#07100b" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="tileFade" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0" stop-color="#07100b" stop-opacity="0.85"/>
      <stop offset="1" stop-color="#07100b" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect x="${HX}" y="0" width="120" height="${HH}" fill="url(#heroFade)"/>
  <rect x="${HX}" y="${HH - 70}" width="${HW}" height="70" fill="url(#heroBottom)"/>
  <rect x="${HX + half - 2}" y="0" width="4" height="${HH - 40}" fill="#ffffff"/>
  <circle cx="${HX + half}" cy="${HH / 2 - 20}" r="30" fill="#ffffff"/>
  <path d="M${HX + half - 17} ${HH / 2 - 20} l11 -8 v16 z M${HX + half + 17} ${HH / 2 - 20} l-11 -8 v16 z" fill="#07100b"/>
  <rect x="${HX + 24}" y="24" width="96" height="44" rx="22" fill="#07100b" fill-opacity="0.8"/>
  <text x="${HX + 72}" y="55" font-size="28" font-weight="700" fill="#efebe2" text-anchor="middle">${hero[0].year}</text>
  <rect x="${W - 120}" y="24" width="96" height="44" rx="22" fill="#07100b" fill-opacity="0.8"/>
  <text x="${W - 72}" y="55" font-size="28" font-weight="700" fill="#efebe2" text-anchor="middle">${hero.at(-1).year}</text>

  <text x="124" y="88" font-size="34" font-weight="700" fill="#d3b98a">${esc(DOMAIN)}</text>
  <text x="48" y="230" font-size="70" font-weight="800" fill="#efebe2" letter-spacing="-1.5">From sand</text>
  <text x="48" y="306" font-size="70" font-weight="800" fill="#efebe2" letter-spacing="-1.5">to city</text>
  <text x="48" y="358" font-size="27" fill="#efebe2" fill-opacity="0.85">All 7 Emirates from space, ${first} to ${last}</text>
  <text x="48" y="398" font-size="21" fill="#8fa3a8">${catalog.areas.length} places · year by year · Landsat and Sentinel-2</text>
  ${labels}
</svg>`);

  await sharp({ create: { width: W, height: H, channels: 3, background: "#07100b" } })
    .composite([
      { input: heroBefore, left: HX, top: 0 },
      { input: heroAfter, left: HX + half, top: 0 },
      ...tiles,
      { input: svg, left: 0, top: 0 },
      { input: icon, left: 48, top: 44 },
    ])
    .jpeg({ quality: 78, mozjpeg: true })
    .toFile(out);
}

async function main() {
  let catalog;
  try {
    catalog = JSON.parse(await readFile(path.join(PUBLIC, "samples", "catalog.json"), "utf8"));
  } catch {
    console.warn("og-images: no public/samples/catalog.json, skipped (run scripts/media.sh restore)");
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
    await siteCard(catalog, site);
    made++;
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
