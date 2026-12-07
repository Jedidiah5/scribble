-- M2: profiles + invites with RLS and signup trigger

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- updated_at helper
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  sex text check (sex is null or sex in ('male', 'female')),
  birth_date date,
  height_cm numeric,
  units text not null default 'metric' check (units in ('metric', 'imperial')),
  activity_level text,
  goal text check (goal is null or goal in ('lose', 'maintain', 'build', 'recomp')),
  goal_weight_kg numeric,
  pace_kg_week numeric,
  training_days integer,
  experience text,
  use_for text check (use_for is null or use_for in ('food', 'gym', 'both')),
  target_mode text not null default 'fixed' check (target_mode in ('fixed', 'dynamic')),
  eat_back_pct numeric not null default 50,
  kcal_target numeric,
  protein_g numeric,
  carbs_g numeric,
  fat_g numeric,
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create trigger profiles_set_updated_at
before update on public.profiles
for each row
execute function public.set_updated_at();

alter table public.profiles enable row level security;

create policy "profiles_select_own"
  on public.profiles
  for select
  to authenticated
  using (id = auth.uid() and deleted_at is null);

create policy "profiles_update_own"
  on public.profiles
  for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- No insert/delete from clients — signup trigger inserts; soft-delete via update.

-- ---------------------------------------------------------------------------
-- invites
-- ---------------------------------------------------------------------------
create table public.invites (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  created_by uuid references auth.users (id) on delete set null,
  used_by uuid references auth.users (id) on delete set null,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index invites_code_idx on public.invites (code) where deleted_at is null;

create trigger invites_set_updated_at
before update on public.invites
for each row
execute function public.set_updated_at();

alter table public.invites enable row level security;

-- Creators (admins) can read invites they made. Validation for anonymous
-- invite redemption goes through the service role in server actions.
create policy "invites_select_own"
  on public.invites
  for select
  to authenticated
  using (created_by = auth.uid() and deleted_at is null);

create policy "invites_insert_admin"
  on public.invites
  for insert
  to authenticated
  with check (
    created_by = auth.uid()
    and exists (
      select 1
      from public.profiles p
      where p.id = auth.uid()
        and p.is_admin = true
        and p.deleted_at is null
    )
  );

-- ---------------------------------------------------------------------------
-- Signup: create profile + consume invite from user metadata
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  invite_code text := new.raw_user_meta_data ->> 'invite_code';
begin
  insert into public.profiles (id)
  values (new.id);

  if invite_code is not null and length(trim(invite_code)) > 0 then
    update public.invites
    set used_by = new.id,
        updated_at = now()
    where code = invite_code
      and used_by is null
      and deleted_at is null
      and (expires_at is null or expires_at > now());
  end if;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();
