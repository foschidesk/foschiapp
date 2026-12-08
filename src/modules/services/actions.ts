"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { serviceSchema } from "@/lib/validations/schemas";
import { fail, ok, type ActionResult } from "@/lib/actions";
import { audit, guardAction, parseForm } from "@/lib/auth/guards";

export async function createServiceAction(
  _prev: ActionResult | undefined,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  const guard = await guardAction("services", "create");
  if (!guard.ok) return fail(guard.error);

  const parsed = parseForm(serviceSchema, formData);
  if (!parsed.ok) return fail("Revisá los campos.", parsed.errors);

  const supabase = await createClient();
  if (!supabase) return fail("Servicio no configurado.");

  const d = parsed.data;
  const { data, error } = await supabase
    .from("services")
    .insert({
      company_id: guard.ctx.companyId,
      currency: guard.ctx.currency,
      created_by: guard.ctx.userId,
      name: d.name,
      description: d.description || null,
      duration_min: d.duration_min,
      price: d.price,
      requirements: d.requirements || null,
      is_active: d.is_active,
      category_id: d.category_id || null,
    })
    .select("id")
    .single();

  if (error) return fail("No se pudo crear el servicio.");

  await audit({
    companyId: guard.ctx.companyId,
    actorId: guard.ctx.userId,
    action: "service.created",
    entityType: "service",
    entityId: data.id,
    after: d,
  });

  revalidatePath("/admin/services");
  return ok({ id: data.id });
}

export async function updateServiceAction(
  _prev: ActionResult | undefined,
  formData: FormData
): Promise<ActionResult> {
  const id = String(formData.get("id") ?? "");
  if (!id) return fail("Servicio inválido.");

  const guard = await guardAction("services", "update");
  if (!guard.ok) return fail(guard.error);

  const parsed = parseForm(serviceSchema, formData);
  if (!parsed.ok) return fail("Revisá los campos.", parsed.errors);

  const supabase = await createClient();
  if (!supabase) return fail("Servicio no configurado.");

  const { data: before } = await supabase
    .from("services")
    .select("*")
    .eq("id", id)
    .eq("company_id", guard.ctx.companyId)
    .maybeSingle();
  if (!before) return fail("Servicio no encontrado.");

  const d = parsed.data;
  const { error } = await supabase
    .from("services")
    .update({
      name: d.name,
      description: d.description || null,
      duration_min: d.duration_min,
      price: d.price,
      requirements: d.requirements || null,
      is_active: d.is_active,
      category_id: d.category_id || null,
    })
    .eq("id", id)
    .eq("company_id", guard.ctx.companyId);

  if (error) return fail("No se pudo actualizar el servicio.");

  await audit({
    companyId: guard.ctx.companyId,
    actorId: guard.ctx.userId,
    action: "service.updated",
    entityType: "service",
    entityId: id,
    before,
    after: d,
  });

  revalidatePath("/admin/services");
  revalidatePath(`/admin/services/${id}`);
  return ok();
}

export async function deleteServiceAction(formData: FormData): Promise<ActionResult> {
  const id = String(formData.get("id") ?? "");
  if (!id) return fail("Servicio inválido.");

  const guard = await guardAction("services", "delete");
  if (!guard.ok) return fail(guard.error);

  const supabase = await createClient();
  if (!supabase) return fail("Servicio no configurado.");

  const { error } = await supabase
    .from("services")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .eq("company_id", guard.ctx.companyId)
    .is("deleted_at", null);

  if (error) return fail("No se pudo eliminar el servicio.");

  await audit({
    companyId: guard.ctx.companyId,
    actorId: guard.ctx.userId,
    action: "service.deleted",
    entityType: "service",
    entityId: id,
  });

  revalidatePath("/admin/services");
  return ok();
}
