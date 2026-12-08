-- ============================================================
-- 0010 · Seeds: permissions, roles, modules, business templates
-- ============================================================

-- ---------- Permissions catalog ----------
insert into public.permissions (module, action, description) values
  ('dashboard',  'read',   'Ver el dashboard'),
  ('customers',  'create', 'Crear clientes'),
  ('customers',  'read',   'Ver clientes'),
  ('customers',  'update', 'Editar clientes'),
  ('customers',  'delete', 'Eliminar clientes'),
  ('customers',  'export', 'Exportar clientes'),
  ('crm',        'read',   'Ver embudo CRM'),
  ('crm',        'update', 'Mover oportunidades'),
  ('crm',        'create', 'Crear oportunidades'),
  ('products',   'create', 'Crear productos'),
  ('products',   'read',   'Ver productos'),
  ('products',   'update', 'Editar productos'),
  ('products',   'delete', 'Eliminar productos'),
  ('products',   'export', 'Exportar productos'),
  ('services',   'create', 'Crear servicios'),
  ('services',   'read',   'Ver servicios'),
  ('services',   'update', 'Editar servicios'),
  ('services',   'delete', 'Eliminar servicios'),
  ('orders',     'create', 'Crear pedidos'),
  ('orders',     'read',   'Ver pedidos'),
  ('orders',     'update', 'Editar pedidos'),
  ('orders',     'delete', 'Eliminar pedidos'),
  ('orders',     'cancel', 'Cancelar pedidos'),
  ('orders',     'approve','Aprobar pedidos'),
  ('orders',     'export', 'Exportar pedidos'),
  ('bookings',   'create', 'Crear reservas'),
  ('bookings',   'read',   'Ver reservas'),
  ('bookings',   'update', 'Editar reservas'),
  ('bookings',   'delete', 'Eliminar reservas'),
  ('bookings',   'cancel', 'Cancelar reservas'),
  ('inventory',  'create', 'Registrar movimientos de stock'),
  ('inventory',  'read',   'Ver inventario'),
  ('inventory',  'update', 'Ajustar inventario'),
  ('inventory',  'export', 'Exportar inventario'),
  ('payments',   'create', 'Registrar pagos'),
  ('payments',   'read',   'Ver pagos'),
  ('payments',   'update', 'Editar pagos'),
  ('payments',   'export', 'Exportar pagos'),
  ('finance',    'read',   'Ver reportes financieros'),
  ('finance',    'export', 'Exportar reportes financieros'),
  ('quotes',     'create', 'Crear presupuestos'),
  ('quotes',     'read',   'Ver presupuestos'),
  ('quotes',     'update', 'Editar presupuestos'),
  ('quotes',     'approve','Aprobar presupuestos'),
  ('suppliers',  'create', 'Crear proveedores'),
  ('suppliers',  'read',   'Ver proveedores'),
  ('suppliers',  'update', 'Editar proveedores'),
  ('suppliers',  'delete', 'Eliminar proveedores'),
  ('employees',  'create', 'Crear empleados'),
  ('employees',  'read',   'Ver empleados'),
  ('employees',  'update', 'Editar empleados'),
  ('employees',  'delete', 'Eliminar empleados'),
  ('branches',   'create', 'Crear sucursales'),
  ('branches',   'read',   'Ver sucursales'),
  ('branches',   'update', 'Editar sucursales'),
  ('branches',   'delete', 'Eliminar sucursales'),
  ('documents',  'create', 'Subir documentos'),
  ('documents',  'read',   'Ver documentos'),
  ('documents',  'delete', 'Eliminar documentos'),
  ('reports',    'read',   'Ver reportes'),
  ('reports',    'export', 'Exportar reportes'),
  ('team',       'manage', 'Gestionar equipo y roles'),
  ('team',       'read',   'Ver equipo'),
  ('settings',   'manage', 'Gestionar configuración'),
  ('settings',   'read',   'Ver configuración'),
  ('modules',    'manage', 'Activar/desactivar módulos'),
  ('modules',    'read',   'Ver módulos'),
  ('audit',      'read',   'Ver auditoría'),
  ('automations','manage', 'Gestionar automatizaciones'),
  ('automations','read',   'Ver automatizaciones'),
  ('ai',         'manage', 'Configurar agentes IA'),
  ('ai',         'read',   'Ver agentes IA'),
  ('notifications','manage','Gestionar notificaciones'),
  ('notifications','read', 'Ver notificaciones');

-- ---------- System roles ----------
insert into public.roles (key, name, description, is_system, is_owner) values
  ('business_owner', 'Propietario',  'Dueño del negocio. Acceso total.', true, true),
  ('business_admin', 'Administrador', 'Administrador de empresa.',        true, false),
  ('manager',        'Gerente',      'Responsable de área.',             true, false),
  ('sales',          'Ventas',       'Equipo comercial.',                true, false),
  ('operator',       'Operador',     'Operaciones y logística.',         true, false),
  ('employee',       'Empleado',     'Empleado general.',                true, false),
  ('read_only',      'Solo lectura', 'Consulta sin edición.',            true, false);

-- Platform super admin role marker (used by platform-level grants).
insert into public.roles (key, name, description, is_system, is_owner)
values ('super_admin', 'Super Admin', 'Administración global de la plataforma.', true, false);

-- ---------- Role → permission grants ----------
-- Owner: everything
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where r.key = 'business_owner';

-- Admin: everything except nothing (full within tenant)
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where r.key = 'business_admin';

-- Manager: all operational modules, no team/settings/modules/ai management
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
join public.permissions p on p.module in (
    'dashboard','customers','crm','products','services','orders',
    'bookings','inventory','payments','finance','quotes','suppliers',
    'employees','branches','documents','reports','notifications','audit'
  )
where r.key = 'manager';

-- Sales
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
join public.permissions p on (
    (p.module = 'dashboard' and p.action = 'read')
    or (p.module in ('customers','crm','quotes') and p.action in ('create','read','update'))
    or (p.module = 'orders' and p.action in ('create','read','update','cancel','approve','export'))
    or (p.module in ('products','services') and p.action = 'read')
    or (p.module = 'bookings' and p.action in ('create','read','update','cancel'))
    or (p.module = 'payments' and p.action in ('create','read'))
    or (p.module = 'reports' and p.action = 'read')
  )
where r.key = 'sales';

-- Operator
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
join public.permissions p on (
    (p.module = 'dashboard' and p.action = 'read')
    or (p.module in ('products','services') and p.action in ('read','update'))
    or (p.module in ('orders','bookings') and p.action in ('read','update'))
    or (p.module = 'inventory' and p.action in ('create','read','update','export'))
    or (p.module = 'suppliers' and p.action in ('create','read','update'))
    or (p.module = 'documents' and p.action in ('create','read'))
    or (p.module = 'branches' and p.action = 'read')
    or (p.module = 'reports' and p.action = 'read')
  )
where r.key = 'operator';

-- Employee: read-only operational
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
join public.permissions p on (
    (p.module = 'dashboard' and p.action = 'read')
    or (p.module in ('customers','products','services','orders',
                     'bookings','documents','branches','notifications')
        and p.action = 'read')
  )
where r.key = 'employee';

-- Read Only: read across the board
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where p.action = 'read'
  and r.key = 'read_only';

-- Super Admin: platform-wide read + manage of everything (tenant data still
-- goes through explicit platform-admin checks in app code).
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where r.key = 'super_admin';

-- ---------- Module registry ----------
insert into public.modules (key, name, description, icon, route, category, dependencies, is_core, sort_order) values
  ('dashboard',     'Dashboard',       'Indicadores y actividad reciente', 'LayoutDashboard', '/admin',                'general',    '{}',                        true,  1),
  ('customers',     'Clientes',        'Gestión de clientes y prospectos', 'Users',           '/admin/customers',      'commercial','{}',                        true,  10),
  ('crm',           'CRM',             'Embudo de ventas y seguimientos',  'Funnel',          '/admin/crm',            'commercial','{"customers"}',             false, 20),
  ('products',      'Productos',       'Catálogo de productos',            'Package',         '/admin/products',       'catalog',   '{}',                        true,  30),
  ('services',      'Servicios',       'Catálogo de servicios',            'Wrench',          '/admin/services',       'catalog',   '{}',                        true,  40),
  ('orders',        'Pedidos',         'Pedidos y ventas',                 'ShoppingCart',    '/admin/orders',         'operations','{"products"}',              true,  50),
  ('bookings',      'Reservas',        'Agenda y turnos',                  'Calendar',        '/admin/bookings',       'operations','{"services"}',              true,  60),
  ('inventory',     'Inventario',      'Stock y movimientos',              'Boxes',           '/admin/inventory',      'operations','{"products"}',              false, 70),
  ('quotes',        'Presupuestos',    'Cotizaciones y propuestas',        'FileText',        '/admin/quotes',         'commercial','{"customers"}',             false, 80),
  ('payments',      'Pagos',           'Cobros y transacciones',           'CreditCard',      '/admin/payments',       'finance',   '{"orders"}',                true,  90),
  ('finance',       'Finanzas',        'Ingresos, egresos y reportes',     'Wallet',          '/admin/finance',        'finance',   '{"payments"}',              false, 100),
  ('suppliers',     'Proveedores',     'Gestión de proveedores',           'Truck',           '/admin/suppliers',      'operations','{}',                        false, 110),
  ('employees',     'Empleados',       'Personal y turnos',                'IdCard',          '/admin/employees',      'people',    '{}',                        false, 120),
  ('branches',      'Sucursales',      'Multiple branches',                'Store',           '/admin/branches',       'general',   '{}',                        false, 130),
  ('documents',     'Documentos',      'Archivos y comprobantes',          'FolderOpen',      '/admin/documents',      'general',   '{}',                        false, 140),
  ('reports',       'Reportes',        'Estadísticas y exportaciones',     'BarChart3',       '/admin/reports',        'analytics', '{}',                        false, 150),
  ('team',          'Equipo',          'Usuarios, roles y permisos',       'ShieldCheck',     '/admin/team',           'settings',  '{}',                        true,  160),
  ('settings',      'Configuración',   'Datos del negocio y preferencias', 'Settings',        '/admin/settings',       'settings',  '{}',                        true,  170),
  ('modules',       'Módulos',         'Activar o desactivar módulos',     'Puzzle',          '/admin/modules',        'settings',  '{}',                        true,  180),
  ('notifications', 'Notificaciones',  'Plantillas y canales',             'Bell',            '/admin/notifications',  'settings',  '{}',                        false, 190),
  ('automations',   'Automatizaciones','Reglas de eventos y acciones',     'Zap',             '/admin/automations',    'settings',  '{}',                        false, 200),
  ('ai',            'IA',              'Agentes inteligentes',             'Sparkles',        '/admin/ai',             'settings',  '{}',                        false, 210),
  ('audit',         'Auditoría',       'Registro de actividad',            'History',         '/admin/audit',          'settings',  '{}',                        true,  220);

-- ---------- Business templates ----------
insert into public.business_templates
  (key, name, description, icon, default_modules, default_settings, nav, sort_order)
values
  ('retail', 'Comercio minorista',
   'Tienda de productos con inventario y pedidos.',
   'ShoppingBag',
   array['dashboard','customers','products','orders','inventory','payments','reports','team','settings','modules','audit'],
   '{"order_statuses":["draft","pending","confirmed","preparing","ready","completed","cancelled"],"booking_cancel_hours":24}'::jsonb,
   '[]'::jsonb, 10),
  ('gastronomy', 'Gastronomía',
   'Restaurantes y cafés con pedidos y reservas de mesa.',
   'UtensilsCrossed',
   array['dashboard','customers','products','orders','bookings','payments','inventory','reports','team','settings','modules','audit'],
   '{"order_statuses":["pending","confirmed","preparing","ready","completed","cancelled"],"booking_cancel_hours":2}'::jsonb,
   '[]'::jsonb, 20),
  ('barbershop', 'Barbería',
   'Turnos por profesional con agenda diaria.',
   'Scissors',
   array['dashboard','customers','services','bookings','payments','reports','team','settings','modules','audit'],
   '{"booking_cancel_hours":4}'::jsonb,
   '[]'::jsonb, 30),
  ('salon', 'Peluquería',
   'Servicios de peluquería y estética con reservas.',
   'Sparkles',
   array['dashboard','customers','services','bookings','payments','products','reports','team','settings','modules','audit'],
   '{"booking_cancel_hours":4}'::jsonb,
   '[]'::jsonb, 40),
  ('wellness', 'Salud y bienestar',
   'Consultorios, spas y bienestar con turnos.',
   'HeartPulse',
   array['dashboard','customers','services','bookings','payments','reports','team','settings','modules','audit'],
   '{"booking_cancel_hours":24}'::jsonb,
   '[]'::jsonb, 50),
  ('technical', 'Servicios técnicos',
   'Reparaciones y órdenes de trabajo.',
   'Wrench',
   array['dashboard','customers','services','orders','quotes','payments','reports','team','settings','modules','audit'],
   '{"order_statuses":["pending","confirmed","preparing","ready","completed","cancelled"]}'::jsonb,
   '[]'::jsonb, 60),
  ('professional', 'Servicios profesionales',
   'Estudios y consultorios con presupuestos.',
   'Briefcase',
   array['dashboard','customers','crm','services','quotes','payments','reports','team','settings','modules','audit'],
   '{}'::jsonb,
   '[]'::jsonb, 70),
  ('education', 'Educación',
   'Cursos, talleres y clases.',
   'GraduationCap',
   array['dashboard','customers','services','bookings','payments','reports','team','settings','modules','audit'],
   '{}'::jsonb,
   '[]'::jsonb, 80),
  ('rentals', 'Alquileres',
   'Alquiler de equipos y propiedades.',
   'KeyRound',
   array['dashboard','customers','products','orders','quotes','payments','reports','team','settings','modules','audit'],
   '{}'::jsonb,
   '[]'::jsonb, 90),
  ('events', 'Eventos',
   'Planificación y reservas para eventos.',
   'PartyPopper',
   array['dashboard','customers','services','bookings','quotes','payments','reports','team','settings','modules','audit'],
   '{"booking_cancel_hours":72}'::jsonb,
   '[]'::jsonb, 100),
  ('distribution', 'Distribución',
   'Venta mayorista con catálogo y clientes.',
   'Truck',
   array['dashboard','customers','products','orders','inventory','suppliers','payments','reports','team','settings','modules','audit'],
   '{}'::jsonb,
   '[]'::jsonb, 110),
  ('ecommerce', 'E-commerce',
   'Tienda online con portal de clientes.',
   'Globe',
   array['dashboard','customers','products','orders','inventory','payments','reports','team','settings','modules','audit'],
   '{}'::jsonb,
   '[]'::jsonb, 120),
  ('custom', 'Negocio personalizado',
   'Empieza con el núcleo básico y agrega módulos.',
   'SlidersHorizontal',
   array['dashboard','customers','products','services','orders','bookings','payments','team','settings','modules','audit'],
   '{}'::jsonb,
   '[]'::jsonb, 130);
