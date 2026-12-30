"use client";

import { signOut } from "next-auth/react";
import { SWRConfig } from "swr";

const PUBLIC_PATHS = [
  "/login",
  "/forgot-password",
  "/reset-password",
  "/privacy-policy",
  "/terms-and-conditions",
];

const fetcher = async (url, options = {}) => {
  const headers = {
    "Content-Type": "application/json",
    ...options.headers,
  };
  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    options.timeout || 15000,
  );
  let res;
  try {
    res = await fetch(url, {
      ...options,
      headers,
      signal: options.signal || controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }

  if (!res.ok) {
    if (res.status === 401) {
      const path =
        typeof window !== "undefined" ? window.location.pathname : "";
      if (!PUBLIC_PATHS.some((p) => path.startsWith(p))) {
        const returnUrl = window.location.pathname + window.location.search;
        signOut({
          callbackUrl: `/login?redirect=${encodeURIComponent(returnUrl)}`,
        });
      }
    }
    const error = new Error("An error occurred while fetching the data.");
    error.info = await res.json().catch(() => null);
    error.status = res.status;
    throw error;
  }

  return res.json();
};

export function SWRProvider({ children }) {
  return (
    <SWRConfig
      value={{
        fetcher,
        revalidateOnFocus: false,
        revalidateOnReconnect: true,
        refreshInterval: 0,
        errorRetryCount: 3,
        dedupingInterval: 10000,
        focusThrottleInterval: 30000,
        keepPreviousData: true,
        shouldRetryOnError: (err) =>
          err?.status === undefined ||
          (err?.status >= 500 && err?.status < 600),
      }}
    >
      {children}
    </SWRConfig>
  );
}
