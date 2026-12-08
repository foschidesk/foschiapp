import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { formatMoney, formatDate } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, statusTone } from "@/components/ui/badge";
import { PageHeader, Alert } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { ShoppingCart, CalendarClock, Building2 } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Portal del cliente" };

/**
 * Portal home: aggregates the customer's linked records across tenants
 * (a user may be a customer of several companies).
 */
export default async function PortalHomePage() {
  const user = await requireUser();
  const supabase = await createClient();
  if (!supabase) return <Alert>Supabase no está configurado.</Alert>;

  const [{ data: myCustomers }, { data: orders }, { data: bookings }] =
    await Promise.all([
      supabase
        .from("customers")
        .select(
          "id, company_id, first_name, last_name, companies:company_id ( id, name, slug )"
        )
        .eq("user_id", user.id),
      supabase
        .from("orders")
        .select(
          `id, number, status, total, currency, created_at, company_id,
           customers:customer_id ( id, first_name, last_name ),
           companies:company_id ( name )`
        )
        .order("created_at", { ascending: false })
        .limit(5),
      supabase
        .from("bookings")
        .select(
          `id, starts_at, status, company_id,
           services:service_id ( name ),
           companies:company_id ( name )`
        )
        .in("status", ["pending", "confirmed"])
        .order("starts_at")
        .limit(5),
    ]);

  const hasAny =
    (orders?.length ?? 0) > 0 || (bookings?.length ?? 0) > 0 || (myCustomers?.length ?? 0) > 0;

  return (
    <div>
      <PageHeader
        title="Mi portal"
        description="Consultá tus pedidos, reservas y datos de cuenta."
      />

      {!hasAny ? (
        <EmptyState
          icon={<Building2 aria-hidden className="h-8 w-8" />}
          title="Todavía no tenés solicitudes"
          description={
            "Cuando un negocio te vincule como cliente (o hagas un pedido o reserva desde su portal), vas a verlo acá."
          }
        />
      ) : (
        <>
          {/* Linked companies */}
          {myCustomers && myCustomers.length > 0 && (
            <Card className="mb-6">
              <CardHeader>
                <CardTitle>Mis negocios</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="flex flex-wrap gap-2">
                  {myCustomers.map((c) => {
                    const company = c.companies as unknown as { name: string } | null;
                    return (
                      <li key={c.id}>
                        <Badge tone="brand">{company?.name ?? "Negocio"}</Badge>
                      </li>
                    );
                  })}
                </ul>
              </CardContent>
            </Card>
          )}

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <Card>
              <CardHeader className="flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <ShoppingCart aria-hidden className="h-4 w-4" />
                  Mis pedidos recientes
                </CardTitle>
                <Link
                  href="/portal/orders"
                  className="text-xs font-medium text-[var(--brand,#4f46e5)] hover:underline"
                >
                  Ver todos
                </Link>
              </CardHeader>
              <CardContent>
                {!orders?.length ? (
                  <p className="text-sm text-zinc-500">Sin pedidos.</p>
                ) : (
                  <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
                    {orders.map((o) => {
                      const company = o.companies as unknown as { name: string } | null;
                      return (
                        <li key={o.id} className="flex items-center justify-between py-2.5">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-zinc-800 dark:text-zinc-200">
                              #{o.number ?? "—"} · {company?.name ?? ""}
                            </p>
                            <p className="text-xs text-zinc-500">
                              {formatDate(o.created_at)}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge tone={statusTone(o.status)}>{o.status}</Badge>
                            <span className="text-sm font-semibold tabular-nums">
                              {formatMoney(Number(o.total), o.currency)}
                            </span>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <CalendarClock aria-hidden className="h-4 w-4" />
                  Próximas reservas
                </CardTitle>
                <Link
                  href="/portal/bookings"
                  className="text-xs font-medium text-[var(--brand,#4f46e5)] hover:underline"
                >
                  Ver todas
                </Link>
              </CardHeader>
              <CardContent>
                {!bookings?.length ? (
                  <p className="text-sm text-zinc-500">Sin reservas próximas.</p>
                ) : (
                  <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
                    {bookings.map((b) => {
                      const service = b.services as unknown as { name: string } | null;
                      const company = b.companies as unknown as { name: string } | null;
                      return (
                        <li key={b.id} className="flex items-center justify-between py-2.5">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-zinc-800 dark:text-zinc-200">
                              {service?.name ?? "Reserva"} · {company?.name ?? ""}
                            </p>
                            <p className="text-xs text-zinc-500">
                              {formatDate(b.starts_at)}
                            </p>
                          </div>
                          <Badge tone={statusTone(b.status)}>{b.status}</Badge>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
