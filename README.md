# Learn Something

A mobile-first course reader with built-in spaced repetition. Read structured
lessons (markdown with mindmaps, code, math), test yourself with quizzes and
cloze practice, and let an FSRS review queue decide what to revisit — all
local-first, optionally synced across devices via GitHub login.

**20 courses · 400+ lessons · 4,300+ quiz questions · 1,900+ cloze exercises**
across finance, trading, software engineering and AI — in English and
Cantonese (content-source submodule).

## Features

- **Reader** — build-time-rendered lessons (syntax highlighting, KaTeX math,
  mermaid diagrams with tap-to-zoom, tables), hierarchical TOC with
  scroll-spy, reading progress bar, swipe navigation, highlights with
  notes, bookmarks, full-text search (⌘K), 9 themes, en/zh-HK UI.
- **Learning loop** — MCQ, cloze and cumulative milestone quizzes; every
  answer updates an FSRS card; review queue with Again/Hard/Good/Easy
  grading; streaks, study heatmap, per-course accuracy history.
- **Local-first sync** — everything works signed out (IndexedDB); GitHub
  sign-in merges your data into Supabase and keeps devices in sync.
- **AI tutor** — Feynman/Reframe/Drill prompts scoped to the section you're
  reading, served through a server-side Gemini proxy.
- **PWA** — installable, offline shell + cached content, all controls
  thumb-reachable on mobile.

## Quick start

```bash
bun install
cp .env.example .env.local    # Supabase URL + anon key (GEMINI_API_KEY optional)
bun run dev                   # http://localhost:3000
```

Other scripts:

| command | purpose |
|---|---|
| `bun run build` | content pipeline → `next build` (used by Vercel) |
| `bun run content` | rebuild `public/content` from the submodule only |
| `bun run test` | vitest — quiz engine, FSRS wrapper, cloze parsing |
| `bunx tsc --noEmit` | typecheck |

## Architecture

```
content-source/            (submodule) markdown courses: syllabus + modules + quizzes
scripts/build-content.ts   → zod-validated static JSON + pre-rendered HTML
                             (shiki, KaTeX, mermaid, TOC) under public/content/
src/app/                   App Router pages; lessons/courses SSG-on-demand
src/app/api/ai/route.ts    Gemini proxy — server-side key, per-user rate limit
src/lib/db.ts              Dexie (IndexedDB) — local source of truth for user data
src/lib/sync.ts            Supabase delta sync (updated_at watermark, LWW, merge-on-login)
src/lib/srs.ts             ts-fsrs scheduler wrapper
src/lib/annotate.ts        text-quote highlight anchoring
src/lib/quiz-engine.ts     quiz state machine (single engine)
src/components/            AppShell, LessonShell, quiz/review runners, heatmap…
supabase/migrations/       schema (RLS on all user tables)
```

### Data flow

IndexedDB is the source of truth: progress, highlights, notes, bookmarks,
quiz attempts, study sessions and SRS cards all persist locally and work
offline. Signing in uploads local-only records and merges newer server
records (last-write-wins per record); delta sync then runs on focus and
every 5 minutes. Content itself is static — compiled once at build time,
never parsed at runtime.

### Content model

A course is `syllabus.yaml` (metadata + module list) plus per-module
`lesson.md` / `quiz.yaml` / optional `cloze.yaml`, cumulative milestone
quizzes, and an optional static SRS deck. Lessons follow a fixed skeleton
(Knowledge Map → Objectives → Core Content with Think prompts → Key
Takeaways → Misconceptions → Feynman/Reframe) that the pipeline parses into
a typed `LessonPayload`. Display titles come from the lesson H1.

## Deploy (Vercel)

Auto-detected Next.js app at the repo root (`git.submodules` enabled).
Environment variables:

- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `GEMINI_API_KEY` (server-only — powers the AI tutor)

In Supabase: enable the GitHub OAuth provider and allow-list
`https://<domain>/auth/callback`; apply `supabase/migrations/`.

## Known gaps / roadmap

- **Web push reminders** — `push_subscriptions` + `reminder_prefs` tables
  exist; needs VAPID keys and a scheduled job (Supabase cron).
- **Offline sync queue** — writes made offline are stored locally and sync
  on next focus; an explicit background-retry queue is future work.
- **Playwright e2e** — not yet added.
