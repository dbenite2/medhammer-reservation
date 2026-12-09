-- Read-only snapshot of the public schema: columns, constraints, triggers, RLS policies.
-- Run in Supabase → SQL Editor and paste the single JSON result back.
select json_build_object(
  'columns', (
    select json_agg(json_build_object('table', table_name, 'column', column_name, 'type', data_type,
                                      'nullable', is_nullable, 'default', column_default)
                    order by table_name, ordinal_position)
    from information_schema.columns
    where table_schema = 'public'
  ),
  'constraints', (
    select json_agg(json_build_object('table', conrelid::regclass::text, 'name', conname,
                                      'def', pg_get_constraintdef(oid)))
    from pg_constraint
    where connamespace = 'public'::regnamespace
  ),
  'triggers', (
    select json_agg(json_build_object('table', event_object_schema || '.' || event_object_table,
                                      'name', trigger_name, 'timing', action_timing,
                                      'event', event_manipulation, 'action', action_statement))
    from information_schema.triggers
    where event_object_schema in ('public', 'auth')
  ),
  'functions', (
    select json_agg(json_build_object('name', p.proname, 'security_definer', p.prosecdef,
                                      'def', pg_get_functiondef(p.oid)))
    from pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.prokind = 'f'
  ),
  'policies', (
    select json_agg(json_build_object('table', tablename, 'name', policyname, 'cmd', cmd,
                                      'roles', roles, 'using', qual, 'check', with_check))
    from pg_policies
    where schemaname = 'public'
  )
) as schema_snapshot;
