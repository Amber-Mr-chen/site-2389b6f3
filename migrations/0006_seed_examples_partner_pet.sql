-- /examples/ needs one working example page per person type — a parent, a
-- partner and a pet — all served live from the /m/ routes. Margaret Ellis
-- (0004) is the parent; these two complete the directory.
INSERT OR IGNORE INTO memorials (id, slug, name, birth_date, death_date, story, service, privacy, password_hash, manage_token_hash, owner_email, created_at, updated_at) VALUES
  ('mem_seed_peter', 'peter-lawton', 'Peter James Lawton',
  '12 June 1954', '8 September 2025',
  'Peter ran the boatyard on the Ouse for thirty years and could name every hull he ever patched. He met James at a night class in 2003; they kept an allotment together from the following spring, and the leeks Peter grew took a ribbon at the town show four years running. Saturday mornings belonged to the workshop, where anything brought in broken left working, usually with a better hinge than it started with. He is survived by James, his sister Christine, and a workshop of half-finished projects his nephews have promised to finish.',
  'A gathering to remember Peter was held at the boatyard on Saturday 27 September; the yard''s gate was left open all afternoon, exactly as he asked.',
  'public', NULL, '5b1f09c47a3d5e8d2c6b0a9f1e4d7c8a3b6d9e2f5a8c1b4d7e0f3a6c9b2d5e8f1', NULL, '2026-12-02T09:00:00.000Z', '2026-12-02T09:00:00.000Z'),
  ('mem_seed_barney', 'barney', 'Barney',
  'March 2008', 'October 2024',
  'Barney was a golden retriever who greeted the school bus at the end of the drive every afternoon for eleven years, rain or snow, and was once photographed asleep in the lost-property box he had climbed into at the fete. He knew the sound of the lead drawer from three rooms away and could find a dropped chip under any table ever built. His morning walk around the common took forty minutes, whatever the weather, because every bench had to be inspected. He is survived by the Hartley family, one chewed football, and a whole street that still looks for him at four o''clock.',
  'Barney was laid to rest under the walnut tree at the bottom of the garden. The family asks that donations go to the local animal shelter he came from.',
  'public', NULL, '9d3e7a1c4f6b8d0a2c4e6f8a0b2d4f6a8c0e2f4a6b8d0c2e4a6f8b0d2e4a6c8e0', NULL, '2026-12-02T09:30:00.000Z', '2026-12-02T09:30:00.000Z');

INSERT OR IGNORE INTO candles (id, memorial_slug, person, message, created_at) VALUES
  ('cnd_seed_p1', 'peter-lawton', 'James', 'Twenty-two years of Saturday mornings. The workshop light stays on.', '2026-12-02T10:00:00.000Z'),
  ('cnd_seed_p2', 'peter-lawton', 'Christine', 'My big brother, the fixer of everything.', '2026-12-02T12:00:00.000Z'),
  ('cnd_seed_b1', 'barney', 'The Hartley family', 'Best boy on the common. The bus stop is not the same.', '2026-12-02T10:30:00.000Z');
