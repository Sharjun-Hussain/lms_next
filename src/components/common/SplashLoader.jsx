"use client";

import { memo } from "react";
import { BRAND } from "@/config/brand";
import styles from "./SplashLoader.module.css";

// Must cover the longest exit animation in SplashLoader.module.css.
export const SPLASH_EXIT_MS = 1100;

const VIEW_BOX = "0 0 976 628";

const PATHS = {
  c: "M305 29H508Q526 29 526 46Q526 52 521 60L452 170Q437 193 412 193H350C278 193 221 250 221 321C221 392 278 448 350 448H396L440 556C400 585 355 600 305 600C150 600 28 470 28 316C28 158 150 29 305 29Z",
  cFold:
    "M42 400C75 280 200 193 350 193C278 193 221 250 221 321C221 392 278 448 350 448H396C330 500 240 560 150 553C95 515 55 460 42 400Z",
  d: "M597 29H672C825 29 949 155 949 311C949 467 825 593 672 593H514Q497 592 497 575Q498 566 504 559L582 470L594 478Q632 500 656 472Q669 458 669 440V425C720 408 756 360 756 307C756 243 710 192 650 192H503Q486 190 486 174Q487 167 490 162L563 47Q575 29 597 29Z",
  dFold:
    "M553 64L490 162Q487 167 486 174Q486 190 503 192H674C650 140 605 92 553 64Z",
  arrow:
    "M150 553C240 560 330 500 396 448Q440 412 486 366L464 351Q456 345 456 334Q457 321 470 317L617 272Q642 268 642 292V440Q640 461 621 460Q614 460 607 455L578 435L500 517C440 575 380 600 305 600C245 600 195 582 150 553Z",
};

const maskFor = (path) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='${VIEW_BOX}'><path d='${path}'/></svg>`,
  )}")`;

const MASKS = {
  c: maskFor(PATHS.c),
  d: maskFor(PATHS.d),
  arrow: maskFor(PATHS.arrow),
};

// Slices stacked along Z read as one solid extrusion while the object turns.
const DEPTH = 34;
const SLICES = Array.from({ length: 12 }, (_, i) => i);
const sliceZ = (i) => -DEPTH / 2 + (DEPTH / SLICES.length) * i;

const Solid = ({ shape, lift = 0 }) => (
  <>
    {SLICES.map((i) => (
      <svg
        key={i}
        className={styles.slice}
        viewBox={VIEW_BOX}
        aria-hidden="true"
        style={{ transform: `translateZ(${sliceZ(i) + lift}px)` }}
      >
        <use href={`#splash-${shape}`} fill={`url(#splash-${shape}-side)`} />
      </svg>
    ))}
    <div
      className={styles.slice}
      style={{ transform: `translateZ(${DEPTH / 2 + lift}px)` }}
    >
      <svg viewBox={VIEW_BOX} aria-hidden="true">
        <use href={`#splash-${shape}`} fill={`url(#splash-${shape}-face)`} />
        {shape !== "arrow" && (
          <use
            href={`#splash-${shape}-fold`}
            fill={`url(#splash-${shape}-fold-face)`}
          />
        )}
      </svg>
      <div
        className={styles.shine}
        style={{ maskImage: MASKS[shape], WebkitMaskImage: MASKS[shape] }}
      >
        <span />
      </div>
    </div>
  </>
);

const Gradient = ({ id, from, to, stops }) => (
  <linearGradient id={id} x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]}>
    {stops.map(([offset, color]) => (
      <stop key={offset} offset={offset} stopColor={color} />
    ))}
  </linearGradient>
);

const Artwork = () => (
  <svg className={styles.defs} aria-hidden="true">
    <defs>
      <path id="splash-c" d={PATHS.c} />
      <path id="splash-c-fold" d={PATHS.cFold} />
      <path id="splash-d" d={PATHS.d} />
      <path id="splash-d-fold" d={PATHS.dFold} />
      <path id="splash-arrow" d={PATHS.arrow} />
      <Gradient
        id="splash-c-face"
        from={[0.75, 0]}
        to={[0.1, 0.8]}
        stops={[
          [0, "#4a00d8"],
          [0.3, "#b10cf8"],
          [0.65, "#6a04f5"],
          [1, "#4300dc"],
        ]}
      />
      <Gradient
        id="splash-c-fold-face"
        from={[0.9, 0]}
        to={[0.3, 1]}
        stops={[
          [0, "#1c0092"],
          [0.5, "#3a0cb0"],
          [1, "#1b0086"],
        ]}
      />
      <Gradient
        id="splash-c-side"
        from={[0.7, 0]}
        to={[0.2, 1]}
        stops={[
          [0, "#5a08a8"],
          [1, "#150058"],
        ]}
      />
      <Gradient
        id="splash-d-face"
        from={[0.75, 0]}
        to={[0.3, 1]}
        stops={[
          [0, "#ffb02e"],
          [0.45, "#ff6348"],
          [0.75, "#f5246a"],
          [1, "#860a8c"],
        ]}
      />
      <Gradient
        id="splash-d-fold-face"
        from={[0.6, 0]}
        to={[0.1, 1]}
        stops={[
          [0, "#ff6a45"],
          [1, "#f51a5e"],
        ]}
      />
      <Gradient
        id="splash-d-side"
        from={[0.75, 0]}
        to={[0.3, 1]}
        stops={[
          [0, "#c4570f"],
          [0.5, "#a81f3a"],
          [1, "#4a0450"],
        ]}
      />
      <Gradient
        id="splash-arrow-face"
        from={[0, 0.9]}
        to={[1, 0.1]}
        stops={[
          [0, "#4410c4"],
          [0.35, "#5a14d6"],
          [0.6, "#a812ee"],
          [0.82, "#de20b8"],
          [1, "#fb3a68"],
        ]}
      />
      <Gradient
        id="splash-arrow-side"
        from={[0, 0.9]}
        to={[1, 0.1]}
        stops={[
          [0, "#1d0668"],
          [0.6, "#560a86"],
          [1, "#94124c"],
        ]}
      />
    </defs>
  </svg>
);

/**
 * Full-screen branded loader: the CoDesk mark as a solid, turning object.
 *
 * Pass `leaving` to split the screen along the diagonal cut of the mark and
 * reveal the page; the parent unmounts the loader after SPLASH_EXIT_MS.
 *
 * It is on screen while React hydrates, so all motion is CSS transform and
 * opacity. The two halves live in separate stages with identical timing: they
 * move as one object, yet can leave with their own side of the screen.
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
      <Artwork />
      <div className={`${styles.trail} ${styles.left}`} />
      <div className={`${styles.trail} ${styles.right}`} />
      <div className={`${styles.panel} ${styles.left}`} />
      <div className={`${styles.panel} ${styles.right}`} />

      <div className={styles.shadow} />

      <div className={`${styles.stage} ${styles.stageRight}`}>
        <div className={styles.enter}>
          <div className={styles.sway}>
            <div className={styles.partRight}>
              <Solid shape="d" />
            </div>
          </div>
        </div>
      </div>
      <div className={`${styles.stage} ${styles.stageLeft}`}>
        <div className={styles.enter}>
          <div className={styles.sway}>
            <div className={styles.partLeft}>
              <Solid shape="c" />
              <div className={styles.arrow}>
                <Solid shape="arrow" lift={1.5} />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className={styles.caption}>
        <span className={styles.title}>
          <span>{title}</span>
        </span>
        <output className={styles.text}>
          <span>{text}</span>
        </output>
      </div>
      <div className={styles.track}>
        <span />
      </div>
    </div>
  ),
);

SplashLoader.displayName = "SplashLoader";

export default SplashLoader;
