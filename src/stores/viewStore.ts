import { create } from "zustand";

import type { Course, ModuleMeta } from "../lib/types";

export type View =
  | { type: "courseList" }
  | { type: "moduleList"; course: Course }
  | { type: "lesson"; course: Course; module: ModuleMeta; sectionID?: string }
  | { type: "quiz"; course: Course; module: ModuleMeta }
  | { type: "clozeQuiz"; course: Course; module: ModuleMeta }
  | { type: "cumulativeQuiz"; course: Course; cumulativeQuizId?: string }
  | { type: "review"; course: Course }
  | { type: "userCardReview"; course: Course }
  | { type: "settings" }
  | { type: "bookmarks" }
  | { type: "dashboard"; courseID?: string };

interface ViewState {
  views: View[];
  push: (view: View) => void;
  pop: () => void;
  popToRoot: () => void;
  replace: (view: View) => void;
  /**
   * Smart back: pop the previous view if one exists, otherwise fall back to
   * the canonical root page for the current view (so a deep-link back always
   * lands somewhere sensible instead of an empty stack).
   */
  back: () => void;
}

/** Canonical root page a view should fall back to when nothing precedes it. */
function rootFor(view?: View): View {
  if (!view) return { type: "courseList" };
  switch (view.type) {
    case "moduleList":
    case "settings":
    case "bookmarks":
    case "dashboard":
      return { type: "courseList" };
    case "lesson":
      return { type: "moduleList", course: view.course };
    case "quiz":
    case "clozeQuiz":
      return { type: "lesson", course: view.course, module: view.module };
    case "cumulativeQuiz":
    case "review":
    case "userCardReview":
      return { type: "moduleList", course: view.course };
    case "courseList":
      return { type: "courseList" };
  }
}

export const useViewStore = create<ViewState>((set) => ({
  views: [] as View[],
  push: (view) => set((s) => ({ views: [...s.views, view] })),
  pop: () => set((s) => ({ views: s.views.slice(0, -1) })),
  popToRoot: () => set({ views: [] as View[] }),
  replace: (view) => set((s) => ({ views: [...s.views.slice(0, -1), view] })),
  back: () =>
    set((s) => {
      if (s.views.length > 1) return { views: s.views.slice(0, -1) };
      const cur = s.views[s.views.length - 1];
      return { views: [rootFor(cur)] };
    }),
}));
