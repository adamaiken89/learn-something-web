import { useTranslation } from "react-i18next";

import { useIsMobile } from "../hooks/useIsMobile";
import { useSearchOverlay } from "../hooks/useSearchOverlay";
import { useCourseStore } from "../stores/courseStore";
import CourseFilterChips from "./CourseFilterChips";
import SearchResultItem from "./SearchResultItem";

interface SearchOverlayProps {
  initialCourseIDs?: string[];
  onClose: () => void;
}

export default function SearchOverlay({ initialCourseIDs, onClose }: SearchOverlayProps) {
  const { t } = useTranslation();
  const courses = useCourseStore((s) => s.courses);
  const isMobile = useIsMobile();

  const {
    query,
    setQuery,
    results,
    loading,
    courseFilters,
    selectedIdx,
    inputRef,
    resultsRef,
    closing,
    handleClose,
    handleKeyDown,
    handleSelectionChange,
    navigate,
    groupedResults,
  } = useSearchOverlay({ initialCourseIDs, onClose });

  const inner = (
    <div
      className={`relative bg-gray-800 border border-gray-700 shadow-2xl w-full ${
        isMobile ? "h-full rounded-none border-0 flex flex-col" : "rounded-xl max-w-lg mx-4"
      } ${closing ? "anim-pop-out" : "anim-pop-in"}`}
      onKeyDown={handleKeyDown}
    >
      <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-700 shrink-0">
        <span className="text-gray-400 text-base">{t("icons.search")}</span>
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={
            courseFilters.length > 0
              ? t("search.placeholderFiltered", {
                  count: courseFilters.length,
                })
              : t("search.placeholder")
          }
          className="flex-1 bg-transparent text-base text-gray-200 placeholder-gray-500 outline-none focus:ring-0 min-w-0"
        />
        {loading && <span className="text-xs text-gray-500">...</span>}
        {!isMobile && (
          <button
            onClick={handleClose}
            className="text-xs text-gray-500 hover:text-gray-300 px-2 min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label={t("common.close")}
          >
            ESC
          </button>
        )}
      </div>

      <CourseFilterChips
        allCourses={courses}
        selectedIDs={courseFilters}
        onSelectionChange={handleSelectionChange}
        onEscape={() => inputRef.current?.focus()}
      />

      <div className={`overflow-y-auto flex-1 ${isMobile ? "" : "max-h-96"}`} ref={resultsRef}>
        {results.length > 0 && (
          <div className="px-2 py-1 text-[10px] text-gray-500 border-b border-gray-700">
            {t("search.results", { count: results.length })}
          </div>
        )}
        {results.length === 0 && query.trim() && !loading && (
          <div className="px-4 py-8 text-center text-sm text-gray-500">{t("search.noResults")}</div>
        )}
        {Array.from(groupedResults.entries()).map(([courseID, group]) => (
          <div key={courseID}>
            <div className="px-3 py-1.5 text-[11px] font-medium text-gray-400 bg-gray-800 border-b border-gray-700/50 sticky top-0 z-[1]">
              {group.courseName}
            </div>
            {group.items.map(({ r, idx }) => (
              <SearchResultItem
                key={`${r.type}:${r.courseID}:${r.moduleID}:${idx}`}
                result={r}
                query={query}
                isActive={selectedIdx === idx}
                onNavigate={() => {
                  navigate(r.courseID, r.moduleID, r.sectionID);
                  handleClose();
                }}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );

  if (isMobile) {
    return (
      <div
        className={`fixed inset-0 z-[100] bg-gray-800 flex flex-col pt-safe-top ${closing ? "anim-overlay-out" : "anim-overlay-in"}`}
      >
        <button
          onClick={handleClose}
          className="absolute top-2 right-2 z-10 min-h-[44px] min-w-[44px] flex items-center justify-center text-gray-300 hover:text-white"
          aria-label={t("common.close")}
        >
          ✕
        </button>
        {inner}
      </div>
    );
  }

  return (
    <div
      className={`fixed inset-0 z-[100] flex items-start justify-center pt-20 ${closing ? "anim-overlay-out" : "anim-overlay-in"}`}
    >
      <div className="fixed inset-0 bg-black/50" onClick={handleClose} />
      {inner}
    </div>
  );
}
