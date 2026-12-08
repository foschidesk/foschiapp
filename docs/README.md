# FoschiDesk — Universal Business Platform

Multi-tenant, modular SaaS base for any industry. Not tied to a single *rubro*:
companies configure modules, roles, branding and workflows to fit their operation.

## What is included (MVP)

- **Public landing** (configurable via Super Admin site settings)
- **Auth**: register, login, forgot/reset password, email verification callback
- **Company onboarding**: create company from a business template, invite members
- **Admin panel**: dashboard, customers, products, services, orders, bookings,
  settings, team, modules, audit log
- **Client portal**: cross-tenant orders/bookings view, profile, booking cancel
- **Super Admin**: global company list + site settings
- **RBAC**: roles × actions × modules, enforced server-side on every operation
- **Multi-tenant RLS**: Postgres Row Level Security on every business table
- **Automation queue**: durable `automation_events` table + Vercel Cron worker
- **Audit log**: who did what, with before/after snapshots

## Stack

| Layer | Choice |
|-------|--------|
| Framework | Next.js 16 (App Router, Turbopack) |
| Language | TypeScript strict + `noUncheckedIndexedAccess` |
| Styling | Tailwind CSS 4 |
| Database | Supabase Postgres (UUID PKs, `timestamptz`, soft delete) |
| Auth | Supabase Auth (email/password) + server-side session in `proxy.ts` |
| Validation | Zod |
| Tests | Vitest (unit) + embedded Postgres RLS suite |
| Deploy | Vercel (server actions + route handlers + cron) |

## Quick start

```bash
# 1. Install
npm install --legacy-peer-deps

# 2. Configure environment
cp .env.example .env.local
# fill NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY,
#      SUPABASE_SERVICE_ROLE_KEY (server-only), NEXT_PUBLIC_APP_URL

# 3. Apply migrations (Supabase SQL editor or supabase db push)
#    Files live in supabase/migrations/ (0001 → 0014)

# 4. Develop
npm run dev

# 5. Verify
npm run typecheck   # tsc --noEmit
npm run lint        # eslint
npm test            # vitest unit tests
npm run test:db     # RLS suite (embedded Postgres)
npm run build       # production build
```

## Scripts

| Script | Purpose |
|--------|---------|
| `npm run dev` | Dev server |
| `npm run build` | Production build |
| `npm run typecheck` | Strict TypeScript check |
| `npm run lint` | ESLint |
| `npm test` | Unit tests (Vitest) |
| `npm run test:db` | Multi-tenant RLS integration tests |

## Environment

See [ENVIRONMENT.md](./ENVIRONMENT.md) and `.env.example`.

**Never expose** `SUPABASE_SERVICE_ROLE_KEY` to the client. It is read only in
`src/lib/supabase/admin.ts` for server-only privileged paths (cron worker,
super-admin listing) after explicit authorization checks.

## Documentation index

| Doc | Content |
|-----|---------|
| [VISION.md](./VISION.md) | Product vision and non-goals |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | Folder layout, request flow, boundaries |
| [DATABASE.md](./DATABASE.md) | Schema overview, migrations, tenancy |
| [SECURITY.md](./SECURITY.md) | Threat model, controls, secrets |
| [RBAC.md](./RBAC.md) | Roles, actions, permission model |
| [MODULES.md](./MODULES.md) | 24-module registry and gating |
| [BUSINESS_TEMPLATES.md](./BUSINESS_TEMPLATES.md) | Template engine |
| [API.md](./API.md) | Server actions, route handlers, cron |
| [DEPLOYMENT.md](./DEPLOYMENT.md) | Vercel + Supabase deploy runbook |
| [ENVIRONMENT.md](./ENVIRONMENT.md) | All env vars and defaults |
| [ROADMAP.md](./ROADMAP.md) | Post-MVP stages |
| [CONTRIBUTING.md](./CONTRIBUTING.md) | Dev workflow and standards |

## License

Private / proprietary unless otherwise stated.
