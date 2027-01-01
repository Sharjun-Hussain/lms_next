import { BRAND } from "@/config/brand";
import { buildMetadata } from "@/lib/seo";

// Auth screens are private account flows: richer titles, descriptions and
// social cards help shared links, while robots stay noindex/nofollow.
export const metadata = buildMetadata({
  title: "Account Access",
  description: `Sign in securely to your ${BRAND.productName} workspace to manage admissions, courses, batches, fees, exams, certificates, and Moodle sync.`,
  keywords: [
    "LMS sign in",
    "institute workspace",
    "student portal login",
    "staff dashboard",
    "account access",
  ],
  path: "/login",
  noIndex: true,
});

export default function AuthLayout({ children }) {
  return children;
}
