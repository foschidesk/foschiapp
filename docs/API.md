# API

FoschiDesk MVP exposes **three API surfaces**:

1. Server Actions (primary mutations)
2. Route Handlers (auth callback, cron)
3. Supabase RPCs (transactional / cross-table invariants)

There is no public REST API for third parties in the MVP (see ROADMAP).

---

## Server Actions

All live under `src/modules/*/actions.ts`, marked `"use server"`, and follow:

```
guardAction(module, action) → zod parse → session-client write (RLS)
→ audit() → revalidatePath → ActionResult
```

`ActionResult<T> = { ok: true, data?: T } | { ok: false, error, fieldErrors? }`

### Auth (`modules/auth`)

| Action | Notes |
|--------|-------|
| `loginAction` | Generic error (no account enumeration) |
| `registerAction` | Creates auth user + profile; verify email |
| `forgotPasswordAction` | Always generic success |
| `resetPasswordAction` | Password + confirm match |
| `logoutAction` | Clears session cookies |

### Company (`modules/company`)

| Action | Notes |
|--------|-------|
| `createCompanyAction` | RPC `create_company` + active-company cookie |
| `updateSettingsAction` | `settings.manage` |
| `inviteMemberAction` | Returns raw token **once** (hash stored) |
| `acceptInvitation` | Token hash consume → membership + audit |
| `switchCompany` | Membership re-check; sets cookie server-side |

### Domain

| Module | Actions |
|--------|---------|
| customers | create / update / soft-delete |
| products | create / update / soft-delete / `adjustStockAction` |
| services | create / update |
| orders | create (server-side totals + automation event) / status transitions / `recordPaymentAction` |
| bookings | create (overlap → 23P01 friendly error) / status / delete |
| modules | `setModuleEnabledAction` (core + dependency checks) |
| profile | `updateProfileAction` (own profile only) |
| super | `updateSiteSettingsAction` (`is_platform_admin` only) |

### Status transition maps

Orders and bookings enforce server-side transition tables (mirrored in the
client `TRANSITIONS` maps for UX). Illegal transitions fail closed.

---

## Route Handlers

### `GET/POST /auth/callback`

Exchange Supabase auth code for session cookies; redirect to app or login.

### `POST /api/cron/automation`

Header: `x-cron-secret: $CRON_SECRET` (or `Authorization: Bearer …`)

```json
{
  "ok": true,
  "processed": 3,
  "results": [ { "id": "…", "status": "done" } ]
}
```

- Claims due `automation_events`
- Runs enabled `automation_rules` (`notify`, `webhook` implemented;
  `email`/`task`/`update_status`/`reminder`/`ai_agent` deferred — recorded,
  never faked)
- Writes `automation_runs`; retries with exponential backoff up to
  `max_attempts`

`GET /api/cron/automation` → non-sensitive health hint only.

---

## Supabase RPCs

| RPC | Purpose |
|-----|---------|
| `create_company(...)` | Atomic company + owner + template modules |
| `accept_invitation(token_hash, user_id)` | Consume invite, add member |
| `emit_automation_event(company, event, payload, dedupe_key)` | Idempotent enqueue |
| `has_permission(company, module, action)` | Used by guards & policies |
| `is_member_of` / `can_access_module` / `is_platform_admin` | Policy helpers |

---

## Errors

- Client: Spanish user-facing messages via `ActionResult.error`
- DB unique violations mapped (`23505` → duplicate email/slug;
  `23P01` → booking overlap)
- Never leak SQL or stack traces to the browser

## Rate limiting

MVP: Supabase Auth handles login attempt limits; application-level per-IP
rate limits are on the roadmap (Vercel WAF + custom middleware counters).
