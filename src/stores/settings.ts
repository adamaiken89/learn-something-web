"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type ThemeName = "dark" | "light" | "sepia" | "nord" | "monokai" | "dracula" | "tokyo-night" | "catppuccin" | "gruvbox";
export type WidthName = "narrow" | "standard" | "wide";
export type UiLanguage = "en" | "zh-HK";

export type FocusAuto = "off" | "lesson";

interface SettingsState {
  theme: ThemeName;
  fontSize: number; // px
  width: WidthName;
  readerFont: "serif" | "sans";
  focusMode: boolean;
  focusAuto: FocusAuto;
  language: UiLanguage;
  set: (patch: Partial<Omit<SettingsState, "set">>) => void;
}

const MEASURE: Record<WidthName, string> = { narrow: "44rem", standard: "56rem", wide: "64rem" };

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      theme: "dark",
      fontSize: 18,
      width: "standard",
      readerFont: "serif",
      focusMode: false,
      focusAuto: "off",
      language: "en",
      set: (patch) => set(patch),
    }),
    { name: "learn-settings" },
  ),
);

/** Apply settings as CSS custom properties + data-theme on <html>. */
export function applySettings(s: SettingsState) {
  const html = document.documentElement;
  html.dataset.theme = s.theme;
  html.lang = s.language;
  html.style.setProperty("--reader-size", `${s.fontSize}px`);
  html.style.setProperty("--reader-measure", MEASURE[s.width]);
  html.style.setProperty("--reader-font", s.readerFont === "serif" ? "var(--font-serif)" : "var(--font-sans)");
  applyFocusMode(s.focusMode);
}

/** Toggle the focus-mode body class without touching persisted state.
 *  Used by LessonShell auto-enable, keyboard shortcuts, and the focus pill. */
export function applyFocusMode(on: boolean) {
  document.body.classList.toggle("focus-mode", on);
}
