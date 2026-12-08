# ROADMAP

## Stage status (this delivery)

| Stage | Status |
|-------|--------|
| 1 Análisis | ✅ |
| 2 Scaffold + stack | ✅ |
| 3 Data model + migrations | ✅ (0001–0014) |
| 4 RLS + tenancy tests | ✅ 27/27 |
| 5 Auth + company + invites | ✅ |
| 6 Admin CRUD MVP | ✅ |
| 7 Portal + super admin | ✅ |
| 8 Automation queue + cron | ✅ (notify/webhook; others deferred) |
| 9 Docs + unit tests + build | ✅ |
| 10 Deploy (Vercel + Supabase) | ⏳ needs real credentials |

## Post-MVP backlog

### Near term

- [ ] Real deploy to Vercel + Supabase with production env
- [ ] SMTP transactional invites (Resend/Postmark/SES)
- [ ] Per-IP rate limiting middleware + login lockout UX
- [ ] Notifications center UI (data model exists)
- [ ] Automation rules UI (create/edit notify + webhook rules)
- [ ] Full inventory module (movements under products → dedicated UX)
- [ ] Quotes module (create → accept → convert to order)
- [ ] Payments module (gateway integration structure; no fake capture)

### Mid term

- [ ] CRM pipeline (stages, opportunities)
- [ ] Reports (operational dashboards, CSV export — non-fiscal disclaimer)
- [ ] Employees + schedules (feed bookings)
- [ ] Branch-scoped inventory and transfers
- [ ] Documents module (templates + storage)
- [ ] AI agents UI on top of provider abstraction (read-only drafts first)
- [ ] Realtime updates (Supabase Realtime on notifications/orders)

### Platform

- [ ] Public REST/OpenAPI for partners (scoped API keys)
- [ ] Webhook outbound signing (HMAC) for customer endpoints
- [ ] Template marketplace / custom template designer
- [ ] Locale packs (es, en, pt) via next-intl
- [ ] Accessibility audit (WCAG 2.2 AA pass)
- [ ] Observability: structured logs + error tracking (Sentry)

## Explicit non-goals (until scheduled)

- Official accounting / tax engines
- Autonomous AI mutations of prices or payments
- In-memory background jobs (must stay durable in DB)

## Review cadence

Re-prioritize each stage report (Etapa) against real user feedback after
first production tenant onboards.
