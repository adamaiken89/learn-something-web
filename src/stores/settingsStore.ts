import { create } from "zustand";

import i18n from "../i18n";
import * as gemini from "../lib/gemini";
import { loadPreferences, syncPreference } from "../lib/settingsSync";
import type { Theme } from "../themes";
import { THEMES } from "../themes";
import { getStored, store } from "./storageUtils";

export type ContentWidth = "narrow" | "standard" | "wide";
export type TransitionStyle = "none" | "flip" | "slide" | "fade";
export type ReadingMode = "normal" | "active";

interface SettingsState {
  fontSize: number;
  theme: Theme;
  contentWidth: ContentWidth;
  showSections: boolean;
  hasApiKey: boolean;
  focusMode: boolean;
  rightPanel: 'sections' | 'ai' | 'notes' | false;
  setRightPanel: (v: 'sections' | 'ai' | 'notes' | false) => void;
  locale: string;
  transitionStyle: TransitionStyle;
  readingMode: ReadingMode;
  incFontSize: () => void;
  decFontSize: () => void;
  setFontSize: (v: number) => void;
  cycleTheme: () => void;
  setTheme: (t: Theme) => void;
  setContentWidth: (v: ContentWidth) => void;
  cycleContentWidth: () => void;
  toggleSections: () => void;
  setHasApiKey: (v: boolean) => void;
  toggleFocusMode: () => void;
  setLocale: (l: string) => void;
  setTransitionStyle: (v: TransitionStyle) => void;
  cycleTransition: () => void;
  setReadingMode: (v: ReadingMode) => void;
  loadFromSupabase: () => Promise<void>;
}

const migrateWidth = (): ContentWidth => {
  const saved = getStored<unknown>("coursereader-width", undefined);
  if (saved === "narrow" || saved === "standard" || saved === "wide")
    return saved;
  const legacy = getStored<boolean | undefined>("coursereader-wide", undefined);
  if (legacy === true) return "wide";
  if (legacy === false) return "narrow";
  return "standard";
};

export const useSettingsStore = create<SettingsState>((set) => ({
  fontSize: getStored<number>("coursereader-fontsize", 16),
  theme: getStored<Theme>("coursereader-theme", "dark"),
  contentWidth: migrateWidth(),
  showSections: getStored<boolean>("coursereader-sections", true),
  focusMode: getStored<boolean>("coursereader-focus", false),
  rightPanel: 'sections' as 'sections' | 'ai' | 'notes' | false,
  setRightPanel: (v) => set({ rightPanel: v }),
  locale: getStored<string>("coursereader-locale", "en-US"),
  transitionStyle: getStored<TransitionStyle>(
    "coursereader-transition",
    "none",
  ),
  readingMode: getStored<ReadingMode>("coursereader-reading-mode", "normal"),
  hasApiKey: gemini.hasKey(),

  incFontSize: () =>
    set((s) => {
      const next = Math.min(28, s.fontSize + 2);
      store("coursereader-fontsize", next);
      void syncPreference("fontSize", next);
      return { fontSize: next };
    }),

  decFontSize: () =>
    set((s) => {
      const next = Math.max(10, s.fontSize - 2);
      store("coursereader-fontsize", next);
      void syncPreference("fontSize", next);
      return { fontSize: next };
    }),

  setFontSize: (v) => {
    store("coursereader-fontsize", v);
    void syncPreference("fontSize", v);
    set({ fontSize: v });
  },

  cycleTheme: () =>
    set((s) => {
      const idx = THEMES.indexOf(s.theme);
      const next = THEMES[(idx + 1) % THEMES.length];
      store("coursereader-theme", next);
      void syncPreference("theme", next);
      return { theme: next };
    }),

  setTheme: (t) => {
    store("coursereader-theme", t);
    void syncPreference("theme", t);
    set({ theme: t });
  },

  setContentWidth: (v) => {
    store("coursereader-width", v);
    void syncPreference("contentWidth", v);
    set({ contentWidth: v });
  },

  cycleContentWidth: () =>
    set((s) => {
      const order: ContentWidth[] = ["narrow", "standard", "wide"];
      const idx = order.indexOf(s.contentWidth);
      const next = order[(idx + 1) % order.length];
      store("coursereader-width", next);
      void syncPreference("contentWidth", next);
      return { contentWidth: next };
    }),

  toggleSections: () =>
    set((s) => {
      const next = !s.showSections;
      store("coursereader-sections", next);
      void syncPreference("showSections", next);
      return { showSections: next };
    }),

  setHasApiKey: (v) => set({ hasApiKey: v }),

  toggleFocusMode: () =>
    set((s) => {
      const next = !s.focusMode;
      store("coursereader-focus", next);
      void syncPreference("focusMode", next);
      return { focusMode: next };
    }),

  setLocale: (l) => {
    store("coursereader-locale", l);
    void i18n.changeLanguage(l);
    void syncPreference("locale", l);
    set({ locale: l });
  },

  setTransitionStyle: (v) => {
    store("coursereader-transition", v);
    void syncPreference("transitionStyle", v);
    set({ transitionStyle: v });
  },

  cycleTransition: () =>
    set((s) => {
      const order: TransitionStyle[] = ["none", "flip", "slide", "fade"];
      const idx = order.indexOf(s.transitionStyle);
      const next = order[(idx + 1) % order.length];
      store("coursereader-transition", next);
      void syncPreference("transitionStyle", next);
      return { transitionStyle: next };
    }),

  setReadingMode: (v) => {
    store("coursereader-reading-mode", v);
    void syncPreference("readingMode", v);
    set({ readingMode: v });
  },

  loadFromSupabase: async () => {
    const prefs = await loadPreferences();
    if (!prefs) return;
    const updates: Partial<SettingsState> = {};
    if (typeof prefs.fontSize === "number") {
      updates.fontSize = prefs.fontSize;
      store("coursereader-fontsize", prefs.fontSize);
    }
    if (typeof prefs.theme === "string") {
      updates.theme = prefs.theme as Theme;
      store("coursereader-theme", prefs.theme);
    }
    if (
      typeof prefs.contentWidth === "string" &&
      ["narrow", "standard", "wide"].includes(prefs.contentWidth)
    ) {
      updates.contentWidth = prefs.contentWidth as ContentWidth;
      store("coursereader-width", prefs.contentWidth);
    }
    if (typeof prefs.showSections === "boolean") {
      updates.showSections = prefs.showSections;
      store("coursereader-sections", prefs.showSections);
    }
    if (typeof prefs.focusMode === "boolean") {
      updates.focusMode = prefs.focusMode;
      store("coursereader-focus", prefs.focusMode);
    }
    if (typeof prefs.locale === "string") {
      updates.locale = prefs.locale;
      store("coursereader-locale", prefs.locale);
    }
    if (typeof prefs.transitionStyle === "string") {
      updates.transitionStyle = prefs.transitionStyle as TransitionStyle;
      store("coursereader-transition", prefs.transitionStyle);
    }
    if (typeof prefs.readingMode === "string") {
      updates.readingMode = prefs.readingMode as ReadingMode;
      store("coursereader-reading-mode", prefs.readingMode);
    }
    if (Object.keys(updates).length > 0) set(updates);
  },
}));
