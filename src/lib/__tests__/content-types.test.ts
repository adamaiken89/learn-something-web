import { describe, expect, it } from "vitest";
import {
  CourseIdSchema,
  CourseSchema,
  QuizQuestionSchema,
  ClozeQuestionSchema,
  ModuleMetaSchema,
  SectionSchema,
  LessonMetaSchema,
  ContentIndexSchema,
  SrsCardSchema,
} from "@/lib/content/types";

describe("content-types", () => {
  describe("CourseIdSchema", () => {
    describe("given valid kebab-case ids", () => {
      it("accepts them", () => {
        expect(CourseIdSchema.parse("web-dev")).toBe("web-dev");
        expect(CourseIdSchema.parse("rust-101")).toBe("rust-101");
        expect(CourseIdSchema.parse("a1")).toBe("a1");
      });
    });

    describe("given ids with uppercase or special chars", () => {
      it("rejects them", () => {
        expect(() => CourseIdSchema.parse("Web-Dev")).toThrow();
        expect(() => CourseIdSchema.parse("web_dev")).toThrow();
        expect(() => CourseIdSchema.parse("web dev")).toThrow();
      });
    });
  });

  describe("ModuleMetaSchema", () => {
    describe("given a minimal module", () => {
      it("applies defaults for prerequisites and topics", () => {
        expect(ModuleMetaSchema.parse({ id: "01", name: "Intro", timeHours: 2 })).toEqual(
          expect.objectContaining({ id: "01", name: "Intro", timeHours: 2, prerequisites: [], topics: [] }),
        );
      });
    });
  });

  describe("CourseSchema", () => {
    describe("given a minimal course", () => {
      it("applies all defaults", () => {
        expect(CourseSchema.parse({ id: "test", title: "Test", modules: [] })).toEqual(
          expect.objectContaining({
            id: "test",
            title: "Test",
            language: "en",
            targetLevel: "intermediate",
            domain: "",
            timeBudgetHours: 40,
            prerequisites: [],
            learningObjectives: [],
            modules: [],
          }),
        );
      });
    });

    describe("given an invalid language", () => {
      it("defaults to 'en'", () => {
        expect(CourseSchema.parse({ id: "test", title: "Test", language: "fr", modules: [] }).language).toBe("en");
      });
    });
  });

  describe("QuizQuestionSchema", () => {
    describe("given a minimal question", () => {
      it("applies defaults", () => {
        expect(QuizQuestionSchema.parse({ id: "1", question: "Q?", options: { a: "A" }, answer: "a" })).toEqual(
          expect.objectContaining({ id: "1", question: "Q?", explanation: "", difficulty: 1, tags: [] }),
        );
      });
    });

    describe("given an empty question string", () => {
      it("accepts it (tf/cloze may have empty question)", () => {
        expect(QuizQuestionSchema.parse({ id: "1", question: "", options: {}, answer: "a" })).toEqual(
          expect.objectContaining({ id: "1", question: "", answer: "a" }),
        );
      });
    });
  });

  describe("ClozeQuestionSchema", () => {
    describe("given a minimal cloze", () => {
      it("applies defaults", () => {
        expect(ClozeQuestionSchema.parse({ id: "1", question: "Fill {blank}", answer: "blank" })).toEqual(
          expect.objectContaining({ id: "1", question: "Fill {blank}", answer: "blank", explanation: "", difficulty: 1, tags: [] }),
        );
      });
    });
  });

  describe("SectionSchema", () => {
    describe("given valid level range", () => {
      it("accepts levels 2-4", () => {
        expect(SectionSchema.parse({ id: "s1", title: "Intro", level: 2, parentId: null })).toBeTruthy();
        expect(SectionSchema.parse({ id: "s2", title: "Sub", level: 4, parentId: "s1" })).toBeTruthy();
      });
    });

    describe("given level outside range", () => {
      it("rejects levels 1 and 5", () => {
        expect(() => SectionSchema.parse({ id: "s3", title: "Bad", level: 1, parentId: null })).toThrow();
        expect(() => SectionSchema.parse({ id: "s4", title: "Bad", level: 5, parentId: null })).toThrow();
      });
    });
  });

  describe("LessonMetaSchema", () => {
    describe("given a valid lesson", () => {
      it("parses successfully", () => {
        const lesson = LessonMetaSchema.parse({
          slug: "intro",
          moduleId: "01",
          title: "Introduction",
          language: "en",
          studyTime: "15 min",
          description: "A brief intro",
          sections: [],
          wordCount: 500,
        });
        expect(lesson).toEqual(expect.objectContaining({ slug: "intro", moduleId: "01" }));
      });
    });
  });

  describe("ContentIndexSchema", () => {
    describe("given a valid index", () => {
      it("parses with one course", () => {
        const idx = ContentIndexSchema.parse({
          courses: [
            { id: "web-dev", title: "Web Dev", language: "en", targetLevel: "beginner", domain: "tech", timeBudgetHours: 20, moduleCount: 5, hasSrsDeck: true },
          ],
        });
        expect(idx.courses).toHaveLength(1);
      });
    });
  });

  describe("SrsCardSchema", () => {
    describe("given a minimal card", () => {
      it("applies defaults", () => {
        expect(SrsCardSchema.parse({ id: "c1", questionId: "q1", moduleId: "m1", courseId: "c", question: "Q?", answer: "A" })).toEqual(
          expect.objectContaining({ id: "c1", explanation: "", stability: 0, isStarred: false }),
        );
      });
    });
  });
});
