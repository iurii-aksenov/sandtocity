import { ImageResponse } from "next/og";
import { SITE } from "@/lib/site";

export const alt = SITE.title;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Static for now. In week 5 this becomes per-place: /p/[slug]/opengraph-image renders the
// "then / now" crop of the shared location.
export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-end",
          padding: 72,
          background: "linear-gradient(135deg, #d9b77e 0%, #b08850 45%, #1f2937 100%)",
          color: "white",
        }}
      >
        <div style={{ fontSize: 34, opacity: 0.85 }}>1990 → 2026 · all 7 Emirates</div>
        <div style={{ fontSize: 84, fontWeight: 700, lineHeight: 1.05 }}>How the UAE grew,</div>
        <div style={{ fontSize: 84, fontWeight: 700, lineHeight: 1.05 }}>seen from space</div>
        <div style={{ fontSize: 30, marginTop: 28, opacity: 0.85 }}>{SITE.domain}</div>
      </div>
    ),
    size,
  );
}
