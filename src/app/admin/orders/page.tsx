import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { formatMoney, formatDate } from "@/lib/utils";
import { PageHeader, Alert } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { Badge, statusTone } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Plus, ShoppingCart } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pedidos" };

const PAGE_SIZE = 20;

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; page?: string }>;
}) {
  const { company } = await requirePermission("orders", "read");
  const sp = await searchParams;
  const status = sp.status ?? "";
  const page = Math.max(1, parseInt(sp.page ?? "1", 10) || 1);

  const supabase = await createClient();
  if (!supabase) return <Alert>Supabase no está configurado.</Alert>;

  let query = supabase
    .from("orders")
    .select(
      "id, number, status, total, currency, created_at, customers:customer_id ( first_name, last_name )",
      { count: "exact" }
    )
    .eq("company_id", company.id)
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);

  if (status) query = query.eq("status", status);

  const { data, count, error } = await query;
  if (error) return <Alert>Error al cargar pedidos: {error.message}</Alert>;

  const totalPages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));
  const statuses = ["draft", "pending", "confirmed", "preparing", "ready", "completed", "cancelled"];

  return (
    <div>
      <PageHeader
        title="Pedidos"
        description={`${count ?? 0} pedido${count === 1 ? "" : "s"}`}
        actions={
          <Link href="/admin/orders/new">
            <Button>
              <Plus aria-hidden className="h-4 w-4" /> Nuevo pedido
            </Button>
          </Link>
        }
      />

      {/* Status filter pills */}
      <div className="mb-4 flex flex-wrap gap-2">
        <Link
          href="/admin/orders"
          className={`rounded-full px-3 py-1.5 text-sm font-medium ${
            !status
              ? "bg-[var(--brand,#4f46e5)] text-white"
              : "border border-zinc-200 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300"
          }`}
        >
          Todos
        </Link>
        {statuses.map((s) => (
          <Link
            key={s}
            href={`/admin/orders?status=${s}`}
            className={`rounded-full px-3 py-1.5 text-sm font-medium ${
              status === s
                ? "bg-[var(--brand,#4f46e5)] text-white"
                : "border border-zinc-200 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300"
            }`}
          >
            {s}
          </Link>
        ))}
      </div>

      {!data?.length ? (
        <EmptyState
          icon={<ShoppingCart aria-hidden className="h-8 w-8" />}
          title="Sin pedidos"
          description="Creá tu primer pedido para empezar a registrar ventas."
          action={
            <Link href="/admin/orders/new">
              <Button>Crear pedido</Button>
            </Link>
          }
        />
      ) : (
        <div className="rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <Table>
            <THead>
              <TR>
                <TH>Número</TH>
                <TH>Cliente</TH>
                <TH>Estado</TH>
                <TH>Total</TH>
                <TH>Fecha</TH>
                <TH className="text-right">Acciones</TH>
              </TR>
            </THead>
            <TBody>
              {data.map((o) => (
                <TR key={o.id}>
                  <TD className="font-medium tabular-nums text-zinc-900 dark:text-zinc-100">
                    <Link href={`/admin/orders/${o.id}`} className="hover:underline">
                      #{o.number ?? "—"}
                    </Link>
                  </TD>
                  <TD>
                    {(() => {
                      const c = Array.isArray(o.customers)
                        ? o.customers[0]
                        : o.customers;
                      return c
                        ? `${c.first_name} ${c.last_name}`.trim()
                        : "—";
                    })()}
                  </TD>
                  <TD>
                    <Badge tone={statusTone(o.status)}>{o.status}</Badge>
                  </TD>
                  <TD className="tabular-nums">
                    {formatMoney(Number(o.total), o.currency || company.currency)}
                  </TD>
                  <TD className="text-zinc-500">{formatDate(o.created_at)}</TD>
                  <TD className="text-right">
                    <Link
                      href={`/admin/orders/${o.id}`}
                      className="text-sm font-medium text-[var(--brand,#4f46e5)] hover:underline"
                    >
                      Ver
                    </Link>
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>

          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-zinc-100 px-4 py-3 text-sm dark:border-zinc-800">
              <span className="text-zinc-500">
                Página {page} de {totalPages}
              </span>
              <div className="flex gap-2">
                {page > 1 && (
                  <Link
                    href={`/admin/orders?${new URLSearchParams({ ...(status ? { status } : {}), page: String(page - 1) })}`}
                    className="rounded-lg border border-zinc-200 px-3 py-1.5 hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
                  >
                    Anterior
                  </Link>
                )}
                {page < totalPages && (
                  <Link
                    href={`/admin/orders?${new URLSearchParams({ ...(status ? { status } : {}), page: String(page + 1) })}`}
                    className="rounded-lg border border-zinc-200 px-3 py-1.5 hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
                  >
                    Siguiente
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
