import { ImageResponse } from "next/og";
import { BRAND } from "@/config/brand";

export const alt = `${BRAND.productName} — ${BRAND.tagline}`;
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        height: "100%",
        width: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "72px",
        background:
          "linear-gradient(135deg, #071412 0%, #0b2420 55%, #064e3b 100%)",
        color: "#ffffff",
        fontFamily: "system-ui, sans-serif",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "20px",
        }}
      >
        <div
          style={{
            width: "64px",
            height: "64px",
            borderRadius: "16px",
            background: "#10b981",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "30px",
            fontWeight: 800,
            color: "#052e16",
          }}
        >
          {(BRAND.name || "L").slice(0, 1).toUpperCase()}
        </div>
        <div
          style={{
            fontSize: "28px",
            fontWeight: 700,
            letterSpacing: "0.04em",
            color: "#a7f3d0",
          }}
        >
          {BRAND.productName}
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
        <div
          style={{
            fontSize: "68px",
            fontWeight: 800,
            lineHeight: 1.08,
            letterSpacing: "-0.02em",
            maxWidth: "960px",
          }}
        >
          {BRAND.tagline}
        </div>
        <div
          style={{
            fontSize: "28px",
            color: "#d1fae5",
            maxWidth: "920px",
            lineHeight: 1.35,
          }}
        >
          Admissions, courses, batches, students, fees, exams, certificates, and
          Moodle sync in one unified workspace.
        </div>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderTop: "1px solid rgba(167, 243, 208, 0.25)",
          paddingTop: "24px",
          fontSize: "22px",
          color: "#6ee7b7",
        }}
      >
        <span>{BRAND.domain || "lms.inzeedo.lk"}</span>
        <span>Learning Management System</span>
      </div>
    </div>,
    {
      ...size,
    },
  );
}

