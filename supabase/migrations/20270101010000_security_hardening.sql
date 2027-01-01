-- Security hardening. Safe to run more than once.

-- 1. People could edit every column of their own profile, including is_admin.
--    Now they can only write the columns the app lets them change.
revoke insert, update on public.profiles from anon, authenticated;
grant insert (id, display_name) on public.profiles to authenticated;
grant update (
  display_name, sex, birth_date, height_cm, units, activity_level, goal,
  goal_weight_kg, pace_kg_week, training_days, experience, use_for, target_mode,
  eat_back_pct, kcal_target, protein_g, carbs_g, fat_g, updated_at
) on public.profiles to authenticated;

-- 2. Deleting an account set owner_id to null on that person's own foods and
--    exercises. Null means shared, so private entries became visible to everyone.
--    They now go with the account. The links from recipes, combos and workouts are
--    now checked at the end, so one delete can remove a recipe and its ingredients.
alter table public.foods
  drop constraint if exists foods_owner_id_fkey,
  add constraint foods_owner_id_fkey
    foreign key (owner_id) references auth.users (id) on delete cascade;
alter table public.exercises
  drop constraint if exists exercises_owner_id_fkey,
  add constraint exercises_owner_id_fkey
    foreign key (owner_id) references auth.users (id) on delete cascade;
alter table public.recipe_ingredients
  drop constraint if exists recipe_ingredients_ingredient_food_id_fkey,
  add constraint recipe_ingredients_ingredient_food_id_fkey
    foreign key (ingredient_food_id) references public.foods (id)
    deferrable initially deferred;
alter table public.food_combo_items
  drop constraint if exists food_combo_items_food_id_fkey,
  add constraint food_combo_items_food_id_fkey
    foreign key (food_id) references public.foods (id)
    deferrable initially deferred;
alter table public.routine_exercises
  drop constraint if exists routine_exercises_exercise_id_fkey,
  add constraint routine_exercises_exercise_id_fkey
    foreign key (exercise_id) references public.exercises (id)
    deferrable initially deferred;
alter table public.workout_sets
  drop constraint if exists workout_sets_exercise_id_fkey,
  add constraint workout_sets_exercise_id_fkey
    foreign key (exercise_id) references public.exercises (id)
    deferrable initially deferred;

-- 3. One barcode could exist once in the whole table, so a private food could
--    block that product for everyone. Now it is once shared, and once per person.
alter table public.foods drop constraint if exists foods_barcode_unique;
create unique index if not exists foods_shared_barcode_idx
  on public.foods (barcode) where owner_id is null;
create unique index if not exists foods_own_barcode_idx
  on public.foods (owner_id, barcode) where owner_id is not null;

-- 4. Friend requests (not used yet): only the person asked can accept.
drop policy if exists "friendships_insert_own" on public.friendships;
create policy "friendships_insert_own"
  on public.friendships
  for insert
  to authenticated
  with check (user_id = (select auth.uid()) and status = 'pending');
drop policy if exists "friendships_update_own" on public.friendships;
create policy "friendships_update_own"
  on public.friendships
  for update
  to authenticated
  using (friend_id = (select auth.uid()))
  with check (friend_id = (select auth.uid()));
revoke update on public.friendships from anon, authenticated;
grant update (status, updated_at) on public.friendships to authenticated;

-- 5. Nothing in the app reads tables while signed out, so that role gets nothing,
--    now or for tables added later.
revoke all on all tables in schema public from anon;
revoke all on all functions in schema public from anon;
alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke all on functions from anon;

-- 6. Trigger functions are not for calling directly, and use a fixed search path.
alter function public.set_updated_at() set search_path = public;
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.admin_daily_metrics_totals() from public, anon;
