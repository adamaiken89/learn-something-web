import { useTranslation } from "react-i18next";

import { useBookmarks } from "../../hooks/useBookmarks";
import { useLessonViewStore } from "../../stores/lessonViewStore";

export default function BookmarksTab() {
  const { t } = useTranslation();
  const courseId = useLessonViewStore((s) => s.courseId);
  const moduleId = useLessonViewStore((s) => s.moduleId);
  const sections = useLessonViewStore((s) => s.sections);
  const scrollToSection = useLessonViewStore((s) => s.scrollToSection);

  const { bookmarks, loading, handleDeleteBookmark } = useBookmarks(courseId, moduleId, null);

  if (loading) {
    return (
      <div className="px-4 py-8 text-center text-xs text-slate-500">{t("common.loading")}</div>
    );
  }

  if (bookmarks.length === 0) {
    return (
      <div className="px-4 py-10 text-center space-y-2">
        <div className="text-2xl text-slate-600">❑</div>
        <p className="text-xs text-slate-400 max-w-[220px] mx-auto leading-relaxed">
          {t("studyTools.noBookmarks")}
        </p>
      </div>
    );
  }

  return (
    <div className="divide-y divide-slate-800">
      {bookmarks.map((b) => {
        const sec = b.sectionID ? sections?.find((s) => s.id === b.sectionID) : undefined;
        const isModule = !b.sectionID;
        return (
          <div key={b.id} className="group px-3 py-2.5 hover:bg-slate-800/40 transition-colors">
            <div className="flex items-start gap-2">
              <span
                className={`shrink-0 mt-0.5 text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded ${
                  isModule
                    ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/30"
                    : "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                }`}
              >
                {isModule ? t("studyTools.moduleType") : t("studyTools.bookmarkType")}
              </span>
              <button
                onClick={() => {
                  if (sec) scrollToSection(sec.id);
                }}
                disabled={!sec}
                className="flex-1 min-w-0 text-left"
              >
                <p className="text-xs text-slate-200 truncate group-hover:text-indigo-300 transition-colors">
                  {b.title}
                </p>
                {sec && <p className="text-[10px] text-slate-500 mt-0.5 truncate">{sec.heading}</p>}
              </button>
              <button
                onClick={() => void handleDeleteBookmark(b.id)}
                className="shrink-0 opacity-0 group-hover:opacity-100 text-[10px] text-red-400 hover:text-red-300 transition-all px-1.5"
                title={t("common.delete")}
                aria-label={t("common.delete")}
              >
                ✕
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
