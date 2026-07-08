import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { loadLesson } from "../api";
import LessonContentViewer from "../components/lesson/LessonContentViewer";
import ModuleSwitcher from "../components/ModuleSwitcher";
import StudyTools from "../components/StudyTools";
import { Button } from "../components/ui";
import PageContent from "../layouts/PageContent";
import PageHeader from "../layouts/PageHeader";
import PageLayout from "../layouts/PageLayout";
import type { Course, ModuleMeta } from "../lib/types";
import { useLessonUIStore } from "../stores/lessonUIStore";
import { useLessonViewStore } from "../stores/lessonViewStore";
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
  const loading = useLessonViewStore((s) => s.loading);

  const transitionStyle = useSettingsStore((s) => s.transitionStyle);

  const [animClass, setAnimClass] = useState("");
  const [contentKey, setContentKey] = useState(0);
  const prevModuleRef = useRef(module);
  const showTools = useLessonUIStore((s) => s.showTools);
  const toggleTools = useLessonUIStore((s) => s.toggleTools);

  useEffect(() => {
    setCourseId(course.id);
    setModuleId(module.id);
    setLoading(true);
    void loadLesson(course.id, module.id)
      .then((content) => {
        setContent(content);
        setLoading(false);
      })
      .catch(() => {
        setContent("# Error loading lesson");
        setLoading(false);
      });
  }, [course.id, module.id, setContent, setLoading, setCourseId, setModuleId]);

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
        actions={
          <Button variant="ghost" size="sm" onClick={toggleTools}>
            {t("icons.hamburger")}
          </Button>
        }
      />
      <PageContent className="px-0 py-0">
        <div className="flex flex-1 min-h-0">
          {showTools && <StudyTools onClose={toggleTools} />}
          <div
            key={contentKey}
            className={`flex flex-col flex-1 min-h-0 ${animClass || ""}`}
          >
            <LessonContentViewer />
          </div>
        </div>
      </PageContent>
    </PageLayout>
  );
}
