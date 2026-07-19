import { useEffect } from "react";
import { useTranslation } from "react-i18next";

import { useLessonViewStore } from "../../stores/lessonViewStore";
import { useSRSStore } from "../../stores/srsStore";

export default function CardsTab() {
  const { t } = useTranslation();
  const courseId = useLessonViewStore((s) => s.courseId);
  const moduleId = useLessonViewStore((s) => s.moduleId);

  const loadDeck = useSRSStore((s) => s.loadDeck);
  const deck = useSRSStore((s) => s.decks[courseId]);
  const loading = useSRSStore((s) => s.loading[courseId]) ?? false;
  const toggleStar = useSRSStore((s) => s.toggleStarCard);

  useEffect(() => {
    void loadDeck(courseId);
  }, [courseId, loadDeck]);

  const moduleCards = deck
    ? Object.values(deck.cards).filter((c) => c.moduleId === moduleId)
    : [];

  if (loading) {
    return (
      <div className="text-xs text-slate-500 text-center py-4">
        {t("common.loading")}
      </div>
    );
  }

  if (moduleCards.length === 0) {
    return (
      <div className="text-xs text-slate-500 text-center py-4">
        {t("studyTools.noCards")}
      </div>
    );
  }

  return (
    <div className="space-y-2 px-3 py-2">
      {moduleCards.map((card) => (
        <div
          key={card.id}
          className="bg-slate-800 border border-slate-700 rounded-lg p-3"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <p className="text-xs text-slate-200 line-clamp-2">
                {card.question}
              </p>
              <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                {card.answer}
              </p>
            </div>
            <button
              onClick={() => void toggleStar(courseId, card.id)}
              className={`shrink-0 text-sm px-1 ${
                card.isStarred ? "text-yellow-400" : "text-slate-600"
              }`}
              title={card.isStarred ? t("review.unstar") : t("review.star")}
            >
              {card.isStarred ? "★" : "☆"}
            </button>
          </div>
          <div className="flex gap-3 mt-1.5 text-[10px] text-slate-600">
            <span>
              {t("studyTools.cardDue")}:{" "}
              {new Date(card.nextReviewDate).toLocaleDateString()}
            </span>
            <span>
              {t("studyTools.cardReps")}: {card.repetitions}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
