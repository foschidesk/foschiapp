import { requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { PageHeader, Alert } from "@/components/ui/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { ModulesGrid } from "./modules-grid";

export const dynamic = "force-dynamic";
export const metadata = { title: "Módulos" };

export default async function ModulesPage() {
  const { company } = await requirePermission("modules", "read");
  const supabase = await createClient();
  if (!supabase) return <Alert>Supabase no está configurado.</Alert>;

  const [{ data: registry }, { data: companyModules }, canManageRes] =
    await Promise.all([
      supabase
        .from("modules")
        .select("key, name, description, icon, route, category, dependencies, is_core, sort_order")
        .order("sort_order"),
      supabase
        .from("company_modules")
        .select("module_key, enabled")
        .eq("company_id", company.id),
      supabase.rpc("has_permission", {
        p_company: company.id,
        p_module: "modules",
        p_action: "manage",
      }),
    ]);

  const enabledMap = new Map(
    (companyModules ?? []).map((m) => [m.module_key, m.enabled])
  );

  const items = (registry ?? []).map((m) => ({
    key: m.key,
    name: m.name,
    description: m.description ?? "",
    icon: m.icon ?? null,
    route: m.route ?? null,
    category: m.category,
    dependencies: m.dependencies ?? [],
    isCore: m.is_core,
    enabled: enabledMap.get(m.key) ?? false,
  }));

  return (
    <div>
      <PageHeader
        title="Módulos"
        description="Activá o desactivá funcionalidades para esta empresa. Los módulos desactivados ocultan rutas y bloquean operaciones en el backend."
      />
      <ModulesGrid
        items={items}
        canManage={canManageRes.data === true}
        companyId={company.id}
      />
      <Card className="mt-6">
        <CardContent className="text-sm text-zinc-500">
          Los módulos marcados como «núcleo» no se pueden desactivar porque el
          panel depende de ellos (dashboard, configuración, equipo, auditoría).
        </CardContent>
      </Card>
    </div>
  );
}
