# DEPLOYMENT

## Target

- **App**: Vercel (Next.js 16, Node 20+)
- **Data**: Supabase (Postgres 15+, Auth, Storage)
- **Cron**: Vercel Cron → `/api/cron/automation`

## One-time setup

### 1. Supabase project

1. Create project at supabase.com
2. Apply migrations in order (`supabase/migrations/0001` … `0014`) via
   CLI (`supabase link` + `supabase db push`) or SQL editor
3. Enable Email provider (confirm email on for production)
4. Create storage bucket `company-assets` (private) — policies come from
   migration 0011
5. Copy Project URL, anon key, service_role key

### 2. Vercel project

1. Import Git repo
2. Framework preset: **Next.js** (auto)
3. Add environment variables (see ENVIRONMENT.md) for Production, Preview,
   Development as needed
4. Deploy

### 3. Cron

`vercel.json` (or Dashboard → Cron):

```json
{
  "crons": [
    { "path": "/api/cron/automation", "schedule": "*/5 * * * *" }
  ]
}
```

Vercel sends `Authorization: Bearer $CRON_SECRET` automatically when the
env var is set on the project.

### 4. DNS / branding (optional)

- Attach custom domain in Vercel
- Set `NEXT_PUBLIC_APP_URL` to the canonical origin (used in invite links)

## Post-deploy checklist

- [ ] Landing loads with correct `NEXT_PUBLIC_APP_URL`
- [ ] Register → verify email → login works
- [ ] Create company from template → dashboard renders
- [ ] Invite member → accept flow works
- [ ] Cross-tenant isolation spot-check (two companies)
- [ ] `/api/cron/automation` returns 401 without secret, 200 with secret
- [ ] Super Admin: platform admin user can open `/super`
- [ ] `npm run test:db` still green against migration head

## Rollbacks

- App: Vercel instant rollback to previous deployment
- DB: migrations are forward-only; restore from Supabase PITR for disasters
  (avoid destructive down-migrations in production)

## Local production parity

```bash
npm run build
npm start   # next start on :3000
```

RLS tests use embedded Postgres and do not need Supabase cloud.

## What is NOT deployed by this repo

- SMTP provider account (optional for invites)
- AI provider keys (optional; AI features stay disabled without them)
- Custom domain certificates (Vercel-managed)
