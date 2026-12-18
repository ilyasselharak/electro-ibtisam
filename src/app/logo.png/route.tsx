import { ImageResponse } from "next/og";

// Raster logo for Organization JSON-LD (Google prefers PNG/JPG to SVG). Same mark as /icon.svg.
export const dynamic = "force-static";

export function GET() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#1c2559" }}>
        <svg width="512" height="512" viewBox="0 0 64 64"><g transform="rotate(-12 32 32)"><path d="M21 17h28a5 5 0 0 1 5 5v20a5 5 0 0 1-5 5H21L10 36v-8z" fill="#ffbe2e" /><circle cx="18.5" cy="32" r="3.4" fill="#1c2559" /><path d="M28.5 29.5q8.5 10 17 0" fill="none" stroke="#1c2559" strokeWidth="4.6" strokeLinecap="round" /></g></svg>
      </div>
    ),
    { width: 512, height: 512 },
  );
}
