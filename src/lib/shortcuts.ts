import type { ThemeName, WidthName } from "@/stores/settings";

export type ShortcutScope = "global" | "lesson";

export interface Shortcut {
  key: string;
  id: string;
  scope: ShortcutScope;
  /** Requires Cmd/Ctrl */
  mod?: boolean;
  /** Requires Shift (e.g. `?` on US layout) */
  shift?: boolean;
}

export const THEME_CYCLE: ThemeName[] = [
  "dark",
  "light",
  "sepia",
  "nord",
  "monokai",
  "dracula",
  "tokyo-night",
  "catppuccin",
  "gruvbox",
];

export const WIDTH_CYCLE: WidthName[] = ["narrow", "standard", "wide"];

export const SHORTCUTS: Shortcut[] = [
  // ── Global ──
  { key: "k", id: "search", scope: "global", mod: true },
  { key: "?", id: "help", scope: "global" },
  { key: "Escape", id: "close", scope: "global" },

  // ── Lesson navigation ──
  { key: "ArrowLeft", id: "prevModule", scope: "lesson" },
  { key: "ArrowRight", id: "nextModule", scope: "lesson" },
  ...([1, 2, 3, 4, 5, 6, 7, 8, 9] as const).map(
    (n): Shortcut => ({ key: String(n), id: `jumpSection${n}`, scope: "lesson" }),
  ),

  // ── Lesson actions ──
  { key: "b", id: "bookmark", scope: "lesson" },
  { key: "a", id: "toggleAI", scope: "lesson" },
  { key: "f", id: "focusMode", scope: "lesson" },

  // ── Reading tuning ──
  { key: "=", id: "incFontSize", scope: "lesson" },
  { key: "+", id: "incFontSize", scope: "lesson" },
  { key: "-", id: "decFontSize", scope: "lesson" },
  { key: "0", id: "resetFontSize", scope: "lesson" },
  { key: "t", id: "cycleTheme", scope: "lesson" },
  { key: "w", id: "cycleWidth", scope: "lesson" },
  { key: "r", id: "toggleFont", scope: "lesson" },
];

const ID_TO_SHORTCUT: Record<string, Shortcut> = {};
for (const s of SHORTCUTS) ID_TO_SHORTCUT[s.id] = s;

export function shortcutKey(id: string): Shortcut | undefined {
  return ID_TO_SHORTCUT[id];
}
