import type { StudySessionRecord, ProgressRecord } from "./db";
import { byRecency, moduleVisitedFrom } from "./sortUtils";

interface SortableModule {
  id: string;
  name: string;
}

export function sortModules<T extends SortableModule>(
  modules: T[],
  courseId: string,
  sessions: StudySessionRecord[],
  progress: ProgressRecord[],
): T[] {
  const completed = new Set(
    progress.filter((p) => p.courseId === courseId && p.completed).map((p) => p.moduleId),
  );
  const courseSessions = sessions.filter((s) => s.courseId === courseId);

  return [...modules].sort((a, b) => {
    const recency = byRecency(
      { id: a.id, lastVisited: moduleVisitedFrom(courseSessions, a.id) },
      { id: b.id, lastVisited: moduleVisitedFrom(courseSessions, b.id) },
    );
    if (recency !== 0) return recency;

    const aDone = completed.has(a.id);
    const bDone = completed.has(b.id);
    if (aDone !== bDone) return aDone ? 1 : -1;

    return a.id.localeCompare(b.id);
  });
}
