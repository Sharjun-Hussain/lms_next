"use client";

import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Check,
  Eraser,
  ImageOff,
  ImagePlus,
  LayoutTemplate,
  Loader2,
  Move,
  Palette,
  Plus,
  QrCode,
  RectangleHorizontal,
  RectangleVertical,
  RotateCcw,
  Trash2,
  Type,
  Upload,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { StudioIconTile } from "@/components/design/StudioPrimitives";
import { PageHeader } from "@/components/general/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import api from "@/lib/axios";
import { resolveUploadUrl } from "@/lib/certificateDownloads";
import {
  buildDefaultLayout,
  CERTIFICATE_FONT_MAP,
  CERTIFICATE_FONTS,
  CERTIFICATE_VARIABLE_MAP,
  CERTIFICATE_VARIABLES,
  DEFAULT_LAYOUT_FIELDS,
  layoutFromTemplate,
} from "@/lib/certificateTemplates";
import { cn } from "@/lib/utils";

const A4_PAGE_WIDTH_PT = { landscape: 841.89, portrait: 595.28 };
const SAMPLE_QR_URL = "https://verify.example.com/verify/CERT-9A2F-11BC";
const ALLOWED_BG_TYPES = ["image/png", "image/jpeg", "image/jpg", "image/webp"];
const MAX_BG_BYTES = 5 * 1024 * 1024;
const SWATCHES = [
  "#0f172a",
  "#047857",
  "#065f46",
  "#6a2ff0",
  "#b45309",
  "#be123c",
  "#475569",
  "#ffffff",
];
const FIELD_DEFAULTS = Object.fromEntries(
  DEFAULT_LAYOUT_FIELDS.map((field) => [field.key, field]),
);

const VARIABLE_GROUPS = CERTIFICATE_VARIABLES.reduce((groups, variable) => {
  const existing = groups.find((group) => group.name === variable.group);
  if (existing) existing.items.push(variable);
  else groups.push({ name: variable.group, items: [variable] });
  return groups;
}, []);

const ORIENTATIONS = [
  { value: "landscape", label: "Landscape", Icon: RectangleHorizontal },
  { value: "portrait", label: "Portrait", Icon: RectangleVertical },
];

const ALIGNMENTS = [
  { value: "left", label: "Align left", Icon: AlignLeft },
  { value: "center", label: "Align center", Icon: AlignCenter },
  { value: "right", label: "Align right", Icon: AlignRight },
];

function clampValue(value, fallback, min, max) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

/** Horizontal anchor bounds for a field, matching the server's PDF placement. */
function xBounds(field) {
  const width = clampValue(field.width, 50, 2, 100);
  if (field.key === "qr_code" || field.align === "center") {
    return [width / 2, 100 - width / 2];
  }
  if (field.align === "right") return [width, 100];
  return [0, 100 - width];
}

function textLeftPercent(field) {
  const raw =
    field.align === "center"
      ? field.x - field.width / 2
      : field.align === "right"
        ? field.x - field.width
        : field.x;
  return clampValue(raw, 0, 0, 100 - field.width);
}

function qrLeftPercent(field) {
  return clampValue(field.x - field.width / 2, 50, 0, 100 - field.width);
}

export default function TemplateDesigner({ template, auth }) {
  const router = useRouter();
  const baseId = useId();
  const nameId = `${baseId}-name`;
  const issuerNameId = `${baseId}-issuer-name`;
  const issuerTitleId = `${baseId}-issuer-title`;
  const uppercaseId = `${baseId}-uppercase`;
  const formId = `${baseId}-form`;
  const fileInputRef = useRef(null);
  const borderInputRef = useRef(null);
  const canvasRef = useRef(null);
  const stageRef = useRef(null);

  const [name, setName] = useState(() => template?.name || "");
  const [issuerName, setIssuerName] = useState(
    () => template?.issuer_name || "",
  );
  const [issuerTitle, setIssuerTitle] = useState(
    () => template?.issuer_title || "",
  );
  const [layout, setLayout] = useState(() => layoutFromTemplate(template));
  const [selectedKey, setSelectedKey] = useState(
    () => layoutFromTemplate(template).fields[0]?.key || null,
  );
  const [bgFile, setBgFile] = useState(null);
  const [filePreview, setFilePreview] = useState("");
  const [removeBackground, setRemoveBackground] = useState(false);
  const [borderFile, setBorderFile] = useState(null);
  const [borderPreview, setBorderPreview] = useState("");
  const [removeBorder, setRemoveBorder] = useState(false);
  const [borderDragOver, setBorderDragOver] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [drag, setDrag] = useState(null);
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
  const [stageSize, setStageSize] = useState({ width: 0, height: 0 });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!bgFile) {
      setFilePreview("");
      return undefined;
    }
    const url = URL.createObjectURL(bgFile);
    setFilePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [bgFile]);

  useEffect(() => {
    if (!borderFile) {
      setBorderPreview("");
      return undefined;
    }
    const url = URL.createObjectURL(borderFile);
    setBorderPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [borderFile]);

  // Measure canvas + stage so the A4 sheet always fits and font sizes scale like PDF points.
  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return undefined;
    const sync = () => {
      setCanvasSize({ width: canvas.clientWidth, height: canvas.clientHeight });
      setStageSize({ width: stage.clientWidth, height: stage.clientHeight });
    };
    sync();
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.target === canvas) {
          setCanvasSize({
            width: entry.contentRect.width,
            height: entry.contentRect.height,
          });
        } else if (entry.target === stage) {
          const box = entry.contentRect;
          setStageSize({ width: box.width, height: box.height });
        }
      }
    });
    observer.observe(canvas);
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  // Pointer drag updates in percentage coordinates relative to the A4 sheet.
  useEffect(() => {
    if (!drag) return undefined;
    const handleMove = (event) => {
      const dxPct = ((event.clientX - drag.startClientX) / drag.rectWidth) * 100;
      const dyPct = ((event.clientY - drag.startClientY) / drag.rectHeight) * 100;
      setLayout((prev) => ({
        ...prev,
        fields: prev.fields.map((field) => {
          if (field.key !== drag.key) return field;
          const [minX, maxX] = xBounds(field);
          const x = clampValue(drag.startX + dxPct, drag.startX, minX, maxX);
          const y = clampValue(drag.startY + dyPct, drag.startY, 0, 98);
          return {
            ...field,
            x: Math.round(x * 10) / 10,
            y: Math.round(y * 10) / 10,
          };
        }),
      }));
    };
    const handleUp = () => setDrag(null);
    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
    window.addEventListener("pointercancel", handleUp);
    return () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
      window.removeEventListener("pointercancel", handleUp);
    };
  }, [drag]);

  const selectedField = useMemo(
    () => layout.fields.find((field) => field.key === selectedKey) || null,
    [layout.fields, selectedKey],
  );

  const existingBgUrl = resolveUploadUrl(template?.background_url || "");
  const bgPreviewUrl = filePreview || (removeBackground ? "" : existingBgUrl);
  const existingBorderUrl = resolveUploadUrl(layout.border_url || "");
  const borderPreviewUrl =
    borderPreview || (removeBorder ? "" : existingBorderUrl);

  const patchField = useCallback((key, patch) => {
    setLayout((prev) => ({
      ...prev,
      fields: prev.fields.map((field) => {
        if (field.key !== key) return field;
        const next = { ...field, ...patch };
        next.width = clampValue(next.width, field.width, 2, 100);
        next.fontSize = clampValue(next.fontSize, field.fontSize, 4, 200);
        const [minX, maxX] = xBounds(next);
        next.x = clampValue(next.x, field.x, minX, maxX);
        next.y = clampValue(next.y, field.y, 0, 98);
        return next;
      }),
    }));
  }, []);

  const addField = useCallback((key) => {
    const meta = CERTIFICATE_VARIABLE_MAP[key];
    if (!meta) return;
    setLayout((prev) => {
      if (prev.fields.some((field) => field.key === key)) return prev;
      const preset = FIELD_DEFAULTS[key];
      const offset = prev.fields.length % 9;
      const base = preset || {
        x: 50,
        y: Math.min(86, 20 + offset * 6),
        width: 56,
        fontSize: 16,
        fontFamily: "Helvetica",
        color: "#0f172a",
        align: "center",
        uppercase: false,
      };
      return { ...prev, fields: [...prev.fields, { ...base, id: key, key }] };
    });
    setSelectedKey(key);
  }, []);

  const removeField = useCallback((key) => {
    setLayout((prev) => ({
      ...prev,
      fields: prev.fields.filter((field) => field.key !== key),
    }));
    setSelectedKey((prev) => (prev === key ? null : prev));
  }, []);

  const resetLayout = () => {
    const next = {
      ...buildDefaultLayout(layout.orientation),
      border_url: layout.border_url || null,
    };
    setLayout(next);
    setSelectedKey(next.fields[0]?.key || null);
  };

  const clearFields = () => {
    setLayout((prev) => ({ ...prev, fields: [] }));
    setSelectedKey(null);
  };

  const pickBackground = (file) => {
    if (!file) return;
    if (!ALLOWED_BG_TYPES.includes(String(file.type || "").toLowerCase())) {
      setError("Background must be a PNG, JPG, or WebP image.");
      return;
    }
    if (file.size > MAX_BG_BYTES) {
      setError("Background image must be 5 MB or smaller.");
      return;
    }
    setError("");
    setBgFile(file);
    setRemoveBackground(false);
  };

  const clearBackground = () => {
    setBgFile(null);
    setRemoveBackground(Boolean(existingBgUrl));
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleFileInput = (event) => {
    const file = event.target.files?.[0];
    if (file) pickBackground(file);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragOver(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) pickBackground(file);
  };

  const pickBorder = (file) => {
    if (!file) return;
    if (!ALLOWED_BG_TYPES.includes(String(file.type || "").toLowerCase())) {
      setError("Border image must be a PNG, JPG, or WebP image.");
      return;
    }
    if (file.size > MAX_BG_BYTES) {
      setError("Border image must be 5 MB or smaller.");
      return;
    }
    setError("");
    setBorderFile(file);
    setRemoveBorder(false);
  };

  const clearBorder = () => {
    setBorderFile(null);
    setRemoveBorder(Boolean(existingBorderUrl));
    if (borderInputRef.current) borderInputRef.current.value = "";
  };

  const handleBorderInput = (event) => {
    const file = event.target.files?.[0];
    if (file) pickBorder(file);
  };

  const handleBorderDrop = (event) => {
    event.preventDefault();
    setBorderDragOver(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) pickBorder(file);
  };

  const startDrag = (event, field) => {
    if (event.button !== undefined && event.button !== 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.focus();
    setSelectedKey(field.key);
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    setDrag({
      key: field.key,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startX: field.x,
      startY: field.y,
      rectWidth: rect.width,
      rectHeight: rect.height,
    });
  };

  const handleFieldKeyDown = (event, field) => {
    const step = event.shiftKey ? 2 : 0.5;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      patchField(field.key, { x: field.x - step });
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      patchField(field.key, { x: field.x + step });
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      patchField(field.key, { y: field.y - step });
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      patchField(field.key, { y: field.y + step });
    } else if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      removeField(field.key);
    } else if (event.key === "Escape") {
      setSelectedKey(null);
    }
  };

  const handleSave = async (event) => {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("Template name is required.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("name", trimmedName);
      formData.append("issuer_name", issuerName.trim());
      formData.append("issuer_title", issuerTitle.trim());
      const layoutPayload = { ...layout };
      if (borderFile || removeBorder) delete layoutPayload.border_url;
      formData.append("layout", JSON.stringify(layoutPayload));
      if (bgFile) formData.append("background", bgFile);
      else if (removeBackground) formData.append("remove_background", "true");
      if (borderFile) formData.append("border", borderFile);
      else if (removeBorder) formData.append("remove_border", "true");

      if (template?.id) {
        await api.put(`/certificates/templates/${template.id}`, formData, auth());
        toast.success("Template updated.");
      } else {
        await api.post("/certificates/templates", formData, auth());
        toast.success("Template created.");
      }
      router.push("/certificates?tab=templates");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Could not save the template. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  const aspectRatio =
    layout.orientation === "portrait" ? 210 / 297 : 297 / 210;
  const maxSheetWidth = layout.orientation === "portrait" ? 520 : 900;
  const fittedWidth =
    stageSize.width > 4 && stageSize.height > 4
      ? Math.max(
          220,
          Math.min(maxSheetWidth, stageSize.width, stageSize.height * aspectRatio),
        )
      : layout.orientation === "portrait"
        ? 380
        : 760;
  const pageWidthPt =
    A4_PAGE_WIDTH_PT[layout.orientation] || A4_PAGE_WIDTH_PT.landscape;
  const scale = (canvasSize.width || fittedWidth) / pageWidthPt;
  const selectedMeta = selectedField
    ? CERTIFICATE_VARIABLE_MAP[selectedField.key]
    : null;
  const isEditing = Boolean(template?.id);

  return (
    <div className="flex flex-col gap-5 pb-4">
      <PageHeader
        title={
          isEditing
            ? "Edit Certificate Template"
            : "Design Certificate Template"
        }
        subtitle="Upload an A4 background image and drag variable placeholders into place — every PDF download renders from this layout on the server."
        icon={LayoutTemplate}
        badge={
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="violet" className="tabular-nums">
              A4 ·{" "}
              {layout.orientation === "portrait" ? "Portrait" : "Landscape"}
            </Badge>
            <Badge variant="outline" className="tabular-nums">
              {layout.fields.length} fields
            </Badge>
          </div>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9"
              onClick={() => router.push("/certificates?tab=templates")}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form={formId}
              size="sm"
              disabled={saving}
              className="h-9 bg-[#6a2ff0] text-white hover:bg-[#5a22db]"
            >
              {saving ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Check className="size-4" />
              )}
              {isEditing ? "Update Template" : "Save Template"}
            </Button>
          </div>
        }
      />

      <form id={formId} onSubmit={handleSave} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[300px_minmax(0,1fr)_340px]">
            {/* Left: template details + background upload */}
            <aside className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 xl:max-h-[min(74vh,760px)] xl:overflow-y-auto">
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                <Type className="size-3.5" /> Template Details
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor={nameId} className="text-[13px]">
                  Template Name *
                </Label>
                <Input
                  id={nameId}
                  required
                  maxLength={150}
                  placeholder="e.g. Diploma Certificate"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-[13px] font-medium">Page Orientation</span>
                <div className="grid grid-cols-2 gap-2">
                  {ORIENTATIONS.map(({ value, label, Icon }) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() =>
                        setLayout((prev) => ({ ...prev, orientation: value }))
                      }
                      className={cn(
                        "flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-all duration-200",
                        layout.orientation === value
                          ? "border-[#6a2ff0] bg-[#6a2ff0]/10 text-[#6a2ff0] ring-2 ring-[#6a2ff0]/15 dark:text-[#c3a6ff]"
                          : "border-border bg-card hover:border-[#6a2ff0]/40 hover:bg-muted/40",
                      )}
                    >
                      <Icon className="size-4" />
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 xl:grid-cols-1">
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label htmlFor={issuerNameId} className="text-[13px]">
                    Issuer Name
                  </Label>
                  <Input
                    id={issuerNameId}
                    maxLength={150}
                    placeholder="Dr. A. Perera"
                    value={issuerName}
                    onChange={(event) => setIssuerName(event.target.value)}
                  />
                </div>
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label htmlFor={issuerTitleId} className="text-[13px]">
                    Issuer Title
                  </Label>
                  <Input
                    id={issuerTitleId}
                    maxLength={150}
                    placeholder="Director"
                    value={issuerTitle}
                    onChange={(event) => setIssuerTitle(event.target.value)}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-medium">
                    Background Image
                  </span>
                  <Badge variant="slate" className="text-[10px]">
                    A4 canvas
                  </Badge>
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(event) => {
                    event.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={handleDrop}
                  className={cn(
                    "group relative flex aspect-[1.414/1] w-full items-center justify-center overflow-hidden rounded-xl border-2 border-dashed bg-muted/30 transition-all duration-200",
                    dragOver
                      ? "border-[#6a2ff0] bg-[#6a2ff0]/10"
                      : "border-border hover:border-[#6a2ff0]/50 hover:bg-muted/50",
                    bgPreviewUrl && "border-solid border-border",
                  )}
                >
                  {bgPreviewUrl ? (
                    <>
                      {/* biome-ignore lint/performance/noImgElement: local blob/upload preview cannot use the image optimizer */}
                      <img
                        src={bgPreviewUrl}
                        alt="Certificate template background preview"
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1.5 bg-slate-950/65 px-2 py-1.5 text-[11px] font-medium text-white opacity-0 transition-opacity group-hover:opacity-100">
                        <Upload className="size-3" /> Click or drop to replace
                      </span>
                    </>
                  ) : (
                    <span className="flex flex-col items-center gap-1.5 px-4 text-center">
                      <ImagePlus className="size-6 text-muted-foreground" />
                      <span className="text-[12px] font-medium">
                        Upload background image
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        Click or drag &amp; drop · PNG, JPG or WebP · max 5 MB
                      </span>
                    </span>
                  )}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  aria-label="Upload certificate background image"
                  className="sr-only"
                  onChange={handleFileInput}
                />
                {bgFile && (
                  <div className="truncate text-[11px] text-muted-foreground">
                    Selected: {bgFile.name} (
                    {(bgFile.size / 1024 / 1024).toFixed(2)} MB)
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="size-3.5" />
                    {bgPreviewUrl ? "Replace image" : "Choose image"}
                  </Button>
                  {bgPreviewUrl && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-8 border-red-500/30 text-xs text-red-600 hover:bg-red-500/10 dark:text-red-400"
                      onClick={clearBackground}
                    >
                      <ImageOff className="size-3.5" />
                      Remove
                    </Button>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-medium">Border Image</span>
                  <Badge variant="slate" className="text-[10px]">
                    Full-page overlay
                  </Badge>
                </div>
                <button
                  type="button"
                  onClick={() => borderInputRef.current?.click()}
                  onDragOver={(event) => {
                    event.preventDefault();
                    setBorderDragOver(true);
                  }}
                  onDragLeave={() => setBorderDragOver(false)}
                  onDrop={handleBorderDrop}
                  style={{
                    backgroundImage:
                      "conic-gradient(at center, #f1f5f9 25%, #ffffff 0 50%, #f1f5f9 0 75%, #ffffff 0)",
                    backgroundSize: "16px 16px",
                  }}
                  className={cn(
                    "group relative flex aspect-[1.414/1] w-full items-center justify-center overflow-hidden rounded-xl border-2 border-dashed transition-all duration-200",
                    borderDragOver
                      ? "border-[#6a2ff0]"
                      : "border-border hover:border-[#6a2ff0]/50",
                    borderPreviewUrl && "border-solid border-border",
                  )}
                >
                  {borderPreviewUrl ? (
                    <>
                      {/* biome-ignore lint/performance/noImgElement: local blob/upload preview cannot use the image optimizer */}
                      <img
                        src={borderPreviewUrl}
                        alt="Certificate template border preview"
                        className="h-full w-full object-fill"
                      />
                      <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1.5 bg-slate-950/65 px-2 py-1.5 text-[11px] font-medium text-white opacity-0 transition-opacity group-hover:opacity-100">
                        <Upload className="size-3" /> Click or drop to replace
                      </span>
                    </>
                  ) : (
                    <span className="flex flex-col items-center gap-1.5 px-4 text-center">
                      <ImagePlus className="size-5 text-muted-foreground" />
                      <span className="text-[12px] font-medium">
                        Upload border image
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        PNG, JPG or WebP · transparent center
                      </span>
                    </span>
                  )}
                </button>
                <input
                  ref={borderInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  aria-label="Upload certificate border image"
                  className="sr-only"
                  onChange={handleBorderInput}
                />
                {borderFile && (
                  <div className="truncate text-[11px] text-muted-foreground">
                    Selected: {borderFile.name} (
                    {(borderFile.size / 1024 / 1024).toFixed(2)} MB)
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs"
                    onClick={() => borderInputRef.current?.click()}
                  >
                    <Upload className="size-3.5" />
                    {borderPreviewUrl ? "Replace border" : "Choose border"}
                  </Button>
                  {borderPreviewUrl && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-8 border-red-500/30 text-xs text-red-600 hover:bg-red-500/10 dark:text-red-400"
                      onClick={clearBorder}
                    >
                      <ImageOff className="size-3.5" />
                      Remove
                    </Button>
                  )}
                </div>
              </div>
            </aside>

            {/* Center: A4 live canvas */}
            <section className="flex h-[460px] flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:h-[560px] sm:p-5 xl:h-[min(74vh,760px)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="violet" className="gap-1">
                    <Move className="size-3" /> Drag to position
                  </Badge>
                  <span className="hidden text-[11px] text-muted-foreground sm:inline">
                    Arrow keys nudge · Shift = 2% · Delete removes
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-8 text-xs"
                    onClick={resetLayout}
                  >
                    <RotateCcw className="size-3.5" /> Reset default
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-8 text-xs"
                    onClick={clearFields}
                    disabled={layout.fields.length === 0}
                  >
                    <Eraser className="size-3.5" /> Clear
                  </Button>
                </div>
              </div>

              <div
                ref={stageRef}
                className="flex min-h-0 flex-1 items-center justify-center overflow-auto rounded-2xl border border-border bg-muted/40 p-3 sm:p-5"
              >
                <div
                  ref={canvasRef}
                  className="relative shrink-0 overflow-hidden rounded-md bg-white shadow-[0_20px_55px_-24px_rgba(15,23,42,0.55)] ring-1 ring-slate-900/10"
                  style={{
                    width: `${Math.round(fittedWidth)}px`,
                    aspectRatio: layout.orientation === "portrait" ? "210 / 297" : "297 / 210",
                  }}
                >
                  {bgPreviewUrl ? (
                    // biome-ignore lint/performance/noImgElement: local blob/upload preview cannot use the image optimizer
                    <img
                      src={bgPreviewUrl}
                      alt=""
                      draggable={false}
                      className="pointer-events-none absolute inset-0 h-full w-full select-none object-fill"
                    />
                  ) : borderPreviewUrl ? null : (
                    <>
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(4,120,87,0.10),transparent_50%),radial-gradient(circle_at_bottom_right,rgba(202,138,4,0.12),transparent_50%)]"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-[3.2%] border-[3px] border-emerald-700/55"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-[4.9%] border border-slate-300"
                      />
                    </>
                  )}

                  {borderPreviewUrl && (
                    // biome-ignore lint/performance/noImgElement: local blob/upload preview cannot use the image optimizer
                    <img
                      src={borderPreviewUrl}
                      alt=""
                      draggable={false}
                      className="pointer-events-none absolute inset-0 z-[1] h-full w-full select-none object-fill"
                    />
                  )}

                  {layout.fields.length === 0 && (
                    <div className="pointer-events-none absolute inset-0 z-[2] flex items-center justify-center p-6 text-center text-[11px] font-medium text-slate-400">
                      No variables placed — add placeholders from the palette.
                    </div>
                  )}

                  {layout.fields.map((field) => {
                    const meta = CERTIFICATE_VARIABLE_MAP[field.key] || {
                      label: field.key,
                      sample: field.key,
                    };
                    const selected = selectedKey === field.key;

                    if (field.key === "qr_code") {
                      const qrPx = Math.max(
                        24,
                        Math.round(((canvasSize.width || fittedWidth) * field.width) / 100),
                      );
                      return (
                        <button
                          key={field.key}
                          type="button"
                          aria-label="QR code placeholder — drag to move"
                          aria-pressed={selected}
                          title="QR Code — drag to move. Arrow keys nudge, Delete removes."
                          onPointerDown={(event) => startDrag(event, field)}
                          onKeyDown={(event) => handleFieldKeyDown(event, field)}
                          onFocus={() => setSelectedKey(field.key)}
                          className={cn(
                            "absolute aspect-square touch-none cursor-grab rounded-sm border bg-white p-0 outline-none transition-shadow select-none active:cursor-grabbing",
                            selected
                              ? "z-20 border-[#6a2ff0] shadow-[0_0_0_3px_rgba(106,47,240,0.22)]"
                              : "z-10 border-transparent hover:border-[#6a2ff0]/60 hover:shadow-[0_0_0_2px_rgba(106,47,240,0.15)]",
                          )}
                          style={{
                            left: `${qrLeftPercent(field)}%`,
                            top: `${field.y}%`,
                            width: `${field.width}%`,
                          }}
                        >
                          <QRCodeSVG
                            value={SAMPLE_QR_URL}
                            size={qrPx}
                            className="h-full w-full"
                          />
                        </button>
                      );
                    }

                    const font =
                      CERTIFICATE_FONT_MAP[field.fontFamily] ||
                      CERTIFICATE_FONT_MAP.Helvetica;
                    const display = field.uppercase
                      ? meta.sample.toUpperCase()
                      : meta.sample;
                    const fontPx = Math.max(5, field.fontSize * scale);
                    return (
                      <button
                        key={field.key}
                        type="button"
                        aria-label={`${meta.label} field — drag to move`}
                        aria-pressed={selected}
                        title={`${meta.label} — drag to move. Arrow keys nudge, Delete removes.`}
                        onPointerDown={(event) => startDrag(event, field)}
                        onKeyDown={(event) => handleFieldKeyDown(event, field)}
                        onFocus={() => setSelectedKey(field.key)}
                        className={cn(
                          "absolute block touch-none cursor-grab rounded-[3px] border px-0.5 py-0 leading-[1.15] outline-none select-none active:cursor-grabbing",
                          selected
                            ? "z-20 border-[#6a2ff0] bg-[#6a2ff0]/10 shadow-[0_0_0_3px_rgba(106,47,240,0.16)]"
                            : "z-10 border-transparent hover:border-[#6a2ff0]/50 hover:bg-[#6a2ff0]/5",
                        )}
                        style={{
                          left: `${textLeftPercent(field)}%`,
                          top: `${field.y}%`,
                          width: `${field.width}%`,
                          color: field.color,
                          fontFamily: font.css,
                          fontWeight: font.weight || 400,
                          fontStyle: font.italic ? "italic" : "normal",
                          fontSize: `${fontPx}px`,
                          textAlign: field.align,
                          overflowWrap: "break-word",
                          whiteSpace: "normal",
                        }}
                      >
                        {display}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                <span>
                  Preview shows sample data · actual PDFs use each student&apos;s
                  live details.
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedKey(null)}
                  disabled={!selectedField}
                  className="rounded-md px-2 py-1 font-medium transition-colors hover:bg-muted disabled:opacity-40"
                >
                  Deselect
                </button>
              </div>
            </section>

            {/* Right: selected field properties + variable palette */}
            <aside className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 xl:max-h-[min(74vh,760px)] xl:overflow-y-auto">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  <Palette className="size-3.5" /> Selected Field
                </div>
                {selectedField && (
                  <Badge variant="violet" className="font-mono text-[10px]">
                    {selectedField.key}
                  </Badge>
                )}
              </div>

              {selectedField && selectedMeta ? (
                <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <StudioIconTile
                        icon={selectedField.key === "qr_code" ? QrCode : Type}
                        tone="violet"
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="truncate text-[13px] font-semibold">
                          {selectedMeta.label}
                        </div>
                        <div className="truncate font-mono text-[10px] text-muted-foreground">
                          {selectedField.key}
                        </div>
                      </div>
                    </div>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="size-7 text-red-500 hover:bg-red-500/10 hover:text-red-600"
                      title="Remove field"
                      onClick={() => removeField(selectedField.key)}
                    >
                      <Trash2 className="size-3.5" />
                      <span className="sr-only">Remove field</span>
                    </Button>
                  </div>

                  {selectedField.key === "qr_code" ? (
                    <p className="rounded-lg border border-border bg-muted/30 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
                      Encodes the public verification URL.{" "}
                      <strong className="text-foreground">X</strong> is the
                      horizontal center, <strong className="text-foreground">Y</strong>{" "}
                      is the top edge, and{" "}
                      <strong className="text-foreground">Size</strong> is a
                      percentage of the page width.
                    </p>
                  ) : (
                    <p className="rounded-lg border border-border bg-muted/30 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
                      Sample:{" "}
                      <span className="font-medium text-foreground">
                        {selectedMeta.sample}
                      </span>
                    </p>
                  )}

                  <div className="grid grid-cols-3 items-end gap-2">
                    <div className="flex min-w-0 flex-col gap-1">
                      <Label
                        htmlFor={`${baseId}-field-x`}
                        className="whitespace-nowrap text-[11px]"
                      >
                        X (%)
                      </Label>
                      <Input
                        id={`${baseId}-field-x`}
                        type="number"
                        min="0"
                        max="100"
                        step="0.1"
                        className="h-8 px-2 text-xs tabular-nums"
                        value={Math.round(selectedField.x * 10) / 10}
                        onChange={(event) =>
                          patchField(selectedField.key, {
                            x: Number(event.target.value),
                          })
                        }
                      />
                    </div>
                    <div className="flex min-w-0 flex-col gap-1">
                      <Label
                        htmlFor={`${baseId}-field-y`}
                        className="whitespace-nowrap text-[11px]"
                      >
                        Y (%)
                      </Label>
                      <Input
                        id={`${baseId}-field-y`}
                        type="number"
                        min="0"
                        max="98"
                        step="0.1"
                        className="h-8 px-2 text-xs tabular-nums"
                        value={Math.round(selectedField.y * 10) / 10}
                        onChange={(event) =>
                          patchField(selectedField.key, {
                            y: Number(event.target.value),
                          })
                        }
                      />
                    </div>
                    <div className="flex min-w-0 flex-col gap-1">
                      <Label
                        htmlFor={`${baseId}-field-width`}
                        className="whitespace-nowrap text-[11px]"
                      >
                        {selectedField.key === "qr_code" ? "Size (%)" : "Width (%)"}
                      </Label>
                      <Input
                        id={`${baseId}-field-width`}
                        type="number"
                        min="2"
                        max="100"
                        step="0.1"
                        className="h-8 px-2 text-xs tabular-nums"
                        value={Math.round(selectedField.width * 10) / 10}
                        onChange={(event) =>
                          patchField(selectedField.key, {
                            width: Number(event.target.value),
                          })
                        }
                      />
                    </div>
                  </div>

                  {selectedField.key !== "qr_code" && (
                    <>
                      <div className="flex flex-col gap-1.5">
                        <span className="text-[12px] font-medium">Font Family</span>
                        <Select
                          value={selectedField.fontFamily}
                          onValueChange={(value) =>
                            patchField(selectedField.key, { fontFamily: value })
                          }
                        >
                          <SelectTrigger className="h-9 w-full text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {CERTIFICATE_FONTS.map((font) => (
                              <SelectItem key={font.value} value={font.value}>
                                {font.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="grid grid-cols-[minmax(0,1fr)_78px] items-end gap-2">
                        <div className="flex min-w-0 flex-col gap-1.5">
                          <Label
                            htmlFor={`${baseId}-field-size`}
                            className="text-[12px]"
                          >
                            Font Size (pt)
                          </Label>
                          <input
                            id={`${baseId}-field-size`}
                            type="range"
                            min="4"
                            max="96"
                            step="1"
                            value={Math.min(96, Math.round(selectedField.fontSize))}
                            onChange={(event) =>
                              patchField(selectedField.key, {
                                fontSize: Number(event.target.value),
                              })
                            }
                            className="h-9 w-full accent-[#6a2ff0]"
                          />
                        </div>
                        <Input
                          type="number"
                          min="4"
                          max="200"
                          step="1"
                          aria-label="Font size in points"
                          className="h-9 px-2 text-xs tabular-nums"
                          value={Math.round(selectedField.fontSize)}
                          onChange={(event) =>
                            patchField(selectedField.key, {
                              fontSize: Number(event.target.value),
                            })
                          }
                        />
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <span className="text-[12px] font-medium">Text Color</span>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            aria-label="Text color picker"
                            value={selectedField.color}
                            onChange={(event) =>
                              patchField(selectedField.key, {
                                color: event.target.value,
                              })
                            }
                            className="h-9 w-10 shrink-0 cursor-pointer rounded-lg border border-border bg-transparent p-1"
                          />
                          <div className="flex flex-wrap items-center gap-1.5">
                            {SWATCHES.map((swatch) => (
                              <button
                                key={swatch}
                                type="button"
                                aria-label={`Set color ${swatch}`}
                                onClick={() =>
                                  patchField(selectedField.key, { color: swatch })
                                }
                                className={cn(
                                  "size-5 rounded-full border border-border ring-offset-2 ring-offset-card transition-transform hover:scale-110",
                                  selectedField.color.toLowerCase() === swatch &&
                                    "ring-2 ring-[#6a2ff0]",
                                )}
                                style={{ backgroundColor: swatch }}
                              />
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 items-end gap-2">
                        <div className="flex flex-col gap-1.5">
                          <span className="text-[12px] font-medium">Alignment</span>
                          <div className="grid grid-cols-3 gap-1 rounded-xl border border-border bg-muted/30 p-1">
                            {ALIGNMENTS.map(({ value, label, Icon }) => (
                              <button
                                key={value}
                                type="button"
                                title={label}
                                aria-label={label}
                                aria-pressed={selectedField.align === value}
                                onClick={() =>
                                  patchField(selectedField.key, { align: value })
                                }
                                className={cn(
                                  "flex h-7 items-center justify-center rounded-lg transition-colors",
                                  selectedField.align === value
                                    ? "bg-[#6a2ff0] text-white shadow-sm"
                                    : "text-muted-foreground hover:bg-card hover:text-foreground",
                                )}
                              >
                                <Icon className="size-3.5" />
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="flex h-9 items-center gap-2 rounded-xl border border-border bg-muted/30 px-3">
                          <Checkbox
                            id={uppercaseId}
                            checked={selectedField.uppercase}
                            onCheckedChange={(checked) =>
                              patchField(selectedField.key, {
                                uppercase: Boolean(checked),
                              })
                            }
                          />
                          <Label
                            htmlFor={uppercaseId}
                            className="cursor-pointer text-[12px] font-medium"
                          >
                            Uppercase
                          </Label>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-border bg-muted/25 px-4 py-5 text-center">
                  <p className="text-[12px] font-medium">No field selected</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Select a placeholder on the sheet or add one from the
                    palette below.
                  </p>
                </div>
              )}

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  <Plus className="size-3.5" /> Variable Palette
                </div>
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  {layout.fields.length} / {CERTIFICATE_VARIABLES.length} placed
                </span>
              </div>

              {VARIABLE_GROUPS.map((group) => (
                <div key={group.name} className="flex flex-col gap-1.5">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {group.name}
                  </div>
                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 xl:grid-cols-1">
                    {group.items.map((variable) => {
                      const added = layout.fields.some(
                        (field) => field.key === variable.key,
                      );
                      return (
                        <button
                          key={variable.key}
                          type="button"
                          onClick={() => {
                            if (added) setSelectedKey(variable.key);
                            else addField(variable.key);
                          }}
                          className={cn(
                            "flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-[12px] transition-all duration-200",
                            added
                              ? "border-[#6a2ff0]/35 bg-[#6a2ff0]/8 text-[#6a2ff0] dark:text-[#c3a6ff]"
                              : "border-border bg-card hover:border-[#6a2ff0]/40 hover:bg-muted/50",
                          )}
                        >
                          <span className="min-w-0">
                            <span className="flex items-center gap-1.5 font-medium">
                              {variable.key === "qr_code" ? (
                                <QrCode className="size-3.5 shrink-0" />
                              ) : (
                                <Type className="size-3.5 shrink-0" />
                              )}
                              <span className="truncate">{variable.label}</span>
                            </span>
                            {!added && (
                              <span className="mt-0.5 block truncate font-mono text-[10px] text-muted-foreground">
                                {variable.key}
                              </span>
                            )}
                          </span>
                          {added ? (
                            <Check className="size-3.5 shrink-0" />
                          ) : (
                            <Plus className="size-3.5 shrink-0 text-muted-foreground" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </aside>
          </div>

          {error && (
            <div className="rounded-xl border border-red-500/25 bg-red-500/[0.06] px-4 py-2.5 text-[12px] font-medium text-red-700 dark:text-red-400">
              {error}
            </div>
          )}
        </form>
    </div>
  );
}
