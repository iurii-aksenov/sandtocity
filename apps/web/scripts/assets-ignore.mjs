// Runs after `opennextjs-cloudflare build`, before preview/deploy.
//
// When the frames are served from R2 (NEXT_PUBLIC_MEDIA_URL is set), keep public/samples out of
// the Worker upload: Wrangler skips whatever .assetsignore in the assets directory lists.
// Without the variable nothing changes and the Worker serves /samples itself.
import { existsSync, readFileSync, writeFileSync } from "node:fs";

/** Same sources Next.js reads for a production build, in its order of precedence. */
function mediaUrl() {
  if (process.env.NEXT_PUBLIC_MEDIA_URL) return process.env.NEXT_PUBLIC_MEDIA_URL.trim();
  for (const file of [".env.production.local", ".env.local", ".env.production", ".env"]) {
    if (!existsSync(file)) continue;
    const line = readFileSync(file, "utf8")
      .split("\n")
      .find((l) => l.trim().startsWith("NEXT_PUBLIC_MEDIA_URL="));
    if (line) return line.split("=").slice(1).join("=").trim().replace(/^["']|["']$/g, "");
  }
  return "";
}

const assets = ".open-next/assets";
const ignore = `${assets}/.assetsignore`;
if (!existsSync(assets)) {
  console.error(`assets-ignore: ${assets} not found, run the build first`);
  process.exit(1);
}

const url = mediaUrl();
// public/tiles holds the country PMTiles (hundreds of MB, over the Worker's 25 MiB file limit):
// it always lives in R2 only.
if (url) {
  // Link previews (public/og, one JPEG per year pair, hundreds of MB) live in R2 with the frames.
  writeFileSync(ignore, "samples/\ntiles/\nog/\n.DS_Store\n");
  console.log(`assets-ignore: frames and previews come from ${url}, public/samples and public/og are not uploaded to the Worker`);
} else {
  writeFileSync(ignore, "tiles/\n.DS_Store\n");
  console.log("assets-ignore: no NEXT_PUBLIC_MEDIA_URL, the Worker serves /samples");
}
