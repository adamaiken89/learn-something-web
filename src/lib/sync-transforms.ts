import type { SrsCardRecord, QuizAttemptRecord, StudySessionRecord } from "./db";

export function cardToRow(rec: SrsCardRecord, deckId: string) {
  return {
    id: rec.id,
    deck_id: deckId,
    front: rec.front,
    back: rec.back,
    question_id: rec.questionId,
    kind: rec.kind,
    explanation: rec.explanation,
    module_id: rec.moduleId,
    stability: rec.stability,
    difficulty: rec.difficulty,
    state: rec.state,
    reps: rec.reps,
    lapses: rec.lapses,
    due_date: rec.due,
    last_reviewed: rec.lastReviewed,
    starred: rec.starred,
    updated_at: rec.updatedAt,
  };
}

export function rowToCard(row: Record<string, unknown>): SrsCardRecord {
  return {
    id: row.id as string,
    courseId: (row.course_id as string) ?? "",
    moduleId: (row.module_id as string) ?? "",
    questionId: (row.question_id as string) ?? null,
    kind: ((row.kind as string) as SrsCardRecord["kind"]) ?? "user",
    front: (row.front as string) ?? "",
    back: (row.back as string) ?? "",
    explanation: (row.explanation as string) ?? "",
    stability: (row.stability as number) ?? 0,
    difficulty: (row.difficulty as number) ?? 0,
    due: ((row.due_date as string) ?? new Date().toISOString()),
    state: (row.state as number) ?? 0,
    lapses: (row.lapses as number) ?? 0,
    reps: (row.reps as number) ?? 0,
    starred: Boolean(row.starred),
    lastReviewed: (row.last_reviewed as string) ?? null,
    createdAt: (row.created_at as string) ?? "",
    updatedAt: (row.updated_at as string) ?? "",
  };
}

export function attemptToRow(a: QuizAttemptRecord, userId: string) {
  return {
    id: a.id,
    user_id: userId,
    course_id: a.courseId,
    module_id: a.moduleId,
    quiz_type: a.quizType,
    quiz_id: a.quizId,
    score: a.score,
    total: a.total,
    duration_seconds: a.durationSeconds,
    updated_at: a.updatedAt,
  };
}

export function sessionToRow(s: StudySessionRecord, userId: string) {
  return {
    id: s.id,
    user_id: userId,
    course_id: s.courseId,
    module_id: s.moduleId,
    duration_seconds: s.durationSeconds,
    session_type: s.type,
    score: s.score,
    total: s.total,
    updated_at: s.updatedAt,
  };
}
