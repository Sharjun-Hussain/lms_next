const getBaseUrl = () => {
  const raw = process.env.NEXT_PUBLIC_APP_URL || "https://lms.inzeedo.lk";
  return raw.replace(/\/$/, "");
};

export default function sitemap() {
  const baseUrl = getBaseUrl();
  const lastModified = new Date();

  return [
    {
      url: `${baseUrl}/l`,
      lastModified,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${baseUrl}/privacy-policy`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: `${baseUrl}/terms-and-conditions`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.3,
    },
  ];
}

