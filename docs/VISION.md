# VISION

## Purpose

**FoschiDesk** is a universal, modular, multi-tenant business platform: a
configurable SaaS *base* that any company can adopt without custom development
for its core operation.

It is explicitly **not** a vertical product for a single *rubro*. Industry
fit comes from configuration: enabled modules, roles, templates, branding and
automation rules.

## Who it serves

1. **Small and medium businesses** that need clients, catalog, orders,
   bookings and a team panel in one place.
2. **Operators / resellers** who want a white-label base they can spin up per
   tenant (Super Admin layer).
3. **End customers** of those businesses, through a branded portal.

## Product principles

1. **Configuration over code** — modules, roles, templates and branding are
   data, not forks.
2. **Security is server-side** — hiding UI is never the control; every
   operation re-checks identity, membership, company and permission.
3. **Honest integrations** — no fake AI, payments or webhooks. Unconfigured
   providers fail loudly; deferred features say so.
4. **Durable work** — background work lives in database queues with
   idempotency, not in-memory Vercel tasks.
5. **Auditability** — material actions write audit rows with actor, company
   and before/after.
6. **Finance is operational, not fiscal** — reports must never be presented
   as official accounting.

## MVP success criteria

- A new company can register, pick a template, invite users with roles and
  run customers → products/services → orders/bookings end to end.
- RLS isolates tenants (proven by automated tests).
- Admin + portal are responsive; production build passes on Vercel.
- Super Admin can list tenants and edit public site settings.

## Non-goals (MVP)

- Native mobile apps
- Real payment gateway capture (structure only)
- Multi-language UI beyond i18n-ready structure
- Official accounting / tax filing
- Marketplace of third-party apps

## Long-term north star

A single deployment hosts thousands of configurable tenants; partners extend
the platform by adding modules and templates without touching the core.
