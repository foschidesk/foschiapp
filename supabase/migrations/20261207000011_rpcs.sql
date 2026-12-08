-- ============================================================
-- 0011 · RPCs: company creation, invitation acceptance
-- SECURITY DEFINER so multi-row onboarding is atomic and RLS-safe.
-- ============================================================

-- Create a company and make the caller its owner in one transaction.
-- Applies a business template (modules + settings) when provided.
create or replace function public.create_company(
  p_name         text,
  p_slug         text,
  p_template     text default 'custom',
  p_currency     text default 'ARS',
  p_timezone     text default 'America/Argentina/Buenos_Aires'
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_company_id uuid;
  v_owner_role_id uuid;
  v_modules text[];
  v_settings jsonb;
  v_branch_id uuid;
begin
  if v_user is null then
    raise exception 'not_authenticated';
  end if;

  if p_name is null or length(trim(p_name)) < 2 then
    raise exception 'invalid_name';
  end if;

  if p_slug is null or p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then
    raise exception 'invalid_slug';
  end if;

  -- Platform admins create companies too, but a normal user creating a
  -- company must not exist in a suspended state, etc. Basic validation:
  if exists (select 1 from public.companies c where c.slug = p_slug) then
    raise exception 'slug_taken';
  end if;

  select coalesce(
    (select default_modules from public.business_templates where key = p_template),
    array['dashboard','customers','products','services','orders','bookings',
          'payments','team','settings','modules','audit']
  ),
  coalesce(
    (select default_settings from public.business_templates where key = p_template),
    '{}'::jsonb
  )
  into v_modules, v_settings;

  select id into v_owner_role_id from public.roles
  where company_id is null and key = 'business_owner';

  insert into public.companies
    (name, slug, currency, timezone, created_by,
     booking_cancel_hours, settings)
  values (
    trim(p_name), p_slug, p_currency, p_timezone, v_user,
    coalesce((v_settings ->> 'booking_cancel_hours')::int, 24),
    v_settings
  )
  returning id into v_company_id;

  insert into public.company_members (company_id, user_id, role_id, status)
  values (v_company_id, v_user, v_owner_role_id, 'active');

  -- Enable modules from template (unknown keys are filtered by FK).
  insert into public.company_modules (company_id, module_key, enabled)
  select v_company_id, m.key, true
  from public.modules m
  where m.key = any (v_modules)
  on conflict do nothing;

  insert into public.company_templates (company_id, template_key)
  values (v_company_id, p_template)
  on conflict do nothing;

  -- Default branch
  insert into public.branches (company_id, name, is_default)
  values (v_company_id, 'Principal', true)
  returning id into v_branch_id;

  -- Default AI agents (disabled until configured)
  insert into public.ai_agents (company_id, key, enabled, instructions)
  values
    (v_company_id, 'customer_assistant', false,
     'Asistente de atención al cliente. No confirmes pagos ni modifices precios.'),
    (v_company_id, 'admin_assistant', false,
     'Asistente administrativo. Solo lectura y borradores; requiere aprobación humana para acciones.');

  -- Welcome notification
  insert into public.notifications (company_id, user_id, title, body, kind, link)
  values (v_company_id, v_user,
          'Empresa creada',
          'Tu empresa "' || trim(p_name) || '" está lista. Revisá la configuración inicial.',
          'success', '/admin/settings');

  -- Audit
  insert into public.audit_logs (company_id, actor_id, action, entity_type, entity_id, after_data)
  values (v_company_id, v_user, 'company.created', 'company', v_company_id,
          jsonb_build_object('name', trim(p_name), 'slug', p_slug, 'template', p_template));

  return v_company_id;
end;
$$;

-- Accept an invitation token: joins a team or links the portal customer.
create or replace function public.accept_invitation(p_token text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_user_email text;
  v_inv public.invitations%rowtype;
  v_role_id uuid;
  v_customer_id uuid;
begin
  if v_user is null then
    raise exception 'not_authenticated';
  end if;

  select email into v_user_email from public.profiles where id = v_user;
  if v_user_email is null then
    raise exception 'no_email';
  end if;

  select * into v_inv
  from public.invitations
  where token_hash = encode(digest(p_token, 'sha256'), 'hex')
    and accepted_at is null;

  if not found then
    raise exception 'invalid_token';
  end if;
  if v_inv.expires_at < now() then
    raise exception 'expired_token';
  end if;
  if lower(v_inv.email) <> lower(v_user_email) then
    raise exception 'email_mismatch';
  end if;

  if v_inv.kind = 'member' then
    v_role_id := coalesce(v_inv.role_id,
      (select id from public.roles where company_id is null and key = 'employee'));

    insert into public.company_members (company_id, user_id, role_id, status, invited_by)
    values (v_inv.company_id, v_user, v_role_id, 'active', v_inv.invited_by)
    on conflict (company_id, user_id)
    do update set status = 'active', role_id = excluded.role_id;

    insert into public.notifications (company_id, user_id, title, body, kind, link)
    values (v_inv.company_id, v_user, 'Te uniste al equipo',
            'Ya formás parte de esta organización.', 'success', '/admin');

    insert into public.audit_logs (company_id, actor_id, action, entity_type, entity_id)
    values (v_inv.company_id, v_user, 'member.joined', 'company_member', v_user);
  else
    -- portal access: link or create the customer row
    select id into v_customer_id
    from public.customers
    where company_id = v_inv.company_id and user_id = v_user
    limit 1;

    if v_customer_id is null then
      insert into public.customers
        (company_id, user_id, first_name, last_name, email, status, created_by)
      values
        (v_inv.company_id, v_user,
         split_part(v_inv.email, '@', 1), '', v_inv.email, 'active', v_inv.invited_by)
      returning id into v_customer_id;
    end if;

    insert into public.notifications (company_id, user_id, title, body, kind, link)
    values (v_inv.company_id, v_user, 'Portal habilitado',
            'Ya podés consultar tus pedidos y reservas.', 'success', '/portal');
  end if;

  update public.invitations
  set accepted_at = now(), accepted_by = v_user
  where id = v_inv.id;

  return v_inv.company_id;
end;
$$;

-- Queue an automation event (idempotent when dedupe_key provided).
-- Used by app code right after domain actions.
create or replace function public.emit_automation_event(
  p_company  uuid,
  p_event    text,
  p_payload  jsonb default '{}'::jsonb,
  p_dedupe   text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  if not public.is_member_of(p_company) and not public.is_platform_admin() then
    raise exception 'forbidden';
  end if;

  insert into public.automation_events (company_id, event, payload, dedupe_key)
  values (p_company, p_event, p_payload, p_dedupe)
  on conflict (company_id, dedupe_key) where dedupe_key is not null
  do nothing
  returning id into v_id;

  return coalesce(v_id, (
    select id from public.automation_events
    where company_id = p_company
      and dedupe_key = p_dedupe
      and p_dedupe is not null
  ));
end;
$$;

grant execute on function public.create_company(text, text, text, text, text) to authenticated;
grant execute on function public.accept_invitation(text) to authenticated;
grant execute on function public.emit_automation_event(uuid, text, jsonb, text) to authenticated;
