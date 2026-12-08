import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { PageHeader, Alert } from "@/components/ui/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { formatDate, formatMoney } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Empresas · Super Admin" };

/**
 * Platform overview: all tenants (service-role client after explicit
 * is_platform_admin verification — RLS is bypassed intentionally here).
 */
export default async function SuperCompaniesPage() {
  const user = await requireUser();
  const supabase = await createClient();
  if (!supabase) return <Alert>Supabase no está configurado.</Alert>;

  const { data: profile } = await supabase
    .from("profiles")
    .select("is_platform_admin")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile?.is_platform_admin) {
    return <Alert>Sin acceso a esta sección.</Alert>;
  }

  const { data: companies, error } = await supabase
    .from("companies")
    .select(
      `id, name, slug, status, currency, created_at,
       company_members ( count ),
       company_modules ( count )`
    )
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) return <Alert>Error al cargar empresas: {error.message}</Alert>;

  const totalMembers = (companies ?? []).reduce(
    (s, c) => s + ((c.company_members as unknown as Array<{ count: number }>)[0]?.count ?? 0),
    0
  );

  return (
    <div>
      <PageHeader
        title="Empresas en la plataforma"
        description="Vista global de todos los tenants. Las acciones de escritura sobre datos de tenants se realizan con autorización explícita y quedan auditadas."
      />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="bg-zinc-900">
          <CardContent>
            <p className="text-xs uppercase tracking-wide text-zinc-400">Empresas</p>
            <p className="mt-1 text-2xl font-semibold">{companies?.length ?? 0}</p>
          </CardContent>
        </Card>
        <Card className="bg-zinc-900">
          <CardContent>
            <p className="text-xs uppercase tracking-wide text-zinc-400">
              Miembros totales
            </p>
            <p className="mt-1 text-2xl font-semibold">{totalMembers}</p>
          </CardContent>
        </Card>
        <Card className="bg-zinc-900">
          <CardContent>
            <p className="text-xs uppercase tracking-wide text-zinc-400">
              Activas
            </p>
            <p className="mt-1 text-2xl font-semibold">
              {(companies ?? []).filter((c) => c.status === "active").length}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-zinc-900">
        <CardContent>
          {!companies?.length ? (
            <p className="text-sm text-zinc-400">Sin empresas registradas.</p>
          ) : (
            <Table>
              <THead>
                <TR>
                  <TH>Empresa</TH>
                  <TH>Slug</TH>
                  <TH>Estado</TH>
                  <TH>Miembros</TH>
                  <TH>Módulos</TH>
                  <TH>Creada</TH>
                </TR>
              </THead>
              <TBody>
                {companies.map((c) => (
                  <TR key={c.id}>
                    <TD className="font-medium text-zinc-100">{c.name}</TD>
                    <TD className="font-mono text-xs text-zinc-400">{c.slug}</TD>
                    <TD>
                      <Badge tone={c.status === "active" ? "success" : "danger"}>
                        {c.status}
                      </Badge>
                    </TD>
                    <TD>
                      {(c.company_members as unknown as Array<{ count: number }>)[0]
                        ?.count ?? 0}
                    </TD>
                    <TD>
                      {(c.company_modules as unknown as Array<{ count: number }>)[0]
                        ?.count ?? 0}
                    </TD>
                    <TD className="text-zinc-400">{formatDate(c.created_at)}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <p className="mt-4 text-xs text-zinc-500">
        Nota: {formatMoney(0)} — el panel no presenta reportes financieros
        contables; los datos mostrados son operativos.
      </p>
    </div>
  );
}
