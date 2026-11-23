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
const PAPER = "#ffffff";
const LIGHT = "#ffffff";
const MIST = "#8c8c8c";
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

function chip(x, anchor, year, sensor) {
  // A square tag: the year big in the serif, the sensor small in capitals; width follows the sensor name.
  const w = 182 + sensor.length * 12;
  const left = anchor === "start" ? x : x - w;
  return `
    <rect x="${left}" y="28" width="${w}" height="76" fill="${INK}" fill-opacity="0.82"/>
    <text x="${left + 22}" y="88" font-family="${SERIF}" font-size="56" fill="${LIGHT}">${year}</text>
    <text x="${left + 160}" y="80" font-size="16" letter-spacing="2" fill="${LIGHT}" fill-opacity="0.75">${esc(sensor.toUpperCase())}</text>`;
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
  ${chip(28, "start", before.year, before.label)}
  ${chip(W - 28, "end", after.year, after.label)}
  <rect x="${HALF - 3}" y="0" width="6" height="${H}" fill="#ffffff"/>
  <rect x="${HALF - 40}" y="${H / 2 - 70}" width="80" height="80" fill="#ffffff"/>
  <path d="M${HALF - 23} ${H / 2 - 30} l14 -10 v20 z M${HALF + 23} ${H / 2 - 30} l-14 -10 v20 z" fill="${INK}"/>
  <rect x="0" y="${H - 210}" width="${W}" height="210" fill="url(#fade)"/>
  <text x="36" y="${H - 80}" font-family="${SERIF}" font-size="60" fill="#ffffff">${esc(name)}</text>
  <text x="38" y="${H - 38}" font-size="18" letter-spacing="2.5" fill="#ffffff" fill-opacity="0.8">${esc(emirate.toUpperCase())} · SEEN FROM SPACE · ${before.year}–${after.year}</text>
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
  ${chip(28, "start", before.year, before.label)}
  ${chip(W - 28, "end", after.year, after.label)}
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


// The site card: the Palm year by year as a contact sheet, so the preview itself shows "from sand
// to city". The years show open sea, the Palm appearing (2002 → 2003) and the city filling in.
const HERO = "marina_palm";
const SHEET_YEARS = [1986, 1996, 2001, 2002, 2003, 2004, 2006, 2008, 2012, 2016, 2020];
// Part of the frame in each tile, as fractions of the frame: the Palm and the coast below it.
const SHEET_CROP = { left: 0.22, top: 0.1, width: 0.42 };

async function siteCard(catalog, out) {
  const sorted = (a) => [...a.frames].sort((x, y) => x.year - y.year);
  const frames = sorted(catalog.areas.find((a) => a.id === HERO));
  const first = Math.min(...catalog.areas.map((a) => sorted(a)[0].year));
  const last = Math.max(...catalog.areas.map((a) => sorted(a).at(-1).year));
  // Nearest frame to each wanted year (a year can be missing), plus the newest one; no repeats.
  const nearest = (y) => frames.reduce((b, f) => (Math.abs(f.year - y) < Math.abs(b.year - y) ? f : b));
  const picks = [...new Map([...SHEET_YEARS.map(nearest), frames.at(-1)].map((f) => [f.year, f])).values()];
  // A checkout without the frame JPEGs (the deploy worktree: frames and previews live in R2) keeps the card it has.
  if ((await Promise.all(picks.map((f) => mtime(path.join(PUBLIC, f.src))))).some((t) => t === 0)) {
    console.warn("og-images: site card skipped (source JPEG missing)");
    return false;
  }

  const PX = 470; // the title panel's width
  const COLS = 6;
  const GAP = 6;
  const PAD = 24;
  const rows = Math.ceil(picks.length / COLS);
  const tw = Math.floor((W - PX - PAD - GAP * (COLS - 1)) / COLS);
  const th = Math.floor((H - 2 * PAD - GAP * (rows - 1)) / rows);
  // Landsat frames are smaller than Sentinel-2 ones: bring each to the largest size so the crop matches.
  const metas = await Promise.all(picks.map((f) => sharp(path.join(PUBLIC, f.src)).metadata()));
  const FW = Math.max(...metas.map((m) => m.width));
  const FH = Math.max(...metas.map((m) => m.height));
  const cx = Math.round(FW * SHEET_CROP.left);
  const cy = Math.round(FH * SHEET_CROP.top);
  const cw = Math.round(FW * SHEET_CROP.width);
  const ch = Math.min(FH - cy, Math.round((cw * th) / tw));
  const mask = Buffer.from(`<svg width="${tw}" height="${th}"><rect width="${tw}" height="${th}" fill="#fff"/></svg>`);
  const tiles = [];
  for (const [i, f] of picks.entries()) {
    const grid = await sharp(path.join(PUBLIC, f.src)).resize(FW, FH).toBuffer();
    const img = await sharp(grid).extract({ left: cx, top: cy, width: cw, height: ch }).resize(tw, th).toBuffer();
    const tile = await sharp(img).composite([{ input: mask, blend: "dest-in" }]).png().toBuffer();
    tiles.push({ input: tile, left: PX + (i % COLS) * (tw + GAP), top: PAD + Math.floor(i / COLS) * (th + GAP), year: f.year });
  }

  const pills = tiles
    .map(
      (t) => `<rect x="${t.left}" y="${t.top + th - 30}" width="62" height="30" fill="${INK}" fill-opacity="0.8"/>
    <text x="${t.left + 31}" y="${t.top + th - 9}" font-size="17" letter-spacing="1" fill="${LIGHT}" text-anchor="middle">${t.year}</text>`,
    )
    .join("");

  const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="${SANS}">
  ${pills}
  <g transform="translate(44 44) scale(0.6)" fill="${INK}">${MARK}</g>
  <text x="90" y="72" font-size="18" letter-spacing="3" fill="${INK}">${esc(DOMAIN.toUpperCase())}</text>
  <rect x="44" y="96" width="${PX - 88}" height="1" fill="${INK}" fill-opacity="0.25"/>
  <text x="42" y="268" font-family="${SERIF}" font-size="88" fill="${INK}">From sand</text>
  <text x="42" y="354" font-family="${SERIF}" font-size="88" font-style="italic" fill="${INK}">to city</text>
  <text x="46" y="410" font-size="22" fill="${INK}" fill-opacity="0.75">The UAE from space,</text>
  <text x="46" y="440" font-size="22" fill="${INK}" fill-opacity="0.75">almost every year ${first}–${last}</text>
  <rect x="44" y="548" width="${PX - 88}" height="1" fill="${INK}" fill-opacity="0.25"/>
  <text x="46" y="580" font-size="15" letter-spacing="2.5" fill="${INK}">PALM JUMEIRAH, YEAR BY YEAR</text>
  <text x="46" y="604" font-size="15" letter-spacing="2.5" fill="${MIST}">${catalog.areas.length} PLACES · ALL 7 EMIRATES</text>
</svg>`);

  await sharp({ create: { width: W, height: H, channels: 3, background: PAPER } })
    .composite([...tiles.map(({ input, left, top }) => ({ input, left, top })), { input: svg, left: 0, top: 0 }])
    .jpeg({ quality: 80, mozjpeg: true })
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
