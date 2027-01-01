import { getSiteUrl } from "@/lib/seo";

export default function robots() {
  const baseUrl = getSiteUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/l", "/privacy-policy", "/terms-and-conditions"],
        disallow: [
          "/dashboard",
          "/leads",
          "/pipeline",
          "/students",
          "/academics",
          "/fees",
          "/exams",
          "/certificates",
          "/communications",
          "/reports",
          "/users",
          "/roles",
          "/settings",
          "/portal",
          "/verify/",
          "/api/",
          "/login",
          "/forgot-password",
          "/reset-password",
          "/splash-preview",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
