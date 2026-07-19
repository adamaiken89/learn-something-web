import { ArrowRight, Target } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { LastSession } from "../../lib/types";
import { useCompletionStore } from "../../stores/completionStore";
import { useViewStore } from "../../stores/viewStore";
import CourseTags from "./CourseTags";
import ProgressBar from "./ProgressBar";

export default function ResumeCard({
  lastSession,
}: {
  lastSession: LastSession;
}) {
  const { t } = useTranslation();
  const push = useViewStore((s) => s.push);
  const completed = useCompletionStore((s) => s.completed);
  const total = useCompletionStore(
    (s) => s.totalModules[lastSession.course.id] ?? 0,
  );
  const done = Object.keys(completed).filter((k) =>
    k.startsWith(`${lastSession.course.id}:`),
  ).length;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;

  const modules = lastSession.course.modules;
  const currentIdx = modules.findIndex((m) => m.id === lastSession.module.id);
  const nextModule =
    currentIdx >= 0 && currentIdx < modules.length - 1
      ? modules[currentIdx + 1]
      : null;

  const handleContinue = () =>
    push({
      type: "lesson",
      course: lastSession.course,
      module: lastSession.module,
      sectionID: lastSession.sectionId,
    });

  return (
    <div className="w-full text-left bg-slate-800/80 hover:bg-slate-800 border border-slate-700/50 shadow-sm hover:shadow-md rounded-xl p-5 mb-4 transition-all duration-200">
      <div className="flex flex-col md:flex-row md:gap-6">
        <div className="md:w-1/2 lg:w-1/3">
          <p className="text-xs font-semibold text-indigo-400 mb-1">
            {t("dashboard.resume")}
          </p>
          <h2 className="text-lg font-semibold text-slate-100">
            {lastSession.course.displayName}
          </h2>
          <p className="text-sm text-slate-400 mt-0.5">
            {t("dashboard.moduleProgress", { module: lastSession.module.name })}
          </p>
          <CourseTags
            targetLevel={lastSession.course.targetLevel}
            timeHours={lastSession.course.timeBudgetHours}
            moduleCount={modules.length}
          />
          <div className="mt-3">
            <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
              <span>{t("dashboard.progress")}</span>
              <span>
                {done}/{total} ({pct}%)
              </span>
            </div>
            <ProgressBar pct={pct} size="sm" />
          </div>
        </div>

        <div className="hidden md:block w-px bg-slate-700/30 self-stretch mx-2" />

        <div className="mt-4 md:mt-0 md:flex-1 flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 mb-2">
              <Target size={12} className="inline mr-1" />
              {t("dashboard.nextUp")}
            </p>
            {nextModule ? (
              <p className="text-xs text-slate-300 leading-relaxed">
                {t("dashboard.nextModule", { module: nextModule.name })}
              </p>
            ) : (
              <p className="text-xs text-slate-500">
                {t("dashboard.courseComplete")}
              </p>
            )}
          </div>

          <div className="mt-3 flex items-center gap-2 flex-wrap">
            <button
              onClick={(e) => {
                e.stopPropagation();
                push({
                  type: "quiz",
                  course: lastSession.course,
                  module: lastSession.module,
                });
              }}
              className="px-2 py-1 text-[10px] font-medium rounded bg-slate-700/50 text-slate-300 hover:bg-slate-700 transition-colors"
            >
              MCQ
            </button>
            <button
              onClick={handleContinue}
              className="ml-auto bg-indigo-500 text-white hover:bg-indigo-400 font-medium text-xs px-4 py-2 rounded-lg shadow-sm transition-all duration-200"
            >
              {t("dashboard.continueLearning")}{" "}
              <ArrowRight size={14} className="inline" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
