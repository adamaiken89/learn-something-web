import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { loadLesson } from "../api";
import LessonContentViewer from "../components/lesson/LessonContentViewer";
import LessonToolbar from "../components/lesson/LessonToolbar";
import LessonWarmUpBar from "../components/lesson/LessonWarmUpBar";
import NavigationPanel from "../components/lesson/NavigationPanel";
import NotePopover from "../components/lesson/NotePopover";
import ProgressBadge from "../components/lesson/ProgressBadge";
import SelectionToolbar from "../components/lesson/SelectionToolbar";
import ModuleSwitcher from "../components/ModuleSwitcher";
import StudyTools from "../components/StudyTools";
import { useIsMobile } from "../hooks/useIsMobile";
import { useLastSession } from "../hooks/useLastSession";
import { useLessonNav } from "../hooks/useLessonNav";
import { useNotePopoverOnClick } from "../hooks/useNotePopoverOnClick";
import { useNotes } from "../hooks/useNotes";
import { useSelection } from "../hooks/useSelection";
import { useShortcuts } from "../hooks/useShortcuts";
import PageContent from "../layouts/PageContent";
import PageHeader from "../layouts/PageHeader";
import PageLayout from "../layouts/PageLayout";
import { extractSections, parseLessonMarkdown } from "../lib/lessonMetadata";
import type { Course, ModuleMeta } from "../lib/types";
import { useLessonUIStore } from "../stores/lessonUIStore";
import { useLessonViewStore } from "../stores/lessonViewStore";
import { useSelectionStore } from "../stores/selectionStore";
import { useSettingsStore } from "../stores/settingsStore";
import { useViewStore } from "../stores/viewStore";

interface LessonFeatureProps {
  course: Course;
  module: ModuleMeta;
  onBack: () => void;
}

export default function LessonPage({ course, module, onBack }: LessonFeatureProps) {
  const { t } = useTranslation();
  const push = useViewStore((s) => s.push);
  const setContent = useLessonViewStore((s) => s.setContent);
  const setLoading = useLessonViewStore((s) => s.setLoading);
  const setCourseId = useLessonViewStore((s) => s.setCourseId);
  const setModuleId = useLessonViewStore((s) => s.setModuleId);
  const setH1 = useLessonViewStore((s) => s.setH1);
  const setMeta = useLessonViewStore((s) => s.setMeta);
  const setBodyContent = useLessonViewStore((s) => s.setBodyContent);
  const setSections = useLessonViewStore((s) => s.setSections);
  const sections = useLessonViewStore((s) => s.sections);
  const scrollToSection = useLessonViewStore((s) => s.scrollToSection);
  const loading = useLessonViewStore((s) => s.loading);

  const transitionStyle = useSettingsStore((s) => s.transitionStyle);
  const showSections = useSettingsStore((s) => s.showSections);

  const [animClass, setAnimClass] = useState("");
  const [contentKey, setContentKey] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const prevModuleRef = useRef(module);
  const showTools = useLessonUIStore((s) => s.showTools);
  const toggleTools = useLessonUIStore((s) => s.toggleTools);

  const contentRef = useLessonViewStore((s) => s.contentRef);

  const scrollToTop = useCallback(() => {
    const el = contentRef.current;
    if (!el) return;
    el.scrollTo({ top: 0, behavior: "smooth" });
  }, [contentRef]);

  // Selection + annotation hooks
  useSelection(contentRef);
  const { notes } = useNotes(course.id, module.id);
  useNotePopoverOnClick(
    contentRef,
    notes,
    useSelectionStore((s) => s.setSelectedHighlight),
    useSelectionStore((s) => s.handleTextSelection),
  );

  const lessonHandlers = useMemo(
    () => ({
      toggleSections: () => useSettingsStore.getState().toggleSections(),
      prevModule: () => {
        const v = useViewStore.getState().views;
        const lv = v[v.length - 1];
        if (!lv || lv.type !== "lesson") return;
        const idx = lv.course.modules.findIndex((m) => m.id === lv.module.id);
        if (idx > 0) {
          useViewStore.getState().push({
            type: "lesson",
            course: lv.course,
            module: lv.course.modules[idx - 1],
          });
        }
      },
      nextModule: () => {
        const v = useViewStore.getState().views;
        const lv = v[v.length - 1];
        if (!lv || lv.type !== "lesson") return;
        const idx = lv.course.modules.findIndex((m) => m.id === lv.module.id);
        if (idx < lv.course.modules.length - 1) {
          useViewStore.getState().push({
            type: "lesson",
            course: lv.course,
            module: lv.course.modules[idx + 1],
          });
        }
      },
    }),
    [],
  );

  const isMobile = useIsMobile();

  useShortcuts("lesson", lessonHandlers);
  useLastSession(course, module);

  const { hasPrev, goPrev, hasNext, goNext } = useLessonNav(course, module);

  useEffect(() => {
    setCourseId(course.id);
    setModuleId(module.id);
    setLoading(true);
    void loadLesson(course.id, module.id)
      .then((content) => {
        const parsed = parseLessonMarkdown(content);
        setContent(content);
        setH1(parsed.h1);
        setMeta(parsed.meta);
        setBodyContent(parsed.bodyContent);
        setSections(extractSections(parsed.bodyContent));
        setLoading(false);
      })
      .catch(() => {
        setContent("# Error loading lesson");
        setLoading(false);
      });
  }, [
    course.id,
    module.id,
    setContent,
    setLoading,
    setH1,
    setMeta,
    setBodyContent,
    setSections,
    setCourseId,
    setModuleId,
  ]);

  useEffect(() => {
    const prev = prevModuleRef.current;
    prevModuleRef.current = module;
    if (transitionStyle === "none" || !prev || prev.id === module.id) return;

    const prevIdx = course.modules.findIndex((m) => m.id === prev.id);
    const currIdx = course.modules.findIndex((m) => m.id === module.id);
    const direction = prevIdx === -1 || currIdx >= prevIdx ? "forward" : "back";

    const classMap: Record<string, { forward: string; back: string }> = {
      fade: { forward: "anim-fade", back: "anim-fade" },
      slide: { forward: "anim-slide-right", back: "anim-slide-left" },
      flip: { forward: "anim-flip", back: "anim-flip" },
    };

    const cls = classMap[transitionStyle]?.[direction] ?? "";
    if (!cls) return;

    setContentKey((k) => k + 1);
    setAnimClass(cls);
    const timer = setTimeout(() => setAnimClass(""), 500);
    return () => clearTimeout(timer);
  }, [module, course.modules, transitionStyle]);

  useEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    const onScroll = () => setScrolled(el.scrollTop > 60);
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [contentRef]);

  useLayoutEffect(() => {
    if (window.innerWidth < 768) {
      useSettingsStore.getState().setRightPanel(false);
      useSettingsStore.setState({ showSections: false });
    }
  }, []);

  if (loading) {
    return (
      <PageLayout>
        <PageHeader onBack={onBack} backLabel={course.displayName} />
        <PageContent>
          <div className="p-8 text-center text-slate-400">{t("lesson.loadingLesson")}</div>
        </PageContent>
      </PageLayout>
    );
  }

  return (
    <PageLayout>
      <PageHeader
        onBack={onBack}
        backLabel={course.displayName}
        collapsed={scrolled}
        hideHeaderActions
        center={
          <div className="hidden md:flex items-center gap-2 md:gap-3">
            <ModuleSwitcher
              modules={course.modules}
              currentModuleId={module.id}
              onSelect={(m) => push({ type: "lesson", course, module: m })}
            />
            <ProgressBadge />
          </div>
        }
        toolbar={<LessonToolbar />}
      />
      <PageContent noPadding>
        <div className={`flex flex-1 min-h-0 relative ${isMobile ? "pb-toolbar-mobile" : ""}`}>
          {showTools && <StudyTools onClose={toggleTools} />}
          <div
            key={contentKey}
            className={`flex flex-col flex-1 min-h-0 min-w-0 relative group ${animClass || ""}`}
          >
            {hasPrev && (
              <button
                onClick={goPrev}
                className="hidden md:flex absolute left-0 top-1/2 -translate-y-1/2 z-20 w-6 h-32 items-center justify-center rounded-r-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 bg-slate-900/70 text-slate-300 hover:text-white hover:bg-slate-900/90"
                aria-label={t("lesson.prevModule")}
              >
                <ChevronLeft size={20} />
              </button>
            )}
            {hasNext && (
              <button
                onClick={goNext}
                className="hidden md:flex absolute right-0 top-1/2 -translate-y-1/2 z-20 w-6 h-32 items-center justify-center rounded-l-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 bg-slate-900/70 text-slate-300 hover:text-white hover:bg-slate-900/90"
                aria-label={t("lesson.nextModule")}
              >
                <ChevronRight size={20} />
              </button>
            )}
            <LessonWarmUpBar courseId={course.id} />
            <LessonContentViewer hasNext={hasNext} onNextChapter={goNext} />
          </div>
          <SelectionToolbar />
          <NotePopover />
        </div>
      </PageContent>
      <button
        onClick={scrollToTop}
        className={`scroll-to-top-btn hidden md:flex ${scrolled ? "visible" : ""}`}
        aria-label={t("lesson.scrollToTop")}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M18 15l-6-6-6 6" />
        </svg>
      </button>

      {showSections && sections.length > 0 && (
        <div className="fixed right-4 top-1/2 -translate-y-1/2 z-50 overflow-visible pointer-events-none hidden md:block">
          <div className="pointer-events-auto bg-slate-800 border border-slate-700/50 rounded-lg shadow-xl w-64 max-h-[70vh] overflow-hidden">
            <NavigationPanel
              courseId={course.id}
              moduleId={module.id}
              moduleName={module.name}
              modules={course.modules}
              onScrollToSection={scrollToSection}
              onModuleSelect={(mod, sectionID) =>
                push({ type: "lesson", course, module: mod, sectionID })
              }
            />
          </div>
        </div>
      )}

      {showSections && sections.length > 0 && (
        <div className="md:hidden fixed inset-x-0 bottom-0 z-50">
          <div className="bg-slate-800 border-t border-slate-700/50 rounded-t-xl shadow-2xl max-h-[50vh] overflow-hidden animate-slide-up safe-area-bottom">
            <NavigationPanel
              courseId={course.id}
              moduleId={module.id}
              moduleName={module.name}
              modules={course.modules}
              onScrollToSection={scrollToSection}
              onModuleSelect={(mod, sectionID) =>
                push({ type: "lesson", course, module: mod, sectionID })
              }
            />
          </div>
        </div>
      )}
    </PageLayout>
  );
}
