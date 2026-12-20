-- margin. first schema
CREATE TABLE IF NOT EXISTS users (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name          text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  email         text NOT NULL,
  password_hash text NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_idx ON users (lower(email));

CREATE TABLE IF NOT EXISTS notes (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title        text NOT NULL DEFAULT 'Untitled' CHECK (char_length(title) <= 200),
  content      jsonb NOT NULL DEFAULT '{"type":"doc","content":[]}'::jsonb,
  content_text text NOT NULL DEFAULT '',
  paper_style  text NOT NULL DEFAULT 'lined' CHECK (paper_style IN ('lined', 'dotted', 'grid', 'blank')),
  shelf        text CHECK (shelf IS NULL OR char_length(shelf) <= 40),
  is_favorite  boolean NOT NULL DEFAULT false,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS notes_user_updated_idx ON notes (user_id, updated_at DESC);
