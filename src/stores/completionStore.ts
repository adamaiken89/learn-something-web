import { create } from "zustand";

import { getSupabase } from "../lib/supabase";
import { logger } from "../logger";
import { showToast } from "../toast";

function key(courseId: string, moduleId: string) {
  return `${courseId}:${moduleId}`;
}

export function countCompleted(
  completed: Record<string, boolean>,
  courseId: string,
): number {
  const prefix = courseId + ":";
  let n = 0;
  for (const [k, v] of Object.entries(completed)) {
    if (k.startsWith(prefix) && v) n++;
  }
  return n;
}

interface CompletionState {
  completed: Record<string, boolean>;
  totalModules: Record<string, number>;
  loading: Record<string, boolean>;
  loaded: boolean;
  optimisticCompleted: Record<string, boolean>;
  load(courseId: string, moduleId: string): Promise<void>;
  loadCourse(courseId: string): Promise<void>;
  loadModules(courseId: string): Promise<void>;
  loadAll(courseIds: string[]): Promise<void>;
  toggle(courseId: string, moduleId: string): Promise<void>;
  get(courseId: string, moduleId: string): boolean;
  getProgress(courseId: string): { completed: number; total: number };
  setOptimisticCompleted(
    courseId: string,
    moduleId: string,
    value: boolean,
  ): void;
  clearOptimisticCompleted(courseId: string, moduleId: string): void;
  getEffectiveCompleted(courseId: string, moduleId: string): boolean;
}

export const useCompletionStore = create<CompletionState>((set, get) => ({
  completed: {},
  totalModules: {},
  loading: {},
  loaded: false,
  optimisticCompleted: {},

  load: async (courseId, moduleId) => {
    const sb = getSupabase();
    if (!sb) return;
    const k = key(courseId, moduleId);
    try {
      const { data } = await sb
        .from("user_progress")
        .select("completed")
        .eq("course_id", courseId)
        .eq("module_id", moduleId)
        .maybeSingle();
      set((s) => ({
        completed: { ...s.completed, [k]: data?.completed ?? false },
      }));
    } catch {
      showToast.error("toast.loadFailed");
    }
  },

  loadCourse: async (courseId) => {
    const sb = getSupabase();
    if (!sb) return;
    set((s) => ({ loading: { ...s.loading, [courseId]: true } }));
    try {
      const { data } = await sb
        .from("user_progress")
        .select("module_id, completed")
        .eq("course_id", courseId);
      set((s) => {
        const completed = { ...s.completed };
        for (const row of data ?? []) {
          completed[`${courseId}:${row.module_id}`] = row.completed;
        }
        return { completed };
      });
    } catch {
      showToast.error("toast.loadFailed");
    } finally {
      set((s) => ({ loading: { ...s.loading, [courseId]: false } }));
    }
  },

  loadModules: async (courseId) => {
    const sb = getSupabase();
    if (!sb) return;
    try {
      const { data } = await sb
        .from("user_progress")
        .select("module_id, completed")
        .eq("course_id", courseId);
      set((s) => {
        const completed = { ...s.completed };
        for (const row of data ?? []) {
          completed[`${courseId}:${row.module_id}`] = row.completed;
        }
        return { completed };
      });
    } catch {
      showToast.error("toast.loadFailed");
    }
  },

  loadAll: async (courseIds) => {
    if (get().loaded) return;
    const sb = getSupabase();
    if (!sb) return;
    try {
      const { data } = await sb
        .from("user_progress")
        .select("course_id, module_id, completed")
        .in("course_id", courseIds);
      set((s) => {
        const completed = { ...s.completed };
        for (const row of data ?? []) {
          completed[`${row.course_id}:${row.module_id}`] = row.completed;
        }
        return { completed, loaded: true };
      });
    } catch {
      set({ loaded: true });
    }
  },

  toggle: async (courseId, moduleId) => {
    const sb = getSupabase();
    if (!sb) {
      const k = key(courseId, moduleId);
      set((s) => ({ completed: { ...s.completed, [k]: !s.completed[k] } }));
      return;
    }
    const k = key(courseId, moduleId);
    const current = get().completed[k] ?? false;
    try {
      const { error } = await sb.from("user_progress").upsert(
        {
          course_id: courseId,
          module_id: moduleId,
          completed: !current,
          completed_at: !current ? new Date().toISOString() : null,
        },
        { onConflict: "user_id,course_id,module_id" },
      );
      if (error) throw error;
      set((s) => ({ completed: { ...s.completed, [k]: !current } }));
      if (!current) {
        logger.info({ courseId, moduleId }, "Module completed");
      }
    } catch {
      showToast.error("toast.loadFailed");
    }
  },

  get: (courseId, moduleId) => {
    return get().completed[key(courseId, moduleId)] ?? false;
  },

  getProgress: (courseId) => {
    return {
      completed: countCompleted(get().completed, courseId),
      total: get().totalModules[courseId] ?? 0,
    };
  },

  setOptimisticCompleted: (courseId, moduleId, value) => {
    const k = key(courseId, moduleId);
    set((s) => ({
      optimisticCompleted: { ...s.optimisticCompleted, [k]: value },
    }));
  },

  clearOptimisticCompleted: (courseId, moduleId) => {
    const k = key(courseId, moduleId);
    set((s) => {
      const next = { ...s.optimisticCompleted };
      delete next[k];
      return { optimisticCompleted: next };
    });
  },

  getEffectiveCompleted: (courseId, moduleId) => {
    const k = key(courseId, moduleId);
    const s = get();
    if (k in s.optimisticCompleted) return s.optimisticCompleted[k];
    return s.completed[k] ?? false;
  },
}));
