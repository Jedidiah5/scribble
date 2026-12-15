-- M6: trigram-ranked food search (RLS still applies via security invoker)

create or replace function public.search_foods(q text, lim integer default 25)
returns setof public.foods
language sql
stable
security invoker
set search_path = public
as $$
  select f.*
  from public.foods f
  where f.deleted_at is null
    and length(trim(q)) >= 2
    and (
      f.name ilike '%' || trim(q) || '%'
      or public.foods_aliases_text(f.aliases) ilike '%' || trim(q) || '%'
      or f.name % trim(q)
      or public.foods_aliases_text(f.aliases) % trim(q)
    )
  order by
    greatest(
      similarity(lower(f.name), lower(trim(q))),
      similarity(lower(public.foods_aliases_text(f.aliases)), lower(trim(q)))
    ) desc,
    f.name asc
  limit greatest(1, least(coalesce(lim, 25), 50));
$$;

revoke all on function public.search_foods(text, integer) from public;
grant execute on function public.search_foods(text, integer) to authenticated;
