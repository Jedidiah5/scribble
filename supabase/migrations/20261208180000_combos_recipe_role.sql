-- M7: combo meals + recipe ingredient roles (oil/base/other)

alter table public.recipe_ingredients
  add column if not exists role text
    check (role is null or role in ('oil', 'base', 'other'));

-- Backfill oil role for known oil ingredients on shared recipes
update public.recipe_ingredients ri
set role = 'oil'
from public.foods ingredient
where ri.ingredient_food_id = ingredient.id
  and ri.deleted_at is null
  and ri.role is null
  and (
    ingredient.source_ref in ('11_003', '11_004')
    or (
      ingredient.fat_per_100g >= 99
      and ingredient.kcal_per_100g >= 880
    )
  );

-- ---------------------------------------------------------------------------
-- food_combos (user meal templates that expand into multiple log lines)
-- ---------------------------------------------------------------------------
create table public.food_combos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index food_combos_user_idx
  on public.food_combos (user_id)
  where deleted_at is null;

create trigger food_combos_set_updated_at
before update on public.food_combos
for each row
execute function public.set_updated_at();

alter table public.food_combos enable row level security;

create policy "food_combos_select_own"
  on public.food_combos
  for select
  to authenticated
  using (user_id = auth.uid() and deleted_at is null);

create policy "food_combos_insert_own"
  on public.food_combos
  for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "food_combos_update_own"
  on public.food_combos
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "food_combos_delete_own"
  on public.food_combos
  for delete
  to authenticated
  using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- food_combo_items
-- ---------------------------------------------------------------------------
create table public.food_combo_items (
  id uuid primary key default gen_random_uuid(),
  combo_id uuid not null references public.food_combos (id) on delete cascade,
  food_id uuid not null references public.foods (id) on delete restrict,
  grams numeric not null check (grams > 0),
  portion_label text,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index food_combo_items_combo_idx
  on public.food_combo_items (combo_id)
  where deleted_at is null;

create trigger food_combo_items_set_updated_at
before update on public.food_combo_items
for each row
execute function public.set_updated_at();

alter table public.food_combo_items enable row level security;

create policy "food_combo_items_select_own"
  on public.food_combo_items
  for select
  to authenticated
  using (
    deleted_at is null
    and exists (
      select 1
      from public.food_combos c
      where c.id = combo_id
        and c.user_id = auth.uid()
        and c.deleted_at is null
    )
  );

create policy "food_combo_items_insert_own"
  on public.food_combo_items
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.food_combos c
      where c.id = combo_id
        and c.user_id = auth.uid()
    )
  );

create policy "food_combo_items_update_own"
  on public.food_combo_items
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.food_combos c
      where c.id = combo_id
        and c.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.food_combos c
      where c.id = combo_id
        and c.user_id = auth.uid()
    )
  );

create policy "food_combo_items_delete_own"
  on public.food_combo_items
  for delete
  to authenticated
  using (
    exists (
      select 1
      from public.food_combos c
      where c.id = combo_id
        and c.user_id = auth.uid()
    )
  );
