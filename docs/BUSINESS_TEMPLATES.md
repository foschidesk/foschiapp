# BUSINESS TEMPLATES

## Purpose

A **business template** seeds a new company with:

- Recommended **modules** (`company_modules` enabled set)
- Default **roles/permissions** profile (MVP: standard role pack)
- Suggested **settings** (currency/locale hints)

so a tenant is productive on minute one without hand-picking modules.

## Storage

`business_templates` table (migration 0010):

| Column | Meaning |
|--------|---------|
| key | stable identifier (`retail`, `services`, `clinic`, …) |
| name | display name |
| description | short blurb for onboarding UI |
| category | grouping (commerce, services, professional…) |
| config | jsonb: `{ "modules": [...], "settings": {...} }` |
| is_active | show in onboarding picker |

## Initial 13 templates

| # | key | Focus |
|---|-----|-------|
| 1 | retail | Products, stock, orders, customers |
| 2 | services | Services, bookings, customers |
| 3 | clinic | Services + bookings + documents (light) |
| 4 | beauty | Services + bookings + products (retail add-ons) |
| 5 | fitness | Memberships as products, bookings, customers |
| 6 | food | Products, orders, low-stock focus |
| 7 | automotive | Products + services + orders |
| 8 | professional | Customers, orders, documents, quotes module on |
| 9 | education | Services (courses), bookings, customers |
| 10 | construction | Orders, suppliers, documents, quotes |
| 11 | logistics | Orders, suppliers, branches |
| 12 | agency | Customers, orders, quotes, CRM |
| 13 | custom | Minimal: dashboard, customers, settings, team |

> Exact module sets live in migration 0010 seed — treat the SQL as source of
> truth and keep `config` aligned with MODULES.md keys.

## Flow

1. User registers → `/onboarding`
2. Picks template + company name/slug/currency/timezone
3. `createCompanyAction` → RPC `create_company(...)`:
   - inserts company
   - inserts owner membership (Business Owner role)
   - enables modules from template config
   - sets `fd_active_company` cookie
4. Redirect to `/admin` dashboard

## Changing a template

- New tenants get the updated set on next company creation
- Existing tenants are **not** auto-migrated (avoids surprise feature flips);
  owners adjust via **Módulos** admin page

## Validation

`createCompanySchema`: name (2–120), slug (`a-z0-9-`), template key non-empty,
currency enum, timezone non-empty.
