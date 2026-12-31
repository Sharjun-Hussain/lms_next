import { Suspense } from "react";
import { DashboardLayoutSkeleton } from "../skeletons/dashboard/dashboard-skeleton";
import SystemShell from "./system-shell";

export const metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

// Server shell: keeps this segment static/streamable. Auth redirects still
// happen in middleware/proxy + SessionGuard; the interactive sidebar,
// guards, and tracking live in the client island below.
export default function AppLayout({ children }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background">
          <DashboardLayoutSkeleton />
        </div>
      }
    >
      <SystemShell>{children}</SystemShell>
    </Suspense>
  );
}
