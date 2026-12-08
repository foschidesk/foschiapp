import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { formatMoney, formatDate } from "@/lib/utils";
import { PageHeader, Alert } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, statusTone } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import {
  ShoppingCart,
  Users,
  CalendarClock,
  DollarSign,
  TrendingUp,
} from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Dashboard" };

interface Stats {
  ordersCount: number;
  ordersDelta: number;
  revenue: number;
  customersCount: number;
  upcomingBookings: number;
  lowStock: number;
}

function pctDelta(current: number, previous: number): number {
  if (previous === 0) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 100);
}

export default async function AdminDashboardPage() {
  const { company } = await requirePermission("dashboard", "read");
  const supabase = await createClient();
  if (!supabase) return <Alert>Supabase no está configurado.</Alert>;

  const now = new Date();
  const startThis = new Date(now.getFullYear(), now.getMonth(), 1);
  const startPrev = new Date(now.getFullYear(), now.getMonth() - 1, 1);

  const [ordersRes, prevOrdersRes, revenueRes, prevRevenueRes, customersRes, bookingsRes, lowStockRes, recentRes] =
    await Promise.all([
      supabase
        .from("orders")
        .select("id, created_at")
        .eq("company_id", company.id)
        .gte("created_at", startThis.toISOString())
        .neq("status", "cancelled"),
      supabase
        .from("orders")
        .select("id", { count: "exact", head: true })
        .eq("company_id", company.id)
        .gte("created_at", startPrev.toISOString())
        .lt("created_at", startThis.toISOString())
        .neq("status", "cancelled"),
      supabase
        .from("payments")
        .select("amount")
        .eq("company_id", company.id)
        .eq("status", "completed")
        .gte("paid_at", startThis.toISOString()),
      supabase
        .from("payments")
        .select("amount")
        .eq("company_id", company.id)
        .eq("status", "completed")
        .gte("paid_at", startPrev.toISOString())
        .lt("paid_at", startThis.toISOString()),
      supabase
        .from("customers")
        .select("id", { count: "exact", head: true })
        .eq("company_id", company.id)
        .is("deleted_at", null),
      supabase
        .from("bookings")
        .select("id, starts_at, customer_id, status, services:service_id ( name )")
        .eq("company_id", company.id)
        .in("status", ["pending", "confirmed"])
        .gte("starts_at", now.toISOString())
        .order("starts_at")
        .limit(6),
      supabase
        .from("products")
        .select("id, name, stock_qty, low_stock_threshold")
        .eq("company_id", company.id)
        .is("deleted_at", null)
        .eq("track_stock", true)
        .order("stock_qty")
        .limit(50),
      supabase
        .from("orders")
        .select(
          "id, number, status, total, currency, created_at, customers:customer_id ( first_name, last_name )"
        )
        .eq("company_id", company.id)
        .order("created_at", { ascending: false })
        .limit(8),
    ]);

  // Low-stock query needs threshold comparison — do it client-side on a fetch.
  const lowStockList = (lowStockRes.data ?? []).filter(
    (p) => p.stock_qty <= p.low_stock_threshold
  );

  const ordersCount = ordersRes.data?.length ?? 0;
  const prevOrdersCount = prevOrdersRes.count ?? 0;
  const revenue = (revenueRes.data ?? []).reduce((s, r) => s + Number(r.amount), 0);
  const prevRevenue = (prevRevenueRes.data ?? []).reduce(
    (s, r) => s + Number(r.amount),
    0
  );

  const stats: Stats = {
    ordersCount,
    ordersDelta: pctDelta(ordersCount, prevOrdersCount),
    revenue,
    customersCount: customersRes.count ?? 0,
    upcomingBookings: bookingsRes.data?.length ?? 0,
    lowStock: lowStockList.length,
  };

  const kpis = [
    {
      label: "Pedidos del mes",
      value: String(stats.ordersCount),
      delta: stats.ordersDelta,
      icon: ShoppingCart,
    },
    {
      label: "Ingresos del mes",
      value: formatMoney(stats.revenue, company.currency),
      delta: pctDelta(stats.revenue, prevRevenue),
      icon: DollarSign,
    },
    {
      label: "Clientes",
      value: String(stats.customersCount),
      icon: Users,
    },
    {
      label: "Próximas reservas",
      value: String(stats.upcomingBookings),
      icon: CalendarClock,
    },
  ];

  const recent = (recentRes.data ?? []) as unknown as Array<{
    id: string;
    number: number | null;
    status: string;
    total: number;
    currency: string | null;
    created_at: string;
    customers: { first_name: string; last_name: string } | null;
  }>;

  const upcoming = (bookingsRes.data ?? []) as unknown as Array<{
    id: string;
    starts_at: string;
    status: string;
    services: { name: string } | null;
  }>;

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description={`Resumen de ${company.name} · ${formatDate(now, "es-AR", company.timezone)}`}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => (
          <Card key={kpi.label}>
            <CardContent className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                  {kpi.label}
                </p>
                <p className="mt-1.5 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
                  {kpi.value}
                </p>
                {"delta" in kpi && kpi.delta !== undefined && (
                  <p
                    className={`mt-1 inline-flex items-center gap-1 text-xs font-medium ${
                      kpi.delta >= 0
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-red-600 dark:text-red-400"
                    }`}
                  >
                    <TrendingUp aria-hidden className="h-3 w-3" />
                    {kpi.delta >= 0 ? "+" : ""}
                    {kpi.delta}% vs mes anterior
                  </p>
                )}
              </div>
              <span className="rounded-lg bg-zinc-100 p-2 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-300">
                <kpi.icon aria-hidden className="h-4 w-4" />
              </span>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Recent orders */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Pedidos recientes</CardTitle>
            <Link
              href="/admin/orders"
              className="text-xs font-medium text-[var(--brand,#4f46e5)] hover:underline"
            >
              Ver todos
            </Link>
          </CardHeader>
          <CardContent>
            {recent.length === 0 ? (
              <EmptyState
                title="Sin pedidos todavía"
                description="Cuando crees tu primer pedido va a aparecer acá."
                action={
                  <Link
                    href="/admin/orders/new"
                    className="text-sm font-medium text-[var(--brand,#4f46e5)] hover:underline"
                  >
                    Crear pedido →
                  </Link>
                }
              />
            ) : (
              <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {recent.map((o) => (
                  <li key={o.id}>
                    <Link
                      href={`/admin/orders/${o.id}`}
                      className="flex items-center justify-between py-2.5 hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-zinc-800 dark:text-zinc-200">
                          #{o.number ?? "—"} ·{" "}
                          {o.customers
                            ? `${o.customers.first_name} ${o.customers.last_name}`.trim()
                            : "Sin cliente"}
                        </p>
                        <p className="text-xs text-zinc-500">
                          {formatDate(o.created_at, "es-AR", company.timezone)}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge tone={statusTone(o.status)}>{o.status}</Badge>
                        <span className="text-sm font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                          {formatMoney(Number(o.total), o.currency || company.currency)}
                        </span>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          {/* Upcoming bookings */}
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Próximas reservas</CardTitle>
              <Link
                href="/admin/bookings"
                className="text-xs font-medium text-[var(--brand,#4f46e5)] hover:underline"
              >
                Ver todas
              </Link>
            </CardHeader>
            <CardContent>
              {upcoming.length === 0 ? (
                <p className="text-sm text-zinc-500">No hay reservas próximas.</p>
              ) : (
                <ul className="space-y-2.5">
                  {upcoming.map((b) => (
                    <li key={b.id} className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm text-zinc-800 dark:text-zinc-200">
                          {b.services?.name ?? "Servicio"}
                        </p>
                        <p className="text-xs text-zinc-500">
                          {formatDate(b.starts_at, "es-AR", company.timezone)}
                        </p>
                      </div>
                      <Badge tone={statusTone(b.status)}>{b.status}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* Low stock */}
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Stock bajo</CardTitle>
              <Link
                href="/admin/products"
                className="text-xs font-medium text-[var(--brand,#4f46e5)] hover:underline"
              >
                Ver productos
              </Link>
            </CardHeader>
            <CardContent>
              {lowStockList.length === 0 ? (
                <p className="text-sm text-zinc-500">Sin alertas de stock.</p>
              ) : (
                <ul className="space-y-2">
                  {lowStockList.slice(0, 5).map((p) => (
                    <li
                      key={p.id}
                      className="flex items-center justify-between text-sm"
                    >
                      <span className="truncate text-zinc-700 dark:text-zinc-300">
                        {p.name}
                      </span>
                      <Badge tone="warning">{Number(p.stock_qty)} u.</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
