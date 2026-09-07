import { describe, expect, it } from "vitest";
import { sortModules } from "@/lib/sortModules";
import type { StudySessionRecord, ProgressRecord } from "@/lib/db";

const COURSE = "web-dev";

function session(moduleId: string, startedAt: string): StudySessionRecord {
  return { id: `${moduleId}-${startedAt}`, courseId: COURSE, moduleId, type: "reading", startedAt, durationSeconds: 60, score: null, total: null, updatedAt: "" };
}

function progress(moduleId: string, completed: boolean): ProgressRecord {
  return { key: `${COURSE}:${moduleId}`, courseId: COURSE, moduleId, completed, completedAt: completed ? "2025-01-01T00:00:00Z" : null, updatedAt: "" };
}

const modules = [
  { id: "alpha", name: "Alpha" },
  { id: "beta", name: "Beta" },
  { id: "gamma", name: "Gamma" },
];

describe("sortModules", () => {
  describe("given no sessions or progress", () => {
    it("returns modules sorted alphabetically", () => {
      expect(sortModules(modules, COURSE, [], []).map((m) => m.id)).toEqual(["alpha", "beta", "gamma"]);
    });
  });

  describe("given sessions with different recency", () => {
    it("returns most-recently-visited first", () => {
      const sessions = [
        session("gamma", "2025-06-15T12:00:00Z"),
        session("alpha", "2025-01-01T10:00:00Z"),
      ];
      expect(sortModules(modules, COURSE, sessions, []).map((m) => m.id)).toEqual(["gamma", "alpha", "beta"]);
    });
  });

  describe("given completed and unvisited modules", () => {
    it("sorts completed after unvisited (tiebreak)", () => {
      const p = [progress("alpha", true), progress("beta", false)];
      const result = sortModules(modules, COURSE, [], p);
      const ids = result.map((m) => m.id);
      expect(ids.indexOf("alpha")).toBeGreaterThan(ids.indexOf("gamma"));
    });
  });

  describe("given no sessions or progress with numeric IDs", () => {
    it("returns modules sorted by ID (module number order), not alphabetically by name", () => {
      const numericModules = [
        { id: "03", name: "Attention" },
        { id: "01", name: "Transformer" },
        { id: "02", name: "Neural Nets" },
      ];
      expect(sortModules(numericModules, COURSE, [], []).map((m) => m.id)).toEqual(["01", "02", "03"]);
    });
  });

  describe("given sessions from another course", () => {
    it("ignores them", () => {
      const otherCourseSession: StudySessionRecord = {
        id: "other", courseId: "other-course", moduleId: "alpha", type: "reading",
        startedAt: "2025-12-01T00:00:00Z", durationSeconds: 60, score: null, total: null, updatedAt: "",
      };
      expect(sortModules(modules, COURSE, [otherCourseSession], []).map((m) => m.id)).toEqual(["alpha", "beta", "gamma"]);
    });
  });
});
