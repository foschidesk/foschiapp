import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { updateServiceAction } from "@/modules/services/actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader, Breadcrumbs, Alert } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { ServiceForm } from "../service-form";

export const dynamic = "force-dynamic";

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { company } = await requirePermission("services", "read");
  const supabase = await createClient();
  if (!supabase) return <Alert>Supabase no está configurado.</Alert>;

  const { data: service } = await supabase
    .from("services")
    .select("*")
    .eq("id", id)
    .eq("company_id", company.id)
    .is("deleted_at", null)
    .maybeSingle();
  if (!service) notFound();

  const { data: categories } = await supabase
    .from("service_categories")
    .select("id, name")
    .eq("company_id", company.id)
    .is("deleted_at", null)
    .order("name");

  return (
    <div className="max-w-2xl">
      <Breadcrumbs
        items={[{ label: "Servicios", href: "/admin/services" }, { label: service.name }]}
      />
      <PageHeader
        title={service.name}
        actions={
          <Badge tone={service.is_active ? "success" : "default"}>
            {service.is_active ? "Activo" : "Inactivo"}
          </Badge>
        }
      />
      <Card>
        <CardHeader>
          <CardTitle>Editar servicio</CardTitle>
        </CardHeader>
        <CardContent>
          <ServiceForm
            action={updateServiceAction}
            submitLabel="Guardar cambios"
            id={service.id}
            categories={categories ?? []}
            defaultValues={{
              name: service.name ?? "",
              description: service.description ?? "",
              duration_min: String(service.duration_min ?? 30),
              price: String(service.price ?? 0),
              requirements: service.requirements ?? "",
              is_active: service.is_active ? "true" : "false",
              category_id: service.category_id ?? "",
            }}
            redirectTo={`/admin/services/${service.id}`}
          />
        </CardContent>
      </Card>
    </div>
  );
}
