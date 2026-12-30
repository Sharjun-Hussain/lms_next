import css from "@/components/design/lms-motion.module.css";
import { cn } from "@/lib/utils";

/**
 * Unified Page Header matching UserWorkspaceMenu's CoDesk typography,
 * rounded-xl icon tile, stagger entrance, and spacing rhythm.
 */
export function PageHeader({
  title,
  subtitle,
  icon: Icon,
  badge,
  iconColor = "text-[#6a2ff0] dark:text-[#c3a6ff]",
  iconBg = "bg-[#6a2ff0]/10 dark:bg-[#a47bff]/15 border-[#6a2ff0]/15 dark:border-[#a47bff]/20",
  actions,
  className,
}) {
  return (
    <div
      style={{ "--i": 0 }}
      className={cn(
        css.in,
        css.trigger,
        "flex flex-wrap items-center gap-3.5 pb-1",
        className,
      )}
    >
      {Icon && (
        <div
          className={cn(
            css.iconTile,
            "flex size-10 shrink-0 items-center justify-center rounded-xl border",
            iconBg,
            iconColor,
          )}
        >
          <Icon className="size-[19px]" strokeWidth={1.85} aria-hidden="true" />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-semibold leading-7 tracking-tight text-foreground">
            {title}
          </h1>
          {badge}
        </div>
        {subtitle && (
          <p className="mt-0.5 text-[13px] leading-5 text-muted-foreground">
            {subtitle}
          </p>
        )}
      </div>
      {actions && (
        <div className="ml-auto flex shrink-0 flex-wrap items-center gap-2">
          {actions}
        </div>
      )}
    </div>
  );
}

export default PageHeader;
