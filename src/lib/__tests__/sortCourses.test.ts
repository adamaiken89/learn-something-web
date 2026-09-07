import { describe, expect, it } from "vitest";
import { sortCourses } from "@/lib/sortCourses";
import type { StudySessionRecord, ProgressRecord } from "@/lib/db";

function session(courseId: string, startedAt: string): StudySessionRecord {
  return { id: `${courseId}-${startedAt}`, courseId, moduleId: null, type: "reading", startedAt, durationSeconds: 60, score: null, total: null, updatedAt: "" };
}

function progress(courseId: string, moduleId: string, completed: boolean): ProgressRecord {
  return { key: `${courseId}:${moduleId}`, courseId, moduleId, completed, completedAt: completed ? "2025-01-01T00:00:00Z" : null, updatedAt: "" };
}

const courses = [
  { id: "alpha", title: "Alpha" },
  { id: "beta", title: "Beta" },
  { id: "gamma", title: "Gamma" },
];

describe("sortCourses", () => {
  describe("given no sessions", () => {
    it("returns courses sorted alphabetically", () => {
      expect(sortCourses(courses, [], []).map((c) => c.id)).toEqual(["alpha", "beta", "gamma"]);
    });
  });

  describe("given sessions with different recency", () => {
    it("returns most-recently-visited first", () => {
      const sessions = [
        session("beta", "2025-06-15T12:00:00Z"),
        session("alpha", "2025-01-01T10:00:00Z"),
      ];
      expect(sortCourses(courses, sessions, []).map((c) => c.id)).toEqual(["beta", "alpha", "gamma"]);
    });
  });

  describe("given an input array", () => {
    it("does not mutate the original", () => {
      const input = [...courses];
      sortCourses(courses, [], []);
      expect(courses).toEqual(input);
    });
  });

  describe("given course objects with extra properties", () => {
    it("preserves those properties in the output", () => {
      const extended = courses.map((c) => ({ ...c, extra: true }));
      const result = sortCourses(extended, [], []);
      expect(result).toEqual(extended);
    });
  });
});
