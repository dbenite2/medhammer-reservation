-- Read-only preview of what 202612090002_cleanup_never_signed_in_users.sql will delete.
-- Run in Supabase → SQL Editor before applying the migration.
select
  p.id,
  coalesce(p.email, u.email) as email,
  case when u.id is null then 'orphan profile (no auth account)' else 'never signed in, invited > 7 days ago' end as reason,
  coalesce(u.invited_at, u.created_at, p.created_at) as invited_or_created_at
from public.profiles p
left join auth.users u on u.id = p.id
where coalesce(p.is_admin, false) = false
  and not exists (select 1 from public.reservations r where r.user_id = p.id)
  and (
    u.id is null
    or (u.last_sign_in_at is null and coalesce(u.invited_at, u.created_at) < now() - interval '7 days')
  )
order by email, invited_or_created_at;
