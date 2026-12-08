import { requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { createProductAction } from "@/modules/products/actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader, Breadcrumbs, Alert } from "@/components/ui/page-header";
import { ProductForm } from "../product-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Nuevo producto" };

export default async function NewProductPage() {
  const { company } = await requirePermission("products", "create");
  const supabase = await createClient();

  const categories = supabase
    ? (
        await supabase
          .from("product_categories")
          .select("id, name")
          .eq("company_id", company.id)
          .is("deleted_at", null)
          .order("name")
      ).data ?? []
    : [];

  return (
    <div className="max-w-2xl">
      <Breadcrumbs
        items={[{ label: "Productos", href: "/admin/products" }, { label: "Nuevo producto" }]}
      />
      <PageHeader title="Nuevo producto" />
      {!supabase && <Alert>Supabase no está configurado.</Alert>}
      <Card>
        <CardHeader>
          <CardTitle>Datos del producto</CardTitle>
        </CardHeader>
        <CardContent>
          <ProductForm
            action={createProductAction}
            submitLabel="Crear producto"
            categories={categories}
          />
        </CardContent>
      </Card>
    </div>
  );
}
