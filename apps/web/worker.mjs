// Worker entry: a per-visitor limit in front of the Next.js handler built by OpenNext.
//
// Static files (frames, scripts, previews) are served by Cloudflare before this code runs, so the
// limit counts only page renders, RSC prefetches and /api calls: the requests that cost CPU time.
// One page render takes ~180 ms of CPU (Workers Paid bills CPU beyond 30 million ms a month), so a
// script hammering pages from one address would turn straight into money. 300 a minute is far above
// a person or a search crawler (one page every 2 s is 30 a minute).
//
// Absent under `next dev`, which does not use this file.
import handler from "./.open-next/worker.js";

const worker = {
  /**
   * @param {Request} request
   * @param {{ PAGE_LIMITER?: { limit(o: { key: string }): Promise<{ success: boolean }> } }} env
   * @param {unknown} ctx
   */
  async fetch(request, env, ctx) {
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
