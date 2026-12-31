/*
# Create reviews table

1. Purpose
Recipe ratings and comments from anyone using the app (no sign-in; reviewer is
identified by the app's local profile id in `by`).

2. New Tables
- `reviews`
  - `id` (text, primary key — "recipeId~profileId")
  - `rid` (text, not null) — recipe id the review is about
  - `by` (text) — profile id of the reviewer
  - `stars` (integer, not null, default 0) — 1..5
  - `komen` (text) — comment text ("komen" avoids reserved-word issues)
  - `at` (bigint, not null, default 0) — epoch ms
  - `created_at` (timestamptz)

3. Security
- RLS enabled; SELECT/INSERT/UPDATE/DELETE granted to `anon` + `authenticated`
  with four separate policies (no-sign-in app, reviews are shared publicly).
- Index on `rid` for per-recipe review lookups.
*/

CREATE TABLE IF NOT EXISTS reviews (
  id text PRIMARY KEY,
  rid text NOT NULL,
  by text,
  stars integer NOT NULL DEFAULT 0,
  komen text,
  at bigint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS reviews_rid_idx ON reviews (rid);

ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON reviews TO anon, authenticated;

DROP POLICY IF EXISTS "public_read_reviews" ON reviews;
CREATE POLICY "public_read_reviews" ON reviews FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_insert_reviews" ON reviews;
CREATE POLICY "public_insert_reviews" ON reviews FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "public_update_reviews" ON reviews;
CREATE POLICY "public_update_reviews" ON reviews FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "public_delete_reviews" ON reviews;
CREATE POLICY "public_delete_reviews" ON reviews FOR DELETE
TO anon, authenticated USING (true);