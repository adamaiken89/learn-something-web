import mermaid from "mermaid";
import { useEffect, useRef, useState } from "react";

// Dark theme matching app's color palette
mermaid.initialize({
  startOnLoad: false,
  theme: "base",
  themeVariables: {
    background: "#111827",
    primaryColor: "#6366f1",
    primaryTextColor: "#e2dcd3",
    primaryBorderColor: "#818cf8",
    lineColor: "#6366f1",
    secondaryColor: "#1e293b",
    tertiaryColor: "#283141",
    mainBkg: "#1e293b",
    nodeBorder: "#334155",
    clusterBkg: "#0f172a",
    clusterBorder: "#1e293b",
    titleColor: "#f0e6d0",
    edgeLabelBackground: "#1e293b",
    nodeTextColor: "#e2dcd3",
    fontSize: "14px",
  },
});

let counter = 0;

export default function MermaidDiagram({ code }: { code: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [svg, setSvg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const id = `mermaid-${++counter}`;
    let cancelled = false;
    mermaid
      .render(id, code)
      .then(({ svg }) => {
        // Inject overflow: visible so SVG viewBox doesn't clip text
        const patched = svg.includes("overflow=")
          ? svg
          : svg.replace("<svg ", '<svg style="overflow:visible" ');
        if (!cancelled) setSvg(patched);
      })
      .catch((e) => {
        if (!cancelled) setError(String(e));
      });
    return () => {
      cancelled = true;
    };
  }, [code]);

  if (error)
    return (
      <pre className="mermaid-error" data-testid="mermaid-error">
        {error}
      </pre>
    );
  if (!svg)
    return (
      <div className="mermaid-loading" data-testid="mermaid-loading">
        Loading diagram...
      </div>
    );
  return (
    <div
      ref={ref}
      className="mermaid-diagram"
      data-testid="mermaid-diagram"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
