const getBaseUrl = () => {
  const raw = process.env.NEXT_PUBLIC_APP_URL || "https://lms.inzeedo.lk";
  return raw.replace(/\/$/, "");
};

export default function robots() {
  const baseUrl = getBaseUrl();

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

