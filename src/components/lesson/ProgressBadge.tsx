import { useTranslation } from "react-i18next";

import { useCurrentLesson } from "../../hooks/useCurrentLesson";
import {
  countCompleted,
  useCompletionStore,
} from "../../stores/completionStore";

export default function ProgressBadge() {
  const { t } = useTranslation();
  const { course } = useCurrentLesson();
  const completedCount = useCompletionStore((s) =>
    course ? countCompleted(s.completed, course.id) : 0,
  );
  const totalModules = course ? course.modules.length : 0;

  if (!course || totalModules === 0) return null;

  const pct = Math.max(2, (completedCount / totalModules) * 100);

  return (
    <div
      className="flex items-center gap-1.5 shrink-0"
      title={t("lesson.progress", "Progress")}
    >
      <div className="w-16 h-2 rounded-full overflow-hidden bg-slate-700">
        <div
          className={`h-full rounded-full transition-all duration-500 ${
            completedCount === totalModules ? "bg-emerald-500" : "bg-indigo-500"
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-xs text-slate-400 tabular-nums">
        {completedCount}/{totalModules}
      </span>
    </div>
  );
}
