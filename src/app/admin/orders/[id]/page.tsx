import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  updateOrderStatusAction,
  recordPaymentAction,
} from "@/modules/orders/actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader, Breadcrumbs, Alert } from "@/components/ui/page-header";
import { Badge, statusTone } from "@/components/ui/badge";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { formatMoney, formatDateTime } from "@/lib/utils";
import { OrderStatusControls } from "./status-controls";
import { PaymentForm } from "./payment-form";

export const dynamic = "force-dynamic";

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { company } = await requirePermission("orders", "read");
  const supabase = await createClient();
  if (!supabase) return <Alert>Supabase no está configurado.</Alert>;

  const { data: order } = await supabase
    .from("orders")
    .select(
      `*,
       customers:customer_id ( id, first_name, last_name, email ),
       branches:branch_id ( name )`
    )
    .eq("id", id)
    .eq("company_id", company.id)
    .maybeSingle();
  if (!order) notFound();

  const [{ data: items }, { data: payments }, permRes] = await Promise.all([
    supabase
      .from("order_items")
      .select("*")
      .eq("order_id", id)
      .order("created_at"),
    supabase
      .from("payments")
      .select("*")
      .eq("order_id", id)
      .eq("company_id", company.id)
      .order("paid_at", { ascending: false }),
    supabase.rpc("has_permission", {
      p_company: company.id,
      p_module: "orders",
      p_action: "update",
    }),
  ]);

  const canUpdate = permRes.data === true;
  const canPay =
    (
      await supabase.rpc("has_permission", {
        p_company: company.id,
        p_module: "payments",
        p_action: "create",
      })
    ).data === true;

  const totalPaid = (payments ?? []).reduce(
    (s, p) => (p.status === "completed" ? s + Number(p.amount) : s),
    0
  );
  const balance = Number(order.total) - totalPaid;

  const customer = order.customers as {
    id: string;
    first_name: string;
    last_name: string;
    email: string | null;
  } | null;

  return (
    <div className="max-w-4xl">
      <Breadcrumbs
        items={[
          { label: "Pedidos", href: "/admin/orders" },
          { label: `#${order.number ?? "—"}` },
        ]}
      />
      <PageHeader
        title={`Pedido #${order.number ?? "—"}`}
        description={
          customer
            ? `${customer.first_name} ${customer.last_name}`.trim()
            : "Sin cliente asignado"
        }
        actions={
          <div className="flex items-center gap-2">
            <Badge tone={statusTone(order.status)}>{order.status}</Badge>
            <span className="text-lg font-semibold tabular-nums">
              {formatMoney(Number(order.total), order.currency || company.currency)}
            </span>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Ítems</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <THead>
                  <TR>
                    <TH>Concepto</TH>
                    <TH>Cant.</TH>
                    <TH>Precio</TH>
                    <TH className="text-right">Total</TH>
                  </TR>
                </THead>
                <TBody>
                  {(items ?? []).map((it) => (
                    <TR key={it.id}>
                      <TD>{it.name}</TD>
                      <TD className="tabular-nums">{Number(it.quantity)}</TD>
                      <TD className="tabular-nums">
                        {formatMoney(Number(it.unit_price), order.currency)}
                      </TD>
                      <TD className="text-right tabular-nums font-medium">
                        {formatMoney(Number(it.line_total), order.currency)}
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
              <div className="mt-4 space-y-1 text-sm">
                <div className="flex justify-between">
                  <span className="text-zinc-500">Subtotal</span>
                  <span className="tabular-nums">
                    {formatMoney(Number(order.subtotal), order.currency)}
                  </span>
                </div>
                {Number(order.discount_total) > 0 && (
                  <div className="flex justify-between text-red-600">
                    <span>Descuento</span>
                    <span className="tabular-nums">
                      -{formatMoney(Number(order.discount_total), order.currency)}
                    </span>
                  </div>
                )}
                {Number(order.tax_total) > 0 && (
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Impuestos</span>
                    <span className="tabular-nums">
                      {formatMoney(Number(order.tax_total), order.currency)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between border-t border-zinc-200 pt-2 text-base font-semibold dark:border-zinc-700">
                  <span>Total</span>
                  <span className="tabular-nums">
                    {formatMoney(Number(order.total), order.currency)}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Pagos</CardTitle>
            </CardHeader>
            <CardContent>
              {(payments ?? []).length === 0 ? (
                <p className="text-sm text-zinc-500">Sin pagos registrados.</p>
              ) : (
                <Table>
                  <THead>
                    <TR>
                      <TH>Fecha</TH>
                      <TH>Método</TH>
                      <TH>Estado</TH>
                      <TH className="text-right">Importe</TH>
                    </TR>
                  </THead>
                  <TBody>
                    {(payments ?? []).map((p) => (
                      <TR key={p.id}>
                        <TD>{formatDateTime(p.paid_at)}</TD>
                        <TD>{p.method}</TD>
                        <TD>
                          <Badge tone={p.status === "completed" ? "success" : "warning"}>
                            {p.status}
                          </Badge>
                        </TD>
                        <TD className="text-right tabular-nums">
                          {formatMoney(Number(p.amount), p.currency)}
                        </TD>
                      </TR>
                    ))}
                  </TBody>
                </Table>
              )}
              {canPay && order.status !== "cancelled" && (
                <div className="mt-4 border-t border-zinc-100 pt-4 dark:border-zinc-800">
                  <PaymentForm action={recordPaymentAction} orderId={order.id} balance={balance} />
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Estado</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-zinc-500">Creado</dt>
                  <dd>{formatDateTime(order.created_at)}</dd>
                </div>
                {order.completed_at && (
                  <div className="flex justify-between">
                    <dt className="text-zinc-500">Completado</dt>
                    <dd>{formatDateTime(order.completed_at)}</dd>
                  </div>
                )}
                {order.cancelled_at && (
                  <div className="flex justify-between">
                    <dt className="text-zinc-500">Cancelado</dt>
                    <dd>{formatDateTime(order.cancelled_at)}</dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-zinc-500">Saldo</dt>
                  <dd
                    className={`tabular-nums font-semibold ${
                      balance > 0 ? "text-red-600" : "text-emerald-600"
                    }`}
                  >
                    {formatMoney(balance, order.currency)}
                  </dd>
                </div>
              </dl>

              {canUpdate && (
                <OrderStatusControls
                  orderId={order.id}
                  current={order.status}
                  action={updateOrderStatusAction}
                />
              )}
            </CardContent>
          </Card>

          {order.notes && (
            <Card>
              <CardHeader>
                <CardTitle>Notas</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap text-sm text-zinc-600 dark:text-zinc-300">
                  {order.notes}
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
