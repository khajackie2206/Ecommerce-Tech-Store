-- =============================================================================
-- Drops EVERY table (and all data) of the LOCAL database, including the
-- "Migrations" bookkeeping table, so the next db:migrate starts from zero.
--
-- Run:  npm run db:drop   (or npm run db:reset = drop + migrate + seed)
-- NEVER run this on the production database (Neon).
-- =============================================================================

-- The schema "public" holds all our tables: drop it with everything inside, then
-- create it again empty. Faster and safer than listing every table by hand.
DROP SCHEMA IF EXISTS public CASCADE;
CREATE SCHEMA public;
