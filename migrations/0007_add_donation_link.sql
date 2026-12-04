-- T6: every plan gives the family a donation link that pays them directly, no platform cut.
ALTER TABLE memorials ADD COLUMN donation_link TEXT NOT NULL DEFAULT '';
