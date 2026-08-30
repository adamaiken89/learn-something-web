"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslation } from "react-i18next";
import { useLiveQuery } from "dexie-react-hooks";
import { BookOpen, ChevronsUpDown, GraduationCap, Home, Search, Settings, User, WifiOff } from "lucide-react";
import { useEffect, useState } from "react";
import { useUI } from "@/stores/ui";
import { db } from "@/lib/db";

const NAV = [
  { href: "/", labelKey: "nav.home", icon: Home },
  { href: "/library", labelKey: "nav.library", icon: BookOpen },
  { href: "/review", labelKey: "nav.review", icon: GraduationCap },
  { href: "/profile", labelKey: "nav.profile", icon: User },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

function useOnline() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    setOnline(navigator.onLine);
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);
  return online;
}

function useDueCount() {
  return useLiveQuery(
    async () => {
      const now = new Date();
      const cards = await db.srsCards.toArray();
      return cards.filter((c) => c.state === 0 || new Date(c.due) <= now).length;
    },
    [],
    0,
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const toggleSearch = useUI((s) => s.toggleSearch);
  const lessonBarActive = useUI((s) => s.lessonBarActive);
  const mobileNavMode = useUI((s) => s.mobileNavMode);
  const setMobileNavMode = useUI((s) => s.setMobileNavMode);
  const { t } = useTranslation();
  const online = useOnline();
  const dueCount = useDueCount();
  const lessonOwnsBottomBar = lessonBarActive && mobileNavMode === "lesson";

  const ReviewIcon = (
    <span className="relative">
      <GraduationCap size={17} />
      {dueCount > 0 && (
        <span className="absolute -right-2 -top-1.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-accent px-0.5 text-[9px] font-bold text-accent-fg">
          {dueCount > 99 ? "99+" : dueCount}
        </span>
      )}
    </span>
  );

  return (
    <div className="min-h-dvh">
      {/* Desktop sidebar */}
      <aside className="app-chrome-ui fixed inset-y-0 left-0 z-30 hidden w-56 flex-col border-r border-line bg-elev px-3 py-4 md:flex">
        <Link href="/" className="mb-6 flex items-center gap-2 px-2">
          <GraduationCap size={22} className="text-accent" />
          <span className="text-[15px] font-semibold tracking-tight">Learn Something</span>
        </Link>
        <button
          onClick={toggleSearch}
          className="mb-4 flex items-center gap-2 rounded-lg border border-line bg-bg px-3 py-2 text-[13px] text-muted transition-colors hover:bg-hover hover:text-fg"
        >
          <Search size={15} />
          <span>{t("nav.search")}</span>
          <kbd className="ml-auto rounded border border-line px-1.5 py-0.5 text-[10px] text-faint">⌘K</kbd>
        </button>
        <nav className="flex flex-col gap-0.5">
          {NAV.map(({ href, labelKey, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-[14px] transition-colors ${
                isActive(pathname, href) ? "bg-hover font-medium text-fg" : "text-muted hover:bg-hover hover:text-fg"
              }`}
            >
              {href === "/review" ? ReviewIcon : <Icon size={17} />}
              {t(labelKey)}
            </Link>
          ))}
          <Link
            href="/settings"
            className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-[14px] transition-colors ${
              pathname.startsWith("/settings") ? "bg-hover font-medium text-fg" : "text-muted hover:bg-hover hover:text-fg"
            }`}
          >
            <Settings size={17} />
            {t("nav.settings")}
          </Link>
        </nav>
        {!online && (
          <div className="mt-auto flex items-center gap-1.5 rounded-lg bg-hover px-3 py-2 text-[11.5px] text-muted">
            <WifiOff size={13} /> {t("sync.offline")}
          </div>
        )}
      </aside>

      {/* Mobile bottom tab bar — replaced by the lesson action bar while reading */}
      <nav
        className={`app-chrome-ui safe-bottom fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-elev md:hidden ${
          lessonOwnsBottomBar ? "hidden" : ""
        }`}
      >
        {NAV.map(({ href, labelKey, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[10.5px] ${
              isActive(pathname, href) ? "text-accent" : "text-muted"
            }`}
          >
            {href === "/review" ? (
              <span className="relative">
                <Icon size={21} strokeWidth={isActive(pathname, href) ? 2.2 : 1.8} />
                {dueCount > 0 && (
                  <span className="absolute -right-2.5 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[9.5px] font-bold text-accent-fg">
                    {dueCount > 99 ? "99+" : dueCount}
                  </span>
                )}
              </span>
            ) : (
              <Icon size={21} strokeWidth={isActive(pathname, href) ? 2.2 : 1.8} />
            )}
            {t(labelKey)}
          </Link>
        ))}
        {lessonBarActive && (
          <button
            onClick={() => setMobileNavMode("lesson")}
            aria-label={t("lesson.showTools")}
            className="flex w-12 shrink-0 items-center justify-center text-muted"
          >
            <ChevronsUpDown size={18} />
          </button>
        )}
      </nav>

      <main className="mx-auto min-h-dvh w-full max-w-[1600px] px-4 pb-24 pt-4 md:px-8 md:pb-10 md:pl-64 safe-top">
        {children}
      </main>
    </div>
  );
}
