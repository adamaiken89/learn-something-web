import { useCallback, useEffect, useMemo } from "react";

import type { SRSCard, SRSDeck } from "../lib/types";
import { useSRSStore } from "../stores/srsStore";
import type { FilterMode } from "./useCardReviewState";
import { useCardReviewState } from "./useCardReviewState";

interface UseReviewStateReturn {
  cards: SRSCard[];
  loading: boolean;
  currentIndex: number;
  showAnswer: boolean;
  filter: FilterMode;
  currentCard: SRSCard | undefined;
  setShowAnswer: (v: boolean) => void;
  setFilter: (f: FilterMode) => void;
  handleReview: (correct: boolean) => Promise<void>;
  handleToggleStar: () => Promise<void>;
  reload: () => void;
}

export function useReviewState(courseId: string): UseReviewStateReturn {
  const { decks, loadDeck, reviewCard, toggleStarCard } = useSRSStore();
  const deck: SRSDeck = useMemo(
    () => decks[courseId] ?? { cards: {} },
    [decks, courseId],
  );

  useEffect(() => {
    void loadDeck(courseId);
  }, [courseId, loadDeck]);

  const fetchAll = useCallback(async () => {
    return Object.values(deck.cards);
  }, [deck]);

  const filterCards = useCallback((cards: SRSCard[], filter: FilterMode) => {
    if (filter === "due")
      return cards.filter((c) => new Date(c.nextReviewDate) <= new Date());
    if (filter === "starred") return cards.filter((c) => c.isStarred);
    return cards;
  }, []);

  const reviewCardWrap = useCallback(
    async (card: SRSCard, correct: boolean) => {
      await reviewCard(courseId, card.id, correct);
    },
    [courseId, reviewCard],
  );

  const toggleStarWrap = useCallback(
    async (card: SRSCard) => {
      await toggleStarCard(courseId, card.id);
      return { ...card, isStarred: !card.isStarred };
    },
    [courseId, toggleStarCard],
  );

  const state = useCardReviewState<SRSCard>({
    fetchAll,
    filterCards,
    reviewCard: reviewCardWrap,
    toggleStar: toggleStarWrap,
    isStarred: useCallback((c: SRSCard) => c.isStarred, []),
  });

  return useMemo(() => state, [state]);
}
