"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Play } from "lucide-react";
import { useTranslation } from "react-i18next";

/** "Continue where you left off" — links back to the last-read module of this course. */
export function ResumeButton({ courseId }: { courseId: string }) {
  const { t } = useTranslation();
  const [target, setTarget] = useState<string | null>(null);

  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem("learn-last-session") || "");
      if (s?.courseId === courseId && s?.moduleSlug) setTarget(s.moduleSlug);
    } catch {
      // no saved session
    }
  }, [courseId]);

  if (!target) return null;
  return (
    <Link
      href={`/course/${courseId}/${target}`}
      className="mb-4 flex items-center gap-2.5 rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 transition-colors hover:bg-accent/15"
    >
      <Play size={15} className="shrink-0 text-accent" />
      <span className="text-[13.5px] font-medium text-accent">{t("course.resume")}</span>
    </Link>
  );
}
