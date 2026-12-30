-- Admin dashboard totals computed from live tables.
-- Keep admin_daily_metrics_totals() unchanged so the currently deployed app
-- continues to work after this migration is applied.

create or replace function public.admin_live_totals()
returns table (
  total_signups bigint,
  signups_today bigint,
  active_users_today bigint,
  active_users_7d bigint,
  total_food_logs bigint,
  food_logs_today bigint,
  total_workouts bigint,
  workouts_today bigint
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  today_utc date := (timezone('utc', now()))::date;
  day_start timestamptz := (today_utc::timestamp at time zone 'utc');
  day_end timestamptz := ((today_utc + 1)::timestamp at time zone 'utc');
  week_start date := today_utc - 6;
  week_start_ts timestamptz := (week_start::timestamp at time zone 'utc');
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
  select
    (
      select count(*)::bigint
      from public.profiles p
      where p.deleted_at is null
    ) as total_signups,
    (
      select count(*)::bigint
      from public.profiles p
      where p.deleted_at is null
        and (p.created_at at time zone 'utc')::date = today_utc
    ) as signups_today,
    (
      select count(*)::bigint
      from (
        select fl.user_id
        from public.food_logs fl
        where fl.deleted_at is null
          and fl.date = today_utc
        union
        select w.user_id
        from public.workouts w
        where w.deleted_at is null
          and w.started_at >= day_start
          and w.started_at < day_end
      ) active_today
    ) as active_users_today,
    (
      select count(*)::bigint
      from (
        select fl.user_id
        from public.food_logs fl
        where fl.deleted_at is null
          and fl.date >= week_start
          and fl.date <= today_utc
        union
        select w.user_id
        from public.workouts w
        where w.deleted_at is null
          and w.started_at >= week_start_ts
          and w.started_at < day_end
      ) active_week
    ) as active_users_7d,
    (
      select count(*)::bigint
      from public.food_logs fl
      where fl.deleted_at is null
    ) as total_food_logs,
    (
      select count(*)::bigint
      from public.food_logs fl
      where fl.deleted_at is null
        and fl.date = today_utc
    ) as food_logs_today,
    (
      select count(*)::bigint
      from public.workouts w
      where w.deleted_at is null
    ) as total_workouts,
    (
      select count(*)::bigint
      from public.workouts w
      where w.deleted_at is null
        and w.started_at >= day_start
        and w.started_at < day_end
    ) as workouts_today;
end;
$$;

revoke all on function public.admin_live_totals() from public;
revoke all on function public.admin_live_totals() from anon;
grant execute on function public.admin_live_totals() to authenticated;
