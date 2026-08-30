-- Web rewrite additions: quiz attempt records, reminder/push scaffolding,
-- updated_at maintenance for delta sync.

-- Text-quote anchoring for highlights (offsets are brittle across re-renders)
ALTER TABLE highlights ADD COLUMN IF NOT EXISTS prefix TEXT NOT NULL DEFAULT '';
ALTER TABLE highlights ADD COLUMN IF NOT EXISTS suffix TEXT NOT NULL DEFAULT '';
ALTER TABLE highlights ADD COLUMN IF NOT EXISTS section_id TEXT;

-- FSRS state on cards + origin kind (quiz | user | static)
ALTER TABLE srs_cards ADD COLUMN IF NOT EXISTS question_id TEXT;
ALTER TABLE srs_cards ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'user';
ALTER TABLE srs_cards ADD COLUMN IF NOT EXISTS state INTEGER NOT NULL DEFAULT 0;
ALTER TABLE srs_cards ADD COLUMN IF NOT EXISTS reps INTEGER NOT NULL DEFAULT 0;
ALTER TABLE srs_cards ADD COLUMN IF NOT EXISTS last_reviewed TIMESTAMPTZ;
ALTER TABLE srs_cards ADD COLUMN IF NOT EXISTS explanation TEXT NOT NULL DEFAULT '';

CREATE OR REPLACE FUNCTION set_updated_at() RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at trigger to all user-data tables (delta-sync watermark)
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'user_progress','highlights','notes','bookmarks','srs_decks','srs_cards',
    'user_cards','user_preferences','study_sessions'
  ] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%s_updated_at ON %I', t, t);
    EXECUTE format(
      'CREATE TRIGGER trg_%s_updated_at BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION set_updated_at()',
      t, t
    );
  END LOOP;
END $$;

-- Quiz attempt records
CREATE TABLE quiz_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) NOT NULL,
  course_id TEXT NOT NULL,
  module_id TEXT NOT NULL,
  quiz_type TEXT NOT NULL CHECK (quiz_type IN ('mcq','cloze','cumulative')),
  quiz_id TEXT,                     -- cumulative quiz id when quiz_type='cumulative'
  score INTEGER NOT NULL DEFAULT 0,
  total INTEGER NOT NULL DEFAULT 0,
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_quiz_attempts_user ON quiz_attempts(user_id, course_id, created_at DESC);
ALTER TABLE quiz_attempts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users_own_quiz_attempts" ON quiz_attempts FOR ALL USING (auth.uid() = user_id);

CREATE TABLE quiz_attempt_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id UUID REFERENCES quiz_attempts(id) ON DELETE CASCADE NOT NULL,
  question_id TEXT NOT NULL,
  correct BOOLEAN NOT NULL,
  selected TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_quiz_attempt_answers ON quiz_attempt_answers(attempt_id);
ALTER TABLE quiz_attempt_answers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users_own_attempt_answers" ON quiz_attempt_answers FOR ALL USING (auth.uid() = user_id);

-- Push scaffolding (phase 2 — web push needs VAPID + scheduled job)
CREATE TABLE push_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) NOT NULL,
  endpoint TEXT NOT NULL UNIQUE,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE push_subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users_own_push_subs" ON push_subscriptions FOR ALL USING (auth.uid() = user_id);

CREATE TABLE reminder_prefs (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id),
  due_reminder BOOLEAN DEFAULT true,
  streak_reminder BOOLEAN DEFAULT true,
  local_time TIME DEFAULT '09:00',
  timezone TEXT DEFAULT 'UTC',
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE reminder_prefs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users_own_reminder_prefs" ON reminder_prefs FOR ALL USING (auth.uid() = user_id);
