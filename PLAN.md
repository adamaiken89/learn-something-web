# Course Webapp: Vercel + Supabase + PWA

## Context

Building webapp version of CourseReader for personal learning. Currently desktop app (Electrobun + React + Zustand). User needs cross-device sync + offline support.

## Current State

- **Tech stack**: React 19, Zustand, Vite, TypeScript, Tailwind
- **Data model**: 6 courses, ~100KB-1MB user data each (highlights, notes, SRS, bookmarks)
- **Storage**: `~/.coursereader/data.json` (local filesystem)
- **Pages**: 9 (CourseList, ModuleList, Lesson, Quiz, Review, etc.)
- **Backend**: Electrobun RPC → Bun handlers (local filesystem I/O, SM-2 SRS, Gemini proxy, git sync)
- **Content source**: `src/subjects/<id>/modules/<NN-name>/lesson.md` (local filesystem)
- **Tests**: bun:test + happy-dom (unit), Playwright (e2e)

## Architecture

### Tech Stack

- **Frontend**: React 19 + Vite + TypeScript + Tailwind
- **State**: Zustand (keep existing stores)
- **Backend**: Supabase (PostgreSQL + Auth + Realtime)
- **Hosting**: Vercel (static frontend)
- **Offline**: Service Worker + IndexedDB + Background Sync

### Data Flow

```
┌─────────────────────────────────────────────────────┐
│                    Browser                          │
│  ┌─────────────┐    ┌─────────────┐               │
│  │  Service    │    │  IndexedDB  │               │
│  │  Worker     │◀──▶│  (Local     │               │
│  │  (Cache)    │    │   Storage)  │               │
│  └─────────────┘    └─────────────┘               │
│         │                   │                      │
│         ▼                   ▼                      │
│  ┌─────────────┐    ┌─────────────┐               │
│  │  Sync       │    │  React +    │               │
│  │  Manager    │◀──▶│  Zustand    │               │
│  └─────────────┘    └─────────────┘               │
└─────────────────────────────────────────────────────┘
                        │
                        ▼ (when online)
┌─────────────────────────────────────────────────────┐
│                 Supabase                            │
│  ┌─────────────┐    ┌─────────────┐               │
│  │  Auth       │    │  Database   │               │
│  │  (OAuth)    │    │  (Sync)     │               │
│  └─────────────┘    └─────────────┘               │
└─────────────────────────────────────────────────────┘
```

## RPC-to-Supabase Endpoint Mapping

Every Electrobun RPC endpoint needs a Supabase equivalent. Full inventory:

### Course Content (Phase 1)

| RPC Endpoint | Supabase Replace | Notes |
|---|---|---|
| `coursesList` | Vite glob import of course metadata | Static JSON at build time |
| `modulesList` | Parse course syllabus.yaml → JSON at build | Static or Supabase table |
| `loadLesson` | Vite glob import lesson.md | Static markdown at build |
| `loadQuiz` | Vite glob import quiz.yaml | Static YAML at build |
| `getSections` | Derived from lesson markdown (client-side) | Extract at build or on load |
| `search` | Fuse.js client-side + pg_fulltext (later) | Client-side for MVP |

### SRS / Cards (Phase 2)

| RPC Endpoint | Supabase Replace | Notes |
|---|---|---|
| `getSRSDeck` | `SELECT * FROM srs_decks WHERE course_id = $1 AND user_id = $2` | Per-user deck |
| `filterSRSCards` | SQL WHERE filter | |
| `toggleSRSStar` | `UPDATE srs_cards SET starred = NOT starred` | |
| `reviewSRSCard` | `UPDATE srs_cards SET ease, interval, due_date...` | SM-2 runs client-side |
| `createSRSCard` | `INSERT INTO srs_cards` | |

### Annotations (Phase 2)

| RPC Endpoint | Supabase Replace |
|---|---|
| `getHighlights` | `SELECT * FROM highlights WHERE course_id=$1 AND module_id=$2 AND user_id=$3` |
| `addHighlight` | `INSERT INTO highlights` |
| `addAnnotation` | `INSERT INTO highlights + INSERT INTO notes` (tx) |
| `deleteHighlight` | `DELETE FROM highlights WHERE id=$1 AND user_id=$2` |
| `getNotes` | `SELECT * FROM notes WHERE course_id=$1 AND module_id=$2 AND user_id=$3` |
| `addNote` | `INSERT INTO notes` |
| `updateNote` | `UPDATE notes SET content=$1 WHERE id=$2 AND user_id=$3` |
| `deleteNote` | `DELETE FROM notes WHERE id=$1 AND user_id=$2` |
| `getAllBookmarks` | `SELECT * FROM bookmarks WHERE user_id=$1` |
| `getCourseBookmarks` | `SELECT * FROM bookmarks WHERE course_id=$1 AND user_id=$2` |
| `getModuleBookmarks` | `SELECT * FROM bookmarks WHERE course_id=$1 AND module_id=$2 AND user_id=$3` |
| `addBookmark` | `INSERT INTO bookmarks` |
| `deleteBookmark` | `DELETE FROM bookmarks WHERE id=$1 AND user_id=$2` |
| `checkBookmark` | `SELECT EXISTS(SELECT 1 FROM bookmarks WHERE course_id=$1 AND module_id=$2 AND user_id=$3)` |

### Progress / Stats (Phase 2)

| RPC Endpoint | Supabase Replace |
|---|---|
| `isModuleCompleted` | `SELECT completed FROM user_progress WHERE ...` |
| `toggleModuleCompleted` | `UPDATE user_progress SET completed = NOT completed` |
| `getCompletedModuleIDs` | `SELECT module_id FROM user_progress WHERE course_id=$1 AND user_id=$2 AND completed=true` |
| `getCompletedModuleCount` | `SELECT COUNT(*)` as above |
| `logSession` | `INSERT INTO study_sessions` |
| `getCourseStats` | Aggregate SQL from study_sessions + user_progress |
| `getGlobalStats` | Aggregate SQL across all courses for user |

### User Cards / Sync / Gemini (Phase 3)

| RPC Endpoint | Supabase Replace |
|---|---|
| `getUserCards` | `SELECT * FROM user_cards WHERE course_id=$1 AND user_id=$2` |
| `addUserCard` | `INSERT INTO user_cards` |
| `deleteUserCard` | `DELETE FROM user_cards` |
| `reviewUserCard` | `UPDATE user_cards SET ease, interval, due_date...` |
| `toggleUserCardStar` | `UPDATE user_cards SET starred = NOT starred` |
| `getSyncStatus` | REPLACED BY Supabase realtime |
| `syncStart` | REPLACED BY Supabase realtime |
| `syncSetURL` | REMOVED (git sync obsolete) |
| `clearAllData` | `DELETE FROM <each table> WHERE user_id=$1` |
| `clearLogs` | REMOVED (file logs local only) |
| `geminiHasKey` | Supabase Edge Function (check key exists in vault) |
| `geminiSetKey` | Supabase Edge Function (store in vault) |
| `geminiAsk` | Supabase Edge Function (proxy, no client-side key) |
| `quizStart` | Client-side shuffle. Randomize from quiz data already loaded. |

## Store Backend Inventory

13 Zustand stores. Each needs web backend:

| Store | Current Backend | Web Backend | Phase |
|---|---|---|---|
| `courseStore` | RPC `api.courses.list` | Static JSON import + Supabase for user metadata | 1 |
| `bookmarksStore` | RPC `api.storage.*Bookmark*` | Supabase table `bookmarks` | 2 |
| `highlightsStore` | RPC `api.storage.*Highlight*` | Supabase table `highlights` | 2 |
| `notesStore` | RPC `api.storage.*Note*` | Supabase table `notes` | 2 |
| `completionStore` | RPC `api.storage.*Completed*` | Supabase table `user_progress` | 2 |
| `syncStore` | RPC `api.sync.*` | REMOVED (Supabase sync replaces) | 2 |
| `settingsStore` | localStorage | localStorage (same, cross-device via Supabase prefs table — Phase 4) | 1 |
| `pomodoroStore` | localStorage | localStorage (same) | 1 |
| `lessonUIStore` | None (memory) | None (memory) | 1 |
| `lessonViewStore` | None (memory) | None (memory) | 1 |
| `selectionStore` | None (memory) | None (memory) | 1 |
| `viewStore` | None (memory) | None (memory) | 1 |
| `usercardsStore` | RPC `api.usercards.*` | Supabase table `user_cards` | 2 |

## Content Loading Strategy

Biggest architectural decision. Content (lesson.md, quiz.yaml) currently read from local filesystem by Bun handlers.

### Option A: Static Bundling (Recommended for Phase 1)

```
course-content/  ──build──▶  Vite glob import ──▶  bundled JS
```

- **How**: Vite `import.meta.glob` at build time ingests all markdown
- **Pros**: Zero server cost, instant load, works offline
- **Cons**: Content changes require re-deploy
- **Implementation**:
  - Build script copies `course-content/` into the webapp repo or references via monorepo
  - Vite glob: `const modules = import.meta.glob('./content/**/lesson.md', { query: '?raw', import: 'default' })`
  - Quiz YAML parsed at build or at runtime (yaml parser is small)
  - Course metadata (syllabus.yaml) → static JSON at build

### Option B: Supabase Storage (Phase 4 for dynamic content)

- **How**: Store markdown files in Supabase Storage bucket. Fetch via `supabase.storage.from('content').download()`
- **Pros**: Content updates without deploy. User can create courses.
- **Cons**: Requires network. Caching/offline strategy needed. Higher latency.

### Option C: Hybrid (Recommended long-term)

- Static bundling for core courses (fast, offline)
- Supabase Storage for user-generated or dynamically downloaded content
- Service Worker cache-first for storage content

### Plan

| Phase | Strategy |
|---|---|
| 1 | Option A — static bundling. All content in Vite build |
| 4 | Option C — add Supabase Storage for dynamic content, SW caches both |

## Backend Logic Relocation

Logic currently in `src/bun/` must move client-side or to Supabase Edge Functions:

| File | Logic | New Home | Phase |
|---|---|---|---|
| `courseLoader.ts` | Course file discovery, YAML parsing | Client (static import at build) | 1 |
| `lessonMarkdown.ts` | Frontmatter parsing, section extraction, mermaid extraction | Build step (pre-parse → JSON) + runtime for dynamic | 1 |
| `srs.ts` | SM-2 algorithm | Client lib (pure fn, no deps) | 2 |
| `search.ts` | Full-text search across lessons + notes | Fuse.js client-side (lessons) + SQL (notes) | 3 |
| `stats.ts` | Course/global stats computation | Client aggregate + Supabase pg_function | 2 |
| `storage.ts` | File I/O for ~/.coursereader/data.json | Supabase CRUD | 2 |
| `sync.ts` | Git-based sync | REMOVED. Supabase realtime replaces | 2 |
| `gemini.ts` | Gemini API proxy | Supabase Edge Function | 3 |
| `yaml.ts` | YAML parse/wrap | Client (js-yaml) | 1 |
| `utils.ts` | General utils | Client | 1 |

### SM-2 algorithm (srs.ts)
Pure function. Input: `(card, correct: boolean)` → `{ ease, interval, dueDate, repetitions }`. No deps. Can run client-side. Keep in shared lib.

### Lesson markdown parsing (lessonMarkdown.ts)
Frontmatter extraction, heading-to-section splitting, mermaid isolation. Can run at build time (pre-parse all lessons → JSON manifest) or client-side (rehype plugins already do this). For Phase 1: pre-parse at build, ship JSON sections. For dynamic content: client-side parser in a web worker.

### Gemini proxy
Cannot expose API key client-side. Must go through Supabase Edge Function that:
1. Reads key from Supabase Vault
2. Proxies request to Gemini API
3. Returns response

## Search Strategy

| Scope | Current | Web (Phase 1-2) | Web (Phase 3+) |
|---|---|---|---|
| Lessons | Local file content scan | Fuse.js on preloaded lesson text | Fuse.js + pg_fulltext |
| Notes | RPC storage scan | Fuse.js on IndexedDB notes | pg_fulltext on notes table |
| Highlights | RPC storage scan | Fuse.js on IndexedDB highlights | pg_fulltext on highlights table |

Implementation:
- Phase 1: Build lesson text index at build time. Ship searchable JSON blob.
- Phase 2: Add notes/highlights to IndexedDB on write. Search locally via Fuse.js.
- Phase 3: Add `pg_fulltext` columns to Supabase tables. Use `textSearch` for server-side.

## Testing Strategy

| Test Type | Desktop (Current) | Web (Target) | Notes |
|---|---|---|---|
| Unit | bun:test + happy-dom | Vitest + happy-dom | Replace bun:test with vitest. Same API. |
| Component | @testing-library/react | @testing-library/react | Unchanged. Update imports. |
| Store | bun:test | Vitest + MSW (mock Supabase) | Mock `supabaseClient` |
| E2E | Playwright (Electrobun) | Playwright (web URLs) | Update config, URLs, remove Electrobun IPC |
| Visual | None | Storybook (optional) | Skip for now |
| Supabase integration | None | Vitest + `@supabase/supabase-js` local test DB | Test RLS, CRUD |

File migration:
- `*.test.ts` → keep `.test.ts` (vitest compatible)
- `bun test` → `vitest run`
- Playwright config: `baseURL` changes from Electrobun view URL to `http://localhost:5173`

## Auth / RLS Policies

Every user-data table needs Row-Level Security:

```sql
-- Highlights
ALTER TABLE highlights ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users_own_highlights" ON highlights
  FOR ALL USING (auth.uid() = user_id);

-- Notes
ALTER TABLE notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users_own_notes" ON notes
  FOR ALL USING (auth.uid() = user_id);

-- Bookmarks
ALTER TABLE bookmarks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users_own_bookmarks" ON bookmarks
  FOR ALL USING (auth.uid() = user_id);

-- User progress
ALTER TABLE user_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users_own_progress" ON user_progress
  FOR ALL USING (auth.uid() = user_id);

-- SRS decks
ALTER TABLE srs_decks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users_own_srs" ON srs_decks
  FOR ALL USING (auth.uid() = user_id);

-- SRS cards
ALTER TABLE srs_cards ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users_own_srs_cards" ON srs_cards
  FOR ALL USING (auth.uid() = user_id);

-- Study sessions
ALTER TABLE study_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users_own_sessions" ON study_sessions
  FOR ALL USING (auth.uid() = user_id);

-- User cards
ALTER TABLE user_cards ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users_own_cards" ON user_cards
  FOR ALL USING (auth.uid() = user_id);
```

Content tables (courses, modules, lessons) are public-read, no RLS needed.

## Migration Path

Existing `~/.coursereader/data.json` structure:
```json
{
  "highlights": { "courseId:moduleId": [Highlight] },
  "notes": { "courseId:moduleId": [Note] },
  "bookmarks": { "courseId:moduleId": [Bookmark] },
  "completion": { "courseId:moduleId": boolean },
  "srs": { "courseId": SRSDeck },
  "userCards": { "courseId:moduleId": [UserCard] }
}
```

Migration CLI script:
1. Read `~/.coursereader/data.json`
2. Authenticate via Supabase (MFA or PAT token)
3. Batch insert each section into corresponding Supabase table
4. Map local IDs (file paths) to Supabase UUIDs
5. Report conflicts — skip or overwrite

Build as standalone Node/Bun script, not part of webapp.

## Gemini API Key Handling

Desktop: stored in `~/.coursereader/prefs.json`, read by Bun handler.
Web: Cannot expose key client-side.

Solution: Supabase Edge Function.
- `POST /functions/v1/gemini-set-key` — stores key in Supabase Vault (encrypted)
- `POST /functions/v1/gemini-ask` — reads key from Vault, calls Gemini, returns response
- `GET /functions/v1/gemini-has-key` — returns boolean

No client-side key exposure. All Gemini traffic through Edge Function.

## course-content Integration Pipeline

Current flow:
```
learn.sh create-module → course-content/<topic>/modules/ → lesson.md + quiz.yaml
learn.sh sync           → copies to ~/.coursereader/subjects/
```

Web flow (Phase 1):
```
course-content/ → build-time copy script → src/content/ → Vite glob import
```

Web flow (Phase 4):
```
course-content/ → learn.sh sync-web → Supabase Storage bucket → CDN
```

Can also add Vercel webhook: when `course-content` repo pushes, trigger re-deploy with fresh content.

## Database Schema (Complete)

```sql
-- User progress (completion + SRS metadata)
CREATE TABLE user_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) NOT NULL,
  course_id TEXT NOT NULL,
  module_id TEXT NOT NULL,
  completed BOOLEAN DEFAULT false,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, course_id, module_id)
);

-- Highlights
CREATE TABLE highlights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) NOT NULL,
  course_id TEXT NOT NULL,
  module_id TEXT NOT NULL,
  selected_text TEXT NOT NULL,
  start_offset INTEGER NOT NULL,
  end_offset INTEGER NOT NULL,
  color TEXT DEFAULT 'yellow',
  note TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Notes
CREATE TABLE notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) NOT NULL,
  course_id TEXT NOT NULL,
  module_id TEXT NOT NULL,
  content TEXT NOT NULL,
  highlight_id UUID REFERENCES highlights(id) ON DELETE SET NULL,
  section_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Bookmarks
CREATE TABLE bookmarks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) NOT NULL,
  course_id TEXT NOT NULL,
  module_id TEXT NOT NULL,
  title TEXT NOT NULL,
  section_id TEXT,
  scroll_position REAL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- SRS decks
CREATE TABLE srs_decks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) NOT NULL,
  course_id TEXT NOT NULL,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, course_id)
);

-- SRS cards
CREATE TABLE srs_cards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deck_id UUID REFERENCES srs_decks(id) ON DELETE CASCADE NOT NULL,
  front TEXT NOT NULL,
  back TEXT NOT NULL,
  module_id TEXT,
  ease REAL DEFAULT 2.5,
  interval INTEGER DEFAULT 0,
  repetitions INTEGER DEFAULT 0,
  due_date TIMESTAMPTZ DEFAULT NOW(),
  lapses INTEGER DEFAULT 0,
  stability REAL DEFAULT 0.0,
  difficulty REAL DEFAULT 0.5,
  starred BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Study sessions
CREATE TABLE study_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) NOT NULL,
  course_id TEXT NOT NULL,
  module_id TEXT,
  duration_seconds INTEGER NOT NULL,
  session_type TEXT NOT NULL CHECK (session_type IN ('reading', 'quiz', 'review')),
  score INTEGER,
  total INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- User cards (user-generated flashcards)
CREATE TABLE user_cards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) NOT NULL,
  course_id TEXT NOT NULL,
  module_id TEXT,
  front TEXT NOT NULL,
  back TEXT NOT NULL,
  ease REAL DEFAULT 2.5,
  interval INTEGER DEFAULT 0,
  repetitions INTEGER DEFAULT 0,
  due_date TIMESTAMPTZ DEFAULT NOW(),
  lapses INTEGER DEFAULT 0,
  starred BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

## Implementation Phases (Expanded)

### Phase 1: Static Deployment (MVP)

**Goal**: Deploy course content to Vercel as static PWA. No user data yet.

**Content loading**: Option A (static bundling via Vite glob import).
Build script copies course-content/ into webapp.

**Backend relocation**:
- `yaml.ts` → client lib
- `courseLoader.ts` → build-time JSON generation
- `lessonMarkdown.ts` → build-time pre-parser (outputs JSON sections manifest)
- `utils.ts` → client lib

**Files to create/modify**:
- `vite.config.ts` — Remove Electrobun, add PWA plugin + glob content loader
- `src/content/` — Generated static content JSON (via build script)
- `src/lib/supabase.ts` — Supabase client (no auth yet, public-only)
- `src/lib/offline.ts` — IndexedDB wrapper for SW cache
- `src/api.ts` — Replace RPC with Supabase queries + static content loader
- `src/rpc.ts` — Remove Electrobun RPC, keep as fallback/noop
- `src/stores/courseStore.ts` — Load from static JSON instead of RPC
- `src/stores/settingsStore.ts` — Keep localStorage, unchanged
- `public/manifest.json` — PWA manifest
- `vercel.json` — SPA fallback + cache headers
- `package.json` — Remove electrobun, add @supabase/supabase-js, vite-plugin-pwa

**Steps**:
1. Initialize webapp repo with Vite + React + TS + Tailwind
2. Create content build script (ingest course-content/ → JSON manifest)
3. Wire static content into courseStore
4. Remove Electrobun deps
5. Set up Supabase project (empty, just client lib)
6. Add PWA manifest + service worker (shell cache)
7. Configure Vercel deployment
8. Verify: static content renders, offline shell loads

### Phase 2: Supabase Auth + User Progress + Annotations

**Goal**: OAuth login, store completion, highlights, notes, bookmarks, SRS, study sessions.

**Backend relocation**:
- `storage.ts` → Supabase CRUD
- `srs.ts` → client lib (SM-2 pure fn)
- `stats.ts` → client aggregate + Supabase queries
- `sync.ts` → REMOVED

**Files to create/modify**:
- `src/lib/supabase.ts` — Add auth client + RLS-aware queries
- `src/stores/authStore.ts` — Auth state (session, user, login/logout)
- `src/stores/completionStore.ts` — Supabase backend (replace RPC)
- `src/stores/highlightsStore.ts` — Supabase backend
- `src/stores/notesStore.ts` — Supabase backend
- `src/stores/bookmarksStore.ts` — Supabase backend
- `src/stores/usercardsStore.ts` — Supabase backend
- `src/stores/syncStore.ts` — REMOVE
- `src/components/Auth.tsx` — Login/logout UI
- `src/components/AuthGuard.tsx` — Protect routes that need auth
- `src/lib/srs.ts` — SM-2 algorithm (moved from src/bun/srs.ts)
- `src/lib/sync.ts` — Sync queue (for offline support groundwork)

**Supabase schema**: Full schema as specified above. Apply via migration.

**Steps**:
1. Set up Supabase Auth UI (Google/GitHub OAuth)
2. Create authStore with session persistence
3. Apply database migrations (all tables + RLS)
4. Migrate completionStore to Supabase
5. Migrate highlightsStore to Supabase
6. Migrate notesStore to Supabase
7. Migrate bookmarksStore to Supabase
8. Move SM-2 to client lib
9. Migrate srsStore to Supabase
10. Migrate usercardsStore to Supabase
11. Update settingsStore to sync prefs to Supabase (optional, Phase 3)
12. Verify: login, create highlight, complete module, review card

### Phase 3: Gemini Integration + Migration

**Goal**: AI assistant, migrate existing local data.

**Backend relocation**:
- `gemini.ts` → Supabase Edge Function
- `search.ts` → Fuse.js client-side

**Files to create/modify**:
- `supabase/functions/gemini-set-key/index.ts` — Edge Function
- `supabase/functions/gemini-ask/index.ts` — Edge Function
- `supabase/functions/gemini-has-key/index.ts` — Edge Function
- `src/stores/geminiStore.ts` — Gemini state (or add to existing)
- `src/lib/search.ts` — Fuse.js search index builder
- `scripts/migrate-local-data.ts` — CLI migration tool

**Steps**:
1. Create Supabase Edge Functions for Gemini proxy
2. Update Gemini UI components to use Edge Functions
3. Build client-side search index (Fuse.js)
4. Replace global search with Fuse.js
5. Write migration CLI script
6. Run migration on existing data

### Phase 4: Offline Support + Real-time Sync

**Goal**: Full offline-first with real-time sync across devices.

**Files to create/modify**:
- `src/lib/sync.ts` — Sync queue manager (IndexedDB → Supabase)
- `src/lib/offline.ts` — IndexedDB wrappers for each entity
- `src/lib/supabase.ts` — Add realtime subscriptions
- `src/lib/conflict.ts` — Last-write-wins conflict resolution
- `public/sw.js` — Full service worker (network-first for API, cache-first for content)
- `vite.config.ts` — Add Workbox plugin
- `src/stores/settingsStore.ts` — Supabase sync for cross-device prefs

**Offline strategy**:
1. **Content cache**: Service Worker pre-caches all static content at install
2. **User data**: IndexedDB stores local copy of all user data
3. **Write queue**: Changes go to IndexedDB immediately (optimistic), queued for sync
4. **Sync**: On online event + periodic, flush queue to Supabase
5. **Realtime**: Supabase Realtime pushes changes from other devices
6. **Conflict resolution**: Last-write-wins with server timestamp

**Steps**:
1. Create IndexedDB schema parallel to Supabase tables
2. Implement sync queue manager
3. Update stores to write-through to IndexedDB
4. Add Service Worker with Workbox
5. Add Supabase Realtime subscriptions
6. Test: create note offline → come online → verify sync
7. Test: device A creates highlight → device B receives via Realtime

## Verification (Expanded)

| Test | Phase | How |
|---|---|---|
| Static content renders | 1 | Open deployed URL, see course list |
| Offline shell loads | 1 | Airplane mode, open URL, see cached app |
| OAuth login works | 2 | Google + GitHub OAuth flows |
| Create highlight, reload persists | 2 | Create → refresh → see highlight |
| Complete module, see progress | 2 | Toggle complete → reopen course |
| SRS review cycle | 2 | Review card, check SM-2 advances |
| Gemini Q&A works | 3 | Ask question in lesson context |
| Migrate old data | 3 | Run script, verify all entities in Supabase |
| Offline create note | 4 | Airplane mode → create note → see locally |
| Sync on reconnect | 4 | Come online → note appears in Supabase |
| Cross-device sync | 4 | Device A + B → highlight on A appears on B |

## Key Decisions

1. **Keep Zustand**: Existing stores work, just swap backend
2. **Supabase over localStorage**: Cross-device sync required
3. **PWA for offline**: Service Worker + IndexedDB
4. **OAuth for auth**: Google/GitHub (user preference)
5. **Static content bundling for MVP**: Fastest path to deployment
6. **SM-2 client-side**: Pure function, no server needed
7. **Gemini via Edge Function**: Never expose API key client-side
8. **Last-write-wins for conflicts**: Simple, good enough for solo use

## Tradeoffs

| Approach | Sync | Privacy | Complexity | Cost | Offline |
|---|---|---|---|---|---|
| localStorage only | ❌ | ✅ | Low | Free | ✅ |
| Vercel + Supabase | ✅ | ⚠️ | Medium | Free tier | ❌ |
| Vercel + Supabase + PWA | ✅ | ⚠️ | High | Free tier | ✅ |
