import { useMemo } from "react";
import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";

import { useLessonViewStore } from "../../stores/lessonViewStore";
import { useSettingsStore } from "../../stores/settingsStore";
import { THEME_TOKENS, themeToCSSVars } from "../../themes";
import LessonContentHeader from "./LessonContentHeader";
import { components as lessonComponents } from "./lessonHelpers";

export default function LessonContentViewer() {
  const h1 = useLessonViewStore((s) => s.h1);
  const meta = useLessonViewStore((s) => s.meta);
  const bodyContent = useLessonViewStore((s) => s.bodyContent);
  const theme = useSettingsStore((s) => s.theme);
  const contentWidth = useSettingsStore((s) => s.contentWidth);
  const fontSize = useSettingsStore((s) => s.fontSize);

  const themeVars = useMemo(() => themeToCSSVars(THEME_TOKENS[theme]), [theme]);

  const widthClass =
    contentWidth === "wide"
      ? "book-content-wide"
      : contentWidth === "narrow"
        ? "book-content-narrow"
        : "book-content-standard";

  return (
    <div
      className={`book-content px-4 md:px-10 py-6 md:py-10 ${widthClass}`}
      style={{ ...themeVars, fontSize: `${fontSize}px` }}
    >
      <LessonContentHeader h1={h1} meta={meta} />
      {bodyContent ? (
        <ReactMarkdown
          remarkPlugins={[remarkGfm, remarkBreaks]}
          rehypePlugins={[rehypeHighlight]}
          components={lessonComponents}
        >
          {bodyContent}
        </ReactMarkdown>
      ) : null}
    </div>
  );
}
