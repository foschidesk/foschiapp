"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { getPublicSupabaseEnv } from "@/lib/env";
import { createCompanySchema, settingsSchema } from "@/lib/validations/schemas";
import { fail, ok, type ActionResult } from "@/lib/actions";
import { audit, parseForm, guardAction } from "@/lib/auth/guards";
import { ACTIVE_COMPANY_COOKIE, getSessionUser } from "@/lib/auth/session";
import { randomBytes } from "node:crypto";

/** Create a company and switch the active-company cookie to it. */
export async function createCompanyAction(
  _prev: ActionResult | undefined,
  formData: FormData
): Promise<ActionResult> {
  const user = await getSessionUser();
  if (!user) return fail("Sesión expirada. Iniciá sesión.");

  const supabaseEnv = getPublicSupabaseEnv();
  if (!supabaseEnv) return fail("Servicio no configurado.");
  const supabase = await createClient();
  if (!supabase) return fail("Servicio no configurado.");

  const parsed = parseForm(createCompanySchema, formData);
  if (!parsed.ok) return fail("Revisá los campos.", parsed.errors);

  const { name, slug, template, currency, timezone } = parsed.data;

  const { data, error } = await supabase.rpc("create_company", {
    p_name: name,
    p_slug: slug,
    p_template: template,
    p_currency: currency,
    p_timezone: timezone,
  });

  if (error) {
    if (error.message.includes("slug_taken")) {
      return fail("Ese slug ya está en uso. Probá otro.", {
        slug: "Ese slug ya está en uso.",
      });
    }
    if (error.message.includes("invalid_slug")) {
      return fail("Slug inválido.", { slug: "Slug inválido." });
    }
    return fail("No se pudo crear la empresa. Intentá nuevamente.");
  }

  const companyId = data as string;
  const cookieStore = await cookies();
  cookieStore.set(ACTIVE_COMPANY_COOKIE, companyId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });

  await audit({
    companyId,
    actorId: user.id,
    action: "company.created",
    entityType: "company",
    entityId: companyId,
    after: { name, slug, template },
  });

  revalidatePath("/", "layout");
  redirect("/admin");
}

/** Update tenant settings (requires settings.manage). */
export async function updateSettingsAction(
  _prev: ActionResult | undefined,
  formData: FormData
): Promise<ActionResult> {
  const guard = await guardAction("settings", "manage");
  if (!guard.ok) return fail(guard.error);

  const supabase = await createClient();
  if (!supabase) return fail("Servicio no configurado.");

  const parsed = parseForm(settingsSchema, formData);
  if (!parsed.ok) return fail("Revisá los campos.", parsed.errors);

  const d = parsed.data;
  const { data: before } = await supabase
    .from("companies")
    .select("*")
    .eq("id", guard.ctx.companyId)
    .single();

  const { error } = await supabase
    .from("companies")
    .update({
      name: d.name,
      legal_name: d.legal_name || null,
      email: d.email || null,
      phone: d.phone || null,
      website: d.website || null,
      currency: d.currency,
      timezone: d.timezone,
      locale: d.locale,
      primary_color: d.primary_color,
      booking_cancel_hours: d.booking_cancel_hours,
    })
    .eq("id", guard.ctx.companyId);

  if (error) return fail("No se pudieron guardar los cambios.");

  await audit({
    companyId: guard.ctx.companyId,
    actorId: guard.ctx.userId,
    action: "company.updated",
    entityType: "company",
    entityId: guard.ctx.companyId,
    before,
    after: d,
  });

  revalidatePath("/admin/settings");
  return ok();
}

/** Create a pending invitation and return the shareable token. */
export async function inviteMemberAction(
  _prev: ActionResult | undefined,
  formData: FormData
): Promise<ActionResult<{
  token: string;
  email: string;
}>> {
  const guard = await guardAction("team", "manage");
  if (!guard.ok) return fail(guard.error);

  const supabase = await createClient();
  if (!supabase) return fail("Servicio no configurado.");

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const roleId = String(formData.get("role_id") ?? "");
  if (!email || !roleId) return fail("Completá email y rol.");

  const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRe.test(email)) return fail("Email inválido.");

  const token = randomBytes(24).toString("hex");
  const { createHash } = await import("node:crypto");
  const tokenHash = createHash("sha256").update(token).digest("hex");

  const { error } = await supabase.from("invitations").insert({
    company_id: guard.ctx.companyId,
    email,
    kind: "member",
    role_id: roleId,
    token_hash: tokenHash,
    invited_by: guard.ctx.userId,
  });

  if (error) {
    if (error.code === "23505") return fail("Ya existe una invitación pendiente para ese email.");
    return fail("No se pudo crear la invitación.");
  }

  await audit({
    companyId: guard.ctx.companyId,
    actorId: guard.ctx.userId,
    action: "member.invited",
    entityType: "invitation",
    after: { email, roleId },
  });

  revalidatePath("/admin/team");
  // Token is returned ONCE so the admin can share it (no email service in MVP).
  return ok({ token, email });
}

/** Accept an invitation token (called from /invite page). */
export async function acceptInvitationAction(
  _prev: ActionResult | undefined,
  formData: FormData
): Promise<ActionResult<{ companyId: string }>> {
  const token = String(formData.get("token") ?? "").trim();
  if (!token || token.length < 16) return fail("Token inválido.");

  const supabase = await createClient();
  if (!supabase) return fail("Servicio no configurado.");
  const user = await getSessionUser();
  if (!user) return fail("Iniciá sesión para aceptar la invitación.");

  const { data, error } = await supabase.rpc("accept_invitation", {
    p_token: token,
  });

  if (error) {
    const msg = error.message;
    if (msg.includes("email_mismatch"))
      return fail("La invitación es para otro email. Cerrá sesión y entrá con el email invitado.");
    if (msg.includes("invalid_token")) return fail("Invitación inválida o ya usada.");
    if (msg.includes("expired_token")) return fail("La invitación expiró. Pedí una nueva.");
    return fail("No se pudo aceptar la invitación.");
  }

  const companyId = data as string;
  const cookieStore = await cookies();
  cookieStore.set(ACTIVE_COMPANY_COOKIE, companyId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });

  revalidatePath("/", "layout");
  redirect("/admin");
}

/** Switch active company (must be a member — validated in DB). */
export async function switchCompanyAction(formData: FormData): Promise<void> {
  const companyId = String(formData.get("company_id") ?? "");
  if (!companyId) return;

  const supabase = await createClient();
  if (!supabase) return;
  const user = await getSessionUser();
  if (!user) return;

  const { data } = await supabase
    .from("company_members")
    .select("company_id")
    .eq("company_id", companyId)
    .eq("user_id", user.id)
    .eq("status", "active")
    .maybeSingle();

  if (!data) return; // not a member → ignore (never trust the client)

  const cookieStore = await cookies();
  cookieStore.set(ACTIVE_COMPANY_COOKIE, companyId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  revalidatePath("/", "layout");
}
