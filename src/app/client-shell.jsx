"use client";

import { AlertTriangle, CheckCircle2, Info, Loader2, XCircle } from "lucide-react";
import { Toaster } from "sonner";
import { ConfirmProvider } from "@/components/common/ConfirmDialogProvider";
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
          <ConfirmProvider>
            {children}
          </ConfirmProvider>
          <Toaster
            position="bottom-right"
            offset={24}
            visibleToasts={4}
            duration={3600}
            gap={10}
            closeButton
            icons={{
              success: <CheckCircle2 className="size-4" strokeWidth={2.2} />,
              error: <XCircle className="size-4" strokeWidth={2.2} />,
              warning: <AlertTriangle className="size-4" strokeWidth={2.2} />,
              info: <Info className="size-4" strokeWidth={2.2} />,
              loading: <Loader2 className="size-4 animate-spin" strokeWidth={2.2} />,
            }}
          />
        </Providers>
      </ErrorBoundary>
    </>
  );
}
