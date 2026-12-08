import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { formatMoney, formatDate } from "@/lib/utils";
import { PageHeader, Alert } from "@/components/ui/page-header";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { Badge, statusTone } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { ShoppingCart } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Mis pedidos" };

/** RLS restricts orders to rows whose customer is linked to this user. */
export default async function PortalOrdersPage() {
  await requireUser(); // auth gate
  const supabase = await createClient();
  if (!supabase) return <Alert>Supabase no está configurado.</Alert>;

  const { data: orders, error } = await supabase
    .from("orders")
    .select(
      `id, number, status, subtotal, total, currency, created_at, notes,
       companies:company_id ( name ),
       customers:customer_id ( first_name, last_name )`
    )
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) return <Alert>Error al cargar pedidos: {error.message}</Alert>;

  return (
    <div>
      <PageHeader title="Mis pedidos" description="Historial de tus compras y solicitudes." />

      {!orders?.length ? (
        <EmptyState
          icon={<ShoppingCart aria-hidden className="h-8 w-8" />}
          title="Sin pedidos"
          description="Tus pedidos van a aparecer acá cuando realices una compra o solicitud."
        />
      ) : (
        <div className="rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <Table>
            <THead>
              <TR>
                <TH>Número</TH>
                <TH>Negocio</TH>
                <TH>Fecha</TH>
                <TH>Estado</TH>
                <TH className="text-right">Total</TH>
              </TR>
            </THead>
            <TBody>
              {orders.map((o) => {
                const company = o.companies as unknown as { name: string } | null;
                return (
                  <TR key={o.id}>
                    <TD className="font-medium tabular-nums">#{o.number ?? "—"}</TD>
                    <TD>{company?.name ?? "—"}</TD>
                    <TD className="text-zinc-500">{formatDate(o.created_at)}</TD>
                    <TD>
                      <Badge tone={statusTone(o.status)}>{o.status}</Badge>
                    </TD>
                    <TD className="text-right font-semibold tabular-nums">
                      {formatMoney(Number(o.total), o.currency)}
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        </div>
      )}
      <p className="mt-4 text-xs text-zinc-400">
        Necesitás una modificación? Contactá al negocio directamente.
      </p>
    </div>
  );
}
