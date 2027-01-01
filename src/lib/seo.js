import { BRAND } from "@/config/brand";

const FALLBACK_SITE_URL = "https://lms.inzeedo.lk";

const normalizeSiteUrl = (value) => {
  const raw = typeof value === "string" ? value.trim() : "";
  if (!raw) return FALLBACK_SITE_URL;
  try {
    const parsed = new URL(raw);
    if (!parsed.protocol || !parsed.host) return FALLBACK_SITE_URL;
    return parsed.origin;
  } catch {
    return FALLBACK_SITE_URL;
  }
};

/** Canonical origin for this deployment, without a trailing slash. */
export const getSiteUrl = () => normalizeSiteUrl(process.env.NEXT_PUBLIC_APP_URL);

/** Absolute URL for a site-relative path (used by JSON-LD and metadata). */
export const absoluteUrl = (path = "/") => {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  if (cleanPath === "/") return getSiteUrl();
  return `${getSiteUrl()}${cleanPath}`;
};

export const SITE_AUTHOR =
  BRAND.companyName || BRAND.companyLegalName || BRAND.name;

export const DEFAULT_TITLE = `${BRAND.productName} — ${BRAND.tagline}`;

export const DEFAULT_DESCRIPTION = `${BRAND.productName} is an all-in-one Learning Management System for managing admissions leads, sales pipelines, courses, batches, student enrollments, fees, exams, certificates, communications, and Moodle synchronization.`;

export const DEFAULT_KEYWORDS = [
  "LMS",
  "Learning Management System",
  "education management",
  "student management",
  "admissions CRM",
  "course management",
  "batch scheduling",
  "fee management",
  "exams and grades",
  "certificate verification",
  "Moodle integration",
  BRAND.productName,
];

export const DEFAULT_OG_IMAGE = Object.freeze({
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: `${BRAND.productName} — ${BRAND.tagline}`,
});

/** Merge keyword groups, trim entries and remove duplicates. */
export const buildKeywords = (...groups) =>
  Array.from(
    new Set(
      groups
        .flat()
        .filter((value) => typeof value === "string")
        .map((value) => value.trim())
        .filter(Boolean),
    ),
  );

/**
 * Build page-level Next.js Metadata with consistent canonical, Open Graph,
 * Twitter and robots fields. The root layout supplies metadataBase and the
 * "%s | Brand" title template, so `title` is passed as a plain string.
 */
export function buildMetadata({
  title,
  description,
  keywords,
  path = "/",
  noIndex = false,
  type = "website",
  imageAlt,
  publishedTime,
  modifiedTime,
}) {
  const socialTitle = title ? `${title} | ${BRAND.name}` : DEFAULT_TITLE;
  const resolvedDescription = description || DEFAULT_DESCRIPTION;
  const resolvedKeywords =
    Array.isArray(keywords) && keywords.length > 0
      ? buildKeywords(keywords, BRAND.productName, BRAND.name)
      : DEFAULT_KEYWORDS;
  const image = imageAlt
    ? { ...DEFAULT_OG_IMAGE, alt: imageAlt }
    : DEFAULT_OG_IMAGE;

  const openGraph = {
    type,
    locale: "en_US",
    url: path,
    siteName: BRAND.productName,
    title: socialTitle,
    description: resolvedDescription,
    images: [image],
  };

  if (type === "article") {
    if (publishedTime) openGraph.publishedTime = publishedTime;
    if (modifiedTime) openGraph.modifiedTime = modifiedTime;
  }

  return {
    title,
    description: resolvedDescription,
    keywords: resolvedKeywords,
    alternates: {
      canonical: path,
    },
    openGraph,
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description: resolvedDescription,
      images: [image],
    },
    robots: noIndex
      ? {
          index: false,
          follow: false,
          googleBot: {
            index: false,
            follow: false,
          },
        }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-image-preview": "large",
            "max-snippet": -1,
            "max-video-preview": -1,
          },
        },
  };
}
