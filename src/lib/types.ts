export interface ModuleMeta {
  id: string;
  name: string;
  timeHours: number;
  prerequisites: string[];
  topics: string[];
}

export interface Course {
  id: string;
  course: string;
  timeBudgetHours: number;
  targetLevel: string;
  domain: string;
  prerequisites: string[];
  learningObjectives: string[];
  modules: ModuleMeta[];
  displayName: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: Record<string, string>;
  answer: string;
  explanation: string;
  difficulty: number;
  tags: string[];
  type?: "mcq" | "cloze";
}

export interface SRSCard {
  id: string;
  questionId: string;
  moduleId: string;
  courseId: string;
  question: string;
  answer: string;
  explanation: string;
  easeFactor: number;
  interval: number;
  repetitions: number;
  nextReviewDate: string;
  lastReviewed: string | null;
  isStarred: boolean;
  stability?: number;
  difficulty?: number;
  lapses?: number;
  state?: string;
}

export interface SRSDeck {
  cards: Record<string, SRSCard>;
}

export interface Section {
  id: string;
  heading: string;
  level: number;
  parentID: string | null;
}

export interface Highlight {
  id: string;
  courseID: string;
  moduleID: string;
  selectedText: string;
  startOffset: number;
  endOffset: number;
  color: string;
  createdAt: string;
}

export interface Note {
  id: string;
  courseID: string;
  moduleID: string;
  highlightID: string | null;
  sectionID: string | null;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserCard {
  id: string;
  courseId: string;
  moduleId: string;
  front: string;
  back: string;
  easeFactor: number;
  interval: number;
  repetitions: number;
  nextReviewDate: string;
  lastReviewed: string | null;
  isStarred: boolean;
  createdAt: string;
  stability?: number;
  difficulty?: number;
  lapses?: number;
  state?: string;
}

export interface Bookmark {
  id: string;
  courseID: string;
  moduleID: string;
  sectionID: string | null;
  title: string;
  scrollPosition: number;
  createdAt: string;
}

export interface CompletedModule {
  courseID: string;
  moduleID: string;
  completedAt: string;
}

export interface SearchResult {
  type: "lesson" | "note" | "highlight";
  courseID: string;
  courseName: string;
  moduleID: string;
  moduleName: string;
  sectionID?: string;
  sectionTitle?: string;
  snippet: string;
}

export interface SearchIndexDoc {
  moduleId: string;
  moduleName: string;
  lessonOrder: number;
  lessonMd: string;
}

export interface StudySession {
  date: string;
  courseID: string;
  moduleID: string;
  durationMinutes: number;
  type: "reading" | "quiz" | "review";
  score?: number;
  total?: number;
}

export interface LastSession {
  course: Course;
  module: ModuleMeta;
  sectionId: string;
  scrollPosition: number;
  updatedAt: string;
}

export interface ModuleSession {
  courseId: string;
  moduleId: string;
  sectionId: string;
  scrollPosition: number;
  updatedAt: string;
}

export interface CumulativeQuiz {
  id: string;
  milestone: number;
}

export interface QuizIndex {
  modules: Record<string, { mcq: boolean; cloze: boolean }>;
  cumulativeQuizzes: CumulativeQuiz[];
}

export interface CourseStats {
  courseID: string;
  totalModules: number;
  completedModules: number;
  avgQuizScore: number;
  quizAttempts: number;
  srsDueCount: number;
  srsTotalCards: number;
  totalStudyMinutes: number;
  streak: number;
  recentSessions: Array<{
    date: string;
    type: string;
    durationMinutes: number;
    score?: number;
    total?: number;
  }>;
}

export interface GlobalStats {
  totalCourses: number;
  totalModules: number;
  totalCompletedModules: number;
  totalStudyMinutes: number;
  streak: number;
  courseSummaries: Array<{
    courseID: string;
    courseName: string;
    completed: number;
    total: number;
    lastStudied: string;
  }>;
}
