# Supabase Setup

## Tester Invitations

Invitations require a service-role key, so they run through the `invite-users` Edge Function instead of the browser.

Deploy:

```bash
supabase functions deploy invite-users
```

Only admins may invite: the caller must be signed in and their `public.profiles.is_admin` must be `true`. The function checks this with the service-role client, so no allowlist secret is needed (an old `INVITE_ALLOWED_EMAILS` secret can be removed with `supabase secrets unset INVITE_ALLOWED_EMAILS`). Admins send invitations from the app's `/admin` page, or directly:

```bash
curl -X POST "$SUPABASE_URL/functions/v1/invite-users" \
  -H "Authorization: Bearer $USER_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"emails":["tester@example.com"],"redirectTo":"http://localhost:5173/login"}'
```

The function uses `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`, which Supabase provides to Edge Functions when configured in your project.
