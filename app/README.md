# Learn Something — web app (rewrite)

Next.js 16 (App Router) + Supabase + local-first IndexedDB rewrite of the CourseReader Vite SPA
(`../src`, kept runnable until cutover). Content comes from the `content-source/` submodule and is
compiled to static JSON + pre-rendered HTML at build time.

## Run

```bash
bun install
cp .env.example .env.local    # fill in Supabase URL/anon key (and GEMINI_API_KEY for the AI tutor)
bun run dev                   # http://localhost:3000
bun run build                 # content pipeline → next build
bun run test                  # vitest (quiz engine, FSRS wrapper, cloze parsing)
bun run content               # rebuild public/content from ../content-source only
```

## Architecture

```
scripts/build-content.ts   content-source → public/content (zod-validated, shiki + katex pre-rendered)
src/lib/content/           typed content access (server: fs for SSG, client: fetch)
src/lib/db.ts              Dexie schema — the local source of truth for all user data
src/lib/sync.ts            delta sync (updated_at watermark) + merge-on-login, LWW per record
src/lib/srs.ts             ts-fsrs wrapper (Again/Hard/Good/Easy, binary helper for quizzes)
src/lib/annotate.ts        text-quote highlight anchoring ({text, prefix, suffix})
src/lib/quiz-engine.ts     single quiz reducer (the old app had two engines)
src/stores/                zustand (auth, settings, UI) — server data lives in TanStack Query
src/components/            AppShell (sidebar/bottom-tabs), LessonShell, quiz/review runners
src/app/                   routes; lesson & course pages SSG-on-demand from public/content
src/app/api/ai/route.ts    Gemini proxy (server key, per-user rate limit) — replaces the old
                           localStorage-key approach and the dead Supabase edge functions
```

### Data flow (local-first)

Everything works signed out: progress, highlights, notes, bookmarks, quiz attempts, study sessions
and SRS cards persist in IndexedDB. Signing in with GitHub (Supabase OAuth) runs a full merge —
local-only records are uploaded, newer server records overwrite local ones, then delta sync runs on
focus/every 5 min. Migrations: `../supabase/migrations/00002_web_rewrite.sql` (quiz attempts,
push/reminder scaffolding, updated_at triggers, FSRS columns).

### Design system

Token-based themes (`dark` default, light, sepia, nord, monokai, dracula, tokyo-night, catppuccin, gruvbox) as CSS custom properties in
`src/app/globals.css`; Tailwind 4 maps them via `@theme inline`. Reader typography is
serif-first with a measure controlled by settings; code blocks use shiki dual themes
(light/dark vars chosen per theme). Mobile: bottom tab bar + bottom sheets; web: sidebar +
command palette (⌘K) + right TOC rail.

## Deploy (Vercel)

Set the project **Root Directory** to `app/` (or move `app/*` to the repo root at cutover).
Environment variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
`GEMINI_API_KEY` (server-only). `bun run build` compiles content first; `public/content` is
generated and git-ignored. Enable the GitHub OAuth provider in the Supabase dashboard and add
`https://<domain>/auth/callback` to the redirect list. Apply migration 00002.

## Known gaps / roadmap

- **i18n**: done for the app chrome (en + zh-HK, persisted per device in settings). Course
  content stays in its written language (en/yue) by design.
- **Web push reminders**: `push_subscriptions` + `reminder_prefs` tables exist; needs VAPID keys
  and a scheduled job (Supabase cron) to enqueue due-card notifications.
- **Offline sync queue**: sync runs on focus; a background-sync retry queue for writes made while
  offline is future work (writes are already local-first so nothing is lost).
- **Highlights across inline elements**: anchors with empty prefix/suffix fall back to first-match.
- **Playwright e2e**: not yet ported from the old app's plan.
