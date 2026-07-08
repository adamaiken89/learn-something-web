import { useTranslation } from "react-i18next";

import type { Section } from "../../lib/types";
import { useBookmarksStore } from "../../stores/bookmarksStore";
import { useLessonUIStore } from "../../stores/lessonUIStore";

interface SectionRowProps {
  section: Section;
  isActive: boolean;
  isBookmarked: boolean;
  onScrollTo: () => void;
  onToggleBookmark: () => void;
}

const LEVEL_COLORS = [
  "#a5b4fc",
  "#818cf8",
  "#6366f1",
  "#4f46e5",
  "#4338ca",
  "#3730a3",
];

function SectionRow({
  section,
  isActive,
  isBookmarked,
  onScrollTo,
  onToggleBookmark,
}: SectionRowProps) {
  const { t } = useTranslation();
  const levelColor = LEVEL_COLORS[Math.min(section.level - 1, 5)];

  return (
    <button
      data-section-id={section.id}
      onClick={onScrollTo}
      className="w-full text-left px-2.5 py-0.5 text-xs transition-colors hover:bg-gray-750"
      style={{
        paddingLeft: `${(section.level - 1) * 16 + 10}px`,
        backgroundColor: isActive ? "#4f46e5" : "transparent",
        color: isActive ? "#e0e7ff" : levelColor,
      }}
    >
      <div className="flex items-start gap-0.5">
        <span className="flex-1 whitespace-normal break-words min-w-0">
          {section.heading}
        </span>
        <span
          onClick={(e) => {
            e.stopPropagation();
            onToggleBookmark();
          }}
          className="shrink-0 cursor-pointer"
          style={{
            color: isBookmarked ? "#fbbf24" : isActive ? "#e0e7ff" : "#4b5563",
          }}
          title={
            isBookmarked
              ? t("lesson.removeBookmark")
              : t("lesson.bookmarkSection")
          }
        >
          {isBookmarked ? "★" : "☆"}
        </span>
      </div>
    </button>
  );
}

interface SectionsPanelProps {
  sections: Section[];
  courseId: string;
  moduleId: string;
  moduleName: string;
  hasPrev: boolean;
  hasNext: boolean;
  onGoPrev: () => void;
  onGoNext: () => void;
  onScrollToSection: (sectionId: string) => void;
  onClose: () => void;
}

export default function SectionsPanel({
  sections,
  courseId,
  moduleId,
  moduleName,
  hasPrev,
  hasNext,
  onGoPrev,
  onGoNext,
  onScrollToSection,
  onClose,
}: SectionsPanelProps) {
  const { t } = useTranslation();
  const bookmarksStore = useBookmarksStore();
  const bookmarks = bookmarksStore.byModule[`${courseId}:${moduleId}`] ?? [];

  const handleToggleSectionBookmark = (sectionId: string, heading: string) => {
    void bookmarksStore.toggle(
      courseId,
      moduleId,
      `${moduleName} – ${heading}`,
      sectionId,
    );
  };

  if (sections.length === 0) return null;

  const panelContent = (
    <div className="flex flex-col h-full">
      <div className="shrink-0 px-2.5 py-1.5 border-b border-gray-700 flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-indigo-400 shrink-0">
          {t("lesson.sections")}
        </span>
        <div className="flex items-center gap-1 min-w-0">
          <span className="text-[10px] text-gray-500 shrink-0">
            {sections.length}
          </span>
          <button
            onClick={onClose}
            className="px-2 py-0.5 text-xs rounded bg-indigo-600 text-white"
          >
            →
          </button>
        </div>
      </div>
      <div className="shrink-0 flex border-b border-gray-700">
        <button
          onClick={onGoPrev}
          disabled={!hasPrev}
          className={`flex-1 text-xs py-0.5 transition-colors ${
            hasPrev
              ? "text-gray-400 hover:text-white hover:bg-gray-700"
              : "text-gray-600 cursor-not-allowed"
          }`}
          title={t("lesson.prevModule")}
        >
          ◀
        </button>
        <button
          onClick={onGoNext}
          disabled={!hasNext}
          className={`flex-1 text-xs py-0.5 transition-colors ${
            hasNext
              ? "text-gray-400 hover:text-white hover:bg-gray-700"
              : "text-gray-600 cursor-not-allowed"
          }`}
          title={t("lesson.nextModule")}
        >
          ▶
        </button>
      </div>
      <div className="overflow-y-auto flex-1">
        {sections.map((s) => (
          <SectionRow
            key={s.id}
            section={s}
            isActive={s.id === useLessonUIStore.getState().visibleSection}
            isBookmarked={bookmarks.some((b) => b.sectionID === s.id)}
            onScrollTo={() => onScrollToSection(s.id)}
            onToggleBookmark={() =>
              handleToggleSectionBookmark(s.id, s.heading)
            }
          />
        ))}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop: floating right panel */}
      <div className="hidden md:block w-64 bg-gray-800 border border-gray-700 rounded-lg shadow-xl max-h-[70vh] overflow-hidden">
        {panelContent}
      </div>
      {/* Mobile: bottom sheet */}
      <div className="md:hidden fixed inset-x-0 bottom-0 z-50 bg-gray-800 border-t border-gray-700 rounded-t-xl shadow-2xl max-h-[50vh] overflow-hidden animate-slide-up">
        {panelContent}
      </div>
    </>
  );
}
