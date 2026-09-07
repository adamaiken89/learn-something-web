"use client";

import { useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useAuth } from "@/stores/auth";
import { applySettings, useSettings } from "@/stores/settings";
import { setLanguage } from "@/i18n";
import { maybeSync } from "@/lib/sync";
import { SearchOverlay } from "@/components/SearchOverlay";
import { ShortcutsHelp } from "@/components/ShortcutsHelp";
import { useUI } from "@/stores/ui";
import { useShortcuts } from "@/lib/useShortcuts";

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: 60_000, gcTime: 24 * 60 * 60_000 } } }),
  );
  const initAuth = useAuth((s) => s.init);
  const settings = useSettings();
  const language = useSettings((s) => s.language);

  useEffect(() => applySettings(settings), [settings]);
  useEffect(() => setLanguage(language), [language]);
  useEffect(() => initAuth(), [initAuth]);

  // delta sync on focus / interval, local-first so failures are invisible
  useEffect(() => {
    const onFocus = () => maybeSync();
    const onVisibility = () => document.visibilityState === "visible" && onFocus();
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("focus", onFocus);
    const id = setInterval(onFocus, 5 * 60_000);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("focus", onFocus);
      clearInterval(id);
    };
  }, []);

  // PWA service worker registration
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  // global keyboard shortcuts: ⌘K = search, ? = help, Esc = close topmost overlay
  useShortcuts("global", {
    search: () => useUI.getState().toggleSearch(),
    help: () => useUI.getState().toggleHelp(),
    close: () => {
      const u = useUI.getState();
      if (u.helpOpen) u.closeHelp();
      else if (u.searchOpen) u.closeSearch();
    },
  });

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <SearchOverlay />
      <ShortcutsHelp />
    </QueryClientProvider>
  );
}
