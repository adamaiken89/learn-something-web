import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";

import { useCurrentLesson } from "../../hooks/useCurrentLesson";
import { useShortcuts } from "../../hooks/useShortcuts";
import { useBookmarksStore } from "../../stores/bookmarksStore";
import { useCompletionStore } from "../../stores/completionStore";
import { useCourseStore } from "../../stores/courseStore";
import { useLessonUIStore } from "../../stores/lessonUIStore";
import { useSettingsStore } from "../../stores/settingsStore";
import { useViewStore } from "../../stores/viewStore";
import { Button } from "../ui";
import BookmarkButton from "./BookmarkButton";
import QuizOverlay from "./QuizOverlay";
import ShortcutHelp from "./ShortcutHelp";

function SheetButton({
  icon,
  label,
  onClick,
}: {
  icon: string;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-3 px-3 min-h-[44px] text-sm text-slate-200 hover:bg-slate-800 rounded-lg transition-colors"
    >
      <span className="w-5 text-center text-indigo-400">{icon}</span>
      <span>{label}</span>
    </button>
  );
}

export default function LessonToolbar() {
  const { t } = useTranslation();
  const [showMore, setShowMore] = useState(false);
  const [showQuizOverlay, setShowQuizOverlay] = useState(false);
  const focusMode = useSettingsStore((s) => s.focusMode);
  const toggleFocusMode = useSettingsStore((s) => s.toggleFocusMode);
  const showPomodoro = useLessonUIStore((s) => s.showPomodoro);
  const togglePomodoro = useLessonUIStore((s) => s.togglePomodoro);
  const toggleTools = useLessonUIStore((s) => s.toggleTools);
  const toggleSections = useSettingsStore((s) => s.toggleSections);
  const fontSize = useSettingsStore((s) => s.fontSize);
  const decFontSize = useSettingsStore((s) => s.decFontSize);
  const incFontSize = useSettingsStore((s) => s.incFontSize);
  const cycleTheme = useSettingsStore((s) => s.cycleTheme);
  const theme = useSettingsStore((s) => s.theme);

  const { course: curCourse, module: curModule } = useCurrentLesson();
  const curIdx =
    curCourse && curModule
      ? curCourse.modules.findIndex((m) => m.id === curModule.id)
      : -1;
  const hasPrev = curIdx > 0;
  const hasNext = curIdx < (curCourse?.modules.length ?? 0) - 1;
  const isCompleted = useCompletionStore((s) =>
    curCourse && curModule
      ? s.getEffectiveCompleted(curCourse.id, curModule.id)
      : false,
  );
  const completionTitle = isCompleted
    ? t("lesson.completed")
    : t("lesson.markAsComplete");

  const tbHandlers = useMemo(
    () => ({
      decFontSize: () => useSettingsStore.getState().decFontSize(),
      incFontSize: () => useSettingsStore.getState().incFontSize(),
      cycleTheme: () => useSettingsStore.getState().cycleTheme(),
      toggleWidth: () => useSettingsStore.getState().cycleContentWidth(),
      focusMode: () => useSettingsStore.getState().toggleFocusMode(),
      pomodoro: () => useLessonUIStore.getState().togglePomodoro(),
      tools: () => useLessonUIStore.getState().toggleTools(),
      cycleTransition: () => useSettingsStore.getState().cycleTransition(),
      bookmark: () => {
        const views = useViewStore.getState().views;
        const v = views[views.length - 1];
        if (!v || v.type !== "lesson") return;
        const k = `${v.course.id}:${v.module.id}`;
        const existing = (useBookmarksStore.getState().byModule[k] ?? []).find(
          (b) => !b.sectionID,
        );
        if (existing) {
          void useBookmarksStore.getState().remove(existing.id);
        } else {
          void useBookmarksStore
            .getState()
            .toggle(v.course.id, v.module.id, v.module.name, null);
        }
      },
      reviewCards: () => {
        const views = useViewStore.getState().views;
        const v = views[views.length - 1];
        if (v && v.type === "lesson") {
          const c = useCourseStore
            .getState()
            .courses.find((c) => c.id === v.course.id);
          if (c)
            useViewStore.getState().push({ type: "userCardReview", course: c });
        }
      },
      quiz: () => {
        setShowQuizOverlay(true);
      },
      review: () => {
        const views = useViewStore.getState().views;
        const v = views[views.length - 1];
        if (v && v.type === "lesson") {
          useViewStore.getState().push({ type: "review", course: v.course });
        }
      },
    }),
    [],
  );

  useShortcuts("lessonToolbar", tbHandlers);

  if (focusMode) {
    return (
      <>
        <div className="sticky top-0 z-40 bg-slate-800 border-b border-slate-700/50 px-2 md:px-4 py-1.5 flex items-center gap-1.5 shrink-0 overflow-x-auto">
          <Button variant="toggleActive" size="sm" onClick={toggleFocusMode}>
            {t("lesson.focusModeOn")}
          </Button>
          <Button
            variant={showPomodoro ? "toggleActive" : "toggle"}
            size="sm"
            onClick={togglePomodoro}
          >
            {t("icons.pomodoro")}
          </Button>
        </div>
        {createPortal(
          <div className="fixed bottom-0 left-0 right-0 z-40 bg-slate-800 border-t border-slate-700/50 md:hidden safe-area-bottom">
            <div className="flex items-center justify-center px-1 py-1">
              <div className="flex items-center">
                <Button
                  variant="secondary"
                  className="min-w-[48px] min-h-[48px] px-2"
                  onClick={() => {
                    const views = useViewStore.getState().views;
                    const lv = views[views.length - 1];
                    if (!lv || lv.type !== "lesson") return;
                    const idx = lv.course.modules.findIndex(
                      (m) => m.id === lv.module.id,
                    );
                    if (idx > 0)
                      useViewStore.getState().push({
                        type: "lesson",
                        course: lv.course,
                        module: lv.course.modules[idx - 1],
                      });
                  }}
                  disabled={!hasPrev}
                  title={t("lesson.prevModule")}
                >
                  ◀
                </Button>
                <Button
                  variant="secondary"
                  className="min-w-[48px] min-h-[48px] px-2"
                  onClick={() => {
                    const views = useViewStore.getState().views;
                    const lv = views[views.length - 1];
                    if (!lv || lv.type !== "lesson") return;
                    const idx = lv.course.modules.findIndex(
                      (m) => m.id === lv.module.id,
                    );
                    if (idx < lv.course.modules.length - 1)
                      useViewStore.getState().push({
                        type: "lesson",
                        course: lv.course,
                        module: lv.course.modules[idx + 1],
                      });
                  }}
                  disabled={!hasNext}
                  title={t("lesson.nextModule")}
                >
                  ▶
                </Button>
              </div>
            </div>
          </div>,
          document.body,
        )}
      </>
    );
  }

  return (
    <>
      <div className="sticky top-0 z-40 bg-slate-800/80 border-b border-slate-700/50 backdrop-blur-sm px-2 md:px-4 py-1.5 hidden md:flex items-center gap-1 md:gap-2 shrink-0">
        <Button
          variant="secondary"
          size="sm"
          className="min-w-[36px] px-1"
          onClick={() => {
            const views = useViewStore.getState().views;
            const lv = views[views.length - 1];
            if (!lv || lv.type !== "lesson") return;
            const idx = lv.course.modules.findIndex(
              (m) => m.id === lv.module.id,
            );
            if (idx > 0)
              useViewStore.getState().push({
                type: "lesson",
                course: lv.course,
                module: lv.course.modules[idx - 1],
              });
          }}
          disabled={!hasPrev}
          title={t("lesson.prevModule")}
        >
          ◀
        </Button>
        <Button
          variant="secondary"
          size="sm"
          className="min-w-[36px] px-1"
          onClick={() => {
            const views = useViewStore.getState().views;
            const lv = views[views.length - 1];
            if (!lv || lv.type !== "lesson") return;
            const idx = lv.course.modules.findIndex(
              (m) => m.id === lv.module.id,
            );
            if (idx < lv.course.modules.length - 1)
              useViewStore.getState().push({
                type: "lesson",
                course: lv.course,
                module: lv.course.modules[idx + 1],
              });
          }}
          disabled={!hasNext}
          title={t("lesson.nextModule")}
        >
          ▶
        </Button>
        <div className="h-4 w-px bg-slate-600 shrink-0" />
        <Button
          variant="secondary"
          size="sm"
          onClick={decFontSize}
          title={t("lesson.decreaseFontSize")}
        >
          A-
        </Button>
        <span className="text-xs text-slate-400 w-8 text-center tabular-nums">
          {fontSize}
        </span>
        <Button
          variant="secondary"
          size="sm"
          onClick={incFontSize}
          title={t("lesson.increaseFontSize")}
        >
          A+
        </Button>
        <div className="ml-auto flex items-center gap-1">
          <BookmarkButton />
          <ShortcutHelp />
          <Button
            variant="toggle"
            size="sm"
            onClick={() => setShowMore((v) => !v)}
            title={t("lesson.more")}
          >
            ⋮
          </Button>
        </div>
      </div>

      {createPortal(
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-slate-800 border-t border-slate-700/50 md:hidden safe-area-bottom">
          <div className="flex items-center justify-evenly px-1 py-1">
            <Button
              variant="secondary"
              className="min-w-[48px] min-h-[48px] px-2"
              onClick={() => {
                const views = useViewStore.getState().views;
                const lv = views[views.length - 1];
                if (!lv || lv.type !== "lesson") return;
                const idx = lv.course.modules.findIndex(
                  (m) => m.id === lv.module.id,
                );
                if (idx > 0)
                  useViewStore.getState().push({
                    type: "lesson",
                    course: lv.course,
                    module: lv.course.modules[idx - 1],
                  });
              }}
              disabled={!hasPrev}
              title={t("lesson.prevModule")}
            >
              ◀
            </Button>
            <Button
              variant="secondary"
              size="sm"
              className={`min-w-[48px] min-h-[48px] px-2 font-sans ${
                isCompleted ? "text-emerald-400" : ""
              }`}
              onClick={() => {
                const c = useViewStore
                  .getState()
                  .views.findLast((v) => v.type === "lesson");
                if (c && c.type === "lesson") {
                  void useCompletionStore
                    .getState()
                    .toggle(c.course.id, c.module.id);
                }
              }}
              title={completionTitle}
            >
              {isCompleted ? "✓" : "○"}
            </Button>
            <Button
              variant={showMore ? "toggleActive" : "toggle"}
              className="min-w-[48px] min-h-[48px] px-2"
              onClick={() => setShowMore((v) => !v)}
              title={t("lesson.more")}
            >
              ⋮
            </Button>
            <Button
              variant="secondary"
              className="min-w-[48px] min-h-[48px] px-2"
              onClick={() => {
                const views = useViewStore.getState().views;
                const lv = views[views.length - 1];
                if (!lv || lv.type !== "lesson") return;
                const idx = lv.course.modules.findIndex(
                  (m) => m.id === lv.module.id,
                );
                if (idx < lv.course.modules.length - 1)
                  useViewStore.getState().push({
                    type: "lesson",
                    course: lv.course,
                    module: lv.course.modules[idx + 1],
                  });
              }}
              disabled={!hasNext}
              title={t("lesson.nextModule")}
            >
              ▶
            </Button>
          </div>
        </div>,
        document.body,
      )}

      {createPortal(
        showMore && (
          <>
            <div
              className="fixed inset-0 z-50 bg-black/50"
              onClick={() => setShowMore(false)}
            />
            <div className="fixed bottom-0 left-0 right-0 z-50 bg-slate-900 border-t border-slate-700/50 rounded-t-2xl max-h-[55vh] overflow-y-auto pb-8">
              <div className="w-10 h-1 bg-slate-600 rounded-full mx-auto mt-2 mb-1" />
              <div className="px-4 py-2 space-y-0.5">
                <SheetButton
                  icon="☰"
                  label={t("lesson.sections")}
                  onClick={() => {
                    toggleSections();
                    setShowMore(false);
                  }}
                />
                <SheetButton
                  icon={t("icons.starEmpty")}
                  label={t("lesson.bookmark")}
                  onClick={() => {
                    const views = useViewStore.getState().views;
                    const v = views[views.length - 1];
                    if (!v || v.type !== "lesson") return;
                    const k = `${v.course.id}:${v.module.id}`;
                    const existing = (
                      useBookmarksStore.getState().byModule[k] ?? []
                    ).find((b) => !b.sectionID);
                    if (existing) {
                      void useBookmarksStore.getState().remove(existing.id);
                    } else {
                      void useBookmarksStore
                        .getState()
                        .toggle(v.course.id, v.module.id, v.module.name, null);
                    }
                    setShowMore(false);
                  }}
                />
                <SheetButton
                  icon={t("icons.search")}
                  label={t("lesson.searchCourse")}
                  onClick={() => {
                    useLessonUIStore.getState().setSearchCourseOpen(true);
                    setShowMore(false);
                  }}
                />
                <SheetButton
                  icon={t("icons.note")}
                  label={t("lesson.tools")}
                  onClick={() => {
                    toggleTools();
                    setShowMore(false);
                  }}
                />
              </div>

              <div className="h-px bg-slate-700 mx-4 my-2" />

              <div className="px-4 py-1 space-y-0.5">
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={decFontSize}
                    title={t("lesson.decreaseFontSize")}
                  >
                    A-
                  </Button>
                  <span className="text-xs text-slate-400 w-8 text-center tabular-nums">
                    {fontSize}
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={incFontSize}
                    title={t("lesson.increaseFontSize")}
                  >
                    A+
                  </Button>
                  <div className="h-4 w-px bg-slate-600 shrink-0" />
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={cycleTheme}
                    title={t("settings.readingTheme")}
                  >
                    ◉ {theme}
                  </Button>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <Button
                    variant={focusMode ? "toggleActive" : "toggle"}
                    size="sm"
                    onClick={toggleFocusMode}
                  >
                    {focusMode
                      ? t("lesson.focusModeOn")
                      : t("lesson.focusModeOff")}
                  </Button>
                  <Button
                    variant={showPomodoro ? "toggleActive" : "toggle"}
                    size="sm"
                    onClick={togglePomodoro}
                  >
                    {t("icons.pomodoro")}
                  </Button>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setShowMore(false);
                      setShowQuizOverlay(true);
                    }}
                  >
                    {t("common.quiz")}
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      const views = useViewStore.getState().views;
                      const v = views[views.length - 1];
                      if (v && v.type === "lesson")
                        useViewStore
                          .getState()
                          .push({ type: "review", course: v.course });
                      setShowMore(false);
                    }}
                  >
                    {t("common.review")}
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      const views = useViewStore.getState().views;
                      const v = views[views.length - 1];
                      if (v && v.type === "lesson") {
                        const c = useCourseStore
                          .getState()
                          .courses.find((c) => c.id === v.course.id);
                        if (c)
                          useViewStore
                            .getState()
                            .push({ type: "userCardReview", course: c });
                      }
                      setShowMore(false);
                    }}
                  >
                    {t("lesson.cards")}
                  </Button>
                </div>
              </div>
            </div>
          </>
        ),
        document.body,
      )}

      {createPortal(
        showQuizOverlay && (
          <QuizOverlay onClose={() => setShowQuizOverlay(false)} />
        ),
        document.body,
      )}
    </>
  );
}
