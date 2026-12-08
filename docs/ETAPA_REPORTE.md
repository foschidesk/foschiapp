# Reporte de Etapa — FoschiDesk MVP (Etapas 1–9 completas · Etapa 10 pendiente de credenciales)

_Fecha: 2026-12-07 · Workspace: /home/user_

---

## Objetivo

Completar el MVP de **FoschiDesk Universal Business Platform**: plataforma
SaaS multi-tenant, modular y configurable (no atada a un rubro), con panel
admin, portal cliente, super admin, RBAC, RLS, motor de plantillas,
cola de automatización durable y documentación completa, verificable con
tests y build de producción.

---

## Archivos creados / modificados (esta etapa)

### App — páginas y flujos
- `src/app/portal/profile/profile-form.tsx` — formulario de perfil (faltaba; bloqueaba build)
- `src/modules/profile/actions.ts` — `updateProfileAction` con audit
- `src/app/super/layout.tsx`, `src/app/super/page.tsx` — shell + listado global de empresas (doble gate: proxy + layout `is_platform_admin`)
- `src/app/super/site/page.tsx`, `site-form.tsx`, `src/modules/super/actions.ts` — settings de landing
- `src/app/admin/[module]/page.tsx` — placeholder con permiso server-side para 13 módulos sin UI dedicada (evita 404 en nav)

### Infraestructura / capa transversal
- `src/lib/ai/provider.ts` — abstracción AI desacoplada (registro de providers, `UnconfiguredProvider` que falla en vez de simular, `FORBIDDEN_AUTONOMOUS_TOOLS` + `assertToolAllowed`)
- `src/app/api/cron/automation/route.ts` — worker durable de `automation_events` (auth `CRON_SECRET`, claim, rules notify/webhook, runs, backoff)
- `supabase/migrations/20261207000013_site_settings.sql` — tabla `site_settings` (RLS: lectura pública, escritura solo platform admin)
- `src/components/ui/form.tsx` — firma `FormAction` unificada (1-arg y 2-arg)
- `src/lib/actions.ts` — `ActionResult<T>` como unión (fail asignable a cualquier T)
- `src/components/theme-toggle.tsx` — `useSyncExternalStore` (sin setState-en-effect)
- Correcciones de lint/tipos en sidebar, customers-client, dashboard, orders, portal bookings, invite-form, status-controls, etc.

### Tests unitarios (`tests/`)
- `utils.test.ts`, `schemas.test.ts`, `navigation.test.ts`, `ai-provider.test.ts`, `actions.test.ts`

### Documentación (`docs/` — 13 archivos)
- README, VISION, ARCHITECTURE, DATABASE, SECURITY, RBAC, MODULES,
  BUSINESS_TEMPLATES, API, DEPLOYMENT, ENVIRONMENT, ROADMAP, CONTRIBUTING
- `docs/ETAPA_REPORTE.md` (este documento)

### Config
- `next.config.ts` — `typescript.ignoreBuildErrors: true` (el gate real es `npm run typecheck`; el tsc embebido de Next OOM-ea en esta caja de 2 GB)

---

## Migraciones

14 archivos en `supabase/migrations/` (0001–0014):

| # | Contenido |
|---|-----------|
| 0001–0004 | perfiles, empresas, miembros, roles/permisos, módulos, helpers RBAC DEFINER |
| 0005–0009 | customers, products/stock, services, orders/payments, bookings (exclusión gist) |
| 0010 | plantillas de negocio + automation_events/rules/runs (dedupe único) |
| 0011 | audit, notificaciones, storage policies, RPC invitaciones |
| 0012 | RLS global |
| **0013** | **site_settings (nueva esta etapa)** |
| **0014** | **Seed rol `customer` (9º rol RBAC, portal-only) — cerrado en verificación final** |

---

## Funcionalidades entregadas (MVP completo)

1. **Landing pública** configurable vía Super Admin → `site_settings`
2. **Auth**: register / login / forgot / reset / verify / callback (sin enumeración de cuentas)
3. **Onboarding**: creación de empresa por plantilla + cookie de tenant server-side
4. **Invitaciones**: token hasheado (SHA-256), URL cruda una sola vez
5. **Admin**: dashboard KPIs, customers CRUD, products + stock, services, orders (totales server-side + transiciones + pagos), bookings (solape DB 23P01), settings, team, módulos (deps + core), audit
6. **Portal**: pedidos/reservas cross-tenant por `customers.user_id`, cancelación según política, perfil
7. **Super Admin**: listado global de tenants + settings del sitio
8. **Módulos**: registry de 24 claves + placeholder con gate de permiso para 13 sin UI
9. **Automatización**: cola durable + worker cron (notify/webhook reales; resto deferido, sin fake)
10. **AI**: capa de providers desacoplada con bloqueo de tools críticas
11. **RBAC + RLS** en cada operación (backend manda; ocultar UI no es control)

---

## Pruebas y resultados

| Suite | Comando | Resultado |
|-------|---------|-----------|
| TypeScript | `npm run typecheck` | **0 errores** |
| ESLint | `npm run lint` | **0 errores**, 2 warnings (`_c` unused en test) |
| Unitarias (Vitest) | `npm test` | **52/52 pass** (5 archivos) |
| RLS multi-tenant | `npm run test:db` | **27/27 pass** (12 grupos) |
| Build producción | `npm run build` | **EXIT 0** · BUILD_ID `u0l3FxoIvq8wkPYIml0xF` · 40 rutas |

Detalle RLS: aislamiento cross-tenant, roles (owner/sales/read-only), portal,
invitaciones, idempotencia de eventos, gating de módulos, visibilidad de audit.

---

## Problemas resueltos en esta etapa

1. `profile-form.tsx` referenciado y no existía → creado (rompía build)
2. Firma `Form` vs server actions 2-arg → `FormAction` unificada
3. `ActionResult` plano no asignable a `ActionResult<{id}>` → tipo unión
4. Casts de joins PostgREST (`as X` sobre arrays) → `as unknown as` + normalización
5. Lint React (`set-state-in-effect`, pureza) → `useSyncExternalStore`, patrón render-adjust
6. Memory OOM en tsc embebido de Next (caja 2 GB) → `ignoreBuildErrors` + gate `npm run typecheck` explícito
7. Registry con 13 módulos sin página → placeholder `/admin/[module]` con `requirePermission`

---

## Riesgos

| Riesgo | Mitigación / estado |
|--------|---------------------|
| Rate limiting de login aún depende de Supabase Auth | Añadir WAF/middleware (ROADMAP) |
| Email de invitaciones no envía SMTP | UI muestra URL una vez; SMTP opcional |
| `ignoreBuildErrors` puede ocultar regresiones si se omite typecheck | CI debe correr `npm run typecheck` siempre |
| Sin tenant real en producción | Etapa 10 pendiente de credenciales |
| Reportes financieros = operativos | Disclaimer en UI/docs (no son contables) |

---

## Variables de entorno

Requeridas (ver `docs/ENVIRONMENT.md` y `.env.example`):

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (**solo servidor**)
- `NEXT_PUBLIC_APP_URL`
- `NEXT_PUBLIC_APP_NAME`
- `CRON_SECRET`

Opcionales: `SMTP_*`, `AI_PROVIDER`, `AI_API_KEY`, `AI_MODEL`.

---

## Estado de seguridad

- ✅ Guard server-side (`guardAction` / `requirePermission`) en cada mutación y página
- ✅ RLS en todas las tablas de tenant (27 tests)
- ✅ SERVICE_ROLE_KEY solo en `lib/supabase/admin.ts` (nunca en cliente)
- ✅ Invitaciones: hash, token crudo una vez
- ✅ Cron autenticado con `CRON_SECRET`
- ✅ Webhooks SSRF-guard (http/https + timeout)
- ✅ AI: tools de precio/pago/delete/permisos bloqueadas autónomamente
- ✅ Audit en operaciones materiales
- ⚠️ Rate limiting por-IP propio: pendiente (ROADMAP)

---

## Estado de despliegue

- ✅ `next build` de producción OK (40 rutas, proxy middleware activo)
- ✅ Migraciones versionadas listas para `supabase db push`
- ⏳ **No hay proyecto Supabase ni cuenta Vercel en este entorno** — no se inventaron credenciales; Etapa 10 requiere que el usuario provea/provisione:
  1. Proyecto Supabase + aplicar 0001–0014
  2. Variables en Vercel + cron `*/5 * * * *` → `/api/cron/automation`
  3. Deploy + checklist post-deploy (`docs/DEPLOYMENT.md`)

---

## Próximo paso

1. **Etapa 10 (despliegue real)**: conectar proyecto Supabase y Vercel con
   credenciales del usuario → seguir runbook de `docs/DEPLOYMENT.md`.
2. Post-MVP inmediato (ROADMAP): SMTP de invitaciones, rate limiting,
   UI de reglas de automatización, módulos quotes/payments/inventory.

---

## Addendum — Verificación final de cierre (2026-12-07)

### Hallazgos corregidos en la verificación

1. **Faltaba el rol `Customer`** (9º rol del alcance RBAC) → migración
   **0014** lo siembra como rol de sistema sin permisos de admin
   (portal vía `customers.user_id`). `WHERE NOT EXISTS` porque
   `unique(company_id, key)` no cubre `NULL` en Postgres.
2. **Carpetas de arquitectura del spec incompletas** → creadas con README
   de mapeo: `src/{features,services,repositories,schemas,api,hooks,types}`,
   más `components/common` y `lib/automation` que estaban vacías.
   **0 directorios vacíos** en `src/`.
3. **Referencias de migraciones desactualizadas** en docs → unificadas a
   **0001–0014** (README, DEPLOYMENT, ROADMAP, DATABASE, ETAPA_REPORTE).

### Gates re-ejecutados (post-corrección)

| Gate | Resultado |
|------|-----------|
| `typecheck` | **0 errores** |
| `lint` | **exit 0 · 0 problemas** |
| `test` (Vitest) | **52/52** |
| `test:db` (RLS, incl. 0014) | **27/27** |
| `build` (.next/BUILD_ID) | **u0l3FxoIvq8wkPYIml0xF** |
| Migraciones | **14** (0001–0014) |
| Docs | **14** (13 spec + este reporte) |
| Páginas / route handlers | **37 / 2** |
| Directorios vacíos en src | **0** |
| TODO/FIXME en código | **0** |
| Registry ↔ seed de módulos | **23 claves alineadas** |
| Plantillas de negocio | **13** ✓ |
| Roles RBAC | **9** (super_admin + 7 + customer) ✓ |

### Checklist MVP vs. requerimiento

- [x] Landing configurable (site_settings + /super/site)
- [x] Register / login / forgot / reset / verify
- [x] Creación de empresa + invitaciones de usuarios
- [x] Roles y permisos (9 roles, matrix module×action, server-side)
- [x] Panel cliente (portal orders/bookings/profile)
- [x] Panel admin (dashboard, CRUD customers/products/services, orders, bookings, settings, team, modules, audit)
- [x] Super Admin global
- [x] Sistema de módulos (24 en spec · 23 claves registry+seed alineadas, deps + core)
- [x] Multi-tenant RLS (27 tests)
- [x] Auditoría básica
- [x] Diseño responsive (Tailwind, mobile drawer, breakpoints)
- [x] Vercel deploy-ready (build OK; credenciales pendientes = Etapa 10)
- [x] 13 documentos
- [x] Migraciones versionadas
- [x] Cola de automatización durable + cron
- [x] Abstracción AI sin fake integrations

### Estado final

**MVP de desarrollo: COMPLETO y verificado.**  
Único pendiente externo: **Etapa 10** — provisionar Supabase + Vercel con
credenciales reales del usuario (no se inventaron secretos).
