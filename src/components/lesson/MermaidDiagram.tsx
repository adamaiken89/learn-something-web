import mermaid from "mermaid";
import { useEffect, useRef, useState } from "react";

let counter = 0;

export default function MermaidDiagram({ code, isDark }: { code: string; isDark: boolean }) {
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
      >
        <span className="mermaid-expand-hint" aria-hidden="true">
          ⤢
        </span>
        <div dangerouslySetInnerHTML={{ __html: svgHtml }} />
      </div>
      {showOverlay && <MermaidOverlay svg={svgHtml} onClose={() => setShowOverlay(false)} />}
    </>
  );
}

function MermaidOverlay({ svg, onClose }: { svg: string; onClose: () => void }) {
  const [zoom, setZoom] = useState(1);
  const contentRef = useRef<HTMLDivElement>(null);
  const zoomWrapRef = useRef<HTMLDivElement>(null);
  const pinch = useRef<{ startDist: number; startZoom: number } | null>(null);
  const lastTap = useRef<number>(0);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  const clampZoom = (z: number) => Math.max(0.25, Math.min(3, z));

  // Native non-passive pinch handler (synthetic touchmove is unreliable for preventDefault)
  useEffect(() => {
    const el = zoomWrapRef.current;
    if (!el) return;

    let startDist = 0;
    let startZoom = 1;

    const dist = (t: TouchList) =>
      Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);

    const onStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        startDist = dist(e.touches);
        startZoom = zoom;
        pinch.current = { startDist, startZoom };
      }
    };
    const onMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && pinch.current) {
        e.preventDefault();
        const d = dist(e.touches);
        setZoom(clampZoom(pinch.current.startZoom * (d / pinch.current.startDist)));
      }
    };
    const onEnd = () => {
      pinch.current = null;
    };

    el.addEventListener("touchstart", onStart, { passive: true });
    el.addEventListener("touchmove", onMove, { passive: false });
    el.addEventListener("touchend", onEnd);
    return () => {
      el.removeEventListener("touchstart", onStart);
      el.removeEventListener("touchmove", onMove);
      el.removeEventListener("touchend", onEnd);
    };
  }, [zoom]);

  // Double-tap toggles between fit and 2x
  const handleTap = () => {
    const now = Date.now();
    if (now - lastTap.current < 300) {
      setZoom((z) => (z > 1.5 ? 1 : clampZoom(z * 2)));
      lastTap.current = 0;
    } else {
      lastTap.current = now;
    }
  };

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
        setZoom(clampZoom(fit));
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
          <span className="mermaid-overlay-zoom-label">{Math.round(zoom * 100)}%</span>
          <button
            onClick={() => setZoom((z) => Math.min(3, z + 0.25))}
            className="mermaid-overlay-btn"
          >
            +
          </button>
          <button onClick={() => setZoom(1)} className="mermaid-overlay-btn">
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
            ref={zoomWrapRef}
            style={{
              width: `${zoom * 100}%`,
              maxWidth: "none",
              margin: "0 auto",
              touchAction: "pan-x pan-y",
            }}
            onClick={handleTap}
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        </div>
      </div>
    </div>
  );
}
