import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { PageHeader, Alert } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import {
  Table, THead, TBody, TR, TH, TD,
} from "@/components/ui/table";
import { Badge, statusTone } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { CustomersClient } from "./customers-client";
import { Plus, Users } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Clientes" };

interface SearchParams {
  q?: string;
  page?: string;
}

const PAGE_SIZE = 20;

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const { company } = await requirePermission("customers", "read");
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const page = Math.max(1, parseInt(sp.page ?? "1", 10) || 1);

  const supabase = await createClient();
  if (!supabase) return <Alert>Supabase no está configurado.</Alert>;

  let query = supabase
    .from("customers")
    .select(
      "id, first_name, last_name, email, phone, status, created_at",
      { count: "exact" }
    )
    .eq("company_id", company.id)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);

  if (q) {
    query = query.or(
      `first_name.ilike.%${q}%,last_name.ilike.%${q}%,email.ilike.%${q}%`
    );
  }

  const { data, count, error } = await query;
  if (error) return <Alert>Error al cargar clientes: {error.message}</Alert>;

  const totalPages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));

  return (
    <div>
      <PageHeader
        title="Clientes"
        description={`${count ?? 0} cliente${count === 1 ? "" : "s"} registrado${count === 1 ? "" : "s"}`}
        actions={
          <Link href="/admin/customers/new">
            <Button>
              <Plus aria-hidden className="h-4 w-4" /> Nuevo cliente
            </Button>
          </Link>
        }
      />

      <CustomersClient q={q} />

      {(data ?? []).length === 0 ? (
        <div className="mt-6">
          <EmptyState
            icon={<Users aria-hidden className="h-8 w-8" />}
            title={q ? "Sin resultados" : "Todavía no hay clientes"}
            description={
              q
                ? `No encontramos clientes para «${q}».`
                : "Cargá tu primer cliente para empezar a trabajar."
            }
            action={
              !q && (
                <Link href="/admin/customers/new">
                  <Button>Crear cliente</Button>
                </Link>
              )
            }
          />
        </div>
      ) : (
        <div className="mt-4 rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <Table>
            <THead>
              <TR>
                <TH>Nombre</TH>
                <TH>Email</TH>
                <TH>Teléfono</TH>
                <TH>Estado</TH>
                <TH>Alta</TH>
                <TH className="text-right">Acciones</TH>
              </TR>
            </THead>
            <TBody>
              {(data ?? []).map((c) => (
                <TR key={c.id}>
                  <TD className="font-medium text-zinc-900 dark:text-zinc-100">
                    <Link
                      href={`/admin/customers/${c.id}`}
                      className="hover:underline"
                    >
                      {c.first_name} {c.last_name}
                    </Link>
                  </TD>
                  <TD>{c.email ?? "—"}</TD>
                  <TD>{c.phone ?? "—"}</TD>
                  <TD>
                    <Badge tone={statusTone(c.status)}>{c.status}</Badge>
                  </TD>
                  <TD className="text-zinc-500">
                    {new Date(c.created_at).toLocaleDateString("es-AR")}
                  </TD>
                  <TD className="text-right">
                    <Link
                      href={`/admin/customers/${c.id}`}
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
                    href={`/admin/customers?${new URLSearchParams({
                      ...(q ? { q } : {}),
                      page: String(page - 1),
                    })}`}
                    className="rounded-lg border border-zinc-200 px-3 py-1.5 hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
                  >
                    Anterior
                  </Link>
                )}
                {page < totalPages && (
                  <Link
                    href={`/admin/customers?${new URLSearchParams({
                      ...(q ? { q } : {}),
                      page: String(page + 1),
                    })}`}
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
