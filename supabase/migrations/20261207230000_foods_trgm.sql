-- M4: trigram search on foods.name and foods.aliases

create extension if not exists pg_trgm;

create index if not exists foods_name_trgm_idx
  on public.foods
  using gin (name gin_trgm_ops)
  where deleted_at is null;

-- array_to_string in an index expression must be wrapped in an IMMUTABLE function
create or replace function public.foods_aliases_text(aliases text[])
returns text
language sql
immutable
parallel safe
as $$
  select coalesce(array_to_string(aliases, ' '), '');
$$;

create index if not exists foods_aliases_trgm_idx
  on public.foods
  using gin (public.foods_aliases_text(aliases) gin_trgm_ops)
  where deleted_at is null;
