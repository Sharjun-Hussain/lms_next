"use client";

import { Toaster } from "sonner";
import ErrorBoundary from "@/components/common/ErrorBoundary";
import { PageLoadingBar } from "@/components/general/PageLoadingBar";
import Providers from "./providers";
import ZoomEffect from "./zoom-effect";

export default function ClientShell({ children }) {
  return (
    <>
      <ZoomEffect />
      <PageLoadingBar />
      <ErrorBoundary>
        <Providers>
          {children}
          <Toaster
            position="bottom-right"
            visibleToasts={4}
            duration={3600}
            gap={10}
            closeButton
            richColors
            toastOptions={{
              classNames: {
                toast:
                  "group !rounded-xl !border !border-border/80 !bg-card/95 !px-4 !py-3 !text-[13px] !font-medium !shadow-xl !shadow-black/15 !backdrop-blur-md dark:!bg-[#18181f]/95 dark:!border-white/10",
                title: "!text-[13px] !font-semibold !leading-snug",
                description: "!text-[12px] !text-muted-foreground !leading-snug",
                closeButton:
                  "!border-border/60 !bg-background !text-muted-foreground hover:!text-foreground",
                success:
                  "!border-emerald-500/30 !text-emerald-700 dark:!text-emerald-300",
                error: "!border-red-500/30 !text-red-700 dark:!text-red-300",
                warning:
                  "!border-amber-500/30 !text-amber-700 dark:!text-amber-300",
                info: "!border-[#6a2ff0]/30 !text-[#6a2ff0] dark:!text-[#c3a6ff]",
              },
            }}
          />
        </Providers>
      </ErrorBoundary>
    </>
  );
}
