"use client";

import { AlertTriangle, Trash2 } from "lucide-react";
import { createContext, useCallback, useContext, useRef, useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";

const ConfirmContext = createContext(null);

const DEFAULT_OPTIONS = {
  title: "Are you sure?",
  description: "This action cannot be undone.",
  confirmLabel: "Delete",
  cancelLabel: "Cancel",
  variant: "destructive", // destructive | warning
};

/**
 * Global clean confirmation dialog provider.
 * Usage:
 *   const confirm = useConfirm();
 *   const ok = await confirm({ title: "Delete lead?", description: "..." });
 *   if (!ok) return;
 */
export function ConfirmProvider({ children }) {
  const [open, setOpen] = useState(false);
  const [opts, setOpts] = useState(DEFAULT_OPTIONS);
  const resolverRef = useRef(null);

  const confirm = useCallback((options = {}) => {
    setOpts({ ...DEFAULT_OPTIONS, ...options });
    setOpen(true);
    return new Promise((resolve) => {
      resolverRef.current = resolve;
    });
  }, []);

  const settle = useCallback((result) => {
    setOpen(false);
    const fn = resolverRef.current;
    resolverRef.current = null;
    if (fn) fn(result);
  }, []);

  const isDanger = opts.variant !== "warning";

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <AlertDialog open={open} onOpenChange={(next) => !next && settle(false)}>
        <AlertDialogContent className="gap-5 rounded-2xl border-border bg-card p-6 sm:max-w-md shadow-2xl">
          <AlertDialogHeader className="text-left">
            <div className="flex items-start gap-3.5">
              <div
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center rounded-xl",
                  isDanger
                    ? "bg-red-500/12 text-red-600 dark:bg-red-500/15 dark:text-red-400"
                    : "bg-amber-500/15 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400",
                )}
              >
                {isDanger ? (
                  <Trash2 className="size-5" />
                ) : (
                  <AlertTriangle className="size-5" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <AlertDialogTitle className="text-[16px] font-semibold leading-snug text-foreground">
                  {opts.title}
                </AlertDialogTitle>
                <AlertDialogDescription className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
                  {opts.description}
                </AlertDialogDescription>
              </div>
            </div>
          </AlertDialogHeader>

          <AlertDialogFooter className="flex flex-row items-center justify-end gap-2">
            <AlertDialogCancel
              onClick={() => settle(false)}
              className="mt-0 cursor-pointer"
            >
              {opts.cancelLabel}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => settle(true)}
              className={cn(
                "cursor-pointer text-white dark:text-white",
                isDanger
                  ? "bg-red-600 hover:bg-red-700 focus-visible:ring-red-500/30"
                  : "bg-amber-600 hover:bg-amber-700 focus-visible:ring-amber-500/30",
              )}
            >
              {opts.confirmLabel}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const ctx = useContext(ConfirmContext);
  if (ctx) return ctx;
  return async (opts) =>
    typeof window !== "undefined"
      ? window.confirm(opts?.description || opts?.title || "Are you sure?")
      : false;
}
