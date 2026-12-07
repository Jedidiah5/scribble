-- M3: body measurements and daily steps with RLS

-- ---------------------------------------------------------------------------
-- body_measurements
-- ---------------------------------------------------------------------------
create table public.body_measurements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null,
  kind text not null
    check (kind in ('weight', 'waist', 'chest', 'arm', 'body_fat')),
  value numeric not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index body_measurements_user_date_idx
  on public.body_measurements (user_id, date)
  where deleted_at is null;

create trigger body_measurements_set_updated_at
before update on public.body_measurements
for each row
execute function public.set_updated_at();

alter table public.body_measurements enable row level security;

create policy "body_measurements_select_own"
  on public.body_measurements
  for select
  to authenticated
  using (user_id = auth.uid() and deleted_at is null);

create policy "body_measurements_insert_own"
  on public.body_measurements
  for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "body_measurements_update_own"
  on public.body_measurements
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "body_measurements_delete_own"
  on public.body_measurements
  for delete
  to authenticated
  using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- daily_steps
-- ---------------------------------------------------------------------------
create table public.daily_steps (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null,
  steps integer not null check (steps >= 0),
  source text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint daily_steps_user_date_unique unique (user_id, date)
);

create trigger daily_steps_set_updated_at
before update on public.daily_steps
for each row
execute function public.set_updated_at();

alter table public.daily_steps enable row level security;

create policy "daily_steps_select_own"
  on public.daily_steps
  for select
  to authenticated
  using (user_id = auth.uid() and deleted_at is null);

create policy "daily_steps_insert_own"
  on public.daily_steps
  for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "daily_steps_update_own"
  on public.daily_steps
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "daily_steps_delete_own"
  on public.daily_steps
  for delete
  to authenticated
  using (user_id = auth.uid());
