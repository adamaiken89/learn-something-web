import { create } from "zustand";

import { performReview } from "../lib/srs";
import { getSupabase } from "../lib/supabase";
import type { UserCard } from "../lib/types";
import { showToast } from "../toast";

function key(courseId: string, moduleId?: string) {
  return moduleId ? `${courseId}:${moduleId}` : courseId;
}

function rowToCard(row: {
  id: string;
  course_id: string;
  module_id: string | null;
  front: string;
  back: string;
  ease: number;
  interval: number;
  repetitions: number;
  due_date: string;
  lapses: number;
  starred: boolean;
  created_at: string;
}): UserCard {
  return {
    id: row.id,
    courseId: row.course_id,
    moduleId: row.module_id ?? "",
    front: row.front,
    back: row.back,
    easeFactor: row.ease,
    interval: row.interval,
    repetitions: row.repetitions,
    nextReviewDate: row.due_date,
    lastReviewed: null,
    isStarred: row.starred,
    createdAt: row.created_at,
  };
}

function cardToRow(card: UserCard) {
  return {
    course_id: card.courseId,
    module_id: card.moduleId,
    front: card.front,
    back: card.back,
    ease: card.easeFactor,
    interval: card.interval,
    repetitions: card.repetitions,
    due_date: card.nextReviewDate,
    lapses: card.lapses ?? 0,
    starred: card.isStarred,
  };
}

interface UserCardsState {
  byCourse: Record<string, UserCard[]>;
  loading: Record<string, boolean>;
  load(courseId: string, moduleId?: string): Promise<void>;
  create(
    courseId: string,
    moduleId: string,
    front: string,
    back: string,
  ): Promise<void>;
  remove(id: string): Promise<void>;
  review(id: string, correct: boolean): Promise<void>;
  toggleStar(id: string): Promise<void>;
  getCards(courseId: string, moduleId?: string): UserCard[];
}

export const useUserCardsStore = create<UserCardsState>((set, get) => ({
  byCourse: {},
  loading: {},

  load: async (courseId, moduleId) => {
    const sb = getSupabase();
    if (!sb) return;
    const k = key(courseId, moduleId);
    set((s) => ({ loading: { ...s.loading, [k]: true } }));
    try {
      let query = sb.from("user_cards").select("*").eq("course_id", courseId);
      if (moduleId) query = query.eq("module_id", moduleId);
      const { data } = await query;
      set((s) => ({
        byCourse: { ...s.byCourse, [k]: (data ?? []).map(rowToCard) },
      }));
    } catch {
      showToast.error("toast.loadFailed");
      set((s) => ({ byCourse: { ...s.byCourse, [k]: [] } }));
    } finally {
      set((s) => ({ loading: { ...s.loading, [k]: false } }));
    }
  },

  create: async (courseId, moduleId, front, back) => {
    const sb = getSupabase();
    if (!sb) return;
    try {
      const card: UserCard = {
        id: "",
        courseId,
        moduleId,
        front,
        back,
        easeFactor: 2.5,
        interval: 0,
        repetitions: 0,
        nextReviewDate: new Date().toISOString(),
        lastReviewed: null,
        isStarred: false,
        createdAt: new Date().toISOString(),
      };
      const { data, error } = await sb
        .from("user_cards")
        .insert(cardToRow(card))
        .select()
        .single();
      if (error) throw error;
      if (!data) return;
      const created = rowToCard(data);
      const k = key(courseId);
      set((s) => ({
        byCourse: { ...s.byCourse, [k]: [...(s.byCourse[k] ?? []), created] },
      }));
    } catch {
      showToast.error("toast.saveFailed");
    }
  },

  remove: async (id) => {
    const sb = getSupabase();
    if (!sb) return;
    try {
      await sb.from("user_cards").delete().eq("id", id);
      set((s) => {
        const byCourse = { ...s.byCourse };
        for (const k of Object.keys(byCourse)) {
          byCourse[k] = byCourse[k].filter((c) => c.id !== id);
        }
        return { byCourse };
      });
    } catch {
      showToast.error("toast.deleteFailed");
    }
  },

  review: async (id, correct) => {
    const sb = getSupabase();
    if (!sb) return;
    const { byCourse } = get();
    let card: UserCard | undefined;
    for (const cards of Object.values(byCourse)) {
      card = cards.find((c) => c.id === id);
      if (card) break;
    }
    if (!card) return;

    const srsCard = {
      id: card.id,
      questionId: card.id,
      moduleId: card.moduleId,
      courseId: card.courseId,
      question: card.front,
      answer: card.back,
      explanation: "",
      easeFactor: card.easeFactor,
      interval: card.interval,
      repetitions: card.repetitions,
      nextReviewDate: card.nextReviewDate,
      lastReviewed: card.lastReviewed,
      isStarred: card.isStarred,
    };
    const updated = performReview(srsCard, correct);

    const updatedCard: UserCard = {
      ...card,
      easeFactor: updated.easeFactor,
      interval: updated.interval,
      repetitions: updated.repetitions,
      nextReviewDate: updated.nextReviewDate,
      lastReviewed: updated.lastReviewed,
      lapses: updated.lapses,
    };

    set((s) => {
      const byCourse = { ...s.byCourse };
      for (const k of Object.keys(byCourse)) {
        byCourse[k] = byCourse[k].map((c) => (c.id === id ? updatedCard : c));
      }
      return { byCourse };
    });

    try {
      await sb
        .from("user_cards")
        .update({
          ease: updated.easeFactor,
          interval: updated.interval,
          repetitions: updated.repetitions,
          due_date: updated.nextReviewDate,
          lapses: updated.lapses ?? 0,
        })
        .eq("id", id);
    } catch {
      showToast.error("toast.saveFailed");
    }
  },

  toggleStar: async (id) => {
    const sb = getSupabase();
    if (!sb) return;
    const { byCourse } = get();
    let card: UserCard | undefined;
    for (const cards of Object.values(byCourse)) {
      card = cards.find((c) => c.id === id);
      if (card) break;
    }
    if (!card) return;

    set((s) => {
      const byCourse = { ...s.byCourse };
      for (const k of Object.keys(byCourse)) {
        byCourse[k] = byCourse[k].map((c) =>
          c.id === id ? { ...c, isStarred: !c.isStarred } : c,
        );
      }
      return { byCourse };
    });

    try {
      await sb
        .from("user_cards")
        .update({ starred: !card.isStarred })
        .eq("id", id);
    } catch {
      showToast.error("toast.saveFailed");
    }
  },

  getCards: (courseId, moduleId) => {
    if (moduleId) {
      return get().byCourse[key(courseId, moduleId)] ?? [];
    }
    return get().byCourse[courseId] ?? [];
  },
}));
