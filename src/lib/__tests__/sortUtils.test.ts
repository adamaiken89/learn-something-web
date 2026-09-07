import { describe, expect, it } from "vitest";
import { byRecency, lastVisitedFrom } from "@/lib/sortUtils";
import type { StudySessionRecord } from "@/lib/db";

const FIXED_NOW = new Date("2025-06-15T12:00:00Z");

function session(courseId: string, moduleId: string | null, startedAt: string): StudySessionRecord {
  return { id: `${courseId}-${startedAt}`, courseId, moduleId, type: "reading", startedAt, durationSeconds: 60, score: null, total: null, updatedAt: "" };
}

describe("sortUtils", () => {
  describe("#byRecency", () => {
    describe("given two items with different lastVisited", () => {
      it("sorts most-recent first", () => {
        const a = { id: "a", lastVisited: 1000 };
        const b = { id: "b", lastVisited: 2000 };
        expect(byRecency(a, b)).toBeGreaterThan(0);
        expect(byRecency(b, a)).toBeLessThan(0);
      });
    });

    describe("given one visited and one unvisited item", () => {
      it("visited comes first", () => {
        const visited = { id: "a", lastVisited: 1000 };
        const fresh = { id: "b", lastVisited: 0 };
        expect(byRecency(visited, fresh)).toBe(-1);
        expect(byRecency(fresh, visited)).toBe(1);
      });
    });

    describe("given two unvisited items", () => {
      it("returns 0 (equal)", () => {
        expect(byRecency({ id: "a", lastVisited: 0 }, { id: "b", lastVisited: 0 })).toBe(0);
      });
    });
  });

  describe("#lastVisitedFrom", () => {
    const sessions: StudySessionRecord[] = [
      session("math", null, "2025-01-01T10:00:00Z"),
      session("math", "01-intro", "2025-06-15T12:00:00Z"),
      session("science", null, "2025-03-01T08:00:00Z"),
    ];

    describe("given matching courseId", () => {
      it("returns the latest timestamp", () => {
        expect(lastVisitedFrom(sessions, "math")).toBe(new Date("2025-06-15T12:00:00Z").getTime());
      });
    });

    describe("given no matching courseId", () => {
      it("returns 0", () => {
        expect(lastVisitedFrom(sessions, "history")).toBe(0);
      });
    });

    describe("given empty sessions array", () => {
      it("returns 0", () => {
        expect(lastVisitedFrom([], "math")).toBe(0);
      });
    });
  });
});
