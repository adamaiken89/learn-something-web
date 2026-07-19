import { Check, ChevronDown, ChevronRight, Circle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import type { ModuleMeta, Section } from "../../lib/types";
import { useBookmarksStore } from "../../stores/bookmarksStore";
import { useCompletionStore } from "../../stores/completionStore";
import { useLessonUIStore } from "../../stores/lessonUIStore";
import { useLessonViewStore } from "../../stores/lessonViewStore";
import { headingId } from "./lessonHelpers";
import SectionRow from "./SectionRow";

interface Props {
  courseId: string;
  moduleId: string;
  moduleName: string;
  modules: ModuleMeta[];
  onScrollToSection: (sectionId: string) => void;
  onModuleSelect: (mod: ModuleMeta, sectionID?: string) => void;
}

export default function NavigationSectionsTab({
  courseId,
  moduleId,
  moduleName,
  modules,
  onScrollToSection,
  onModuleSelect,
}: Props) {
  const { t } = useTranslation();
  const [expandedModules, setExpandedModules] = useState<Set<string>>(
    new Set([moduleId]),
  );
  const [allSections, setAllSections] = useState<Record<string, Section[]>>({});
  const sectionsRef = useRef<HTMLDivElement>(null);
  const activeModRef = useRef<HTMLButtonElement>(null);

  const visibleSection = useLessonUIStore((s) => s.visibleSection);
  const currentSections = useLessonViewStore((s) => s.sections);
  const completed = useCompletionStore((s) => s.completed);
  const bookmarks =
    useBookmarksStore((s) => s.byModule[`${courseId}:${moduleId}`]) ?? [];

  useEffect(() => {
    setExpandedModules((prev) => {
      if (prev.has(moduleId)) return prev;
      return new Set(prev).add(moduleId);
    });
  }, [moduleId]);

  useEffect(() => {
    activeModRef.current?.scrollIntoView({ block: "nearest" });
  }, [moduleId]);

  useEffect(() => {
    if (!visibleSection || !sectionsRef.current) return;
    const el = sectionsRef.current.querySelector(
      `[data-section-id="${visibleSection}"]`,
    );
    if (el) el.scrollIntoView({ block: "nearest" });
  }, [visibleSection]);

  // Set current module sections when they change
  useEffect(() => {
    if (currentSections.length > 0) {
      setAllSections((prev) => ({ ...prev, [moduleId]: currentSections }));
    }
  }, [currentSections, moduleId]);

  const toggleExpand = (modId: string) => {
    setExpandedModules((prev) => {
      const next = new Set(prev);
      if (next.has(modId)) next.delete(modId);
      else next.add(modId);
      return next;
    });
  };

  const handleToggleSectionBookmark = (sectionId: string, heading: string) => {
    const { toggle } = useBookmarksStore.getState();
    void toggle(courseId, moduleId, `${moduleName} – ${heading}`, sectionId);
  };

  const displaySections = (allSections[moduleId] ?? currentSections).filter(
    (s) =>
      s.level > 1 &&
      !["Drill", "Feynman Explain", "Reframe"].includes(s.heading),
  );

  return (
    <div className="overflow-y-auto flex-1" ref={sectionsRef}>
      {modules.map((mod) => {
        const isCurrent = mod.id === moduleId;
        const isExpanded = expandedModules.has(mod.id);
        const isCompleted = completed[`${courseId}:${mod.id}`] ?? false;

        return (
          <div key={mod.id}>
            <button
              ref={isCurrent ? activeModRef : undefined}
              onClick={() => {
                if (!isCurrent) {
                  onModuleSelect(mod);
                  toggleExpand(mod.id);
                  return;
                }
                onScrollToSection(headingId(mod.name));
              }}
              title={mod.name}
              className={`w-full text-left px-2 py-1.5 text-xs transition-colors flex items-start ${
                isCurrent
                  ? "bg-indigo-900/30 text-indigo-300"
                  : "text-slate-400 hover:bg-slate-700 hover:text-white"
              }`}
            >
              <span className="shrink-0 flex items-center pt-px">
                <span className="w-5 text-right text-[10px] tabular-nums text-slate-500">
                  {modules.indexOf(mod) + 1}
                </span>
                {isCompleted && (
                  <Check size={12} className="text-emerald-400 shrink-0" />
                )}
                {!isCompleted && (
                  <span className="w-3 flex justify-center text-slate-500">
                    <Circle
                      size={8}
                      className="text-slate-500 fill-slate-500 shrink-0"
                    />
                  </span>
                )}
                <span className="w-3 flex justify-center text-slate-500">
                  {isExpanded ? (
                    <ChevronDown size={12} />
                  ) : (
                    <ChevronRight size={12} />
                  )}
                </span>
              </span>
              <span className="flex-1 min-w-0 whitespace-normal leading-snug text-xs">
                {mod.name}
              </span>
            </button>
            {isExpanded && isCurrent && displaySections.length > 0 && (
              <div>
                {displaySections.map((s) => (
                  <SectionRow
                    key={s.id}
                    section={s}
                    isActive={s.id === visibleSection}
                    isBookmarked={bookmarks.some((b) => b.sectionID === s.id)}
                    onScrollTo={() => onScrollToSection(s.id)}
                    onToggleBookmark={() =>
                      handleToggleSectionBookmark(s.id, s.heading)
                    }
                  />
                ))}
              </div>
            )}
            {isExpanded && isCurrent && displaySections.length === 0 && (
              <div className="p-4 text-center text-xs text-slate-500">
                {t("lesson.noSections")}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
