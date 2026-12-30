"use client";

import { useId } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

/**
 * Polished CoDesk form field with leading icon badge, helper hint,
 * error state, and smooth violet focus transition.
 */
export function StudioField({
  label,
  required,
  hint,
  error,
  icon: Icon,
  className,
  children,
}) {
  const autoId = useId();
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {label && (
        <div className="flex items-center justify-between gap-2">
          <Label
            htmlFor={autoId}
            className="text-[13px] font-medium text-foreground/90"
          >
            {label}
            {required && <span className="ml-0.5 text-[#ef2fb8]">*</span>}
          </Label>
          {hint && (
            <span className="text-[11px] text-muted-foreground">{hint}</span>
          )}
        </div>
      )}
      {children ? (
        children
      ) : (
        <div className="relative flex items-center">
          {Icon && (
            <Icon
              className="pointer-events-none absolute left-3 size-4 text-muted-foreground"
              aria-hidden="true"
            />
          )}
          <Input id={autoId} className={Icon ? "pl-9" : ""} />
        </div>
      )}
      {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
}

/** Icon-prefixed input matching the StudioField rhythm. */
export function StudioIconInput({ icon: Icon, className, wrapperClassName, ...props }) {
  return (
    <div className={cn("group relative flex items-center", wrapperClassName)}>
      {Icon && (
        <Icon
          className="pointer-events-none absolute left-3.5 size-4 text-muted-foreground transition-colors duration-200 group-focus-within:text-[#6a2ff0] dark:group-focus-within:text-[#c3a6ff]"
          aria-hidden="true"
        />
      )}
      <Input className={cn(Icon && "pl-10", className)} {...props} />
    </div>
  );
}

