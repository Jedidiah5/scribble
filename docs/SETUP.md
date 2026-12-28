# Scribble setup (self-hosted Supabase + Auth)

Scribble can run in **Local Mode** with no backend. When Jedidiah's self-hosted Supabase is ready, drop in the URL and anon key and real accounts work.

## 0. Local Mode (no server yet)

If `NEXT_PUBLIC_SUPABASE_URL` or `NEXT_PUBLIC_SUPABASE_ANON_KEY` is missing, or the server is unreachable, open `/login` and tap **Continue on this device (no account needed yet)**. Data stays in this browser. Middleware checks the local session cookie first, then probes Supabase with a short timeout so a dead URL cannot hang the page.

## 1. Point the app at self-hosted Supabase

1. Run open-source Supabase (GoTrue, Postgres, Kong) on the Oracle host.
2. Copy **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
3. Copy **anon public** key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Copy **service_role** key → `SUPABASE_SERVICE_ROLE_KEY` (server only)

Put these in `.env.local` locally and in the Vercel project env (Preview + Production).

## 2. Run the migrations

Apply every file in `supabase/migrations/` in filename order, including `20261228120000_open_signup_profiles.sql`.

Do **not** drop the `invites` table. Old invite links now redirect to `/login?mode=signup`.

## 3. Auth providers (Dashboard)

Authentication → Providers:

1. **Email** enabled
2. **Allow new users to sign up** enabled (open sign-up)
3. Confirm email: either setting works. If confirmations are on, the app shows a check-your-email message.
4. **Google** enabled, with a Google Cloud OAuth client:
   - Authorized JavaScript origins: your site URL(s)
   - Authorized redirect URI: `https://<supabase-host>/auth/v1/callback`
   - Paste Client ID and Client Secret into the Google provider

Existing magic-link users can set a password from **Forgot password**.

## 4. Site URL and redirect URLs

Authentication → URL Configuration:

**Site URL:** production origin, or `http://localhost:3000` while testing.

**Redirect URLs:**

- `http://localhost:3000/auth/callback`
- `http://localhost:3000/auth/callback?next=/reset-password`
- `https://<production-domain>/auth/callback`
- `https://<production-domain>/auth/callback?next=/reset-password`
- Vercel preview URLs you actually use

Google, email confirmation, and password reset all return to `/auth/callback`.

## 5. Optional Resend SMTP

Scribble does not send mail from app code. Point Supabase Auth at Resend if you want branded confirm / reset mail:

| Field | Value |
| --- | --- |
| Host | `smtp.resend.com` |
| Port | `465` (SSL) or `587` |
| Username | `resend` |
| Password | your Resend API key |
| Sender email | an address on your verified domain |
| Sender name | `Scribble` |

## 6. First admin

After the first user signs up and a profile row exists:

```sql
update public.profiles
set is_admin = true
where id = '<your-auth-user-uuid>';
```

## 7. Vercel checklist

- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_OFF_CONTACT`, `USDA_API_KEY`, `CRON_SECRET`
- Production branch: `main`
- Preview branch: `dev`
- Confirm a new email can create an account at `/login?mode=signup` once Supabase is connected

## 8. Daily cron

`vercel.json` schedules `GET /api/cron/daily` at 05:00 UTC. Vercel sends
`Authorization: Bearer <CRON_SECRET>`. Set the same `CRON_SECRET` in Vercel
(Production + Preview). The route keep-alives Supabase and upserts
`daily_metrics` for the UTC day (active users, food logs, workouts — totals only).

## 9. Weekly Postgres backup (GitHub Actions)

Workflow: `.github/workflows/weekly-db-backup.yml`.

1. In the GitHub repo → **Settings** → **Secrets** → add `DATABASE_URL`
   (self-hosted Postgres connection string with SSL if you terminate TLS).
2. The job runs `pg_dump` weekly and uploads a `.dump` artifact (30-day retention).
3. You can also run it manually from the Actions tab.
