import { requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader, Breadcrumbs, Alert } from "@/components/ui/page-header";
import { OrderCreateForm } from "../order-create-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Nuevo pedido" };

export default async function NewOrderPage() {
  const { company } = await requirePermission("orders", "create");
  const supabase = await createClient();
  if (!supabase) return <Alert>Supabase no está configurado.</Alert>;

  const [customersRes, productsRes, servicesRes] = await Promise.all([
    supabase
      .from("customers")
      .select("id, first_name, last_name")
      .eq("company_id", company.id)
      .is("deleted_at", null)
      .order("first_name"),
    supabase
      .from("products")
      .select("id, name, price")
      .eq("company_id", company.id)
      .is("deleted_at", null)
      .eq("is_active", true)
      .order("name"),
    supabase
      .from("services")
      .select("id, name, price")
      .eq("company_id", company.id)
      .is("deleted_at", null)
      .eq("is_active", true)
      .order("name"),
  ]);

  const customers = (customersRes.data ?? []).map((c) => ({
    id: c.id,
    label: `${c.first_name} ${c.last_name}`.trim(),
  }));

  return (
    <div className="max-w-3xl">
      <Breadcrumbs
        items={[{ label: "Pedidos", href: "/admin/orders" }, { label: "Nuevo pedido" }]}
      />
      <PageHeader title="Nuevo pedido" description="Los totales se calculan en el servidor." />
      <Card>
        <CardHeader>
          <CardTitle>Composición del pedido</CardTitle>
        </CardHeader>
        <CardContent>
          <OrderCreateForm
            customers={customers}
            products={(productsRes.data ?? []).map((p) => ({
              id: p.id,
              name: p.name,
              price: Number(p.price),
            }))}
            services={(servicesRes.data ?? []).map((s) => ({
              id: s.id,
              name: s.name,
              price: Number(s.price),
            }))}
          />
        </CardContent>
      </Card>
    </div>
  );
}
