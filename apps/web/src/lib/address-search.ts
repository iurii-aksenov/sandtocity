import { UAE_BOUNDS } from "@/lib/site";

export type RankedPlace = {
  lat: number;
  lng: number;
  label: string;
  score: number;
};

type Address = {
  house_number?: string;
  road?: string;
  neighbourhood?: string;
  suburb?: string;
  quarter?: string;
  city_district?: string;
  city?: string;
  town?: string;
  village?: string;
  state?: string;
};

export type NominatimPlace = {
  lat: string;
  lon: string;
  name?: string;
  display_name?: string;
  category?: string;
  type?: string;
  place_rank?: number;
  importance?: number;
  address?: Address;
};

const ABBREV: Record<string, string> = {
  jbr: "Jumeirah Beach Residence",
  jlt: "Jumeirah Lake Towers",
  jvc: "Jumeirah Village Circle",
  jvt: "Jumeirah Village Triangle",
  difc: "Dubai International Financial Centre",
  dso: "Dubai Silicon Oasis",
  dhcc: "Dubai Healthcare City",
  dip: "Dubai Investment Park",
  dic: "Dubai Internet City",
  dmc: "Dubai Media City",
  impz: "Dubai Production City",
  dafza: "Dubai Airport Freezone",
  mbz: "Mohammed Bin Zayed City",
  rak: "Ras Al Khaimah",
  uaq: "Umm Al Quwain",
  szr: "Sheikh Zayed Road",
};

const CLUSTERS = ["france", "england", "greece", "italy", "china", "spain", "russia", "persia", "morocco"];

const STOP = new Set([
  "villa",
  "apt",
  "apartment",
  "flat",
  "unit",
  "plot",
  "office",
  "shop",
  "warehouse",
  "building",
  "bldg",
  "no",
  "number",
  "the",
  "al",
  "el",
  "near",
  "opposite",
  "beside",
  "phase",
  "street",
  "st",
  "road",
  "rd",
  "cluster",
  "شارع",
  "فيلا",
  "مبنى",
  "شقة",
]);

function westernDigits(value: string): string {
  return value.replace(/[٠-٩۰-۹]/g, (ch) => {
    const code = ch.charCodeAt(0);
    if (code >= 0x0660 && code <= 0x0669) return String(code - 0x0660);
    if (code >= 0x06f0 && code <= 0x06f9) return String(code - 0x06f0);
    return ch;
  });
}

function expandAbbreviations(value: string): string {
  return value.replace(/[A-Za-z]+/g, (word) => ABBREV[word.toLowerCase()] ?? word);
}

/** Turn a messy UAE line into the string we should geocode. */
export function normalizeQuery(raw: string): string {
  let q = westernDigits(raw)
    .replace(/[°º]/g, " ")
    .replace(/(\d)\s*[NnSsEeWw]\b/g, "$1")
    .replace(/\b(north|south|east|west)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  q = q.replace(/\b(p\.?\s*o\.?\s*box|po\s*box|ص\.?\s*ب\.?|صندوق\s+بريد)\s*\d*/gi, " ");
  q = expandAbbreviations(q).replace(/\s+/g, " ").trim();
  if (/\binternational\s+city\b/i.test(q)) {
    const cluster = CLUSTERS.find((name) => new RegExp(`\\b${name}\\b`, "i").test(q));
    if (cluster) q = `${cluster[0].toUpperCase()}${cluster.slice(1)} Cluster`;
  }
  if (/\bsilicon oasis\b/i.test(q) && !/\bdubai silicon oasis\b/i.test(q)) {
    q = q.replace(/\bsilicon oasis\b/i, "Dubai Silicon Oasis");
  }
  return q;
}

export function poBoxOnly(raw: string): boolean {
  if (!/\b(p\.?\s*o\.?\s*box|po\s*box|ص\.?\s*ب\.?|صندوق\s+بريد)\b/i.test(westernDigits(raw))) return false;
  const left = normalizeQuery(raw);
  return left.length < 2 || /^(dubai|abu dhabi|sharjah|ajman|ras al khaimah|umm al quwain|fujairah|uae|emirates|دبي|أبوظبي|الشارقة|عجمان|الإمارات)$/i.test(left);
}

/** 10-digit Makani, optionally written as two groups of five. Not a 05 mobile number. */
export function parseMakani(raw: string): string | null {
  const q = westernDigits(raw).trim();
  const match = q.match(/^(?:makani\s*)?(\d{5})\s?(\d{5})$/i);
  if (!match) return null;
  const digits = `${match[1]}${match[2]}`;
  if (digits.startsWith("0")) return null;
  return digits;
}

export function parseUaePoint(raw: string): { lat: number; lng: number } | null {
  const q = westernDigits(raw)
    .replace(/[°º]/g, " ")
    .replace(/(\d)\s*[NnSsEeWw]\b/g, "$1")
    .replace(/\b(north|south|east|west)\b/gi, " ");
  const match = q.match(/(-?\d{1,3}\.\d+)\s*[, ]\s*(-?\d{1,3}\.\d+)/);
  if (!match) return null;
  const a = Number(match[1]);
  const b = Number(match[2]);
  const latOk = (n: number) => n >= UAE_BOUNDS[0][1] && n <= UAE_BOUNDS[1][1];
  const lngOk = (n: number) => n >= UAE_BOUNDS[0][0] && n <= UAE_BOUNDS[1][0];
  if (latOk(a) && lngOk(b)) return { lat: a, lng: b };
  if (latOk(b) && lngOk(a)) return { lat: b, lng: a };
  return null;
}

export function stripUnit(query: string): string {
  return query
    .replace(
      /\b(villa|apt|apartment|flat|unit|plot|office|warehouse|building|bldg|no|number)\.?\s*#?\d+[a-z]?\b/gi,
      " ",
    )
    .replace(/\s+/g, " ")
    .trim();
}

function tokensOf(query: string): string[] {
  return stripUnit(query)
    .toLowerCase()
    .split(/[^0-9a-z\u0600-\u06ff]+/i)
    .filter((token) => (token.length > 1 || /^\d$/.test(token)) && !STOP.has(token));
}

function wantsRoad(query: string): boolean {
  return /\bstreet\b|\bst\b|\broad\b|\brd\b|شارع/i.test(query);
}

function wantsStation(query: string): boolean {
  return /\b(metro|station|محطة)\b/i.test(query);
}

export function placeLabel(hit: NominatimPlace): string {
  const address = hit.address ?? {};
  const name = hit.name?.trim();
  const area = [address.neighbourhood, address.suburb, address.quarter, address.city_district].find(
    (part) => part && part !== name,
  );
  const city = address.city || address.town || address.village;
  const emirate = address.state?.replace(/ Emirate$/i, "");
  const parts: string[] = [];
  if (name) parts.push(name);
  else if (address.house_number && address.road) parts.push(`${address.house_number} ${address.road}`);
  else if (address.road) parts.push(address.road);
  if (area) parts.push(area);
  else if (name && address.road && address.road !== name) parts.push(address.road);
  if (city && !parts.includes(city)) parts.push(city);
  if (emirate && !parts.some((part) => part.includes(emirate))) parts.push(emirate);
  if (parts.length) return parts.slice(0, 3).join(", ");
  return (hit.display_name ?? "").split(",").slice(0, 3).join(",").trim();
}

export function rankPlaces(query: string, hits: NominatimPlace[]): RankedPlace[] {
  const tokens = tokensOf(query);
  const road = wantsRoad(query);
  const station = wantsStation(query);
  const ranked = hits
    .map((hit) => {
      const lat = Number(hit.lat);
      const lng = Number(hit.lon);
      const name = (hit.name ?? "").toLowerCase();
      const blob = `${hit.name ?? ""} ${hit.display_name ?? ""}`.toLowerCase();
      let score = 0;
      let named = 0;
      for (const token of tokens) {
        if (name.includes(token)) {
          named += 1;
          score += 3;
        } else if (blob.includes(token)) score += 1;
        else score -= 2;
      }
      const category = hit.category ?? "";
      const kind = hit.type ?? "";
      if (category === "highway" && !road) score -= 3;
      if ((category === "railway" || kind === "station") && !station) score -= 3;
      if (["shop", "amenity", "tourism", "office"].includes(category) && named === 0) score -= 3;
      if (category === "place" || ["suburb", "neighbourhood", "quarter", "city", "town", "village"].includes(kind)) {
        score += 2;
      }
      if ((hit.place_rank ?? 0) >= 26 && named > 0) score += 2;
      if ((hit.place_rank ?? 0) >= 28 && named > 0 && category !== "place") score += 2;
      if (["shop", "amenity", "tourism", "office"].includes(category)) {
        const extra = name
          .split(/[^0-9a-z\u0600-\u06ff]+/i)
          .filter((word) => word.length > 3 && !tokens.includes(word) && !["dubai", "abu", "dhabi", "sharjah"].includes(word));
        if (extra.length) score -= 3;
      }
      score += hit.importance ?? 0;
      return { lat, lng, label: placeLabel(hit), score, name: hit.name ?? "", category };
    })
    .filter((hit) => Number.isFinite(hit.lat) && Number.isFinite(hit.lng) && hit.score >= 1)
    .sort((a, b) => b.score - a.score);

  const kept: RankedPlace[] = [];
  for (const hit of ranked) {
    const sameRoad =
      hit.category === "highway" &&
      kept.some((item) => item.label.split(",")[0] === hit.label.split(",")[0]);
    const sameSpot = kept.some(
      (item) => item.label === hit.label && Math.hypot(item.lat - hit.lat, item.lng - hit.lng) < 0.01,
    );
    if (sameRoad || sameSpot) continue;
    kept.push({ lat: hit.lat, lng: hit.lng, label: hit.label, score: hit.score });
  }
  return kept;
}

/** Fly only when one place remains. Several villas, districts, or towers stay as a list. */
export function isConfident(places: RankedPlace[]): boolean {
  return places.length === 1 && places[0].score >= 1;
}
