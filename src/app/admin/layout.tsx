import { redirect } from "next/navigation";
import {
  requireUser,
  getActiveCompany,
  getSessionUser,
} from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { AdminShell } from "./admin-shell";

export const metadata = {
  title: "Panel administrativo",
  robots: { index: false, follow: false },
};

/**
 * Admin layout: authenticates, resolves the active tenant, loads the
 * enabled modules (server-side; the sidebar never shows what RLS blocks),
 * and renders the shell. Page-level permission checks happen in each page
 * via requirePermission().
 */
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  const company = await getActiveCompany();
  if (!company) redirect("/onboarding");

  const supabase = await createClient();
  if (!supabase) redirect("/setup");

  // Enabled modules for navigation.
  const { data: moduleRows } = await supabase
    .from("company_modules")
    .select("module_key, enabled")
    .eq("company_id", company.id)
    .eq("enabled", true);

  // Only serializable keys cross the RSC boundary — icon components must
  // be resolved on the client (AdminShell) or React #441 breaks /admin.
  const enabledKeys = (moduleRows ?? []).map((r) => r.module_key);

  // Companies the user can switch to.
  const { data: memberships } = await supabase
    .from("company_members")
    .select("company_id, companies:company_id ( id, name, slug )")
    .eq("user_id", user.id)
    .eq("status", "active");

  const companies = (memberships ?? [])
    .map((m) => m.companies as unknown as { id: string; name: string; slug: string } | null)
    .filter((c): c is { id: string; name: string; slug: string } => Boolean(c));

  // Display name.
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, email")
    .eq("id", user.id)
    .maybeSingle();

  const userName = profile?.full_name || profile?.email || user.email;

  return (
    <AdminShell
      enabledKeys={enabledKeys}
      companyName={company.name}
      companies={companies}
      activeCompanyId={company.id}
      userName={userName}
      primaryColor={company.primaryColor}
    >
      {children}
    </AdminShell>
  );
}

// Re-export for pages that need the session in this segment.
export { getSessionUser };
