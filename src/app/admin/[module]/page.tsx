import { notFound } from "next/navigation";
import { requirePermission, isModuleEnabled } from "@/lib/auth/session";
import { NAV_REGISTRY } from "@/modules/navigation/registry";
import { PageHeader, Alert } from "@/components/ui/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

/**
 * Placeholder for registry modules that are enabled and permission-gated
 * but whose full UI ships in a later stage. Hiding is NOT protection —
 * we still enforce identity + membership + permission server-side.
 */
export default async function ModulePlaceholderPage({
  params,
}: {
  params: Promise<{ module: string }>;
}) {
  const { module: moduleKey } = await params;
  const item = NAV_REGISTRY[moduleKey];
  if (!item || moduleKey === "dashboard") notFound();

  // Known module: require read permission on it (server-side gate).
  const access = await requirePermission(moduleKey, "read").catch(() => null);
  if (!access) {
    return (
      <div>
        <PageHeader title={item.label} />
        <Alert>No tenés permiso para acceder a este módulo.</Alert>
      </div>
    );
  }

  const enabled = await isModuleEnabled(moduleKey).catch(() => false);

  return (
    <div>
      <PageHeader
        title={item.label}
        description={`Módulo «${item.label}» · grupo ${item.group}`}
      />
      {!enabled && (
        <Alert tone="warning">
          Este módulo está deshabilitado para tu empresa. Activalo desde
          Módulos.
        </Alert>
      )}
      <Card>
        <CardContent>
          <div className="flex items-center gap-3">
            <Badge tone="info">En desarrollo</Badge>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              La interfaz completa de {item.label} llega en la siguiente etapa.
              El módulo ya está registrado, con permisos y RLS aplicados.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
