"use client";

import Link from "next/link";
import { useMemo } from "react";
import { CircleCheck, Circle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useLiveQuery } from "dexie-react-hooks";
import { db, progressKey } from "@/lib/db";
import { sortModules } from "@/lib/sortModules";

export interface CourseModuleItem {
  id: string;
  slug: string;
  name: string;
  timeHours: number;
  topics: string[];
  hasQuiz: boolean;
  hasCloze: boolean;
}

export function ModuleList({ courseId, modules }: { courseId: string; modules: CourseModuleItem[] }) {
  const { t } = useTranslation();
  const progress = useLiveQuery(() => db.progress.where("courseId").equals(courseId).toArray(), [courseId]);
  const sessions = useLiveQuery(() => db.studySessions.where("courseId").equals(courseId).toArray(), [courseId]);
  const doneMap = new Map((progress ?? []).map((p) => [p.moduleId, p.completed]));

  const sorted = useMemo(
    () => sortModules(modules, courseId, sessions ?? [], progress ?? []),
    [modules, courseId, sessions, progress],
  );

  return (
    <ol className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-elev">
      {sorted.map((m, i) => {
        const done = doneMap.get(m.id);
        return (
          <li key={m.slug}>
            <Link href={`/course/${courseId}/${m.slug}`} className="group flex items-center gap-3.5 px-4 py-3.5 transition-colors hover:bg-hover">
              <span className={`text-[13px] font-medium tabular-nums ${done ? "text-accent" : "text-faint"}`}>
                {String(i + 1).padStart(2, "0")}
              </span>
              <div className="min-w-0 flex-1">
                <div className={`line-clamp-2 text-[14.5px] font-medium ${done ? "text-muted line-through decoration-1" : ""}`} title={m.name}>
                  {m.name}
                </div>
                {m.topics.length > 0 && (
                  <div className="mt-0.5 truncate text-[12px] text-faint">{m.topics.slice(0, 4).join(" · ")}</div>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-2 text-faint">
                {m.hasQuiz && (
                  <span className="rounded-full border border-line px-2 py-0.5 text-[10.5px]">{t("course.moduleQuiz")}</span>
                )}
                {m.hasCloze && (
                  <span className="rounded-full border border-line px-2 py-0.5 text-[10.5px]">{t("course.moduleCloze")}</span>
                )}
                {m.timeHours > 0 && <span className="text-[12px] tabular-nums">{m.timeHours}h</span>}
                {done ? <CircleCheck size={17} className="text-accent" /> : <Circle size={17} className="opacity-40" />}
              </div>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
