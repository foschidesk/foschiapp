import "server-only";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getActiveCompany, getSessionUser } from "@/lib/auth/session";

/**
 * Shared server-side guard used by every server action:
 *   1. authenticate
 *   2. resolve + validate active company membership
 *   3. check the permission via the same SQL helper RLS uses
 *
 * Returns typed context or an ActionResult-style error — actions never
 * perform mutations without passing through here.
 */
export type ActionPermission =
  | "create"
  | "read"
  | "update"
  | "delete"
  | "approve"
  | "cancel"
  | "export"
  | "manage";

export interface ActionContext {
  userId: string;
  companyId: string;
  currency: string;
}

export type GuardResult =
  | { ok: true; ctx: ActionContext }
  | { ok: false; error: string };

export async function guardAction(
  module: string,
  action: ActionPermission
): Promise<GuardResult> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "Sesión expirada. Iniciá sesión nuevamente." };

  const company = await getActiveCompany();
  if (!company) return { ok: false, error: "No tenés una empresa activa." };

  const supabase = await createClient();
  if (!supabase) return { ok: false, error: "Servicio no configurado." };

  const { data, error } = await supabase.rpc("has_permission", {
    p_company: company.id,
    p_module: module,
    p_action: action,
  });

  if (error) return { ok: false, error: "No se pudo verificar el permiso." };
  if (data !== true) return { ok: false, error: "No tenés permiso para esta acción." };

  return {
    ok: true,
    ctx: { userId: user.id, companyId: company.id, currency: company.currency },
  };
}

/** Parse form data with a zod schema, returning the typed value or errors. */
export function parseForm<T extends z.ZodTypeAny>(
  schema: T,
  formData: FormData
):
  | { ok: true; data: z.infer<T> }
  | { ok: false; errors: Record<string, string> } {
  if (!(formData instanceof FormData)) {
    return { ok: false, errors: { _: "Datos de formulario inválidos." } };
  }
  const raw: Record<string, unknown> = {};
  for (const [key, value] of formData.entries()) {
    if (value instanceof File) continue;
    // Support multi-value fields (checkboxes, multi-selects)
    if (key.endsWith("[]")) {
      const k = key.slice(0, -2);
      const existing = raw[k];
      if (Array.isArray(existing)) existing.push(value);
      else raw[k] = [value];
    } else if (raw[key] !== undefined) {
      const existing = raw[key];
      if (Array.isArray(existing)) existing.push(value);
      else raw[key] = [existing, value];
    } else {
      raw[key] = value;
    }
  }

  // Trim strings and convert empty strings to undefined for optionals
  for (const k of Object.keys(raw)) {
    const v = raw[k];
    if (typeof v === "string") {
      const t = v.trim();
      raw[k] = t === "" ? undefined : t;
    } else if (Array.isArray(v)) {
      raw[k] = v.map((x) => (typeof x === "string" ? x.trim() : x));
    }
  }

  // Normalize checkbox-style booleans before zod coercion
  // (HTML checkboxes send "on"/"true"; we never send "false" strings).
  const boolKeys = new Set([
    "track_stock", "is_active", "is_featured", "enabled", "is_default",
    "is_public",
  ]);
  for (const k of boolKeys) {
    if (k in raw) {
      const v = raw[k];
      if (v === "on" || v === "true" || v === "1" || v === true) raw[k] = true;
      else if (v === "false" || v === "0" || v === false) raw[k] = false;
    }
  }

  const result = schema.safeParse(raw);
  if (!result.success) {
    const errors: Record<string, string> = {};
    for (const issue of result.error.issues) {
      const key = String(issue.path[0] ?? "_");
      if (!errors[key]) errors[key] = issue.message;
    }
    return { ok: false, errors };
  }
  return { ok: true, data: result.data };
}

/** Write an audit log entry (best-effort; never breaks the main flow). */
export async function audit(params: {
  companyId: string | null;
  actorId: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  before?: unknown;
  after?: unknown;
}): Promise<void> {
  try {
    const supabase = await createClient();
    if (!supabase) return;
    await supabase.from("audit_logs").insert({
      company_id: params.companyId,
      actor_id: params.actorId,
      action: params.action,
      entity_type: params.entityType,
      entity_id: params.entityId ?? null,
      before_data: params.before ? JSON.parse(JSON.stringify(params.before)) : null,
      after_data: params.after ? JSON.parse(JSON.stringify(params.after)) : null,
    });
  } catch {
    // Auditing must never block the business operation.
  }
}
