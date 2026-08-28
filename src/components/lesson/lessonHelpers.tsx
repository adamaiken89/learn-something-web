import { isValidElement, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { resolveDiagramAsset } from "../../api";
import { useLessonViewStore } from "../../stores/lessonViewStore";
import { useSettingsStore } from "../../stores/settingsStore";
import { THEME_TOKENS } from "../../themes";
import MermaidDiagram from "./MermaidDiagram";

export function headingId(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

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

function CodeBlockWithCopy({ children }: { children?: React.ReactNode }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const text = extractText(children);
    if (!text) return;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="relative group">
      <pre>{children}</pre>
      <button
        onClick={() => void handleCopy()}
        className="absolute top-8 right-2 px-2.5 py-1.5 text-xs rounded bg-slate-700/80 text-slate-300 hover:bg-slate-600 hover:text-white md:opacity-0 md:group-hover:opacity-100 transition-opacity cursor-pointer min-h-[32px] md:min-h-0"
      >
        {copied ? t("selection.copied") : t("lesson.copy")}
      </button>
    </div>
  );
}

const headingRenderer = (level: number) =>
  function Heading({ children }: { children?: React.ReactNode }) {
    const text = extractText(children);
    const id = headingId(text);
    const Tag = `h${level}` as keyof React.JSX.IntrinsicElements;
    return <Tag id={id}>{children}</Tag>;
  };

function InteractiveCheckbox({
  checked: initialChecked,
  children,
}: {
  checked: boolean;
  children?: React.ReactNode;
}) {
  const [checked, setChecked] = useState(initialChecked);
  const toggle = () => setChecked((c) => !c);
  return (
    <li className={`task-list-item ${checked ? "checked" : ""}`}>
      <input
        type="checkbox"
        className="task-checkbox"
        checked={checked}
        onChange={toggle}
        aria-label="Task item"
      />
      <span>{children}</span>
    </li>
  );
}

function LessonImage({ src, alt }: { src?: string; alt?: string }) {
  const courseId = useLessonViewStore((s) => s.courseId);
  const moduleId = useLessonViewStore((s) => s.moduleId);
  const [resolved, setResolved] = useState<string | null>(null);

  useEffect(() => {
    if (!src) {
      setResolved(null);
      return;
    }
    if (/^https?:\/\//.test(src) || src.startsWith("data:") || src.startsWith("/")) {
      setResolved(src);
      return;
    }
    if (courseId && moduleId) {
      void resolveDiagramAsset(courseId, moduleId, src).then(setResolved);
    }
  }, [src, courseId, moduleId]);

  if (!resolved) {
    return <span className="lesson-diagram-placeholder" aria-label={alt} data-pending="true" />;
  }
  return <img src={resolved} alt={alt} loading="lazy" className="lesson-diagram" />;
}

export const components = {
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
  pre: ({ children }: { children?: React.ReactNode }) => {
    if (isValidElement(children) && children.type === MermaidDiagram) {
      return <>{children}</>;
    }
    return <CodeBlockWithCopy>{children}</CodeBlockWithCopy>;
  },
  img: ({ src, alt }: { src?: string; alt?: string }) => <LessonImage src={src} alt={alt} />,
  code: ({ className, children }: { className?: string; children?: React.ReactNode }) => {
    if (className?.includes("language-mermaid")) {
      const code = typeof children === "string" ? children : String(children);
      const theme = useSettingsStore.getState().theme;
      return <MermaidDiagram code={code.replace(/\n$/, "")} isDark={THEME_TOKENS[theme].isDark} />;
    }
    return <code className={className}>{children}</code>;
  },
  li: ({
    children,
    className,
    ...props
  }: React.HTMLAttributes<HTMLLIElement> & { children?: React.ReactNode }) => {
    const isTaskItem = className?.includes("task-list-item");
    if (isTaskItem) {
      const checkbox = Array.isArray(children)
        ? children.find(
            (c) =>
              isValidElement(c) &&
              c.type === "input" &&
              (c.props as Record<string, unknown>)?.type === "checkbox",
          )
        : null;
      if (checkbox && isValidElement(checkbox)) {
        const inputProps = checkbox.props as Record<string, unknown>;
        const checked = inputProps?.checked === true || inputProps?.defaultChecked === true;
        const rest = Array.isArray(children) ? children.filter((c) => c !== checkbox) : [];
        return <InteractiveCheckbox checked={checked}>{rest}</InteractiveCheckbox>;
      }
    }
    return (
      <li className={className} {...props}>
        {children}
      </li>
    );
  },
};

export function getTextOffset(
  container: HTMLElement,
  range: Range,
): { start: number; end: number } | null {
  try {
    const offsetOf = (node: Node, offset: number): number => {
      const r = document.createRange();
      r.setStart(container, 0);
      r.setEnd(node, offset);
      return r.toString().length;
    };
    const a = offsetOf(range.startContainer, range.startOffset);
    const b = offsetOf(range.endContainer, range.endOffset);
    return { start: Math.min(a, b), end: Math.max(a, b) };
  } catch {
    return null;
  }
}
