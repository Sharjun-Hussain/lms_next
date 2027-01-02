"use client";

const DARK_INK = "#130c2e";
const PAPER = "#faf8ff";
const COVERS = {
  sun: ["#ffc247", DARK_INK],
  coral: ["#ff8f6b", DARK_INK],
  paper: [PAPER, "#5b21b6"],
  lilac: ["#cdb9ff", DARK_INK],
  sky: ["#7cc8f5", DARK_INK],
  night: ["#1d1147", "#ffffff"],
};

// One row per shelf, left to right. `slot` is the order in which a missing
// book is returned to its place; books without one are always there.
const SHELVES = [
  [
    { w: 36, h: 112, cover: "paper", title: "English" },
    { w: 32, h: 98, cover: "coral", title: "Art" },
    { w: 44, h: 122, cover: "sky", title: "Mathematics", slot: 1 },
    { w: 34, h: 106, cover: "sun", title: "Tamil", slot: 4 },
    { art: "globe", w: 104 },
    { w: 40, h: 118, cover: "night", title: "Science" },
    { w: 34, h: 104, cover: "lilac", title: "Sinhala", slot: 7 },
    { w: 38, h: 114, cover: "coral", title: "History", slot: 10 },
    { art: "stack", w: 136 },
  ],
  [
    { art: "clock", w: 100 },
    { w: 40, h: 120, cover: "sun", title: "Commerce" },
    { w: 34, h: 102, cover: "paper", title: "Music", slot: 2 },
    { w: 44, h: 124, cover: "lilac", title: "Accounting" },
    { w: 36, h: 108, cover: "night", title: "Geography", slot: 5 },
    { w: 34, h: 96, cover: "coral", title: "ICT" },
    { w: 42, h: 118, cover: "sky", title: "Economics", slot: 8 },
    { w: 32, h: 104, cover: "paper", title: "Drama" },
    { w: 40, h: 112, cover: "sun", title: "Biology", slot: 11 },
    { art: "plant", w: 84 },
  ],
  [
    { w: 42, h: 120, cover: "lilac", title: "Chemistry" },
    { w: 36, h: 106, cover: "sky", title: "Physics" },
    { w: 32, h: 98, cover: "sun", title: "Logic", slot: 3 },
    { w: 44, h: 122, cover: "paper", title: "Engineering", slot: 6 },
    { w: 36, h: 110, cover: "coral", title: "Civics" },
    { art: "certificate", w: 126 },
    { w: 38, h: 114, cover: "sun", title: "Statistics" },
    { w: 34, h: 100, cover: "paper", title: "Health", slot: 9 },
    { w: 44, h: 124, cover: "night", title: "Agriculture", slot: 12 },
    { w: 36, h: 108, cover: "lilac", title: "Dance" },
  ],
];
const SLOTS = 12;
const SHELF_GAP = 166;
const GAP = 3;

// Turn widths into x positions once, with each shelf centred on 600 units.
const PLACED = SHELVES.map((items, row) => {
  const width = items.reduce((sum, item) => sum + item.w + GAP, -GAP);
  let x = (600 - width) / 2;
  return {
    y: 140 + row * SHELF_GAP,
    items: items.map((item) => {
      const placed = { ...item, x };
      x += item.w + GAP;
      return placed;
    }),
  };
});

function Book({ w, h, cover, title }) {
  const [fill, ink] = COVERS[cover];
  return (
    <>
      <rect y={-h} width={w} height={h} rx="3" fill={fill} />
      <path
        d={`M0 ${-h + 9}h${w}M0 -9h${w}`}
        stroke={ink}
        strokeWidth="2.5"
        opacity=".45"
      />
      <text
        transform={`translate(${w / 2} ${-h / 2}) rotate(-90)`}
        textAnchor="middle"
        dominantBaseline="central"
        fill={ink}
      >
        {title}
      </text>
    </>
  );
}

// Objects stand on y = 0 and start at x = 0, like the books.
const ART = {
  globe: (
    <>
      <path fill="#ffc247" d="M30 0v-7h44V0zM48-22h8v16h-8z" />
      <circle cx="52" cy="-62" r="36" fill="#8ccbe8" />
      <path
        fill="#1f8a63"
        d="M30-84c8-9 20-10 24-6 2 5-6 7-5 12s-7 10-12 7-9-7-7-13zM60-68c8-5 18-2 21 4 1 9-5 20-13 24-6-3-4-10-7-14s-7-9-1-14zM34-54c6-1 12 4 11 10l-4 10c-8-3-14-10-16-17 2-2 5-3 9-3z"
      />
      <path
        d="M76-98A44 44 0 0 1 52-18"
        fill="none"
        stroke="#ffc247"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </>
  ),
  stack: (
    <>
      <rect x="6" y="-24" width="126" height="24" rx="3" fill="#7cc8f5" />
      <rect x="16" y="-46" width="110" height="22" rx="3" fill={PAPER} />
      <rect x="10" y="-66" width="104" height="20" rx="3" fill="#ff8f6b" />
      <path
        d="M20-24V0M118-24V0M28-46v22M24-66v20"
        stroke={DARK_INK}
        strokeWidth="2.5"
        opacity=".4"
      />
      <g className="au-cap">
        <path fill="var(--cap-under)" d="M40-88v16c12 9 36 9 48 0v-16z" />
        <path fill="var(--cap)" d="M64-110L114-92 64-74 14-92z" />
        <path
          d="M64-92l38 7v17"
          fill="none"
          stroke="#ffc247"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path fill="#ffc247" d="M98-69h8l2 11H96z" />
      </g>
    </>
  ),
  clock: (
    <>
      <path fill="#d9694a" d="M26-14h10L30 0H20zM64-14h10L80 0H70z" />
      <circle cx="50" cy="-46" r="40" fill="#ff8f6b" />
      <circle cx="50" cy="-46" r="31" fill={PAPER} />
      <path
        d="M50-46v-20M50-46l13 8"
        stroke={DARK_INK}
        strokeWidth="4.5"
        strokeLinecap="round"
      />
    </>
  ),
  plant: (
    <>
      <path
        fill="#9adbc0"
        d="M42-38C12-46 8-74 12-88c20 4 32 22 30 50zM44-38c-2-34 14-56 34-62 6 24-6 54-34 62z"
      />
      <path fill="#5fbf98" d="M43-38c-12-26-8-56 2-72 14 18 14 48-2 72z" />
      <path fill="#ffc247" d="M18-40h50l-6 40H24z" />
      <path fill="#e5a52c" d="M14-44h58v10H14z" />
    </>
  ),
  certificate: (
    <>
      <rect x="4" y="-92" width="118" height="92" rx="4" fill="#ffc247" />
      <rect x="12" y="-84" width="102" height="76" fill={PAPER} />
      <path
        d="M36-68h54M28-54h70M28-43h70"
        stroke="#5b21b6"
        strokeWidth="4"
        strokeLinecap="round"
        opacity=".55"
      />
      <path fill="#7cc8f5" d="M56-24h5v15l-4-3-5 3zM65-24h5l4 15-5-3-4 3z" />
      <circle cx="63" cy="-27" r="9" fill="#ff8f6b" />
    </>
  ),
};

/**
 * The picture beside every auth form: a library whose missing books return
 * to the shelves as the person moves through the form.
 * progress: 0 to 1. lights: books to show, up to 12. open: signed in.
 */
export default function LibraryScene({
  progress = 0,
  open = false,
  lights = 0,
  headline,
}) {
  const returned = open
    ? SLOTS
    : Math.min(SLOTS, Math.max(Math.round(progress * 6), lights));

  return (
    <div className={`au-scene${open ? " is-open" : ""}`} aria-hidden="true">
      <p className="au-headline">
        <span key={headline}>{headline}</span>
      </p>
      <div className="au-library">
        <svg viewBox="0 0 600 500" aria-hidden="true">
          {PLACED.map(({ y, items }) => (
            <g key={y} transform={`translate(0 ${y})`}>
              {/* The boards run past the picture to both edges of the panel. */}
              <path className="au-board" d="M-900 0h2400v12h-2400z" />
              <path className="au-shade" d="M-900 12h2400v7h-2400z" />
              {items.map((item) => (
                <g
                  key={item.title || item.art}
                  transform={`translate(${item.x} 0)`}
                >
                  {item.art ? (
                    ART[item.art]
                  ) : (
                    <g
                      className={
                        item.slot
                          ? `au-book${item.slot <= returned ? " is-in" : ""}`
                          : undefined
                      }
                      style={
                        open && item.slot
                          ? { transitionDelay: `${item.slot * 25}ms` }
                          : undefined
                      }
                    >
                      <Book {...item} />
                    </g>
                  )}
                </g>
              ))}
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}
