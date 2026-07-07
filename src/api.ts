import type { Course, QuizQuestion } from "./lib/types";

export async function courses(): Promise<Course[]> {
  const modules = import.meta.glob<{ default: Course[] }>(
    "./content/**/courses.json",
    { eager: true },
  );
  const all: Course[] = [];
  for (const path in modules) {
    const mod = modules[path];
    if (mod.default) {
      all.push(...mod.default);
    }
  }
  return all;
}

export async function loadLesson(
  courseId: string,
  moduleId: string,
): Promise<string> {
  const modules = import.meta.glob<string>("./content/**/*.md", {
    query: "?raw",
    import: "default",
    eager: true,
  });
  const key = Object.keys(modules).find(
    (k) => k.includes(courseId) && k.includes(moduleId),
  );
  if (key) return modules[key];
  return `# Lesson not found\n\nCould not find lesson for **${courseId}** / **${moduleId}**.`;
}

export async function loadQuiz(
  courseId: string,
  moduleId: string,
): Promise<QuizQuestion[]> {
  const quizzes = import.meta.glob<{ default: QuizQuestion[] }>(
    "./content/**/quiz.json",
    { eager: true },
  );
  for (const path in quizzes) {
    if (path.includes(courseId) && path.includes(moduleId)) {
      const mod = quizzes[path];
      if (mod.default) return mod.default;
    }
  }
  return [];
}
