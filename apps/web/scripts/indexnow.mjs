// Tells Bing, Yandex and the other IndexNow engines (Bing's index is also what Copilot reads) that pages changed.
// Run by hand after a deploy that adds or rewrites pages:
//   node scripts/indexnow.mjs            every page of the live sitemap
//   node scripts/indexnow.mjs /places    only the pages whose path contains the word
// The key is public by design: the engines check that the site serves it as /<key>.txt, so it is read from there (public/).
import { readdir } from "node:fs/promises";
import path from "node:path";

const SITE = "https://sandtocity.ae";
const PUBLIC = path.resolve(import.meta.dirname, "..", "public");
const file = (await readdir(PUBLIC)).find((f) => /^[0-9a-f]{32}\.txt$/.test(f));
if (!file) {
  console.error("indexnow: no key file in public/");
  process.exit(1);
}
const KEY = path.basename(file, ".txt");

const xml = await (await fetch(`${SITE}/sitemap.xml`, { headers: { "User-Agent": "Mozilla/5.0" } })).text();
const only = process.argv[2];
const urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).filter((u) => !only || new URL(u).pathname.includes(only));
if (!urlList.length) {
  console.error("indexnow: no pages found in the sitemap");
  process.exit(1);
}
const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: new URL(SITE).host, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList }),
});
console.log(`indexnow: ${urlList.length} pages sent, answer ${res.status}`);
if (!res.ok) process.exit(1);
