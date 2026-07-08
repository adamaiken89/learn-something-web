import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { loadLesson } from "../api";
import LessonContentViewer from "../components/lesson/LessonContentViewer";
import LessonToolbar from "../components/lesson/LessonToolbar";
import NotePopover from "../components/lesson/NotePopover";
import SectionsPanel from "../components/lesson/SectionsPanel";
import SelectionToolbar from "../components/lesson/SelectionToolbar";
import ModuleSwitcher from "../components/ModuleSwitcher";
import StudyTools from "../components/StudyTools";
import { useLessonNav } from "../hooks/useLessonNav";
import { useNotePopoverOnClick } from "../hooks/useNotePopoverOnClick";
import { useNotes } from "../hooks/useNotes";
import { useSelection } from "../hooks/useSelection";
import { useShortcuts } from "../hooks/useShortcuts";
import PageContent from "../layouts/PageContent";
import PageHeader from "../layouts/PageHeader";
import PageLayout from "../layouts/PageLayout";
import { parseLessonMarkdown } from "../lib/lessonMetadata";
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

export default function LessonPage({
  course,
  module,
  onBack,
}: LessonFeatureProps) {
  const { t } = useTranslation();
  const push = useViewStore((s) => s.push);
  const setContent = useLessonViewStore((s) => s.setContent);
  const setLoading = useLessonViewStore((s) => s.setLoading);
  const setCourseId = useLessonViewStore((s) => s.setCourseId);
  const setModuleId = useLessonViewStore((s) => s.setModuleId);
  const setH1 = useLessonViewStore((s) => s.setH1);
  const setMeta = useLessonViewStore((s) => s.setMeta);
  const setBodyContent = useLessonViewStore((s) => s.setBodyContent);
  const sections = useLessonViewStore((s) => s.sections);
  const scrollToSection = useLessonViewStore((s) => s.scrollToSection);
  const loading = useLessonViewStore((s) => s.loading);

  const transitionStyle = useSettingsStore((s) => s.transitionStyle);
  const showSections = useSettingsStore((s) => s.showSections);

  const [animClass, setAnimClass] = useState("");
  const [contentKey, setContentKey] = useState(0);
  const prevModuleRef = useRef(module);
  const showTools = useLessonUIStore((s) => s.showTools);
  const toggleTools = useLessonUIStore((s) => s.toggleTools);

  const nav = useLessonNav(course, module);
  const contentRef = useLessonViewStore((s) => s.contentRef);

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

  useShortcuts("lesson", lessonHandlers);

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
    setCourseId,
    setModuleId,
    setH1,
    setMeta,
    setBodyContent,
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

  if (loading) {
    return (
      <PageLayout>
        <PageHeader onBack={onBack} backLabel={course.displayName} />
        <PageContent>
          <div className="p-8 text-center text-gray-400">
            {t("lesson.loadingLesson")}
          </div>
        </PageContent>
      </PageLayout>
    );
  }

  return (
    <PageLayout>
      <PageHeader
        onBack={onBack}
        backLabel={course.displayName}
        center={
          <ModuleSwitcher
            modules={course.modules}
            currentModuleId={module.id}
            onSelect={(m) => push({ type: "lesson", course, module: m })}
          />
        }
        toolbar={<LessonToolbar />}
      />
      <PageContent className="px-0 py-0 pb-14 md:pb-0">
        <div className="flex flex-1 min-h-0 relative">
          {showTools && <StudyTools onClose={toggleTools} />}
          <div
            key={contentKey}
            className={`flex flex-col flex-1 min-h-0 min-w-0 ${animClass || ""}`}
          >
            <LessonContentViewer />
          </div>
          <SelectionToolbar />
          <NotePopover />
        </div>
      </PageContent>

      {showSections && sections.length > 0 && (
        <div className="fixed right-4 top-1/2 -translate-y-1/2 z-50 overflow-visible pointer-events-none hidden md:block">
          <div className="pointer-events-auto">
            <SectionsPanel
              sections={sections}
              courseId={course.id}
              moduleId={module.id}
              moduleName={module.name}
              hasPrev={nav.hasPrev}
              hasNext={nav.hasNext}
              onGoPrev={nav.goPrev}
              onGoNext={nav.goNext}
              onScrollToSection={scrollToSection}
              onClose={() => useSettingsStore.getState().toggleSections()}
            />
          </div>
        </div>
      )}

      {showSections && sections.length > 0 && (
        <div className="md:hidden fixed inset-x-0 bottom-0 z-50">
          <SectionsPanel
            sections={sections}
            courseId={course.id}
            moduleId={module.id}
            moduleName={module.name}
            hasPrev={nav.hasPrev}
            hasNext={nav.hasNext}
            onGoPrev={nav.goPrev}
            onGoNext={nav.goNext}
            onScrollToSection={scrollToSection}
            onClose={() => useSettingsStore.getState().toggleSections()}
          />
        </div>
      )}
    </PageLayout>
  );
}
