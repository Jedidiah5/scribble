-- M3: workout tables with RLS

-- ---------------------------------------------------------------------------
-- exercises
-- ---------------------------------------------------------------------------
create table public.exercises (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  muscle_group text,
  equipment text,
  type text not null default 'weight_reps'
    check (type in ('weight_reps', 'bodyweight', 'duration')),
  owner_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index exercises_owner_id_idx on public.exercises (owner_id)
  where deleted_at is null;

create trigger exercises_set_updated_at
before update on public.exercises
for each row
execute function public.set_updated_at();

alter table public.exercises enable row level security;

create policy "exercises_select_shared_or_own"
  on public.exercises
  for select
  to authenticated
  using (
    deleted_at is null
    and (owner_id is null or owner_id = auth.uid())
  );

create policy "exercises_insert_own"
  on public.exercises
  for insert
  to authenticated
  with check (owner_id = auth.uid());

create policy "exercises_update_own"
  on public.exercises
  for update
  to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

create policy "exercises_delete_own"
  on public.exercises
  for delete
  to authenticated
  using (owner_id = auth.uid());

-- ---------------------------------------------------------------------------
-- routines
-- ---------------------------------------------------------------------------
create table public.routines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index routines_user_id_idx on public.routines (user_id)
  where deleted_at is null;

create trigger routines_set_updated_at
before update on public.routines
for each row
execute function public.set_updated_at();

alter table public.routines enable row level security;

create policy "routines_select_own"
  on public.routines
  for select
  to authenticated
  using (user_id = auth.uid() and deleted_at is null);

create policy "routines_insert_own"
  on public.routines
  for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "routines_update_own"
  on public.routines
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "routines_delete_own"
  on public.routines
  for delete
  to authenticated
  using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- routine_exercises
-- ---------------------------------------------------------------------------
create table public.routine_exercises (
  id uuid primary key default gen_random_uuid(),
  routine_id uuid not null references public.routines (id) on delete cascade,
  exercise_id uuid not null references public.exercises (id) on delete restrict,
  position integer not null default 0,
  target_sets integer,
  target_reps integer,
  rest_s integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index routine_exercises_routine_idx
  on public.routine_exercises (routine_id)
  where deleted_at is null;

create trigger routine_exercises_set_updated_at
before update on public.routine_exercises
for each row
execute function public.set_updated_at();

alter table public.routine_exercises enable row level security;

create policy "routine_exercises_select_own_routine"
  on public.routine_exercises
  for select
  to authenticated
  using (
    deleted_at is null
    and exists (
      select 1 from public.routines r
      where r.id = routine_id
        and r.user_id = auth.uid()
        and r.deleted_at is null
    )
  );

create policy "routine_exercises_insert_own_routine"
  on public.routine_exercises
  for insert
  to authenticated
  with check (
    exists (
      select 1 from public.routines r
      where r.id = routine_id
        and r.user_id = auth.uid()
    )
  );

create policy "routine_exercises_update_own_routine"
  on public.routine_exercises
  for update
  to authenticated
  using (
    exists (
      select 1 from public.routines r
      where r.id = routine_id
        and r.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.routines r
      where r.id = routine_id
        and r.user_id = auth.uid()
    )
  );

create policy "routine_exercises_delete_own_routine"
  on public.routine_exercises
  for delete
  to authenticated
  using (
    exists (
      select 1 from public.routines r
      where r.id = routine_id
        and r.user_id = auth.uid()
    )
  );

-- ---------------------------------------------------------------------------
-- workouts
-- ---------------------------------------------------------------------------
create table public.workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  routine_id uuid references public.routines (id) on delete set null,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  notes text,
  est_kcal numeric,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index workouts_user_id_idx on public.workouts (user_id)
  where deleted_at is null;

create trigger workouts_set_updated_at
before update on public.workouts
for each row
execute function public.set_updated_at();

alter table public.workouts enable row level security;

create policy "workouts_select_own"
  on public.workouts
  for select
  to authenticated
  using (user_id = auth.uid() and deleted_at is null);

create policy "workouts_insert_own"
  on public.workouts
  for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "workouts_update_own"
  on public.workouts
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "workouts_delete_own"
  on public.workouts
  for delete
  to authenticated
  using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- workout_sets
-- ---------------------------------------------------------------------------
create table public.workout_sets (
  id uuid primary key default gen_random_uuid(),
  workout_id uuid not null references public.workouts (id) on delete cascade,
  exercise_id uuid not null references public.exercises (id) on delete restrict,
  set_index integer not null default 0,
  weight_kg numeric,
  reps integer,
  rpe numeric,
  is_warmup boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index workout_sets_workout_id_idx
  on public.workout_sets (workout_id)
  where deleted_at is null;

create trigger workout_sets_set_updated_at
before update on public.workout_sets
for each row
execute function public.set_updated_at();

alter table public.workout_sets enable row level security;

create policy "workout_sets_select_own_workout"
  on public.workout_sets
  for select
  to authenticated
  using (
    deleted_at is null
    and exists (
      select 1 from public.workouts w
      where w.id = workout_id
        and w.user_id = auth.uid()
        and w.deleted_at is null
    )
  );

create policy "workout_sets_insert_own_workout"
  on public.workout_sets
  for insert
  to authenticated
  with check (
    exists (
      select 1 from public.workouts w
      where w.id = workout_id
        and w.user_id = auth.uid()
    )
  );

create policy "workout_sets_update_own_workout"
  on public.workout_sets
  for update
  to authenticated
  using (
    exists (
      select 1 from public.workouts w
      where w.id = workout_id
        and w.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.workouts w
      where w.id = workout_id
        and w.user_id = auth.uid()
    )
  );

create policy "workout_sets_delete_own_workout"
  on public.workout_sets
  for delete
  to authenticated
  using (
    exists (
      select 1 from public.workouts w
      where w.id = workout_id
        and w.user_id = auth.uid()
    )
  );
