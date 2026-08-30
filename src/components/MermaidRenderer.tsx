"use client";

import { useEffect, useRef, useState } from "react";
import mermaid from "mermaid";
import { createPortal } from "react-dom";
import { Minus, Plus, X } from "lucide-react";
import { useTranslation } from "react-i18next";

/** Map every UI theme → mermaid base theme + palette overrides.
 *  mermaid ships neutral + dark bases; we always pull colors from CSS custom
 *  properties so diagrams match the live theme (including light/sepia/nord/…). */
type MermaidBase = "neutral" | "dark";

interface Palette {
  base: MermaidBase;
  primaryColor: string;
  primaryTextColor: string;
  primaryBorderColor: string;
  lineColor: string;
  secondaryColor: string;
  tertiaryColor: string;
  fontSize: string;
}

function readVar(el: Element, name: string): string {
  const v = getComputedStyle(el).getPropertyValue(name).trim();
  return v || "#000";
}

function paletteFor(theme: string, html: Element): Palette {
  // Light-ish bases: neutral theme ships dark text on light surfaces.
  // Dark-ish bases (dark/nord/monokai/…): the "dark" mermaid base ships
  // light text on dark surfaces.
  const isLight = theme === "light" || theme === "sepia";
  const base: MermaidBase = isLight ? "neutral" : "dark";
  const fg = readVar(html, "--fg");
  const fgMuted = readVar(html, "--fg-muted");
  const bg = readVar(html, "--bg");
  const bgElev = readVar(html, "--bg-elev");
  const border = readVar(html, "--border");
  return {
    base,
    // node body — sit one shade above surface so it's distinguishable
    primaryColor: bgElev,
    // node label reads on the node body
    primaryTextColor: fg,
    // node outline uses border, not accent (accent is reserved for highlights)
    primaryBorderColor: border,
    // edge strokes match muted fg so they read on either bg/elev
    lineColor: fgMuted,
    // sub-cluster / nested node fills
    secondaryColor: bg,
    // tertiary fills (subgraph interiors, alternating fills)
    tertiaryColor: bgElev,
    fontSize: "15px",
  };
}

function initMermaid(palette: Palette) {
  // mermaid keeps `themeVariables` per init; re-init is idempotent on theme change
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: "strict",
    theme: palette.base,
    darkMode: palette.base === "dark",
    flowchart: { useMaxWidth: false, nodeSpacing: 40, rankSpacing: 45 },
    themeVariables: {
      fontSize: palette.fontSize,
      background: palette.tertiaryColor,
      primaryColor: palette.primaryColor,
      primaryTextColor: palette.primaryTextColor,
      primaryBorderColor: palette.primaryBorderColor,
      secondaryColor: palette.secondaryColor,
      tertiaryColor: palette.tertiaryColor,
      lineColor: palette.lineColor,
      textColor: palette.primaryTextColor,
      // class diagram fills
      classText: palette.primaryTextColor,
      // sequence diagram
      actorBkg: palette.secondaryColor,
      actorBorder: palette.primaryBorderColor,
      actorTextColor: palette.primaryTextColor,
      actorLineColor: palette.lineColor,
      signalColor: palette.primaryTextColor,
      signalTextColor: palette.primaryTextColor,
      labelBoxBkgColor: palette.secondaryColor,
      labelBoxBorderColor: palette.primaryBorderColor,
      labelTextColor: palette.primaryTextColor,
      loopTextColor: palette.primaryTextColor,
      noteBorderColor: palette.primaryBorderColor,
      noteBkgColor: palette.secondaryColor,
      noteTextColor: palette.primaryTextColor,
      // state diagram
      labelColor: palette.primaryTextColor,
      // git graph
      git0: palette.primaryColor,
      git1: palette.tertiaryColor,
      git2: palette.secondaryColor,
      gitInv0: palette.primaryTextColor,
      gitInv1: palette.primaryTextColor,
      gitInv2: palette.primaryTextColor,
      commitLabelColor: palette.primaryTextColor,
      tagLabelColor: palette.primaryTextColor,
      tagLabelBackground: palette.secondaryColor,
      branchLabelColor: palette.primaryTextColor,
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

    const palette = paletteFor(theme, document.documentElement);
    initMermaid(palette);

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
              {/* shadow goes on a sibling layer so the SVG itself is unfiltered
                  — drop-shadow forces the browser to rasterize the SVG (incl.
                  tiny edge-label text) which made it look blurry. */}
              <div className="relative mx-auto w-max">
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0 rounded-2xl bg-black/40"
                  style={{ filter: "blur(20px)" }}
                />
                <div className="relative" style={{ zoom }}>
                  <div dangerouslySetInnerHTML={{ __html: viewerSvg }} />
                </div>
              </div>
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