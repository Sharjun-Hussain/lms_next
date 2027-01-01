"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { Suspense, useEffect, useTransition } from "react";
import { CustomSidebar } from "@/components/custom-sidebar";
import { SystemBreadcrumb } from "@/components/general/breadcrumb/Breadcrumb";
import { useNavigationStore } from "@/store/useNavigationStore";
import { DashboardLayoutSkeleton } from "../skeletons/dashboard/dashboard-skeleton";

// Isolated so useSearchParams has its own Suspense boundary (required by
// Next App Router) and tracking runs in a transition (React 19) without
// blocking the shell render.
function NavigationTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { status } = useSession();
  const track = useNavigationStore((s) => s.track);
  const [, startTransition] = useTransition();

  useEffect(() => {
    if (status !== "authenticated") return;
    const fullPath = searchParams.toString()
      ? `${pathname}?${searchParams.toString()}`
      : pathname;
    startTransition(() => {
      track(fullPath);
    });
  }, [pathname, searchParams, status, track]);

  return null;
}

function ShellContent({ children }) {
  const { status } = useSession();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push(`/login?redirect=${encodeURIComponent(pathname)}`);
    }
  }, [status, router, pathname]);

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <DashboardLayoutSkeleton />
      </div>
    );
  }

  if (status === "unauthenticated") return null;

  // Standard Dashboard Screens
  return (
    <div className="flex h-screen w-full bg-background text-foreground font-sans selection:bg-[#6a2ff0] selection:text-white transition-colors duration-500 overflow-hidden">
      <Suspense fallback={null}>
        <CustomSidebar />
      </Suspense>
      <div className="flex-1 flex flex-col min-w-0 relative">
        <SystemBreadcrumb />
        <main className="flex-1 overflow-y-auto scroll-smooth thin-scrollbar">
          <div
            key={pathname}
            className="mx-auto w-full max-w-[1600px] px-3 py-4 sm:px-5 animate-page-enter"
          >
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

export default function SystemShell({ children }) {
  return (
    <>
      <Suspense fallback={null}>
        <NavigationTracker />
      </Suspense>
      <ShellContent>{children}</ShellContent>
    </>
  );
}
