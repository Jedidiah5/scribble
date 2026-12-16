# Scribble setup (Supabase + Auth)

Manual steps to get magic-link auth and invites working on Vercel preview/production.

## 1. Create a Supabase project

1. Create a free project at [supabase.com](https://supabase.com).
2. Copy **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
3. Copy **anon public** key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Copy **service_role** key → `SUPABASE_SERVICE_ROLE_KEY` (server only; never expose to the browser)

Put these in `.env.local` locally and in the Vercel project env (Preview + Production).

## 2. Run the migration

Apply `supabase/migrations/20261207190000_profiles_invites.sql` to the project:

- Supabase Dashboard → **SQL** → paste and run, or
- `supabase db push` if you use the Supabase CLI linked to this project

This creates `profiles`, `invites`, RLS, and the signup trigger that inserts a profile (and marks an invite used when `invite_code` is in user metadata).

## 3. Disable open sign-ups

Auth must be invite-only:

1. Supabase Dashboard → **Authentication** → **Providers** → **Email**
2. Turn **off** “Enable sign ups” (or equivalent “Allow new users to sign up”)
3. Keep email magic links / OTP enabled

Existing users still get magic links from `/login` (`shouldCreateUser: false`).  
New users only join via `/invite/[code]`, which uses the service role `inviteUserByEmail`.

## 4. Configure Resend as custom SMTP

Scribble does not send mail from app code. Point Supabase Auth at Resend:

1. Create a free [Resend](https://resend.com) account and API key
2. Verify a sending domain (or use Resend’s onboarding domain for tests)
3. Supabase Dashboard → **Project Settings** → **Authentication** → **SMTP Settings**
4. Enable custom SMTP:

| Field | Value |
| --- | --- |
| Host | `smtp.resend.com` |
| Port | `465` (SSL) or `587` |
| Username | `resend` |
| Password | your Resend API key |
| Sender email | an address on your verified domain |
| Sender name | `Scribble` |

Send a test magic link from `/login` after you have a user.

## 5. Site URL and redirect URLs

Supabase Dashboard → **Authentication** → **URL Configuration**:

**Site URL**

- Production: `https://<your-production-domain>`
- While testing locally: `http://localhost:3000` is fine as Site URL temporarily

**Redirect URLs** (add all that apply)

- `http://localhost:3000/auth/callback`
- `https://<production-domain>/auth/callback`
- `https://*-<team>.vercel.app/auth/callback` (Vercel preview wildcard, if available on your plan)
- Or each preview URL you use: `https://scribble-git-dev-….vercel.app/auth/callback`

The app always redirects magic links to `/auth/callback`, which exchanges the code for a session and sends the user to `/today`.

## 6. Create your first admin + invites

1. Temporarily enable sign-ups **or** insert a user via Dashboard → Authentication → Users → Add user
2. After the profile row exists, set admin:

```sql
update public.profiles
set is_admin = true
where id = '<your-auth-user-uuid>';
```

3. Create invite codes:

```bash
npm run create-invite
# or
npx tsx --env-file=.env.local scripts/create-invite.ts --code friend-01 --days 14 --created-by <your-uuid>
```

Share `https://<host>/invite/<code>`.

## 7. Vercel checklist

- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_OFF_CONTACT`, `USDA_API_KEY`, `CRON_SECRET`
- Production branch: `main`
- Preview branch: `dev`
- Confirm a friend can open an invite link on the preview deploy and a random email cannot sign up at `/login`

## 8. Daily cron

`vercel.json` schedules `GET /api/cron/daily` at 05:00 UTC. Vercel sends
`Authorization: Bearer <CRON_SECRET>`. Set the same `CRON_SECRET` in Vercel
(Production + Preview). The route keep-alives Supabase and upserts
`daily_metrics` for the UTC day (active users, food logs, workouts — totals only).

## 9. Weekly Postgres backup (GitHub Actions)

Workflow: `.github/workflows/weekly-db-backup.yml`.

1. In the GitHub repo → **Settings** → **Secrets** → add `DATABASE_URL`
   (Supabase → Project Settings → Database → connection string; use the
   direct or session pooler URI with SSL).
2. The job runs `pg_dump` weekly and uploads a `.dump` artifact (30-day retention).
3. You can also run it manually from the Actions tab.
