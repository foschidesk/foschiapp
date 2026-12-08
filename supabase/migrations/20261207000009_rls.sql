-- ============================================================
-- 0009 · Row Level Security — multi-tenant isolation
--
-- Pattern used everywhere:
--   SELECT  → member of the row's company (or platform admin)
--             with the matching read permission where applicable
--   INSERT  → caller must be an active member with `create`
--   UPDATE  → caller must be an active member with `update`
--   DELETE  → caller must be an active member with `delete`
-- Portal users access their own rows via customers.user_id links.
-- ============================================================

alter table public.profiles            enable row level security;
alter table public.companies           enable row level security;
alter table public.branches            enable row level security;
alter table public.invitations         enable row level security;
alter table public.permissions         enable row level security;
alter table public.roles               enable row level security;
alter table public.role_permissions    enable row level security;
alter table public.company_members     enable row level security;
alter table public.modules             enable row level security;
alter table public.company_modules     enable row level security;
alter table public.business_templates  enable row level security;
alter table public.company_templates   enable row level security;
alter table public.customers           enable row level security;
alter table public.product_categories  enable row level security;
alter table public.products            enable row level security;
alter table public.service_categories  enable row level security;
alter table public.services            enable row level security;
alter table public.service_staff       enable row level security;
alter table public.orders              enable row level security;
alter table public.order_items         enable row level security;
alter table public.payments            enable row level security;
alter table public.bookings            enable row level security;
alter table public.stock_movements     enable row level security;
alter table public.audit_logs          enable row level security;
alter table public.notifications       enable row level security;
alter table public.automation_rules    enable row level security;
alter table public.automation_events   enable row level security;
alter table public.automation_runs     enable row level security;
alter table public.ai_agents           enable row level security;
alter table public.ai_logs             enable row level security;
alter table public.company_sequences   enable row level security;
alter table public.company_sequences   force row level security; -- definer-only

-- ---------- profiles ----------
create policy profiles_select on public.profiles
  for select using (
    id = auth.uid()
    or public.is_platform_admin()
    -- members of a shared company can see each other
    or exists (
      select 1 from public.company_members m1
      join public.company_members m2 on m1.company_id = m2.company_id
      where m1.user_id = auth.uid() and m1.status = 'active'
        and m2.user_id = profiles.id
    )
  );

create policy profiles_update on public.profiles
  for update using (id = auth.uid())
  with check (id = auth.uid());

-- ---------- companies ----------
create policy companies_select on public.companies
  for select using (
    deleted_at is null
    and (public.is_member_of(id) or public.is_platform_admin())
  );

create policy companies_update on public.companies
  for update using (public.has_permission(id, 'settings', 'manage'))
  with check (public.is_member_of(id));

-- Company creation happens through SECURITY DEFINER RPCs (0010), not direct INSERT.

-- ---------- branches ----------
create policy branches_all on public.branches
  for all using (public.has_permission(company_id, 'settings', 'manage'))
  with check (public.has_permission(company_id, 'settings', 'manage'));

create policy branches_read on public.branches
  for select using (public.is_member_of(company_id));

-- ---------- invitations ----------
-- Only invited members see their own pending invitations (pre-auth token
-- validation is done by the accept RPC which is SECURITY DEFINER).
create policy invitations_select on public.invitations
  for select using (
    public.has_permission(company_id, 'team', 'manage')
    or (accepted_at is null and lower(email) =
        lower(coalesce((select email from public.profiles where id = auth.uid()), '')))
  );

create policy invitations_manage on public.invitations
  for all using (public.has_permission(company_id, 'team', 'manage'))
  with check (public.has_permission(company_id, 'team', 'manage'));

-- ---------- permissions / roles / role_permissions (read-only catalog) ----------
create policy permissions_read on public.permissions
  for select using (true);

create policy roles_read on public.roles
  for select using (company_id is null or public.is_member_of(company_id));

create policy role_permissions_read on public.role_permissions
  for select using (true);

-- ---------- company_members ----------
create policy members_select on public.company_members
  for select using (
    public.is_member_of(company_id)
    or public.is_platform_admin()
    or user_id = auth.uid()
  );

create policy members_manage on public.company_members
  for all using (public.has_permission(company_id, 'team', 'manage'))
  with check (public.has_permission(company_id, 'team', 'manage'));

-- ---------- modules / templates ----------
create policy modules_read on public.modules
  for select using (true);

create policy company_modules_select on public.company_modules
  for select using (public.is_member_of(company_id) or public.is_platform_admin());

create policy company_modules_manage on public.company_modules
  for all using (public.has_permission(company_id, 'modules', 'manage'))
  with check (public.has_permission(company_id, 'modules', 'manage'));

create policy business_templates_read on public.business_templates
  for select using (true);

create policy company_templates_select on public.company_templates
  for select using (public.is_member_of(company_id) or public.is_platform_admin());

create policy company_templates_insert on public.company_templates
  for insert with check (public.has_permission(company_id, 'settings', 'manage'));

-- ---------- customers ----------
create policy customers_select on public.customers
  for select using (
    (public.has_permission(company_id, 'customers', 'read') and deleted_at is null)
    or user_id = auth.uid()          -- portal owner
    or public.is_platform_admin()
  );

create policy customers_insert on public.customers
  for insert with check (
    public.has_permission(company_id, 'customers', 'create')
    and deleted_at is null
  );

create policy customers_update on public.customers
  for update using (public.has_permission(company_id, 'customers', 'update'))
  with check (public.has_permission(company_id, 'customers', 'update'));

create policy customers_delete on public.customers
  for delete using (public.has_permission(company_id, 'customers', 'delete'));

-- ---------- product categories ----------
create policy product_categories_select on public.product_categories
  for select using (
    (deleted_at is null and public.is_member_of(company_id))
    or public.is_platform_admin()
  );

create policy product_categories_manage on public.product_categories
  for all using (public.has_permission(company_id, 'products', 'update'))
  with check (public.has_permission(company_id, 'products', 'create'));

-- ---------- products ----------
create policy products_select on public.products
  for select using (
    (deleted_at is null and public.is_member_of(company_id))
    or public.is_platform_admin()
  );

create policy products_insert on public.products
  for insert with check (
    public.has_permission(company_id, 'products', 'create')
    and deleted_at is null
  );

create policy products_update on public.products
  for update using (public.has_permission(company_id, 'products', 'update'))
  with check (public.has_permission(company_id, 'products', 'update'));

create policy products_delete on public.products
  for delete using (public.has_permission(company_id, 'products', 'delete'));

-- ---------- service categories ----------
create policy service_categories_select on public.service_categories
  for select using (
    (deleted_at is null and public.is_member_of(company_id))
    or public.is_platform_admin()
  );

create policy service_categories_manage on public.service_categories
  for all using (public.has_permission(company_id, 'services', 'update'))
  with check (public.has_permission(company_id, 'services', 'create'));

-- ---------- services ----------
create policy services_select on public.services
  for select using (
    (deleted_at is null and public.is_member_of(company_id))
    or public.is_platform_admin()
  );

create policy services_insert on public.services
  for insert with check (
    public.has_permission(company_id, 'services', 'create')
    and deleted_at is null
  );

create policy services_update on public.services
  for update using (public.has_permission(company_id, 'services', 'update'))
  with check (public.has_permission(company_id, 'services', 'update'));

create policy services_delete on public.services
  for delete using (public.has_permission(company_id, 'services', 'delete'));

-- ---------- service_staff ----------
create policy service_staff_select on public.service_staff
  for select using (
    exists (
      select 1 from public.services s
      where s.id = service_staff.service_id
        and public.is_member_of(s.company_id)
    )
  );

create policy service_staff_manage on public.service_staff
  for all using (
    exists (
      select 1 from public.services s
      where s.id = service_staff.service_id
        and public.has_permission(s.company_id, 'services', 'update')
    )
  )
  with check (
    exists (
      select 1 from public.services s
      where s.id = service_staff.service_id
        and public.has_permission(s.company_id, 'services', 'update')
    )
  );

-- ---------- orders ----------
create policy orders_select on public.orders
  for select using (
    public.has_permission(company_id, 'orders', 'read')
    or public.is_platform_admin()
    -- portal customer sees own orders
    or (source = 'portal' and exists (
      select 1 from public.customers c
      where c.id = orders.customer_id and c.user_id = auth.uid()
    ))
  );

create policy orders_insert on public.orders
  for insert with check (
    (public.has_permission(company_id, 'orders', 'create') and source = 'admin')
    or (source = 'portal' and exists (
      select 1 from public.customers c
      where c.id = orders.customer_id and c.user_id = auth.uid()
    ))
  );

create policy orders_update on public.orders
  for update using (
    public.has_permission(company_id, 'orders', 'update')
    or public.is_platform_admin()
  )
  with check (public.is_member_of(company_id));

create policy orders_delete on public.orders
  for delete using (public.has_permission(company_id, 'orders', 'delete'));

-- ---------- order_items ----------
create policy order_items_select on public.order_items
  for select using (
    exists (
      select 1 from public.orders o
      where o.id = order_items.order_id
        and (public.has_permission(o.company_id, 'orders', 'read')
             or (o.source = 'portal' and exists (
               select 1 from public.customers c
               where c.id = o.customer_id and c.user_id = auth.uid()
             )))
    )
  );

create policy order_items_manage on public.order_items
  for all using (
    exists (
      select 1 from public.orders o
      where o.id = order_items.order_id
        and (public.has_permission(o.company_id, 'orders', 'create')
             or public.has_permission(o.company_id, 'orders', 'update'))
    )
  )
  with check (
    exists (
      select 1 from public.orders o
      where o.id = order_items.order_id
        and (public.has_permission(o.company_id, 'orders', 'create')
             or public.has_permission(o.company_id, 'orders', 'update'))
    )
  );

-- ---------- payments ----------
create policy payments_select on public.payments
  for select using (
    public.has_permission(company_id, 'payments', 'read')
    or public.is_platform_admin()
    or exists (
      select 1 from public.orders o
      where o.id = payments.order_id
        and exists (
          select 1 from public.customers c
          where c.id = o.customer_id and c.user_id = auth.uid()
        )
    )
  );

create policy payments_insert on public.payments
  for insert with check (public.has_permission(company_id, 'payments', 'create'));

create policy payments_update on public.payments
  for update using (public.has_permission(company_id, 'payments', 'update'))
  with check (public.has_permission(company_id, 'payments', 'update'));

-- ---------- bookings ----------
create policy bookings_select on public.bookings
  for select using (
    public.has_permission(company_id, 'bookings', 'read')
    or public.is_platform_admin()
    or exists (
      select 1 from public.customers c
      where c.id = bookings.customer_id and c.user_id = auth.uid()
    )
  );

create policy bookings_insert on public.bookings
  for insert with check (
    (public.has_permission(company_id, 'bookings', 'create') and source = 'admin')
    or (source = 'portal' and exists (
      select 1 from public.customers c
      where c.id = bookings.customer_id and c.user_id = auth.uid()
    ))
  );

create policy bookings_update on public.bookings
  for update using (
    public.has_permission(company_id, 'bookings', 'update')
    or public.is_platform_admin()
    or exists (
      select 1 from public.customers c
      where c.id = bookings.customer_id and c.user_id = auth.uid()
    )
  )
  with check (public.is_member_of(company_id) or source = 'portal');

create policy bookings_delete on public.bookings
  for delete using (public.has_permission(company_id, 'bookings', 'delete'));

-- ---------- stock_movements ----------
create policy stock_movements_select on public.stock_movements
  for select using (public.is_member_of(company_id) or public.is_platform_admin());

create policy stock_movements_insert on public.stock_movements
  for insert with check (public.has_permission(company_id, 'inventory', 'create'));

-- ---------- audit_logs (append-only for members; read via permission) ----------
create policy audit_logs_select on public.audit_logs
  for select using (
    (company_id is not null and public.has_permission(company_id, 'audit', 'read'))
    or public.is_platform_admin()
  );

create policy audit_logs_insert on public.audit_logs
  for insert with check (
    company_id is null and auth.uid() = actor_id  -- platform-level events
    or public.is_member_of(company_id)
  );

-- ---------- notifications ----------
create policy notifications_select on public.notifications
  for select using (user_id = auth.uid());

create policy notifications_insert on public.notifications
  for insert with check (user_id = auth.uid());

create policy notifications_update on public.notifications
  for update using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy notifications_delete on public.notifications
  for delete using (user_id = auth.uid());

-- ---------- automation ----------
create policy automation_rules_select on public.automation_rules
  for select using (public.is_member_of(company_id));

create policy automation_rules_manage on public.automation_rules
  for all using (public.has_permission(company_id, 'automations', 'manage'))
  with check (public.has_permission(company_id, 'automations', 'manage'));

create policy automation_events_select on public.automation_events
  for select using (public.is_member_of(company_id));

create policy automation_events_insert on public.automation_events
  for insert with check (public.is_member_of(company_id));

create policy automation_runs_select on public.automation_runs
  for select using (
    exists (
      select 1 from public.automation_events e
      where e.id = automation_runs.event_id
        and public.is_member_of(e.company_id)
    )
  );

-- ---------- AI ----------
create policy ai_agents_select on public.ai_agents
  for select using (public.is_member_of(company_id));

create policy ai_agents_manage on public.ai_agents
  for all using (public.has_permission(company_id, 'ai', 'manage'))
  with check (public.has_permission(company_id, 'ai', 'manage'));

create policy ai_logs_select on public.ai_logs
  for select using (public.has_permission(company_id, 'ai', 'read'));

create policy ai_logs_insert on public.ai_logs
  for insert with check (public.is_member_of(company_id));

-- company_sequences: no policies (only SECURITY DEFINER functions touch it).

-- ---------- Grants (Supabase default roles) ----------
grant usage on schema public to anon, authenticated, service_role;
grant usage, select on all sequences in schema public to anon, authenticated, service_role;
grant select on all tables in schema public to authenticated;
grant select on all tables in schema public to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on all functions in schema public to anon, authenticated, service_role;
