-- ============================================================
-- 0004 · Module registry, per-tenant modules & business templates
-- ============================================================

-- Central registry of available modules (platform-wide).
create table public.modules (
  key          text primary key,
  name         text not null,
  description  text,
  icon         text,
  route        text,
  category     text not null default 'general',
  dependencies text[] not null default '{}',
  is_core      boolean not null default false,
  sort_order   integer not null default 100,
  created_at   timestamptz not null default now()
);

-- Which modules are enabled for a given tenant.
create table public.company_modules (
  company_id  uuid not null references public.companies (id) on delete cascade,
  module_key  text not null references public.modules (key) on delete cascade,
  enabled     boolean not null default true,
  config      jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now(),
  primary key (company_id, module_key)
);

-- Reusable business templates (retail, gastronomy, barberia…).
create table public.business_templates (
  key              text primary key,
  name             text not null,
  description      text,
  icon             text,
  default_modules  text[] not null default '{}',
  default_settings jsonb not null default '{}'::jsonb,
  nav              jsonb not null default '[]'::jsonb,
  is_system        boolean not null default true,
  sort_order       integer not null default 100,
  created_at       timestamptz not null default now()
);

-- Optional per-tenant copy of a template applied at company creation.
create table public.company_templates (
  company_id  uuid primary key references public.companies (id) on delete cascade,
  template_key text not null references public.business_templates (key),
  applied_at  timestamptz not null default now()
);

-- Combined gate used by navigation and page guards:
-- permission granted AND module enabled for the tenant.
create or replace function public.can_access_module(
  p_company uuid,
  p_module  text
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.has_permission(p_company, p_module, 'read')
    and exists (
      select 1
      from public.company_modules cm
      where cm.company_id = p_company
        and cm.module_key = p_module
        and cm.enabled
    );
$$;

grant execute on function public.can_access_module(uuid, text) to anon, authenticated;
