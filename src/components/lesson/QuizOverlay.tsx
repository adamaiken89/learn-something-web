import { useTranslation } from "react-i18next";

import { useCurrentLesson } from "../../hooks/useCurrentLesson";
import { useViewStore } from "../../stores/viewStore";

interface Props {
  onClose: () => void;
}

export default function QuizOverlay({ onClose }: Props) {
  const { t } = useTranslation();
  const { course, module: currentModule } = useCurrentLesson();
  const push = useViewStore((s) => s.push);

  if (!course) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16">
      <div
        className="fixed inset-0 bg-black/60"
        onClick={onClose}
        data-testid="overlay-backdrop"
      />
      <div className="relative bg-gray-800 border border-gray-700 rounded-lg shadow-xl w-full max-w-md max-h-[70vh] overflow-y-auto">
        <div className="sticky top-0 bg-gray-800 border-b border-gray-700 px-4 py-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-200">
            {course.displayName}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-300 text-lg leading-none"
          >
            ×
          </button>
        </div>

        <div className="px-4 py-3">
          <p className="text-[11px] font-medium text-gray-500 uppercase tracking-wider mb-2">
            {t("quiz.modules", "Module Quizzes")}
          </p>
          <div className="space-y-1">
            {course.modules.map((mod) => (
              <div
                key={mod.id}
                className="flex items-center justify-between px-2 py-1.5 rounded hover:bg-gray-700/40 text-xs"
              >
                <span className="text-gray-300 truncate mr-2">
                  <span className="text-gray-500 mr-1">{mod.id}</span>
                  {mod.name}
                </span>
                <span className="flex gap-1 shrink-0">
                  <button
                    onClick={() => {
                      push({ type: "quiz", course, module: mod });
                      onClose();
                    }}
                    className="px-2 py-0.5 text-[10px] font-medium rounded bg-indigo-600/30 text-indigo-300 hover:bg-indigo-500/50 transition-colors"
                  >
                    MCQ
                  </button>
                  {mod === currentModule && (
                    <span className="text-[9px] text-indigo-400 ml-0.5 self-center">
                      ●
                    </span>
                  )}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
