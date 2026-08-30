"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { useQuery } from "@tanstack/react-query";
import { GraduationCap, Star } from "lucide-react";
import { db, type SrsCardRecord, type StudySessionRecord } from "@/lib/db";
import { reviewCard, GRADE_LABELS } from "@/lib/srs";
import { contentClient } from "@/lib/content/client";
import { useTranslation } from "react-i18next";
import type { Grade } from "ts-fsrs";

/** Seed a course's static deck.json cards into the local DB once. */
export function useStaticDeckSeed(courseId: string | null) {
  const { data: deck } = useQuery({
    queryKey: ["static-deck", courseId],
    queryFn: () => contentClient.deck(courseId!),
    enabled: !!courseId,
    staleTime: Infinity,
  });

  useEffect(() => {
    if (!courseId || !deck?.length) return;
    (async () => {
      const existing = await db.srsCards.where("courseId").equals(courseId).keys();
      const have = new Set(existing.map(String));
      const now = new Date().toISOString();
      const missing = deck
        .filter((c) => !have.has(`${courseId}:${c.moduleId}:${c.questionId}`))
        .map((c): Promise<unknown> => {
          const rec: SrsCardRecord = {
            id: `${courseId}:${c.moduleId}:${c.questionId}`,
            courseId,
            moduleId: c.moduleId,
            questionId: c.questionId,
            kind: "static",
            front: c.question,
            back: c.answer,
            explanation: c.explanation,
            stability: c.stability,
            difficulty: c.difficulty,
            due: c.lastReviewed ? new Date(Date.now() + 86400_000).toISOString() : now, // reviewed static cards: schedule forward
            state: c.lastReviewed ? 2 : 0,
            lapses: c.lapses,
            reps: c.lastReviewed ? 1 : 0,
            starred: c.isStarred,
            lastReviewed: c.lastReviewed,
            createdAt: now,
            updatedAt: now,
          };
          return db.srsCards.put(rec);
        });
      await Promise.all(missing);
    })();
  }, [courseId, deck]);
}

export function useDueCards(courseId: string | null, includeNew: boolean, limit = 30): SrsCardRecord[] {
  const cards = useLiveQuery(
    () => {
      const q = courseId ? db.srsCards.where("courseId").equals(courseId) : db.srsCards.toCollection();
      return q.toArray();
    },
    [courseId],
  );
  return useMemo(() => {
    const now = new Date();
    return (cards ?? [])
      .filter((c) => (includeNew ? true : c.state !== 0))
      .filter((c) => c.state === 0 || new Date(c.due) <= now)
      .sort((a, b) => (a.state === 0 ? -1 : 0) - (b.state === 0 ? -1 : 0) || new Date(a.due).getTime() - new Date(b.due).getTime())
      .slice(0, limit);
  }, [cards, includeNew, limit]);
}

const GRADE_ORDER: Grade[] = [1, 2, 3, 4];
const GRADE_STYLE: Record<Grade, string> = {
  1: "border-red-500/50 text-red-400 hover:bg-red-500/10",
  2: "border-amber-500/50 text-amber-400 hover:bg-amber-500/10",
  3: "border-emerald-500/50 text-emerald-400 hover:bg-emerald-500/10",
  4: "border-sky-500/50 text-sky-400 hover:bg-sky-500/10",
};

export function ReviewSession({ courseId }: { courseId: string | null }) {
  useStaticDeckSeed(courseId);
  const { t } = useTranslation();
  const [includeNew] = useState(true);
  const due = useDueCards(courseId, includeNew);
  const [queue, setQueue] = useState<SrsCardRecord[] | null>(null);
  const [pos, setPos] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [reviewed, setReviewed] = useState(0);
  const startedAt = useRef(Date.now());

  const start = useCallback(() => {
    setQueue(due);
    setPos(0);
    setRevealed(false);
    setReviewed(0);
    startedAt.current = Date.now();
  }, [due]);

  useEffect(() => {
    if (queue) {
      const seconds = Math.round((Date.now() - startedAt.current) / 1000);
      return () => {
        if (seconds >= 30 && reviewed > 0) {
          db.studySessions.add({
            id: crypto.randomUUID(),
            courseId: courseId ?? "all",
            moduleId: null,
            type: "review",
            startedAt: new Date(startedAt.current).toISOString(),
            durationSeconds: seconds,
            score: reviewed,
            total: reviewed,
            updatedAt: new Date().toISOString(),
          });
        }
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queue]);

  if (!queue) {
    return (
      <div className="mx-auto max-w-lg py-10 text-center">
        <GraduationCap size={40} className="mx-auto mb-4 text-accent" />
        <div className="text-[22px] font-bold">{t("review.cardsDue", { count: due.length })}</div>
        <p className="mt-2 text-[13.5px] text-muted">
          {due.length ? t("review.newCardsMixed") : t("review.nothingDue")}
        </p>
        {due.length > 0 && (
          <button onClick={start} className="mt-6 rounded-full bg-accent px-8 py-3 text-[14.5px] font-semibold text-accent-fg transition-transform active:scale-95">
            {t("review.startReview")}
          </button>
        )}
        {courseId && (
          <div className="mt-4">
            <Link href={`/course/${courseId}`} className="text-[13px] text-muted underline underline-offset-4 hover:text-accent">
              Back to course
            </Link>
          </div>
        )}
      </div>
    );
  }

  if (pos >= queue.length) {
    return (
      <div className="mx-auto max-w-lg py-16 text-center">
        <div className="text-[40px]">✓</div>
        <div className="mt-2 text-[20px] font-bold">{t("review.sessionComplete")}</div>
        <div className="mt-1 text-[14px] text-muted">{t("review.cardsReviewed", { count: reviewed })}</div>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/" className="rounded-full border border-line px-5 py-2.5 text-[13.5px] font-medium hover:bg-hover">{t("review.home")}</Link>
          <Link href={courseId ? `/course/${courseId}` : "/library"} className="rounded-full bg-accent px-5 py-2.5 text-[13.5px] font-semibold text-accent-fg">
            {t("review.keepLearning")}
          </Link>
        </div>
      </div>
    );
  }

  const card = queue[pos];

  const grade = async (g: Grade) => {
    await db.srsCards.put({ ...card, ...reviewCard(card, g, new Date()), updatedAt: new Date().toISOString() });
    setReviewed((n) => n + 1);
    setRevealed(false);
    setPos((p) => p + 1);
  };

  const toggleStar = async () => {
    const starred = !card.starred;
    await db.srsCards.put({ ...card, starred, updatedAt: new Date().toISOString() });
    setQueue((q) => q && q.map((c, i) => (i === pos ? { ...c, starred } : c)));
  };

  return (
    <div className="mx-auto flex min-h-[60dvh] max-w-xl flex-col">
      <div className="mb-4 flex items-center justify-between text-[12.5px] text-muted">
        <span>{pos + 1} / {queue.length}</span>
        <span className="capitalize">{card.kind === "static" ? t("review.courseDeck") : t(card.kind === "user" ? "review.userCard" : "review.quizCard")}</span>
      </div>
      <div className="mb-4 h-1 overflow-hidden rounded-full bg-elev">
        <div className="h-full bg-accent transition-all" style={{ width: `${(pos / queue.length) * 100}%` }} />
      </div>

      <div className="relative flex-1">
        <button
          onClick={() => setRevealed(true)}
          className="flex h-full w-full cursor-pointer flex-col items-center justify-center rounded-2xl border border-line bg-elev p-8 pb-14 text-center transition-colors active:bg-hover"
        >
          <div className="text-[17px] leading-relaxed font-medium">{card.front}</div>
          {revealed && (
            <div className="mt-6 border-t border-line pt-6 text-[15.5px] leading-relaxed text-muted">
              {card.back}
              {card.explanation && <p className="mt-3 text-[13px] text-faint">{card.explanation}</p>}
            </div>
          )}
          {!revealed && <div className="mt-6 text-[12px] text-faint">{t("review.tapToReveal")}</div>}
        </button>
        <button
          onClick={toggleStar}
          className="absolute right-3 bottom-3 rounded p-1.5 hover:bg-hover"
          aria-label={t("review.starCard")}
        >
          <Star size={18} className={card.starred ? "fill-accent text-accent" : "text-faint"} />
        </button>
      </div>

      {revealed && (
        <div className="mt-4 grid grid-cols-4 gap-2">
          {GRADE_ORDER.map((g) => (
            <button
              key={g}
              onClick={() => grade(g)}
              className={`rounded-xl border py-3 text-[13px] font-semibold transition-colors ${GRADE_STYLE[g]}`}
            >
              {t(`review.${{ 1: "again", 2: "hard", 3: "good", 4: "easy" }[g]}`)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
