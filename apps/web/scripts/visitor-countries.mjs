// Refreshes the About visitor map (src/lib/visitor-map.ts): which countries people opened the site from.
// Run by hand now and then, then commit the file and push:
//   node scripts/visitor-countries.mjs          last 30 days, merged into the map
//   node scripts/visitor-countries.mjs --dry    print, write nothing
// The token (Zone → Analytics → Read for sandtocity.ae only, expires Dec 2027) is read from
// CLOUDFLARE_API_TOKEN or from .env.analytics.local beside package.json, which git ignores.
//
// Counts come from the edge logs (Cloudflare keeps about 30 days of them): HTML pages served to real
// browsers, with cloud, crawler and scraper networks left out, as in the analytics checks of Dec 2026.
// Only a size per country is written (1 a few, 2 some, 3 many). A country never shrinks or drops off:
// the map shows everyone who has come since VISITORS_SINCE. A new country without a hand-picked point
// in COUNTRY_POINT is written too, but has no dot until a point is added; the script lists those.
import { existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const ZONE = "8d19b9eba0fa49941e78ae5cc4b1c1d2"; // sandtocity.ae
const HOSTS = ["sandtocity.ae", "www.sandtocity.ae"];
const DAYS = 30;
const FILE = path.resolve(import.meta.dirname, "..", "src/lib/visitor-map.ts");
const dry = process.argv.includes("--dry");

// Visits in the window for each size: 100+ many, 15+ some, fewer a few.
const sizeOf = (visits) => (visits >= 100 ? 3 : visits >= 15 ? 2 : 1);
// Networks of servers, not people: clouds, hosts, crawlers, the Webglobe scraper (AS29134).
// Apple, Akamai, Cloudflare and Fastly stay in: iCloud Private Relay sends iPhone users through them.
const SERVER_NET =
  /google|meta platforms|facebook|amazon|microsoft|ovh|hetzner|digitalocean|digital ocean|linode|oracle|alibaba|tencent|huawei cloud|contabo|leaseweb|choopa|vultr|m247|datacamp|cdn77|scaleway|online s\.a\.s|webglobe|semrush|yandex|zscaler|hostinger|ionos|godaddy|colocrossing|psychz|quadranet|g-core|gcore|hosting|server|data ?cent|vps/i;
const BROWSER = /^Mozilla\/5\.0 .*(Chrome|Safari|Firefox|Edg)\//;
const NOT_PERSON = /bot|crawl|spider|slurp|headless|preview|lighthouse|python|curl|wget|httpclient/i;
// Desktop Linux Chrome: the residential-proxy scraper of Dec 2026. Android phones also say "Linux" and stay in.
const PROXY_SCRAPER = (ua) => ua.includes("X11; Linux x86_64") && !ua.includes("Android");

const envFile = path.resolve(import.meta.dirname, "..", ".env.analytics.local");
if (!process.env.CLOUDFLARE_API_TOKEN && existsSync(envFile)) process.loadEnvFile(envFile);
const token = process.env.CLOUDFLARE_API_TOKEN;
if (!token) {
  console.error("visitor-countries: set CLOUDFLARE_API_TOKEN or write it to .env.analytics.local (Zone → Analytics → Read)");
  process.exit(1);
}

const QUERY = `query($zone: String!, $filter: ZoneHttpRequestsAdaptiveGroupsFilter_InputObject!) {
  viewer { zones(filter: { zoneTag: $zone }) {
    httpRequestsAdaptiveGroups(limit: 10000, filter: $filter) {
      sum { visits }
      dimensions { clientCountryName clientAsnDescription userAgent }
    }
  } }
}`;

async function day(date) {
  const filter = {
    date,
    requestSource: "eyeball",
    clientRequestHTTPHost_in: HOSTS,
    edgeResponseStatus: 200,
    edgeResponseContentTypeName: "html",
  };
  const res = await fetch("https://api.cloudflare.com/client/v4/graphql", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query: QUERY, variables: { zone: ZONE, filter } }),
  });
  const body = await res.json();
  if (!res.ok || body.errors?.length) throw new Error(`${date}: ${JSON.stringify(body.errors ?? res.status)}`);
  return body.data.viewer.zones[0]?.httpRequestsAdaptiveGroups ?? [];
}

const visits = {};
const dates = [];
for (let i = DAYS; i >= 1; i--) dates.push(new Date(Date.now() - i * 864e5).toISOString().slice(0, 10));
for (const date of dates) {
  const groups = await day(date);
  if (groups.length >= 10000) console.warn(`visitor-countries: ${date} hit the 10000-row limit, some visits are missing`);
  for (const { sum, dimensions: d } of groups) {
    if (!sum.visits) continue;
    const ua = d.userAgent ?? "";
    const code = d.clientCountryName;
    if (!/^[A-Z]{2}$/.test(code ?? "") || code === "XX" || code === "T1") continue;
    if (SERVER_NET.test(d.clientAsnDescription ?? "") || !BROWSER.test(ua) || NOT_PERSON.test(ua) || PROXY_SCRAPER(ua)) continue;
    visits[code] = (visits[code] ?? 0) + sum.visits;
  }
}

const source = await readFile(FILE, "utf8");
const old = source.match(/export const VISITORS = "([^"]*)";/);
const points = source.match(/COUNTRY_POINT[^{]*{([\s\S]*?)\n};/);
if (!old || !points) throw new Error("visitor-countries: VISITORS or COUNTRY_POINT not found in visitor-map.ts");
const known = new Set([...points[1].matchAll(/\b([A-Z]{2}):/g)].map((m) => m[1]));

const size = Object.fromEntries(old[1].split(" ").filter(Boolean).map((e) => [e.slice(0, 2), Number(e.slice(2))]));
const added = [];
for (const [code, n] of Object.entries(visits)) {
  if (!(code in size)) added.push(code);
  size[code] = Math.max(size[code] ?? 0, sizeOf(n));
}
const order = Object.keys(size).sort((a, b) => size[b] - size[a] || (visits[b] ?? 0) - (visits[a] ?? 0));
const line = order.map((c) => `${c}${size[c]}`).join(" ");
const oldUntil = source.match(/VISITORS_UNTIL = "([^"]*)"/)?.[1] ?? "";
const until = dates.at(-1) > oldUntil ? dates.at(-1) : oldUntil;
const noPoint = order.filter((c) => !known.has(c));

console.log(`visitor-countries: ${dates[0]} – ${until}, ${Object.keys(visits).length} countries in the window, ${order.length} on the map`);
console.log(`new: ${added.join(" ") || "none"}`);
if (noPoint.length) console.log(`no point in COUNTRY_POINT yet (no dot until added): ${noPoint.join(" ")}`);
if (dry) process.exit(0);

const next = source
  .replace(old[0], `export const VISITORS = "${line}";`)
  .replace(/export const VISITORS_UNTIL = "[^"]*";/, `export const VISITORS_UNTIL = "${until}";`);
await writeFile(FILE, next);
console.log(next === source ? "unchanged" : `wrote ${path.relative(process.cwd(), FILE)}`);
