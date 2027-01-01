"use client";

import { Mail, MessageCircle, MessageSquare } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

const AVATAR_GRADIENTS = [
  "from-emerald-500 to-teal-600",
  "from-[#6a2ff0] to-[#a45bff]",
  "from-sky-500 to-blue-600",
  "from-[#ef2fb8] to-rose-500",
  "from-amber-500 to-orange-500",
  "from-indigo-500 to-violet-600",
  "from-cyan-500 to-emerald-500",
];

const CHANNEL_BADGE = {
  whatsapp: { bg: "bg-emerald-500", icon: MessageCircle, title: "WhatsApp" },
  telegram: { bg: "bg-sky-500", icon: MessageSquare, title: "Telegram" },
  email: { bg: "bg-orange-500", icon: Mail, title: "Email" },
  meta: { bg: "bg-[#ef2fb8]", icon: MessageCircle, title: "Meta" },
};

function getInitials(label) {
  const clean = String(label || "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .trim();
  if (!clean) return "?";
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return parts[0].slice(0, 2).toUpperCase();
}

function getGradientIndex(seed) {
  const str = String(seed || "");
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) % 997;
  }
  return Math.abs(hash) % AVATAR_GRADIENTS.length;
}

/**
 * WhatsApp-style circular contact avatar with optional photo fallback to
 * deterministic gradient initials + tiny bottom-right channel badge.
 */
export function ContactAvatar({
  name,
  contact,
  channel = "whatsapp",
  avatarUrl = null,
  size = "md",
  showChannelDot = true,
  className,
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const label = name || contact || "?";
  const initials = getInitials(label);
  const grad = AVATAR_GRADIENTS[getGradientIndex(contact || label)];
  const ch = CHANNEL_BADGE[channel] || CHANNEL_BADGE.whatsapp;
  const ChIcon = ch.icon;
  const showImg = Boolean(avatarUrl && !imgFailed);

  const sizeClass =
    size === "sm"
      ? "size-9 text-[12px]"
      : size === "lg"
        ? "size-12 text-[15px]"
        : "size-[42px] text-[13.5px]";

  const dotClass =
    size === "sm" ? "size-3.5 ring-[1.5px]" : "size-4 ring-2";

  return (
    <div className={cn("relative shrink-0 select-none", className)}>
      {showImg ? (
        // biome-ignore lint/performance/noImgElement: dynamic external/upload avatar URL with graceful error fallback
        <img
          src={avatarUrl}
          alt={label}
          onError={() => setImgFailed(true)}
          className={cn(
            sizeClass,
            "rounded-full border border-border/60 object-cover shadow-xs",
          )}
        />
      ) : (
        <div
          className={cn(
            sizeClass,
            "flex items-center justify-center rounded-full bg-gradient-to-br font-bold tracking-tight text-white shadow-xs",
            grad,
          )}
          aria-hidden="true"
        >
          {initials}
        </div>
      )}

      {showChannelDot && (
        <span
          title={ch.title}
          className={cn(
            dotClass,
            "absolute -bottom-0.5 -right-0.5 flex items-center justify-center rounded-full text-white ring-card",
            ch.bg,
          )}
        >
          <ChIcon className="size-2.5" strokeWidth={2.5} />
        </span>
      )}
    </div>
  );
}

