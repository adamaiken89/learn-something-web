import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import * as yaml from 'js-yaml';

interface SearchIndexDoc {
  moduleId: string;
  moduleName: string;
  lessonOrder: number;
  lessonMd: string;
}

const __dirname = dirname(fileURLToPath(import.meta.url));
const SRC = process.env.COURSE_CONTENT_PATH || join(__dirname, '..', 'content-source');
const OUT = join(__dirname, '..', 'src', 'content');

interface ModuleMeta {
  id: string;
  name: string;
  timeHours: number;
  prerequisites: string[];
  topics: string[];
}

interface Course {
  id: string;
  course: string;
  timeBudgetHours: number;
  targetLevel: string;
  domain: string;
  prerequisites: string[];
  learningObjectives: string[];
  modules: ModuleMeta[];
  displayName: string;
}

interface QuizQuestion {
  id: string;
  question: string;
  options: Record<string, string>;
  answer: string;
  explanation: string;
  difficulty: number;
  tags: string[];
}

function normalizeModuleId(id: string | number): string {
  if (typeof id === 'number') return String(id).padStart(2, '0');
  const trimmed = id.toString().trim();
  if (/^\d+$/.test(trimmed)) return trimmed.padStart(2, '0');
  const parts = trimmed.split(/[-\s]/);
  return parts[0] ? parts[0].padStart(2, '0') : '';
}

function findModuleDir(courseDir: string, moduleId: string): string | null {
  const modulesDir = join(courseDir, 'modules');
  if (!existsSync(modulesDir)) return null;
  const entries = readdirSync(modulesDir, { withFileTypes: true });
  const match = entries.find((e) => e.isDirectory() && e.name.startsWith(moduleId + '-'));
  return match ? join(modulesDir, match.name) : null;
}

function parseCourse(dir: string, dirName: string): Course | null {
  const syllabusPath = join(dir, 'syllabus.yaml');
  if (!existsSync(syllabusPath)) return null;
  let raw: Record<string, unknown>;
  try {
    raw = yaml.load(readFileSync(syllabusPath, 'utf-8')) as Record<string, unknown>;
  } catch (e) {
    console.warn(`  Failed to parse syllabus for ${dirName}:`, (e as Error).message);
    return null;
  }
  if (!raw || typeof raw.subject !== 'string') return null;

  const moduleList: ModuleMeta[] = [];
  if (Array.isArray(raw.modules)) {
    for (const m of raw.modules) {
      const mod = m as Record<string, unknown>;
      moduleList.push({
        id: normalizeModuleId(mod.id as string | number),
        name: String(mod.name || ''),
        timeHours: Number(mod.time_hours) || 0,
        prerequisites: Array.isArray(mod.prerequisites)
          ? mod.prerequisites.map((p: string | number) => normalizeModuleId(p))
          : [],
        topics: Array.isArray(mod.topics) ? mod.topics.map(String) : [],
      });
    }
  }

  return {
    id: dirName,
    course: String(raw.subject),
    timeBudgetHours: Number(raw.time_budget_hours) || 40,
    targetLevel: String(raw.target_level || 'intermediate'),
    domain: String(raw.domain || ''),
    prerequisites: Array.isArray(raw.prerequisites) ? raw.prerequisites.map(String) : [],
    learningObjectives: Array.isArray(raw.learning_objectives)
      ? raw.learning_objectives.map(String)
      : [],
    modules: moduleList,
    displayName: String(raw.subject),
  };
}

function parseQuiz(content: string): QuizQuestion[] | null {
  try {
    const raw = yaml.load(content) as Record<string, unknown>[];
    if (!Array.isArray(raw)) return [];
    return raw.map((q: Record<string, unknown>) => ({
      id: String(q.id || ''),
      question: String(q.question || ''),
      options: (q.options as Record<string, string>) || {},
      answer: String(q.answer || ''),
      explanation: String(q.explanation || ''),
      difficulty: Number(q.difficulty) || 1,
      tags: Array.isArray(q.tags) ? q.tags.map(String) : [],
    }));
  } catch (e) {
    console.warn('  Failed to parse quiz, skipping:', (e as Error).message);
    return null;
  }
}

function main() {
  if (!existsSync(SRC)) {
    console.warn(`Source not found: ${SRC}. Skipping ingest.`);
    return;
  }
  const entries = readdirSync(SRC, { withFileTypes: true });
  let ingested = 0;

  for (const entry of entries) {
    if (!entry.isDirectory() || entry.name.startsWith('.')) continue;

    const topicDir = join(SRC, entry.name);
    const course = parseCourse(topicDir, entry.name);
    if (!course) continue;

    const outDir = join(OUT, entry.name, 'modules');
    mkdirSync(outDir, { recursive: true });

    // Write course.json
    writeFileSync(join(OUT, entry.name, 'course.json'), JSON.stringify(course, null, 2));

    // Process modules
    const modulesDir = join(topicDir, 'modules');
    const searchDocs: SearchIndexDoc[] = [];
    if (existsSync(modulesDir)) {
      const modEntries = readdirSync(modulesDir, { withFileTypes: true });
      for (const modEntry of modEntries) {
        if (!modEntry.isDirectory()) continue;

        const modDir = join(modulesDir, modEntry.name);
        const modOutDir = join(outDir, modEntry.name);
        mkdirSync(modOutDir, { recursive: true });

        // Copy lesson.md
        const lessonSrc = join(modDir, 'lesson.md');
        if (existsSync(lessonSrc)) {
          const mdContent = readFileSync(lessonSrc, 'utf-8');
          copyFileSync(lessonSrc, join(modOutDir, 'lesson.md'));
          searchDocs.push({
            moduleId: modEntry.name,
            moduleName: '',
            lessonOrder: searchDocs.length,
            lessonMd: mdContent,
          });
        }

        // Copy diagrams/ folder (ASCII art panels, rendered PNGs)
        const diagramsSrc = join(modDir, 'diagrams');
        if (existsSync(diagramsSrc)) {
          const diagramsOut = join(modOutDir, 'diagrams');
          cpSync(diagramsSrc, diagramsOut, { recursive: true });
        }

        // Parse and write quiz.json
        const quizSrc = join(modDir, 'quiz.yaml');
        if (existsSync(quizSrc)) {
          const quizContent = readFileSync(quizSrc, 'utf-8');
          const questions = parseQuiz(quizContent);
          writeFileSync(join(modOutDir, 'quiz.json'), JSON.stringify(questions, null, 2));
        }
      }
    }

    // Copy SRS deck if exists
    const srsDir = join(topicDir, 'srs');
    if (existsSync(srsDir)) {
      const deckPath = join(srsDir, 'deck.json');
      if (existsSync(deckPath)) {
        const outSrsDir = join(OUT, entry.name, 'srs');
        mkdirSync(outSrsDir, { recursive: true });
        copyFileSync(deckPath, join(outSrsDir, 'deck.json'));
      }
    }

    // Build search index
    const moduleNameMap = new Map(course.modules.map((m) => [m.id, m.name]));
    for (const doc of searchDocs) {
      const modId = doc.moduleId.replace(/^(\d+).*$/, '$1').padStart(2, '0');
      doc.moduleName = moduleNameMap.get(modId) || doc.moduleId;
    }
    const searchIdxPath = join(OUT, entry.name, 'search-index.json');
    writeFileSync(searchIdxPath, JSON.stringify(searchDocs, null, 2));

    ingested++;
    console.log(`Ingested: ${entry.name} (${course.modules.length} modules)`);
  }

  console.log(`\nDone. ${ingested} courses ingested to ${OUT}`);
}

main();
