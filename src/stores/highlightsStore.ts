import { create } from "zustand";

import { getSupabase } from "../lib/supabase";
import type { Highlight } from "../lib/types";
import { showToast } from "../toast";

function key(courseId: string, moduleId: string) {
  return `${courseId}:${moduleId}`;
}

function rowToHighlight(row: {
  id: string;
  course_id: string;
  module_id: string;
  selected_text: string;
  start_offset: number;
  end_offset: number;
  color: string;
  created_at: string;
}): Highlight {
  return {
    id: row.id,
    courseID: row.course_id,
    moduleID: row.module_id,
    selectedText: row.selected_text,
    startOffset: row.start_offset,
    endOffset: row.end_offset,
    color: row.color,
    createdAt: row.created_at,
  };
}

interface HighlightsState {
  byModule: Record<string, Highlight[]>;
  loading: Record<string, boolean>;
  load(courseId: string, moduleId: string): Promise<void>;
  add(
    courseId: string,
    moduleId: string,
    text: string,
    color: string,
    startOffset?: number,
    endOffset?: number,
  ): Promise<Highlight | undefined>;
  remove(id: string): Promise<void>;
  getForModule(courseId: string, moduleId: string): Highlight[];
}

export const useHighlightsStore = create<HighlightsState>((set, get) => ({
  byModule: {},
  loading: {},

  load: async (courseId, moduleId) => {
    const sb = getSupabase();
    if (!sb) return;
    const k = key(courseId, moduleId);
    set((s) => ({ loading: { ...s.loading, [k]: true } }));
    try {
      const { data } = await sb
        .from("highlights")
        .select("*")
        .eq("course_id", courseId)
        .eq("module_id", moduleId);
      set((s) => ({
        byModule: { ...s.byModule, [k]: (data ?? []).map(rowToHighlight) },
      }));
    } catch {
      showToast.error("toast.loadFailed");
      set((s) => ({ byModule: { ...s.byModule, [k]: [] } }));
    } finally {
      set((s) => ({ loading: { ...s.loading, [k]: false } }));
    }
  },

  add: async (
    courseId,
    moduleId,
    text,
    color,
    startOffset = 0,
    endOffset = 0,
  ): Promise<Highlight | undefined> => {
    const sb = getSupabase();
    if (!sb) return undefined;
    try {
      const { data, error } = await sb
        .from("highlights")
        .insert({
          course_id: courseId,
          module_id: moduleId,
          selected_text: text,
          start_offset: startOffset,
          end_offset: endOffset,
          color,
        })
        .select()
        .single();
      if (error) throw error;
      if (!data) return undefined;
      const highlight = rowToHighlight(data);
      const k = key(courseId, moduleId);
      set((s) => {
        const existing = s.byModule[k] ?? [];
        const idx = existing.findIndex((h) => h.id === highlight.id);
        if (idx >= 0) {
          const next = [...existing];
          next[idx] = highlight;
          return { byModule: { ...s.byModule, [k]: next } };
        }
        return { byModule: { ...s.byModule, [k]: [...existing, highlight] } };
      });
      return highlight;
    } catch {
      showToast.error("toast.saveFailed");
      return undefined;
    }
  },

  remove: async (id) => {
    const sb = getSupabase();
    if (!sb) return;
    try {
      await sb.from("highlights").delete().eq("id", id);
      set((s) => {
        const byModule = { ...s.byModule };
        for (const k of Object.keys(byModule)) {
          byModule[k] = byModule[k].filter((h) => h.id !== id);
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
}));
