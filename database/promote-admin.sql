-- =============================================================================
-- Promote a registered account to admin.
-- The API never lets anyone register as admin, so the first admin is made here.
--
-- 1. Register the account normally (POST /api/v1/auth/register)
-- 2. Change the email below to that account's email
-- 3. Run:  npm run db:promote-admin
--    (or paste this file into the Neon SQL editor / VS Code and run it)
-- 4. Log in again: the old token still says "customer"
-- =============================================================================

UPDATE "Users"
SET role = 'admin', "updatedAt" = now()
WHERE email = lower('binh@mail.com');

-- Every admin account: the email above must be in this list.
-- An empty list means no user has that email: register it first.
SELECT email, "fullName", role, "updatedAt" FROM "Users" WHERE role = 'admin';
