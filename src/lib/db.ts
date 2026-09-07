import Dexie, { type Table } from "dexie";

export interface ProgressRecord {
  key: string; // courseId:moduleId
  courseId: string;
  moduleId: string;
  completed: boolean;
  completedAt: string | null;
  updatedAt: string;
}

export interface HighlightRecord {
  id: string;
  courseId: string;
  moduleId: string;
  sectionId: string | null;
  text: string;
  prefix: string;
  suffix: string;
  color: string;
  note: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface NoteRecord {
  id: string;
  courseId: string;
  moduleId: string;
  sectionId: string | null;
  highlightId: string | null;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface BookmarkRecord {
  id: string;
  courseId: string;
  moduleId: string;
  sectionId: string | null;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export type CardKind = "quiz" | "user" | "static";

export interface SrsCardRecord {
  id: string; // stable: courseId:moduleId:questionId for quiz/static, uuid for user
  courseId: string;
  moduleId: string;
  questionId: string | null;
  kind: CardKind;
  front: string;
  back: string;
  explanation: string;
  stability: number;
  difficulty: number;
  due: string;
  state: number; // ts-fsrs State enum: 0 New, 1 Learning, 2 Review, 3 Relearning
  lapses: number;
  reps: number;
  starred: boolean;
  lastReviewed: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface QuizAnswerRecord {
  questionId: string;
  correct: boolean;
  selected: string;
}

export interface QuizAttemptRecord {
  id: string;
  courseId: string;
  moduleId: string;
  quizType: "mcq" | "cloze" | "cumulative";
  quizId: string | null;
  score: number;
  total: number;
  durationSeconds: number;
  answers: QuizAnswerRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface StudySessionRecord {
  id: string;
  courseId: string;
  moduleId: string | null;
  type: "reading" | "quiz" | "review";
  startedAt: string;
  durationSeconds: number;
  score: number | null;
  total: number | null;
  updatedAt: string;
}

export interface FavouriteRecord {
  courseId: string;
  createdAt: string;
}

export class LearnDb extends Dexie {
  progress!: Table<ProgressRecord, string>;
  highlights!: Table<HighlightRecord, string>;
  notes!: Table<NoteRecord, string>;
  bookmarks!: Table<BookmarkRecord, string>;
  srsCards!: Table<SrsCardRecord, string>;
  quizAttempts!: Table<QuizAttemptRecord, string>;
  studySessions!: Table<StudySessionRecord, string>;
  favourites!: Table<FavouriteRecord, string>;

  constructor() {
    super("learn-something");
    this.version(3).stores({
      progress: "key, courseId, updatedAt",
      highlights: "courseId, moduleId, updatedAt",
      notes: "courseId, moduleId, updatedAt",
      bookmarks: "courseId, moduleId, updatedAt",
      srsCards: "courseId, due, starred, updatedAt",
      quizAttempts: "courseId, updatedAt",
      studySessions: "courseId, startedAt, updatedAt",
      favourites: "courseId",
    });
  }
}

export const db = new LearnDb();

export function progressKey(courseId: string, moduleId: string) {
  return `${courseId}:${moduleId}`;
}
