# DATABASE

## Conventions

- **PK**: `uuid` default `gen_random_uuid()`
- **Money**: `numeric(14,2)` (never float)
- **Timestamps**: `timestamptz` (`created_at`, `updated_at`)
- **Soft delete**: `deleted_at timestamptz` on domain entities
- **Tenancy**: every tenant table has `company_id uuid references companies(id)`
- **Audit**: `audit_logs` captures actor, action, entity, before/after jsonb

## Migrations

Versioned files in `supabase/migrations/` (0001–0014):

| File | Contents |
|------|----------|
| 0001 | Extensions, profiles, companies, company_members, branches |
| 0002 | Roles, permissions, role_permissions, invitations |
| 0003 | Module catalog + company_modules |
| 0004 | RBAC SECURITY DEFINER helpers (is_member_of, has_permission, can_access_module, is_platform_admin) |
| 0005 | Customers + portal linkage (`customers.user_id`) |
| 0006 | Product categories, products, stock_movements |
| 0007 | Service categories, services |
| 0008 | Orders, order_items, order_payments |
| 0009 | Bookings (gist exclusion constraint for no-overlap) |
| 0010 | Business templates seed + automation_events/rules/runs |
| 0011 | Audit logs, notifications, storage policies, invites RPC |
| 0012 | RLS policies for all tenant tables |
| 0013 | site_settings (platform landing configuration) |
| 0014 | Seed `customer` role (9th RBAC role, portal-only, no admin perms) |

Apply with Supabase CLI (`supabase db push`) or SQL editor in order.

## Entity overview

```
profiles ──┬── company_members ── companies ── branches
           │                         ├── company_modules ── modules
           │                         ├── customers ──┬── orders ── order_items
           │                         │               │         └── order_payments
           │                         │               └── bookings ── services
           │                         ├── products ── stock_movements
           │                         ├── audit_logs
           │                         ├── notifications
           │                         └── automation_* 
           └── invitations (token hash)

roles ── role_permissions ── (module, action) matrix
business_templates (seed) → default company_modules per template
site_settings (platform, single-row-per-key)
```

## Tenancy & RLS (summary)

- Enable RLS on every table that holds tenant data
- Helpers in `0004` are `SECURITY DEFINER` so policies can call them without
  recursion
- Portal access: a user sees orders/bookings of companies where they are a
  member **or** where a `customers` row links `user_id = auth.uid()`
- Storage bucket `company-assets`: object path prefix = `company_id/`
- Super Admin (`profiles.is_platform_admin`) bypasses tenant RLS for
  platform-level reads only, behind explicit layout checks

## Idempotent automation

```sql
automation_events (
  id, company_id, event, payload jsonb,
  status text check (in pending|processing|done|failed),
  attempts, max_attempts, next_attempt_at,
  dedupe_key text,
  unique (company_id, dedupe_key)  -- partial unique index
)
automation_rules (company_id, event, action, config jsonb, enabled)
automation_runs  (event_id, rule_id, status, detail)  -- execution ledger
```

`emit_automation_event(company, event, payload, dedupe_key)` RPC inserts
idempotently (on conflict do nothing).

## Booking overlap

`bookings` uses a PostgreSQL **exclusion constraint** on
`(company_id WITH =, tstzrange(starts_at, ends_at) WITH &&)` so double
booking is impossible at the database level (SQLSTATE `23P01` mapped to a
friendly error in the app).

## Order totals

Subtotals and totals are **computed server-side** in the order action from
canonical price rows — never trusted from the client payload.

## Testing

`npm run test:db` boots embedded Postgres 17, fakes `auth`/`storage` schemas
(`supabase/tests/supabase_env.sql`), applies all migrations and runs
`scripts/rls-test.mjs` (27 assertions across 12 groups).
