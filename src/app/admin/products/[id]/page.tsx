import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  updateProductAction,
  adjustStockAction,
} from "@/modules/products/actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader, Breadcrumbs, Alert } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { formatMoney, formatDateTime } from "@/lib/utils";
import { ProductForm } from "../product-form";
import { DeleteProductButton } from "./delete-button";
import { StockAdjustForm } from "./stock-adjust";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { company } = await requirePermission("products", "read");
  const supabase = await createClient();
  if (!supabase) return <Alert>Supabase no está configurado.</Alert>;

  const { data: product } = await supabase
    .from("products")
    .select("*")
    .eq("id", id)
    .eq("company_id", company.id)
    .is("deleted_at", null)
    .maybeSingle();
  if (!product) notFound();

  const [{ data: categories }, { data: movements }, permRes] = await Promise.all([
    supabase
      .from("product_categories")
      .select("id, name")
      .eq("company_id", company.id)
      .is("deleted_at", null)
      .order("name"),
    supabase
      .from("stock_movements")
      .select("id, kind, quantity, reason, created_at")
      .eq("product_id", id)
      .eq("company_id", company.id)
      .order("created_at", { ascending: false })
      .limit(10),
    supabase.rpc("has_permission", {
      p_company: company.id,
      p_module: "inventory",
      p_action: "create",
    }),
  ]);
  const canAdjust = permRes.data === true;

  return (
    <div className="max-w-4xl">
      <Breadcrumbs
        items={[{ label: "Productos", href: "/admin/products" }, { label: product.name }]}
      />
      <PageHeader
        title={product.name}
        description={product.sku ? `SKU ${product.sku}` : undefined}
        actions={
          <div className="flex items-center gap-2">
            <Badge tone={product.is_active ? "success" : "default"}>
              {product.is_active ? "Activo" : "Inactivo"}
            </Badge>
            <DeleteProductButton id={product.id} />
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Datos del producto</CardTitle>
          </CardHeader>
          <CardContent>
            <ProductForm
              action={updateProductAction}
              submitLabel="Guardar cambios"
              id={product.id}
              categories={categories ?? []}
              defaultValues={{
                name: product.name ?? "",
                description: product.description ?? "",
                sku: product.sku ?? "",
                brand: product.brand ?? "",
                price: String(product.price ?? 0),
                cost: String(product.cost ?? 0),
                stock_qty: String(product.stock_qty ?? 0),
                low_stock_threshold: String(product.low_stock_threshold ?? 0),
                track_stock: product.track_stock ? "true" : "false",
                is_active: product.is_active ? "true" : "false",
                is_featured: product.is_featured ? "true" : "false",
                category_id: product.category_id ?? "",
              }}
              redirectTo={`/admin/products/${product.id}`}
            />
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>
                Precio:{" "}
                {formatMoney(Number(product.price), product.currency || company.currency)}
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-zinc-500">Costo</p>
                <p className="font-semibold tabular-nums">
                  {formatMoney(Number(product.cost), product.currency || company.currency)}
                </p>
              </div>
              <div>
                <p className="text-zinc-500">Stock actual</p>
                <p className="font-semibold tabular-nums">
                  {product.track_stock ? Number(product.stock_qty) : "No controlado"}
                </p>
              </div>
            </CardContent>
          </Card>

          {canAdjust && (
            <Card>
              <CardHeader>
                <CardTitle>Ajustar stock</CardTitle>
              </CardHeader>
              <CardContent>
                <StockAdjustForm productId={product.id} action={adjustStockAction} />
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Movimientos recientes</CardTitle>
            </CardHeader>
            <CardContent>
              {!movements?.length ? (
                <p className="text-sm text-zinc-500">Sin movimientos registrados.</p>
              ) : (
                <ul className="divide-y divide-zinc-100 text-sm dark:divide-zinc-800">
                  {movements.map((m) => (
                    <li key={m.id} className="flex items-center justify-between py-2">
                      <span className="text-zinc-700 dark:text-zinc-300">
                        {m.kind} · {m.reason ?? "—"}
                      </span>
                      <span className="flex items-center gap-2">
                        <span
                          className={`tabular-nums font-medium ${
                            Number(m.quantity) >= 0
                              ? "text-emerald-600"
                              : "text-red-600"
                          }`}
                        >
                          {Number(m.quantity) > 0 ? "+" : ""}
                          {Number(m.quantity)}
                        </span>
                        <span className="text-xs text-zinc-400">
                          {formatDateTime(m.created_at)}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
