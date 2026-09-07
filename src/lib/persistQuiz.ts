import { db, type QuizAttemptRecord, type SrsCardRecord, type StudySessionRecord } from "./db";
import { newCardRecordFields, reviewBinary } from "./srs";

interface QuizResult {
  questionId: string;
  correct: boolean;
  selected: string;
  front: string;
  back: string;
  explanation: string;
}

/** Persist a quiz/cloze result: attempt + study session + SRS cards. */
export async function persistQuizResult(
  results: QuizResult[],
  courseId: string,
  moduleSlug: string,
  quizType: "mcq" | "cloze" | "cumulative",
  quizId: string | null,
  durationSeconds: number,
) {
  const now = new Date().toISOString();
  const score = results.filter((r) => r.correct).length;

  const attempt: QuizAttemptRecord = {
    id: crypto.randomUUID(),
    courseId,
    moduleId: moduleSlug,
    quizType,
    quizId,
    score,
    total: results.length,
    durationSeconds,
    answers: results.map((r) => ({ questionId: r.questionId, correct: r.correct, selected: r.selected })),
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
    const cardId = `${courseId}:${moduleSlug}:${r.questionId}`;
    const existing = await db.srsCards.get(cardId);
    const rec: SrsCardRecord = existing ?? {
      id: cardId,
      courseId,
      moduleId: moduleSlug,
      questionId: r.questionId,
      kind: "quiz",
      front: r.front,
      back: r.back,
      explanation: r.explanation,
      ...newCardRecordFields(),
      starred: false,
      createdAt: now,
      updatedAt: now,
    };
    await db.srsCards.put({ ...rec, ...reviewBinary(rec, r.correct, new Date()), updatedAt: now });
  }
}
