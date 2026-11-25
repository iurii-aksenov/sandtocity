import { FetchSource, PMTiles, Protocol, type RangeResponse } from "pmtiles";

/**
 * Tiles of one year are ranges of one file. Chrome reads and writes its disk cache one request per address at a
 * time, so eight tiles of a year came one after another: 1.3–1.6 s against 0.2–0.4 s side by side. `no-store`
 * skips that cache; the ranges read lately stay here instead, so going back a year asks for nothing.
 */
const KEEP = 600;

class TileSource extends FetchSource {
  private kept = new Map<number, RangeResponse>();

  constructor(url: string) {
    super(url);
    // pmtiles does the same on Windows for another Chrome bug; it has no option of its own.
    this.chromeWindowsNoCache = true;
  }

  async getBytes(offset: number, length: number, signal?: AbortSignal, etag?: string): Promise<RangeResponse> {
    const hit = this.kept.get(offset);
    if (hit && hit.data.byteLength >= length) return { ...hit, data: hit.data.slice(0, length) };
    const got = await super.getBytes(offset, length, signal, etag);
    this.kept.set(offset, got);
    if (this.kept.size > KEEP) this.kept.delete(this.kept.keys().next().value!);
    // The reader may hand its copy to the decoder, which empties it.
    return { ...got, data: got.data.slice(0) };
  }
}

/** MapLibre's loader for "pmtiles://" addresses, over TileSource. */
export function tileProtocol(): Protocol["tile"] {
  const protocol = new Protocol();
  return ((params: { url: string }, abort: AbortController) => {
    const file = params.url.replace(/^pmtiles:\/\//, "").replace(/\/\d+\/\d+\/\d+$/, "");
    if (!protocol.get(file)) protocol.add(new PMTiles(new TileSource(file)));
    return protocol.tile(params, abort);
  }) as Protocol["tile"];
}

/** How much of a frame's shorter side fades out at its edges. */
const FADE = 0.05;

/**
 * A frame with soft edges: it runs into the regional layer around it, which is coarser or from a clearer day,
 * instead of ending in a square. For the address "soft://<picture>".
 */
export const SOFT = "soft://";
export function soft(url: string): string {
  return url && SOFT + url;
}

export async function softProtocol({ url }: { url: string }, abort: AbortController): Promise<{ data: ImageBitmap }> {
  const res = await fetch(url.slice(SOFT.length), { signal: abort.signal });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  const picture = await createImageBitmap(await res.blob());
  if (typeof OffscreenCanvas === "undefined") return { data: picture };
  const { width: w, height: h } = picture;
  const canvas = new OffscreenCanvas(w, h);
  const ctx = canvas.getContext("2d");
  if (!ctx) return { data: picture };
  ctx.drawImage(picture, 0, 0);
  picture.close();
  const fade = Math.round(Math.min(w, h) * FADE);
  ctx.globalCompositeOperation = "destination-out";
  for (const [x0, y0, x1, y1, rx, ry, rw, rh] of [
    [0, 0, fade, 0, 0, 0, fade, h],
    [w, 0, w - fade, 0, w - fade, 0, fade, h],
    [0, 0, 0, fade, 0, 0, w, fade],
    [0, h, 0, h - fade, 0, h - fade, w, fade],
  ]) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, "rgba(0,0,0,1)");
    g.addColorStop(0.5, "rgba(0,0,0,0.5)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(rx, ry, rw, rh);
  }
  // Not transferToImageBitmap(): Safari's keeps its colours unmultiplied, MapLibre takes them as multiplied,
  // and the soft edges add up to a white frame on an iPhone.
  return { data: await createImageBitmap(canvas, { premultiplyAlpha: "premultiply" }) };
}
