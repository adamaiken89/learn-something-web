import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { useLessonViewStore } from "../../stores/lessonViewStore";
import { useSRSStore } from "../../stores/srsStore";

const REFRESH_MS = 60_000;

export default function CardsTab() {
  const { t } = useTranslation();
  const courseId = useLessonViewStore((s) => s.courseId);
  const moduleId = useLessonViewStore((s) => s.moduleId);

  const loadDeck = useSRSStore((s) => s.loadDeck);
  const deck = useSRSStore((s) => s.decks[courseId]);
  const loading = useSRSStore((s) => s.loading[courseId]) ?? false;
  const toggleStar = useSRSStore((s) => s.toggleStarCard);

  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), REFRESH_MS);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    void loadDeck(courseId);
  }, [courseId, loadDeck]);

  const moduleCards = useMemo(() => {
    if (!deck) return [];
    return Object.values(deck.cards)
      .filter((c) => c.moduleId === moduleId)
      .sort((a, b) => new Date(a.nextReviewDate).getTime() - new Date(b.nextReviewDate).getTime());
  }, [deck, moduleId]);

  const dueCount = moduleCards.filter((c) => new Date(c.nextReviewDate).getTime() <= now).length;

  if (loading) {
    return (
      <div className="px-4 py-8 text-center text-xs text-slate-500">{t("common.loading")}</div>
    );
  }

  if (moduleCards.length === 0) {
    return (
      <div className="px-4 py-10 text-center space-y-2">
        <div className="text-2xl text-slate-600">▤</div>
        <p className="text-xs text-slate-400 max-w-[220px] mx-auto leading-relaxed">
          {t("studyTools.noCards")}
        </p>
      </div>
    );
  }

  return (
    <div className="divide-y divide-slate-800">
      {dueCount > 0 && (
        <div className="px-3 py-1.5 bg-indigo-500/10 border-b border-indigo-500/20 flex items-center gap-2">
          <span className="text-[10px] font-semibold tracking-wider uppercase text-indigo-300">
            {dueCount} {t("studyTools.cardDue")}
          </span>
        </div>
      )}
      {moduleCards.map((card) => {
        const dueDate = new Date(card.nextReviewDate);
        const isDue = dueDate.getTime() <= now;
        return (
          <div key={card.id} className="px-3 py-2.5 group">
            <div className="flex items-start gap-2">
              <button
                onClick={() => void toggleStar(courseId, card.id)}
                className={`shrink-0 text-sm leading-none mt-0.5 ${
                  card.isStarred ? "text-yellow-400" : "text-slate-600 hover:text-slate-400"
                }`}
                title={card.isStarred ? t("review.unstar") : t("review.star")}
                aria-label={card.isStarred ? t("review.unstar") : t("review.star")}
              >
                {card.isStarred ? "★" : "☆"}
              </button>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-slate-200 line-clamp-2">{card.question}</p>
                <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">{card.answer}</p>
                <div className="flex gap-2 mt-1 text-[10px] text-slate-600">
                  <span className={isDue ? "text-amber-400" : ""}>
                    {t("studyTools.cardDue")}: {dueDate.toLocaleDateString()}
                  </span>
                  <span>
                    {t("studyTools.cardReps")}: {card.repetitions}
                  </span>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
