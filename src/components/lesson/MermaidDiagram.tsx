import mermaid from "mermaid";
import { useCallback, useEffect, useRef, useState } from "react";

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
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [svgHtml, setSvgHtml] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [scale, setScale] = useState(1);

  const measureAndScale = useCallback(() => {
    const container = containerRef.current;
    const svg = svgRef.current;
    if (!container || !svg) return;

    const containerWidth = container.clientWidth;
    const svgWidth = svg.getBoundingClientRect().width;

    if (svgWidth > containerWidth && containerWidth > 0) {
      setScale(containerWidth / svgWidth);
    } else {
      setScale(1);
    }
  }, []);

  useEffect(() => {
    const id = `mermaid-${++counter}`;
    let cancelled = false;

    mermaid
      .render(id, code)
      .then(({ svg }) => {
        if (cancelled) return;

        // Keep viewBox for proper scaling. Strip fixed width/height so
        // CSS max-width:100% governs the display size.
        const patched = svg
          .replace(/ width="[^"]*"/, "")
          .replace(/ height="[^"]*"/, "")
          .replace(/overflow="hidden"/g, 'overflow="visible"')
          .replace(/overflow="clip"/g, 'overflow="visible"');

        setSvgHtml(patched);
      })
      .catch((e) => {
        if (!cancelled) setError(String(e));
      });

    return () => {
      cancelled = true;
    };
  }, [code]);

  // After SVG mounts, measure and apply scale if needed
  useEffect(() => {
    if (!svgHtml) return;

    // Find the SVG element inside the rendered HTML
    const container = containerRef.current;
    if (container) {
      svgRef.current = container.querySelector("svg");
      measureAndScale();
    }
  }, [svgHtml, measureAndScale]);

  // Re-measure on resize
  useEffect(() => {
    if (!svgHtml) return;
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver(() => measureAndScale());
    observer.observe(container);
    return () => observer.disconnect();
  }, [svgHtml, measureAndScale]);

  if (error) {
    return (
      <pre className="mermaid-error" data-testid="mermaid-error">
        {error}
      </pre>
    );
  }

  if (!svgHtml) {
    return (
      <div className="mermaid-loading" data-testid="mermaid-loading">
        Loading diagram...
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="mermaid-diagram"
      data-testid="mermaid-diagram"
    >
      <div
        className="mermaid-diagram-inner"
        style={{
          transform: scale < 1 ? `scale(${scale})` : undefined,
          transformOrigin: "top left",
        }}
        dangerouslySetInnerHTML={{ __html: svgHtml }}
      />
    </div>
  );
}
