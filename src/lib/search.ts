import Fuse from "fuse.js";

import type { SearchResult } from "./types";

interface SearchDoc {
  courseId: string;
  courseName: string;
  moduleId: string;
  moduleName: string;
  lessonOrder: number;
  sections: { heading: string; text: string }[];
  fullText: string;
}

const indices = new Map<string, Fuse<SearchDoc>>();

function stripMarkdown(md: string): string {
  return md
    .replace(/^#+\s+.*$/gm, "")
    .replace(/(?:__|\*{1,2})([^*_]+)(?:__|\*{1,2})/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/`{1,3}[^`]+`{1,3}/g, "")
    .replace(/^[-*]\s+/gm, "")
    .replace(/^\d+\.\s+/gm, "")
    .replace(/^>\s+/gm, "")
    .replace(/---+/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function extractSections(md: string): { heading: string; text: string }[] {
  const lines = md.split("\n");
  const sections: { heading: string; text: string[] }[] = [];
  let current: { heading: string; text: string[] } | null = null;

  for (const line of lines) {
    const hMatch = line.match(/^##\s+(.+)/);
    if (hMatch) {
      if (current) sections.push(current);
      current = { heading: hMatch[1].trim(), text: [] };
    } else if (current) {
      current.text.push(line);
    }
  }
  if (current) sections.push(current);

  return sections.map((s) => ({
    heading: s.heading,
    text: stripMarkdown(s.text.join("\n")),
  }));
}

export function initIndex(
  courseId: string,
  courseName: string,
  docs: {
    moduleId: string;
    moduleName: string;
    lessonOrder: number;
    lessonMd: string;
  }[],
) {
  const searchDocs: SearchDoc[] = docs.map((d) => {
    const fullText = stripMarkdown(d.lessonMd);
    return {
      courseId,
      courseName,
      moduleId: d.moduleId,
      moduleName: d.moduleName,
      lessonOrder: d.lessonOrder,
      sections: extractSections(d.lessonMd),
      fullText,
    };
  });

  indices.set(
    courseId,
    new Fuse(searchDocs, {
      keys: [
        { name: "fullText", weight: 0.6 },
        { name: "moduleName", weight: 0.25 },
        { name: "sections.heading", weight: 0.15 },
      ],
      threshold: 0.4,
      includeScore: true,
      includeMatches: true,
      minMatchCharLength: 2,
    }),
  );
}

function extractSnippet(
  fullText: string,
  matchIndices?: readonly [number, number][],
): string {
  if (!matchIndices || matchIndices.length === 0) return fullText.slice(0, 150);

  const [start] = matchIndices[0];
  const ctxStart = Math.max(0, start - 60);
  const ctxEnd = Math.min(fullText.length, start + 90);
  let snippet = fullText.slice(ctxStart, ctxEnd);
  if (ctxStart > 0) snippet = "..." + snippet;
  if (ctxEnd < fullText.length) snippet = snippet + "...";
  return snippet;
}

export function search(
  query: string,
  options?: { courseId?: string; courseIDs?: string[] },
): SearchResult[] {
  if (!query.trim()) return [];

  const courseIDs =
    options?.courseIDs ??
    (options?.courseId ? [options.courseId] : [...indices.keys()]);
  const results: SearchResult[] = [];

  for (const cid of courseIDs) {
    const fuse = indices.get(cid);
    if (!fuse) continue;

    const fuseResults = fuse.search(query);
    for (const fr of fuseResults) {
      const doc = fr.item;
      const snippet = extractSnippet(doc.fullText, fr.matches?.[0]?.indices);

      const sectionTitle = doc.sections.find((s) => {
        const idx = doc.fullText.indexOf(s.text.slice(0, 30));
        if (idx === -1) return false;
        const matchIdx = fr.matches?.[0]?.indices?.[0]?.[0] ?? 0;
        return Math.abs(idx - matchIdx) < 200;
      })?.heading;

      results.push({
        type: "lesson",
        courseID: doc.courseId,
        courseName: doc.courseName,
        moduleID: doc.moduleId,
        moduleName: doc.moduleName,
        sectionID: sectionTitle
          ? sectionTitle.toLowerCase().replace(/\s+/g, "-")
          : undefined,
        sectionTitle,
        snippet,
      });
    }
  }

  return results;
}

export function hasIndex(courseId: string): boolean {
  return indices.has(courseId);
}

export function indexedCourses(): string[] {
  return [...indices.keys()];
}
