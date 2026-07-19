import clsx from "clsx";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";
import type { PluggableList } from "unified";
import { useShallow } from "zustand/react/shallow";

import { useAutoCopy } from "../../hooks/useAutoCopy";
import { useCurrentLesson } from "../../hooks/useCurrentLesson";
import { useHighlights } from "../../hooks/useHighlights";
import { useLessonSearch } from "../../hooks/useLessonSearch";
import { useNotePopoverOnClick } from "../../hooks/useNotePopoverOnClick";
import { useNotes } from "../../hooks/useNotes";
import { useSelection } from "../../hooks/useSelection";
import { rehypeCloze } from "../../lib/rehype/rehypeCloze";
import { rehypeHighlightText } from "../../lib/rehype/rehypeHighlightText";
import type { Section } from "../../lib/types";
import { useHighlightsStore } from "../../stores/highlightsStore";
import { useLessonUIStore } from "../../stores/lessonUIStore";
import { useLessonViewStore } from "../../stores/lessonViewStore";
import { useSettingsStore } from "../../stores/settingsStore";
import { useViewStore } from "../../stores/viewStore";
import { THEME_TOKENS, themeToCSSVars } from "../../themes";
import ClozeBlank from "./ClozeBlank";
import { handleToggle } from "./LessonContentCompletionButton";
import LessonContentHeader from "./LessonContentHeader";
import { components as lessonComponents } from "./lessonHelpers";
import ViewerSearch from "./ViewerSearch";

function findVisibleHeading(
  container: HTMLElement,
  _sections: Section[],
): string | null {
  const headings = container.querySelectorAll("h1, h2, h3, h4, h5, h6");
  if (headings.length === 0) return null;
  const containerRect = container.getBoundingClientRect();
  const threshold = containerRect.top + 120;
  let bestId: string | null = null;
  for (const h of headings) {
    if (h.getBoundingClientRect().top <= threshold) {
      bestId = h.id;
    }
  }
  return bestId;
}

interface LessonContentViewerProps {
  hasNext?: boolean;
  onNextChapter?: () => void;
}

export default function LessonContentViewer({
  hasNext,
  onNextChapter,
}: LessonContentViewerProps) {
  const { t } = useTranslation();
  const contentRef = useLessonViewStore((s) => s.contentRef);
  const bodyContent = useLessonViewStore((s) => s.bodyContent);
  const sections = useLessonViewStore((s) => s.sections);
  const courseId = useLessonViewStore((s) => s.courseId);
  const moduleId = useLessonViewStore((s) => s.moduleId);
  const content = useLessonViewStore((s) => s.content);
  const [scrollPct, setScrollPct] = useState(0);
  const [hasCloze, setHasCloze] = useState(false);

  const { course, module } = useCurrentLesson();
  const push = useViewStore((s) => s.push);

  const search = useLessonSearch(contentRef, moduleId);
  const searchTrigger = useLessonViewStore((s) => s.searchTrigger);
  useEffect(() => {
    if (searchTrigger > 0) search.setSearchActive(true);
  }, [searchTrigger, search]);

  useEffect(() => {
    if (content) {
      setHasCloze(/\{[^}]+\}/.test(content));
    }
  }, [content]);

  const { contentWidth, fontSize, theme, focusMode } = useSettingsStore(
    useShallow((s) => ({
      contentWidth: s.contentWidth,
      fontSize: s.fontSize,
      theme: s.theme,
      focusMode: s.focusMode,
    })),
  );
  const themeVars = useMemo(() => themeToCSSVars(THEME_TOKENS[theme]), [theme]);

  const { notes } = useNotes(courseId, moduleId);
  useHighlights(courseId, moduleId);
  const selectionState = useSelection(contentRef);
  const { handleTextSelectionWithAutoCopy } = useAutoCopy(
    selectionState.handleTextSelection,
  );
  useNotePopoverOnClick(
    contentRef,
    notes,
    selectionState.setSelectedHighlight,
    selectionState.handleTextSelection,
  );

  const handleScroll = () => {
    const el = contentRef.current;
    if (!el) return;
    const id = findVisibleHeading(el, sections);
    useLessonUIStore.getState().setVisibleSection(id);
    const pct =
      el.scrollHeight > el.clientHeight
        ? Math.min(
            100,
            Math.round(
              (el.scrollTop / (el.scrollHeight - el.clientHeight)) * 100,
            ),
          )
        : 0;
    setScrollPct(pct);
  };

  const highlights = useHighlightsStore(
    (s) => s.byModule[`${courseId}:${moduleId}`],
  );
  const markdownRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    useLessonViewStore.getState().setContentRef(contentRef);
  }, [contentRef]);

  const rehypePlugins = [
    rehypeHighlight,
    rehypeCloze,
    [rehypeHighlightText, highlights ?? []],
  ] as PluggableList;

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {search.searchActive && <ViewerSearch search={search} />}
      <div
        className={`flex-1 overflow-y-auto min-h-0${focusMode ? " hide-scrollbar" : ""}`}
        data-testid="lesson-content"
        ref={contentRef}
        tabIndex={-1}
        onScroll={handleScroll}
      >
        <div className="relative h-1 bg-slate-700/50 shrink-0">
          <div
            className="absolute top-0 left-0 h-full bg-indigo-500 reading-progress-bar"
            style={{ width: `${scrollPct}%` }}
          />
        </div>
        <div
          className={clsx(
            "px-4 md:px-6 pb-14 md:pb-0 book-content max-w-none",
            contentWidth === "narrow" && "mx-auto max-w-[720px]",
          )}
          data-testid="book-content-area"
          style={{ fontSize: `${fontSize}px`, ...themeVars }}
          onMouseUp={handleTextSelectionWithAutoCopy}
        >
          <LessonContentHeader
            h1={useLessonViewStore.getState().h1}
            meta={useLessonViewStore.getState().meta}
          />
          <div ref={markdownRef} data-markdown-root>
            <ReactMarkdown
              remarkPlugins={[remarkGfm, remarkBreaks]}
              rehypePlugins={rehypePlugins}
              components={{
                ...lessonComponents,
                span: ({ className, ...props }) => {
                  if (className?.includes("cloze-blank")) {
                    return (
                      <ClozeBlank
                        answer={
                          (props as Record<string, string>)["data-answer"] || ""
                        }
                      />
                    );
                  }
                  return <span className={className} {...props} />;
                },
              }}
            >
              {bodyContent}
            </ReactMarkdown>
          </div>

          <div style={{ height: "50vh" }} />

          <div className="flex items-center justify-center gap-4 mt-8 font-sans">
            {course && module && (
              <>
                <div className="flex items-center bg-gray-800/50 border border-gray-700/60 rounded-lg overflow-hidden">
                  <button
                    onClick={() => push({ type: "quiz", course, module })}
                    className="px-3 py-1.5 text-[11px] font-medium bg-indigo-600/80 text-indigo-100 hover:bg-indigo-500/80 transition-colors"
                  >
                    {t("lesson.quizMCQ", "MCQ")}
                  </button>
                  {hasCloze && (
                    <>
                      <div className="h-4 w-px bg-gray-600/50" />
                      <button
                        onClick={() =>
                          push({ type: "clozeQuiz", course, module })
                        }
                        className="px-3 py-1.5 text-[11px] text-gray-300 hover:text-white hover:bg-gray-700/50 transition-colors"
                      >
                        {t("lesson.quizCloze", "Cloze")}
                      </button>
                    </>
                  )}
                </div>
                {hasNext && onNextChapter && (
                  <button
                    onClick={() => {
                      void handleToggle();
                      onNextChapter();
                    }}
                    className="px-4 py-2 text-xs font-medium bg-indigo-600/80 text-indigo-100 hover:bg-indigo-500/80 transition-colors rounded-lg"
                  >
                    {t("lesson.completeAndNext", "Complete & Next →")}
                  </button>
                )}
                {!hasNext && (
                  <button
                    onClick={() => void handleToggle()}
                    className="px-4 py-2 text-xs font-medium border border-indigo-500/50 text-indigo-300 hover:bg-indigo-600/30 hover:border-indigo-400 transition-colors rounded-lg"
                  >
                    {t("lesson.markAsComplete")}
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
