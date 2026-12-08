import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getAppUrl } from "@/lib/env";

export const ACTIVE_COMPANY_COOKIE = "fd_active_company";

export interface SessionUser {
  id: string;
  email: string;
}

/**
 * Returns the authenticated user or null.
 * Throws no redirects — callers decide.
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  const supabase = await createClient();
  if (!supabase) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;
  return { id: user.id, email: user.email ?? "" };
}

/** Require an authenticated user; redirects to /login otherwise. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

/**
 * Resolve the active company for the current user from the cookie.
 * Validates membership server-side — never trusts the cookie alone.
 * Returns null when the user belongs to no company (→ onboarding).
 */
export async function getActiveCompany(): Promise<{
  id: string;
  name: string;
  slug: string;
  currency: string;
  timezone: string;
  locale: string;
  primaryColor: string;
} | null> {
  const user = await getSessionUser();
  if (!user) return null;

  const supabase = await createClient();
  if (!supabase) return null;

  const { cookies } = await import("next/headers");
  const cookieStore = await cookies();
  const fromCookie = cookieStore.get(ACTIVE_COMPANY_COOKIE)?.value;

  let query = supabase
    .from("company_members")
    .select(
      `company_id,
       companies:company_id ( id, name, slug, currency, timezone, locale, primary_color, status )`
    )
    .eq("user_id", user.id)
    .eq("status", "active");

  if (fromCookie) query = query.eq("company_id", fromCookie);

  const { data } = await query.limit(1).maybeSingle();

  const row = data as unknown as {
    company_id: string;
    companies: {
      id: string;
      name: string;
      slug: string;
      currency: string;
      timezone: string;
      locale: string;
      primary_color: string;
      status: string;
    } | null;
  } | null;

  if (!row?.companies || row.companies.status !== "active") return null;

  return {
    id: row.companies.id,
    name: row.companies.name,
    slug: row.companies.slug,
    currency: row.companies.currency,
    timezone: row.companies.timezone,
    locale: row.companies.locale,
    primaryColor: row.companies.primary_color,
  };
}

/** Require user + active company; redirects to the right place otherwise. */
export async function requireCompany() {
  const user = await requireUser();
  const company = await getActiveCompany();
  if (!company) redirect("/onboarding");
  return { user, company };
}

/**
 * Server-side permission gate. Checks membership + permission via the
 * SECURITY DEFINER helper (same function used by RLS policies).
 * Redirects to /403 when denied.
 */
export async function requirePermission(
  module: string,
  action: "create" | "read" | "update" | "delete" | "approve" | "cancel" | "export" | "manage"
): Promise<{ user: SessionUser; company: NonNullable<Awaited<ReturnType<typeof getActiveCompany>>> }> {
  const { user, company } = await requireCompany();
  const supabase = await createClient();
  if (!supabase) redirect("/login");

  const { data } = await supabase.rpc("has_permission", {
    p_company: company.id,
    p_module: module,
    p_action: action,
  });

  if (data !== true) redirect("/403");
  return { user, company };
}

/** Check module is enabled for the active company (navigation guard). */
export async function isModuleEnabled(moduleKey: string): Promise<boolean> {
  const company = await getActiveCompany();
  if (!company) return false;
  const supabase = await createClient();
  if (!supabase) return false;

  const { data } = await supabase
    .from("company_modules")
    .select("enabled")
    .eq("company_id", company.id)
    .eq("module_key", moduleKey)
    .maybeSingle();

  return Boolean(data?.enabled);
}

export function loginRedirectPath(): string {
  return `${getAppUrl()}/login`;
}
