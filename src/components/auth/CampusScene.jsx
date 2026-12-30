"use client";

import { useEffect, useRef } from "react";

const SKY = ["#130c2e", "#1f1450", "#2f1c7c", "#4322b0"];
const BULBS = Array.from({ length: 12 }, (_, i) => {
  const t = (i + 0.5) / 12;
  return [
    Math.round(t * 600),
    Math.round(18 + Math.sin(t * Math.PI * 3) ** 2 * 34),
  ];
});
const WIRE = `M${BULBS.map((p) => p.join(" ")).join("L")}`;

function GateShutter() {
  let slats = "";
  for (let y = 88; y < 150; y += 8) slats += `M58 ${y}h44`;
  return (
    <g className="au-shutter">
      <path fill="#cfc8e6" d="M58 82h44v68H58z" />
      <path stroke="#a79dcb" strokeWidth="2.5" d={slats} />
      <path fill="#5b4aa3" d="M58 144h44v6H58zM74 139h12v5H74z" />
    </g>
  );
}

/**
 * Animated LMS campus building drawing on the auth screen.
 * Mirrors the CoDesk `auth.css` scene tokens (`--p`, `--sky`, `.is-open`).
 */
export default function CampusScene({
  progress = 0,
  open = false,
  lights = 0,
  headline,
}) {
  const plot = useRef(null);
  const last = useRef({ open });

  useEffect(() => {
    const before = last.current;
    last.current = { open };
    const svg = plot.current?.querySelector("svg");
    if (
      !svg?.animate ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    if (open && !before.open) {
      svg.animate(
        [
          { transform: "none" },
          { transform: "scale(1.05,.93)" },
          { transform: "scale(.97,1.06) translateY(-4%)" },
          { transform: "none" },
        ],
        { duration: 700, delay: 320, easing: "ease-out" },
      );
    }
  }, [open]);

  return (
    <div
      className={`au-scene${open ? " is-open" : ""}`}
      style={{
        "--p": open ? 1 : progress * 0.62,
        "--sky": open
          ? "#6a2ff0"
          : SKY[Math.min(3, Math.round(progress * 3))],
      }}
      aria-hidden="true"
    >
      <p className="au-headline">
        <span key={headline}>{headline}</span>
      </p>
      <div className="au-sun" />
      <div className="au-moon" />
      <svg
        className="au-bulbs"
        viewBox="0 0 600 70"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d={WIRE} fill="none" stroke="#7a6bb8" strokeWidth="2" />
        {BULBS.map(([x, y], i) => (
          <ellipse
            key={x}
            className={open || i < lights ? "is-lit" : ""}
            cx={x}
            cy={y + 7}
            rx="7"
            ry="8"
          />
        ))}
      </svg>
      <div className="au-plot" ref={plot}>
        <svg viewBox="0 -18 160 168" aria-hidden="true">
          {/* Flag & flagpole above dome */}
          <path stroke="#d8d2ec" strokeWidth="3" d="M80 -16v22" />
          <path fill="#1ec98b" d="M81 -16l16 5-16 5z" />
          {/* Roof dome */}
          <path fill="#5b21b6" d="M46 34C46 6 114 6 114 34z" />
          {/* Graduation cap crest centered cleanly on the dome */}
          <path fill="#ffd640" d="M80 4l16 6-16 6-16-6z" />
          <path fill="#f2b705" d="M71 13l9 3.5 9-3.5v4.5l-9 3.5-9-3.5z" />
          <path stroke="#ffd640" strokeWidth="2" d="M96 10v8" />
          {/* Main campus facade */}
          <path className="wall" fill="#8a45ff" d="M12 46h136v104H12z" />
          {/* Side wing roofs */}
          <path fill="#3d1391" d="M6 46l18-16h112l18 16z" />
          {/* Pediment cornice */}
          <path fill="#f5f4fa" d="M42 46l38-18 38 18z" />
          <path fill="#dcd6f2" d="M48 46h64v6H48z" />
          {/* Clock face */}
          <circle cx="80" cy="40" r="6" fill="#150e33" />
          <path stroke="#ffd640" strokeWidth="1.6" strokeLinecap="round" d="M80 40v-3.5M80 40l2.5 1.5" />
          {/* Classroom windows - left wing */}
          <path className="w" d="M22 60h22v18H22zM22 90h22v18H22zM22 120h22v18H22z" />
          {/* Classroom windows - right wing */}
          <path className="w" d="M116 60h22v18h-22zM116 90h22v18h-22zM116 120h22v18h-22z" />
          {/* Central entrance arch + columns */}
          <path fill="#f5f4fa" d="M48 52h10v98H48zM102 52h10v98h-10z" />
          <path fill="#2b2059" d="M58 82h44v68H58z" />
          {/* Upper hall window */}
          <path className="w" d="M66 58h28v16H66z" />
          {/* Warm lit entrance doorway behind shutter */}
          <path fill="#ffd640" opacity="0.28" d="M58 82h44v68H58z" />
          <path fill="#5b21b6" d="M70 98h20v52H70z" />
          <GateShutter />
          {/* Steps */}
          <path fill="#dcd6f2" d="M44 146h72v4H44z" />
        </svg>
      </div>
      <div className="au-sign">
        <div>
          <b>Closed</b>
          <b>Open</b>
        </div>
      </div>
    </div>
  );
}
