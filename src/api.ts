import type { Course, QuizQuestion, SearchIndexDoc } from "./lib/types";

const courseLoaders = import.meta.glob<{ default: Course[] }>(
  "./content/**/courses.json",
);

const lessonLoaders = import.meta.glob<string>("./content/**/*.md", {
  query: "?raw",
  import: "default",
});

const quizLoaders = import.meta.glob<{ default: QuizQuestion[] }>(
  "./content/**/quiz.json",
);

const searchIndexLoaders = import.meta.glob<{ default: SearchIndexDoc[] }>(
  "./content/**/search-index.json",
);

const lessonCache = new Map<string, string>();
const quizCache = new Map<string, QuizQuestion[]>();
const searchIndexCache = new Map<string, SearchIndexDoc[]>();

let coursesCache: Course[] | null = null;

export async function courses(): Promise<Course[]> {
  if (coursesCache) return coursesCache;
  const all: Course[] = [];
  for (const path in courseLoaders) {
    const mod = await courseLoaders[path]();
    if (mod.default) {
      all.push(...mod.default);
    }
  }
  coursesCache = all;
  return all;
}

export async function loadLesson(
  courseId: string,
  moduleId: string,
): Promise<string> {
  const key = `${courseId}:${moduleId}`;
  const cached = lessonCache.get(key);
  if (cached) return cached;

  const path = Object.keys(lessonLoaders).find(
    (k) => k.includes(`/${courseId}/`) && k.includes(`/${moduleId}`),
  );
  if (!path) {
    return `# Lesson not found\n\nCould not find lesson for **${courseId}** / **${moduleId}**.`;
  }
  const content = await lessonLoaders[path]();
  lessonCache.set(key, content);
  return content;
}

export async function loadQuiz(
  courseId: string,
  moduleId: string,
): Promise<QuizQuestion[]> {
  const key = `${courseId}:${moduleId}`;
  const cached = quizCache.get(key);
  if (cached) return cached;

  for (const path in quizLoaders) {
    if (path.includes(`/${courseId}/`) && path.includes(`/${moduleId}`)) {
      const mod = await quizLoaders[path]();
      if (mod.default) {
        quizCache.set(key, mod.default);
        return mod.default;
      }
    }
  }
  return [];
}

export async function loadSearchIndex(
  courseId: string,
): Promise<SearchIndexDoc[] | null> {
  const cached = searchIndexCache.get(courseId);
  if (cached) return cached;

  for (const path in searchIndexLoaders) {
    if (path.includes(courseId)) {
      const mod = await searchIndexLoaders[path]();
      if (mod.default) {
        searchIndexCache.set(courseId, mod.default);
        return mod.default;
      }
    }
  }
  return null;
}
