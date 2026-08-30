import { readFile } from "fs/promises";
import { join } from "path";
import type {
  ContentIndex,
  CourseManifest,
  CumulativeQuiz,
  LessonPayload,
  QuizQuestion,
  ClozeQuestion,
  StaticSrsCard,
  SearchDoc,
} from "./types";

const CONTENT_DIR = join(process.cwd(), "public", "content");

export async function getContentIndex(): Promise<ContentIndex> {
  return JSON.parse(await readFile(join(CONTENT_DIR, "index.json"), "utf8"));
}

export async function getManifest(courseId: string): Promise<CourseManifest | null> {
  try {
    return JSON.parse(await readFile(join(CONTENT_DIR, courseId, "manifest.json"), "utf8"));
  } catch {
    return null;
  }
}

export async function getLesson(courseId: string, moduleSlug: string): Promise<LessonPayload | null> {
  try {
    return JSON.parse(await readFile(join(CONTENT_DIR, courseId, "modules", `${moduleSlug}.json`), "utf8"));
  } catch {
    return null;
  }
}

export async function getQuiz(courseId: string, moduleSlug: string): Promise<QuizQuestion[]> {
  try {
    return JSON.parse(await readFile(join(CONTENT_DIR, courseId, "modules", `${moduleSlug}.quiz.json`), "utf8"));
  } catch {
    return [];
  }
}

export async function getCloze(courseId: string, moduleSlug: string): Promise<ClozeQuestion[]> {
  try {
    return JSON.parse(await readFile(join(CONTENT_DIR, courseId, "modules", `${moduleSlug}.cloze.json`), "utf8"));
  } catch {
    return [];
  }
}

export async function getCumulative(courseId: string): Promise<CumulativeQuiz[]> {
  try {
    return JSON.parse(await readFile(join(CONTENT_DIR, courseId, "cumulative.json"), "utf8"));
  } catch {
    return [];
  }
}

export async function getStaticDeck(courseId: string): Promise<StaticSrsCard[]> {
  try {
    return JSON.parse(await readFile(join(CONTENT_DIR, courseId, "srs.json"), "utf8"));
  } catch {
    return [];
  }
}

export async function getSearchIndex(courseId: string): Promise<SearchDoc[]> {
  try {
    return JSON.parse(await readFile(join(CONTENT_DIR, courseId, "search.json"), "utf8"));
  } catch {
    return [];
  }
}
