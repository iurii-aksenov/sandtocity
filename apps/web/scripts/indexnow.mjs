// Tells Bing, Yandex and the other IndexNow engines (Bing's index is also what Copilot reads) that pages changed.
// Run by hand after a deploy that adds or rewrites pages:
//   node scripts/indexnow.mjs            every page, in every language
//   node scripts/indexnow.mjs /places    only the pages whose path contains the word
// The key is public by design: the engines check that the site serves it as /<key>.txt, so it is read from there (public/).
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

const SITE = "https://sandtocity.ae";
const PUBLIC = path.resolve(import.meta.dirname, "..", "public");
const file = (await readdir(PUBLIC)).find((f) => /^[0-9a-f]{32}\.txt$/.test(f));
if (!file) {
  console.error("indexnow: no key file in public/");
  process.exit(1);
}
const KEY = path.basename(file, ".txt");

// The pages of src/app/sitemap.ts, from the same data: the live sitemap is behind the bot check, and a script must not pose as a browser.
const read = (file) => readFile(path.resolve(PUBLIC, "..", file), "utf8");
const locales = JSON.parse((await read("src/lib/locale.ts")).match(/LOCALES = (\[[^\]]+\])/)[1]);
const emirates = [...(await read("src/lib/emirates.ts")).matchAll(/{ id: "([a-z_]+)"/g)].map((m) => m[1]);
const areas = JSON.parse(await read("public/samples/catalog.json")).areas.map((a) => a.id);
const photos = JSON.parse(await read("public/archive/manifest.json")).photos.filter((p) => !p.place).map((p) => p.id);
const slug = (id) => id.replace(/_/g, "-");
const paths = ["/", "/places", "/photos", "/how-it-works", "/about", ...emirates.map((e) => `/emirates/${slug(e)}`), ...areas.map((a) => `/places/${slug(a)}`), ...photos.map((p) => `/photos/${slug(p)}`)];
const only = process.argv.slice(2).find((a) => !a.startsWith("--"));
const urlList = locales
  .flatMap((l) => paths.map((p) => (l === "en" ? p : p === "/" ? `/${l}` : `/${l}${p}`)))
  .filter((p) => !only || p.includes(only))
  .map((p) => `${SITE}${p === "/" ? "" : p}`);
if (process.argv.includes("--dry")) {
  console.log(`indexnow: would send ${urlList.length} pages\n${urlList.slice(0, 12).join("\n")}`);
  process.exit(0);
}

const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: new URL(SITE).host, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList }),
});
console.log(`indexnow: ${urlList.length} pages sent, answer ${res.status}`);
if (!res.ok) process.exit(1);
