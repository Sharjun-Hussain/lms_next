"use client";

import { signOut } from "next-auth/react";
import { useBroadcast } from "@/hooks/useBroadcast";

// Isolated so Providers tree doesn't re-render on broadcast changes.
export default function AuthBroadcastListener() {
  useBroadcast("erp_auth", (data) => {
    if (data?.type === "LOGOUT") {
      const currentPath =
        typeof window !== "undefined" ? window.location.pathname : "/login";
      signOut({
        callbackUrl: `/login?redirect=${encodeURIComponent(currentPath)}`,
      });
    }
  });
  return null;
}
