import { useCallback } from "react";
import { useTranslation } from "react-i18next";

import FilterBar from "../components/userCards/FilterBar";
import ReviewCardDisplay from "../components/userCards/ReviewCardDisplay";
import type { FilterMode } from "../hooks/useCardReviewState";
import { useCardReviewState } from "../hooks/useCardReviewState";
import type { UserCard } from "../lib/types";
import { useUserCardsStore } from "../stores/usercardsStore";

interface Props {
  courseId: string;
}

export default function UserCardReviewSection({ courseId }: Props) {
  const { t } = useTranslation();
  const { load, review } = useUserCardsStore();

  const fetchAll = useCallback(async () => {
    await load(courseId);
    return useUserCardsStore.getState().getCards(courseId);
  }, [courseId, load]);

  const filterCards = useCallback((cards: UserCard[], filter: FilterMode) => {
    if (filter === "due")
      return cards.filter((c) => new Date(c.nextReviewDate) <= new Date());
    if (filter === "starred") return cards.filter((c) => c.isStarred);
    return cards;
  }, []);

  const reviewCard = useCallback(
    async (card: UserCard, correct: boolean) => {
      await review(card.id, correct);
    },
    [review],
  );

  const toggleStarWrap = useCallback(async (card: UserCard) => {
    const store = useUserCardsStore.getState();
    await store.toggleStar(card.id);
    const updated = { ...card, isStarred: !card.isStarred };
    return updated;
  }, []);

  const {
    cards,
    loading,
    currentIndex,
    showAnswer,
    filter,
    currentCard,
    setShowAnswer,
    setFilter,
    handleReview,
    handleToggleStar,
  } = useCardReviewState<UserCard>({
    fetchAll,
    filterCards,
    reviewCard,
    toggleStar: toggleStarWrap,
    isStarred: useCallback((c: UserCard) => c.isStarred, []),
  });

  if (loading)
    return (
      <div className="p-8 text-center text-gray-400">
        {t("review.loadingCards")}
      </div>
    );

  return (
    <div className="max-w-xl mx-auto">
      <FilterBar filter={filter} onFilter={setFilter} />
      {cards.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-400 mb-4">
            {filter === "due"
              ? t("review.noDueCards")
              : filter === "starred"
                ? t("review.noStarredCards")
                : t("userCardReview.noCards")}
          </p>
          <p className="text-sm text-gray-500">
            {t("userCardReview.noCardsHint")}
          </p>
        </div>
      ) : (
        currentCard && (
          <ReviewCardDisplay
            card={currentCard}
            currentIndex={currentIndex}
            totalCards={cards.length}
            showAnswer={showAnswer}
            onShowAnswer={() => setShowAnswer(true)}
            onReview={handleReview}
            onToggleStar={handleToggleStar}
          />
        )
      )}
    </div>
  );
}
