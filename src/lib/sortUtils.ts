import type { StudySessionRecord, ProgressRecord } from "./db";

interface Visitable {
  id: string;
  lastVisited: number;
}

/** Compare two items by recency of visit — most recent first. */
export function byRecency(a: Visitable, b: Visitable): number {
  if (a.lastVisited && b.lastVisited) return b.lastVisited - a.lastVisited;
  if (a.lastVisited && !b.lastVisited) return -1;
  if (!a.lastVisited && b.lastVisited) return 1;
  return 0; // equal — caller decides tiebreak
}

/** Extract last-visited epoch from sessions for a given course id. */
export function lastVisitedFrom(sessions: StudySessionRecord[], id: string): number {
  let latest = 0;
  for (const s of sessions) {
    if (s.courseId !== id) continue;
    const t = new Date(s.startedAt).getTime();
    if (t > latest) latest = t;
  }
  return latest;
}

/** Extract last-visited epoch from sessions for a given module id. */
export function moduleVisitedFrom(sessions: StudySessionRecord[], moduleId: string): number {
  let latest = 0;
  for (const s of sessions) {
    if (s.moduleId !== moduleId) continue;
    const t = new Date(s.startedAt).getTime();
    if (t > latest) latest = t;
  }
  return latest;
}
