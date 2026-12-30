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

export const metadata = {
  title: BRAND.name,
  description: `${BRAND.productName} — ${BRAND.tagline}`,
  icons: { icon: "/logo.svg" },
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
