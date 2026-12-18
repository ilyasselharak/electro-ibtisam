import { ImageResponse } from "next/og";

// Fallback social sharing image (used when no image is set in Admin → SEO).
// Served as a plain route instead of the `opengraph-image` file convention, because that
// convention overrides every page's own og:image (product and category photos).
const size = { width: 1200, height: 630 };

export const dynamic = "force-static";

export function GET() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 76, background: "#1c2559", color: "#f6f7ff" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <svg width="96" height="96" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#111845" /><g transform="rotate(-12 32 32)"><path d="M21 17h28a5 5 0 0 1 5 5v20a5 5 0 0 1-5 5H21L10 36v-8z" fill="#ffbe2e" /><circle cx="18.5" cy="32" r="3.4" fill="#1c2559" /><path d="M28.5 29.5q8.5 10 17 0" fill="none" stroke="#1c2559" strokeWidth="4.6" strokeLinecap="round" /></g></svg>
          <div style={{ fontSize: 56, fontWeight: 700, letterSpacing: -2 }}>Electro Ibtisam</div>
        </div>
        <div style={{ display: "flex", alignSelf: "flex-start", background: "#ffbe2e", color: "#1c2559", borderRadius: 28, padding: "36px 56px", fontSize: 72, fontWeight: 700, letterSpacing: -2, lineHeight: 1.1, maxWidth: 1040, transform: "rotate(-2deg)" }}>
          Offrez un appareil à vos proches au Maroc.
        </div>
        <div style={{ fontSize: 32 }}>Livré chez eux avec votre carte</div>
      </div>
    ),
    size,
  );
}
