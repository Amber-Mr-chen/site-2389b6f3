-- Memorial pages: the core object the builder creates and the /m/{slug}/ page renders.
CREATE TABLE IF NOT EXISTS memorials (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  birth_date TEXT NOT NULL,
  death_date TEXT NOT NULL,
  story TEXT NOT NULL DEFAULT '',
  service TEXT NOT NULL DEFAULT '',
  privacy TEXT NOT NULL DEFAULT 'public',
  password_hash TEXT,
  manage_token_hash TEXT NOT NULL,
  owner_email TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS memorial_photos (
  id TEXT PRIMARY KEY,
  memorial_id TEXT NOT NULL REFERENCES memorials(id) ON DELETE CASCADE,
  r2_key TEXT NOT NULL,
  width INTEGER,
  height INTEGER,
  position INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_photos_memorial ON memorial_photos(memorial_id, position);
