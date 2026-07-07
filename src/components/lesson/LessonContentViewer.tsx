import { useMemo } from "react";
import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";

import { useLessonViewStore } from "../../stores/lessonViewStore";
import { useSettingsStore } from "../../stores/settingsStore";
import { THEME_TOKENS, themeToCSSVars } from "../../themes";

function extractText(children: React.ReactNode): string {
  let text = "";
  const walk = (node: React.ReactNode) => {
    if (typeof node === "string") text += node;
    else if (Array.isArray(node)) node.forEach(walk);
    else if (node && typeof node === "object" && "props" in node) {
      walk((node as { props: { children: React.ReactNode } }).props.children);
    }
  };
  walk(children);
  return text;
}

const headingRenderer = (level: number) =>
  function Heading({ children }: { children?: React.ReactNode }) {
    const text = extractText(children);
    const id = text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const Tag = `h${level}` as keyof React.JSX.IntrinsicElements;
    return <Tag id={id}>{children}</Tag>;
  };

export default function LessonContentViewer() {
  const content = useLessonViewStore((s) => s.content);
  const theme = useSettingsStore((s) => s.theme);
  const contentWidth = useSettingsStore((s) => s.contentWidth);
  const fontSize = useSettingsStore((s) => s.fontSize);

  const themeVars = useMemo(() => themeToCSSVars(THEME_TOKENS[theme]), [theme]);

  const widthClass =
    contentWidth === "wide"
      ? "book-content-wide"
      : contentWidth === "narrow"
        ? ""
        : "book-content-standard";

  const components = useMemo(
    () => ({
      h1: headingRenderer(1),
      h2: headingRenderer(2),
      h3: headingRenderer(3),
      h4: headingRenderer(4),
      h5: headingRenderer(5),
      h6: headingRenderer(6),
      table: ({ children }: { children?: React.ReactNode }) => (
        <div className="table-wrapper">
          <table>{children}</table>
        </div>
      ),
    }),
    [],
  );

  return (
    <div
      className={`book-content ${widthClass}`}
      style={{ ...themeVars, fontSize: `${fontSize}px` }}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkBreaks]}
        rehypePlugins={[rehypeHighlight]}
        components={components}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
