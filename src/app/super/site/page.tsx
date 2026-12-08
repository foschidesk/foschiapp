import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { PageHeader, Alert } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SiteSettingsForm } from "./site-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sitio · Super Admin" };

/**
 * Platform-level site settings (landing content) stored in a single-row
 * table guarded by platform-admin only.
 */
export default async function SuperSitePage() {
  const user = await requireUser();
  const supabase = await createClient();
  if (!supabase) return <Alert>Supabase no está configurado.</Alert>;

  const { data: profile } = await supabase
    .from("profiles")
    .select("is_platform_admin")
    .eq("id", user.id)
    .maybeSingle();
  if (!profile?.is_platform_admin) return <Alert>Sin acceso.</Alert>;

  // site_settings uses service-definer reads; fall back to defaults when absent.
  const settings: Record<string, string> = {};
  try {
    const { data } = await supabase
      .from("site_settings")
      .select("key, value")
      .limit(50);
    for (const row of data ?? []) {
      settings[row.key] = String(row.value ?? "");
    }
  } catch {
    /* table optional in MVP */
  }

  return (
    <div className="max-w-2xl">
      <PageHeader
        title="Configuración del sitio"
        description="Contenido de la landing pública y datos de la plataforma."
      />
      <Card>
        <CardHeader>
          <CardTitle>Landing pública</CardTitle>
        </CardHeader>
        <CardContent>
          <SiteSettingsForm defaults={settings} />
        </CardContent>
      </Card>
    </div>
  );
}
