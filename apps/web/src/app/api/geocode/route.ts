import { getCloudflareContext } from "@opennextjs/cloudflare";
import { NextResponse } from "next/server";
import { isLocale, type Locale } from "@/lib/locale";
import { SITE } from "@/lib/site";
import {
  isConfident,
  normalizeQuery,
  parseMakani,
  parseUaePoint,
  poBoxOnly,
  rankPlaces,
  stripUnit,
  type NominatimPlace,
} from "@/lib/address-search";

let lastLookup = 0;

/** Nominatim and Makani ask for a real contact in the User-Agent. */
const USER_AGENT = `sandtocity/0.1 (https://${SITE.domain})`;

/** Cloudflare Rate Limiting binding (`ratelimits` in wrangler.jsonc). */
type Limiter = { limit(options: { key: string }): Promise<{ success: boolean }> };

/** Upstream answers are kept a day at the Cloudflare edge: the same address always resolves the same way. */
const CACHE_SECONDS = 86_400;

/**
 * Per-visitor limit, counted across all Worker isolates. The in-memory `lastLookup` below only
 * throttles one isolate, so on its own it cannot stop a script from flooding Nominatim or Makani.
 * On the Worker a missing binding or a missing visitor IP refuses the lookup. `next dev` has no
 * Worker context at all, so the limit stays off there and local search still works.
 */
async function allowed(req: Request): Promise<boolean> {
  let limiter: Limiter | undefined;
  try {
    limiter = (getCloudflareContext().env as { GEOCODE_LIMITER?: Limiter }).GEOCODE_LIMITER;
  } catch {
    return true;
  }
  const ip = req.headers.get("cf-connecting-ip");
  if (!limiter || !ip) return false;
  return (await limiter.limit({ key: ip })).success;
}

/** Hosts that may call this route. The browser sets these; a page cannot pretend to be one of them. */
function ownHost(req: Request, value: string): boolean {
  let host: string;
  try {
    host = new URL(value).hostname;
  } catch {
    return false;
  }
  if (host === "localhost" || host === "127.0.0.1") return true;
  if (host === SITE.domain || host === `www.${SITE.domain}`) return true;
  try {
    return host === new URL(req.url).hostname;
  } catch {
    return false;
  }
}

/**
 * The address form on this site is same-origin. Another site can still fire the GET and spend
 * the Nominatim quota; browsers mark that `cross-site` and send the other site's Origin.
 * A script with no browser headers is left to the rate limit.
 */
function fromOurSite(req: Request): boolean {
  const fetchSite = req.headers.get("sec-fetch-site");
  if (fetchSite === "cross-site") return false;
  const origin = req.headers.get("origin");
  if (origin && !ownHost(req, origin)) return false;
  const referer = req.headers.get("referer");
  if (referer && !ownHost(req, referer)) return false;
  return true;
}

/** Cloudflare's edge cache (`caches.default`). Undefined under `next dev` and on workers.dev it stores nothing. */
function edgeCache(): Cache | undefined {
  return (globalThis as { caches?: { default?: Cache } }).caches?.default;
}

function cacheKey(kind: string, query: string, lang: Lang): Request {
  const key = new URL(`https://geocode.cache/${kind}`);
  key.searchParams.set("q", query.toLowerCase());
  key.searchParams.set("lang", lang);
  return new Request(key);
}

async function cached(key: Request): Promise<Response | undefined> {
  try {
    const hit = await edgeCache()?.match(key);
    return hit ? new Response(hit.body, hit) : undefined;
  } catch {
    return undefined;
  }
}

/** Answer and remember it. Only call with a real upstream answer, never after a failed fetch. */
async function remember(key: Request, body: unknown): Promise<Response> {
  const res = NextResponse.json(body);
  try {
    const copy = new Response(JSON.stringify(body), {
      headers: { "Content-Type": "application/json", "Cache-Control": `public, max-age=${CACHE_SECONDS}` },
    });
    await edgeCache()?.put(key, copy);
  } catch {
    // Caching is best effort.
  }
  return res;
}

function tooMany() {
  return NextResponse.json({ results: [], confident: false }, { status: 429, headers: { "Retry-After": "60" } });
}

function refused() {
  return NextResponse.json({ results: [], confident: false }, { status: 403 });
}

type Lang = Locale;

function langOf(value: string | null): Lang {
  if (isLocale(value)) return value;
  return "en";
}

function acceptLanguage(query: string, lang: Lang): string {
  if (lang === "ur") return "ur,en";
  if (/[\u0600-\u06ff]/.test(query) || lang === "ar") return "ar,en";
  if (lang !== "en") return `${lang},en`;
  return "en,ar";
}

/** `null` when Nominatim failed, so the miss is not cached. */
async function nominatim(query: string, lang: Lang): Promise<NominatimPlace[] | null> {
  const endpoint = new URL("https://nominatim.openstreetmap.org/search");
  endpoint.searchParams.set("format", "jsonv2");
  endpoint.searchParams.set("q", query);
  endpoint.searchParams.set("countrycodes", "ae");
  endpoint.searchParams.set("limit", "12");
  endpoint.searchParams.set("addressdetails", "1");
  endpoint.searchParams.set("dedupe", "1");
  const res = await fetch(endpoint, {
    headers: {
      "User-Agent": USER_AGENT,
      "Accept-Language": acceptLanguage(query, lang),
    },
    cache: "no-store",
  });
  if (!res.ok) return null;
  return (await res.json()) as NominatimPlace[];
}

async function makani(digits: string, lang: Lang) {
  const body = `<?xml version="1.0" encoding="utf-8"?>
<s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/">
  <s:Body>
    <GetMakaniDetails xmlns="http://tempuri.org/">
      <makanino>${digits}</makanino>
      <remarks>sandtocity</remarks>
    </GetMakaniDetails>
  </s:Body>
</s:Envelope>`;
  const res = await fetch("https://www.makani.ae/MakaniPublicDataService/MakaniPublic.svc/basic", {
    method: "POST",
    headers: {
      "Content-Type": "text/xml; charset=utf-8",
      SOAPAction: "http://tempuri.org/IMakaniPublic/GetMakaniDetails",
      "User-Agent": USER_AGENT,
    },
    body,
    cache: "no-store",
  });
  if (!res.ok) return null;
  const xml = await res.text();
  const encoded = xml.match(/GetMakaniDetailsResult>([^<]*)</)?.[1];
  if (!encoded) return null;
  const parsed = JSON.parse(encoded.replace(/&amp;/g, "&").replace(/&quot;/g, '"')) as {
    MAKANI_INFO?: {
      BLDG_NAME_E?: string;
      BLDG_NAME_A?: string;
      COMMUNITY_E?: string;
      COMMUNITY_A?: string;
      EMIRATE_E?: string;
      EMIRATE_A?: string;
      LATLNG?: string;
    }[];
  };
  const info = parsed.MAKANI_INFO?.[0];
  const pair = info?.LATLNG?.split(",").map((part) => Number(part.trim()));
  if (!info || !pair || pair.length !== 2 || !Number.isFinite(pair[0]) || !Number.isFinite(pair[1])) return null;
  const arabic = lang === "ar";
  const label = [arabic ? info.BLDG_NAME_A : info.BLDG_NAME_E, arabic ? info.COMMUNITY_A : info.COMMUNITY_E, arabic ? info.EMIRATE_A : info.EMIRATE_E]
    .map((part) => part?.trim())
    .filter(Boolean)
    .slice(0, 3)
    .join(", ");
  return { lat: pair[0], lng: pair[1], label: label || digits };
}

/** UAE address lookup. Nominatim asks for a real User-Agent and no bulk traffic. */
export async function GET(req: Request) {
  if (!fromOurSite(req)) return refused();
  const url = new URL(req.url);
  const raw = (url.searchParams.get("q") ?? "").trim().slice(0, 160);
  const lang = langOf(url.searchParams.get("lang"));
  if (raw.length < 2) return NextResponse.json({ results: [], confident: false });

  const point = parseUaePoint(raw);
  if (point) {
    const label = `${point.lat.toFixed(5)}, ${point.lng.toFixed(5)}`;
    return NextResponse.json({ results: [{ ...point, label }], confident: true });
  }

  if (poBoxOnly(raw)) return NextResponse.json({ results: [], confident: false, reason: "pobox" });

  const code = parseMakani(raw);
  if (code) {
    const key = cacheKey("makani", code, lang);
    const hit = await cached(key);
    if (hit) return hit;
    if (!(await allowed(req))) return tooMany();
    try {
      const place = await makani(code, lang);
      if (place) return remember(key, { results: [place], confident: true });
    } catch {
      // The public Makani service is optional. A miss falls through to the message below.
    }
    return NextResponse.json({ results: [], confident: false, reason: "makani" });
  }

  const query = normalizeQuery(raw);
  const key = cacheKey("nominatim", query, lang);
  const hit = await cached(key);
  if (hit) return hit;
  if (!(await allowed(req))) return tooMany();

  const now = Date.now();
  if (now - lastLookup < 1000) return NextResponse.json({ results: [], confident: false }, { status: 429 });
  lastLookup = now;

  const first = await nominatim(query, lang);
  let failed = first === null;
  let places = rankPlaces(query, first ?? []);
  const broader = stripUnit(query);
  if (places.length === 0 && broader.length >= 2 && broader !== query) {
    await new Promise((resolve) => setTimeout(resolve, 1100));
    lastLookup = Date.now();
    const second = await nominatim(broader, lang);
    failed ||= second === null;
    places = rankPlaces(broader, second ?? []);
  }

  const results = places.slice(0, 6).map(({ lat, lng, label }) => ({ lat, lng, label }));
  const body = { results, confident: isConfident(places.slice(0, 6)) };
  return failed && results.length === 0 ? NextResponse.json(body) : remember(key, body);
}
