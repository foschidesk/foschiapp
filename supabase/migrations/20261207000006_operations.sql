-- ============================================================
-- 0006 · Operations: orders, bookings, payments, inventory
-- ============================================================

create table public.orders (
  id             uuid primary key default gen_random_uuid(),
  company_id     uuid not null references public.companies (id) on delete cascade,
  customer_id    uuid references public.customers (id) on delete set null,
  branch_id      uuid references public.branches (id) on delete set null,
  number         bigint,                       -- per-company sequence, assigned on insert
  status         text not null default 'draft'
                   check (status in ('draft', 'pending', 'confirmed', 'preparing',
                                     'ready', 'completed', 'cancelled')),
  source         text not null default 'admin'
                   check (source in ('admin', 'portal')),
  subtotal       numeric(14,2) not null default 0 check (subtotal >= 0),
  discount_total numeric(14,2) not null default 0 check (discount_total >= 0),
  tax_total      numeric(14,2) not null default 0 check (tax_total >= 0),
  total          numeric(14,2) not null default 0 check (total >= 0),
  currency       text not null default 'ARS',
  notes          text,
  placed_by      uuid references public.profiles (id),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  cancelled_at   timestamptz,
  completed_at   timestamptz
);

create index orders_company_idx on public.orders (company_id, created_at desc);
create index orders_customer_idx on public.orders (customer_id);
create index orders_status_idx on public.orders (company_id, status);
create unique index orders_company_number_uq on public.orders (company_id, number)
  where number is not null;

create table public.order_items (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid not null references public.orders (id) on delete cascade,
  product_id  uuid references public.products (id) on delete set null,
  service_id  uuid references public.services (id) on delete set null,
  name        text not null,                   -- snapshot at time of sale
  sku         text,
  quantity    numeric(14,3) not null default 1 check (quantity > 0),
  unit_price  numeric(14,2) not null default 0 check (unit_price >= 0),
  line_total  numeric(14,2) not null default 0 check (line_total >= 0),
  created_at  timestamptz not null default now(),
  check (product_id is not null or service_id is not null)
);

create index order_items_order_idx on public.order_items (order_id);

create table public.payments (
  id          uuid primary key default gen_random_uuid(),
  company_id  uuid not null references public.companies (id) on delete cascade,
  order_id    uuid references public.orders (id) on delete cascade,
  amount      numeric(14,2) not null check (amount > 0),
  currency    text not null default 'ARS',
  method      text not null default 'cash'
                check (method in ('cash', 'card', 'transfer', 'mercado_pago', 'other')),
  status      text not null default 'completed'
                check (status in ('pending', 'completed', 'refunded')),
  reference   text,
  notes       text,
  paid_at     timestamptz not null default now(),
  created_by  uuid references public.profiles (id),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index payments_company_idx on public.payments (company_id, paid_at desc);
create index payments_order_idx on public.payments (order_id);

create table public.bookings (
  id           uuid primary key default gen_random_uuid(),
  company_id   uuid not null references public.companies (id) on delete cascade,
  customer_id  uuid not null references public.customers (id) on delete cascade,
  service_id   uuid references public.services (id) on delete set null,
  branch_id    uuid references public.branches (id) on delete set null,
  staff_member_id uuid references public.company_members (id) on delete set null,
  starts_at    timestamptz not null,
  ends_at      timestamptz not null,
  status       text not null default 'pending'
                 check (status in ('pending', 'confirmed', 'completed',
                                   'cancelled', 'no_show')),
  notes        text,
  source       text not null default 'admin'
                 check (source in ('admin', 'portal')),
  created_by   uuid references public.profiles (id),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  cancelled_at timestamptz,
  check (ends_at > starts_at)
);

create index bookings_company_idx on public.bookings (company_id, starts_at);
create index bookings_customer_idx on public.bookings (customer_id);
create index bookings_staff_idx on public.bookings (staff_member_id, starts_at);
create index bookings_status_idx on public.bookings (company_id, status);

-- Prevent overlapping bookings for the same professional.
-- Uses btree_gist so uuid equality can be part of the constraint.
create extension if not exists btree_gist;

alter table public.bookings
  add constraint bookings_no_overlap
  exclude using gist (
    company_id with =,
    coalesce(staff_member_id, '00000000-0000-0000-0000-000000000000'::uuid) with =,
    tstzrange(starts_at, ends_at) with &&
  )
  where (status in ('pending', 'confirmed'));

-- Inventory: stock movements (entries, exits, adjustments, transfers).
create table public.stock_movements (
  id             uuid primary key default gen_random_uuid(),
  company_id     uuid not null references public.companies (id) on delete cascade,
  product_id     uuid not null references public.products (id) on delete cascade,
  branch_id      uuid references public.branches (id) on delete set null,
  kind           text not null
                   check (kind in ('purchase', 'sale', 'adjustment',
                                   'transfer_in', 'transfer_out', 'return')),
  quantity       numeric(14,3) not null check (quantity <> 0),
  reason         text,
  reference_type text,
  reference_id   uuid,
  created_by     uuid references public.profiles (id),
  created_at     timestamptz not null default now()
);

create index stock_movements_company_idx on public.stock_movements
  (company_id, created_at desc);
create index stock_movements_product_idx on public.stock_movements (product_id);
