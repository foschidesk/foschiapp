import { requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { createServiceAction } from "@/modules/services/actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader, Breadcrumbs, Alert } from "@/components/ui/page-header";
import { ServiceForm } from "../service-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Nuevo servicio" };

export default async function NewServicePage() {
  const { company } = await requirePermission("services", "create");
  const supabase = await createClient();

  const categories = supabase
    ? (
        await supabase
          .from("service_categories")
          .select("id, name")
          .eq("company_id", company.id)
          .is("deleted_at", null)
          .order("name")
      ).data ?? []
    : [];

  return (
    <div className="max-w-2xl">
      <Breadcrumbs
        items={[{ label: "Servicios", href: "/admin/services" }, { label: "Nuevo servicio" }]}
      />
      <PageHeader title="Nuevo servicio" />
      {!supabase && <Alert>Supabase no está configurado.</Alert>}
      <Card>
        <CardHeader>
          <CardTitle>Datos del servicio</CardTitle>
        </CardHeader>
        <CardContent>
          <ServiceForm
            action={createServiceAction}
            submitLabel="Crear servicio"
            categories={categories}
          />
        </CardContent>
      </Card>
    </div>
  );
}
