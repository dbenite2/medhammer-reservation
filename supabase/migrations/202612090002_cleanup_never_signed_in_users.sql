-- One-off cleanup of users who never signed in. Run supabase/cleanup_preview.sql first.
--
-- Deletes, for non-admin users with no reservations:
--   * profiles with no auth account (orphans, usually duplicate emails), and
--   * users who never signed in and were invited/created more than 7 days ago
--     (both the profile and the auth account, so the email can be re-invited cleanly).
-- Every deleted row is copied to public.profiles_cleanup_backup first.
-- Safe to re-run: later runs only pick up invites that have since aged past 7 days.

create table if not exists public.profiles_cleanup_backup (
  id uuid not null,
  email text,
  is_active boolean,
  is_admin boolean,
  event_organizer boolean,
  profile_created_at timestamptz,
  had_auth_account boolean not null,
  invited_or_created_at timestamptz,
  deleted_at timestamptz not null default now()
);

-- The backup sits in the API-exposed schema: lock it to the SQL editor / service role.
alter table public.profiles_cleanup_backup enable row level security;
revoke all on public.profiles_cleanup_backup from anon, authenticated;

begin;

create temporary table cleanup_candidates on commit drop as
select
  p.id,
  coalesce(p.email, u.email) as email,
  p.is_active,
  p.is_admin,
  p.event_organizer,
  p.created_at as profile_created_at,
  u.id is not null as had_auth_account,
  coalesce(u.invited_at, u.created_at) as invited_or_created_at
from public.profiles p
left join auth.users u on u.id = p.id
where coalesce(p.is_admin, false) = false
  and not exists (select 1 from public.reservations r where r.user_id = p.id)
  and (
    u.id is null
    or (u.last_sign_in_at is null and coalesce(u.invited_at, u.created_at) < now() - interval '7 days')
  );

insert into public.profiles_cleanup_backup
  (id, email, is_active, is_admin, event_organizer, profile_created_at, had_auth_account, invited_or_created_at)
select id, email, is_active, is_admin, event_organizer, profile_created_at, had_auth_account, invited_or_created_at
from cleanup_candidates;

delete from public.profiles p
using cleanup_candidates c
where p.id = c.id;

delete from auth.users u
using cleanup_candidates c
where u.id = c.id
  and c.had_auth_account;

commit;
