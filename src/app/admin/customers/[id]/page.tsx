import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { updateCustomerAction } from "@/modules/customers/actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader, Breadcrumbs } from "@/components/ui/page-header";
import { Badge, statusTone } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import { CustomerForm } from "../customer-form";
import { DeleteCustomerButton } from "./delete-button";

export const dynamic = "force-dynamic";

export default async function CustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await requirePermission("customers", "read");

  const supabase = await createClient();
  if (!supabase) notFound();

  const { data: customer } = await supabase
    .from("customers")
    .select("*")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();

  if (!customer) notFound();

  // Related activity (requires orders/bookings read via RLS).
  const [{ data: orders }, { data: bookings }] = await Promise.all([
    supabase
      .from("orders")
      .select("id, number, status, total, currency, created_at")
      .eq("customer_id", id)
      .order("created_at", { ascending: false })
      .limit(10),
    supabase
      .from("bookings")
      .select("id, starts_at, status, services:service_id ( name )")
      .eq("customer_id", id)
      .order("starts_at", { ascending: false })
      .limit(10),
  ]);

  return (
    <div className="max-w-4xl">
      <Breadcrumbs
        items={[
          { label: "Clientes", href: "/admin/customers" },
          { label: `${customer.first_name} ${customer.last_name}`.trim() },
        ]}
      />
      <PageHeader
        title={`${customer.first_name} ${customer.last_name}`.trim()}
        description={customer.email ?? customer.phone ?? undefined}
        actions={
          <div className="flex items-center gap-2">
            <Badge tone={statusTone(customer.status)}>{customer.status}</Badge>
            <DeleteCustomerButton id={customer.id} />
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Datos</CardTitle>
          </CardHeader>
          <CardContent>
            <CustomerForm
              action={updateCustomerAction}
              submitLabel="Guardar cambios"
              id={customer.id}
              defaultValues={{
                first_name: customer.first_name ?? "",
                last_name: customer.last_name ?? "",
                email: customer.email ?? "",
                phone: customer.phone ?? "",
                tax_id: customer.tax_id ?? "",
                status: customer.status ?? "active",
                notes: customer.notes ?? "",
              }}
              redirectTo={`/admin/customers/${customer.id}`}
            />
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Pedidos recientes</CardTitle>
            </CardHeader>
            <CardContent>
              {!orders?.length ? (
                <p className="text-sm text-zinc-500">Sin pedidos.</p>
              ) : (
                <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {orders.map((o) => (
                    <li key={o.id} className="flex items-center justify-between py-2 text-sm">
                      <span className="text-zinc-700 dark:text-zinc-300">
                        #{o.number ?? "—"} · {formatDate(o.created_at)}
                      </span>
                      <Badge tone={statusTone(o.status)}>{o.status}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Reservas</CardTitle>
            </CardHeader>
            <CardContent>
              {!bookings?.length ? (
                <p className="text-sm text-zinc-500">Sin reservas.</p>
              ) : (
                <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {bookings.map((b) => (
                    <li key={b.id} className="flex items-center justify-between py-2 text-sm">
                      <span className="text-zinc-700 dark:text-zinc-300">
                        {(b.services as unknown as { name: string } | null)?.name ?? "Servicio"} ·{" "}
                        {formatDate(b.starts_at)}
                      </span>
                      <Badge tone={statusTone(b.status)}>{b.status}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Metadatos</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-zinc-500 space-y-1">
              <p>Creado: {formatDate(customer.created_at)}</p>
              {customer.tax_id && <p>CUIT/NIF: {customer.tax_id}</p>}
              {customer.notes && (
                <p className="whitespace-pre-wrap text-zinc-600 dark:text-zinc-300">
                  {customer.notes}
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
