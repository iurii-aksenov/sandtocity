import { SITE } from "./site";

/**
 * Where the frames are served from. Empty: from the site itself (`/samples/...` in the Worker).
 * Set NEXT_PUBLIC_MEDIA_URL (e.g. https://media.sandtocity.ae) once the frames are in R2.
 */
export const MEDIA_URL = (process.env.NEXT_PUBLIC_MEDIA_URL ?? "").replace(/\/+$/, "");

/**
 * Frame, video, thumbnail or link-preview path → the URL the browser loads. `/samples/` and
 * `/og/` live in R2 when MEDIA_URL is set; other files stay on the site.
 */
export function mediaUrl(path: string): string {
  return MEDIA_URL && /^\/(samples|og)\//.test(path) ? `${MEDIA_URL}${path}` : path;
}

/** ?v= of the place, "My year" and photo cards: the hash of the script that draws them (next.config.ts). */
const OG_V = process.env.NEXT_PUBLIC_OG_V;
/** A link-preview card's URL with the version of the current look, so a redrawn card is fetched again. */
export function ogUrl(path: string): string {
  return mediaUrl(path) + (OG_V ? `?v=${OG_V}` : "");
}

/** Full URL for search engines and structured data, wherever the file is served from. */
export function absoluteMedia(path: string): string {
  const url = mediaUrl(path);
  return /^https?:\/\//.test(url) ? url : `${SITE.url}${url}`;
}
