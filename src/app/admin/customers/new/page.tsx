import { requirePermission } from "@/lib/auth/session";
import { createCustomerAction } from "@/modules/customers/actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader, Breadcrumbs } from "@/components/ui/page-header";
import { CustomerForm } from "../customer-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Nuevo cliente" };

export default async function NewCustomerPage() {
  await requirePermission("customers", "create");

  return (
    <div className="max-w-2xl">
      <Breadcrumbs
        items={[
          { label: "Clientes", href: "/admin/customers" },
          { label: "Nuevo cliente" },
        ]}
      />
      <PageHeader title="Nuevo cliente" description="Cargá los datos del cliente." />
      <Card>
        <CardHeader>
          <CardTitle>Datos del cliente</CardTitle>
        </CardHeader>
        <CardContent>
          <CustomerForm action={createCustomerAction} submitLabel="Crear cliente" />
        </CardContent>
      </Card>
    </div>
  );
}
