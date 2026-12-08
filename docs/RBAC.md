# RBAC

## Model

Permissions are a matrix of:

```
role × module × action
```

scoped to a **company** (system roles such as Super Admin have
`company_id IS NULL` and apply platform-wide).

## Actions

`create` · `read` · `update` · `delete` · `approve` · `cancel` · `export` · `manage`

## Default roles (seed)

| Role | Typical use |
|------|-------------|
| Super Admin | Platform operator (`profiles.is_platform_admin`) |
| Business Owner | Full control of tenant, billing, team |
| Business Admin | Day-to-day admin without ownership transfer |
| Manager | Broad operational access, approvals |
| Sales | Customers, orders, quotes |
| Operator | Fulfillment, bookings, stock moves |
| Employee | Narrow execute-only tasks |
| Customer | Portal-only (no admin module access) · seeded in migration 0014 |
| Read Only | `read` (+ `export` where granted) across modules |

Roles are **configurable**: `roles` + `role_permissions` rows per company.

## Enforcement layers

1. **UI** — sidebar from enabled modules; buttons check permissions (UX only)
2. **Server actions** — `guardAction(module, action)` before any write
3. **Pages** — `requirePermission(module, "read")` before render
4. **RLS** — `has_permission()` used in policies as defense in depth
5. **Audit** — sensitive actions logged with actor

## Helper functions (migration 0004)

```sql
is_platform_admin()          -- profiles.is_platform_admin of auth.uid()
is_member_of(company uuid)   -- active membership
has_permission(company, module, action)  -- role_permissions lookup
can_access_module(company, module)       -- membership + enabled + any perm
```

All are `SECURITY DEFINER` and `STABLE`, safe to call from policies.

## Module gating

`company_modules(enabled boolean)` controls visibility **and**
`can_access_module` for server checks. Disabling a module blocks both UI and
API paths for that module.

## Invitations

- Owner/admin invites email + role → `invitations` row with **hashed** token
- Accept flow (`acceptInvitation`) validates token hash, creates membership,
  marks consumed, writes audit
- Raw URL shown once in the invite form (email delivery optional via SMTP)

## Portal users

A customer portal user has **no** admin role by default; they see only rows
linked through `customers.user_id` and company membership if granted.

## Testing

RLS suite covers: owner vs sales vs read-only, cross-tenant denial, disabled
module denial, audit visibility (27/27 passing).
