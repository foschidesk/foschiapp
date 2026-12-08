import {
  LayoutDashboard,
  Users,
  Funnel,
  Package,
  Wrench,
  ShoppingCart,
  Calendar,
  Boxes,
  FileText,
  CreditCard,
  Wallet,
  Truck,
  IdCard,
  Store,
  FolderOpen,
  BarChart3,
  ShieldCheck,
  Settings,
  Puzzle,
  Bell,
  Zap,
  Sparkles,
  History,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  key: string;
  label: string;
  href: string;
  icon: LucideIcon;
  group: string;
}

/**
 * Canonical navigation registry — must stay in sync with the
 * `modules` seed migration (same keys, routes and icons).
 */
export const NAV_REGISTRY: Record<string, NavItem> = {
  dashboard: {
    key: "dashboard",
    label: "Dashboard",
    href: "/admin",
    icon: LayoutDashboard,
    group: "General",
  },
  customers: {
    key: "customers",
    label: "Clientes",
    href: "/admin/customers",
    icon: Users,
    group: "Comercial",
  },
  crm: {
    key: "crm",
    label: "CRM",
    href: "/admin/crm",
    icon: Funnel,
    group: "Comercial",
  },
  products: {
    key: "products",
    label: "Productos",
    href: "/admin/products",
    icon: Package,
    group: "Catálogo",
  },
  services: {
    key: "services",
    label: "Servicios",
    href: "/admin/services",
    icon: Wrench,
    group: "Catálogo",
  },
  orders: {
    key: "orders",
    label: "Pedidos",
    href: "/admin/orders",
    icon: ShoppingCart,
    group: "Operaciones",
  },
  bookings: {
    key: "bookings",
    label: "Reservas",
    href: "/admin/bookings",
    icon: Calendar,
    group: "Operaciones",
  },
  inventory: {
    key: "inventory",
    label: "Inventario",
    href: "/admin/inventory",
    icon: Boxes,
    group: "Operaciones",
  },
  quotes: {
    key: "quotes",
    label: "Presupuestos",
    href: "/admin/quotes",
    icon: FileText,
    group: "Comercial",
  },
  payments: {
    key: "payments",
    label: "Pagos",
    href: "/admin/payments",
    icon: CreditCard,
    group: "Finanzas",
  },
  finance: {
    key: "finance",
    label: "Finanzas",
    href: "/admin/finance",
    icon: Wallet,
    group: "Finanzas",
  },
  suppliers: {
    key: "suppliers",
    label: "Proveedores",
    href: "/admin/suppliers",
    icon: Truck,
    group: "Operaciones",
  },
  employees: {
    key: "employees",
    label: "Empleados",
    href: "/admin/employees",
    icon: IdCard,
    group: "Personal",
  },
  branches: {
    key: "branches",
    label: "Sucursales",
    href: "/admin/branches",
    icon: Store,
    group: "General",
  },
  documents: {
    key: "documents",
    label: "Documentos",
    href: "/admin/documents",
    icon: FolderOpen,
    group: "General",
  },
  reports: {
    key: "reports",
    label: "Reportes",
    href: "/admin/reports",
    icon: BarChart3,
    group: "Analítica",
  },
  team: {
    key: "team",
    label: "Equipo",
    href: "/admin/team",
    icon: ShieldCheck,
    group: "Configuración",
  },
  settings: {
    key: "settings",
    label: "Configuración",
    href: "/admin/settings",
    icon: Settings,
    group: "Configuración",
  },
  modules: {
    key: "modules",
    label: "Módulos",
    href: "/admin/modules",
    icon: Puzzle,
    group: "Configuración",
  },
  notifications: {
    key: "notifications",
    label: "Notificaciones",
    href: "/admin/notifications",
    icon: Bell,
    group: "Configuración",
  },
  automations: {
    key: "automations",
    label: "Automatizaciones",
    href: "/admin/automations",
    icon: Zap,
    group: "Configuración",
  },
  ai: {
    key: "ai",
    label: "IA",
    href: "/admin/ai",
    icon: Sparkles,
    group: "Configuración",
  },
  audit: {
    key: "audit",
    label: "Auditoría",
    href: "/admin/audit",
    icon: History,
    group: "Configuración",
  },
};

/** Build grouped navigation from the enabled module keys. */
export function buildNav(enabledKeys: string[]): NavItem[] {
  const items = enabledKeys
    .map((k) => NAV_REGISTRY[k])
    .filter((x): x is NavItem => Boolean(x));
  return items;
}

export function groupNav(items: NavItem[]): Array<{ group: string; items: NavItem[] }> {
  const order: string[] = [];
  const map = new Map<string, NavItem[]>();
  for (const item of items) {
    if (!map.has(item.group)) {
      map.set(item.group, []);
      order.push(item.group);
    }
    map.get(item.group)!.push(item);
  }
  return order.map((g) => ({ group: g, items: map.get(g)! }));
}
