/*
# Create premium memberships table

1. Purpose
Stores which browser profile has an active ResepiKita Premium subscription.
Rows are written ONLY by server code (Stripe checkout verification and the
Stripe webhook) using the service role; the app itself can only read.

2. New Tables
- `premium`
  - `id` (text, primary key — the app's browser profile id)
  - `aktif` (boolean, not null, default false) — whether Premium is active
    ("aktif" avoids the reserved word ON as a column name)
  - `plan` (text) — 'bulanan' or 'tahunan'
  - `sub` (text) — Stripe subscription id
  - `at` (bigint, not null, default 0) — epoch ms of last update
  - `created_at` (timestamptz)

3. Security
- RLS enabled. Public read (anon + authenticated) so the app can gate Premium
  features; NO write policies or grants for anon/authenticated — only
  `service_role` (edge functions) may write.

4. Notes
- One row per profile; upserts overwrite by primary key.
*/

CREATE TABLE IF NOT EXISTS premium (
  id text PRIMARY KEY,
  aktif boolean NOT NULL DEFAULT false,
  plan text,
  sub text,
  at bigint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE premium ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON premium TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON premium TO service_role;

DROP POLICY IF EXISTS "public_read_premium" ON premium;
CREATE POLICY "public_read_premium" ON premium FOR SELECT
TO anon, authenticated USING (true);