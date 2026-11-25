// Worker entry: a per-visitor limit in front of the Next.js handler built by OpenNext.
//
// Static files (frames, scripts, previews) are served by Cloudflare before this code runs, so the
// limit counts only page renders, RSC prefetches and /api calls: the requests that cost CPU time.
// One page render takes ~180 ms of CPU (Workers Paid bills CPU beyond 30 million ms a month), so a
// script hammering pages from one address would turn straight into money. 300 a minute is far above
// a person or a search crawler (one page every 2 s is 30 a minute).
//
// Archive and author photos (/archive/*, /about/*) are not in git, so a CI build has none of them:
// they live in R2 (bucket sandtocity-media, binding MEDIA) and are served from here under the same
// addresses. Same origin, so the photo download link and the structured-data URLs stay as they are.
// They skip the page limit: a Photos screen alone asks for a hundred thumbnails.
//
// Absent under `next dev`, which does not use this file and serves public/ itself.
import handler from "./.open-next/worker.js";

const MEDIA_PATH = /^\/(archive|about)\/[A-Za-z0-9_\-/]+\.(jpg|jpeg|png|webp)$/;

/**
 * @param {Request} request
 * @param {string} pathname
 * @param {{ get(key: string): Promise<null | { body: ReadableStream; httpEtag: string; writeHttpMetadata(h: Headers): void }> }} bucket
 */
async function fromMedia(request, pathname, bucket) {
  const object = await bucket.get(pathname.slice(1));
  if (!object) return new Response("Not found", { status: 404 });
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("ETag", object.httpEtag);
  headers.set("Cache-Control", "public, max-age=86400");
  return new Response(request.method === "HEAD" ? null : object.body, { headers });
}

const worker = {
  /**
   * @param {Request} request
   * @param {{ PAGE_LIMITER?: { limit(o: { key: string }): Promise<{ success: boolean }> }; MEDIA?: Parameters<typeof fromMedia>[2] }} env
   * @param {unknown} ctx
   */
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    // One address for search engines: the www copy answered 200 with every page.
    if (url.hostname === "www.sandtocity.ae") {
      url.hostname = "sandtocity.ae";
      return Response.redirect(url.toString(), 301);
    }
    const { pathname } = url;
    if (env.MEDIA && (request.method === "GET" || request.method === "HEAD") && MEDIA_PATH.test(pathname) && !pathname.includes("..")) {
      return fromMedia(request, pathname, env.MEDIA);
    }
    const ip = request.headers.get("cf-connecting-ip");
    if (ip && env.PAGE_LIMITER) {
      const { success } = await env.PAGE_LIMITER.limit({ key: ip });
      if (!success) {
        return new Response("Too many requests. Please wait a minute.", {
          status: 429,
          headers: { "Retry-After": "60", "Content-Type": "text/plain; charset=utf-8" },
        });
      }
    }
    return handler.fetch(request, env, ctx);
  },
};

export default worker;
