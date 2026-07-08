import { useMemo } from "react";
import { useTranslation } from "react-i18next";

import { useCurrentLesson } from "../../hooks/useCurrentLesson";
import { useShortcuts } from "../../hooks/useShortcuts";
import { useBookmarksStore } from "../../stores/bookmarksStore";
import {
  countCompleted,
  useCompletionStore,
} from "../../stores/completionStore";
import { useCourseStore } from "../../stores/courseStore";
import { useLessonUIStore } from "../../stores/lessonUIStore";
import { useSettingsStore } from "../../stores/settingsStore";
import { useViewStore } from "../../stores/viewStore";
import { Button } from "../ui";

function FontSizeControl() {
  const { t } = useTranslation();
  const fontSize = useSettingsStore((s) => s.fontSize);
  const incFontSize = useSettingsStore((s) => s.incFontSize);
  const decFontSize = useSettingsStore((s) => s.decFontSize);

  return (
    <>
      <Button
        variant="secondary"
        size="sm"
        onClick={decFontSize}
        title={t("lesson.decreaseFontSize")}
      >
        A-
      </Button>
      <span className="text-xs text-gray-400 w-8 text-center tabular-nums">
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
    </>
  );
}

function ThemeControlInline() {
  const { t } = useTranslation();
  const theme = useSettingsStore((s) => s.theme);
  const cycleTheme = useSettingsStore((s) => s.cycleTheme);

  return (
    <Button
      variant="secondary"
      size="sm"
      onClick={cycleTheme}
      title={t("settings.readingTheme")}
    >
      {theme === "dark" ? "🌙" : theme === "sepia" ? "📜" : "🎨"}
    </Button>
  );
}

function BookmarkButtonInline() {
  const { t } = useTranslation();
  const { course, module } = useCurrentLesson();
  const byModule = useBookmarksStore((s) => s.byModule);
  const k = course && module ? `${course.id}:${module.id}` : "";
  const bookmarks = k ? (byModule[k] ?? []) : [];
  const hasActiveBookmark = bookmarks.some((b) => !b.sectionID);

  return (
    <Button
      variant={hasActiveBookmark ? "toggleActive" : "toggle"}
      size="sm"
      onClick={() => {
        if (!course || !module) return;
        const existing = (useBookmarksStore.getState().byModule[k] ?? []).find(
          (b) => !b.sectionID,
        );
        if (existing) {
          void useBookmarksStore.getState().remove(existing.id);
        } else {
          void useBookmarksStore
            .getState()
            .toggle(course.id, module.id, module.name, null);
        }
      }}
      title={t("lesson.bookmarkModule")}
    >
      {hasActiveBookmark ? t("icons.starFilled") : t("icons.starEmpty")}{" "}
      {t("lesson.bookmark")}
    </Button>
  );
}

function QuizReviewButtonsInline() {
  const { t } = useTranslation();
  const { course, module } = useCurrentLesson();
  const push = useViewStore((s) => s.push);

  return (
    <>
      <Button
        variant="secondary"
        size="sm"
        onClick={() => {
          if (course && module) push({ type: "quiz", course, module });
        }}
        title={t("common.quiz")}
      >
        {t("common.quiz")}
      </Button>
      <Button
        variant="secondary"
        size="sm"
        onClick={() => {
          if (course) push({ type: "review", course });
        }}
        title={t("common.review")}
      >
        {t("common.review")}
      </Button>
    </>
  );
}

function CardsButtonInline() {
  const { t } = useTranslation();
  const { course } = useCurrentLesson();
  const courses = useCourseStore((s) => s.courses);
  const push = useViewStore((s) => s.push);

  return (
    <Button
      variant="secondary"
      size="sm"
      onClick={() => {
        if (!course) return;
        const found = courses.find((c) => c.id === course.id);
        if (found) push({ type: "userCardReview", course: found });
      }}
      title={t("lesson.reviewFlashcards")}
    >
      {t("icons.cards")} {t("lesson.cards")}
    </Button>
  );
}

function ProgressBadgeInline() {
  const { course } = useCurrentLesson();
  const completedCount = useCompletionStore((s) =>
    course ? countCompleted(s.completed, course.id) : 0,
  );
  const totalModules = course ? course.modules.length : 0;

  if (totalModules === 0) return null;

  return (
    <div className="flex items-center gap-1.5 shrink-0">
      <div className="w-12 h-1.5 rounded-full overflow-hidden bg-gray-700">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{
            width: `${(completedCount / totalModules) * 100}%`,
            background:
              completedCount === totalModules
                ? "linear-gradient(90deg, #22c55e, #16a34a)"
                : "linear-gradient(90deg, #6366f1, #818cf8)",
          }}
        />
      </div>
      <span className="text-xs text-gray-400 tabular-nums">
        {completedCount}/{totalModules}
      </span>
    </div>
  );
}

function SearchCourseButtonInline() {
  const { t } = useTranslation();
  const setSearchCourseOpen = useLessonUIStore((s) => s.setSearchCourseOpen);

  return (
    <Button
      variant="secondary"
      size="sm"
      onClick={() => setSearchCourseOpen(true)}
      title={t("lesson.searchCourse")}
    >
      {t("icons.search")}
    </Button>
  );
}

export default function LessonToolbar() {
  const { t } = useTranslation();
  const focusMode = useSettingsStore((s) => s.focusMode);
  const toggleFocusMode = useSettingsStore((s) => s.toggleFocusMode);
  const showPomodoro = useLessonUIStore((s) => s.showPomodoro);
  const togglePomodoro = useLessonUIStore((s) => s.togglePomodoro);
  const showTools = useLessonUIStore((s) => s.showTools);
  const toggleTools = useLessonUIStore((s) => s.toggleTools);
  const toggleSections = useSettingsStore((s) => s.toggleSections);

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
        const views = useViewStore.getState().views;
        const v = views[views.length - 1];
        if (v && v.type === "lesson") {
          useViewStore
            .getState()
            .push({ type: "quiz", course: v.course, module: v.module });
        }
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
      <div className="sticky top-0 z-40 bg-gray-800 border-b border-gray-700 px-2 md:px-4 py-1.5 flex items-center gap-1.5 shrink-0 overflow-x-auto">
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
    );
  }

  return (
    <div className="sticky top-0 z-40 bg-gray-800 border-b border-gray-700 px-2 md:px-4 py-1.5 flex items-center gap-1 md:gap-2 shrink-0 overflow-x-auto md:overflow-visible">
      <FontSizeControl />
      <div className="h-3 w-px bg-gray-600 shrink-0 hidden md:block" />
      <ThemeControlInline />
      <div className="h-3 w-px bg-gray-600 shrink-0 hidden md:block" />
      <BookmarkButtonInline />
      <div className="h-3 w-px bg-gray-600 shrink-0 hidden md:block" />
      <Button
        variant="toggle"
        size="sm"
        onClick={toggleSections}
        title={t("lesson.sections")}
      >
        ☰
      </Button>
      <div className="h-3 w-px bg-gray-600 shrink-0 hidden md:block" />
      <Button
        variant={showTools ? "toggleActive" : "toggle"}
        size="sm"
        onClick={toggleTools}
        title={t("lesson.toggleStudyTools")}
      >
        {t("lesson.tools")}
      </Button>
      <div className="h-3 w-px bg-gray-600 shrink-0 hidden md:block" />
      <SearchCourseButtonInline />
      <div className="h-3 w-px bg-gray-600 shrink-0 hidden md:block" />
      <CardsButtonInline />
      <div className="h-3 w-px bg-gray-600 shrink-0 hidden md:block" />
      <QuizReviewButtonsInline />
      <div className="h-3 w-px bg-gray-600 shrink-0 hidden md:block" />
      <ProgressBadgeInline />
      <div className="ml-auto flex items-center gap-1">
        <div className="h-3 w-px bg-gray-600 shrink-0 hidden md:block" />
        <Button variant="toggle" size="sm" onClick={toggleFocusMode}>
          {t("lesson.focusModeOff")}
        </Button>
        <Button
          variant={showPomodoro ? "toggleActive" : "toggle"}
          size="sm"
          onClick={togglePomodoro}
        >
          {t("icons.pomodoro")}
        </Button>
      </div>
    </div>
  );
}
