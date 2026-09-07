/**
 * Build-time content pipeline.
 * Compiles content-source/ (markdown courses) into static JSON + pre-rendered
 * HTML under public/content/, so the app never parses markdown at runtime.
 *
 * Run: bun scripts/build-content.ts [--dry-run]
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "fs";
import { join } from "path";
import { fileURLToPath } from "url";
import yaml from "yaml";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkRehype from "remark-rehype";
import rehypeKatex from "rehype-katex";
import rehypeShiki from "@shikijs/rehype";
import rehypeStringify from "rehype-stringify";
import { createHighlighter } from "shiki";
import { visit } from "unist-util-visit";
import { toString as mdastToString } from "mdast-util-to-string";
import type { Root, RootContent, PhrasingContent, ListContent } from "mdast";
import {
  ClozeQuestionSchema,
  CourseSchema,
  QuizQuestionSchema,
  SrsCardSchema,
  type ClozeQuestion,
  type Course,
  type CumulativeQuiz,
  type LessonMeta,
  type QuizQuestion,
  type SearchDoc,
  type SearchSection,
  type Section,
  type StaticSrsCard,
} from "../src/lib/content/types";

const __dirname = fileURLToPath(new URL(".", import.meta.url));
const SRC = process.env.COURSE_CONTENT_PATH || join(__dirname, "..", "content-source");
const OUT = join(__dirname, "..", "public", "content");
const DRY_RUN = process.argv.includes("--dry-run");

function writeOutput(filePath: string, data: string) {
  if (DRY_RUN) {
    const rel = filePath.replace(OUT + "/", "");
    const lines = JSON.parse(data);
    const preview = typeof lines === "object" ? JSON.stringify(lines).length : data.length;
    console.log(`  [dry-run] ${rel} (${preview} bytes)`);
    return;
  }
  writeFileSync(filePath, data);
}

const SHIKI_LANGS = [
  "typescript", "tsx", "javascript", "jsx", "python", "sql", "bash", "shell",
  "json", "yaml", "html", "css", "java", "go", "rust", "diff", "markdown",
];

// ---------------------------------------------------------------------------
// mdast helpers
// ---------------------------------------------------------------------------

type MdNode = Record<string, unknown> & { type: string };

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 64) || "section";
}

const META_LINE = /^(?:Estimated\s+time|Est\.?\s*study\s+time|Language|Description|Framework)\s*:\s*(.*)$/i;

/** "Module 03: Asset Class Basics: ETF" → "Asset Class Basics: ETF" */
function cleanModuleTitle(h1: string): string {
  return h1.replace(/^Module\s*\d+\s*[:：]\s*/i, "").trim();
}

/** Removes an h2 section (heading + everything up to the next h2) from the tree. */
function dropSection(tree: Root, match: RegExp) {
  const children = tree.children;
  let start = -1;
  for (let i = 0; i < children.length; i++) {
    const node = children[i];
    if (node.type === "heading" && (node as unknown as { depth?: number }).depth === 2) {
      if (match.test(mdastToString(node).trim())) {
        start = i;
        break;
      }
    }
  }
  if (start === -1) return;
  let end = children.length;
  for (let i = start + 1; i < children.length; i++) {
    const node = children[i];
    if (node.type === "heading" && (node as unknown as { depth?: number }).depth === 2) {
      end = i;
      break;
    }
  }
  children.splice(start, end - start);
}

/** Strips the pseudo-frontmatter meta lines after the H1 and returns them. */
function extractMeta(tree: Root): { studyTime: string | null; language: string; description: string | null; framework: string | null } {
  const meta = { studyTime: null as string | null, language: "en", description: null as string | null, framework: null as string | null };
  const h1Index = tree.children.findIndex((c) => c.type === "heading" && (c as { depth?: number }).depth === 1);
  const removed: number[] = [];
  for (let i = h1Index + 1; i < tree.children.length; i++) {
    const node = tree.children[i];
    if (node.type !== "paragraph") break;
    const lines = mdastToString(node).split(/\n/).map((l) => l.trim()).filter(Boolean);
    if (!lines.length || !lines.every((l) => META_LINE.test(l))) break;
    for (const line of lines) {
      const m = META_LINE.exec(line);
      if (!m) continue;
      const key = m[0].split(":")[0];
      const value = m[1];
      if (/time/i.test(key)) meta.studyTime = value.trim();
      else if (/language/i.test(key)) meta.language = value.trim().toLowerCase() === "yue" ? "yue" : "en";
      else if (/description/i.test(key)) meta.description = value.trim();
      else if (/framework/i.test(key)) meta.framework = value.trim();
    }
    removed.push(i);
  }
  for (const i of removed.reverse()) tree.children.splice(i, 1);
  return meta;
}

/** Adds ids + hierarchy to h2–h4 headings; returns the TOC. */
function extractSections(tree: Root): Section[] {
  const sections: Section[] = [];
  const usedIds = new Set<string>();
  let l2: string | null = null;
  let l3: string | null = null;
  visit(tree, "heading", (node) => {
    const h = node as unknown as { depth: number; children: PhrasingContent[]; data?: Record<string, unknown> };
    if (h.depth < 2 || h.depth > 4) return;
    const title = mdastToString(node).trim();
    let id = slugify(title);
    let n = 2;
    while (usedIds.has(id)) id = `${slugify(title)}-${n++}`;
    usedIds.add(id);
    h.data = h.data || {};
    h.data.hProperties = { id };
    const parentId = h.depth === 2 ? null : h.depth === 3 ? l2 : l3;
    sections.push({ id, title, level: h.depth, parentId });
    if (h.depth === 2) { l2 = id; l3 = null; }
    else if (h.depth === 3) l3 = id;
  });
  return sections;
}

/** Flags Think/Predict/Cloze blockquotes, converts mermaid + learn.sh drill code, inserts cloze spans. */
function transformContent(tree: Root, courseId: string, moduleSlug: string) {
  visit(tree, "blockquote", (node) => {
    const bq = node as unknown as { children: RootContent[]; data?: Record<string, unknown> };
    const first = bq.children[0];
    if (first?.type === "paragraph") {
      const text = mdastToString(first);
      if (/^(Think|Predict|Cloze)\s*[:：]/i.test(text.trim())) {
        bq.data = { ...(bq.data || {}), hProperties: { className: ["think"] } };
        // hide the "Answer: …" paragraph until the reader taps it
        for (const child of bq.children) {
          if (child.type === "paragraph" && /^Answer\s*[:：]/i.test(mdastToString(child).trim())) {
            (child as unknown as MdNode).data = { hProperties: { className: ["think-answer"] } };
          }
        }
      }
    }
  });

  visit(tree, "inlineCode", (node) => {
    const ic = node as unknown as { value: string };
    const m = /^learn\.sh\s+(quiz|cloze)\b/.exec(ic.value);
    if (!m) return;
    const kind = m[1];
    const url = `/course/${courseId}/${kind}/${moduleSlug}`;
    const link: MdNode = {
      type: "link",
      url,
      data: { hProperties: { className: ["drill-link"] } },
      children: [{ type: "text", value: kind === "quiz" ? "Open quiz →" : "Open cloze →" }],
    };
    Object.assign(ic, link);
  });

  visit(tree, "text", (node, _index, parent) => {
    const parentType = (parent as { type?: string } | null)?.type;
    if (parentType === "code" || parentType === "inlineCode" || parentType === "math") return;
    const text = node as unknown as { value: string };
    if (!text.value.includes("{")) return;
    const parts = text.value.split(/(\{[^{}\n]+\})/g);
    if (parts.length === 1) return;
    const out: PhrasingContent[] = [];
    for (const part of parts) {
      const m = /^\{([^{}\n]+)\}$/.exec(part);
      if (m) {
        out.push({
          type: "emphasis",
          data: { hName: "span", hProperties: { className: ["cloze"], "data-answer": m[1] } },
          children: [{ type: "text", value: m[1] }],
        } as PhrasingContent);
      } else if (part) {
        out.push({ type: "text", value: part });
      }
    }
    Object.assign(node, { type: "__fragment", children: out });
  });
  // splice __fragment placeholders back into their parents
  visit(tree, (node) => {
    const n = node as unknown as { children?: Array<{ type: string; children?: PhrasingContent[] }> };
    if (!Array.isArray(n.children)) return;
    if (n.children.some((c) => c.type === "__fragment")) {
      n.children = n.children.flatMap((c) =>
        c.type === "__fragment" ? (c.children as unknown as RootContent[]) : [c as unknown as RootContent],
      ) as typeof n.children;
    }
  });
}

/** Grouped section text for the search index (h2-level, code excluded). */
function extractSearchSections(tree: Root, sections: Section[]): SearchSection[] {
  const h2Sections = sections.filter((s) => s.level === 2);
  const out: SearchSection[] = [];
  let cursor = -1;
  let buffer: string[] = [];
  const flush = () => {
    if (cursor >= 0 && buffer.length) {
      out.push({ id: h2Sections[cursor].id, heading: h2Sections[cursor].title, text: buffer.join(" ").slice(0, 4000) });
    }
  };
  for (const child of tree.children) {
    if (child.type === "heading") {
      const h = child as unknown as { depth: number; data?: { hProperties?: { id?: string } } };
      if (h.depth === 2) {
        flush();
        cursor++;
        buffer = [];
        continue;
      }
      if (h.depth > 2) continue; // subheading text is part of the h2 block
    }
    if (cursor < 0) continue;
    visit(child, (n) => {
      const t = n as unknown as { type: string; value?: string };
      if (t.type === "text" && t.value) buffer.push(t.value);
      else if (t.type === "inlineCode" && t.value) buffer.push(t.value);
    });
  }
  flush();
  return out;
}

/** Rehype transformer: <pre><code class="language-mermaid">…</code></pre> → <div class="mermaid">…</div> */
function rehypeMermaid() {
  return (tree: unknown) => {
    visit(tree as Root, "element", (node, index, parent) => {
      const el = node as unknown as { tagName: string; children: Array<{ type: string; tagName?: string; properties?: { className?: string[] }; children?: Array<{ value?: string }> }> };
      const p = parent as unknown as { children: unknown[] } | null;
      if (!p || index === undefined || el.tagName !== "pre") return;
      const code = el.children[0];
      if (code?.type !== "element" || code.tagName !== "code" || !code.properties?.className?.includes("language-mermaid")) return;
      const source = code.children?.map((c) => c.value ?? "").join("") ?? "";
      p.children[index] = {
        type: "element",
        tagName: "div",
        properties: { className: ["mermaid"], dataSource: source },
      };
    });
  };
}

async function processLesson(
  markdown: string,
  courseId: string,
  moduleSlug: string,
  highlighter: Awaited<ReturnType<typeof createHighlighter>>,
): Promise<{ meta: Omit<LessonMeta, "slug" | "moduleId">; html: string; searchSections: SearchSection[] }> {
  const parse = unified().use(remarkParse).use(remarkGfm).use(remarkMath, { singleDollarTextMath: false });
  const tree = parse.parse(markdown) as Root;

  const meta = extractMeta(tree);
  dropSection(tree, /^drill$/i); // CLI-only section — the web app has real quiz CTAs
  const sections = extractSections(tree);
  transformContent(tree, courseId, moduleSlug);
  const searchSections = extractSearchSections(tree, sections);
  const bodyText = mdastToString(tree);
  const wordCount = bodyText.split(/\s+/).filter(Boolean).length;

  const processor = unified()
    .use(remarkRehype, { allowDangerousHtml: false })
    .use(rehypeMermaid)
    // @ts-expect-error plugin accepts highlighter instance
    .use(rehypeShiki, {
      highlighter,
      themes: { light: "vitesse-light", dark: "vitesse-dark" },
      defaultColor: false,
      fallbackLanguage: "text",
    })
    .use(rehypeKatex, { output: "html" })
    .use(rehypeStringify);
  const hastTree = await processor.run(tree as never);
  const html = processor.stringify(hastTree as never);

  return {
    meta: { title: extractH1(markdown), language: meta.language as "en" | "yue", studyTime: meta.studyTime, description: meta.description, sections, wordCount },
    html,
    searchSections,
  };
}

function extractH1(markdown: string): string {
  const m = /^#\s+(.+)$/m.exec(markdown);
  return m ? m[1].trim() : "Untitled";
}

// ---------------------------------------------------------------------------
// YAML parsing
// ---------------------------------------------------------------------------

function normalizeModuleId(id: string | number): string {
  const s = String(id).trim();
  if (/^\d+$/.test(s)) return s.padStart(2, "0");
  return s.split(/[-\s]/)[0]?.padStart(2, "0") ?? "";
}

function parseQuizYaml(content: string, file: string): QuizQuestion[] {
  const raw = yaml.parse(content);
  if (!Array.isArray(raw)) return [];
  const out: QuizQuestion[] = [];
  for (const item of raw) {
    const qType = String(item.type ?? "mcq").toLowerCase().trim();
    let question = String(item.question ?? "");
    let options: Record<string, string> = Object.fromEntries(
      Object.entries(item.options ?? {}).map(([k, v]) => [k.toLowerCase().trim(), String(v)]),
    );

    if (qType === "tf") {
      question = question || String(item.statement ?? "");
      if (Object.keys(options).length === 0) {
        options = { a: "True", b: "False" };
      }
      // Map boolean answer to option key
      const rawAnswer = item.answer;
      if (typeof rawAnswer === "boolean") {
        item.answer = rawAnswer ? "a" : "b";
      } else if (rawAnswer === "true" || rawAnswer === "True") {
        item.answer = "a";
      } else if (rawAnswer === "false" || rawAnswer === "False") {
        item.answer = "b";
      }
    }

    const parsed = QuizQuestionSchema.safeParse({
      id: String(item.id ?? ""),
      type: qType,
      question,
      options,
      answer: String(item.answer ?? "").toLowerCase().trim(),
      explanation: String(item.explanation ?? ""),
      difficulty: Number(item.difficulty) || 1,
      tags: Array.isArray(item.tags) ? item.tags.map(String) : [],
      sourceModules: Array.isArray(item.source_modules) ? item.source_modules.map((n: string | number) => normalizeModuleId(n)) : undefined,
    });
    if (parsed.success) out.push(parsed.data);
    else console.warn(`  ⚠ ${file}: invalid question ${item.id ?? "?"}: ${parsed.error.issues[0]?.message}`);
  }
  return out;
}

function parseClozeYaml(content: string, file: string): ClozeQuestion[] {
  const raw = yaml.parse(content);
  if (!Array.isArray(raw)) return [];
  const out: ClozeQuestion[] = [];
  for (const item of raw) {
    const parsed = ClozeQuestionSchema.safeParse({
      id: String(item.id ?? ""),
      question: String(item.question ?? ""),
      answer: String(item.answer ?? ""),
      explanation: String(item.explanation ?? ""),
      difficulty: Number(item.difficulty) || 1,
      tags: Array.isArray(item.tags) ? item.tags.map(String) : [],
    });
    if (parsed.success) out.push(parsed.data);
    else console.warn(`  ⚠ ${file}: invalid cloze ${item.id ?? "?"}`);
  }
  return out;
}

function parseSrsDeck(content: string, courseId: string): StaticSrsCard[] {
  const raw = yaml.parse(content); // deck.json is valid JSON, yaml superset parses it
  const cards = raw?.cards;
  if (!cards || typeof cards !== "object") return [];
  const out: StaticSrsCard[] = [];
  for (const [key, c] of Object.entries(cards as Record<string, Record<string, unknown>>)) {
    const parsed = SrsCardSchema.safeParse({
      id: String(c.id ?? key),
      questionId: String(c.questionId ?? ""),
      moduleId: String(c.moduleId ?? "").padStart(2, "0"),
      courseId,
      question: String(c.question ?? ""),
      answer: String(c.answer ?? ""),
      explanation: String(c.explanation ?? ""),
      stability: Number(c.stability) || 0,
      difficulty: Number(c.difficulty) || 0,
      lapses: Number(c.lapses) || 0,
      state: String(c.state ?? "New"),
      lastReviewed: c.lastReviewed ? String(c.lastReviewed) : null,
      isStarred: Boolean(c.isStarred),
    });
    if (parsed.success) out.push(parsed.data);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  if (!existsSync(SRC)) {
    console.error(`content-source not found at ${SRC}`);
    process.exit(1);
  }
  console.log("Loading highlighter…");
  const highlighter = await createHighlighter({
    themes: ["vitesse-light", "vitesse-dark"],
    langs: SHIKI_LANGS,
  });

  if (!DRY_RUN) {
    rmSync(OUT, { recursive: true, force: true });
    mkdirSync(OUT, { recursive: true });
  }

  const index: ContentIndexEntry[] = [];
  let courseCount = 0, lessonCount = 0, quizCount = 0, clozeCount = 0;

  for (const entry of readdirSync(SRC, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name.startsWith(".")) continue;
    const courseDir = join(SRC, entry.name);
    const syllabusPath = join(courseDir, "syllabus.yaml");
    if (!existsSync(syllabusPath)) continue;

    const syllabus = yaml.parse(readFileSync(syllabusPath, "utf8")) as Record<string, unknown>;
    const courseParse = CourseSchema.safeParse({
      id: entry.name,
      title: String(syllabus.subject ?? entry.name),
      language: String(syllabus.language ?? "en"),
      targetLevel: String(syllabus.target_level ?? "intermediate"),
      domain: String(syllabus.domain ?? ""),
      timeBudgetHours: Number(syllabus.time_budget_hours) || 40,
      prerequisites: Array.isArray(syllabus.prerequisites) ? syllabus.prerequisites.map(String) : [],
      learningObjectives: Array.isArray(syllabus.learning_objectives) ? syllabus.learning_objectives.map(String) : [],
      modules: [],
    });
    if (!courseParse.success) {
      console.warn(`✗ ${entry.name}: invalid syllabus: ${courseParse.error.issues[0]?.message}`);
      continue;
    }
    const course = courseParse.data;

    const courseOut = join(OUT, course.id);
    const modulesOut = join(courseOut, "modules");
    if (!DRY_RUN) mkdirSync(modulesOut, { recursive: true });

    // Map syllabus modules to directories
    const modulesDir = join(courseDir, "modules");
    const dirEntries = existsSync(modulesDir)
      ? readdirSync(modulesDir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort()
      : [];
    // The validated Course starts with modules: [] (dirs drive ordering), so parse the
    // syllabus module list straight from raw YAML for names/time/topics.
    const syllabusById = new Map(
      (Array.isArray(syllabus.modules) ? (syllabus.modules as Array<Record<string, unknown>>) : []).map((m) => [
        normalizeModuleId(m.id as string | number),
        {
          name: String(m.name ?? ""),
          timeHours: Number(m.time_hours) || 0,
          prerequisites: Array.isArray(m.prerequisites) ? (m.prerequisites as Array<string | number>).map((p) => normalizeModuleId(p)) : [],
          topics: Array.isArray(m.topics) ? (m.topics as string[]).map(String) : [],
        },
      ]),
    );

    interface OutModule { slug: string; id: string; name: string; timeHours: number; topics: string[]; hasQuiz: boolean; hasCloze: boolean; sectionCount: number }
    const outModules: OutModule[] = [];
    const searchDocs: SearchDoc[] = [];

    for (const slug of dirEntries) {
      const modId = normalizeModuleId(slug);
      const sb = syllabusById.get(modId);
      const fallbackName = sb?.name || slug.replace(/^\d+-/, "").replace(/-/g, " ");
      let name = fallbackName;

      const modDir = join(modulesDir, slug);
      const lessonPath = join(modDir, "lesson.md");
      let sectionCount = 0;

      if (existsSync(lessonPath)) {
        const lesson = await processLesson(readFileSync(lessonPath, "utf8"), course.id, slug, highlighter);
        // The lesson H1 ("Module NN: …") is the authoritative display title
        name = cleanModuleTitle(lesson.meta.title) || fallbackName;
        sectionCount = lesson.meta.sections.length;
        writeOutput(join(modulesOut, `${slug}.json`), JSON.stringify({ slug, moduleId: modId, ...lesson.meta, html: lesson.html }));
        searchDocs.push({ moduleSlug: slug, moduleId: modId, moduleTitle: name, sections: lesson.searchSections });
        lessonCount++;
      }

      const quizPath = join(modDir, "quiz.yaml");
      let hasQuiz = false;
      if (existsSync(quizPath)) {
        const questions = parseQuizYaml(readFileSync(quizPath, "utf8"), `${entry.name}/${slug}/quiz.yaml`);
        if (questions.length) {
          writeOutput(join(modulesOut, `${slug}.quiz.json`), JSON.stringify(questions));
          hasQuiz = true;
          quizCount += questions.length;
        }
      }

      const clozePath = join(modDir, "cloze.yaml");
      let hasCloze = false;
      if (existsSync(clozePath)) {
        const cloze = parseClozeYaml(readFileSync(clozePath, "utf8"), `${entry.name}/${slug}/cloze.yaml`);
        if (cloze.length) {
          writeOutput(join(modulesOut, `${slug}.cloze.json`), JSON.stringify(cloze));
          hasCloze = true;
          clozeCount += cloze.length;
        }
      }

      outModules.push({ slug, id: modId, name, timeHours: sb?.timeHours ?? 0, topics: sb?.topics ?? [], hasQuiz, hasCloze, sectionCount });
    }

    // Cumulative quizzes
    const cumulative: CumulativeQuiz[] = [];
    for (const f of readdirSync(courseDir)) {
      const m = /^cumulative_quiz_(\d+)-(\d+)\.yaml$/.exec(f);
      if (!m) continue;
      const questions = parseQuizYaml(readFileSync(join(courseDir, f), "utf8"), `${entry.name}/${f}`);
      if (questions.length) {
        cumulative.push({
          id: f.replace(/\.yaml$/, ""),
          title: `Milestone ${m[1]}–${m[2]}`,
          fromModule: m[1].padStart(2, "0"),
          toModule: m[2].padStart(2, "0"),
          questions,
        });
      }
    }
    writeOutput(join(courseOut, "cumulative.json"), JSON.stringify(cumulative));

    // Static SRS deck
    let hasSrsDeck = false;
    const deckPath = join(courseDir, "srs", "deck.json");
    if (existsSync(deckPath)) {
      const cards = parseSrsDeck(readFileSync(deckPath, "utf8"), course.id);
      if (cards.length) {
          writeOutput(join(courseOut, "srs.json"), JSON.stringify(cards));
        hasSrsDeck = true;
      }
    }

    writeOutput(join(courseOut, "search.json"), JSON.stringify(searchDocs));

    const manifest = {
      ...course,
      modules: outModules.map((m) => ({ id: m.id, slug: m.slug, name: m.name, timeHours: m.timeHours, topics: m.topics, hasQuiz: m.hasQuiz, hasCloze: m.hasCloze })),
      hasSrsDeck,
      cumulative: cumulative.map((c) => ({ id: c.id, title: c.title, fromModule: c.fromModule, toModule: c.toModule, questionCount: c.questions.length })),
    };
    writeOutput(join(courseOut, "manifest.json"), JSON.stringify(manifest));

    index.push({
      id: course.id,
      title: course.title,
      language: course.language,
      targetLevel: course.targetLevel,
      domain: course.domain,
      timeBudgetHours: course.timeBudgetHours,
      moduleCount: outModules.length,
      hasSrsDeck,
    });
    courseCount++;
    console.log(`✓ ${course.id}: ${outModules.length} modules, ${cumulative.length} cumulative quizzes${hasSrsDeck ? ", srs deck" : ""}`);
  }

  writeOutput(join(OUT, "index.json"), JSON.stringify({ courses: index }));
  console.log(`\nDone: ${courseCount} courses, ${lessonCount} lessons, ${quizCount} quiz + ${clozeCount} cloze questions → ${OUT}`);
}

interface ContentIndexEntry {
  id: string; title: string; language: string; targetLevel: string; domain: string;
  timeBudgetHours: number; moduleCount: number; hasSrsDeck: boolean;
}

main().catch((e) => { console.error(e); process.exit(1); });
