-- ============================================================
-- 0014 · Seed "Customer" role (9th RBAC role)
--
-- Portal-only role: grants NO admin module permissions.
-- Portal visibility is driven by customers.user_id linkage
-- (and company_members when a customer is also a teammate).
-- Kept in the roles catalog so invitations and the roles UI
-- can reference it explicitly.
--
-- Note: roles has unique (company_id, key) with company_id NULL for
-- system roles; Postgres treats NULLs as distinct, so we guard with
-- WHERE NOT EXISTS instead of ON CONFLICT.
-- ============================================================

insert into public.roles (key, name, description, is_system, is_owner)
select 'customer', 'Cliente',
       'Rol de portal: sin acceso al panel de administración.',
       true, false
where not exists (
  select 1 from public.roles where key = 'customer' and company_id is null
);
