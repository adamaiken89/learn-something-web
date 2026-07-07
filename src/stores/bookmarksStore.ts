import { create } from "zustand";

import { getSupabase } from "../lib/supabase";
import type { Bookmark } from "../lib/types";
import { showToast } from "../toast";

function key(courseId: string, moduleId: string) {
  return `${courseId}:${moduleId}`;
}

function rowToBookmark(row: {
  id: string;
  course_id: string;
  module_id: string;
  title: string;
  section_id: string | null;
  scroll_position: number | null;
  created_at: string;
}): Bookmark {
  return {
    id: row.id,
    courseID: row.course_id,
    moduleID: row.module_id,
    title: row.title,
    sectionID: row.section_id,
    scrollPosition: row.scroll_position ?? 0,
    createdAt: row.created_at,
  };
}

interface BookmarksState {
  byModule: Record<string, Bookmark[]>;
  loading: Record<string, boolean>;
  load(courseId: string, moduleId: string): Promise<void>;
  toggle(
    courseId: string,
    moduleId: string,
    title: string,
    sectionID: string | null,
  ): Promise<void>;
  remove(id: string): Promise<void>;
  getForModule(courseId: string, moduleId: string): Bookmark[];
  getActive(
    courseId: string,
    moduleId: string,
    sectionID: string | null,
  ): Bookmark | undefined;
}

export const useBookmarksStore = create<BookmarksState>((set, get) => ({
  byModule: {},
  loading: {},

  load: async (courseId, moduleId) => {
    const sb = getSupabase();
    if (!sb) return;
    const k = key(courseId, moduleId);
    set((s) => ({ loading: { ...s.loading, [k]: true } }));
    try {
      const { data } = await sb
        .from("bookmarks")
        .select("*")
        .eq("course_id", courseId)
        .eq("module_id", moduleId);
      set((s) => ({
        byModule: { ...s.byModule, [k]: (data ?? []).map(rowToBookmark) },
      }));
    } catch {
      showToast.error("toast.loadFailed");
      set((s) => ({ byModule: { ...s.byModule, [k]: [] } }));
    } finally {
      set((s) => ({ loading: { ...s.loading, [k]: false } }));
    }
  },

  toggle: async (courseId, moduleId, title, sectionID) => {
    const sb = getSupabase();
    if (!sb) return;
    const k = key(courseId, moduleId);
    const existing = sectionID
      ? get().byModule[k]?.find((b) => b.sectionID === sectionID)
      : get().byModule[k]?.find((b) => !b.sectionID);
    if (existing) {
      try {
        await sb.from("bookmarks").delete().eq("id", existing.id);
        set((s) => ({
          byModule: {
            ...s.byModule,
            [k]: s.byModule[k]?.filter((b) => b.id !== existing.id) ?? [],
          },
        }));
      } catch {
        showToast.error("toast.deleteFailed");
      }
    } else {
      try {
        const { data, error } = await sb
          .from("bookmarks")
          .insert({
            course_id: courseId,
            module_id: moduleId,
            title,
            section_id: sectionID,
          })
          .select()
          .single();
        if (error) throw error;
        if (!data) return;
        const bookmark = rowToBookmark(data);
        set((s) => ({
          byModule: {
            ...s.byModule,
            [k]: [...(s.byModule[k] ?? []), bookmark],
          },
        }));
      } catch {
        showToast.error("toast.saveFailed");
      }
    }
  },

  remove: async (id) => {
    const sb = getSupabase();
    if (!sb) return;
    try {
      await sb.from("bookmarks").delete().eq("id", id);
      set((s) => {
        const byModule = { ...s.byModule };
        for (const k of Object.keys(byModule)) {
          byModule[k] = byModule[k].filter((b) => b.id !== id);
        }
        return { byModule };
      });
    } catch {
      showToast.error("toast.deleteFailed");
    }
  },

  getForModule: (courseId, moduleId) => {
    return get().byModule[key(courseId, moduleId)] ?? [];
  },

  getActive: (courseId, moduleId, sectionID) => {
    const bookmarks = get().byModule[key(courseId, moduleId)] ?? [];
    return sectionID
      ? bookmarks.find((b) => b.sectionID === sectionID)
      : bookmarks.find((b) => !b.sectionID);
  },
}));
