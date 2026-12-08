-- ============================================================
-- 0013 · Platform site settings (landing configuration)
-- ============================================================

create table if not exists public.site_settings (
  key        text primary key,
  value      text not null default '',
  updated_by uuid references public.profiles (id),
  updated_at timestamptz not null default now()
);

alter table public.site_settings enable row level security;

-- Read: everyone (public landing). Write: platform admins only.
create policy site_settings_read on public.site_settings
  for select using (true);

create policy site_settings_write on public.site_settings
  for all using (public.is_platform_admin())
  with check (public.is_platform_admin());

insert into public.site_settings (key, value) values
  ('hero_title', 'El sistema operativo para tu negocio'),
  ('hero_subtitle', 'Configurable a tu rubro: clientes, productos, servicios, pedidos y reservas en un solo lugar.'),
  ('contact_email', 'hola@foschidesk.dev'),
  ('footer_text', 'Plataforma empresarial universal')
on conflict (key) do nothing;
