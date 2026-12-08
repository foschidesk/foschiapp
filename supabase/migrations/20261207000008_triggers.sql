-- ============================================================
-- 0008 · Triggers: updated_at, profile bootstrap, order numbers
-- ============================================================

-- updated_at maintenance
create trigger set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger set_updated_at
  before update on public.companies
  for each row execute function public.set_updated_at();

create trigger set_updated_at
  before update on public.branches
  for each row execute function public.set_updated_at();

create trigger set_updated_at
  before update on public.company_members
  for each row execute function public.set_updated_at();

create trigger set_updated_at
  before update on public.customers
  for each row execute function public.set_updated_at();

create trigger set_updated_at
  before update on public.product_categories
  for each row execute function public.set_updated_at();

create trigger set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

create trigger set_updated_at
  before update on public.service_categories
  for each row execute function public.set_updated_at();

create trigger set_updated_at
  before update on public.services
  for each row execute function public.set_updated_at();

create trigger set_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

create trigger set_updated_at
  before update on public.payments
  for each row execute function public.set_updated_at();

create trigger set_updated_at
  before update on public.bookings
  for each row execute function public.set_updated_at();

create trigger set_updated_at
  before update on public.automation_rules
  for each row execute function public.set_updated_at();

create trigger set_updated_at
  before update on public.company_modules
  for each row execute function public.set_updated_at();

create trigger set_updated_at
  before update on public.ai_agents
  for each row execute function public.set_updated_at();

-- Auto-create a profile when a Supabase auth user signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name',
      split_part(coalesce(new.email, ''), '@', 1)
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Dedicated counter table for per-company sequential numbers.
create table public.company_sequences (
  company_id uuid not null references public.companies (id) on delete cascade,
  kind       text not null default 'order',
  next_value bigint not null default 1,
  primary key (company_id, kind)
);

create or replace function public.next_company_number(p_company uuid, p_kind text default 'order')
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v bigint;
begin
  insert into public.company_sequences (company_id, kind, next_value)
  values (p_company, p_kind, 1)
  on conflict (company_id, kind)
  do update set next_value = public.company_sequences.next_value + 1
  returning next_value into v;
  return v;
end;
$$;

-- Assign order.number automatically when null.
create or replace function public.orders_assign_number()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.number is null then
    new.number := public.next_company_number(new.company_id, 'order');
  end if;
  return new;
end;
$$;

create trigger orders_assign_number
  before insert on public.orders
  for each row execute function public.orders_assign_number();

-- Keep products.stock_qty in sync with stock_movements (running balance).
create or replace function public.apply_stock_movement()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.products
  set stock_qty = stock_qty + new.quantity
  where id = new.product_id;
  return new;
end;
$$;

create trigger apply_stock_movement
  after insert on public.stock_movements
  for each row execute function public.apply_stock_movement();
