-- Admin tools: user management, invitations, bulk bookings.
-- Apply in Supabase → SQL Editor. Safe to re-run.

-- Whether the calling user is an admin. SECURITY DEFINER so RLS on profiles
-- (own row only) doesn't hide the flag from policies and functions that call it.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select p.is_admin from public.profiles p where p.id = auth.uid()),
    false
  );
$$;

-- Security fix: the old policy pinned is_active and event_organizer but not
-- is_admin, so any signed-in user could promote themselves to admin.
drop policy if exists "Users can update own profile safely" on public.profiles;

create policy "Users can update own profile safely"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and is_admin is not distinct from (select p.is_admin from public.profiles p where p.id = auth.uid())
    and is_active is not distinct from (select p.is_active from public.profiles p where p.id = auth.uid())
    and event_organizer is not distinct from (select p.event_organizer from public.profiles p where p.id = auth.uid())
  );

-- Admin-only list of every registered user, joined with auth data the
-- profiles table doesn't hold (name, last sign-in).
drop function if exists public.admin_list_users();

create function public.admin_list_users()
returns table (
  id uuid,
  email text,
  display_name text,
  is_active boolean,
  is_admin boolean,
  event_organizer boolean,
  created_at timestamptz,
  last_sign_in_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Solo los administradores pueden ver los usuarios.' using errcode = '42501';
  end if;

  return query
  select
    p.id,
    coalesce(p.email, u.email)::text,
    nullif(trim(coalesce(
      u.raw_user_meta_data ->> 'preferred_name',
      u.raw_user_meta_data ->> 'full_name',
      u.raw_user_meta_data ->> 'name',
      ''
    )), ''),
    coalesce(p.is_active, true),
    coalesce(p.is_admin, false),
    coalesce(p.event_organizer, false),
    p.created_at,
    u.last_sign_in_at
  from public.profiles p
  left join auth.users u on u.id = p.id
  order by p.created_at;
end;
$$;

revoke execute on function public.admin_list_users() from public, anon;
grant execute on function public.admin_list_users() to authenticated;

-- Admin-only active/inactive toggle. Admins can't deactivate themselves,
-- so the last admin can't lock everyone out.
create or replace function public.admin_set_user_active(target_user_id uuid, active boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Solo los administradores pueden cambiar el estado de un usuario.' using errcode = '42501';
  end if;

  if target_user_id = auth.uid() then
    raise exception 'No puedes cambiar el estado de tu propia cuenta.';
  end if;

  update public.profiles set is_active = active where id = target_user_id;

  if not found then
    raise exception 'Usuario no encontrado.';
  end if;
end;
$$;

revoke execute on function public.admin_set_user_active(uuid, boolean) from public, anon;
grant execute on function public.admin_set_user_active(uuid, boolean) to authenticated;

-- Inactive users can't create reservations. A trigger (like the other booking
-- rules) so the client gets a readable Spanish message instead of an RLS error.
create or replace function public.enforce_active_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Service-role / internal operations.
  if auth.uid() is null then
    return new;
  end if;

  if exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.is_active is false
  ) then
    raise exception 'Tu cuenta está inactiva. Contacta a un administrador para reservar.';
  end if;

  return new;
end;
$$;

drop trigger if exists enforce_active_user on public.reservations;

create trigger enforce_active_user
  before insert on public.reservations
  for each row execute function public.enforce_active_user();

-- Admins (not only event organizers) may hold several reservations at the same
-- start time, which a multi-table event block needs.
create or replace function public.check_overlapping_user_reservations()
returns trigger
language plpgsql
as $$
declare
  can_overlap boolean;
  existing_count integer;
begin
  select coalesce(event_organizer, false) or coalesce(is_admin, false)
  into can_overlap
  from public.profiles
  where id = new.user_id;

  if can_overlap = true then
    return new;
  end if;

  -- Standard users cannot have more than one active booking at the same time.
  select count(*) into existing_count
  from public.reservations
  where user_id = new.user_id
    and reservation_date = new.reservation_date
    and start_time = new.start_time
    and status is distinct from 'cancelled'
    and id is distinct from new.id;

  if existing_count > 0 then
    raise exception 'No puedes reservar varias mesas para la misma franja horaria.';
  end if;

  return new;
end;
$$;
