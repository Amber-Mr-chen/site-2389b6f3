-- The example page /m/margaret-ellis/ that /examples/ opens: a fictional
-- memorial built with the free tier, so a visitor can see a finished page.
INSERT INTO memorials (id, slug, name, birth_date, death_date, story, service, privacy, password_hash, manage_token_hash, owner_email, created_at, updated_at)
VALUES (
  'mem_seed_margaret', 'margaret-ellis', 'Margaret Anne Ellis',
  '2 April 1941', '30 November 2024',
  'Margaret grew up in Harrogate, the middle of five children, and taught primary school in the same classroom for thirty-one years. Former pupils remember the recorder club, the guaranteed match on her desk, and the way she learned every name before the first morning ended. She kept the village choir together for three decades and sang alto until the last winter. She is survived by her husband Alan, her children Ruth and Tom, and four grandchildren who all learned to bake with her.',
  'A service of thanksgiving was held on Friday 13 December at St Cuthbert''s, Harrogate, followed by burial in the churchyard. Donations in Margaret''s name went to the village library.',
  'public', NULL, 'd0220a3ebf296a2d0e1dadbe2e62271f8396c4a1afc4402bff5053049ba26c37', NULL, '2026-12-01T09:00:00.000Z', '2026-12-01T09:00:00.000Z'
);

INSERT INTO candles (id, memorial_slug, person, message, created_at) VALUES
  ('cnd_seed_1', 'margaret-ellis', 'Ruth', 'For Mum, with all our love.', '2026-12-01T10:00:00.000Z'),
  ('cnd_seed_2', 'margaret-ellis', 'Tom', 'Every choir practice, every cake sale - thank you for everything.', '2026-12-01T11:30:00.000Z'),
  ('cnd_seed_3', 'margaret-ellis', 'Class 4B, 1998', 'You taught us to sing. We still do.', '2026-12-02T08:15:00.000Z');

INSERT INTO guestbook_messages (id, memorial_slug, visitor_name, condolence, status, approved_at, created_at) VALUES
  ('gb_seed_1', 'margaret-ellis', 'Cousin Ruth', 'You taught me to fish and to sing. The summers at the beck will stay with me always.', 'approved', '2026-12-01T12:00:00.000Z', '2026-12-01T11:00:00.000Z'),
  ('gb_seed_2', 'margaret-ellis', 'Alan', 'Sixty years, and I would choose every one of them again.', 'approved', '2026-12-01T15:00:00.000Z', '2026-12-01T14:30:00.000Z');
