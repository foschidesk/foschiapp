-- ============================================================
-- 0002 · Identity, tenancy & branches
-- ============================================================

-- Mirrors auth.users for display data + platform flags.
create table public.profiles (
  id                 uuid primary key references auth.users (id) on delete cascade,
  email              text,
  full_name          text,
  phone              text,
  avatar_url         text,
  is_platform_admin  boolean not null default false,
  locale             text not null default 'es-AR',
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

-- The tenant. Every business table references companies.id.
create table public.companies (
  id                   uuid primary key default gen_random_uuid(),
  slug                 text not null unique
                         check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name                 text not null,
  legal_name           text,
  email                text,
  phone                text,
  website              text,
  country              text not null default 'AR',
  currency             text not null default 'ARS',
  timezone             text not null default 'America/Argentina/Buenos_Aires',
  locale               text not null default 'es-AR',
  logo_url             text,
  primary_color        text not null default '#4f46e5'
                         check (primary_color ~ '^#[0-9a-fA-F]{6}$'),
  status               text not null default 'active'
                         check (status in ('active', 'suspended')),
  -- Free-form commercial settings (payment methods, cancellation window…)
  settings             jsonb not null default '{}'::jsonb,
  booking_cancel_hours integer not null default 24 check (booking_cancel_hours >= 0),
  created_by           uuid references public.profiles (id),
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  deleted_at           timestamptz
);

create index companies_deleted_at_idx on public.companies (deleted_at)
  where deleted_at is null;

create table public.branches (
  id          uuid primary key default gen_random_uuid(),
  company_id  uuid not null references public.companies (id) on delete cascade,
  name        text not null,
  address     text,
  phone       text,
  email       text,
  is_default  boolean not null default false,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted_at  timestamptz,
  unique (company_id, name)
);

create index branches_company_idx on public.branches (company_id)
  where deleted_at is null;

-- Platform-level invitation (team membership or portal access).
create table public.invitations (
  id           uuid primary key default gen_random_uuid(),
  company_id   uuid not null references public.companies (id) on delete cascade,
  email        text not null,
  kind         text not null check (kind in ('member', 'portal')),
  role_id      uuid,                       -- FK added in 0003 (roles table)
  token_hash   text not null unique,
  invited_by   uuid references public.profiles (id),
  expires_at   timestamptz not null default now() + interval '7 days',
  accepted_at  timestamptz,
  accepted_by  uuid references public.profiles (id),
  created_at   timestamptz not null default now()
);

create index invitations_email_idx on public.invitations (lower(email))
  where accepted_at is null;

create index invitations_company_idx on public.invitations (company_id)
  where accepted_at is null;
