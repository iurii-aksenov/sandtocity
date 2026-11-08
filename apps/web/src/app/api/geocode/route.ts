import { NextResponse } from "next/server";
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

type Lang = "en" | "ru" | "ar";

function langOf(value: string | null): Lang {
  if (value === "ar" || value === "ru") return value;
  return "en";
}

function acceptLanguage(query: string, lang: Lang): string {
  if (/[\u0600-\u06ff]/.test(query) || lang === "ar") return "ar,en";
  if (lang === "ru") return "ru,en";
  return "en,ar";
}

async function nominatim(query: string, lang: Lang): Promise<NominatimPlace[]> {
  const endpoint = new URL("https://nominatim.openstreetmap.org/search");
  endpoint.searchParams.set("format", "jsonv2");
  endpoint.searchParams.set("q", query);
  endpoint.searchParams.set("countrycodes", "ae");
  endpoint.searchParams.set("limit", "12");
  endpoint.searchParams.set("addressdetails", "1");
  endpoint.searchParams.set("dedupe", "1");
  const res = await fetch(endpoint, {
    headers: {
      "User-Agent": "sandtocity/0.1 (https://sandtocity.com)",
      "Accept-Language": acceptLanguage(query, lang),
    },
    cache: "no-store",
  });
  if (!res.ok) return [];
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
      "User-Agent": "sandtocity/0.1 (https://sandtocity.com)",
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
    try {
      const hit = await makani(code, lang);
      if (hit) return NextResponse.json({ results: [hit], confident: true });
    } catch {
      // The public Makani service is optional. A miss falls through to the message below.
    }
    return NextResponse.json({ results: [], confident: false, reason: "makani" });
  }

  const now = Date.now();
  if (now - lastLookup < 1000) return NextResponse.json({ results: [], confident: false }, { status: 429 });
  lastLookup = now;

  const query = normalizeQuery(raw);
  let places = rankPlaces(query, await nominatim(query, lang));
  const broader = stripUnit(query);
  if (places.length === 0 && broader.length >= 2 && broader !== query) {
    await new Promise((resolve) => setTimeout(resolve, 1100));
    lastLookup = Date.now();
    places = rankPlaces(broader, await nominatim(broader, lang));
  }

  const results = places.slice(0, 6).map(({ lat, lng, label }) => ({ lat, lng, label }));
  return NextResponse.json({ results, confident: isConfident(places.slice(0, 6)) });
}
