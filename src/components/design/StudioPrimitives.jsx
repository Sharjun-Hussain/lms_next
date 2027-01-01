"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";
import css from "./lms-motion.module.css";

/** Semantic tinted icon tile matching UserWorkspaceMenu's size-9 rounded-xl rhythm. */
const TONES = {
  violet:
    "bg-[#6a2ff0]/10 text-[#6a2ff0] dark:bg-[#a47bff]/15 dark:text-[#c3a6ff]",
  pink: "bg-[#ef2fb8]/10 text-[#c91c97] dark:bg-[#ef2fb8]/15 dark:text-[#ff7ad9]",
  orange:
    "bg-[#ff8a1a]/12 text-[#d66600] dark:bg-[#ff8a1a]/15 dark:text-[#ffb15c]",
  emerald:
    "bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300",
  blue: "bg-blue-500/10 text-blue-700 dark:bg-blue-400/15 dark:text-blue-300",
  red: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300",
  slate: "bg-muted text-foreground/75",
};

export function StudioIconTile({
  icon: Icon,
  tone = "violet",
  size = "md",
  className,
}) {
  return (
    <span
      className={cn(
        css.iconTile,
        "flex shrink-0 items-center justify-center rounded-2xl",
        size === "xl"
          ? "size-12"
          : size === "lg"
            ? "size-11"
            : size === "sm"
              ? "size-9"
              : "size-10",
        TONES[tone] || TONES.violet,
        className,
      )}
    >
      <Icon
        className={
          size === "xl"
            ? "size-6"
            : size === "lg"
              ? "size-[22px]"
              : size === "sm"
                ? "size-[18px]"
                : "size-5"
        }
        strokeWidth={1.9}
        aria-hidden="true"
      />
    </span>
  );
}

/**
 * CoDesk-style hero card banner with animated 3-slat sweep and 4px tri-stripe.
 * Directly extracted from UserWorkspaceMenu.jsx header.
 */
export function StudioHeroBanner({
  eyebrow,
  title,
  subtitle,
  meta,
  icon: Icon,
  actions,
  className,
  children,
}) {
  return (
    <div
      className={cn(
        css.in,
        "overflow-hidden rounded-2xl border border-border",
        className,
      )}
      style={{ "--i": 0 }}
    >
      <div className={css.hero}>
        {["#6a2ff0", "#ef2fb8", "#ff8a1a"].map((color, i) => (
          <span
            key={color}
            aria-hidden="true"
            className={css.slat}
            style={{ "--slat": color, "--i": i }}
          />
        ))}
        <div className="relative flex flex-wrap items-center gap-4 p-6 sm:p-7">
          {Icon && (
            <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-white ring-1 ring-white/20 backdrop-blur-sm">
              <Icon className="size-7" strokeWidth={1.8} aria-hidden="true" />
            </span>
          )}
          <div className="min-w-0 flex-1 text-white">
            {eyebrow && (
              <p className="text-[12.5px] font-bold uppercase tracking-wider text-[#ffd640]">
                {eyebrow}
              </p>
            )}
            <h1 className="truncate text-2xl font-bold leading-tight tracking-[-0.03em] sm:text-[28px]">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-1 text-[15px] leading-6 text-[#cbc6df]">
                {subtitle}
              </p>
            )}
            {meta && (
              <p className="mt-1 text-[14px] font-semibold leading-5 text-[#ffd640]">
                {meta}
              </p>
            )}
          </div>
          {actions && (
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {actions}
            </div>
          )}
        </div>
        {children}
      </div>
      <div className={css.triLine} />
    </div>
  );
}

/** Staggered KPI tile using CoDesk Plus Jakarta Sans scale, tabular-nums, and container-aware sizing. */
export function StudioKpiCard({
  index = 1,
  label,
  value,
  sub,
  icon,
  tone = "violet",
  href,
}) {
  const inner = (
    <div
      style={{ "--i": index }}
      className={cn(
        css.in,
        css.card,
        href && css.interactive,
        "@container flex h-full flex-col justify-between gap-4 rounded-3xl border border-border/90 bg-card p-5 shadow-[0_1px_2px_rgba(19,12,46,0.04)] @sm:p-6",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="text-[14px] font-semibold leading-5 tracking-[-0.01em] text-muted-foreground @sm:text-[16px] @sm:leading-6">
          {label}
        </span>
        {icon && (
          <StudioIconTile
            icon={icon}
            tone={tone}
            size="md"
            className="@sm:size-12"
          />
        )}
      </div>
      <div className="flex flex-col gap-1.5">
        <div className="text-[30px] font-bold leading-none tracking-[-0.04em] text-foreground tabular-nums @sm:text-[40px]">
          {value}
        </div>
        {sub && (
          <span className="text-[13px] font-medium leading-5 text-muted-foreground @sm:text-[14.5px]">
            {sub}
          </span>
        )}
      </div>
    </div>
  );

  return href ? (
    <Link
      href={href}
      className="block h-full rounded-3xl outline-none focus-visible:ring-3 focus-visible:ring-[#6a2ff0]/40"
    >
      {inner}
    </Link>
  ) : (
    inner
  );
}

/** Staggered rounded-2xl section card with consistent p-5 spacing. */
export function StudioSection({
  index = 2,
  title,
  description,
  icon,
  tone = "violet",
  actions,
  className,
  bodyClassName,
  noPadding = false,
  children,
}) {
  return (
    <section
      style={{ "--i": index }}
      className={cn(
        css.in,
        css.card,
        "overflow-hidden rounded-2xl border border-border bg-card",
        className,
      )}
    >
      {(title || actions) && (
        <div className="flex flex-wrap items-center gap-3.5 border-b border-border px-6 py-4">
          {icon && <StudioIconTile icon={icon} tone={tone} size="md" />}
          <div className="min-w-0 flex-1">
            {title && (
              <h2 className="text-[18px] font-bold leading-6 tracking-[-0.02em] text-foreground">
                {title}
              </h2>
            )}
            {description && (
              <p className="mt-0.5 text-[14px] leading-5 text-muted-foreground">
                {description}
              </p>
            )}
          </div>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className={cn(noPadding ? "" : "p-6", bodyClassName)}>{children}</div>
    </section>
  );
}

export { css as studioMotion };

