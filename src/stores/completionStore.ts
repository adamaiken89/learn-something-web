import { create } from 'zustand';

function key(courseId: string, moduleId: string) {
  return `${courseId}:${moduleId}`;
}

export function countCompleted(completed: Record<string, boolean>, courseId: string): number {
  const prefix = courseId + ':';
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
  setOptimisticCompleted(courseId: string, moduleId: string, value: boolean): void;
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
    const k = key(courseId, moduleId);
    set((s) => ({ completed: { ...s.completed, [k]: false } }));
  },

  loadCourse: async (courseId) => {
    set((s) => ({ loading: { ...s.loading, [courseId]: true } }));
    set((s) => ({
      totalModules: { ...s.totalModules, [courseId]: 0 },
      loading: { ...s.loading, [courseId]: false },
    }));
  },

  loadModules: async (_courseId) => {
    set((s) => ({ completed: { ...s.completed } }));
  },

  loadAll: async (_courseIds) => {
    if (get().loaded) return;
    set({ loaded: true });
  },

  toggle: async (courseId, moduleId) => {
    const k = key(courseId, moduleId);
    set((s) => ({ completed: { ...s.completed, [k]: !s.completed[k] } }));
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
    set((s) => ({ optimisticCompleted: { ...s.optimisticCompleted, [k]: value } }));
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
