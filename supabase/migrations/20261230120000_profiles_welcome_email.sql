-- Track the one-time welcome email so it is never sent twice.

alter table public.profiles
  add column if not exists welcome_email_sent_at timestamptz;

-- Accounts that already existed before welcome emails should not get a late welcome.
update public.profiles
set welcome_email_sent_at = coalesce(created_at, now())
where welcome_email_sent_at is null;
