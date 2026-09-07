"use client";

import { useTranslation } from "react-i18next";
import { X } from "lucide-react";
import { useUI } from "@/stores/ui";
import { SHORTCUTS, type Shortcut } from "@/lib/shortcuts";

const KEY_DISPLAY: Record<string, string> = {
  ArrowLeft: "←",
  ArrowRight: "→",
  ArrowUp: "↑",
  ArrowDown: "↓",
  Escape: "Esc",
  "?": "?",
};

const GROUPS: Array<{ id: string; labelKey: string; filter: (s: Shortcut) => boolean }> = [
  { id: "global", labelKey: "shortcuts.group.global", filter: (s) => s.scope === "global" && s.id !== "close" },
  { id: "nav", labelKey: "shortcuts.group.nav", filter: (s) => s.id === "prevModule" || s.id === "nextModule" || s.id.startsWith("jumpSection") },
  { id: "actions", labelKey: "shortcuts.group.actions", filter: (s) => ["bookmark", "toggleAI", "focusMode"].includes(s.id) },
  { id: "reading", labelKey: "shortcuts.group.reading", filter: (s) => ["incFontSize", "decFontSize", "resetFontSize", "cycleTheme", "cycleWidth", "toggleFont"].includes(s.id) },
];

function formatKey(s: Shortcut): string {
  const key = KEY_DISPLAY[s.key] ?? (s.key.length === 1 ? s.key.toUpperCase() : s.key);
  return s.mod ? `⌘${key}` : key;
}

export function ShortcutsHelp() {
  const { t } = useTranslation();
  const open = useUI((s) => s.helpOpen);
  const closeHelp = useUI((s) => s.closeHelp);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" onClick={closeHelp}>
      <div
        className="mx-auto mt-[10vh] w-[min(92vw,560px)] overflow-hidden rounded-2xl border border-line bg-elev shadow-[var(--shadow)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <div className="text-[14px] font-semibold">{t("shortcuts.title")}</div>
          <button onClick={closeHelp} aria-label={t("lesson.close")} className="rounded p-1 text-muted hover:text-fg">
            <X size={18} />
          </button>
        </div>
        <div className="max-h-[60vh] space-y-4 overflow-y-auto p-4 text-[13px]">
          {GROUPS.map((g) => {
            const items = SHORTCUTS.filter(g.filter);
            if (items.length === 0) return null;
            return (
              <div key={g.id}>
                <div className="mb-1.5 text-[10.5px] font-semibold tracking-wider text-faint uppercase">
                  {t(g.labelKey)}
                </div>
                <div className="space-y-1">
                  {items.map((s) => (
                    <div key={s.id} className="flex items-center justify-between gap-3 rounded-md px-1 py-0.5">
                      <span className="text-muted">{t(`shortcuts.${s.id}`)}</span>
                      <kbd className="rounded border border-line bg-bg px-1.5 py-0.5 text-[11px] font-medium text-muted">
                        {formatKey(s)}
                      </kbd>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
