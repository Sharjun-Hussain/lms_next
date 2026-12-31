import { BRAND } from "@/config/brand";

export default function manifest() {
  return {
    id: "/",
    name: BRAND.productName,
    short_name: BRAND.name,
    description: `${BRAND.productName} — ${BRAND.tagline} Manage leads, courses, batches, students, fees, exams, certificates, and Moodle sync.`,
    start_url: "/",
    display: "standalone",
    orientation: "portrait-primary",
    lang: "en",
    categories: ["education", "productivity", "business"],
    background_color: "#ffffff",
    theme_color: "#10b981",
    icons: [
      {
        src: "/logo.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/logo.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "maskable",
      },
      {
        src: "/icon.png",
        sizes: "96x96",
        type: "image/png",
      },
    ],
  };
}
