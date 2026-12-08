-- ============================================================
-- 0007 · Audit, notifications & automation event queue
-- ============================================================

create table public.audit_logs (
  id          bigint generated always as identity primary key,
  company_id  uuid references public.companies (id) on delete cascade,
  actor_id    uuid references public.profiles (id) on delete set null,
  action      text not null,                   -- e.g. "customer.created"
  entity_type text not null,
  entity_id   uuid,
  before_data jsonb,
  after_data  jsonb,
  ip          inet,
  user_agent  text,
  created_at  timestamptz not null default now()
);

create index audit_logs_company_idx on public.audit_logs
  (company_id, created_at desc);
create index audit_logs_entity_idx on public.audit_logs
  (entity_type, entity_id);

create table public.notifications (
  id          uuid primary key default gen_random_uuid(),
  company_id  uuid references public.companies (id) on delete cascade,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  title       text not null,
  body        text,
  kind        text not null default 'info'
                check (kind in ('info', 'success', 'warning', 'error')),
  link        text,
  read_at     timestamptz,
  created_at  timestamptz not null default now()
);

create index notifications_user_idx on public.notifications
  (user_id, created_at desc) where read_at is null;

-- Durable automation queue: processed by a worker (Vercel Cron),
-- never by in-memory state. Idempotency via unique dedupe_key.
create table public.automation_rules (
  id          uuid primary key default gen_random_uuid(),
  company_id  uuid not null references public.companies (id) on delete cascade,
  event       text not null,
  action      text not null check (action in (
                'notify', 'email', 'webhook', 'task',
                'update_status', 'reminder', 'ai_agent'
              )),
  config      jsonb not null default '{}'::jsonb,
  enabled     boolean not null default true,
  created_by  uuid references public.profiles (id),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index automation_rules_company_event_idx
  on public.automation_rules (company_id, event) where enabled;

create table public.automation_events (
  id            uuid primary key default gen_random_uuid(),
  company_id    uuid not null references public.companies (id) on delete cascade,
  event         text not null,
  payload       jsonb not null default '{}'::jsonb,
  dedupe_key    text,
  status        text not null default 'pending'
                  check (status in ('pending', 'processing',
                                    'done', 'failed', 'skipped')),
  attempts      integer not null default 0,
  max_attempts  integer not null default 5,
  next_attempt_at timestamptz not null default now(),
  last_error    text,
  processed_at  timestamptz,
  created_at    timestamptz not null default now()
);

create index automation_events_pending_idx
  on public.automation_events (next_attempt_at)
  where status in ('pending', 'processing');
-- Idempotency: one event per dedupe key (when provided).
create unique index automation_events_dedupe_uq
  on public.automation_events (company_id, dedupe_key)
  where dedupe_key is not null;

create table public.automation_runs (
  id            uuid primary key default gen_random_uuid(),
  event_id      uuid not null references public.automation_events (id) on delete cascade,
  rule_id       uuid references public.automation_rules (id) on delete set null,
  action        text not null,
  status        text not null check (status in ('ok', 'error', 'skipped')),
  detail        text,
  created_at    timestamptz not null default now()
);

create index automation_runs_event_idx on public.automation_runs (event_id);

-- AI layer: per-tenant agent configuration + usage accounting.
create table public.ai_agents (
  id              uuid primary key default gen_random_uuid(),
  company_id      uuid not null references public.companies (id) on delete cascade,
  key             text not null,              -- 'customer_assistant' | 'admin_assistant'
  enabled         boolean not null default false,
  instructions    text,
  context         jsonb not null default '{}'::jsonb,
  allowed_tools   text[] not null default '{}',
  monthly_limit   integer not null default 100,
  used_this_month integer not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (company_id, key)
);

create table public.ai_logs (
  id          bigint generated always as identity primary key,
  company_id  uuid not null references public.companies (id) on delete cascade,
  agent_key   text not null,
  provider    text,
  model       text,
  prompt_tokens     integer,
  completion_tokens integer,
  approved    boolean,                          -- human approval when required
  action_taken text,
  created_at  timestamptz not null default now()
);

create index ai_logs_company_idx on public.ai_logs (company_id, created_at desc);
