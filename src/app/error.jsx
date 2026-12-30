"use client";

import { AlertTriangle } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

// Global error boundary: catches any segment without its own error.js
// so one failing fetch can't white-screen the whole app.
export default function GlobalError({ error, reset }) {
  useEffect(() => {
    console.error("[RouteError:global]", error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 p-8 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/10 text-red-600">
        <AlertTriangle className="h-7 w-7" />
      </div>
      <div>
        <h2 className="text-lg font-bold">Something went wrong</h2>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">
          {error?.message || "This section failed to load. Your data is safe."}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <Button onClick={() => reset()}>Try again</Button>
        <Button variant="outline" onClick={() => { window.location.href = "/"; }}>
          Go to dashboard
        </Button>
      </div>
    </div>
  );
}
