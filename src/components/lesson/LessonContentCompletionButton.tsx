import { useCallback } from "react";
import { useTranslation } from "react-i18next";

import { getSupabase } from "../../lib/supabase";
import { useAuthStore } from "../../stores/authStore";
import { useCompletionStore } from "../../stores/completionStore";
import { useLessonViewStore } from "../../stores/lessonViewStore";

export default function LessonContentCompletionButton() {
  const { t } = useTranslation();
  const courseId = useLessonViewStore((s) => s.courseId);
  const moduleId = useLessonViewStore((s) => s.moduleId);
  const isCompleted = useCompletionStore((s) =>
    s.getEffectiveCompleted(courseId, moduleId),
  );

  const handleClick = useCallback(() => {
    void handleToggle();
  }, []);

  return (
    <button
      onClick={handleClick}
      data-testid="complete-btn"
      className={`completion-btn inline-flex items-center justify-center gap-2 rounded-lg transition-colors active:scale-95 disabled:opacity-50 font-sans px-4 py-2 text-sm font-medium ${
        isCompleted
          ? "completed border-emerald-600/50 bg-emerald-900/40 text-emerald-400 hover:bg-emerald-800/50 hover:border-emerald-500"
          : "border-indigo-500/50 bg-indigo-600/20 text-indigo-300 hover:bg-indigo-600/30 hover:border-indigo-400"
      }`}
    >
      {isCompleted ? (
        <>
          <span className="check-icon text-emerald-400">✓</span>
          <span>{t("lesson.completed")}</span>
        </>
      ) : (
        <>
          <span className="w-4 h-4 rounded border-2 border-indigo-400/60 flex items-center justify-center shrink-0">
            <span className="w-1.5 h-1.5 rounded-sm bg-indigo-400/40" />
          </span>
          <span>{t("lesson.markAsComplete")}</span>
        </>
      )}
    </button>
  );
}

export async function handleToggle() {
  const courseId = useLessonViewStore.getState().courseId;
  const moduleId = useLessonViewStore.getState().moduleId;
  const wasCompleted = useCompletionStore
    .getState()
    .getEffectiveCompleted(courseId, moduleId);
  await useCompletionStore.getState().toggle(courseId, moduleId);
  if (!wasCompleted) {
    const user = useAuthStore.getState().user;
    const sb = getSupabase();
    if (sb && user) {
      void (async () => {
        try {
          await sb.from("study_sessions").insert({
            user_id: user.id,
            course_id: courseId,
            module_id: moduleId,
            session_type: "reading",
            duration_seconds: 600,
          });
        } catch {
          // Silently ignore — session logging is best-effort
        }
      })();
    }
  }
}
