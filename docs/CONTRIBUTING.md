# CONTRIBUTING

## Ground rules

1. **Inspect before modify** — read existing modules/patterns; prefer partial
   edits over full-file rewrites.
2. **Never overwrite infrastructure** (migrations already applied, prod DB)
   without explicit authorization.
3. **No fake integrations** — if a provider isn't configured, fail loudly or
   show “not configured”; never mock production behavior in the app path.
4. **No decorative UI** — every feature ships with interface + validation +
   business logic + persistence + authorization + error handling (+ tests
   where applicable).
5. **Backend is the authority** — every mutation re-checks identity,
   membership, company and permission. Hiding a module in the UI is not
   protection.
6. **Run tests before done** — typecheck, lint, unit tests, RLS suite,
   production build.
7. **Secrets** — never invent, commit, or log credentials; never expose
   `SUPABASE_SERVICE_ROLE_KEY`.
8. **Finance copy** — operational reports must not claim to be official
   accounting.

## Development workflow

```bash
npm install --legacy-peer-deps
npm run dev

# before every PR / stage completion
npm run typecheck
npm run lint
npm test
npm run test:db
npm run build
```

Node **20.20+** (vitest pinned to v4 — do not upgrade to vitest 5 on Node 20).

## Branching & commits

- Feature branches: `feat/<short-name>`
- Fixes: `fix/<short-name>`
- Conventional Commits preferred: `feat(portal): …`, `fix(rls): …`

## Code standards

- TypeScript **strict** + `noUncheckedIndexedAccess` — no casual `any`
  (use `unknown` + narrowing, or precise types)
- Server actions: always `guardAction` first; return `ActionResult`
- Pages that read tenant data: `requirePermission`
- New tables: UUID PK, `company_id`, timestamps, RLS in the same migration
  batch, plus an RLS test group when feasible
- UI copy in Spanish (es-AR tone) unless already localized
- Components: server components by default; `"use client"` only when needed
  (forms, interactivity)

## Adding a module

See checklist in [MODULES.md](./MODULES.md).

## Migrations

- Sequential file names: `YYYYMMDDHHMMSS_name.sql` or the project’s
  `00NN_…` sequence — never edit an applied migration; add a new one
- Keep RLS policies with their tables

## Security reports

Do not open public issues for vulnerabilities. Contact the maintainers
privately with reproduction steps; expect acknowledgment within 72h.

## PR review checklist

- [ ] typecheck / lint / tests / build green
- [ ] new mutations guarded + audited where material
- [ ] no secrets or PII in logs
- [ ] docs updated (README, MODULES, API…) when behavior changes
- [ ] responsive check on key flows (375px / 768px / 1280px)
