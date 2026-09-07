import { z } from "zod";

export const CourseIdSchema = z.string().regex(/^[a-z0-9-]+$/);

export const ModuleMetaSchema = z.object({
  id: z.string(),
  name: z.string(),
  timeHours: z.number().nonnegative(),
  prerequisites: z.array(z.string()).default([]),
  topics: z.array(z.string()).default([]),
});

export type ModuleMeta = z.infer<typeof ModuleMetaSchema>;

export const CourseSchema = z.object({
  id: CourseIdSchema,
  title: z.string(),
  language: z.enum(["en", "yue"]).catch("en"),
  targetLevel: z.string().default("intermediate"),
  domain: z.string().default(""),
  timeBudgetHours: z.number().nonnegative().default(40),
  prerequisites: z.array(z.string()).default([]),
  learningObjectives: z.array(z.string()).default([]),
  modules: z.array(ModuleMetaSchema),
});
export type Course = z.infer<typeof CourseSchema>;

export const QuizQuestionSchema = z.object({
  id: z.string(),
  type: z.enum(["mcq", "tf", "cloze"]).default("mcq"),
  question: z.string().default(""),
  options: z.record(z.string(), z.string()).default({}),
  answer: z.string().min(1),
  explanation: z.string().default(""),
  difficulty: z.number().int().min(1).max(3).default(1),
  tags: z.array(z.string()).default([]),
  sourceModules: z.array(z.string()).optional(),
});
export type QuizQuestion = z.infer<typeof QuizQuestionSchema>;

export const ClozeQuestionSchema = z.object({
  id: z.string(),
  question: z.string().min(1),
  answer: z.string().min(1),
  explanation: z.string().default(""),
  difficulty: z.number().int().min(1).max(3).default(1),
  tags: z.array(z.string()).default([]),
});
export type ClozeQuestion = z.infer<typeof ClozeQuestionSchema>;

export const SrsCardSchema = z.object({
  id: z.string(),
  questionId: z.string(),
  moduleId: z.string(),
  courseId: z.string(),
  question: z.string(),
  answer: z.string(),
  explanation: z.string().default(""),
  stability: z.number().default(0),
  difficulty: z.number().default(0),
  lapses: z.number().default(0),
  state: z.string().default("New"),
  lastReviewed: z.string().nullable().default(null),
  isStarred: z.boolean().default(false),
});
export type StaticSrsCard = z.infer<typeof SrsCardSchema>;

export const SectionSchema = z.object({
  id: z.string(),
  title: z.string(),
  level: z.number().int().min(2).max(4),
  parentId: z.string().nullable(),
});
export type Section = z.infer<typeof SectionSchema>;

export const LessonMetaSchema = z.object({
  slug: z.string(),
  moduleId: z.string(),
  title: z.string(),
  language: z.enum(["en", "yue"]).catch("en"),
  studyTime: z.string().nullable(),
  description: z.string().nullable(),
  sections: z.array(SectionSchema),
  wordCount: z.number().int().nonnegative(),
});
export type LessonMeta = z.infer<typeof LessonMetaSchema>;

export const LessonPayloadSchema = LessonMetaSchema.extend({
  html: z.string(),
});
export type LessonPayload = z.infer<typeof LessonPayloadSchema>;

export const CumulativeQuizSchema = z.object({
  id: z.string(),
  title: z.string(),
  fromModule: z.string(),
  toModule: z.string(),
  questions: z.array(QuizQuestionSchema),
});
export type CumulativeQuiz = z.infer<typeof CumulativeQuizSchema>;

export const SearchSectionSchema = z.object({
  id: z.string(),
  heading: z.string(),
  text: z.string(),
});
export type SearchSection = z.infer<typeof SearchSectionSchema>;

export const SearchDocSchema = z.object({
  moduleSlug: z.string(),
  moduleId: z.string(),
  moduleTitle: z.string(),
  sections: z.array(SearchSectionSchema),
});
export type SearchDoc = z.infer<typeof SearchDocSchema>;

export interface ManifestModule extends ModuleMeta {
  slug: string;
  hasQuiz: boolean;
  hasCloze: boolean;
}

export interface CourseManifest extends Course {
  modules: ManifestModule[];
  hasSrsDeck: boolean;
  cumulative: Array<{ id: string; title: string; fromModule: string; toModule: string; questionCount: number }>;
}

export const ContentIndexSchema = z.object({
  courses: z.array(
    z.object({
      id: CourseIdSchema,
      title: z.string(),
      language: z.string(),
      targetLevel: z.string(),
      domain: z.string(),
      timeBudgetHours: z.number(),
      moduleCount: z.number(),
      hasSrsDeck: z.boolean(),
    }),
  ),
});
export type ContentIndex = z.infer<typeof ContentIndexSchema>;
