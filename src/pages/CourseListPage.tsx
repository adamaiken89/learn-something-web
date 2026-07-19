import { useTranslation } from "react-i18next";

import { countCompleted, useCourseListPage } from "../hooks/useCourseListPage";
import PageContent from "../layouts/PageContent";
import PageHeader from "../layouts/PageHeader";
import PageLayout from "../layouts/PageLayout";
import { useViewStore } from "../stores/viewStore";

export default function CourseListPage() {
  const { t } = useTranslation();
  const { courses, completed, loading, error } = useCourseListPage();
  const push = useViewStore((s) => s.push);

  if (loading)
    return (
      <div className="p-8 text-center text-slate-400">
        {t("courseList.loadingCourses")}
      </div>
    );
  if (error)
    return (
      <div className="p-8 text-center text-red-400">
        {t("courseList.loadError")}: {error}
      </div>
    );

  return (
    <PageLayout>
      <PageHeader />
      <PageContent>
        {courses.length === 0 && (
          <div className="text-center py-12 text-slate-500">
            {t("courseList.noCourses")}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          {courses.map((course) => (
            <button
              key={course.id}
              onClick={() => push({ type: "moduleList", course })}
              className="text-left bg-slate-800/80 hover:bg-slate-800 border border-slate-700/50 shadow-sm hover:shadow-md hover:-translate-y-0.5 rounded-xl p-5 transition-all duration-200 group cursor-pointer"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-lg font-semibold text-slate-100 group-hover:text-indigo-400 transition-colors leading-tight">
                    {course.displayName}
                  </h2>
                  <span className="text-slate-500 group-hover:text-indigo-400 shrink-0 text-xl leading-none">
                    ›
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
                  <span className="bg-indigo-500/10 text-indigo-300 px-2.5 py-0.5 rounded-full text-[11px] font-medium">
                    {course.targetLevel}
                  </span>
                  <span className="bg-slate-700/50 text-slate-400 px-2.5 py-0.5 rounded-full text-[11px]">
                    {course.timeBudgetHours}h
                  </span>
                  <span className="bg-slate-700/50 text-slate-400 px-2.5 py-0.5 rounded-full text-[11px]">
                    {t("courseList.modules", {
                      count: course.modules.length,
                    })}
                  </span>
                </div>
                {(() => {
                  const count = countCompleted(completed, course.id);
                  const total = course.modules.length;
                  if (total === 0) return null;
                  const pct = Math.round((count / total) * 100);
                  return (
                    <div className="mt-3">
                      <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                        <span>{t("courseList.progress")}</span>
                        <span>
                          {count}/{total} ({pct}%)
                        </span>
                      </div>
                      <div className="h-1 bg-slate-700 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-indigo-500 rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })()}
                {course.learningObjectives.length > 0 && (
                  <ul className="mt-3 space-y-1">
                    {course.learningObjectives.slice(0, 3).map((obj, i) => (
                      <li
                        key={i}
                        className="text-sm text-slate-400 flex items-start gap-2.5 leading-relaxed"
                      >
                        <span className="text-slate-500 mt-0.5 shrink-0 select-none">
                          ▸
                        </span>
                        <span>{obj}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </button>
          ))}
        </div>
      </PageContent>
    </PageLayout>
  );
}
