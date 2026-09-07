"use client";

import { create } from "zustand";

export type MobileNavMode = "lesson" | "global";

interface UIState {
  searchOpen: boolean;
  toggleSearch: () => void;
  closeSearch: () => void;
  helpOpen: boolean;
  toggleHelp: () => void;
  closeHelp: () => void;
  /** true while a lesson page is mounted (mobile: its action bar owns the bottom slot) */
  lessonBarActive: boolean;
  /** which bar occupies the bottom slot on mobile lesson pages */
  mobileNavMode: MobileNavMode;
  setLessonBarActive: (active: boolean) => void;
  setMobileNavMode: (mode: MobileNavMode) => void;
}

export const useUI = create<UIState>((set) => ({
  searchOpen: false,
  toggleSearch: () => set((s) => ({ searchOpen: !s.searchOpen })),
  closeSearch: () => set({ searchOpen: false }),
  helpOpen: false,
  toggleHelp: () => set((s) => ({ helpOpen: !s.helpOpen })),
  closeHelp: () => set({ helpOpen: false }),
  lessonBarActive: false,
  mobileNavMode: "lesson",
  setLessonBarActive: (active) => set({ lessonBarActive: active }),
  setMobileNavMode: (mode) => set({ mobileNavMode: mode }),
}));
