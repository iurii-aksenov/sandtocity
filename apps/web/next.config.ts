import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Serve image files as stored. The optimizer recompresses JPEGs and leaves black blocks.
  images: { unoptimized: true },
  cacheComponents: true,
  partialPrefetching: true,
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
