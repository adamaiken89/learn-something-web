"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLiveQuery } from "dexie-react-hooks";
import { Flame, GraduationCap, Play, Clock } from "lucide-react";
import { contentClient } from "@/lib/content/client";
import { db } from "@/lib/db";
import { sortCourses } from "@/lib/sortCourses";
import { useFavouriteIds, useToggleFavourite } from "@/lib/useFavourite";
import { CourseCard } from "@/components/CourseCard";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/stores/auth";

interface LastSession {
  courseId: string;
  moduleSlug: string;
  scroll: number;
  updatedAt: string;
}

function lastSession(): LastSession | null {
  try {
    return JSON.parse(localStorage.getItem("learn-last-session") || "");
  } catch {
    return null;
  }
}

export function Dashboard() {
  const { t } = useTranslation();
  const user = useAuth((s) => s.user);
  const { data: index } = useQuery({ queryKey: ["content-index"], queryFn: contentClient.index });
  const progress = useLiveQuery(() => db.progress.toArray(), []);
  const cards = useLiveQuery(() => db.srsCards.toArray(), []);
  const sessions = useLiveQuery(() => db.studySessions.toArray(), []);
  const favouriteIds = useFavouriteIds();
  const toggleFavourite = useToggleFavourite();
  const resume = typeof window === "undefined" ? null : lastSession();

  const dueCount = (cards ?? []).filter(
    (c) => c.state === 0 || new Date(c.due) <= new Date(),
  ).length;

  const studyDays = new Set(
    (sessions ?? []).map((s) => s.startedAt.slice(0, 10)),
  );
  const streak = computeStreak(studyDays);
  const totalMinutes = Math.round((sessions ?? []).reduce((sum, s) => sum + s.durationSeconds, 0) / 60);

  const sortedCourses = useMemo(
    () => sortCourses(index?.courses ?? [], sessions ?? [], progress ?? []),
    [index?.courses, sessions, progress],
  );

  const doneByCourse = new Map<string, number>();
  for (const p of progress ?? []) if (p.completed) doneByCourse.set(p.courseId, (doneByCourse.get(p.courseId) ?? 0) + 1);

  const resumeMeta = resume
    ? index?.courses.find((c) => c.id === resume.courseId)
    : null;

  return (
    <div className="pt-6">
      {/* greeting */}
      <header className="mb-8">
        <h1 className="text-[24px] font-bold tracking-tight">
          {user
            ? `${t("dashboard.welcome")}${user.user_metadata?.name ? `, ${user.user_metadata.name}` : ""}`
            : t("dashboard.welcomePlain")}
        </h1>
        <p className="mt-1 text-[14px] text-muted">
          {dueCount > 0 ? t("dashboard.cardsDueToday", { count: dueCount }) : t("dashboard.noCardsDue")}
        </p>
      </header>

      {/* stats row */}
      <div className="mb-8 grid grid-cols-3 gap-3">
        <StatTile icon={<Flame size={16} className="text-accent" />} value={streak} label={t("dashboard.dayStreak")} />
        <StatTile icon={<GraduationCap size={16} className="text-accent" />} value={dueCount} label={t("dashboard.cardsDue")} />
        <StatTile icon={<Clock size={16} className="text-accent" />} value={formatMinutes(totalMinutes)} label={t("dashboard.studied")} />
      </div>

      {/* resume */}
      {resume && resumeMeta && (
        <Link
          href={`/course/${resume.courseId}/${resume.moduleSlug}`}
          className="mb-8 flex items-center gap-4 rounded-2xl border border-line bg-elev p-5 transition-colors hover:bg-hover"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent">
            <Play size={19} className="ml-0.5" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-[12px] font-medium tracking-wide text-faint uppercase">{t("dashboard.continueReading")}</div>
            <div className="line-clamp-2 text-[15px] font-semibold" title={resumeMeta.title}>
            {resumeMeta.title}
          </div>
          </div>
        </Link>
      )}

      {/* due banner */}
      {dueCount > 0 && (
        <Link
          href="/review"
          className="mb-8 block rounded-2xl border border-accent/40 bg-accent/10 p-5 transition-colors hover:bg-accent/15"
        >
          <div className="text-[14.5px] font-semibold text-accent">{t("dashboard.reviewNow", { count: dueCount })}</div>
          <div className="mt-0.5 text-[13px] text-muted">{t("dashboard.reviewPitch")}</div>
        </Link>
      )}

      {/* courses */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[16px] font-semibold">{t("dashboard.yourLibrary")}</h2>
          <Link href="/library" className="text-[13px] text-muted underline underline-offset-4 hover:text-accent">
            {t("dashboard.allCourses")}
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {sortedCourses.slice(0, 6).map((c) => {
            const done = doneByCourse.get(c.id) ?? 0;
            const pct = c.moduleCount ? Math.round((done / c.moduleCount) * 100) : 0;
            return (
              <CourseCard
                key={c.id}
                course={c}
                done={done}
                pct={pct}
                isFavourite={favouriteIds.has(c.id)}
                onToggleFavourite={toggleFavourite}
              />
            );
          })}
        </div>
      </section>
    </div>
  );
}

function StatTile({ icon, value, label }: { icon: React.ReactNode; value: number | string; label: string }) {
  return (
    <div className="rounded-2xl border border-line bg-elev p-4">
      <div className="flex items-center gap-1.5">{icon}</div>
      <div className="mt-2 text-[22px] font-bold tabular-nums">{value}</div>
      <div className="text-[11.5px] text-muted">{label}</div>
    </div>
  );
}

function formatMinutes(m: number): string {
  if (m >= 60) return `${Math.floor(m / 60)}h ${m % 60}m`;
  return `${m}m`;
}

function computeStreak(days: Set<string>): number {
  if (!days.size) return 0;
  const today = new Date();
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  let streak = 0;
  for (let i = 0; i < 400; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    if (days.has(fmt(d))) streak++;
    else if (i > 0) break;
  }
  return streak;
}

