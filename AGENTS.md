<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Learn Something — course reader (Next.js 16)

Single Next.js app at the repo root (the old Vite SPA was removed in the cutover).
Architecture, env vars and deploy notes: `README.md`.

## Commands

| command | purpose |
|---|---|
| `bun run dev` | dev server (http://localhost:3000) |
| `bun run build` | content pipeline (`scripts/build-content.ts` from the `content-source/` submodule) → `next build` |
| `bun run content` | rebuild `public/content` only |
| `bun run test` | vitest (quiz engine, FSRS wrapper, cloze parsing) |
| `bunx tsc --noEmit` | typecheck |

Run `typecheck → test` before commits. After changing anything in `content-source/`, re-run `bun run content` and commit the submodule separately first.

## Layout

- `scripts/build-content.ts` — content pipeline: markdown → zod-validated JSON + pre-rendered HTML (shiki/KaTeX/mermaid) under `public/content/` (git-ignored, built at deploy).
- `src/lib/` — db (Dexie, local-first source of truth), sync (Supabase delta sync), srs (ts-fsrs), annotate, quiz-engine, content access.
- `src/app/` — App Router pages; lessons/courses SSG-on-demand; `/api/ai` = server-side Gemini proxy.
- `supabase/migrations/` — schema; GitHub OAuth provider required.
