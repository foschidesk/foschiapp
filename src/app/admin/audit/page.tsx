import { requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { PageHeader, Alert } from "@/components/ui/page-header";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDateTime } from "@/lib/utils";
import { History } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Auditoría" };

const PAGE_SIZE = 30;

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; action?: string }>;
}) {
  const { company } = await requirePermission("audit", "read");
  const sp = await searchParams;
  const page = Math.max(1, parseInt(sp.page ?? "1", 10) || 1);
  const action = (sp.action ?? "").trim();

  const supabase = await createClient();
  if (!supabase) return <Alert>Supabase no está configurado.</Alert>;

  let query = supabase
    .from("audit_logs")
    .select(
      "id, action, entity_type, entity_id, after_data, created_at, actor_id, profiles:actor_id ( full_name, email )",
      { count: "exact" }
    )
    .eq("company_id", company.id)
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);

  if (action) query = query.ilike("action", `${action}%`);

  const { data, count, error } = await query;
  if (error) return <Alert>Error al cargar auditoría: {error.message}</Alert>;

  const totalPages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));

  return (
    <div>
      <PageHeader
        title="Auditoría"
        description={`${count ?? 0} evento${count === 1 ? "" : "s"} registrado${count === 1 ? "" : "s"}. Solo lectura.`}
      />

      {!data?.length ? (
        <EmptyState
          icon={<History aria-hidden className="h-8 w-8" />}
          title="Sin eventos de auditoría"
          description="Las acciones relevantes (altas, bajas, cambios de estado) quedan registradas acá."
        />
      ) : (
        <div className="rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <Table>
            <THead>
              <TR>
                <TH>Fecha</TH>
                <TH>Actor</TH>
                <TH>Acción</TH>
                <TH>Entidad</TH>
                <TH>Detalle</TH>
              </TR>
            </THead>
            <TBody>
              {(data ?? []).map((log) => {
                const actor = log.profiles as unknown as {
                  full_name: string | null;
                  email: string | null;
                } | null;
                return (
                  <TR key={log.id}>
                    <TD className="whitespace-nowrap text-zinc-500">
                      {formatDateTime(log.created_at)}
                    </TD>
                    <TD>{actor?.full_name ?? actor?.email ?? "Sistema"}</TD>
                    <TD>
                      <Badge
                        tone={
                          log.action.includes("deleted") ||
                          log.action.includes("cancelled")
                            ? "danger"
                            : log.action.includes("created")
                              ? "success"
                              : "info"
                        }
                      >
                        {log.action}
                      </Badge>
                    </TD>
                    <TD className="text-zinc-500">
                      {log.entity_type}
                      {log.entity_id ? ` · ${String(log.entity_id).slice(0, 8)}` : ""}
                    </TD>
                    <TD className="max-w-[240px] truncate font-mono text-xs text-zinc-500">
                      {log.after_data ? JSON.stringify(log.after_data).slice(0, 80) : "—"}
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>

          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-zinc-100 px-4 py-3 text-sm dark:border-zinc-800">
              <span className="text-zinc-500">
                Página {page} de {totalPages}
              </span>
              <div className="flex gap-2">
                {page > 1 && (
                  <a
                    href={`/admin/audit?page=${page - 1}`}
                    className="rounded-lg border border-zinc-200 px-3 py-1.5 hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
                  >
                    Anterior
                  </a>
                )}
                {page < totalPages && (
                  <a
                    href={`/admin/audit?page=${page + 1}`}
                    className="rounded-lg border border-zinc-200 px-3 py-1.5 hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
                  >
                    Siguiente
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
