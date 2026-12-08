-- ============================================================
-- 0003 · RBAC: permissions, roles, memberships & helpers
-- ============================================================

-- Catalog of (module, action) permissions. Seeded in 0009.
create table public.permissions (
  id          uuid primary key default gen_random_uuid(),
  module      text not null,
  action      text not null,
  description text,
  unique (module, action)
);

-- Roles: system roles have company_id IS NULL (shared by all tenants).
-- Company custom roles set company_id (future-proofing; MVP uses system roles).
create table public.roles (
  id          uuid primary key default gen_random_uuid(),
  company_id  uuid references public.companies (id) on delete cascade,
  key         text not null,
  name        text not null,
  description text,
  is_system   boolean not null default false,
  is_owner    boolean not null default false,
  created_at  timestamptz not null default now(),
  unique (company_id, key)
);

create table public.role_permissions (
  role_id       uuid not null references public.roles (id) on delete cascade,
  permission_id uuid not null references public.permissions (id) on delete cascade,
  primary key (role_id, permission_id)
);

create table public.company_members (
  id          uuid primary key default gen_random_uuid(),
  company_id  uuid not null references public.companies (id) on delete cascade,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  role_id     uuid not null references public.roles (id),
  status      text not null default 'active'
                check (status in ('active', 'invited', 'suspended')),
  invited_by  uuid references public.profiles (id),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (company_id, user_id)
);

create index company_members_user_idx on public.company_members (user_id)
  where status = 'active';

-- Deferred FK: invitations.role_id -> roles.id
alter table public.invitations
  add constraint invitations_role_fk
  foreign key (role_id) references public.roles (id);

-- ------------------------------------------------------------
-- Helper functions (SECURITY DEFINER to avoid RLS recursion).
-- All of them read the caller from auth.uid() — never from input.
-- ------------------------------------------------------------

create or replace function public.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select p.is_platform_admin from public.profiles p where p.id = auth.uid()),
    false
  );
$$;

create or replace function public.is_member_of(p_company uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.company_members m
    where m.company_id = p_company
      and m.user_id = auth.uid()
      and m.status = 'active'
  );
$$;

create or replace function public.has_permission(
  p_company uuid,
  p_module  text,
  p_action  text
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    public.is_platform_admin()
    or exists (
      select 1
      from public.company_members m
      join public.role_permissions rp on rp.role_id = m.role_id
      join public.permissions perm
        on perm.id = rp.permission_id
       and perm.module = p_module
       and perm.action = p_action
      where m.company_id = p_company
        and m.user_id = auth.uid()
        and m.status = 'active'
    );
$$;

grant execute on function public.is_platform_admin() to anon, authenticated;
grant execute on function public.is_member_of(uuid) to anon, authenticated;
grant execute on function public.has_permission(uuid, text, text) to anon, authenticated;
