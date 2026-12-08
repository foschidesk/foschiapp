import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader, Alert } from "@/components/ui/page-header";
import { ProfileForm } from "./profile-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Mi perfil" };

export default async function PortalProfilePage() {
  const user = await requireUser();
  const supabase = await createClient();
  if (!supabase) return <Alert>Supabase no está configurado.</Alert>;

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, email, phone, locale")
    .eq("id", user.id)
    .maybeSingle();

  return (
    <div className="max-w-lg">
      <PageHeader title="Mi perfil" description="Datos de tu cuenta personal." />
      <Card>
        <CardHeader>
          <CardTitle>Datos</CardTitle>
        </CardHeader>
        <CardContent>
          <ProfileForm
            defaultValues={{
              full_name: profile?.full_name ?? "",
              email: profile?.email ?? user.email,
              phone: profile?.phone ?? "",
            }}
          />
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Seguridad</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-zinc-600 dark:text-zinc-300">
          <p>
            Email verificado: <strong>{profile?.email ?? user.email}</strong>
          </p>
          <p className="text-zinc-500">
            Para cambiar tu contraseña, usá «¿Olvidaste tu contraseña?» en la
            pantalla de inicio de sesión.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
