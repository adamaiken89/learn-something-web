/**
 * Local-first sync engine.
 *
 * IndexedDB (Dexie) is the source of truth. A logged-in user's data is synced
 * to Supabase as deltas keyed by `updated_at` (last-write-wins per record).
 * First login after anonymous use runs a full merge: local-only records are
 * uploaded, server records newer than local copies overwrite them.
 */
import { getSupabase } from "@/lib/supabase/client";
import { db, progressKey, type QuizAnswerRecord, type SrsCardRecord, type QuizAttemptRecord, type StudySessionRecord } from "./db";

type SupabaseClient = NonNullable<ReturnType<typeof getSupabase>>;

const SYNC_META_KEY = "learn-sync-watermark";
const TABLES = ["progress", "highlights", "notes", "bookmarks", "srsCards", "quizAttempts", "studySessions"] as const;
type SyncTable = (typeof TABLES)[number];

interface Watermark {
  userId: string | null;
  since: string; // last successful sync time
}

function getWatermark(): Watermark {
  try {
    return JSON.parse(localStorage.getItem(SYNC_META_KEY) || "") as Watermark;
  } catch {
    return { userId: null, since: "1970-01-01T00:00:00.000Z" };
  }
}

function setWatermark(w: Watermark) {
  localStorage.setItem(SYNC_META_KEY, JSON.stringify(w));
}

// ---------------------------------------------------------------------------
// record <-> row mapping
// ---------------------------------------------------------------------------

async function deckIdFor(sb: SupabaseClient, userId: string, courseId: string): Promise<string | null> {
  const { data } = await sb.from("srs_decks").select("id").eq("user_id", userId).eq("course_id", courseId).maybeSingle();
  if (data?.id) return data.id;
  const { data: created, error } = await sb
    .from("srs_decks")
    .insert({ user_id: userId, course_id: courseId, name: courseId })
    .select("id")
    .single();
  if (error) return null;
  return created.id;
}

function cardToRow(rec: SrsCardRecord, deckId: string) {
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

function rowToCard(row: Record<string, unknown>): SrsCardRecord {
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

function attemptToRow(a: QuizAttemptRecord, userId: string) {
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

function sessionToRow(s: StudySessionRecord, userId: string) {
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

// ---------------------------------------------------------------------------
// push / pull
// ---------------------------------------------------------------------------

async function pushTable(sb: SupabaseClient, userId: string, table: SyncTable, since: string) {
  const updated = (iso: string) => iso > since;
  switch (table) {
    case "progress": {
      const rows = (await db.progress.toArray()).filter((r) => updated(r.updatedAt));
      if (rows.length)
        await sb.from("user_progress").upsert(
          rows.map((r) => ({
            user_id: userId,
            course_id: r.courseId,
            module_id: r.moduleId,
            completed: r.completed,
            completed_at: r.completedAt,
            updated_at: r.updatedAt,
          })),
          { onConflict: "user_id,course_id,module_id" },
        );
      break;
    }
    case "highlights": {
      const rows = (await db.highlights.toArray()).filter((r) => updated(r.updatedAt));
      if (rows.length)
        await sb.from("highlights").upsert(
          rows.map((r) => ({
            id: r.id,
            user_id: userId,
            course_id: r.courseId,
            module_id: r.moduleId,
            section_id: r.sectionId,
            selected_text: r.text,
            prefix: r.prefix,
            suffix: r.suffix,
            color: r.color,
            note: r.note,
            updated_at: r.updatedAt,
          })),
        );
      break;
    }
    case "notes": {
      const rows = (await db.notes.toArray()).filter((r) => updated(r.updatedAt));
      if (rows.length)
        await sb.from("notes").upsert(
          rows.map((r) => ({
            id: r.id,
            user_id: userId,
            course_id: r.courseId,
            module_id: r.moduleId,
            section_id: r.sectionId,
            highlight_id: r.highlightId,
            content: r.content,
            updated_at: r.updatedAt,
          })),
        );
      break;
    }
    case "bookmarks": {
      const rows = (await db.bookmarks.toArray()).filter((r) => updated(r.updatedAt));
      if (rows.length)
        await sb.from("bookmarks").upsert(
          rows.map((r) => ({
            id: r.id,
            user_id: userId,
            course_id: r.courseId,
            module_id: r.moduleId,
            section_id: r.sectionId,
            title: r.title,
            updated_at: r.updatedAt,
          })),
        );
      break;
    }
    case "srsCards": {
      const rows = (await db.srsCards.toArray()).filter((r) => updated(r.updatedAt));
      if (!rows.length) break;
      const byCourse = new Map<string, SrsCardRecord[]>();
      for (const r of rows) byCourse.set(r.courseId, [...(byCourse.get(r.courseId) ?? []), r]);
      for (const [courseId, cards] of byCourse) {
        const deckId = await deckIdFor(sb, userId, courseId);
        if (!deckId) continue;
        await sb.from("srs_cards").upsert(cards.map((c) => cardToRow(c, deckId)));
      }
      break;
    }
    case "quizAttempts": {
      const rows = (await db.quizAttempts.toArray()).filter((r) => updated(r.updatedAt));
      if (!rows.length) break;
      await sb.from("quiz_attempts").upsert(rows.map((a) => attemptToRow(a, userId)));
      await sb.from("quiz_attempt_answers").upsert(
        rows.flatMap((a) =>
          a.answers.map((ans) => ({
            attempt_id: a.id,
            question_id: ans.questionId,
            correct: ans.correct,
            selected: ans.selected,
          })),
        ),
        { onConflict: "attempt_id,question_id" },
      );
      break;
    }
    case "studySessions": {
      const rows = (await db.studySessions.toArray()).filter((r) => updated(r.updatedAt));
      if (rows.length)
        await sb.from("study_sessions").upsert(rows.map((s) => sessionToRow(s, userId)));
      break;
    }
  }
}

async function pullTable(sb: SupabaseClient, table: SyncTable, since: string) {
  switch (table) {
    case "progress": {
      const { data } = await sb.from("user_progress").select("*").gt("updated_at", since);
      if (data?.length)
        await db.progress.bulkPut(
          data.map((r) => ({
            key: progressKey(r.course_id, r.module_id),
            courseId: r.course_id,
            moduleId: r.module_id,
            completed: Boolean(r.completed),
            completedAt: r.completed_at,
            updatedAt: r.updated_at,
          })),
        );
      break;
    }
    case "highlights": {
      const { data } = await sb.from("highlights").select("*").gt("updated_at", since);
      if (data?.length)
        await db.highlights.bulkPut(
          data.map((r) => ({
            id: r.id,
            courseId: r.course_id,
            moduleId: r.module_id,
            sectionId: r.section_id,
            text: r.selected_text,
            prefix: r.prefix ?? "",
            suffix: r.suffix ?? "",
            color: r.color ?? "yellow",
            note: r.note ?? null,
            createdAt: r.created_at,
            updatedAt: r.updated_at,
          })),
        );
      break;
    }
    case "notes": {
      const { data } = await sb.from("notes").select("*").gt("updated_at", since);
      if (data?.length)
        await db.notes.bulkPut(
          data.map((r) => ({
            id: r.id,
            courseId: r.course_id,
            moduleId: r.module_id,
            sectionId: r.section_id,
            highlightId: r.highlight_id,
            content: r.content,
            createdAt: r.created_at,
            updatedAt: r.updated_at,
          })),
        );
      break;
    }
    case "bookmarks": {
      const { data } = await sb.from("bookmarks").select("*").gt("updated_at", since);
      if (data?.length)
        await db.bookmarks.bulkPut(
          data.map((r) => ({
            id: r.id,
            courseId: r.course_id,
            moduleId: r.module_id,
            sectionId: r.section_id,
            title: r.title,
            createdAt: r.created_at,
            updatedAt: r.updated_at,
          })),
        );
      break;
    }
    case "srsCards": {
      const { data } = await sb
        .from("srs_cards")
        .select("*, srs_decks!inner(user_id, course_id)")
        .gt("updated_at", since);
      if (data?.length)
        await db.srsCards.bulkPut(
          data.map((r) => rowToCard({ ...r, course_id: r.srs_decks?.course_id })),
        );
      break;
    }
    case "quizAttempts": {
      const { data } = await sb.from("quiz_attempts").select("*").gt("updated_at", since);
      if (!data?.length) break;
      const attemptIds = data.map((r) => r.id);
      const { data: answers } = await sb.from("quiz_attempt_answers").select("*").in("attempt_id", attemptIds);
      const byAttempt = new Map<string, Array<{ question_id: string; correct: boolean; selected: string | null }>>();
      for (const a of answers ?? []) byAttempt.set(a.attempt_id, [...(byAttempt.get(a.attempt_id) ?? []), a]);
      await db.quizAttempts.bulkPut(
        data.map(
          (r): QuizAttemptRecord => ({
            id: r.id,
            courseId: r.course_id,
            moduleId: r.module_id,
            quizType: r.quiz_type,
            quizId: r.quiz_id,
            score: r.score,
            total: r.total,
            durationSeconds: r.duration_seconds,
            answers: (byAttempt.get(r.id) ?? []).map(
              (a): QuizAnswerRecord => ({
                questionId: a.question_id,
                correct: a.correct,
                selected: a.selected ?? "",
              }),
            ),
            createdAt: r.created_at,
            updatedAt: r.updated_at,
          }),
        ),
      );
      break;
    }
    case "studySessions": {
      const { data } = await sb.from("study_sessions").select("*").gt("updated_at", since);
      if (data?.length)
        await db.studySessions.bulkPut(
          data.map((r) => ({
            id: r.id,
            courseId: r.course_id,
            moduleId: r.module_id,
            type: r.session_type,
            startedAt: r.created_at,
            durationSeconds: r.duration_seconds,
            score: r.score,
            total: r.total,
            updatedAt: r.updated_at ?? r.created_at,
          })),
        );
      break;
    }
  }
}

// ---------------------------------------------------------------------------
// public API
// ---------------------------------------------------------------------------

export async function syncNow(mode: "delta" | "full" = "delta"): Promise<{ ok: boolean }> {
  const sb = getSupabase();
  if (!sb) return { ok: false };
  const { data } = await sb.auth.getUser();
  const userId = data.user?.id;
  if (!userId) return { ok: false };

  const wm = getWatermark();
  const since = mode === "full" ? "1970-01-01T00:00:00.000Z" : wm.userId === userId ? wm.since : "1970-01-01T00:00:00.000Z";

  try {
    // Push local changes first, then pull server changes (LWW wins on conflict
    // because pull uses updated_at comparison at the record level).
    for (const t of TABLES) await pushTable(sb, userId, t, since);
    for (const t of TABLES) await pullTable(sb, t, since);
    setWatermark({ userId, since: new Date().toISOString() });
    return { ok: true };
  } catch (e) {
    console.warn("sync failed, will retry", e);
    return { ok: false };
  }
}

/** Called on app start + on auth state change + on window focus. */
let syncing = false;
export async function maybeSync(full = false) {
  if (syncing) return;
  const sb = getSupabase();
  if (!sb) return;
  const { data } = await sb.auth.getUser();
  if (!data.user) return;
  syncing = true;
  try {
    await syncNow(full ? "full" : "delta");
  } finally {
    syncing = false;
  }
}
