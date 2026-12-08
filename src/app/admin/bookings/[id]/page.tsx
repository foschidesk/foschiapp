import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  updateBookingStatusAction,
  deleteBookingAction,
} from "@/modules/bookings/actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader, Breadcrumbs, Alert } from "@/components/ui/page-header";
import { Badge, statusTone } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";
import { BookingStatusControls } from "./status-controls";

export const dynamic = "force-dynamic";

export default async function BookingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { company } = await requirePermission("bookings", "read");
  const supabase = await createClient();
  if (!supabase) return <Alert>Supabase no está configurado.</Alert>;

  const { data: booking } = await supabase
    .from("bookings")
    .select(
      `*,
       customers:customer_id ( id, first_name, last_name, email, phone ),
       services:service_id ( name, duration_min, price ),
       branches:branch_id ( name )`
    )
    .eq("id", id)
    .eq("company_id", company.id)
    .maybeSingle();
  if (!booking) notFound();

  const canUpdate =
    (
      await supabase.rpc("has_permission", {
        p_company: company.id,
        p_module: "bookings",
        p_action: "update",
      })
    ).data === true;
  const canDelete =
    (
      await supabase.rpc("has_permission", {
        p_company: company.id,
        p_module: "bookings",
        p_action: "delete",
      })
    ).data === true;

  const customer = booking.customers as {
    first_name: string;
    last_name: string;
    email: string | null;
    phone: string | null;
  } | null;
  const service = booking.services as {
    name: string;
    duration_min: number;
    price: number;
  } | null;

  return (
    <div className="max-w-2xl">
      <Breadcrumbs
        items={[
          { label: "Reservas", href: "/admin/bookings" },
          { label: formatDateTime(booking.starts_at, "es-AR", company.timezone) },
        ]}
      />
      <PageHeader
        title={service?.name ?? "Reserva"}
        description={customer ? `${customer.first_name} ${customer.last_name}`.trim() : undefined}
        actions={<Badge tone={statusTone(booking.status)}>{booking.status}</Badge>}
      />

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Detalle</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-zinc-500">Inicio</dt>
                <dd className="font-medium">
                  {formatDateTime(booking.starts_at, "es-AR", company.timezone)}
                </dd>
              </div>
              <div>
                <dt className="text-zinc-500">Fin</dt>
                <dd className="font-medium">
                  {formatDateTime(booking.ends_at, "es-AR", company.timezone)}
                </dd>
              </div>
              <div>
                <dt className="text-zinc-500">Cliente</dt>
                <dd className="font-medium">
                  {customer ? `${customer.first_name} ${customer.last_name}`.trim() : "—"}
                  {customer?.email && (
                    <span className="block text-xs font-normal text-zinc-500">
                      {customer.email}
                    </span>
                  )}
                  {customer?.phone && (
                    <span className="block text-xs font-normal text-zinc-500">
                      {customer.phone}
                    </span>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-zinc-500">Servicio</dt>
                <dd className="font-medium">
                  {service
                    ? `${service.name} · ${service.duration_min} min`
                    : "Sin servicio"}
                </dd>
              </div>
              <div>
                <dt className="text-zinc-500">Sucursal</dt>
                <dd className="font-medium">
                  {(booking.branches as { name: string } | null)?.name ?? "—"}
                </dd>
              </div>
              <div>
                <dt className="text-zinc-500">Origen</dt>
                <dd className="font-medium">{booking.source}</dd>
              </div>
            </dl>
            {booking.notes && (
              <div className="mt-4 rounded-lg bg-zinc-50 p-3 text-sm text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                {booking.notes}
              </div>
            )}
          </CardContent>
        </Card>

        {canUpdate && (
          <Card>
            <CardHeader>
              <CardTitle>Gestionar</CardTitle>
            </CardHeader>
            <CardContent>
              <BookingStatusControls
                bookingId={booking.id}
                current={booking.status}
                canDelete={canDelete}
                action={updateBookingStatusAction}
                deleteAction={deleteBookingAction}
              />
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
