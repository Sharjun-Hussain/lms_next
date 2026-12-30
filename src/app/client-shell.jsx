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
          <Toaster position="top-right" richColors />
        </Providers>
      </ErrorBoundary>
    </>
  );
}
