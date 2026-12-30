"use client";

import { useEffect } from "react";
import { useSettingsStore } from "@/store/useSettingsStore";

// Applies persisted zoom without blocking first paint.
// Uses a selector (React 19-friendly, no whole-store subscription) and
// mutates DOM in an effect so server HTML stays static-cacheable.
export default function ZoomEffect() {
  const zoomLevel = useSettingsStore((s) => s.global?.zoomLevel ?? 1);

  useEffect(() => {
    try {
      document.body.style.zoom = String(zoomLevel);
      document.body.style.setProperty("--zoom-level", String(zoomLevel));
      // Browsers with the standard CSS zoom need the menu fix in globals.css.
      document.body.toggleAttribute(
        "data-page-zoomed",
        zoomLevel !== 1 && "currentCSSZoom" in Element.prototype,
      );
    } catch {
      /* ignore */
    }
  }, [zoomLevel]);

  return null;
}
