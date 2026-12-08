# ENVIRONMENT

Copy `.env.example` → `.env.local` (never commit real values).

## Required

| Variable | Where | Description |
|----------|-------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | client + server | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | client + server | Publishable anon key (RLS applies) |
| `SUPABASE_SERVICE_ROLE_KEY` | **server only** | Privileged admin client; never expose |
| `NEXT_PUBLIC_APP_URL` | client + server | Canonical origin (links, redirects) |
| `NEXT_PUBLIC_APP_NAME` | client + server | Branding string (default FoschiDesk) |
| `CRON_SECRET` | **server only** | Shared secret for `/api/cron/*` |

## Optional

| Variable | Purpose |
|----------|---------|
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASSWORD` / `SMTP_FROM` | Transactional email (invites, notices). MVP shows invite URL once in-UI if unset. |
| `AI_PROVIDER` | `openai` \| `anthropic` \| `gemini` \| none |
| `AI_API_KEY` | Server-side provider key (never `NEXT_PUBLIC_`) |
| `AI_MODEL` | Model id override |

## Rules

1. **No secrets in `NEXT_PUBLIC_*`** — only publishable values.
2. `SUPABASE_SERVICE_ROLE_KEY` is read exclusively in
   `src/lib/supabase/admin.ts`.
3. Preview deployments should use a separate Supabase project or at least
   restrict service-role usage (same code path, isolated data).
4. Rotate keys from Supabase dashboard → Settings → API; update Vercel env
   and redeploy.
5. `CRON_SECRET` should be a long random string
   (`openssl rand -hex 32`).

## Validation

`src/lib/env.ts` exposes typed getters and fails fast on missing required
vars in server contexts. Client only reads `NEXT_PUBLIC_*`.

## Example `.env.local`

```bash
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...   # server only
NEXT_PUBLIC_APP_URL=https://app.example.com
NEXT_PUBLIC_APP_NAME=FoschiDesk
CRON_SECRET=change-me-32-bytes-hex
```
