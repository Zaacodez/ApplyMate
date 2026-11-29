# ApplyMate Setup & Production Deployment Guide

## 1. Prerequisites

- Node.js 20+ (verified on Node v24.22.1) & npm 10+
- A [Supabase](https://supabase.com) project (or local Supabase via Docker)
- A [Google AI Studio / Gemini API](https://aistudio.google.com) key
- A [Vercel](https://vercel.com) account for production web hosting

## 2. Local Development Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env.local
# Fill in NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY,
# SUPABASE_SERVICE_ROLE_KEY, GEMINI_API_KEY, and CRON_SECRET

# 3. Apply database migrations (4 files in order)
# Option A: Supabase SQL Editor — run 0001 through 0004 in sequence:
#   supabase/migrations/0001_initial_schema.sql
#   supabase/migrations/0002_rls_policies.sql
#   supabase/migrations/0003_storage_buckets.sql
#   supabase/migrations/0004_auth_triggers.sql
#
# Option B: Supabase CLI
npx supabase db push

# 4. Run development server
npm run dev
```

Visit `http://localhost:3000/en` or `http://localhost:3000/id`.

## 3. Supabase Auth Configuration

1. In Supabase Dashboard → **Authentication → URL Configuration**:
   - **Site URL**: `https://your-domain.vercel.app` (or `http://localhost:3000` for dev)
   - **Redirect URLs**: add `https://your-domain.vercel.app/api/auth/callback` and `http://localhost:3000/api/auth/callback`.
2. Ensure **Email** provider is enabled.

## 4. Vercel Production Deployment

1. Import the repository into Vercel (Framework Preset: **Next.js**).
2. Add Environment Variables in Vercel Project Settings:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (Server-only)
   - `GEMINI_API_KEY` (Server-only — never prefix with `NEXT_PUBLIC_`)
   - `GEMINI_MODEL` (optional, defaults to `gemini-2.5-flash`)
   - `NEXT_PUBLIC_APP_URL` (`https://your-domain.vercel.app`)
   - `CRON_SECRET` (random 32+ byte secret used by Vercel Cron to call `/api/cron/reminders`)
3. `vercel.json` automatically configures hourly cron reminders at `/api/cron/reminders`.
4. Verify `npm run typecheck && npm test && npm run build` passes before promoting to production.
