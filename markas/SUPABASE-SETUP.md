# Markas Gua V2 — Supabase setup

## 1) Create Supabase project
Create a project at https://supabase.com/dashboard. Keep the database password private.

## 2) Create the database tables
Open SQL Editor in Supabase, paste and run all contents of `supabase-schema.sql`.

## 3) Enable anonymous sign-in
Authentication → Sign In / Providers (or Sign-in methods) → enable **Anonymous sign-ins**.
This lets visitors vote without creating an account. The database enforces one vote per anonymous account per poll.

## 4) Configure Vercel environment variables
Project → Settings → Environment Variables. Add for Production (and Preview if desired):
- `VITE_SUPABASE_URL` = Project URL from Supabase → Project Settings → API
- `VITE_SUPABASE_ANON_KEY` = publishable/anon key from Supabase → Project Settings → API

These two values are public browser configuration. NEVER put the `service_role` key in a `VITE_` variable or in frontend code.

Keep existing Vercel variables (`ADMIN_PASSWORD`, Blob tokens) unchanged.

## 5) Deploy
Commit the updated project to GitHub. Vercel should build the new commit. If it does not, open Deployments and redeploy the newest commit.

## 6) Test voting
Open the site in two separate browsers/devices. Vote from one, then check the other. Counts should refresh through Supabase Realtime; refresh results is also available.

## Important
- This ZIP adds real shared voting through Supabase, not local-only demo voting.
- The first poll is seeded as `game-next-release`. To change the question/options, edit that row in Supabase Table Editor → `community_polls`.
- Anonymous voting prevents repeat votes per anonymous auth identity, but clearing browser storage or using another browser/device can create another anonymous identity. For stronger anti-abuse controls, require verified email/OTP or add CAPTCHA/rate limiting.
- Payment receipts and buyer identities remain on the existing Vercel private-Blob/admin flow. This change does not migrate all payment/member records into Supabase.
- Supabase database backups and point-in-time recovery depend on your Supabase plan; also download the content JSON backup from Admin before major changes.
