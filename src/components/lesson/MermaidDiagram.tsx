import mermaid from "mermaid";
import { useEffect, useRef, useState } from "react";

let counter = 0;

export default function MermaidDiagram({
  code,
  isDark,
}: {
  code: string;
  isDark: boolean;
}) {
  const [svgHtml, setSvgHtml] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showOverlay, setShowOverlay] = useState(false);

  useEffect(() => {
    const id = `mermaid-${++counter}`;
    let cancelled = false;

    mermaid.initialize({
      startOnLoad: false,
      theme: isDark ? "dark" : "default",
    });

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
  }, [code, isDark]);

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
    <>
      <div
        className="mermaid-diagram"
        data-testid="mermaid-diagram"
        onClick={() => setShowOverlay(true)}
        dangerouslySetInnerHTML={{ __html: svgHtml }}
      />
      {showOverlay && (
        <MermaidOverlay svg={svgHtml} onClose={() => setShowOverlay(false)} />
      )}
    </>
  );
}

function MermaidOverlay({
  svg,
  onClose,
}: {
  svg: string;
  onClose: () => void;
}) {
  const [zoom, setZoom] = useState(1);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  // Auto-fit: measure SVG natural width vs container, set zoom to fit
  useEffect(() => {
    const container = contentRef.current;
    if (!container) return;

    // Try viewBox first (we strip width/height from SVG)
    const vbMatch = svg.match(/viewBox="([^"]+)"/);
    let svgWidth: number | null = null;

    if (vbMatch) {
      const parts = vbMatch[1].trim().split(/\s+/);
      if (parts.length === 4) {
        svgWidth = parseFloat(parts[2]); // viewBox width is 3rd value
      }
    }

    // Fallback: try width attribute (in case it wasn't stripped)
    if (!svgWidth) {
      const wMatch = svg.match(/width="([^"]+)"/);
      if (wMatch) {
        const raw = wMatch[1];
        if (raw.endsWith("px")) {
          svgWidth = parseFloat(raw);
        } else if (raw.endsWith("em") || raw.endsWith("rem")) {
          svgWidth = parseFloat(raw) * 16;
        } else {
          svgWidth = parseFloat(raw);
        }
      }
    }

    if (!svgWidth || isNaN(svgWidth) || svgWidth <= 0) return;

    requestAnimationFrame(() => {
      const containerWidth = container.clientWidth - 48; // minus padding
      if (containerWidth > 0) {
        const fit = containerWidth / svgWidth;
        setZoom(Math.max(0.25, Math.min(3, fit)));
      }
    });
  }, [svg]);

  const handleDownload = async () => {
    const blob = new Blob([svg], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth * 2;
      canvas.height = img.naturalHeight * 2;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((pngBlob) => {
        if (!pngBlob) return;
        const pngUrl = URL.createObjectURL(pngBlob);
        const a = document.createElement("a");
        a.href = pngUrl;
        a.download = "mermaid-diagram.png";
        a.click();
        URL.revokeObjectURL(pngUrl);
      }, "image/png");
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  return (
    <div className="mermaid-overlay" data-testid="mermaid-overlay">
      <div className="mermaid-overlay-backdrop" onClick={onClose} />
      <div className="mermaid-overlay-inner">
        <div className="mermaid-overlay-toolbar">
          <button
            onClick={() => setZoom((z) => Math.max(0.25, z - 0.25))}
            className="mermaid-overlay-btn"
          >
            −
          </button>
          <span className="mermaid-overlay-zoom-label">
            {Math.round(zoom * 100)}%
          </span>
          <button
            onClick={() => setZoom((z) => Math.min(3, z + 0.25))}
            className="mermaid-overlay-btn"
          >
            +
          </button>
          <button
            onClick={() => setZoom(1)}
            className="mermaid-overlay-btn"
          >
            Reset
          </button>
          <div style={{ flex: 1 }} />
          <button
            onClick={() => void handleDownload()}
            className="mermaid-overlay-btn mermaid-overlay-btn-primary"
          >
            PNG
          </button>
          <button onClick={onClose} className="mermaid-overlay-btn">
            ✕
          </button>
        </div>
        <div ref={contentRef} className="mermaid-overlay-content">
          <div
            style={{
              width: `${zoom * 100}%`,
              maxWidth: "none",
              margin: "0 auto",
            }}
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        </div>
      </div>
    </div>
  );
}
