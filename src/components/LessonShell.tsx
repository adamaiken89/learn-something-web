"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft, BookMarked, BookmarkCheck, ChevronLeft, ChevronRight, CircleCheck,
  Circle, ChevronsDownUp, Eye, EyeOff, List, Sparkles, Trash2, X,
} from "lucide-react";
import { useUI } from "@/stores/ui";
import { MermaidRenderer } from "@/components/MermaidRenderer";
import { applyFocusMode, useSettings } from "@/stores/settings";
import { THEME_CYCLE, WIDTH_CYCLE } from "@/lib/shortcuts";
import { useShortcuts } from "@/lib/useShortcuts";
import { db, progressKey, type HighlightRecord, type StudySessionRecord } from "@/lib/db";
import { useLiveQuery } from "dexie-react-hooks";
import { applyHighlights, captureAnchor, HIGHLIGHT_COLORS } from "@/lib/annotate";
import type { LessonPayload, ManifestModule } from "@/lib/content/types";

export interface LessonNav {
  slug: string;
  name: string;
}

interface LessonShellProps {
  lesson: LessonPayload;
  courseId: string;
  courseTitle: string;
  moduleSlug: string;
  prev: LessonNav | null;
  next: LessonNav | null;
  hasQuiz: boolean;
  hasCloze: boolean;
  moduleIndex: number;
  moduleCount: number;
  modules: ManifestModule[];
}

const SESSION_KEY = "learn-last-session";

export function LessonShell(props: LessonShellProps) {
  const { lesson, courseId, courseTitle, moduleSlug, prev, next, hasQuiz, hasCloze, moduleIndex, moduleCount, modules } = props;
  const router = useRouter();
  const { t } = useTranslation();
  const mobileNavMode = useUI((s) => s.mobileNavMode);
  const setMobileNavMode = useUI((s) => s.setMobileNavMode);
  const setLessonBarActive = useUI((s) => s.setLessonBarActive);

  useEffect(() => {
    setLessonBarActive(true);
    return () => setLessonBarActive(false);
  }, [setLessonBarActive]);
  const contentRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const [tocOpen, setTocOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [showTocDesktop] = useState(true);
  const theme = useSettings((s) => s.theme);
  const width = useSettings((s) => s.width);
  const readerFont = useSettings((s) => s.readerFont);
  const fontSize = useSettings((s) => s.fontSize);
  const focusMode = useSettings((s) => s.focusMode);
  const setSettings = useSettings((s) => s.set);
  const toggleFocus = useCallback(() => {
    setSettings({ focusMode: !focusMode });
  }, [focusMode, setSettings]);

  const cycleIn = <T,>(arr: readonly T[], current: T, set: (v: T) => void) => {
    const i = arr.indexOf(current);
    set(arr[i === -1 ? 0 : (i + 1) % arr.length]);
  };

  // Mirror focus state to the body class on every flip.
  useEffect(() => {
    applyFocusMode(focusMode);
  }, [focusMode]);

  // Tap-to-reveal zones: a touch inside the 14px top/bottom strip toggles .focus-revealed
  // on <body> for 3s, which restores hidden ui chrome. A second tap during the window
  // collapses it immediately (handled by toggling back to !revealed in the effect).
  useEffect(() => {
    if (!focusMode) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const onTouch = () => {
      const body = document.body;
      if (body.classList.contains("focus-revealed")) {
        body.classList.remove("focus-revealed");
        if (timer) { clearTimeout(timer); timer = null; }
        return;
      }
      body.classList.add("focus-revealed");
      timer = setTimeout(() => body.classList.remove("focus-revealed"), 3000);
    };
    const zones = document.querySelectorAll<HTMLElement>(".focus-zone");
    zones.forEach((z) => z.addEventListener("touchstart", onTouch, { passive: true }));
    return () => {
      zones.forEach((z) => z.removeEventListener("touchstart", onTouch));
      if (timer) clearTimeout(timer);
      document.body.classList.remove("focus-revealed");
    };
  }, [focusMode]);

  const highlights = useLiveQuery(
    () => db.highlights.where("courseId").equals(courseId).and((h) => h.moduleId === moduleSlug).toArray(),
    [courseId, moduleSlug],
  );
  const completion = useLiveQuery(
    () => db.progress.get(progressKey(courseId, moduleSlug)),
    [courseId, moduleSlug],
  );
  const bookmark = useLiveQuery(
    async () => {
      const all = await db.bookmarks.where("courseId").equals(courseId).and((b) => b.moduleId === moduleSlug).toArray();
      return all[0];
    },
    [courseId, moduleSlug],
  );

  const toggleBookmark = async () => {
    if (bookmark) {
      await db.bookmarks.delete(bookmark.id);
    } else {
      const now = new Date().toISOString();
      await db.bookmarks.put({
        id: crypto.randomUUID(),
        courseId,
        moduleId: moduleSlug,
        sectionId: activeSection,
        title: lesson.title,
        createdAt: now,
        updatedAt: now,
      });
    }
  };

  // ------------------------------------------------------------------ render html once
  const html = useMemo(() => lesson.html, [lesson.html]);

  // ------------------------------------------------------------------ highlights + cloze hydration
  useEffect(() => {
    const root = contentRef.current;
    if (!root) return;

    const clickHandler = (e: Event) => {
      const target = e.target as HTMLElement;
      const cloze = target.closest(".cloze");
      if (cloze) {
        cloze.classList.add("revealed");
        return;
      }
      const answer = target.closest(".think-answer");
      if (answer) {
        answer.classList.add("revealed");
        return;
      }
      const mark = target.closest("mark.hl[data-id]") as HTMLElement | null;
      if (mark) {
        const rect = mark.getBoundingClientRect();
        setHlPopover({ id: mark.dataset.id!, x: rect.left + rect.width / 2, y: rect.top });
      }
    };
    root.addEventListener("click", clickHandler);

    // localized tap hint on hidden Think answers
    root.querySelectorAll<HTMLElement>(".think-answer").forEach((a) => {
      a.dataset.hint = t("lesson.tapToShowAnswer");
    });

    // Run on every highlights change (including empty) so deletions clear marks
    if (highlights) {
      applyHighlights(
        root,
        highlights.map((h) => ({ id: h.id, text: h.text, prefix: h.prefix, suffix: h.suffix, color: HIGHLIGHT_COLORS[h.color] ?? HIGHLIGHT_COLORS.yellow })),
      );
    }
    return () => root.removeEventListener("click", clickHandler);
  }, [html, highlights]);

  // ------------------------------------------------------------------ scroll progress + spy
  useEffect(() => {
    const onScroll = () => {
      const el = document.documentElement;
      const max = el.scrollHeight - el.clientHeight;
      setProgress(max > 0 ? Math.min(1, el.scrollTop / max) : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const root = contentRef.current;
    if (!root) return;
    const headings = lesson.sections.map((s) => root.querySelector(`#${CSS.escape(s.id)}`)).filter(Boolean) as HTMLElement[];
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) setActiveSection(entry.target.id);
      },
      { rootMargin: "-10% 0px -80% 0px" },
    );
    headings.forEach((h) => observer.observe(h));
    return () => observer.disconnect();
  }, [lesson.sections]);

  // ------------------------------------------------------------------ last-session save/restore
  useEffect(() => {
    // in-page section deep links win over scroll restoration
    if (!window.location.hash) {
      const saved = restoreScroll();
      if (saved) {
        let userMoved = false;
        const markMoved = () => {
          userMoved = true;
        };
        window.addEventListener("wheel", markMoved, { passive: true });
        window.addEventListener("touchmove", markMoved, { passive: true });
        window.requestAnimationFrame(() => window.scrollTo({ top: saved }));
        // late layout (mermaid SVGs, fonts) shifts content after the first apply —
        // re-apply once it settles, unless the reader has already taken over
        const t = setTimeout(() => {
          if (!userMoved) window.scrollTo({ top: saved });
        }, 1200);
        setTimeout(() => {
          window.removeEventListener("wheel", markMoved);
          window.removeEventListener("touchmove", markMoved);
        }, 2500);
      }
    }
    const id = setInterval(() => {
      if (document.visibilityState === "visible") saveSession();
    }, 4000);
    return () => {
      clearInterval(id);
      saveSession();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moduleSlug]);

  const saveSession = useCallback(() => {
    try {
      sessionStorage.setItem(
        `pos:${courseId}:${moduleSlug}`,
        String(window.scrollY),
      );
      localStorage.setItem(
        SESSION_KEY,
        JSON.stringify({ courseId, moduleSlug, scroll: window.scrollY, updatedAt: new Date().toISOString() }),
      );
    } catch {}
  }, [courseId, moduleSlug]);

  function restoreScroll(): number | null {
    try {
      // same browsing session: exact per-module position
      const raw = sessionStorage.getItem(`pos:${courseId}:${moduleSlug}`);
      if (raw) return Number(raw);
      // returning later: last global position if it was this module
      const last = JSON.parse(localStorage.getItem(SESSION_KEY) || "");
      if (last?.courseId === courseId && last?.moduleSlug === moduleSlug && typeof last.scroll === "number") {
        return last.scroll;
      }
    } catch {
      // no saved session
    }
    return null;
  }

  // ------------------------------------------------------------------ study session tracking
  useEffect(() => {
    const startedAt = Date.now();
    return () => {
      const seconds = Math.round((Date.now() - startedAt) / 1000);
      if (seconds < 30) return;
      const session: StudySessionRecord = {
        id: crypto.randomUUID(),
        courseId,
        moduleId: moduleSlug,
        type: "reading",
        startedAt: new Date(startedAt).toISOString(),
        durationSeconds: seconds,
        score: null,
        total: null,
        updatedAt: new Date().toISOString(),
      };
      db.studySessions.add(session);
    };
  }, [courseId, moduleSlug]);

  // ------------------------------------------------------------------ selection → highlight
  const [selection, setSelection] = useState<{ x: number; y: number } | null>(null);
  const [hlPopover, setHlPopover] = useState<{ id: string; x: number; y: number } | null>(null);
  const [moduleSheetOpen, setModuleSheetOpen] = useState(false);

  const courseProgress = useLiveQuery(
    () => db.progress.where("courseId").equals(courseId).toArray(),
    [courseId],
  );
  const completedModuleIds = new Set((courseProgress ?? []).filter((p) => p.completed).map((p) => p.moduleId));
  useEffect(() => {
    const root = contentRef.current;
    if (!root) return;
    const onSelect = () => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || !root.contains(sel.anchorNode)) {
        setSelection(null);
        return;
      }
      const rect = sel.getRangeAt(0).getBoundingClientRect();
      setSelection({ x: rect.left + rect.width / 2, y: rect.top });
    };
    document.addEventListener("mouseup", onSelect);
    document.addEventListener("touchend", onSelect);
    return () => {
      document.removeEventListener("mouseup", onSelect);
      document.removeEventListener("touchend", onSelect);
    };
  }, []);

  const addHighlight = async (color: string) => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !contentRef.current) return;
    const anchor = captureAnchor(sel.getRangeAt(0), contentRef.current);
    if (!anchor) return;
    const rec: HighlightRecord = {
      id: crypto.randomUUID(),
      courseId,
      moduleId: moduleSlug,
      sectionId: activeSection,
      text: anchor.text,
      prefix: anchor.prefix,
      suffix: anchor.suffix,
      color,
      note: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await db.highlights.add(rec);
    sel.removeAllRanges();
    setSelection(null);
  };

  const removeHighlight = async (id: string) => {
    await db.highlights.delete(id);
    setHlPopover(null);
  };

  const recolorHighlight = async (id: string, color: string) => {
    await db.highlights.update(id, { color, updatedAt: new Date().toISOString() });
    setHlPopover(null);
  };

  // dismiss the highlight popover on any outside interaction
  useEffect(() => {
    if (!hlPopover) return;
    const close = (e: Event) => {
      if ((e.target as HTMLElement).closest?.("[data-hl-popover], mark.hl")) return;
      setHlPopover(null);
    };
    document.addEventListener("click", close, true);
    return () => document.removeEventListener("click", close, true);
  }, [hlPopover]);

  // ------------------------------------------------------------------ keyboard shortcuts
  useShortcuts("lesson", {
    prevModule: () => { if (prev) router.push(`/course/${courseId}/${prev.slug}`); },
    nextModule: () => { if (next) router.push(`/course/${courseId}/${next.slug}`); },
    jumpSection1: () => jumpToSection(0),
    jumpSection2: () => jumpToSection(1),
    jumpSection3: () => jumpToSection(2),
    jumpSection4: () => jumpToSection(3),
    jumpSection5: () => jumpToSection(4),
    jumpSection6: () => jumpToSection(5),
    jumpSection7: () => jumpToSection(6),
    jumpSection8: () => jumpToSection(7),
    jumpSection9: () => jumpToSection(8),
    bookmark: () => { void toggleBookmark(); },
    toggleAI: () => setAiOpen((v) => !v),
    focusMode: () => toggleFocus(),
    incFontSize: () => bumpFontSize(1),
    decFontSize: () => bumpFontSize(-1),
    resetFontSize: () => setSettings({ fontSize: 18 }),
    cycleTheme: () => cycleIn(THEME_CYCLE, theme, (v) => setSettings({ theme: v })),
    cycleWidth: () => cycleIn(WIDTH_CYCLE, width, (v) => setSettings({ width: v })),
    toggleFont: () => setSettings({ readerFont: readerFont === "serif" ? "sans" : "serif" }),
  });

  // Cascade Esc: focus off → close AI → close TOC → close module sheet.
  // Bound here instead of via useShortcuts so we can keep cascade logic in one place.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (focusMode) { toggleFocus(); return; }
      if (aiOpen) { setAiOpen(false); return; }
      if (tocOpen) { setTocOpen(false); return; }
      if (moduleSheetOpen) { setModuleSheetOpen(false); return; }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [focusMode, toggleFocus, aiOpen, tocOpen, moduleSheetOpen]);

  // jump to the nth section (0-indexed) if it exists
  const jumpToSection = (i: number) => {
    const section = lesson.sections[i];
    if (!section) return;
    const el = contentRef.current?.querySelector(`#${CSS.escape(section.id)}`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const bumpFontSize = (delta: number) => {
    setSettings({ fontSize: Math.min(26, Math.max(14, fontSize + delta)) });
  };

  // ------------------------------------------------------------------ swipe navigation
  useEffect(() => {
    let startX = 0, startY = 0, tracking = false;
    const hasHorizontalOverflow = (el: Element | null) => {
      for (let e = el; e && e !== document.body; e = e.parentElement) {
        const s = getComputedStyle(e);
        if ((s.overflowX === "auto" || s.overflowX === "scroll") &&
            (e as HTMLElement).scrollWidth > (e as HTMLElement).clientWidth) return true;
      }
      return false;
    };
    const onStart = (e: TouchEvent) => {
      if (hasHorizontalOverflow(e.target as Element)) return;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      tracking = true;
    };
    const onEnd = (e: TouchEvent) => {
      if (!tracking) return;
      tracking = false;
      const dx = e.changedTouches[0].clientX - startX;
      const dy = e.changedTouches[0].clientY - startY;
      if (Math.abs(dx) > 72 && Math.abs(dy) < 48 && !window.getSelection()?.toString()) {
        if (dx < 0 && next) router.push(`/course/${courseId}/${next.slug}`);
        if (dx > 0 && prev) router.push(`/course/${courseId}/${prev.slug}`);
      }
    };
    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchend", onEnd, { passive: true });
    return () => {
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchend", onEnd);
    };
  }, [router, courseId, prev, next]);

  // ------------------------------------------------------------------ completion + bookmark
  const toggleComplete = async () => {
    const now = new Date().toISOString();
    const rec = { key: progressKey(courseId, moduleSlug), courseId, moduleId: moduleSlug, completed: !completion?.completed, completedAt: !completion?.completed ? now : null, updatedAt: now };
    await db.progress.put(rec);
    if (rec.completed && next) {
      // gentle: stay on page; dashboard offers continue
    }
  };

  const tocTree = useMemo(() => lesson.sections, [lesson.sections]);

  const TocList = ({ compact = false }: { compact?: boolean }) => (
    <ul className={compact ? "space-y-0.5" : "space-y-0.5 text-[13px]"}>
      {tocTree.map((s) => (
        <li key={s.id} style={{ paddingLeft: `${(s.level - 2) * 0.9}rem` }}>
          <a
            href={`#${s.id}`}
            onClick={() => setTocOpen(false)}
            className={`block truncate rounded px-2 py-1 transition-colors hover:bg-hover ${
              activeSection === s.id ? "font-medium text-accent" : "text-muted"
            }`}
          >
            {s.title}
          </a>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="relative pb-6 md:pb-0">
      {/* top bar — back + title; actions moved to the bottom bar on mobile */}
      <header className="app-chrome-ui safe-top sticky top-0 z-30 -mx-4 mb-6 md:mx-0 md:rounded-none">
        <div className="flex items-center gap-2 border-b border-line bg-bg/85 px-4 py-2.5 backdrop-blur">
          <Link href={`/course/${courseId}`} className="rounded p-1.5 text-muted hover:bg-hover hover:text-fg" aria-label="Back to course">
            <ArrowLeft size={18} />
          </Link>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] text-muted" title={courseTitle}>{courseTitle}</div>
            <div className="truncate text-[14px] font-medium" title={lesson.title}>{lesson.title}</div>
          </div>
          <div className="hidden items-center gap-1 md:flex">
            <button onClick={toggleBookmark} className="rounded p-2 text-muted hover:bg-hover hover:text-fg" aria-label={t("lesson.bookmark")}>
              {bookmark ? <BookmarkCheck size={18} className="text-accent" /> : <BookMarked size={18} />}
            </button>
            <button onClick={() => setAiOpen(true)} className="rounded p-2 text-muted hover:bg-hover hover:text-fg" aria-label={t("lesson.aiTutor")}>
              <Sparkles size={18} />
            </button>
            <button
              onClick={toggleComplete}
              className={`flex w-[150px] items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-[12.5px] font-medium transition-colors ${
                completion?.completed ? "bg-accent text-accent-fg" : "border border-line text-muted hover:bg-hover hover:text-fg"
              }`}
            >
              {completion?.completed ? <CircleCheck size={15} /> : <Circle size={15} />}
              <span className="hidden sm:inline">{completion?.completed ? t("lesson.completed") : t("lesson.markComplete")}</span>
            </button>
          </div>
        </div>
        {/* focus pill — top-right corner of the page, not bound to the header so it stays put when chrome hides */}
        <button
          onClick={toggleFocus}
          aria-label={focusMode ? t("lesson.focusExit") : t("lesson.focusEnter")}
          title={`${focusMode ? t("lesson.focusExit") : t("lesson.focusEnter")} (F)`}
          className="app-chrome-tool fixed top-3 right-3 z-40 flex items-center gap-1.5 rounded-full border border-line bg-elev/90 px-3 py-1.5 text-[11.5px] font-medium text-muted shadow-[var(--shadow)] backdrop-blur transition-colors hover:text-fg"
        >
          {focusMode ? <EyeOff size={13} /> : <Eye size={13} />}
          <span className="hidden sm:inline">{focusMode ? t("lesson.focusExit") : t("lesson.focusEnter")}</span>
        </button>
        {/* reading progress — docked to the bottom edge of the top bar */}
        <div className="h-[3px] bg-transparent">
          <div className="h-full bg-accent transition-[width] duration-150" style={{ width: `${progress * 100}%` }} />
        </div>
      </header>

      {/* content column — reserves the right rail's gutter on wide screens */}
      <div className="xl:pr-56">
      {/* lesson meta */}
      {(lesson.studyTime || lesson.description) && (
        <div className="mb-8 rounded-xl border border-line bg-elev px-5 py-4">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-muted">
            <button
              onClick={() => setModuleSheetOpen(true)}
              className="flex items-center gap-1 rounded-full border border-line px-2 py-0.5 transition-colors hover:border-accent hover:text-accent"
              title={t("lesson.switchModule")}
            >
              {moduleIndex + 1} / {moduleCount}
              <ChevronRight size={11} className="-rotate-90" />
            </button>
            {lesson.studyTime && <span>~{lesson.studyTime}</span>}
            {lesson.language === "yue" && <span className="rounded-full border border-line px-2 py-0.5">{t("lang.cantonese")}</span>}
          </div>
          {lesson.description && <p className="mt-2 text-[14.5px] leading-relaxed text-muted">{lesson.description}</p>}
        </div>
      )}

      {/* desktop TOC (right rail) */}
      {showTocDesktop && (
        <aside className="app-chrome-ui fixed top-24 right-6 z-20 hidden w-56 xl:block">
          <div className="mb-2 px-2 text-[11px] font-semibold tracking-wider text-faint uppercase">{t("lesson.onThisPage")}</div>
          <TocList />
        </aside>
      )}

      {/* lesson body */}
      <div ref={contentRef} className="lesson" dangerouslySetInnerHTML={{ __html: html }} />
      <MermaidRenderer containerRef={contentRef} theme={theme} />

      {/* checkpoint — the natural next action after finishing the read */}
      {(hasQuiz || hasCloze) && (
        <div className="mt-12 rounded-2xl border border-accent/35 bg-accent/8 p-5">
          <h2 className="text-[15.5px] font-semibold text-accent">{t("lesson.checkpoint")}</h2>
          <p className="mt-1 text-[13px] text-muted">{t("lesson.checkpointDesc")}</p>
          <div className="mt-4 flex flex-wrap gap-2.5">
            {hasQuiz && (
              <Link
                href={`/course/${courseId}/quiz/${moduleSlug}`}
                className="rounded-full bg-accent px-5 py-2.5 text-[13.5px] font-semibold text-accent-fg transition-transform active:scale-95"
              >
                {t("lesson.takeQuiz")}
              </Link>
            )}
            {hasCloze && (
              <Link
                href={`/course/${courseId}/cloze/${moduleSlug}`}
                className="rounded-full border border-line bg-elev px-5 py-2.5 text-[13.5px] font-medium transition-colors hover:bg-hover"
              >
                {t("lesson.clozePractice")}
              </Link>
            )}
          </div>
        </div>
      )}

      {/* floating selection toolbar */}
      {selection && (
        <div
          className="app-chrome-tool fixed z-40 flex -translate-x-1/2 -translate-y-full gap-1 rounded-full border border-line bg-elev p-1 shadow-[var(--shadow)]"
          style={{ left: selection.x, top: selection.y - 8 }}
        >
          {Object.entries(HIGHLIGHT_COLORS).map(([name, css]) => (
            <button
              key={name}
              onClick={() => addHighlight(name)}
              aria-label={`Highlight ${name}`}
              className="h-6 w-6 rounded-full border border-line transition-transform hover:scale-110"
              style={{ background: css }}
            />
          ))}
        </div>
      )}

      {/* highlight edit popover */}
      {hlPopover && (
        <div
          data-hl-popover
          className="app-chrome-tool fixed z-40 flex -translate-x-1/2 -translate-y-full items-center gap-1 rounded-full border border-line bg-elev p-1 shadow-[var(--shadow)]"
          style={{ left: hlPopover.x, top: hlPopover.y - 8 }}
        >
          {Object.entries(HIGHLIGHT_COLORS).map(([name, css]) => (
            <button
              key={name}
              onClick={() => recolorHighlight(hlPopover.id, name)}
              aria-label={`Highlight ${name}`}
              className="h-6 w-6 rounded-full border border-line transition-transform hover:scale-110"
              style={{ background: css }}
            />
          ))}
          <div className="mx-0.5 h-5 w-px bg-line" />
          <button
            onClick={() => removeHighlight(hlPopover.id)}
            aria-label={t("lesson.deleteHighlight")}
            className="flex h-7 w-7 items-center justify-center rounded-full text-red-400 transition-colors hover:bg-hover"
          >
            <Trash2 size={15} />
          </button>
        </div>
      )}

      {/* prev / next */}
      <nav className="mt-14 grid grid-cols-2 gap-3 border-t border-line pt-6">
        {prev ? (
          <Link href={`/course/${courseId}/${prev.slug}`} className="group rounded-xl border border-line p-4 transition-colors hover:bg-elev">
            <div className="flex items-center gap-1 text-[12px] text-faint"><ChevronLeft size={13} /> {t("lesson.previous")}</div>
            <div className="mt-1 line-clamp-2 text-[14px] font-medium group-hover:text-accent">{prev.name}</div>
          </Link>
        ) : <div />}
        {next ? (
          <Link href={`/course/${courseId}/${next.slug}`} className="group rounded-xl border border-line p-4 text-right transition-colors hover:bg-elev">
            <div className="flex items-center justify-end gap-1 text-[12px] text-faint">{t("lesson.next")} <ChevronRight size={13} /></div>
            <div className="mt-1 line-clamp-2 text-[14px] font-medium group-hover:text-accent">{next.name}</div>
          </Link>
        ) : <div />}
      </nav>

      </div>

      {/* mobile lesson action bar — replaces the app tab bar while reading */}
      {mobileNavMode === "lesson" && (
        <div className="app-chrome-tool safe-bottom fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-elev md:hidden">
          {[
            { key: "contents", label: t("lesson.contents"), icon: <List size={20} />, onClick: () => setTocOpen(true), active: tocOpen },
            { key: "bookmark", label: t("lesson.bookmark"), icon: bookmark ? <BookmarkCheck size={20} /> : <BookMarked size={20} />, onClick: toggleBookmark, active: !!bookmark },
            { key: "ai", label: t("lesson.aiTutor"), icon: <Sparkles size={20} />, onClick: () => setAiOpen(true), active: aiOpen },
          ].map(({ key, label, icon, onClick, active }) => (
            <button key={key} onClick={onClick} className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] ${active ? "text-accent" : "text-muted"}`}>
              {icon}
              {label}
            </button>
          ))}
          <button
            onClick={toggleComplete}
            className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] ${completion?.completed ? "text-accent" : "text-muted"}`}
          >
            {completion?.completed ? <CircleCheck size={20} /> : <Circle size={20} />}
            {completion?.completed ? t("lesson.completed") : t("lesson.markComplete")}
          </button>
          <button
            onClick={() => setMobileNavMode("global")}
            aria-label={t("lesson.showNav")}
            className="flex w-12 shrink-0 items-center justify-center text-muted"
          >
            <ChevronsDownUp size={18} />
          </button>
        </div>
      )}

      {/* module switcher */}
      {moduleSheetOpen && (
        <div className="fixed inset-0 z-50 bg-black/50" onClick={() => setModuleSheetOpen(false)}>
          <div
            className="safe-bottom absolute inset-x-0 bottom-0 max-h-[70dvh] overflow-y-auto rounded-t-2xl border-t border-line bg-elev p-4 md:bottom-auto md:left-auto md:right-6 md:top-20 md:max-h-[75dvh] md:w-[420px] md:rounded-2xl md:border"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <div className="text-[14px] font-semibold">{t("lesson.switchModule")}</div>
              <button onClick={() => setModuleSheetOpen(false)} className="rounded p-1.5 text-muted hover:bg-hover"><X size={18} /></button>
            </div>
            <ol className="space-y-0.5">
              {modules.map((m, i) => {
                const current = m.slug === moduleSlug;
                return (
                  <li key={m.slug}>
                    <Link
                      href={`/course/${courseId}/${m.slug}`}
                      onClick={() => setModuleSheetOpen(false)}
                      className={`flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-hover ${
                        current ? "bg-hover" : ""
                      }`}
                    >
                      <span className={`w-6 text-[12px] font-medium tabular-nums ${current ? "text-accent" : "text-faint"}`}>
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span className={`min-w-0 flex-1 truncate text-[14px] ${current ? "font-medium text-accent" : completedModuleIds.has(m.id) ? "text-muted line-through decoration-1" : ""}`}>
                        {m.name}
                      </span>
                      {current && <span className="shrink-0 rounded-full border border-accent/50 px-2 py-0.5 text-[10px] text-accent">{t("lesson.currentModule")}</span>}
                      {completedModuleIds.has(m.id) && !current && <CircleCheck size={15} className="shrink-0 text-accent" />}
                    </Link>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      )}

      {/* mobile TOC bottom sheet */}
      {tocOpen && (
        <div className="fixed inset-0 z-50 bg-black/50" onClick={() => setTocOpen(false)}>
          <div
            className="safe-bottom absolute inset-x-0 bottom-0 max-h-[70dvh] overflow-y-auto rounded-t-2xl border-t border-line bg-elev p-4 pb-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <div className="text-[14px] font-semibold">{t("lesson.contents")}</div>
              <button onClick={() => setTocOpen(false)} className="rounded p-1.5 text-muted hover:bg-hover"><X size={18} /></button>
            </div>
            <TocList compact />
          </div>
        </div>
      )}

      {aiOpen && <AiDrawer courseId={courseId} moduleSlug={moduleSlug} sectionTitle={lesson.sections.find((s) => s.id === activeSection)?.title ?? lesson.title} sectionText={activeSection ? contentRef.current?.querySelector(`#${CSS.escape(activeSection)}`)?.textContent ?? "" : ""} onClose={() => setAiOpen(false)} />}

      {/* tap-to-reveal zones — only relevant in focus mode; the touch handler effect is gated on focusMode */}
      {focusMode && (
        <>
          <div className="focus-zone focus-zone-top" aria-hidden />
          <div className="focus-zone focus-zone-bottom" aria-hidden />
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------

function AiDrawer({ courseId, moduleSlug, sectionTitle, sectionText, onClose }: {
  courseId: string; moduleSlug: string; sectionTitle: string; sectionText: string; onClose: () => void;
}) {
  const { t } = useTranslation();
  const [answer, setAnswer] = useState<string | null>(null);
  const [mode, setMode] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const ask = async (skill: string, custom?: string) => {
    setLoading(true);
    setMode(custom ?? skill);
    setAnswer(null);
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ skill, question: custom, context: { courseId, moduleId: moduleSlug, sectionTitle, sectionText: sectionText.slice(0, 6000) } }),
      });
      const data = await res.json();
      setAnswer(res.ok ? data.answer : data.error ?? "Request failed");
    } catch {
      setAnswer("Network error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50" onClick={onClose}>
      <div
        className="safe-bottom absolute inset-x-0 bottom-0 max-h-[80dvh] overflow-y-auto rounded-t-2xl border-t border-line bg-elev p-5 md:inset-y-0 md:left-auto md:right-0 md:max-h-none md:w-[440px] md:rounded-none md:border-l"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="text-[15px] font-semibold">{t("lesson.aiTutor")}</div>
          <button onClick={onClose} className="rounded p-1.5 text-muted hover:bg-hover"><X size={18} /></button>
        </div>
        <p className="mb-4 text-[13px] text-muted">{t("lesson.scopedTo")}: <span className="font-medium text-fg">{sectionTitle}</span></p>
        <div className="flex flex-wrap gap-2">
          {["feynman", "reframe", "drill"].map((skill) => (
            <button
              key={skill}
              onClick={() => ask(skill)}
              className="rounded-full border border-line px-4 py-2 text-[13px] font-medium capitalize transition-colors hover:bg-hover"
            >
              {skill === "feynman" ? t("lesson.explainSimply") : skill === "reframe" ? t("lesson.reframe") : t("lesson.drill")}
            </button>
          ))}
        </div>
        <form
          className="mt-4 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const input = (e.currentTarget.elements.namedItem("q") as HTMLInputElement);
            if (input.value.trim()) ask("ask", input.value.trim());
          }}
        >
          <input name="q" placeholder={t("lesson.askPlaceholder")} className="min-w-0 flex-1 rounded-lg border border-line bg-bg px-3 py-2 text-[14px] outline-none focus:border-accent" />
          <button className="rounded-lg bg-accent px-4 text-[13px] font-semibold text-accent-fg">{t("lesson.ask")}</button>
        </form>
        {loading && <div className="mt-5 animate-pulse text-[14px] text-muted">{t("lesson.thinking")}</div>}
        {answer && (
          <div className="mt-5 rounded-xl border border-line bg-bg p-4 text-[14.5px] leading-relaxed whitespace-pre-wrap">
            {answer}
          </div>
        )}
      </div>
    </div>
  );
}
