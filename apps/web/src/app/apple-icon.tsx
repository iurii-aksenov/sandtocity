import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Home-screen icon on iPhone / iPad ("Add to Home Screen"). */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #e4c48a 0%, #b08850 50%, #0b1215 100%)",
          color: "#0b1215",
          fontSize: 92,
          fontWeight: 700,
          letterSpacing: -4,
        }}
      >
        s→c
      </div>
    ),
    size,
  );
}
