"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { ChevronRight, LogOut, RefreshCw, Settings } from "lucide-react";
import { useAuth } from "@/stores/auth";
import { db, type StudySessionRecord } from "@/lib/db";
import { maybeSync } from "@/lib/sync";
import { useTranslation } from "react-i18next";

export function ProfilePanel() {
  const { user, ready, signIn, signOut } = useAuth();
  const { t } = useTranslation();

  const bookmarks = useLiveQuery(() => db.bookmarks.toArray(), []);
  const highlights = useLiveQuery(() => db.highlights.toArray(), []);
  const notes = useLiveQuery(() => db.notes.toArray(), []);
  const sessions = useLiveQuery(() => db.studySessions.toArray(), []);
  const attempts = useLiveQuery(() => db.quizAttempts.toArray(), []);

  return (
    <div className="mx-auto max-w-xl">
      {/* account */}
      <section className="mb-6 rounded-2xl border border-line bg-elev p-5">
        {ready && user ? (
          <div>
            <div className="flex items-center gap-3">
              {user.user_metadata?.avatar_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={user.user_metadata.avatar_url} alt="" className="h-11 w-11 rounded-full" />
              )}
              <div className="min-w-0">
                <div className="truncate text-[15px] font-semibold">{user.user_metadata?.name ?? user.email}</div>
                <div className="text-[12.5px] text-muted">@{user.user_metadata?.user_name ?? "github"}</div>
              </div>
            </div>
            <SyncRow />
            <button
              onClick={signOut}
              className="mt-4 flex items-center gap-2 rounded-full border border-line px-4 py-2 text-[13px] font-medium text-muted transition-colors hover:bg-hover hover:text-fg"
            >
              <LogOut size={14} /> {t("profile.signOut")}
            </button>
          </div>
        ) : ready ? (
          <div>
            <h2 className="text-[15px] font-semibold">{t("profile.studyLocallyTitle")}</h2>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">{t("profile.signInPitch")}</p>
            <button
              onClick={signIn}
              className="mt-4 flex items-center gap-2 rounded-full bg-fg px-5 py-2.5 text-[13.5px] font-semibold text-bg transition-transform active:scale-95"
            >
              <GithubMark /> {t("profile.signInCta")}
            </button>
          </div>
        ) : (
          <div className="h-16 animate-pulse text-[13px] text-faint">{t("profile.loading")}</div>
        )}
      </section>

      {/* settings — the mobile shell has no sidebar, so surface it here */}
      <Link
        href="/settings"
        className="mb-6 flex items-center gap-3 rounded-2xl border border-line bg-elev px-4 py-3.5 transition-colors hover:bg-hover"
      >
        <Settings size={18} className="text-muted" />
        <span className="flex-1 text-[14.5px] font-medium">{t("nav.settings")}</span>
        <ChevronRight size={16} className="text-faint" />
      </Link>

      {/* stats */}
      <section className="mb-6 grid grid-cols-3 gap-3">
        <Stat value={bookmarks?.length ?? 0} label={t("profile.bookmarks")} />
        <Stat value={highlights?.length ?? 0} label={t("profile.highlights")} />
        <Stat value={attempts?.length ?? 0} label={t("profile.quizAttempts")} />
      </section>

      <StudyHeatmap sessions={sessions ?? []} />

      {/* collections */}
      <section className="mt-6 space-y-6">
        <Collection title={t("profile.bookmarksTitle")} empty={t("profile.bookmarksEmpty")}>
          {(bookmarks ?? []).map((b) => (
            <Link key={b.id} href={`/course/${b.courseId}/${b.moduleId}`} className="block rounded-lg px-3 py-2.5 text-[14px] hover:bg-hover">
              {b.title}
              <span className="ml-2 text-[12px] text-faint">{b.courseId}</span>
            </Link>
          ))}
        </Collection>

        <Collection title={t("profile.highlightsTitle")} empty={t("profile.highlightsEmpty")}>
          {(highlights ?? []).map((h) => (
            <div key={h.id} className="rounded-lg px-3 py-2.5">
              <div className="text-[13.5px] leading-relaxed">“{h.text.slice(0, 140)}”</div>
              <div className="mt-0.5 text-[12px] text-faint">{h.courseId} · {h.moduleId}</div>
            </div>
          ))}
        </Collection>

        <Collection title={t("profile.notesTitle")} empty={t("profile.notesEmpty")}>
          {(notes ?? []).map((n) => (
            <div key={n.id} className="rounded-lg px-3 py-2.5 text-[13.5px]">
              {n.content}
              <div className="mt-0.5 text-[12px] text-faint">{n.courseId} · {n.moduleId}</div>
            </div>
          ))}
        </Collection>
      </section>
    </div>
  );
}

function GithubMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
    </svg>
  );
}

function SyncRow() {
  const { t } = useTranslation();
  const [syncing, setSyncing] = useState(false);
  const [ago, setAgo] = useState<string>("");
  const run = async () => {
    setSyncing(true);
    await maybeSync();
    setSyncing(false);
    setAgo("just now");
  };
  return (
    <div className="mt-4 flex items-center justify-between rounded-xl border border-line bg-bg px-4 py-3">
      <span className="text-[13px] text-muted">{t("profile.sync")}{ago && ` · ${t("profile.justNow")}`}</span>
      <button onClick={run} className="flex items-center gap-1.5 text-[13px] font-medium text-accent" disabled={syncing}>
        <RefreshCw size={14} className={syncing ? "animate-spin" : ""} /> {t("profile.syncNow")}
      </button>
    </div>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="rounded-2xl border border-line bg-elev p-4 text-center">
      <div className="text-[20px] font-bold tabular-nums">{value}</div>
      <div className="text-[11.5px] text-muted">{label}</div>
    </div>
  );
}

function Collection({ title, empty, children }: { title: string; empty: string; children: React.ReactNode }) {
  const items = Array.isArray(children) ? children : [children];
  const has = items.some((c) => c !== null && c !== undefined && !(Array.isArray(c) && c.length === 0) && !(c as { props?: { children?: unknown[] } }).props?.children?.length);
  return (
    <div>
      <h3 className="mb-2 text-[14px] font-semibold">{title}</h3>
      <div className="overflow-hidden rounded-2xl border border-line bg-elev">
        {has ? <div className="divide-y divide-line">{children}</div> : <p className="px-4 py-5 text-[13px] text-faint">{empty}</p>}
      </div>
    </div>
  );
}

function useIsMobile() {
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => setMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    window.addEventListener("resize", update); // fallback: emulated/embedded viewports may not fire matchMedia change
    return () => {
      mq.removeEventListener("change", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  return mobile;
}

function StudyHeatmap({ sessions }: { sessions: Array<{ startedAt: string }> }) {
  const { t } = useTranslation();
  const isMobile = useIsMobile();
  const byDay = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of sessions) {
      const d = s.startedAt.slice(0, 10);
      map.set(d, (map.get(d) ?? 0) + 1);
    }
    return map;
  }, [sessions]);

  const days = useMemo(() => {
    const span = isMobile ? 150 : 364;
    const out: Array<{ date: string; count: number }> = [];
    const today = new Date();
    for (let i = span - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      out.push({ date: key, count: byDay.get(key) ?? 0 });
    }
    return out;
  }, [byDay, isMobile]);

  const level = (n: number) => (n === 0 ? 0 : n < 3 ? 1 : n < 6 ? 2 : 3);
  const bg = ["var(--bg-hover)", "color-mix(in oklab, var(--accent) 30%, var(--bg))", "color-mix(in oklab, var(--accent) 60%, var(--bg))", "var(--accent)"];

  return (
    <section className="mb-6 rounded-2xl border border-line bg-elev p-5">
      <div className="mb-4 flex items-baseline justify-between">
        <h3 className="text-[14px] font-semibold">{t("profile.studyActivity")}</h3>
        <span className="text-[11.5px] text-faint">{isMobile ? t("profile.last150") : t("profile.lastYear")}</span>
      </div>
      <div className="heatmap-scroll -mx-1 overflow-x-auto px-1 pb-1">
        <div className="grid w-max grid-flow-col grid-rows-7 gap-[3px]">
          {days.map((d) => (
            <div
              key={d.date}
              title={`${d.date}: ${d.count} sessions`}
              className="h-3 w-3 shrink-0 rounded-[3px]"
              style={{ background: bg[level(d.count)] }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
