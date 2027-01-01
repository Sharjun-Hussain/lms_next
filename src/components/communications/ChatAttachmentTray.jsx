"use client";

import {
  Download,
  FileText,
  Film,
  Image as ImageIcon,
  Loader2,
  Mic,
  Plus,
  Sparkles,
  X,
} from "lucide-react";
import { useEffect, useRef } from "react";
import { studioMotion } from "@/components/design/StudioPrimitives";
import { cn } from "@/lib/utils";

export function formatBytes(bytes) {
  const n = Number(bytes || 0);
  if (!n || Number.isNaN(n)) return "";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Animated WhatsApp-style "+" attachment button with staggered upward popup tray.
 */
export function AttachmentMenu({
  open,
  onToggle,
  onClose,
  disabled,
  uploading,
  onPickFile,
  hasTemplates = false,
  onOpenTemplates,
}) {
  const rootRef = useRef(null);
  const mediaInputRef = useRef(null);
  const docInputRef = useRef(null);
  const audioInputRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) onClose();
    };
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) {
      onClose();
      onPickFile(file);
    }
  };

  const items = [
    {
      key: "media",
      label: "Photos & Videos",
      sub: "JPG, PNG, WEBP, MP4",
      icon: ImageIcon,
      bg: "bg-gradient-to-br from-[#a45bff] to-[#ef2fb8]",
      action: () => mediaInputRef.current?.click(),
    },
    {
      key: "doc",
      label: "Document",
      sub: "PDF, DOC, XLS, PPT",
      icon: FileText,
      bg: "bg-gradient-to-br from-[#3b82f6] to-[#6366f1]",
      action: () => docInputRef.current?.click(),
    },
    {
      key: "audio",
      label: "Audio",
      sub: "MP3, OGG, M4A, WAV",
      icon: Mic,
      bg: "bg-gradient-to-br from-[#ff8a1a] to-[#f97316]",
      action: () => audioInputRef.current?.click(),
    },
    ...(hasTemplates && onOpenTemplates
      ? [
          {
            key: "template",
            label: "Quick Template",
            sub: "Insert saved reply",
            icon: Sparkles,
            bg: "bg-gradient-to-br from-emerald-500 to-teal-500",
            action: () => {
              onClose();
              onOpenTemplates();
            },
          },
        ]
      : []),
  ];

  return (
    <div ref={rootRef} className="relative shrink-0">
      <input
        ref={mediaInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
        className="hidden"
        onChange={handleFile}
      />
      <input
        ref={docInputRef}
        type="file"
        accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.ppt,.pptx,application/pdf"
        className="hidden"
        onChange={handleFile}
      />
      <input
        ref={audioInputRef}
        type="file"
        accept="audio/mpeg,audio/ogg,audio/opus,audio/mp4,audio/wav,audio/aac"
        className="hidden"
        onChange={handleFile}
      />

      {open && (
        <div
          className={cn(
            studioMotion.attachTray,
            "absolute bottom-12 left-0 z-30 w-56 rounded-2xl border border-border bg-card/95 p-1.5 shadow-xl backdrop-blur-md",
          )}
        >
          {items.map((item, idx) => {
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                style={{ "--i": idx }}
                onClick={item.action}
                className={cn(
                  studioMotion.attachItem,
                  "flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-muted/80 cursor-pointer",
                )}
              >
                <span
                  className={cn(
                    "flex size-9 shrink-0 items-center justify-center rounded-xl text-white shadow-sm",
                    item.bg,
                  )}
                >
                  <Icon className="size-4" strokeWidth={2} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[12.5px] font-semibold leading-tight text-foreground">
                    {item.label}
                  </span>
                  <span className="block truncate text-[10.5px] text-muted-foreground">
                    {item.sub}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}

      <button
        type="button"
        disabled={disabled || uploading}
        onClick={onToggle}
        aria-label="Attach file"
        title="Attach photo, video, audio, or document"
        className={cn(
          "flex size-10 items-center justify-center rounded-xl border border-border bg-muted/40 text-muted-foreground transition-all hover:border-[#6a2ff0]/50 hover:bg-[#6a2ff0]/10 hover:text-[#6a2ff0] disabled:opacity-50 cursor-pointer",
          open && "border-[#6a2ff0] bg-[#6a2ff0] text-white hover:bg-[#5a22db] hover:text-white",
        )}
      >
        {uploading ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <Plus
            className={cn(
              "size-5 transition-transform duration-200",
              open && "rotate-45",
            )}
          />
        )}
      </button>
    </div>
  );
}

/** Animated preview strip rendered directly above the composer when an attachment is staged. */
export function AttachmentPreviewBar({ attachment, uploading, onRemove }) {
  if (!attachment && !uploading) return null;

  return (
    <div
      className={cn(
        studioMotion.attachPreview,
        "flex items-center gap-3 rounded-xl border border-[#6a2ff0]/30 bg-[#6a2ff0]/[0.06] px-3 py-2",
      )}
    >
      {uploading ? (
        <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-[#6a2ff0]/15 text-[#6a2ff0]">
          <Loader2 className="size-5 animate-spin" />
        </div>
      ) : attachment.media_kind === "image" && attachment.previewUrl ? (
        <img
          src={attachment.previewUrl}
          alt={attachment.file_name || "Attachment preview"}
          className="size-11 shrink-0 rounded-lg border border-border object-cover"
        />
      ) : (
        <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-[#6a2ff0]/15 text-[#6a2ff0]">
          {attachment.media_kind === "video" ? (
            <Film className="size-5" />
          ) : attachment.media_kind === "audio" ? (
            <Mic className="size-5" />
          ) : (
            <FileText className="size-5" />
          )}
        </div>
      )}

      <div className="min-w-0 flex-1">
        <div className="truncate text-[12.5px] font-semibold text-foreground">
          {uploading ? "Uploading attachment..." : attachment.file_name}
        </div>
        <div className="text-[11px] text-muted-foreground tabular-nums">
          {uploading
            ? "Preparing file for WhatsApp"
            : `${(attachment.media_kind || "file").toUpperCase()}${attachment.file_size ? ` · ${formatBytes(attachment.file_size)}` : ""} · Ready to send`}
        </div>
      </div>

      {!uploading && (
        <button
          type="button"
          onClick={onRemove}
          aria-label="Remove attachment"
          className="flex size-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-background hover:text-red-500 cursor-pointer"
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  );
}

/** Inline message media renderer (image preview, video, audio, or downloadable document card). */
export function MessageMediaView({ msg, apiOrigin, isOut, onOpenImage }) {
  if (!msg?.media_url || msg.message_type === "call") return null;

  const src = msg.media_url.startsWith("http")
    ? msg.media_url
    : `${apiOrigin}${msg.media_url}`;
  const mime = String(msg.media_type || "").toLowerCase();
  const payload = msg.payload || {};
  const kind =
    payload.media_kind ||
    (mime.startsWith("image/")
      ? "image"
      : mime.startsWith("video/")
        ? "video"
        : mime.startsWith("audio/")
          ? "audio"
          : /\.(png|jpe?g|webp|gif|avif)$/i.test(msg.media_url)
            ? "image"
            : /\.(mp4|webm|mov)$/i.test(msg.media_url)
              ? "video"
              : /\.(mp3|ogg|opus|m4a|wav|aac)$/i.test(msg.media_url)
                ? "audio"
                : "document");
  const fileName = payload.file_name || msg.media_url.split("/").pop() || "Attachment";
  const fileSize = payload.file_size ? formatBytes(payload.file_size) : "";

  if (kind === "image") {
    return (
      <button
        type="button"
        onClick={() => onOpenImage?.(src, fileName)}
        className="group/img relative mb-1.5 block overflow-hidden rounded-xl border border-black/10 cursor-zoom-in"
      >
        <img
          src={src}
          alt={fileName}
          className="max-h-64 w-full max-w-[280px] object-cover transition-transform duration-300 group-hover/img:scale-[1.03]"
        />
      </button>
    );
  }

  if (kind === "video") {
    return (
      <video
        controls
        preload="metadata"
        src={src}
        className="mb-1.5 max-h-64 w-full max-w-[290px] rounded-xl border border-black/10 bg-black"
      >
        <track kind="captions" />
      </video>
    );
  }

  if (kind === "audio") {
    return (
      <audio
        controls
        preload="none"
        src={src}
        className="mb-1.5 h-9 w-64 max-w-full"
      >
        <track kind="captions" />
      </audio>
    );
  }

  return (
    <a
      href={src}
      target="_blank"
      rel="noopener noreferrer"
      download={fileName}
      className={cn(
        "mb-1.5 flex items-center gap-2.5 rounded-xl border px-3 py-2 transition-colors",
        isOut
          ? "border-white/20 bg-white/15 text-white hover:bg-white/25"
          : "border-border bg-muted/60 text-foreground hover:bg-muted",
      )}
    >
      <span
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-lg",
          isOut ? "bg-white/20 text-white" : "bg-[#6a2ff0]/15 text-[#6a2ff0]",
        )}
      >
        <FileText className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[12px] font-semibold">{fileName}</span>
        {fileSize && (
          <span
            className={cn(
              "block text-[10px] tabular-nums",
              isOut ? "text-white/75" : "text-muted-foreground",
            )}
          >
            {fileSize}
          </span>
        )}
      </span>
      <Download className="size-4 shrink-0 opacity-80" />
    </a>
  );
}

/** Fullscreen animated lightbox for clicking chat images. */
export function ImageLightbox({ image, onClose }) {
  useEffect(() => {
    if (!image) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [image, onClose]);

  if (!image) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
      onKeyDown={(e) => e.key === "Escape" && onClose()}
      role="dialog"
      aria-modal="true"
    >
      <div
        role="document"
        className="relative max-h-[90vh] max-w-[92vw] animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <div className="mb-2 flex items-center justify-end gap-2">
          <a
            href={image.src}
            download={image.name || "image"}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/15 px-3.5 text-xs font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/25"
          >
            <Download className="size-3.5" />
            Download
          </a>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close image preview"
            className="flex size-9 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm transition-colors hover:bg-white/25 cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>
        <img
          src={image.src}
          alt={image.name || "Chat image"}
          className="max-h-[82vh] max-w-[90vw] rounded-2xl border border-white/10 object-contain shadow-2xl"
        />
      </div>
    </div>
  );
}
