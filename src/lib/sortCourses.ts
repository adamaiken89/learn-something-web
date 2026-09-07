import type { StudySessionRecord, ProgressRecord } from "./db";
import { byRecency, lastVisitedFrom } from "./sortUtils";

interface SortableCourse {
  id: string;
  title: string;
}

export function sortCourses<T extends SortableCourse>(
  courses: T[],
  sessions: StudySessionRecord[],
  progress: ProgressRecord[],
): T[] {
  const progressByCourse = new Map<string, { completed: number; total: number }>();
  for (const p of progress) {
    const entry = progressByCourse.get(p.courseId) ?? { completed: 0, total: 0 };
    entry.total++;
    if (p.completed) entry.completed++;
    progressByCourse.set(p.courseId, entry);
  }

  return [...courses].sort((a, b) => {
    const recency = byRecency(
      { id: a.id, lastVisited: lastVisitedFrom(sessions, a.id) },
      { id: b.id, lastVisited: lastVisitedFrom(sessions, b.id) },
    );
    if (recency !== 0) return recency;
    return a.title.localeCompare(b.title);
  });
}
