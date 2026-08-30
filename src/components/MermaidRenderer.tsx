"use client";

import { useEffect, useRef, useState } from "react";
import mermaid from "mermaid";
import { createPortal } from "react-dom";
import { Minus, Plus, X } from "lucide-react";
import { useTranslation } from "react-i18next";

function initMermaid(dark: boolean) {
  // idempotent — re-run on theme change
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: "strict",
    theme: dark ? "dark" : "neutral",
    darkMode: dark,
    // natural-size output: diagrams keep their intrinsic width and scroll,
    // instead of being squeezed into a phone-width column
    flowchart: { useMaxWidth: false, padding: 8 },
    mindmap: { useMaxWidth: false, padding: 8 },
    themeVariables: {
      fontSize: "15px",
      ...(dark
        ? { primaryColor: "#262633", primaryTextColor: "#e4e4ef", lineColor: "#8b8b9e" }
        : { primaryColor: "#f0eeea", primaryTextColor: "#26241f", lineColor: "#6f6b62" }),
    },
  });
}

/**
 * Renders <div class="mermaid" data-source="..."> nodes inside the ref'd container,
 * and opens a pinch/scroll-zoomable fullscreen viewer when a diagram is tapped.
 */
export function MermaidRenderer({ containerRef, theme }: { containerRef: React.RefObject<HTMLElement | null>; theme: string }) {
  const { t } = useTranslation();
  const [nonce, setNonce] = useState(0);
  const rendering = useRef(false);
  const [viewerSvg, setViewerSvg] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    const blocks = Array.from(root.querySelectorAll<HTMLElement>(".mermaid[data-source]"));
    if (!blocks.length || rendering.current) return;
    rendering.current = true;

    const dark = theme !== "light" && theme !== "sepia";
    initMermaid(dark);

    (async () => {
      let uid = 0;
      for (const block of blocks) {
        const source = block.dataset.source;
        if (!source) continue;
        const id = `mermaid-${theme}-${Math.abs(hash(source))}-${uid++}`;
        try {
          const { svg } = await mermaid.render(id, source);
          block.innerHTML = svg;
          block.removeAttribute("data-source");
        } catch {
          block.textContent = "Diagram failed to render";
          block.removeAttribute("data-source");
        }
      }
      rendering.current = false;
      setNonce((n) => n + 1);
    })();
  }, [containerRef, theme, nonce]);

  // tap on a rendered diagram opens the zoomable viewer
  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    const onClick = (e: Event) => {
      const block = (e.target as HTMLElement).closest(".mermaid");
      const svg = block?.querySelector("svg");
      if (!block || !svg) return;
      e.stopPropagation();
      setZoom(1);
      setViewerSvg(svg.outerHTML);
    };
    root.addEventListener("click", onClick);
    return () => root.removeEventListener("click", onClick);
  }, [containerRef, nonce]);

  // lock body scroll while the viewer is open
  useEffect(() => {
    if (!viewerSvg) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [viewerSvg]);

  return (
    <>
      {viewerSvg &&
        createPortal(
          <div className="fixed inset-0 z-[60] flex flex-col bg-black/85 backdrop-blur-sm" onClick={() => setViewerSvg(null)}>
            <div className="safe-top flex items-center justify-between px-4 py-3">
              <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                <button
                  onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)))}
                  aria-label={t("lesson.zoomOut")}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white"
                >
                  <Minus size={17} />
                </button>
                <span className="w-12 text-center text-[12.5px] tabular-nums text-white/80">{Math.round(zoom * 100)}%</span>
                <button
                  onClick={() => setZoom((z) => Math.min(5, +(z + 0.25).toFixed(2)))}
                  aria-label={t("lesson.zoomIn")}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white"
                >
                  <Plus size={17} />
                </button>
              </div>
              <button
                onClick={() => setViewerSvg(null)}
                aria-label={t("lesson.close")}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white"
              >
                <X size={17} />
              </button>
            </div>
            <div
              className="flex-1 overflow-auto p-4"
              onClick={(e) => e.stopPropagation()}
              style={{ touchAction: "pan-x pan-y" }}
            >
              {/* CSS `zoom` keeps layout flow, so the scroll container pans naturally */}
              <div
                className="mx-auto w-max"
                style={{ zoom, filter: "drop-shadow(0 4px 24px rgba(0,0,0,0.5))" }}
                dangerouslySetInnerHTML={{ __html: viewerSvg }}
              />
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return h;
}
