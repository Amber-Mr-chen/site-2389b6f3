-- The order columns the payment flow needs that the table never had: without
-- them markPaid's UPDATE (paid_at, valid_until, checkout_session) and the
-- return route's SELECT by session would fail on the first real completion.
-- funnel keeps the selling-funnel position (offer, variant, moment, ref) the
-- buyer came from, so the purchase event carries the same keys from either
-- completion path (the payment webhook or the /api/pay/return poll).
ALTER TABLE orders ADD COLUMN funnel TEXT;
ALTER TABLE orders ADD COLUMN checkout_session TEXT;
ALTER TABLE orders ADD COLUMN paid_at TEXT;
ALTER TABLE orders ADD COLUMN valid_until TEXT;
