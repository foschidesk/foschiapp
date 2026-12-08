# ARCHITECTURE

## High-level

```
Browser
  │  HTTPS
  ▼
Vercel (Next.js App Router)
  ├─ proxy.ts          session + route guards (middleware)
  ├─ Server Actions   mutations (zod → guard → RLS → audit)
  ├─ RSC pages        reads (requirePermission → RLS selects)
  ├─ Route Handlers   /auth/callback, /api/cron/*
  └─ supabase-js      anon/session client (RLS applies)
  │
  ▼
Supabase Postgres
  ├─ RLS policies     tenant isolation
  ├─ SECURITY DEFINER rbac helpers (is_member_of, has_permission…)
  ├─ RPCs             create_company, accept_invitation, emit_automation_event
  └─ Storage          company-assets bucket (scoped policies)

Supabase Auth ── email/password sessions (JWT)
```

## Folder architecture (domain-based)

```
src/
  app/                 routes (pages, layouts, route handlers)
    (auth)/            login, register, forgot/reset
    admin/             tenant admin shell + feature pages
    portal/            end-customer portal
    super/             platform super-admin
    api/cron/          durable job workers
  components/
    ui/                primitives (button, input, form, table…)
    layout/            sidebar, topbar
    common/            cross-surface shared components
  modules/             domain modules (one folder per bounded context)
    auth/ company/ customers/ products/ services/ orders/ bookings/
    navigation/ modules/ profile/ super/ ai/ automation/
  features/            multi-module feature compositions (reserved)
  services/            cross-cutting use-case services (reserved)
  repositories/        data-access abstractions (reserved)
  schemas/             barrel → lib/validations
  api/                 public REST surface (reserved, ROADMAP)
  hooks/               shared client hooks
  types/               shared ambient types
  lib/
    env.ts             typed env access
    actions.ts         ActionResult ok/fail helpers
    utils.ts           cn, slugify, formatMoney…
    supabase/          client, server, admin factories
    auth/              session, guards (guardAction, requirePermission)
    validations/       zod schemas
    ai/                provider abstraction (decoupled)
    automation/        rule-engine helpers
supabase/
  migrations/          versioned SQL (0001–0014)
  tests/               RLS fixture SQL
scripts/rls-test.mjs   embedded-postgres RLS suite
tests/                 vitest unit tests
docs/                  this documentation set
```

## Request flows

### Server action (mutation)

1. Client `Form` → server action
2. `guardAction(module, action)`:
   - session user
   - active company membership
   - module enabled
   - RBAC `has_permission`
3. Zod parse (`parseForm`)
4. Supabase write with **session** client → RLS policies apply
5. `audit()` insert
6. `revalidatePath` + `ActionResult`

### Page load (read)

1. `proxy.ts` (middleware) redirects unauthenticated / non-members
2. Page: `requirePermission(module, "read")`
3. Select with session client → RLS filters rows
4. Render

### Cron automation

1. Vercel Cron → `POST /api/cron/automation` with `x-cron-secret`
2. Worker claims `automation_events` (`status=pending`, `next_attempt_at`)
3. For each matching enabled rule: execute (or defer) + `automation_runs`
4. Success → `done`; failure → backoff + `attempts`; exhausted → `failed`

## Tenancy model

- `companies` = tenant
- `company_members` = user ↔ company ↔ role
- `customers.user_id` links portal users across companies they belong to
- Active tenant is chosen via httpOnly cookie set **server-side only**
  (`fd_active_company`)
- All business rows carry `company_id`; RLS compares to `auth.uid()` via
  SECURITY DEFINER helpers

## Frontend/backend separation

- UI gating (sidebar visibility, disabled buttons) is **convenience only**
- Authority is always: session → membership → company → module → permission
  → RLS row policies
- SERVICE_ROLE_KEY never ships to the client; admin client is server-only

## AI layer (decoupled)

`src/lib/ai/provider.ts` defines `AIProvider`; adapters register at runtime.
Generation and action execution are separate stages; tools that mutate prices,
payments, deletes or permissions require explicit human approval and are
blocked from autonomous execution (`FORBIDDEN_AUTONOMOUS_TOOLS`).

## Key dependencies

- Next 16 (proxy.ts instead of middleware.ts)
- @supabase/ssr for cookie sessions
- zod for all input validation
- lucide-react icons, date-fns, clsx + tailwind-merge
