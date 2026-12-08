import { requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { inviteMemberAction } from "@/modules/company/actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader, Alert } from "@/components/ui/page-header";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import { InviteForm } from "./invite-form";
import { RolesLegend } from "./roles-legend";

export const dynamic = "force-dynamic";
export const metadata = { title: "Equipo" };

export default async function TeamPage() {
  const { company } = await requirePermission("team", "read");
  const supabase = await createClient();
  if (!supabase) return <Alert>Supabase no está configurado.</Alert>;

  const [{ data: members }, { data: roles }, canManageRes, { data: invitations }] =
    await Promise.all([
      supabase
        .from("company_members")
        .select(
          `id, status, created_at,
           roles:role_id ( key, name ),
           profiles:user_id ( full_name, email )`
        )
        .eq("company_id", company.id)
        .order("created_at"),
      supabase
        .from("roles")
        .select("id, key, name, description")
        .is("company_id", null)
        .neq("key", "super_admin")
        .order("key"),
      supabase.rpc("has_permission", {
        p_company: company.id,
        p_module: "team",
        p_action: "manage",
      }),
      supabase
        .from("invitations")
        .select("id, email, kind, expires_at, created_at, roles:role_id ( name )")
        .eq("company_id", company.id)
        .is("accepted_at", null)
        .gt("expires_at", new Date().toISOString())
        .order("created_at", { ascending: false }),
    ]);

  const canManage = canManageRes.data === true;

  return (
    <div className="max-w-4xl">
      <PageHeader
        title="Equipo"
        description="Miembros, roles y permisos de la organización."
      />

      <Card>
        <CardHeader>
          <CardTitle>Miembros ({members?.length ?? 0})</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <THead>
              <TR>
                <TH>Nombre</TH>
                <TH>Email</TH>
                <TH>Rol</TH>
                <TH>Estado</TH>
                <TH>Alta</TH>
              </TR>
            </THead>
            <TBody>
              {(members ?? []).map((m) => {
                const p = m.profiles as unknown as {
                  full_name: string | null;
                  email: string | null;
                } | null;
                const role = m.roles as unknown as { key: string; name: string } | null;
                return (
                  <TR key={m.id}>
                    <TD className="font-medium text-zinc-900 dark:text-zinc-100">
                      {p?.full_name ?? "—"}
                    </TD>
                    <TD>{p?.email ?? "—"}</TD>
                    <TD>
                      <Badge tone="brand">{role?.name ?? role?.key ?? "—"}</Badge>
                    </TD>
                    <TD>
                      <Badge
                        tone={
                          m.status === "active"
                            ? "success"
                            : m.status === "invited"
                              ? "warning"
                              : "danger"
                        }
                      >
                        {m.status}
                      </Badge>
                    </TD>
                    <TD className="text-zinc-500">{formatDate(m.created_at)}</TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        </CardContent>
      </Card>

      {canManage && (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Invitar miembro</CardTitle>
            </CardHeader>
            <CardContent>
              <InviteForm
                action={inviteMemberAction}
                roles={(roles ?? []).map((r) => ({ id: r.id, name: r.name }))}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Invitaciones pendientes</CardTitle>
            </CardHeader>
            <CardContent>
              {!invitations?.length ? (
                <p className="text-sm text-zinc-500">Sin invitaciones pendientes.</p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {invitations.map((inv) => (
                    <li
                      key={inv.id}
                      className="flex items-center justify-between rounded-lg border border-zinc-100 px-3 py-2 dark:border-zinc-800"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium">{inv.email}</p>
                        <p className="text-xs text-zinc-500">
                          {(inv.roles as unknown as { name: string } | null)?.name ?? "—"} ·
                          vence {formatDate(inv.expires_at)}
                        </p>
                      </div>
                      <Badge tone="warning">pendiente</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      <div className="mt-6">
        <RolesLegend roles={(roles ?? []).map((r) => ({ name: r.name, description: r.description }))} />
      </div>
    </div>
  );
}
