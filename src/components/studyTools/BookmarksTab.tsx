import { useTranslation } from "react-i18next";

import { useBookmarks } from "../../hooks/useBookmarks";
import { useLessonViewStore } from "../../stores/lessonViewStore";

export default function BookmarksTab() {
  const { t } = useTranslation();
  const courseId = useLessonViewStore((s) => s.courseId);
  const moduleId = useLessonViewStore((s) => s.moduleId);
  const sections = useLessonViewStore((s) => s.sections);

  const { bookmarks, loading, handleDeleteBookmark } = useBookmarks(
    courseId,
    moduleId,
    null,
  );

  if (loading) {
    return (
      <div className="text-xs text-slate-500 text-center py-4">
        {t("common.loading")}
      </div>
    );
  }

  if (bookmarks.length === 0) {
    return (
      <div className="text-xs text-slate-500 text-center py-4">
        {t("bookmarks.noBookmarks")}
      </div>
    );
  }

  return (
    <div className="space-y-2 px-3 py-2">
      {bookmarks.map((b) => {
        const sec = b.sectionID
          ? sections?.find((s) => s.id === b.sectionID)
          : undefined;
        return (
          <div
            key={b.id}
            className="bg-slate-800 border border-slate-700 rounded-lg p-3 group"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs text-indigo-300 truncate">{b.title}</p>
                {sec && (
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    {sec.heading}
                  </p>
                )}
              </div>
              <button
                onClick={() => void handleDeleteBookmark(b.id)}
                className="opacity-0 group-hover:opacity-100 px-1.5 py-0.5 text-[10px] bg-red-800 hover:bg-red-700 rounded transition-all shrink-0"
                title={t("common.delete")}
              >
                {t("common.delete")}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
