-- Open sign-up: copy display name onto the profile created at signup.
-- Invites table is kept; this migration is additive only.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  invite_code text := new.raw_user_meta_data ->> 'invite_code';
  display_name text := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), '')
  );
begin
  insert into public.profiles (id, display_name)
  values (new.id, display_name);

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

-- Safety net if the signup trigger did not insert a row.
create policy "profiles_insert_own"
  on public.profiles
  for insert
  to authenticated
  with check (id = (select auth.uid()));
