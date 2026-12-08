import { requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { updateSettingsAction } from "@/modules/company/actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader, Alert } from "@/components/ui/page-header";
import { SettingsForm } from "./settings-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Configuración" };

export default async function SettingsPage() {
  const { company } = await requirePermission("settings", "read");
  const supabase = await createClient();
  if (!supabase) return <Alert>Supabase no está configurado.</Alert>;

  const { data: full } = await supabase
    .from("companies")
    .select("*")
    .eq("id", company.id)
    .single();

  const canManage =
    (
      await supabase.rpc("has_permission", {
        p_company: company.id,
        p_module: "settings",
        p_action: "manage",
      })
    ).data === true;

  const { data: branches } = await supabase
    .from("branches")
    .select("id, name, address, is_default, is_active")
    .eq("company_id", company.id)
    .is("deleted_at", null)
    .order("name");

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Configuración"
        description="Datos del negocio, preferencias y sucursales."
      />

      {!canManage && (
        <div className="mb-4">
          <Alert tone="info">
            Tenés acceso de solo lectura. Contactá a un administrador para
            modificar la configuración.
          </Alert>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Datos del negocio</CardTitle>
        </CardHeader>
        <CardContent>
          <SettingsForm
            action={updateSettingsAction}
            disabled={!canManage}
            defaultValues={{
              name: full?.name ?? company.name,
              legal_name: full?.legal_name ?? "",
              email: full?.email ?? "",
              phone: full?.phone ?? "",
              website: full?.website ?? "",
              currency: full?.currency ?? company.currency,
              timezone: full?.timezone ?? company.timezone,
              locale: full?.locale ?? company.locale,
              primary_color: full?.primary_color ?? company.primaryColor,
              booking_cancel_hours: String(full?.booking_cancel_hours ?? 24),
            }}
          />
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Sucursales</CardTitle>
        </CardHeader>
        <CardContent>
          {!branches?.length ? (
            <p className="text-sm text-zinc-500">
              Solo existe la sucursal «Principal» (creada automáticamente).
            </p>
          ) : (
            <ul className="divide-y divide-zinc-100 text-sm dark:divide-zinc-800">
              {branches.map((b) => (
                <li key={b.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <p className="font-medium text-zinc-800 dark:text-zinc-200">
                      {b.name}
                      {b.is_default && (
                        <span className="ml-2 text-xs text-zinc-400">(principal)</span>
                      )}
                    </p>
                    {b.address && (
                      <p className="text-xs text-zinc-500">{b.address}</p>
                    )}
                  </div>
                  <span
                    className={`text-xs font-medium ${
                      b.is_active ? "text-emerald-600" : "text-zinc-400"
                    }`}
                  >
                    {b.is_active ? "Activa" : "Inactiva"}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-xs text-zinc-400">
            La gestión completa de sucursales está disponible en el módulo
            «Sucursales».
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
