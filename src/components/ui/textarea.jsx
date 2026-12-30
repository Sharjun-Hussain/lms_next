import { cn } from "@/lib/utils";

function Textarea({ className, ...props }) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "placeholder:text-muted-foreground/80 selection:bg-[#6a2ff0]/20 selection:text-foreground",
        "flex field-sizing-content min-h-20 w-full rounded-xl border border-border bg-muted/25 dark:bg-[#222428] dark:border-[#383a40] text-foreground",
        "px-3.5 py-2.5 text-[13px] leading-5 shadow-[0_1px_2px_rgba(19,12,46,0.03)] outline-none",
        "transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
        "hover:border-[#6a2ff0]/40 hover:bg-background dark:hover:border-[#a47bff]/45",
        "focus-visible:border-[#6a2ff0] focus-visible:bg-background focus-visible:ring-[3px] focus-visible:ring-[#6a2ff0]/15",
        "dark:focus-visible:border-[#a47bff] dark:focus-visible:ring-[#a47bff]/20",
        "disabled:cursor-not-allowed disabled:opacity-50",
        "aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
