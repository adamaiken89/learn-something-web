import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";

import { useIsMobile } from "../../hooks/useIsMobile";
import { useSelectionStore } from "../../stores/selectionStore";

export default function NotePopover() {
  const { t } = useTranslation();
  const popoverNote = useSelectionStore((s) => s.popoverNote);
  const setPopoverNote = useSelectionStore((s) => s.setPopoverNote);
  const ref = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobile();

  useEffect(() => {
    if (!popoverNote) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setPopoverNote(null);
      }
    };
    const keyHandler = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPopoverNote(null);
    };
    document.addEventListener("mousedown", handler);
    document.addEventListener("keydown", keyHandler);
    return () => {
      document.removeEventListener("mousedown", handler);
      document.removeEventListener("keydown", keyHandler);
    };
  }, [popoverNote, setPopoverNote]);

  if (!popoverNote) return null;

  if (isMobile) {
    return (
      <div
        className="fixed inset-0 z-50 md:hidden bg-black/50"
        onClick={(e) => {
          if (e.target === e.currentTarget) setPopoverNote(null);
        }}
      >
        <div
          ref={ref}
          data-testid="note-popover"
          className="absolute bottom-0 left-0 right-0 bg-slate-800 border-t border-slate-700 rounded-t-2xl p-4 shadow-2xl max-h-[50vh] overflow-y-auto safe-area-bottom"
        >
          <div className="w-10 h-1 bg-slate-600 rounded-full mx-auto mb-3" />
          <div className="flex items-center justify-between mb-2">
            <p className="text-[10px] text-slate-500 font-medium uppercase tracking-wide">
              {t("icons.note")} {t("studyTools.notes")}
            </p>
            <button
              onClick={() => setPopoverNote(null)}
              className="text-slate-400 hover:text-white text-sm min-h-[44px] min-w-[44px] flex items-center justify-center -mr-2"
              aria-label={t("common.close")}
            >
              ✕
            </button>
          </div>
          <p className="text-sm text-slate-200 whitespace-pre-wrap">{popoverNote.note.content}</p>
        </div>
      </div>
    );
  }

  const clampedTop = Math.max(8, popoverNote.y - 120);
  const clampedLeft = Math.min(Math.max(8, popoverNote.x), window.innerWidth - 8);

  return (
    <div
      ref={ref}
      data-testid="note-popover"
      className="fixed z-50 bg-slate-800 border border-slate-600 rounded-lg p-3 shadow-xl max-w-xs"
      style={{
        left: clampedLeft,
        top: clampedTop,
        transform: "translate(-50%, 0)",
      }}
    >
      <p className="text-[10px] text-slate-500 mb-1.5 font-medium uppercase tracking-wide">
        {t("icons.note")} {t("studyTools.notes")}
      </p>
      <p className="text-xs text-slate-200 whitespace-pre-wrap">{popoverNote.note.content}</p>
    </div>
  );
}
