-- Which country and state people are in, for the totals in admin.
-- Safe to run more than once.

alter table public.profiles
  add column if not exists country text,
  add column if not exists region text;

alter table public.profiles
  drop constraint if exists profiles_country_code,
  add constraint profiles_country_code check (country ~ '^[A-Z]{2}$'),
  drop constraint if exists profiles_region_code,
  add constraint profiles_region_code check (region ~ '^[A-Z0-9]{1,3}$');

grant update (country, region) on public.profiles to authenticated;

-- Counts only. Nobody's name or id comes back.
create or replace function public.admin_places()
returns table (country text, region text, people bigint)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.is_admin = true
      and p.deleted_at is null
  ) then
    raise exception 'not authorized';
  end if;

  return query
  select p.country, p.region, count(*)::bigint
  from public.profiles p
  where p.deleted_at is null
  group by p.country, p.region;
end;
$$;

revoke all on function public.admin_places() from public, anon;
grant execute on function public.admin_places() to authenticated;
