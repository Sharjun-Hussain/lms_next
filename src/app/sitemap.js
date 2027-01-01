import { LEGAL_PROFILE } from "@/config/legal";
import { getSiteUrl } from "@/lib/seo";

export default function sitemap() {
  const baseUrl = getSiteUrl();
  const now = new Date();
  const legalLastModified = new Date(
    `${LEGAL_PROFILE.lastUpdatedIso}T00:00:00.000Z`,
  );

  return [
    {
      url: `${baseUrl}/l`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${baseUrl}/privacy-policy`,
      lastModified: legalLastModified,
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: `${baseUrl}/terms-and-conditions`,
      lastModified: legalLastModified,
      changeFrequency: "monthly",
      priority: 0.3,
    },
  ];
}
