import type { Course } from './lib/types';

export async function courses(): Promise<Course[]> {
  const modules = import.meta.glob<{ default: Course[] }>('./content/**/courses.json', { eager: true });
  const all: Course[] = [];
  for (const path in modules) {
    const mod = modules[path];
    if (mod.default) {
      all.push(...mod.default);
    }
  }
  return all;
}

export async function loadLesson(courseId: string, moduleId: string): Promise<string> {
  const modules = import.meta.glob<string>('./content/**/*.md', { query: '?raw', import: 'default', eager: true });
  const key = Object.keys(modules).find(
    (k) => k.includes(courseId) && k.includes(moduleId),
  );
  if (key) return modules[key];
  return `# Lesson not found\n\nCould not find lesson for **${courseId}** / **${moduleId}**.`;
}
