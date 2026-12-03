-- Visitor actions on a memorial page: candles on the wall and guestbook
-- messages (family approves before they show). Contract tables/columns.
CREATE TABLE IF NOT EXISTS candles (
  id TEXT PRIMARY KEY,
  memorial_slug TEXT NOT NULL,
  person TEXT NOT NULL,
  message TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_candles_slug ON candles(memorial_slug, created_at);

CREATE TABLE IF NOT EXISTS guestbook_messages (
  id TEXT PRIMARY KEY,
  memorial_slug TEXT NOT NULL,
  visitor_name TEXT NOT NULL,
  condolence TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  approved_at TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_guestbook_slug ON guestbook_messages(memorial_slug, status, created_at);
