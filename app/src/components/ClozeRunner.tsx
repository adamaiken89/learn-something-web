"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { contentClient } from "@/lib/content/client";
import type { ClozeQuestion } from "@/lib/content/types";
import { db, type QuizAttemptRecord, type SrsCardRecord, type StudySessionRecord } from "@/lib/db";
import { newCardRecordFields, reviewCard } from "@/lib/srs";
import { useTranslation } from "react-i18next";

/** Split "a {b} c {d}" into text/answer segments. */
function parseCloze(q: string): Array<{ type: "text" | "blank"; value: string }> {
  return q
    .split(/(\{[^{}]+\})/g)
    .filter(Boolean)
    .map((part) => {
      const m = /^\{([^{}]+)\}$/.exec(part);
      return m ? { type: "blank" as const, value: m[1].trim() } : { type: "text" as const, value: part };
    });
}

function normalize(s: string): string {
  return s.trim().toLowerCase().replace(/[.,;:!?、。！？：；"'（）()]/g, "").replace(/\s+/g, "");
}

export function ClozeRunner({ courseId, moduleSlug }: { courseId: string; moduleSlug: string }) {
  const { data: questions, isLoading } = useQuery({
    queryKey: ["cloze", courseId, moduleSlug],
    queryFn: () => contentClient.cloze(courseId, moduleSlug),
  });

  const { t } = useTranslation();
  const [inputs, setInputs] = useState<Record<string, string[]>>({});
  const [checked, setChecked] = useState(false);
  const startedAt = useRef(Date.now());
  const saved = useRef(false);

  const results = useMemo(() => {
    if (!questions) return null;
    return questions.map((q) => {
      const blanks = parseCloze(q.question).filter((s) => s.type === "blank");
      const answers = inputs[q.id] ?? [];
      const perBlank = blanks.map((b, i) => normalize(answers[i] ?? "") === normalize(b.value));
      const correct = perBlank.length > 0 && perBlank.every(Boolean);
      return { q, blanks, perBlank, correct };
    });
  }, [questions, inputs]);

  if (isLoading) return <div className="py-20 text-center text-[14px] text-muted">{t("quiz.loadingGeneric")}</div>;
  if (!questions?.length)
    return <div className="py-20 text-center text-[14px] text-muted">{t("quiz.noCloze")}</div>;

  const score = results?.filter((r) => r.correct).length ?? 0;

  const finish = async () => {
    setChecked(true);
    if (saved.current || !results) return;
    saved.current = true;
    const now = new Date().toISOString();
    const durationSeconds = Math.round((Date.now() - startedAt.current) / 1000);

    const attempt: QuizAttemptRecord = {
      id: crypto.randomUUID(),
      courseId,
      moduleId: moduleSlug,
      quizType: "cloze",
      quizId: null,
      score,
      total: results.length,
      durationSeconds,
      answers: results.map((r) => ({ questionId: r.q.id, correct: r.correct, selected: (inputs[r.q.id] ?? []).join(" | ") })),
      createdAt: now,
      updatedAt: now,
    };
    await db.quizAttempts.put(attempt);
    const session: StudySessionRecord = {
      id: crypto.randomUUID(),
      courseId,
      moduleId: moduleSlug,
      type: "quiz",
      startedAt: new Date(Date.now() - durationSeconds * 1000).toISOString(),
      durationSeconds,
      score,
      total: results.length,
      updatedAt: now,
    };
    await db.studySessions.add(session);

    for (const r of results) {
      const cardId = `${courseId}:${moduleSlug}:cloze:${r.q.id}`;
      const existing = await db.srsCards.get(cardId);
      const rec: SrsCardRecord = existing ?? {
        id: cardId,
        courseId,
        moduleId: moduleSlug,
        questionId: r.q.id,
        kind: "quiz",
        front: r.q.question.replace(/\{([^{}]+)\}/g, "___"),
        back: r.q.answer,
        explanation: r.q.explanation,
        ...newCardRecordFields(),
        starred: false,
        createdAt: now,
        updatedAt: now,
      };
      const grade = r.correct ? 3 : 1;
      await db.srsCards.put({ ...rec, ...reviewCard(rec, grade as 1 | 3, new Date()), updatedAt: now });
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <header className="mb-8 flex items-center justify-between">
        <Link href={`/course/${courseId}/${moduleSlug}`} className="flex items-center gap-1.5 text-[13px] text-muted hover:text-fg">
          <ArrowLeft size={15} /> {t("quiz.exit")}
        </Link>
        <div className="text-[12.5px] tabular-nums text-muted">{questions.length} {t("quiz.exercises")}</div>
      </header>

      <h1 className="mb-2 text-[19px] font-semibold">{t("quiz.fillBlanks")}</h1>
      <p className="mb-8 text-[13.5px] text-muted">{t("quiz.clozeHint")}</p>

      <div className="space-y-8">
        {results?.map((r, qi) => {
          let blankIdx = -1;
          return (
            <div key={r.q.id} className="rounded-xl border border-line bg-elev p-5">
              <div className="text-[15.5px] leading-[2.1]">
                {parseCloze(r.q.question).map((seg, si) => {
                  if (seg.type === "text") return <span key={si}>{seg.value}</span>;
                  blankIdx++;
                  const i = blankIdx;
                  return (
                    <input
                      key={si}
                      value={inputs[r.q.id]?.[i] ?? ""}
                      onChange={(e) =>
                        setInputs((prev) => {
                          const arr = [...(prev[r.q.id] ?? [])];
                          arr[i] = e.target.value;
                          return { ...prev, [r.q.id]: arr };
                        })
                      }
                      size={Math.max(seg.value.length, 4)}
                      disabled={checked}
                      className={`mx-1 inline-block rounded-md border-b-2 border-accent/70 bg-bg px-2 py-0.5 text-center text-[14.5px] outline-none focus:border-accent ${
                        checked ? (r.perBlank[i] ? "text-emerald-500" : "text-red-400") : ""
                      }`}
                    />
                  );
                })}
              </div>
              {checked && (
                <div className="mt-3 text-[13px] text-muted">
                  <span className={r.correct ? "font-medium text-emerald-500" : "font-medium text-red-400"}>
                    {r.correct ? `${t("quiz.correct")} — ` : `${t("quiz.answerWas")}: ${r.q.answer}`}
                  </span>
                  {r.q.explanation && <span className="ml-2">{r.q.explanation}</span>}
                </div>
              )}
              <div className="mt-1 text-[11px] text-faint">{qi + 1} / {results.length}</div>
            </div>
          );
        })}
      </div>

      {!checked ? (
        <button
          onClick={finish}
          className="mt-8 w-full rounded-full bg-accent py-3 text-[14.5px] font-semibold text-accent-fg transition-transform active:scale-[0.98]"
        >
          {t("quiz.checkAnswers")}
        </button>
      ) : (
        <div className="mt-8 flex justify-center gap-3">
          <button
            onClick={() => {
              saved.current = false;
              setInputs({});
              setChecked(false);
              startedAt.current = Date.now();
            }}
            className="rounded-full border border-line px-5 py-2.5 text-[13.5px] font-medium hover:bg-hover"
          >
            {t("quiz.retry")}
          </button>
          <Link href={`/review/${courseId}`} className="rounded-full bg-accent px-5 py-2.5 text-[13.5px] font-semibold text-accent-fg">
            {t("quiz.reviewTheseCards")}
          </Link>
        </div>
      )}
    </div>
  );
}
