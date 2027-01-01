/**
 * Client-side certificate template constants + layout helpers.
 * Mirrors Backend/src/services/certificatePdfService.js so the designer preview
 * matches the server-rendered A4 PDF.
 */

export const CERTIFICATE_FONTS = [
  { value: "Helvetica", label: "Helvetica", css: "Helvetica, Arial, sans-serif" },
  { value: "Helvetica-Bold", label: "Helvetica Bold", css: "Helvetica, Arial, sans-serif", weight: 700 },
  { value: "Helvetica-Oblique", label: "Helvetica Italic", css: "Helvetica, Arial, sans-serif", italic: true },
  {
    value: "Helvetica-BoldOblique",
    label: "Helvetica Bold Italic",
    css: "Helvetica, Arial, sans-serif",
    weight: 700,
    italic: true,
  },
  { value: "Times-Roman", label: "Times Roman", css: "'Times New Roman', Times, serif" },
  { value: "Times-Bold", label: "Times Bold", css: "'Times New Roman', Times, serif", weight: 700 },
  { value: "Times-Italic", label: "Times Italic", css: "'Times New Roman', Times, serif", italic: true },
  {
    value: "Times-BoldItalic",
    label: "Times Bold Italic",
    css: "'Times New Roman', Times, serif",
    weight: 700,
    italic: true,
  },
  { value: "Courier", label: "Courier", css: "'Courier New', Courier, monospace" },
  { value: "Courier-Bold", label: "Courier Bold", css: "'Courier New', Courier, monospace", weight: 700 },
  { value: "Courier-Oblique", label: "Courier Italic", css: "'Courier New', Courier, monospace", italic: true },
  {
    value: "Courier-BoldOblique",
    label: "Courier Bold Italic",
    css: "'Courier New', Courier, monospace",
    weight: 700,
    italic: true,
  },
];

export const CERTIFICATE_FONT_MAP = Object.fromEntries(
  CERTIFICATE_FONTS.map((font) => [font.value, font]),
);

export const CERTIFICATE_VARIABLES = [
  { key: "certificate_title", label: "Certificate Title", sample: "Certificate of Completion", group: "Header" },
  { key: "institute_name", label: "Institute Name", sample: "Inzeedo Academy of Technology", group: "Header" },
  { key: "student_name", label: "Student Name", sample: "Amaya Wickramasinghe", group: "Student" },
  { key: "student_code", label: "Student Code", sample: "STU-2026-0003", group: "Student" },
  { key: "student_email", label: "Student Email", sample: "amaya.w@gmail.com", group: "Student" },
  { key: "student_phone", label: "Student Phone", sample: "+94 77 123 4567", group: "Student" },
  { key: "course_name", label: "Course Name", sample: "Advanced Diploma in Software Engineering", group: "Course" },
  { key: "course_code", label: "Course Code", sample: "ADSE-101", group: "Course" },
  { key: "certificate_no", label: "Certificate No", sample: "CN-2027-4F8A2C", group: "Credential" },
  { key: "verify_code", label: "Verify Code", sample: "CERT-9A2F-11BC", group: "Credential" },
  { key: "issued_on", label: "Issued On", sample: "02 Jan 2027", group: "Credential" },
  { key: "issuer_name", label: "Issuer Name", sample: "Dr. A. Perera", group: "Signatory" },
  { key: "issuer_title", label: "Issuer Title", sample: "Director", group: "Signatory" },
  { key: "status_text", label: "Status Text", sample: "VALID", group: "Credential" },
  { key: "qr_code", label: "QR Code", sample: "__qr__", group: "Verification" },
];

export const CERTIFICATE_VARIABLE_MAP = Object.fromEntries(
  CERTIFICATE_VARIABLES.map((variable) => [variable.key, variable]),
);

export const DEFAULT_LAYOUT_FIELDS = [
  { key: "certificate_title", x: 50, y: 11, width: 70, fontSize: 18, fontFamily: "Helvetica-Bold", color: "#047857", align: "center", uppercase: true },
  { key: "institute_name", x: 50, y: 18, width: 70, fontSize: 11, fontFamily: "Helvetica", color: "#475569", align: "center", uppercase: true },
  { key: "student_name", x: 50, y: 32, width: 82, fontSize: 36, fontFamily: "Times-Bold", color: "#0f172a", align: "center", uppercase: false },
  { key: "course_name", x: 50, y: 48, width: 76, fontSize: 22, fontFamily: "Times-Bold", color: "#065f46", align: "center", uppercase: false },
  { key: "student_code", x: 50, y: 60, width: 60, fontSize: 11, fontFamily: "Helvetica", color: "#475569", align: "center", uppercase: true },
  { key: "issued_on", x: 20, y: 81, width: 30, fontSize: 11, fontFamily: "Helvetica", color: "#334155", align: "center", uppercase: false },
  { key: "certificate_no", x: 20, y: 86, width: 30, fontSize: 10, fontFamily: "Courier", color: "#475569", align: "center", uppercase: false },
  { key: "issuer_name", x: 79, y: 79, width: 32, fontSize: 14, fontFamily: "Times-Italic", color: "#0f172a", align: "center", uppercase: false },
  { key: "issuer_title", x: 79, y: 85, width: 32, fontSize: 10, fontFamily: "Helvetica", color: "#475569", align: "center", uppercase: false },
  { key: "verify_code", x: 50, y: 93, width: 40, fontSize: 10, fontFamily: "Courier", color: "#64748b", align: "center", uppercase: false },
  { key: "qr_code", x: 93, y: 5, width: 8.5, fontSize: 12, fontFamily: "Helvetica", color: "#0f172a", align: "center", uppercase: false },
];

export function buildDefaultLayout(orientation = "landscape") {
  return {
    orientation: orientation === "portrait" ? "portrait" : "landscape",
    border_url: null,
    fields: DEFAULT_LAYOUT_FIELDS.map((field) => ({ ...field })),
  };
}

const clamp = (value, fallback, min, max) => {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
};

const normalizeBorderUrl = (value) => {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed.startsWith("/uploads/") || trimmed.length > 500) return null;
  if (
    trimmed.includes("..") ||
    trimmed.includes("\\") ||
    trimmed.includes("\0")
  ) {
    return null;
  }
  return trimmed;
};

/** Normalize arbitrary template layout JSON (string or object) for preview/editing. */
export function parseTemplateLayout(raw) {
  let layout = raw;
  if (typeof raw === "string") {
    try {
      layout = JSON.parse(raw);
    } catch {
      layout = null;
    }
  }
  if (!layout || typeof layout !== "object" || Array.isArray(layout)) {
    return buildDefaultLayout();
  }
  const orientation = layout.orientation === "portrait" ? "portrait" : "landscape";
  const borderUrl = normalizeBorderUrl(layout.border_url);
  const withBorder = (next) => ({ ...next, border_url: borderUrl });
  if (!Array.isArray(layout.fields)) {
    return withBorder(buildDefaultLayout(orientation));
  }
  const seen = new Set();
  const fields = [];
  for (const field of layout.fields.slice(0, 80)) {
    if (!field || typeof field !== "object") continue;
    const key = String(field.key || "").trim();
    if (!CERTIFICATE_VARIABLE_MAP[key] || seen.has(key)) continue;
    seen.add(key);
    const align = ["left", "center", "right"].includes(field.align) ? field.align : "center";
    const color = /^#[0-9a-fA-F]{6}$/.test(String(field.color || "")) ? field.color : "#0f172a";
    fields.push({
      id: key,
      key,
      x: clamp(field.x, 50, 0, 100),
      y: clamp(field.y, 50, 0, 100),
      width: clamp(field.width, 50, 2, 100),
      fontSize: clamp(field.fontSize, 16, 4, 200),
      fontFamily: CERTIFICATE_FONT_MAP[field.fontFamily] ? field.fontFamily : "Helvetica",
      color,
      align,
      uppercase: Boolean(field.uppercase),
    });
  }
  return withBorder({ orientation, fields });
}

/** Short summary used on template cards. */
export function summarizeTemplateLayout(template) {
  const layout = parseTemplateLayout(template?.layout);
  return {
    orientation: layout.orientation,
    fieldCount: layout.fields.length,
    hasBackground: Boolean(template?.background_url),
    hasBorder: Boolean(layout.border_url),
    hasQr: layout.fields.some((field) => field.key === "qr_code"),
    keys: layout.fields.map((field) => field.key),
  };
}

export function layoutFromTemplate(template) {
  return parseTemplateLayout(template?.layout);
}
