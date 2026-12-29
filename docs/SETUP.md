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
   - Authorized JavaScript origins: `https://getscribble.fit`, `https://scribble-blue.vercel.app`, and `http://localhost:3000`
   - Authorized redirect URI: `https://fgnuyazksranatzoqvvo.supabase.co/auth/v1/callback` (used only if the Google script fails and the app falls back to the Supabase redirect)
   - Paste Client ID and Client Secret into the Google provider
   - The app signs in with Google Identity Services on its own origin, then calls `signInWithIdToken`. The web client ID is committed in `src/lib/auth/google-identity.ts`. `NEXT_PUBLIC_GOOGLE_CLIENT_ID` can override it, but Vercel does not need that variable.
5. **Apple** enabled, with an Apple Developer Services ID:
   - Domain: `fgnuyazksranatzoqvvo.supabase.co`
   - Return URL: `https://fgnuyazksranatzoqvvo.supabase.co/auth/v1/callback`
   - Paste the Services ID, Team ID, Key ID, and secret into the Apple provider
   - Rotate the Apple secret every 6 months

Until those providers are switched on, the login screen still shows both buttons and explains that sign-in isn't switched on yet.

Existing magic-link users can set a password from **Forgot password**.

## 4. Site URL and redirect URLs

Authentication → URL Configuration:

**Site URL:** production origin, or `http://localhost:3000` while testing.

**Redirect URLs:**

- `http://localhost:3000/auth/callback`
- `http://localhost:3000/auth/callback?next=/reset-password`
- `https://getscribble.fit/auth/callback`
- `https://getscribble.fit/auth/callback?next=/reset-password`
- Vercel preview URLs, including `https://*-*.vercel.app/auth/callback`

Apple, email confirmation, password reset, and the Google fallback all return to `/auth/callback`. The app builds that URL from `window.location.origin`, so production, preview, and localhost each come back to themselves. Google's normal path stays on the app origin and does not redirect through `supabase.co`.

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

**Warning:** this repository is public. GitHub Actions artifacts on a public
repo can be downloaded by any signed-in GitHub user. Never upload a plaintext
`pg_dump`. The workflow encrypts the dump with [age](https://github.com/FiloSottile/age)
before it is stored, and it refuses to run `pg_dump` if the public key secret
is missing.

Add the secrets in this order. Do not add `DATABASE_URL` until the public key
is already stored.

1. Install age 1.4 or later on a trusted machine (the same major version the
   workflow pins). Then generate a post-quantum keypair **offline**:

   ```bash
   age-keygen -o scribble-backup-key.txt
   ```

   `age-keygen` writes the private key to `scribble-backup-key.txt` and prints
   a long public key that starts with `age1pq1`. Copy that public key only.

2. Keep `scribble-backup-key.txt` offline (password manager or encrypted USB).
   Never commit it, never paste it into GitHub, and never add it as a secret.
   Anyone with this file can decrypt every backup.

3. In the GitHub repo → **Settings** → **Secrets and variables** → **Actions**,
   add `BACKUP_AGE_PUBLIC_KEY`. Paste only the public key (`age1pq1…`).

4. Then add `DATABASE_URL`: the self-hosted Postgres connection string, with
   SSL if you terminate TLS.

5. The job runs weekly (Mondays 05:30 UTC). It dumps plain SQL, encrypts it to
   `scribble-YYYYMMDD.sql.age`, deletes the plaintext file in the same step,
   and uploads only the `.age` artifact (7-day retention). You can also run it
   from the Actions tab with **Run workflow**.

6. Decrypt and restore on a trusted machine that has the private key:

   ```bash
   age -d -i scribble-backup-key.txt scribble-YYYYMMDD.sql.age | psql "$DATABASE_URL"
   ```

   Use age 1.3 or later so it can read `age1pq1` keys.
