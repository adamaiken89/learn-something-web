import { create } from "zustand";

import { performReview, toggleStar } from "../lib/srs";
import { getSupabase } from "../lib/supabase";
import type { QuizQuestion, SRSCard, SRSDeck } from "../lib/types";
import { showToast } from "../toast";

interface SRSState {
  decks: Record<string, SRSDeck>;
  loading: Record<string, boolean>;
  loadDeck(courseId: string): Promise<void>;
  reviewCard(courseId: string, cardId: string, correct: boolean): Promise<void>;
  toggleStarCard(courseId: string, cardId: string): Promise<void>;
  createCard(
    courseId: string,
    moduleId: string,
    question: QuizQuestion,
  ): Promise<void>;
}

function rowToCard(row: {
  id: string;
  deck_id: string;
  front: string;
  back: string;
  module_id: string | null;
  ease: number;
  interval: number;
  repetitions: number;
  due_date: string;
  lapses: number;
  stability: number;
  difficulty: number;
  starred: boolean;
}): SRSCard {
  return {
    id: row.id,
    questionId: row.id,
    moduleId: row.module_id ?? "",
    courseId: "",
    question: row.front,
    answer: row.back,
    explanation: "",
    easeFactor: row.ease,
    interval: row.interval,
    repetitions: row.repetitions,
    nextReviewDate: row.due_date,
    lastReviewed: null,
    isStarred: row.starred,
    stability: row.stability,
    difficulty: row.difficulty,
    lapses: row.lapses,
  };
}

function cardToRow(card: SRSCard, deckId: string) {
  return {
    deck_id: deckId,
    front: card.question,
    back: card.answer,
    module_id: card.moduleId,
    ease: card.easeFactor,
    interval: card.interval,
    repetitions: card.repetitions,
    due_date: card.nextReviewDate,
    lapses: card.lapses ?? 0,
    stability: card.stability ?? 0,
    difficulty: card.difficulty ?? 0.5,
    starred: card.isStarred,
  };
}

export const useSRSStore = create<SRSState>((set, get) => ({
  decks: {},
  loading: {},

  loadDeck: async (courseId) => {
    const sb = getSupabase();
    if (!sb) return;
    set((s) => ({ loading: { ...s.loading, [courseId]: true } }));
    try {
      const { data: deckData } = await sb
        .from("srs_decks")
        .select("id")
        .eq("course_id", courseId)
        .maybeSingle();

      let deckId: string;
      if (!deckData) {
        const { data: newDeck, error: createError } = await sb
          .from("srs_decks")
          .insert({ course_id: courseId, name: courseId })
          .select("id")
          .single();
        if (createError) throw createError;
        deckId = newDeck.id;
      } else {
        deckId = deckData.id;
      }

      const { data: cards } = await sb
        .from("srs_cards")
        .select("*")
        .eq("deck_id", deckId);

      const cardMap: Record<string, SRSCard> = {};
      for (const row of cards ?? []) {
        const card = rowToCard(row);
        card.courseId = courseId;
        cardMap[card.id] = card;
      }

      set((s) => ({
        decks: { ...s.decks, [courseId]: { cards: cardMap } },
      }));
    } catch {
      showToast.error("toast.loadFailed");
    } finally {
      set((s) => ({ loading: { ...s.loading, [courseId]: false } }));
    }
  },

  reviewCard: async (courseId, cardId, correct) => {
    const sb = getSupabase();
    if (!sb) return;
    const deck = get().decks[courseId];
    if (!deck) return;
    const card = deck.cards[cardId];
    if (!card) return;

    const updated = performReview(card, correct);
    set((s) => ({
      decks: {
        ...s.decks,
        [courseId]: {
          ...deck,
          cards: { ...deck.cards, [cardId]: updated },
        },
      },
    }));

    try {
      const { error } = await sb
        .from("srs_cards")
        .update({
          ease: updated.easeFactor,
          interval: updated.interval,
          repetitions: updated.repetitions,
          due_date: updated.nextReviewDate,
          lapses: updated.lapses ?? 0,
          stability: updated.stability ?? 0,
          difficulty: updated.difficulty ?? 0.5,
        })
        .eq("id", cardId);
      if (error) throw error;
    } catch {
      showToast.error("toast.saveFailed");
    }
  },

  toggleStarCard: async (courseId, cardId) => {
    const sb = getSupabase();
    if (!sb) return;
    const deck = get().decks[courseId];
    if (!deck) return;

    const updatedDeck = toggleStar(deck, cardId);
    set((s) => ({
      decks: { ...s.decks, [courseId]: updatedDeck },
    }));

    try {
      const card = updatedDeck.cards[cardId];
      await sb
        .from("srs_cards")
        .update({ starred: card.isStarred })
        .eq("id", cardId);
    } catch {
      showToast.error("toast.saveFailed");
    }
  },

  createCard: async (courseId, moduleId, question) => {
    const sb = getSupabase();
    if (!sb) return;
    try {
      const { data: deckData } = await sb
        .from("srs_decks")
        .select("id")
        .eq("course_id", courseId)
        .maybeSingle();
      const deckId = deckData?.id;
      if (!deckId) return;

      const card: SRSCard = {
        id: `${courseId}-${moduleId}-${question.id}`,
        questionId: question.id,
        moduleId,
        courseId,
        question: question.question,
        answer: `${question.answer}. ${question.options[question.answer] || ""}`,
        explanation: question.explanation,
        easeFactor: 2.5,
        interval: 0,
        repetitions: 0,
        nextReviewDate: new Date().toISOString(),
        lastReviewed: null,
        isStarred: false,
      };

      const { data, error } = await sb
        .from("srs_cards")
        .insert(cardToRow(card, deckId))
        .select()
        .single();

      if (error) throw error;
      if (!data) return;

      const savedCard = rowToCard(data);
      savedCard.courseId = courseId;
      set((s) => ({
        decks: {
          ...s.decks,
          [courseId]: {
            cards: {
              ...(s.decks[courseId]?.cards ?? {}),
              [savedCard.id]: savedCard,
            },
          },
        },
      }));
    } catch {
      showToast.error("toast.saveFailed");
    }
  },
}));
