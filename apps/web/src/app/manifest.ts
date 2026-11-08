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
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
      { src: "/favicon.ico", sizes: "any", type: "image/x-icon" },
    ],
  };
}
