// OpenNext adapter: runs this Next.js app on Cloudflare Workers.
// No incremental cache yet: every page is static or cheap to render.
// When ISR is needed, switch to the R2 cache (see node_modules/@opennextjs/cloudflare/templates).
import { defineCloudflareConfig } from "@opennextjs/cloudflare";

export default defineCloudflareConfig({});
