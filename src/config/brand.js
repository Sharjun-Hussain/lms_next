/**
 * Central product branding.
 *
 * LMS is the single product. Every value is read from NEXT_PUBLIC_* so it
 * works in both server and client components. Values are inlined by Next.js
 * at build time — after changing `.env` you must rebuild.
 *
 * Direct `process.env.NEXT_PUBLIC_X` references are required (no dynamic key
 * lookup) so the bundler can replace them.
 */

const pick = (value, fallback) => {
  const clean = typeof value === "string" ? value.trim() : "";
  return clean || fallback;
};

export const BRAND = Object.freeze({
  // Product identity
  name: pick(process.env.NEXT_PUBLIC_BRAND_NAME, "LMS"),
  productName: pick(process.env.NEXT_PUBLIC_BRAND_PRODUCT_NAME, "LMS"),
  tagline: pick(
    process.env.NEXT_PUBLIC_BRAND_TAGLINE,
    "Learning made measurable.",
  ),

  // Company identity
  companyName: pick(process.env.NEXT_PUBLIC_COMPANY_NAME, ""),
  companyLegalName: pick(process.env.NEXT_PUBLIC_COMPANY_LEGAL_NAME, ""),

  // Who makes the product, credited in the auth footer
  makerName: pick(process.env.NEXT_PUBLIC_MAKER_NAME, "Inzeedo"),
  makerUrl: pick(process.env.NEXT_PUBLIC_MAKER_URL, "https://inzeedo.lk"),

  // Domain / contact
  domain: pick(process.env.NEXT_PUBLIC_BRAND_DOMAIN, ""),
  appUrl: pick(process.env.NEXT_PUBLIC_APP_URL, "http://localhost:3000"),
  supportEmail: pick(process.env.NEXT_PUBLIC_SUPPORT_EMAIL, ""),

  // Assets
  logo: pick(process.env.NEXT_PUBLIC_BRAND_LOGO, "/logo.svg"),
  logoWhite: pick(process.env.NEXT_PUBLIC_BRAND_LOGO_WHITE, "/logo.svg"),
  // Symbol only (transparent), for small spots such as the sidebar
  symbol: pick(process.env.NEXT_PUBLIC_BRAND_SYMBOL, "/logo.svg"),
});

/**
 * Build a document title for an application page.
 *
 *   pageTitle("Login") -> "Login | LMS"
 *   pageTitle("Privacy Policy", BRAND.productName) -> "Privacy Policy | LMS"
 */
export const pageTitle = (page, suffix = BRAND.name) =>
  page ? `${page} | ${suffix}` : suffix;
