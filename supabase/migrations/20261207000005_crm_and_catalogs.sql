-- ============================================================
-- 0005 · CRM & catalogs: customers, categories, products, services
-- ============================================================

create table public.customers (
  id          uuid primary key default gen_random_uuid(),
  company_id  uuid not null references public.companies (id) on delete cascade,
  -- Optional link to an authenticated portal user.
  user_id     uuid references public.profiles (id) on delete set null,
  first_name  text not null,
  last_name   text not null default '',
  email       text,
  phone       text,
  tax_id      text,
  notes       text,
  tags        text[] not null default '{}',
  status      text not null default 'active'
                check (status in ('lead', 'active', 'inactive')),
  created_by  uuid references public.profiles (id),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted_at  timestamptz
);

create index customers_company_idx on public.customers (company_id)
  where deleted_at is null;
create index customers_user_idx on public.customers (user_id)
  where user_id is not null;
create index customers_search_idx on public.customers
  using gin (to_tsvector('simple',
    coalesce(first_name,'') || ' ' || coalesce(last_name,'') || ' ' || coalesce(email,'')));
create unique index customers_company_email_uq on public.customers (company_id, lower(email))
  where email is not null and deleted_at is null;

create table public.product_categories (
  id          uuid primary key default gen_random_uuid(),
  company_id  uuid not null references public.companies (id) on delete cascade,
  name        text not null,
  slug        text not null,
  parent_id   uuid references public.product_categories (id) on delete set null,
  sort_order  integer not null default 100,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted_at  timestamptz,
  unique (company_id, slug)
);

create index product_categories_company_idx on public.product_categories (company_id)
  where deleted_at is null;

create table public.products (
  id             uuid primary key default gen_random_uuid(),
  company_id     uuid not null references public.companies (id) on delete cascade,
  category_id    uuid references public.product_categories (id) on delete set null,
  name           text not null,
  description    text,
  sku            text,
  brand          text,
  price          numeric(14,2) not null default 0 check (price >= 0),
  cost           numeric(14,2) not null default 0 check (cost >= 0),
  currency       text not null default 'ARS',
  stock_qty      numeric(14,3) not null default 0,
  low_stock_threshold numeric(14,3) not null default 0,
  track_stock    boolean not null default true,
  is_active      boolean not null default true,
  is_featured    boolean not null default false,
  image_url      text,
  created_by     uuid references public.profiles (id),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  deleted_at     timestamptz
);

create index products_company_idx on public.products (company_id)
  where deleted_at is null;
create index products_sku_idx on public.products (company_id, sku)
  where sku is not null and deleted_at is null;
create unique index products_company_sku_uq on public.products (company_id, upper(sku))
  where sku is not null and deleted_at is null;
create index products_search_idx on public.products
  using gin (to_tsvector('simple',
    coalesce(name,'') || ' ' || coalesce(sku,'') || ' ' || coalesce(brand,'')));
create index products_low_stock_idx on public.products (company_id)
  where track_stock and deleted_at is null;

create table public.service_categories (
  id          uuid primary key default gen_random_uuid(),
  company_id  uuid not null references public.companies (id) on delete cascade,
  name        text not null,
  slug        text not null,
  sort_order  integer not null default 100,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted_at  timestamptz,
  unique (company_id, slug)
);

create index service_categories_company_idx on public.service_categories (company_id)
  where deleted_at is null;

create table public.services (
  id             uuid primary key default gen_random_uuid(),
  company_id     uuid not null references public.companies (id) on delete cascade,
  category_id    uuid references public.service_categories (id) on delete set null,
  name           text not null,
  description    text,
  duration_min   integer not null default 30 check (duration_min > 0),
  price          numeric(14,2) not null default 0 check (price >= 0),
  currency       text not null default 'ARS',
  requirements   text,
  is_active      boolean not null default true,
  created_by     uuid references public.profiles (id),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  deleted_at     timestamptz
);

create index services_company_idx on public.services (company_id)
  where deleted_at is null;

-- Which professionals (members) can perform each service.
create table public.service_staff (
  service_id  uuid not null references public.services (id) on delete cascade,
  member_id   uuid not null references public.company_members (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (service_id, member_id)
);
