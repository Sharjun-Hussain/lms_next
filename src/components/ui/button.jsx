import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
import * as React from "react";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-[13px] font-medium transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:ring-[3px] focus-visible:ring-[#6a2ff0]/25 dark:focus-visible:ring-[#a47bff]/30 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-[#6a2ff0] text-white shadow-sm shadow-[#6a2ff0]/20 hover:bg-[#5924d1] hover:shadow-md hover:shadow-[#6a2ff0]/25 hover:-translate-y-px dark:bg-[#7c4dff] dark:text-white dark:hover:bg-[#6d3cf5]",
        destructive:
          "bg-red-600 text-white dark:text-white shadow-sm hover:bg-red-700 hover:-translate-y-px focus-visible:ring-red-500/25",
        outline:
          "border border-border bg-card text-foreground shadow-[0_1px_2px_rgba(19,12,46,0.03)] hover:border-[#6a2ff0]/45 hover:bg-[#6a2ff0]/[0.04] hover:text-[#6a2ff0] dark:hover:border-[#a47bff]/50 dark:hover:bg-[#a47bff]/10 dark:hover:text-[#c3a6ff]",
        primary:
          "bg-[#6a2ff0] text-white dark:text-white hover:bg-[#5924d1] rounded-2xl shadow-md shadow-[#6a2ff0]/20 hover:shadow-lg hover:shadow-[#6a2ff0]/30 hover:-translate-y-0.5 border-none",
        secondary:
          "bg-muted text-foreground hover:bg-muted/80",
        ghost:
          "hover:bg-[#6a2ff0]/8 hover:text-[#6a2ff0] dark:hover:bg-[#a47bff]/12 dark:hover:text-[#c3a6ff]",
        link: "text-[#6a2ff0] dark:text-[#c3a6ff] underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9.5 px-4 py-2 has-[>svg]:px-3.5",
        sm: "h-8.5 rounded-xl gap-1.5 px-3 text-[13px] has-[>svg]:px-2.5",
        lg: "h-10.5 rounded-xl px-6 text-sm has-[>svg]:px-4",
        icon: "size-9 rounded-xl",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

const Button = React.forwardRef(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";

    return (
      <Comp
        ref={ref}
        data-slot="button"
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  },
);

Button.displayName = "Button";

export { Button, buttonVariants };
