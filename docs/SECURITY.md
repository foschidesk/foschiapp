# SECURITY

## Threat model (MVP)

| Threat | Mitigation |
|--------|------------|
| Cross-tenant data access | Postgres RLS on every tenant table + `company_id` checks in queries |
| Stolen session / CSRF on actions | Supabase JWT sessions; Next server actions are POST-only with origin checks by framework |
| Privilege escalation | `guardAction` re-validates role permissions server-side; UI hiding is never the control |
| Leaking SERVICE_ROLE_KEY | Server-only module (`lib/supabase/admin.ts`); never imported from client components; no `NEXT_PUBLIC_` prefix |
| Account enumeration | Login/forgot-password return identical generic responses |
| Invite token theft | Tokens stored as SHA-256 hash; raw token returned **once** at creation |
| Automation SSRF | Webhook URLs must be http(s); timeout enforced; signature header optional |
| Cron abuse | `/api/cron/*` requires `CRON_SECRET` (`x-cron-secret` or Bearer) |
| Oversized payloads | Zod schemas with max lengths; form `parseForm` normalizes inputs |
| XSS | React escaping; no `dangerouslySetInnerHTML` in MVP |
| Rate limiting | Layer planned: Vercel WAF + per-route limiter (see ROADMAP); login brute-force relies on Supabase Auth attempt limits for MVP |

## Authorization checklist (every operation)

1. **Identity** — valid Supabase session (`getSessionUser`)
2. **Membership** — active `company_members` row for active company
3. **Company** — resource `company_id` matches (app check + RLS)
4. **Module enabled** — `company_modules.enabled`
5. **Permission** — `has_permission(module, action)` via role
6. **RLS** — database refuses cross-tenant rows even if app logic fails

Implemented in `src/lib/auth/guards.ts` (`guardAction`, `requirePermission`)
and page-level `requirePermission(...)`.

## Secrets

| Secret | Where | Client? |
|--------|-------|---------|
| `NEXT_PUBLIC_SUPABASE_URL` | env | yes (by design) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | env | yes (by design) |
| `SUPABASE_SERVICE_ROLE_KEY` | env, server only | **never** |
| `CRON_SECRET` | env, server only | **never** |
| Provider AI keys | env, server only | **never** |
| Invite tokens | hash in DB, raw once | only to inviter |

`.env.local` and `.env` are gitignored; `.env.example` documents names only.

## Audit

`audit()` writes: company_id, actor_id, action, entity_type, entity_id,
before/after jsonb. Readable only with `audit.read` permission (see RLS test
group 12).

## AI safety invariants

- Content generation ≠ action execution
- `FORBIDDEN_AUTONOMOUS_TOOLS`: price updates, payment confirmation, deletes,
  order/booking cancel, permission grants, SQL — require human approval
- No simulated provider responses when keys are absent

## Finance disclaimer

Dashboard/revenue figures are **operational estimates**, not official
accounting, and do not replace fiscal systems.

## Reporting a vulnerability

See CONTRIBUTING.md — private contact channel; do not open public issues for
security bugs.
