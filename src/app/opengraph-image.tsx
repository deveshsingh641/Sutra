import { ImageResponse } from "next/og";

export const alt = "Sutra — Thoughtful Cold Outreach to Indian Startup Founders";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          background: "#F3F5F8",
          color: "#14171C",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        {/* Top Bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <div
              style={{
                width: "48px",
                height: "48px",
                borderRadius: "12px",
                background: "#0032FF",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#FFFFFF",
                fontSize: "26px",
                fontWeight: 700,
              }}
            >
              S
            </div>
            <div style={{ display: "flex", fontSize: "34px", fontWeight: 700 }}>
              Sutra
            </div>
          </div>
          <div
            style={{
              display: "flex",
              padding: "8px 18px",
              borderRadius: "999px",
              background: "#E8EEFF",
              color: "#0032FF",
              fontSize: "20px",
              fontWeight: 600,
            }}
          >
            44 Founders · 38 Indian Startups
          </div>
        </div>

        {/* Center Headline */}
        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              display: "flex",
              fontSize: "62px",
              fontWeight: 700,
              lineHeight: 1.08,
              color: "#14171C",
            }}
          >
            Thoughtful cold outreach to Indian startup founders.
          </div>
          <div
            style={{
              display: "flex",
              fontSize: "26px",
              color: "#4B5563",
              lineHeight: 1.35,
            }}
          >
            Local CV fact review, transparent overlap scoring, one grounded hook sentence, and domain-blocked test previews.
          </div>
        </div>

        {/* Bottom Safety Pill Strip */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "20px 28px",
            borderRadius: "16px",
            background: "#14171C",
            color: "#FFFFFF",
            fontSize: "20px",
          }}
        >
          <div style={{ display: "flex" }}>Zero Paid API Keys Required</div>
          <div style={{ display: "flex", color: "#7AA2FF" }}>
            Local DNS Checks + Safe Sandbox Previews
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
