import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

/** Android "Install app" / home-screen shortcut: name, colours, standalone window. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE.title,
    short_name: "Sand to City",
    description: SITE.description,
    start_url: "/",
    display: "standalone",
    background_color: "#0b1215",
    theme_color: "#0b1215",
    icons: [
      // Drawn from src/app/icon.svg by scripts/brand-icons.mjs.
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
