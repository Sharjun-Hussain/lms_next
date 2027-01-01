import { cn } from "@/lib/utils";

function Input({ className, type, onWheel, ...props }) {
  const handleWheel = (e) => {
    if (type === "number") {
      e.currentTarget.blur();
    }
    if (onWheel) onWheel(e);
  };

  return (
    <input
      type={type}
      data-slot="input"
      onWheel={handleWheel}
      className={cn(
        "file:text-foreground placeholder:text-muted-foreground/80 selection:bg-[#6a2ff0]/20 selection:text-[#130c2e] dark:selection:bg-[#7c4dff]/55 dark:selection:text-white",
        "h-10 w-full min-w-0 rounded-xl border border-border bg-muted/25 dark:bg-[#222428] dark:border-[#383a40] text-foreground",
        "px-3.5 py-2 text-[13px] leading-5 shadow-[0_1px_2px_rgba(19,12,46,0.03)] outline-none",
        "transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
        "hover:border-[#6a2ff0]/40 hover:bg-background dark:hover:border-[#a47bff]/45",
        "focus-visible:border-[#6a2ff0] focus-visible:bg-background focus-visible:ring-[3px] focus-visible:ring-[#6a2ff0]/15",
        "dark:focus-visible:border-[#a47bff] dark:focus-visible:ring-[#a47bff]/20",
        "file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-[13px] file:font-medium",
        "disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
        "aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
