import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/utils";
import { PageHeader, Alert } from "@/components/ui/page-header";
import { Badge, statusTone } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { CalendarClock } from "lucide-react";
import { PortalBookingCancel } from "./cancel-button";

export const dynamic = "force-dynamic";
export const metadata = { title: "Mis reservas" };

export default async function PortalBookingsPage() {
  await requireUser(); // auth gate
  const supabase = await createClient();
  if (!supabase) return <Alert>Supabase no está configurado.</Alert>;

  const { data: bookings, error } = await supabase
    .from("bookings")
    .select(
      `id, starts_at, ends_at, status, company_id, notes,
       services:service_id ( name, duration_min ),
       companies:company_id ( name, booking_cancel_hours, timezone )`
    )
    .order("starts_at", { ascending: false })
    .limit(100);

  if (error) return <Alert>Error al cargar reservas: {error.message}</Alert>;

  // Business rule: cancel allowed until N hours before start (per company).
  // eslint-disable-next-line react-hooks/purity -- server component: request-time now
  const now = Date.now();
  const canCancel = (b: {
    status: string;
    starts_at: string;
    companies: { booking_cancel_hours: number } | null;
  }) => {
    if (!["pending", "confirmed"].includes(b.status)) return false;
    const hours = b.companies?.booking_cancel_hours ?? 24;
    const deadline = new Date(b.starts_at).getTime() - hours * 3600 * 1000;
    return now < deadline;
  };

  return (
    <div>
      <PageHeader
        title="Mis reservas"
        description="Turnos confirmados y pendientes. Podés cancelar según la política del negocio."
      />

      {!bookings?.length ? (
        <EmptyState
          icon={<CalendarClock aria-hidden className="h-8 w-8" />}
          title="Sin reservas"
          description="Cuando reserves un turno en un negocio, vas a verlo acá."
        />
      ) : (
        <ul className="space-y-3">
          {bookings.map((b) => {
            const service = b.services as unknown as { name: string } | null;
            const company = b.companies as unknown as {
              name: string;
              booking_cancel_hours: number;
              timezone: string;
            } | null;
            const cancellable = canCancel(b as never);
            return (
              <li
                key={b.id}
                className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-medium text-zinc-900 dark:text-zinc-100">
                      {service?.name ?? "Reserva"} · {company?.name ?? ""}
                    </p>
                    <p className="mt-0.5 text-sm text-zinc-500">
                      {formatDateTime(b.starts_at, "es-AR", company?.timezone)} →{" "}
                      {formatDateTime(b.ends_at, "es-AR", company?.timezone)}
                    </p>
                    {b.notes && (
                      <p className="mt-1 text-xs text-zinc-400">{b.notes}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge tone={statusTone(b.status)}>{b.status}</Badge>
                    {cancellable && (
                      <PortalBookingCancel bookingId={b.id} />
                    )}
                    {!cancellable &&
                      ["pending", "confirmed"].includes(b.status) && (
                        <span className="text-xs text-zinc-400">
                          Cancelación cerrada ({" "}
                          {company?.booking_cancel_hours ?? 24} h antes )
                        </span>
                      )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
