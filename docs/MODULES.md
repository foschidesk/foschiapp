# MODULES

## Design

A **dynamic module registry** drives navigation, gating and (later) feature
surfaces. Registry keys **must match** the `modules` seed migration keys.

Source of truth for UI: `src/modules/navigation/registry.ts`  
Source of truth for DB: `supabase/migrations/*` (`modules` + `company_modules`)

## The 24 modules

| Key | Group | MVP UI |
|-----|-------|--------|
| dashboard | General | ✅ KPIs, recent activity |
| customers | Comercial | ✅ full CRUD |
| crm | Comercial | 🚧 placeholder |
| products | Catálogo | ✅ CRUD + stock adjust |
| services | Catálogo | ✅ CRUD |
| orders | Operación | ✅ create/list/detail, status, payments |
| bookings | Operación | ✅ create/list/detail, status, portal cancel |
| inventory | Operación | 🚧 placeholder (stock moves exist under products) |
| quotes | Comercial | 🚧 placeholder |
| payments | Finanzas | 🚧 partial (order payments recorded) |
| finance | Finanzas | 🚧 placeholder (operational, non-fiscal) |
| suppliers | Operación | 🚧 placeholder |
| employees | Equipo | 🚧 placeholder |
| branches | Configuración | ✅ read-only list in settings |
| documents | Operación | 🚧 placeholder |
| reports | Finanzas | 🚧 placeholder (non-fiscal) |
| team | Equipo | ✅ members + invites |
| settings | Configuración | ✅ company settings form |
| modules | Configuración | ✅ enable/disable with dependency checks |
| notifications | General | ✅ data model + portal surface later |
| automations | General | ✅ queue + cron worker (rules UI later) |
| ai | General | ✅ provider abstraction (agents UI later) |
| audit | General | ✅ read-only log |

✅ = dedicated page · 🚧 = permission-gated placeholder page
(`app/admin/[module]/page.tsx`) that still enforces server-side access.

## Enabling / disabling

`setModuleEnabledAction` (admin → Módulos):

- requires `modules.manage`
- validates **core** modules cannot be disabled
- validates **dependencies** (e.g. orders needs customers)
- writes `company_modules` + audit

## Adding a new module (checklist)

1. Insert row in `modules` seed migration (key, name, category, is_core, dependencies)
2. Add `NAV_REGISTRY` entry with same `key`, `href`, icon, group
3. Create `src/app/admin/<route>/` pages with `requirePermission`
4. Add server actions using `guardAction("<key>", …)`
5. Extend RLS tests for the new tables
6. Update this doc + MODULES table

## Dependency example

```
orders → customers
bookings → services, customers
reports → orders, products (future)
```
