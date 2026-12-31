"use client";

import { memo } from "react";
import { BRAND } from "@/config/brand";
import styles from "./SplashLoader.module.css";

// Must cover the longest exit animation in SplashLoader.module.css.
export const SPLASH_EXIT_MS = 900;

/**
 * Full-screen minimal LMS splash loader with a violet rising-curtain reveal.
 * All motion uses compositor-friendly `transform` and `opacity`.
 */
export const SplashLoader = memo(
  ({
    text = "Preparing your workspace",
    title = BRAND.name,
    leaving = false,
  }) => (
    <div
      className={`${styles.root} ${leaving ? styles.leaving : ""}`}
      aria-hidden={leaving || undefined}
    >
      {/* Violet trailing edge revealed as the curtain lifts away */}
      <div className={styles.curtainTrail} aria-hidden="true" />
      <div className={styles.curtain} aria-hidden="true" />

      <div className={styles.content}>
        {/* biome-ignore lint/performance/noImgElement: crisp static SVG mark */}
        <img
          src={BRAND.logo || "/logo.svg"}
          alt=""
          width={56}
          height={56}
          className={styles.logo}
        />

        <div className={styles.meta}>
          <span className={styles.title}>
            <span>{title}</span>
          </span>
          <output className={styles.status}>{text}</output>
        </div>

        <div className={styles.track} aria-hidden="true">
          <span className={styles.bar} />
        </div>
      </div>
    </div>
  ),
);

SplashLoader.displayName = "SplashLoader";

export default SplashLoader;
