/*
# Add visibility and owner columns to recipes

1. Modified Tables
- `recipes`
  - `vis` (text, not null, default 'shared') — 'shared' shows the recipe to
    everyone, 'mine' keeps it private to the profile that saved it.
  - `profile_id` (text) — local profile id of the member who saved the recipe.

2. Security
- No policy changes: the table stays readable to `anon` + `authenticated`
  (no-sign-in app); private rows are filtered by the app by `vis`/`profile_id`.
- Adds an index on `vis` for the shared/private split.
*/

ALTER TABLE recipes ADD COLUMN vis text NOT NULL DEFAULT 'shared';
ALTER TABLE recipes ADD COLUMN profile_id text;
CREATE INDEX IF NOT EXISTS recipes_vis_idx ON recipes (vis);