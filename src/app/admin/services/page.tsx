import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { formatMoney } from "@/lib/utils";
import { PageHeader, Alert } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Plus, Wrench } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Servicios" };

export default async function ServicesPage() {
  const { company } = await requirePermission("services", "read");
  const supabase = await createClient();
  if (!supabase) return <Alert>Supabase no está configurado.</Alert>;

  const { data, error } = await supabase
    .from("services")
    .select("id, name, duration_min, price, currency, is_active, service_categories:category_id ( name )")
    .eq("company_id", company.id)
    .is("deleted_at", null)
    .order("name");

  if (error) return <Alert>Error al cargar servicios: {error.message}</Alert>;

  return (
    <div>
      <PageHeader
        title="Servicios"
        description={`${data?.length ?? 0} servicio${data?.length === 1 ? "" : "s"}`}
        actions={
          <Link href="/admin/services/new">
            <Button>
              <Plus aria-hidden className="h-4 w-4" /> Nuevo servicio
            </Button>
          </Link>
        }
      />

      {!data?.length ? (
        <EmptyState
          icon={<Wrench aria-hidden className="h-8 w-8" />}
          title="Todavía no hay servicios"
          description="Cargá tu primer servicio para poder reservar turnos."
          action={
            <Link href="/admin/services/new">
              <Button>Crear servicio</Button>
            </Link>
          }
        />
      ) : (
        <div className="rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <Table>
            <THead>
              <TR>
                <TH>Servicio</TH>
                <TH>Categoría</TH>
                <TH>Duración</TH>
                <TH>Precio</TH>
                <TH>Estado</TH>
                <TH className="text-right">Acciones</TH>
              </TR>
            </THead>
            <TBody>
              {data.map((s) => (
                <TR key={s.id}>
                  <TD className="font-medium text-zinc-900 dark:text-zinc-100">
                    <Link href={`/admin/services/${s.id}`} className="hover:underline">
                      {s.name}
                    </Link>
                  </TD>
                  <TD>
                    {(s.service_categories as unknown as { name: string } | null)?.name ?? "—"}
                  </TD>
                  <TD className="tabular-nums">{s.duration_min} min</TD>
                  <TD className="tabular-nums">
                    {formatMoney(Number(s.price), s.currency || company.currency)}
                  </TD>
                  <TD>
                    <Badge tone={s.is_active ? "success" : "default"}>
                      {s.is_active ? "Activo" : "Inactivo"}
                    </Badge>
                  </TD>
                  <TD className="text-right">
                    <Link
                      href={`/admin/services/${s.id}`}
                      className="text-sm font-medium text-[var(--brand,#4f46e5)] hover:underline"
                    >
                      Editar
                    </Link>
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </div>
      )}
    </div>
  );
}
