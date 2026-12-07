-- M3: food tables with RLS

-- ---------------------------------------------------------------------------
-- foods
-- ---------------------------------------------------------------------------
create table public.foods (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  brand text,
  barcode text,
  aliases text[] not null default '{}',
  region text not null default 'OTHER'
    check (region in ('NG', 'UK', 'US', 'OTHER')),
  source text not null
    check (source in ('wafct', 'cofid', 'off', 'usda', 'user', 'recipe')),
  source_ref text,
  kcal_per_100g numeric not null default 0,
  protein_per_100g numeric not null default 0,
  carbs_per_100g numeric not null default 0,
  fat_per_100g numeric not null default 0,
  fibre_per_100g numeric not null default 0,
  confidence text not null default 'estimate'
    check (confidence in ('lab', 'recipe', 'label', 'estimate')),
  owner_id uuid references auth.users (id) on delete set null,
  is_recipe boolean not null default false,
  cooked_yield_g numeric,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint foods_barcode_unique unique (barcode)
);

create index foods_owner_id_idx on public.foods (owner_id) where deleted_at is null;
create index foods_name_idx on public.foods (name) where deleted_at is null;

create trigger foods_set_updated_at
before update on public.foods
for each row
execute function public.set_updated_at();

alter table public.foods enable row level security;

create policy "foods_select_shared_or_own"
  on public.foods
  for select
  to authenticated
  using (
    deleted_at is null
    and (owner_id is null or owner_id = auth.uid())
  );

create policy "foods_insert_own"
  on public.foods
  for insert
  to authenticated
  with check (owner_id = auth.uid());

create policy "foods_update_own"
  on public.foods
  for update
  to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

create policy "foods_delete_own"
  on public.foods
  for delete
  to authenticated
  using (owner_id = auth.uid());

-- ---------------------------------------------------------------------------
-- food_portions
-- ---------------------------------------------------------------------------
create table public.food_portions (
  id uuid primary key default gen_random_uuid(),
  food_id uuid not null references public.foods (id) on delete cascade,
  owner_id uuid references auth.users (id) on delete cascade,
  unit_name text not null,
  grams numeric not null check (grams > 0),
  calibrated boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index food_portions_food_id_idx on public.food_portions (food_id)
  where deleted_at is null;

create trigger food_portions_set_updated_at
before update on public.food_portions
for each row
execute function public.set_updated_at();

alter table public.food_portions enable row level security;

create policy "food_portions_select_shared_or_own"
  on public.food_portions
  for select
  to authenticated
  using (
    deleted_at is null
    and (owner_id is null or owner_id = auth.uid())
  );

create policy "food_portions_insert_own"
  on public.food_portions
  for insert
  to authenticated
  with check (owner_id = auth.uid());

create policy "food_portions_update_own"
  on public.food_portions
  for update
  to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

create policy "food_portions_delete_own"
  on public.food_portions
  for delete
  to authenticated
  using (owner_id = auth.uid());

-- ---------------------------------------------------------------------------
-- recipe_ingredients
-- ---------------------------------------------------------------------------
create table public.recipe_ingredients (
  id uuid primary key default gen_random_uuid(),
  recipe_food_id uuid not null references public.foods (id) on delete cascade,
  ingredient_food_id uuid not null references public.foods (id) on delete restrict,
  grams numeric not null check (grams > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index recipe_ingredients_recipe_idx
  on public.recipe_ingredients (recipe_food_id)
  where deleted_at is null;

create trigger recipe_ingredients_set_updated_at
before update on public.recipe_ingredients
for each row
execute function public.set_updated_at();

alter table public.recipe_ingredients enable row level security;

create policy "recipe_ingredients_select_visible_recipe"
  on public.recipe_ingredients
  for select
  to authenticated
  using (
    deleted_at is null
    and exists (
      select 1
      from public.foods f
      where f.id = recipe_food_id
        and f.deleted_at is null
        and (f.owner_id is null or f.owner_id = auth.uid())
    )
  );

create policy "recipe_ingredients_insert_own_recipe"
  on public.recipe_ingredients
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.foods f
      where f.id = recipe_food_id
        and f.owner_id = auth.uid()
        and f.is_recipe = true
    )
  );

create policy "recipe_ingredients_update_own_recipe"
  on public.recipe_ingredients
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.foods f
      where f.id = recipe_food_id
        and f.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.foods f
      where f.id = recipe_food_id
        and f.owner_id = auth.uid()
    )
  );

create policy "recipe_ingredients_delete_own_recipe"
  on public.recipe_ingredients
  for delete
  to authenticated
  using (
    exists (
      select 1
      from public.foods f
      where f.id = recipe_food_id
        and f.owner_id = auth.uid()
    )
  );

-- ---------------------------------------------------------------------------
-- favourites
-- ---------------------------------------------------------------------------
create table public.favourites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  food_id uuid not null references public.foods (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint favourites_user_food_unique unique (user_id, food_id)
);

create trigger favourites_set_updated_at
before update on public.favourites
for each row
execute function public.set_updated_at();

alter table public.favourites enable row level security;

create policy "favourites_select_own"
  on public.favourites
  for select
  to authenticated
  using (user_id = auth.uid() and deleted_at is null);

create policy "favourites_insert_own"
  on public.favourites
  for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "favourites_update_own"
  on public.favourites
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "favourites_delete_own"
  on public.favourites
  for delete
  to authenticated
  using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- food_logs
-- ---------------------------------------------------------------------------
create table public.food_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null,
  meal text not null check (meal in ('breakfast', 'lunch', 'dinner', 'snack')),
  food_id uuid references public.foods (id) on delete set null,
  grams numeric not null check (grams > 0),
  portion_label text,
  kcal numeric not null default 0,
  protein numeric not null default 0,
  carbs numeric not null default 0,
  fat numeric not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index food_logs_user_date_idx
  on public.food_logs (user_id, date)
  where deleted_at is null;

create trigger food_logs_set_updated_at
before update on public.food_logs
for each row
execute function public.set_updated_at();

alter table public.food_logs enable row level security;

create policy "food_logs_select_own"
  on public.food_logs
  for select
  to authenticated
  using (user_id = auth.uid() and deleted_at is null);

create policy "food_logs_insert_own"
  on public.food_logs
  for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "food_logs_update_own"
  on public.food_logs
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "food_logs_delete_own"
  on public.food_logs
  for delete
  to authenticated
  using (user_id = auth.uid());
