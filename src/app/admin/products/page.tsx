import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { formatMoney } from "@/lib/utils";
import { PageHeader, Alert } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Plus, Package } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Productos" };

const PAGE_SIZE = 20;

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const { company } = await requirePermission("products", "read");
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const page = Math.max(1, parseInt(sp.page ?? "1", 10) || 1);

  const supabase = await createClient();
  if (!supabase) return <Alert>Supabase no está configurado.</Alert>;

  let query = supabase
    .from("products")
    .select("id, name, sku, price, currency, stock_qty, track_stock, is_active, is_featured", {
      count: "exact",
    })
    .eq("company_id", company.id)
    .is("deleted_at", null)
    .order("name")
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);

  if (q) query = query.or(`name.ilike.%${q}%,sku.ilike.%${q}%`);

  const { data, count, error } = await query;
  if (error) return <Alert>Error al cargar productos: {error.message}</Alert>;

  const totalPages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));

  return (
    <div>
      <PageHeader
        title="Productos"
        description={`${count ?? 0} producto${count === 1 ? "" : "s"}`}
        actions={
          <Link href="/admin/products/new">
            <Button>
              <Plus aria-hidden className="h-4 w-4" /> Nuevo producto
            </Button>
          </Link>
        }
      />

      <form role="search" method="GET" className="mb-4 max-w-sm">
        <label htmlFor="product-search" className="sr-only">
          Buscar productos
        </label>
        <input
          id="product-search"
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Buscar por nombre o SKU…"
          className="h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm focus:border-[var(--brand,#4f46e5)] focus:outline-none focus:ring-2 focus:ring-[var(--brand,#4f46e5)]/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
        />
      </form>

      {(data ?? []).length === 0 ? (
        <EmptyState
          icon={<Package aria-hidden className="h-8 w-8" />}
          title={q ? "Sin resultados" : "Todavía no hay productos"}
          description={q ? "Probá con otro término." : "Cargá tu primer producto."}
          action={
            !q && (
              <Link href="/admin/products/new">
                <Button>Crear producto</Button>
              </Link>
            )
          }
        />
      ) : (
        <div className="rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <Table>
            <THead>
              <TR>
                <TH>Producto</TH>
                <TH>SKU</TH>
                <TH>Precio</TH>
                <TH>Stock</TH>
                <TH>Estado</TH>
                <TH className="text-right">Acciones</TH>
              </TR>
            </THead>
            <TBody>
              {(data ?? []).map((p) => (
                <TR key={p.id}>
                  <TD className="font-medium text-zinc-900 dark:text-zinc-100">
                    <Link href={`/admin/products/${p.id}`} className="hover:underline">
                      {p.name}
                      {p.is_featured && (
                        <Badge tone="brand" className="ml-2">
                          Destacado
                        </Badge>
                      )}
                    </Link>
                  </TD>
                  <TD className="font-mono text-xs">{p.sku ?? "—"}</TD>
                  <TD className="tabular-nums">
                    {formatMoney(Number(p.price), p.currency || company.currency)}
                  </TD>
                  <TD>
                    {p.track_stock ? (
                      Number(p.stock_qty) <= 0 ? (
                        <Badge tone="danger">Sin stock</Badge>
                      ) : (
                        <span className="tabular-nums">{Number(p.stock_qty)}</span>
                      )
                    ) : (
                      <span className="text-zinc-400">—</span>
                    )}
                  </TD>
                  <TD>
                    <Badge tone={p.is_active ? "success" : "default"}>
                      {p.is_active ? "Activo" : "Inactivo"}
                    </Badge>
                  </TD>
                  <TD className="text-right">
                    <Link
                      href={`/admin/products/${p.id}`}
                      className="text-sm font-medium text-[var(--brand,#4f46e5)] hover:underline"
                    >
                      Editar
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
                    href={`/admin/products?${new URLSearchParams({ ...(q ? { q } : {}), page: String(page - 1) })}`}
                    className="rounded-lg border border-zinc-200 px-3 py-1.5 hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
                  >
                    Anterior
                  </Link>
                )}
                {page < totalPages && (
                  <Link
                    href={`/admin/products?${new URLSearchParams({ ...(q ? { q } : {}), page: String(page + 1) })}`}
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
