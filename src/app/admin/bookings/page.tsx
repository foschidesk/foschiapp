import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/utils";
import { PageHeader, Alert } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { Badge, statusTone } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Plus, CalendarClock } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Reservas" };

export default async function BookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { company } = await requirePermission("bookings", "read");
  const sp = await searchParams;
  const status = sp.status ?? "";

  const supabase = await createClient();
  if (!supabase) return <Alert>Supabase no está configurado.</Alert>;

  let query = supabase
    .from("bookings")
    .select(
      `id, starts_at, ends_at, status, source,
       customers:customer_id ( first_name, last_name ),
       services:service_id ( name, duration_min )`
    )
    .eq("company_id", company.id)
    .order("starts_at", { ascending: false })
    .limit(50);

  if (status) query = query.eq("status", status);

  const { data, error } = await query;
  if (error) return <Alert>Error al cargar reservas: {error.message}</Alert>;

  const statuses = ["pending", "confirmed", "completed", "cancelled", "no_show"];

  return (
    <div>
      <PageHeader
        title="Reservas"
        description="Agenda de turnos con prevención de superposiciones."
        actions={
          <Link href="/admin/bookings/new">
            <Button>
              <Plus aria-hidden className="h-4 w-4" /> Nueva reserva
            </Button>
          </Link>
        }
      />

      <div className="mb-4 flex flex-wrap gap-2">
        <Link
          href="/admin/bookings"
          className={`rounded-full px-3 py-1.5 text-sm font-medium ${
            !status
              ? "bg-[var(--brand,#4f46e5)] text-white"
              : "border border-zinc-200 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300"
          }`}
        >
          Todas
        </Link>
        {statuses.map((s) => (
          <Link
            key={s}
            href={`/admin/bookings?status=${s}`}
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
          icon={<CalendarClock aria-hidden className="h-8 w-8" />}
          title="Sin reservas"
          description="Creá una reserva para empezar a gestionar tu agenda."
          action={
            <Link href="/admin/bookings/new">
              <Button>Crear reserva</Button>
            </Link>
          }
        />
      ) : (
        <div className="rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <Table>
            <THead>
              <TR>
                <TH>Fecha y hora</TH>
                <TH>Cliente</TH>
                <TH>Servicio</TH>
                <TH>Estado</TH>
                <TH className="text-right">Acciones</TH>
              </TR>
            </THead>
            <TBody>
              {data.map((b) => {
                const customer = b.customers as unknown as {
                  first_name: string;
                  last_name: string;
                } | null;
                const service = b.services as unknown as { name: string } | null;
                return (
                  <TR key={b.id}>
                    <TD className="whitespace-nowrap">
                      {formatDateTime(b.starts_at, "es-AR", company.timezone)}
                    </TD>
                    <TD className="font-medium text-zinc-900 dark:text-zinc-100">
                      {customer ? `${customer.first_name} ${customer.last_name}`.trim() : "—"}
                    </TD>
                    <TD>{service?.name ?? "—"}</TD>
                    <TD>
                      <Badge tone={statusTone(b.status)}>{b.status}</Badge>
                      {b.source === "portal" && (
                        <Badge tone="info" className="ml-1.5">
                          portal
                        </Badge>
                      )}
                    </TD>
                    <TD className="text-right">
                      <Link
                        href={`/admin/bookings/${b.id}`}
                        className="text-sm font-medium text-[var(--brand,#4f46e5)] hover:underline"
                      >
                        Gestionar
                      </Link>
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        </div>
      )}
    </div>
  );
}
