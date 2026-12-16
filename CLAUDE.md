# CLAUDE.md

Medhammer Reservation: a table-booking web app for a local tabletop gaming club. Members get an emailed invitation, accept it, choose a display name and password, then reserve game tables on a calendar. The UI is in Spanish.

## Architecture at a glance

- **Frontend (this repo):** React 19, TypeScript (strict), Vite 7 with the React Compiler (babel plugin), MUI 7, `react-big-calendar` with a dayjs localizer, React Router 7. It is a client-rendered SPA deployed to Vercel (`vercel.json` rewrites every route to `index.html`). `public/.htaccess` supports Apache/Hostinger hosting.
- **Backend: Supabase, mostly not in this repo.** Auth, Postgres tables, RLS policies, triggers and most Edge Functions are created and migrated directly in the Supabase dashboard. `supabase/` has only a partial snapshot:
  - `supabase/migrations/202605150001_reservation_owner_and_cancel.sql`: one migration (owner columns and the cancel RLS policy). It is **not** the full schema.
  - `supabase/migrations/202612160001_partner_and_on_behalf.sql`: partners, booking for another member, and the current booking-limit trigger. `202612160002_guest_owner.sql` adds booking for guests and holds the current `create_reservations` and `set_reservation_people`. `202612160003_hide_reservation_emails.sql` limits the readable columns. Each has checks in `supabase/tests/` (run in the SQL Editor; they leave no data behind).
  - `supabase/functions/invite-users/` and `supabase/functions/send-reservation-email/`: the Edge Functions (Deno).
- **Email: Resend**, called from Supabase. Reservation confirmation emails go through the `send-reservation-email` Edge Function (it keeps its own copy of `tableLabels`). Invitation emails are sent by Supabase Auth (`inviteUserByEmail`).

Because the backend lives elsewhere, **you can't verify DB-side behavior from this repo.** When a change depends on the schema, RLS, triggers or an Edge Function, say so. Write the SQL or function code the user needs to apply in Supabase, and don't assume it already exists. `supabase/introspect.sql` prints the live schema as JSON.

## Domain rules

- **Invite-only access.** There is no public sign-up. An admin calls `invite-users` (from the `/admin` page). The caller must be signed in with `public.profiles.is_admin = true`; the function checks that with the service-role key.
- **Invite flow** (`src/lib/supabase.ts`, `src/pages/Login.tsx`, `src/App.tsx`):
  1. The invite link arrives with `?token_hash=…` (or a `#type=invite` hash). `supabase.ts` detects this at module load and sets the `medhammer.invite-link` flag in `sessionStorage`.
  2. While that flag is set, `App` sends `/` and `/reserve` to `/login`.
  3. The user clicks "Accept invitation", which calls `verifyOtp({ token_hash, type: 'invite' })`, then fills in a name and password (`updateUser`, which stores the name in `full_name`/`name`/`preferred_name` metadata).
  4. The flag is cleared and the user goes to `/reserve`.
  - Existing users sign in with email and password (`signInWithPassword`).
- **Password recovery** (`src/pages/ForgotPassword.tsx`, `src/pages/ResetPassword.tsx`, `src/services/auth.ts`). Self-service; there is no admin reset button.
  1. Login links to `/forgot-password`, which calls `resetPasswordForEmail`. It always shows the same "si el correo está registrado…" message so it never reveals which emails exist; only a rate-limit error gets its own message.
  2. The email links to `/reset-password?token_hash=…&type=recovery`. **This needs a dashboard step:** Authentication → Email Templates → *Reset Password* must link to `{{ .SiteURL }}/reset-password?token_hash={{ .TokenHash }}&type=recovery`, and the Site URL must be the production domain.
  3. Like invites, the token is verified only after the user clicks "Continuar" (`verifyOtp({ type: 'recovery' })`), so email scanners can't use up the one-time link. Then the user sets a new password (`updateUser`) and goes to `/reserve`. An invalid or expired link links back to `/forgot-password`.
  - `isInviteLink` (`src/utils/functions.ts`) decides whether a landing URL is an invite. A `token_hash` with `type=recovery` is **not** an invite; one with no `type` still is (older invite emails).
- **Reservation limit:** regular users may hold **at most 3 active (upcoming, not cancelled) reservations**. Admins and event organizers are exempt. The exemption depends on the reservation's **owner**, not on who books. The limit is enforced **in Supabase** (DB/RLS/trigger), not in the frontend. `handleCreateReservation` just shows the server's `error.message`. Keep enforcement server-side. A client-side check is fine as UX, but never as the only guard. A user is an admin when **`public.profiles.is_admin`** (boolean) is `true`. The frontend reads it (with `is_active`) into `CurrentProfile` via `useCurrentProfile`; that is UX only, the admin RPCs and Edge Function check it server-side (`supabase/migrations/202612090001_admin_tools.sql`). `event_organizer` is unrelated to admin status.
- **Reservations** (`public.reservations`): `user_id`, `table_id` → `game_tables`, `reservation_date` (YYYY-MM-DD), `start_time` (HH:mm:ss), `play_time` (hours: 1–5 for regular users; admins and event organizers pick an end time up to 24:00), `status` (`'confirmed'` | `'cancelled'` | null), `created_by_name`, `created_by_email`.
  - Cancelling is a soft delete (`status = 'cancelled'`), allowed only for the owner by RLS policy. Reads filter `status.is.null,status.neq.cancelled`.
  - Admins and event organizers (`profiles.event_organizer`) can book several tables (or all of them) in one action: the `create_reservations` RPC inserts one row per table, all-or-nothing, and one confirmation email is sent for the first row.
  - **Partner:** one optional partner per reservation, either a member (`partner_user_id`) or a guest (`partner_name`, with the email in `reservation_guests`, readable only by the owner and the booker). `reservations` rows are readable by anyone, even signed out, but only the columns granted in `supabase/migrations/202612160003_hide_reservation_emails.sql`. `select('*')` fails, and a new column needs its own `grant select` before the app can read it. Never grant `created_by_email`. A partner can't cancel, and the booking doesn't count toward their limit.
  - **On behalf:** admins and event organizers can book for another member (`user_id` = that member, `booked_by` = the caller) or for a guest from outside the club (`guest_owner_name`; `user_id` stays the caller, who can cancel it). The form limits both to one table and 1–5 h. Only `user_id` can cancel.
  - The reservation card tags guests as "No es miembro del club": `guest_owner_name`, or a `partner_name` without a `partner_user_id`. Guest emails have a `role` (`owner` | `partner`) in `reservation_guests`.
  - The `set_reservation_people` trigger fills in the names and `created_by_email` from the accounts, and stops owners from changing them later. It also rejects inactive owners and partners. The form warns about inactive members and disables confirm (UX only).
  - The owner and the partner each get the confirmation email, once per reservation (`confirmation_sent_at`).
  - Inactive users (`profiles.is_active = false`) can't book; a trigger rejects the insert and the calendar warns before opening the dialog.
  - Bookable hours are 06:00–23:00 (`hourOptionValues`). Past days and past start times are blocked on the client.
- **Tables** (`public.game_tables`, sorted by `table_number`). Display names are hardcoded in `tableLabels` in `src/utils/constants.ts`. `getTableDisplayName` (`src/utils/functions.ts`) tries a 1-based lookup first (`table_number - 1`), then falls back to the direct key. Keep that mapping in mind when renaming or adding tables.

## Code map

```
src/
  App.tsx                      Session bootstrap (Supabase auth subscription), current profile + routes (/login, /forgot-password, /reset-password, /reserve, /admin, / → /reserve)
  lib/supabase.ts              Supabase client + invite-link detection (runs at import time), pending recovery token
  services/reservations.ts     All Supabase queries / Edge Function calls for booking
  services/auth.ts             Password recovery: reset email, recovery-token verify, password update
  services/profiles.ts         Own profile, admin RPCs (list users, set active), member list, invite-users call
  hooks/useCurrentProfile.ts   Loads the signed-in user's CurrentProfile (isAdmin, isActive)
  hooks/useReservations.ts     Loads tables + active reservations, maps rows → calendar events
  hooks/useMembers.ts          Member list for the booking form's pickers, loaded when the dialog opens
  hooks/useFeedbackModal.ts    State for the shared InfoModal feedback dialog
  pages/Reserve.tsx            Main screen: calendar + create/cancel handlers (receives `user` from App)
  pages/Login.tsx              Sign-in and invite acceptance/registration
  pages/ForgotPassword.tsx     Request a password-reset email
  pages/ResetPassword.tsx      Verify the recovery link, then set a new password
  pages/Admin.tsx              Admin-only: invite users + users table with active toggle
  components/admin/            InviteUsersForm, UsersTable
  components/booking/          CalendarToolbar, ScheduleModal (create), MemberSelect, PersonFields (owner and partner), ReservationPerson, NotificationModal (view/cancel)
  components/auth/             UserMenu (header), MyReservationsDialog, InviteRedirectToLogin, AuthCard (centered card for the auth pages)
  components/common/InfoModal.tsx  Shared feedback dialog
  i18n/                        translations.ts (es only), translate.ts (resolver), useTranslate hook
  types/index.ts               Domain + Supabase row types
  utils/constants.ts           Hours, play-time options, defaults, table labels, calendar config
  utils/functions.ts           Pure helpers (date guards, table names, row → event mapping)
  styles/theme.ts              MUI theme
  styles/designTokens.css      CSS color tokens used by the calendar styles (Reserve.css)
```

## Conventions

Code style rules live in `.claude/code-style.md`. Read it before writing or reviewing code. The key points:

- The React Compiler is on, so don't write `useMemo`/`useCallback`. Prefer event handlers over effects, and don't declare components inside other components.
- **All user-facing strings go through `useTranslate()`**, with keys in `src/i18n/translations.ts` (Spanish only, `{{param}}` interpolation). Missing keys render as the key itself.
- Supabase calls go in `src/services/`, types in `src/types/`, constants and helpers in `src/utils/{constants,functions}.ts`.
- No `any`, no `as`, no non-null `!`.
- The color palette lives in two places: `styles/theme.ts` (MUI) and `styles/designTokens.css` (CSS variables). Keep them in sync.
- Use dayjs for all date math. Dates are stored as local date + time strings, with no timezone handling.
- Commit style: Conventional Commits, e.g. `fix(reserve-limit): …`, `feat: …`.

## Commands

Package manager: **yarn** (yarn.lock).

```bash
yarn dev       # Vite dev server on http://localhost:5173
yarn build     # tsc -b && vite build (this is the type check)
yarn lint      # eslint
yarn preview
```

- Required env (`.env`, gitignored): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`. Without them `supabase.ts` throws at import time.
- **There are no tests.** Verify changes with `yarn build` and by running the app.
- `yarn build` and `yarn lint` both pass with zero errors. Keep it that way.
- The build warns that the bundle chunk is over 500 kB. That is a known warning, not a failure.

## Reviewing changes: checklist

- Does the change rely on Supabase state (columns, policies, triggers, functions) that isn't in this repo? If so, flag it and provide the SQL or function code.
- Is the 3-reservation limit, or any permission rule, enforced only on the client? Server-side enforcement is required.
- Are new strings in `translations.ts` and not hardcoded?
- Are both the past-date/time guards and the cancelled-status filter preserved?
- Does the invite flow still work for a fresh link, a refreshed page mid-invite, and an expired token?
- Do `yarn build` and `yarn lint` still pass with zero errors?
- Does the change follow `.claude/code-style.md`?
