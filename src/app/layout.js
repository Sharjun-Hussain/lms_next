import { BRAND } from "@/config/brand";
import "./globals.css";
import localFont from "next/font/local";
import ClientShell from "./client-shell";

const plusJakarta = localFont({
  src: "../components/auth/fonts/PlusJakartaSans.woff2",
  weight: "200 800",
  variable: "--font-inter",
  display: "swap",
});

const resolveMetadataBase = () => {
  const raw = process.env.NEXT_PUBLIC_APP_URL || "https://lms.inzeedo.lk";
  try {
    return new URL(raw);
  } catch {
    return new URL("https://lms.inzeedo.lk");
  }
};

const defaultTitle = `${BRAND.productName} — ${BRAND.tagline}`;
const defaultDescription = `${BRAND.productName} is an all-in-one Learning Management System for managing admissions leads, sales pipelines, courses, batches, student enrollments, fees, exams, certificates, communications, and Moodle synchronization.`;
const authorName = BRAND.companyName || BRAND.name;

export const metadata = {
  metadataBase: resolveMetadataBase(),
  title: {
    default: defaultTitle,
    template: `%s | ${BRAND.name}`,
  },
  description: defaultDescription,
  applicationName: BRAND.productName,
  keywords: [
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
  ],
  authors: [{ name: authorName }],
  creator: authorName,
  publisher: authorName,
  category: "education",
  referrer: "strict-origin-when-cross-origin",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  icons: {
    icon: [
      { url: "/logo.svg", type: "image/svg+xml" },
      { url: "/icon.png", sizes: "96x96", type: "image/png" },
    ],
    shortcut: "/logo.svg",
    apple: "/icon.png",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "/",
    siteName: BRAND.productName,
    title: defaultTitle,
    description: defaultDescription,
  },
  twitter: {
    card: "summary_large_image",
    title: defaultTitle,
    description: defaultDescription,
  },
  robots: {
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
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: BRAND.name,
  },
};

export const viewport = {
  themeColor: "#10b981",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${plusJakarta.variable} font-sans`} suppressHydrationWarning>
        <ClientShell>{children}</ClientShell>
      </body>
    </html>
  );
}
