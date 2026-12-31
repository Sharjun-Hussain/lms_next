"use client";

import { Moon, Sun } from "lucide-react";
import localFont from "next/font/local";
import Link from "next/link";
import { memo } from "react";
import { BRAND } from "@/config/brand";
import { useThemeTransition } from "@/hooks/use-theme-transition";
import CampusScene from "./CampusScene";
import "./auth.css";

// The website's typeface.
export const authFont = localFont({
  src: "./fonts/PlusJakartaSans.woff2",
  weight: "200 800",
  display: "swap",
  variable: "--font-auth",
});

const ThemeToggle = memo(() => {
  const { toggleTheme } = useThemeTransition();
  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="au-theme"
      title="Toggle theme"
      aria-label="Toggle color theme"
    >
      <Sun className="hidden dark:block" />
      <Moon className="dark:hidden" />
    </button>
  );
});
ThemeToggle.displayName = "ThemeToggle";

/**
 * The frame of every login and signup screen: a picture and the form.
 * scene: what the campus shows. art: another picture in its place.
 */
export default function AuthLayout({
  children,
  scene,
  art,
  headerRight = null,
  wide = false,
}) {
  return (
    <div className={`au ${authFont.variable}${wide ? " is-wide" : ""}`}>
      {art || <CampusScene {...scene} />}
      <div className="au-side">
        <header className="au-head">
          <Link href="/" className="au-logo" aria-label={BRAND.name}>
            {/* biome-ignore lint/performance/noImgElement: a 7 KB logo, no resizing needed */}
            <img src="/logo.svg" alt="" width="38" height="24" />
            {BRAND.name}
          </Link>
          <div>
            {headerRight}
            <ThemeToggle />
          </div>
        </header>
        <main className="au-main">{children}</main>
        <footer className="au-foot">
          <span>
            &copy; {new Date().getFullYear()}{" "}
            {BRAND.companyLegalName || BRAND.companyName || BRAND.productName}
          </span>
          <Link href="/privacy-policy">Privacy</Link>
          <Link href="/terms-and-conditions">Terms</Link>
          {BRAND.supportEmail ? (
            <a href={`mailto:${BRAND.supportEmail}`}>Support</a>
          ) : null}
        </footer>
      </div>
    </div>
  );
}
