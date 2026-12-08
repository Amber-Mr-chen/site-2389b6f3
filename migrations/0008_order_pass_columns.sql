-- The orders table lacked the columns the Worker's pass logic reads and writes
-- (backend/api.mjs: checkout_session, paid_at on checkout completion; valid_until is
-- the one-time pass's 31-day expiry). Without them every query naming them failed to
-- prepare, so /api/auth/me answered 500 for any signed-in visitor and the header
-- always showed "Sign in" (owner, 2026-12-08: sign-in state never sticks).
ALTER TABLE orders ADD COLUMN checkout_session TEXT;
ALTER TABLE orders ADD COLUMN paid_at TEXT;
ALTER TABLE orders ADD COLUMN valid_until TEXT;
