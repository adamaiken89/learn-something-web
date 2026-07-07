import { create } from "zustand";

import { getSupabase } from "../lib/supabase";
import type { Note } from "../lib/types";
import { showToast } from "../toast";

function key(courseId: string, moduleId: string) {
  return `${courseId}:${moduleId}`;
}

function rowToNote(row: {
  id: string;
  course_id: string;
  module_id: string;
  content: string;
  highlight_id: string | null;
  section_id: string | null;
  created_at: string;
  updated_at: string;
}): Note {
  return {
    id: row.id,
    courseID: row.course_id,
    moduleID: row.module_id,
    content: row.content,
    highlightID: row.highlight_id,
    sectionID: row.section_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

interface NotesState {
  byModule: Record<string, Note[]>;
  loading: Record<string, boolean>;
  load(courseId: string, moduleId: string): Promise<void>;
  add(note: {
    courseID: string;
    moduleID: string;
    content: string;
    sectionID?: string;
    highlightID?: string;
  }): Promise<void>;
  update(id: string, content: string): Promise<void>;
  remove(id: string): Promise<void>;
}

export const useNotesStore = create<NotesState>((set) => ({
  byModule: {},
  loading: {},

  load: async (courseId, moduleId) => {
    const sb = getSupabase();
    if (!sb) return;
    const k = key(courseId, moduleId);
    set((s) => ({ loading: { ...s.loading, [k]: true } }));
    try {
      const { data } = await sb
        .from("notes")
        .select("*")
        .eq("course_id", courseId)
        .eq("module_id", moduleId);
      set((s) => ({
        byModule: { ...s.byModule, [k]: (data ?? []).map(rowToNote) },
      }));
    } catch {
      showToast.error("toast.loadFailed");
      set((s) => ({ byModule: { ...s.byModule, [k]: [] } }));
    } finally {
      set((s) => ({ loading: { ...s.loading, [k]: false } }));
    }
  },

  add: async (note) => {
    const sb = getSupabase();
    if (!sb) return;
    try {
      const { data, error } = await sb
        .from("notes")
        .insert({
          course_id: note.courseID,
          module_id: note.moduleID,
          content: note.content,
          highlight_id: note.highlightID ?? null,
          section_id: note.sectionID ?? null,
        })
        .select()
        .single();
      if (error) throw error;
      if (!data) return;
      const created = rowToNote(data);
      const k = key(note.courseID, note.moduleID);
      set((s) => ({
        byModule: { ...s.byModule, [k]: [...(s.byModule[k] ?? []), created] },
      }));
    } catch {
      showToast.error("toast.saveFailed");
    }
  },

  update: async (id, content) => {
    const sb = getSupabase();
    if (!sb) return;
    try {
      await sb
        .from("notes")
        .update({ content, updated_at: new Date().toISOString() })
        .eq("id", id);
      set((s) => {
        const byModule = { ...s.byModule };
        for (const k of Object.keys(byModule)) {
          byModule[k] = byModule[k].map((n) =>
            n.id === id
              ? { ...n, content, updatedAt: new Date().toISOString() }
              : n,
          );
        }
        return { byModule };
      });
    } catch {
      showToast.error("toast.saveFailed");
    }
  },

  remove: async (id) => {
    const sb = getSupabase();
    if (!sb) return;
    try {
      await sb.from("notes").delete().eq("id", id);
      set((s) => {
        const byModule = { ...s.byModule };
        for (const k of Object.keys(byModule)) {
          byModule[k] = byModule[k].filter((n) => n.id !== id);
        }
        return { byModule };
      });
    } catch {
      showToast.error("toast.deleteFailed");
    }
  },
}));
