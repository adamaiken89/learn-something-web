import type {
  ContentIndex,
  CourseManifest,
  CumulativeQuiz,
  LessonPayload,
  QuizQuestion,
  ClozeQuestion,
  StaticSrsCard,
  SearchDoc,
} from "./types";

async function json<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to load ${url}: ${res.status}`);
  return res.json();
}

export const contentClient = {
  index: () => json<ContentIndex>("/content/index.json"),
  manifest: (courseId: string) => json<CourseManifest>(`/content/${courseId}/manifest.json`),
  lesson: (courseId: string, moduleSlug: string) =>
    json<LessonPayload>(`/content/${courseId}/modules/${moduleSlug}.json`),
  quiz: (courseId: string, moduleSlug: string) =>
    json<QuizQuestion[]>(`/content/${courseId}/modules/${moduleSlug}.quiz.json`),
  cloze: (courseId: string, moduleSlug: string) =>
    json<ClozeQuestion[]>(`/content/${courseId}/modules/${moduleSlug}.cloze.json`),
  cumulative: (courseId: string) => json<CumulativeQuiz[]>(`/content/${courseId}/cumulative.json`),
  deck: (courseId: string) => json<StaticSrsCard[]>(`/content/${courseId}/srs.json`),
  search: (courseId: string) => json<SearchDoc[]>(`/content/${courseId}/search.json`),
};
