import { BRAND } from "@/config/brand";
import {
  DEFAULT_DESCRIPTION,
  DEFAULT_KEYWORDS,
  DEFAULT_OG_IMAGE,
  DEFAULT_TITLE,
  getSiteUrl,
  SITE_AUTHOR,
} from "@/lib/seo";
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
  try {
    return new URL(getSiteUrl());
  } catch {
    return new URL("https://lms.inzeedo.lk");
  }
};

const defaultTitle = DEFAULT_TITLE;
const defaultDescription = DEFAULT_DESCRIPTION;

export const metadata = {
  metadataBase: resolveMetadataBase(),
  title: {
    default: defaultTitle,
    template: `%s | ${BRAND.name}`,
  },
  description: defaultDescription,
  applicationName: BRAND.productName,
  keywords: DEFAULT_KEYWORDS,
  authors: [{ name: SITE_AUTHOR }],
  creator: SITE_AUTHOR,
  publisher: SITE_AUTHOR,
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
    images: [DEFAULT_OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: defaultTitle,
    description: defaultDescription,
    images: [DEFAULT_OG_IMAGE],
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
