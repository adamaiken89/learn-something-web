import { useMemo, useState } from "react";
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
import type { Theme } from "../../themes";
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

const THEME_LABELS: Record<Theme, string> = {
  dark: "settings.themes.dark",
  oled: "settings.themes.oled",
  nord: "settings.themes.nord",
  sepia: "settings.themes.sepia",
  gruvbox: "settings.themes.gruvbox",
  light: "settings.themes.light",
  "solarized-dark": "settings.themes.solarized",
  catppuccin: "settings.themes.catppuccin",
  dracula: "settings.themes.dracula",
  "tokyo-night": "settings.themes.tokyoNight",
  "rose-pine": "settings.themes.rosePine",
  everforest: "settings.themes.everforest",
  notebook: "settings.themes.notebook",
  "one-dark": "settings.themes.oneDark",
  terminal: "settings.themes.terminal",
  monokai: "settings.themes.monokai",
  monochrome: "settings.themes.monochrome",
  "night-owl": "settings.themes.nightOwl",
};

const THEME_ICONS: Record<Theme, string> = {
  dark: "icons.themeDark",
  oled: "icons.themeOled",
  nord: "icons.themeNord",
  sepia: "icons.themeSepia",
  gruvbox: "icons.themeGruvbox",
  light: "icons.themeLight",
  "solarized-dark": "icons.themeSolarized",
  catppuccin: "icons.themeCatppuccin",
  dracula: "icons.themeDracula",
  "tokyo-night": "icons.themeTokyoNight",
  "rose-pine": "icons.themeRosePine",
  everforest: "icons.themeEverforest",
  notebook: "icons.themeNotebook",
  "one-dark": "icons.themeOneDark",
  terminal: "icons.themeTerminal",
  monokai: "icons.themeMonokai",
  monochrome: "icons.themeMonochrome",
  "night-owl": "icons.themeNightOwl",
};

function ThemeControlInline() {
  const { t } = useTranslation();
  const theme = useSettingsStore((s) => s.theme);
  const cycleTheme = useSettingsStore((s) => s.cycleTheme);

  return (
    <Button
      variant="secondary"
      size="sm"
      onClick={cycleTheme}
      title={`${t("settings.readingTheme")}: ${t(THEME_LABELS[theme])}`}
    >
      {t(THEME_ICONS[theme])}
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
      className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-gray-200 hover:bg-gray-800 rounded-lg transition-colors"
    >
      <span className="w-5 text-center text-indigo-400">{icon}</span>
      <span>{label}</span>
    </button>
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
  const [showMore, setShowMore] = useState(false);
  const focusMode = useSettingsStore((s) => s.focusMode);
  const toggleFocusMode = useSettingsStore((s) => s.toggleFocusMode);
  const showPomodoro = useLessonUIStore((s) => s.showPomodoro);
  const togglePomodoro = useLessonUIStore((s) => s.togglePomodoro);
  const showTools = useLessonUIStore((s) => s.showTools);
  const toggleTools = useLessonUIStore((s) => s.toggleTools);
  const toggleSections = useSettingsStore((s) => s.toggleSections);
  const fontSize = useSettingsStore((s) => s.fontSize);
  const theme = useSettingsStore((s) => s.theme);

  // Mobile nav state
  const { course: curCourse, module: curModule } = useCurrentLesson();
  const curIdx =
    curCourse && curModule
      ? curCourse.modules.findIndex((m) => m.id === curModule.id)
      : -1;
  const hasPrev = curIdx > 0;
  const hasNext = curIdx < (curCourse?.modules.length ?? 0) - 1;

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
    <>
      {/* Desktop: full row, no scroll */}
      <div className="sticky top-0 z-40 bg-gray-800 border-b border-gray-700 px-2 md:px-4 py-1.5 hidden md:flex items-center gap-1 md:gap-2 shrink-0">
        <FontSizeControl />
        <div className="h-3 w-px bg-gray-600 shrink-0" />
        <ThemeControlInline />
        <div className="h-3 w-px bg-gray-600 shrink-0" />
        <BookmarkButtonInline />
        <div className="h-3 w-px bg-gray-600 shrink-0" />
        <Button
          variant="toggle"
          size="sm"
          onClick={toggleSections}
          title={t("lesson.sections")}
        >
          ☰
        </Button>
        <div className="h-3 w-px bg-gray-600 shrink-0" />
        <Button
          variant={showTools ? "toggleActive" : "toggle"}
          size="sm"
          onClick={toggleTools}
          title={t("lesson.toggleStudyTools")}
        >
          {t("lesson.tools")}
        </Button>
        <div className="h-3 w-px bg-gray-600 shrink-0" />
        <SearchCourseButtonInline />
        <div className="h-3 w-px bg-gray-600 shrink-0" />
        <CardsButtonInline />
        <div className="h-3 w-px bg-gray-600 shrink-0" />
        <QuizReviewButtonsInline />
        <div className="h-3 w-px bg-gray-600 shrink-0" />
        <ProgressBadgeInline />
        <div className="ml-auto flex items-center gap-1">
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

      {/* Mobile: 4-icon primary row + expandable bottom sheet */}
      <div className="sticky top-0 z-40 bg-gray-800 border-b border-gray-700 md:hidden">
        <div className="flex items-center justify-between px-2 py-1.5">
          <div className="flex items-center gap-0.5">
            <Button
              variant="toggle"
              size="sm"
              onClick={toggleSections}
              title={t("lesson.sections")}
            >
              ☰
            </Button>
            <Button
              variant="secondary"
              size="sm"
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
          <Button
            variant={showMore ? "toggleActive" : "toggle"}
            size="sm"
            onClick={() => setShowMore((v) => !v)}
            title={t("lesson.more")}
          >
            ⋮
          </Button>
        </div>
      </div>

      {/* Mobile expandable bottom sheet */}
      {showMore && (
        <>
          <div
            className="fixed inset-0 z-50 bg-black/50"
            onClick={() => setShowMore(false)}
          />
          <div className="fixed bottom-0 left-0 right-0 z-50 bg-gray-900 border-t border-gray-700 rounded-t-2xl max-h-[55vh] overflow-y-auto pb-6">
            <div className="w-10 h-1 bg-gray-600 rounded-full mx-auto mt-2 mb-1" />
            <div className="px-4 py-2 space-y-0.5">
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

            <div className="h-px bg-gray-700 mx-4 my-2" />

            <div className="px-4 py-1 space-y-0.5">
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    useSettingsStore.getState().decFontSize();
                    setShowMore(false);
                  }}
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
                  onClick={() => {
                    useSettingsStore.getState().incFontSize();
                    setShowMore(false);
                  }}
                  title={t("lesson.increaseFontSize")}
                >
                  A+
                </Button>
                <div className="h-4 w-px bg-gray-600 shrink-0" />
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    useSettingsStore.getState().cycleTheme();
                    setShowMore(false);
                  }}
                  title={t("settings.readingTheme")}
                >
                  ◉ {theme}
                </Button>
              </div>
              <div className="flex items-center gap-2 mt-1">
                <Button
                  variant={focusMode ? "toggleActive" : "toggle"}
                  size="sm"
                  onClick={() => {
                    toggleFocusMode();
                    setShowMore(false);
                  }}
                >
                  {focusMode
                    ? t("lesson.focusModeOn")
                    : t("lesson.focusModeOff")}
                </Button>
                <Button
                  variant={showPomodoro ? "toggleActive" : "toggle"}
                  size="sm"
                  onClick={() => {
                    togglePomodoro();
                    setShowMore(false);
                  }}
                >
                  {t("icons.pomodoro")}
                </Button>
              </div>
            </div>

            <div className="h-px bg-gray-700 mx-4 my-2" />

            <div className="px-4 py-1 space-y-0.5">
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    const views = useViewStore.getState().views;
                    const v = views[views.length - 1];
                    if (v && v.type === "lesson")
                      useViewStore.getState().push({
                        type: "quiz",
                        course: v.course,
                        module: v.module,
                      });
                    setShowMore(false);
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
              <ProgressBadgeInline />
            </div>
          </div>
        </>
      )}
    </>
  );
}
