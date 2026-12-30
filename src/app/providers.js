"use client";
import { SessionProvider } from "next-auth/react";
import SessionGuard from "@/components/auth/SessionGuard";
import AuthBroadcastListener from "./auth-broadcast-listener";
import { SWRProvider } from "./providers/swr-provider";
import { ThemeProvider } from "./providers/theme-provider";

export default function Providers({ children }) {
  return (
    <SessionProvider refetchOnWindowFocus={false} refetchInterval={30 * 60}>
      <ThemeProvider
        attribute="class"
        defaultTheme="light"
        disableTransitionOnChange
      >
        <SWRProvider>
          <SessionGuard>
            <AuthBroadcastListener />
            {children}
          </SessionGuard>
        </SWRProvider>
      </ThemeProvider>
    </SessionProvider>
  );
}
