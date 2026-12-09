# Code Style

Adapted from a larger app's guide. Only the rules that fit this project are kept: React 19 + React Compiler, MUI, Supabase, and a single Spanish locale. Rules about Zustand, Zod, React Hook Form, DataGrids, drawers/panels, permissions, feature flags and a design-system spec were dropped because this project has none of those. Bring them back if the project adopts them.

## React & Hooks

- **Events over effects.** If a user action causes a change, do the work in the event handler, not in a `useEffect` that reacts to state. Use effects only to sync with an external system, such as the Supabase auth subscription in `App.tsx` or the initial data load in `useReservations`. Inside an effect, set state only in async callbacks, and guard against late responses with an `ignore` flag.
- **No `useMemo` / `useCallback`.** The React Compiler (`babel-plugin-react-compiler` in `vite.config.ts`) memoizes automatically. Hand-written memoization is redundant, and a dependency list that doesn't match what the compiler infers makes it skip the whole component.
- **Derive, don't mirror.** Compute values during render (for example `currentUserId = user?.id`, or the events mapped from rows) instead of copying them into state.
- **Keys:** use a stable unique `key` on the outermost element in `.map()`, never an array index.
- **No nested component declarations.** Never declare a component inside another component, including through `useCallback`. Put it in its own file. A plain `renderX()` helper that returns JSX inside a component is fine.
- **Navigation:** for click navigation, use `<Link>` or `component={Link}` on MUI `Button`/`MenuItem` so Ctrl/Cmd-click still works. Keep `navigate()` for programmatic redirects, such as after a successful form submit.
- **Readable JSX:** compute labels, conditions and mapped data in named variables above the `return`. Avoid nested ternaries; use early returns or a small render helper instead. Don't add empty wrapper elements or blank lines inside JSX.

## Files & structure

- **One component per file**, named in PascalCase and default-exported. The file may declare only its own `Props` interface.
- **Placement:**
  - `src/types/`: shared types (domain models, Supabase row shapes, union types).
  - `src/utils/constants.ts`: module-level constants (option lists, defaults, config).
  - `src/utils/functions.ts`: pure helpers.
  - `src/services/`: Supabase queries and Edge Function calls.
  - `src/hooks/`: reusable stateful logic.
  Handlers that close over props or state stay inside the component.
- **Keep components small.** A page owns data and state, and passes plain data and callbacks to presentational children. When a file picks up unrelated responsibilities, move the logic into a hook and the sections into components.
- **Keep state low.** Hold state in the lowest component that needs it.

## TypeScript

- Type every function parameter. Add a `useState` generic only when the initial value doesn't cover every possible type, for example `useState<User | null>(null)`.
- **No `any`, no `as` assertions, no non-null `!`.** Fix the source type instead, and handle `null`/`undefined` explicitly.
- Mark optional values with `?`, not `| undefined`.
- Prefer `interface` for object shapes, and keep interfaces flat: give every nested object its own named interface (see `ReservationRow` / `ReservationTableRef`).
- If a function takes two or more parameters and any of them is optional, pass one object instead (nitpick).

## Styling (MUI)

- Use the `sx` prop on MUI components, not `style`. The exception is non-MUI components like `react-big-calendar`, which are styled through `Reserve.css` classes.
- Take colours from the theme palette (`src/styles/theme.ts`). Keep it in sync with the CSS variables in `src/styles/designTokens.css`.
- Use `slotProps` to style the inner parts of an MUI component.
- **Dialog footers:** a text-variant Cancel/dismiss action sits left of the single `contained` primary. Only one contained button per footer. A destructive action (for example "Cancelar reserva") uses `variant="text" color="error"` and is pushed left with `sx={{ mr: 'auto' }}`.
- **Busy buttons:** use the MUI `loading` prop, not a hand-placed `CircularProgress` or a "…ing" label swap.

## Internationalization

- **No raw user-facing strings in JSX.** Use `translate` from `useTranslate()`. Keys live in `src/i18n/translations.ts`, with `{{param}}` interpolation.
- In components and hooks, use the `useTranslate()` hook. Pure utils receive `translate` as a parameter instead of importing it.

## Dates

- Use dayjs for all date math. Display formats come from translation keys (`reservation.dateFormat`, `reservation.timeFormat`), so they follow the locale. Don't write ad-hoc display format strings in components. The machine formats `YYYY-MM-DD` and `HH:mm` used for Supabase values are fine.

## Supabase

- Business rules and permissions (the reservation limit, owner-only cancel, admin via `profiles.is_admin`) are enforced in Supabase. Client checks are UX only.
- RLS can silently filter rows out. Treat an empty `update(...).select()` result as a failure.

## Code quality

- Delete commented-out code. If something must come back later, leave a `// TODO:` explaining why.
- Add a short comment when the logic isn't obvious from a quick read (for example the 1-based vs 0-based table label lookup).
