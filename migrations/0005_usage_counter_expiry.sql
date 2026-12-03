-- Allowance windows: usage_counters gains the expiry column the API writes.
ALTER TABLE usage_counters ADD COLUMN expires_at TEXT;
