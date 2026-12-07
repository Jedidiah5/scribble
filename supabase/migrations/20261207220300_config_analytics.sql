-- M3: friendships, app_config, billing stubs, analytics with RLS

-- ---------------------------------------------------------------------------
-- friendships
-- ---------------------------------------------------------------------------
create table public.friendships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  friend_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'blocked')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint friendships_pair_unique unique (user_id, friend_id),
  constraint friendships_no_self check (user_id <> friend_id)
);

create trigger friendships_set_updated_at
before update on public.friendships
for each row
execute function public.set_updated_at();

alter table public.friendships enable row level security;

create policy "friendships_select_own"
  on public.friendships
  for select
  to authenticated
  using (
    deleted_at is null
    and (user_id = auth.uid() or friend_id = auth.uid())
  );

create policy "friendships_insert_own"
  on public.friendships
  for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "friendships_update_own"
  on public.friendships
  for update
  to authenticated
  using (user_id = auth.uid() or friend_id = auth.uid())
  with check (user_id = auth.uid() or friend_id = auth.uid());

create policy "friendships_delete_own"
  on public.friendships
  for delete
  to authenticated
  using (user_id = auth.uid() or friend_id = auth.uid());

-- ---------------------------------------------------------------------------
-- app_config (singleton-style; service role writes shared config)
-- ---------------------------------------------------------------------------
create table public.app_config (
  id uuid primary key default gen_random_uuid(),
  monetisation_enabled boolean not null default false,
  pro_features jsonb not null default '[]'::jsonb,
  prices jsonb not null default '{}'::jsonb,
  trial_days integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create trigger app_config_set_updated_at
before update on public.app_config
for each row
execute function public.set_updated_at();

alter table public.app_config enable row level security;

create policy "app_config_select_authenticated"
  on public.app_config
  for select
  to authenticated
  using (deleted_at is null);

-- No insert/update/delete for authenticated — service role only.

insert into public.app_config (monetisation_enabled, pro_features, prices, trial_days)
values (false, '[]'::jsonb, '{}'::jsonb, 0);

-- ---------------------------------------------------------------------------
-- subscriptions / entitlements (billing off; schema only)
-- ---------------------------------------------------------------------------
create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'inactive',
  provider text,
  provider_ref text,
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index subscriptions_user_id_idx on public.subscriptions (user_id)
  where deleted_at is null;

create trigger subscriptions_set_updated_at
before update on public.subscriptions
for each row
execute function public.set_updated_at();

alter table public.subscriptions enable row level security;

create policy "subscriptions_select_own"
  on public.subscriptions
  for select
  to authenticated
  using (user_id = auth.uid() and deleted_at is null);

-- Writes via service role only for now.

create table public.entitlements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  feature text not null,
  active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint entitlements_user_feature_unique unique (user_id, feature)
);

create trigger entitlements_set_updated_at
before update on public.entitlements
for each row
execute function public.set_updated_at();

alter table public.entitlements enable row level security;

create policy "entitlements_select_own"
  on public.entitlements
  for select
  to authenticated
  using (user_id = auth.uid() and deleted_at is null);

-- ---------------------------------------------------------------------------
-- events (append-only analytics; users insert own, no cross-user read)
-- ---------------------------------------------------------------------------
create table public.events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  name text not null,
  props jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index events_name_created_idx on public.events (name, created_at desc)
  where deleted_at is null;

create trigger events_set_updated_at
before update on public.events
for each row
execute function public.set_updated_at();

alter table public.events enable row level security;

create policy "events_insert_own"
  on public.events
  for insert
  to authenticated
  with check (user_id = auth.uid());

-- No select for authenticated — admin metrics via security-definer functions only.

-- ---------------------------------------------------------------------------
-- daily_metrics (rollup; service role write, admin totals via functions)
-- ---------------------------------------------------------------------------
create table public.daily_metrics (
  id uuid primary key default gen_random_uuid(),
  date date not null unique,
  active_users integer not null default 0,
  food_logs_count integer not null default 0,
  workouts_count integer not null default 0,
  props jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create trigger daily_metrics_set_updated_at
before update on public.daily_metrics
for each row
execute function public.set_updated_at();

alter table public.daily_metrics enable row level security;

-- No direct policies for authenticated — totals via security-definer RPCs.

create or replace function public.admin_daily_metrics_totals()
returns table (
  day_count bigint,
  total_active_users bigint,
  total_food_logs bigint,
  total_workouts bigint
)
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and p.is_admin = true
      and p.deleted_at is null
  ) then
    raise exception 'not authorized';
  end if;

  return query
  select
    count(*)::bigint,
    coalesce(sum(active_users), 0)::bigint,
    coalesce(sum(food_logs_count), 0)::bigint,
    coalesce(sum(workouts_count), 0)::bigint
  from public.daily_metrics
  where deleted_at is null;
end;
$$;

revoke all on function public.admin_daily_metrics_totals() from public;
grant execute on function public.admin_daily_metrics_totals() to authenticated;
