"use client";

import { SessionProvider } from "next-auth/react";
import type React from "react";
import { LocaleProvider } from "@/lib/locale-context";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider
      refetchOnWindowFocus={false}
      refetchInterval={0}
      refetchWhenOffline={false}
    >
      <LocaleProvider>{children}</LocaleProvider>
    </SessionProvider>
  );
}
