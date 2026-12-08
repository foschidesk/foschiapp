"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { customerSchema } from "@/lib/validations/schemas";
import { fail, ok, type ActionResult } from "@/lib/actions";
import { audit, guardAction, parseForm } from "@/lib/auth/guards";

function toRow(d: {
  first_name: string;
  last_name?: string;
  email?: string;
  phone?: string;
  tax_id?: string;
  notes?: string;
  status: "lead" | "active" | "inactive";
}) {
  return {
    first_name: d.first_name,
    last_name: d.last_name ?? "",
    email: d.email || null,
    phone: d.phone || null,
    tax_id: d.tax_id || null,
    notes: d.notes || null,
    status: d.status,
  };
}

export async function createCustomerAction(
  _prev: ActionResult | undefined,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  const guard = await guardAction("customers", "create");
  if (!guard.ok) return fail(guard.error);

  const parsed = parseForm(customerSchema, formData);
  if (!parsed.ok) return fail("Revisá los campos.", parsed.errors);

  const supabase = await createClient();
  if (!supabase) return fail("Servicio no configurado.");

  const { data, error } = await supabase
    .from("customers")
    .insert({
      company_id: guard.ctx.companyId,
      created_by: guard.ctx.userId,
      ...toRow(parsed.data),
    })
    .select("id")
    .single();

  if (error) {
    if (error.code === "23505")
      return fail("Ya existe un cliente con ese email.", { email: "Email duplicado." });
    return fail("No se pudo crear el cliente.");
  }

  await audit({
    companyId: guard.ctx.companyId,
    actorId: guard.ctx.userId,
    action: "customer.created",
    entityType: "customer",
    entityId: data.id,
    after: parsed.data,
  });

  revalidatePath("/admin/customers");
  return ok({ id: data.id });
}

export async function updateCustomerAction(
  _prev: ActionResult | undefined,
  formData: FormData
): Promise<ActionResult> {
  const id = String(formData.get("id") ?? "");
  if (!id) return fail("Cliente inválido.");

  const guard = await guardAction("customers", "update");
  if (!guard.ok) return fail(guard.error);

  const parsed = parseForm(customerSchema, formData);
  if (!parsed.ok) return fail("Revisá los campos.", parsed.errors);

  const supabase = await createClient();
  if (!supabase) return fail("Servicio no configurado.");

  const { data: before } = await supabase
    .from("customers")
    .select("*")
    .eq("id", id)
    .eq("company_id", guard.ctx.companyId)
    .maybeSingle();

  if (!before) return fail("Cliente no encontrado.");

  const { error } = await supabase
    .from("customers")
    .update(toRow(parsed.data))
    .eq("id", id)
    .eq("company_id", guard.ctx.companyId);

  if (error) {
    if (error.code === "23505")
      return fail("Ya existe un cliente con ese email.", { email: "Email duplicado." });
    return fail("No se pudo actualizar el cliente.");
  }

  await audit({
    companyId: guard.ctx.companyId,
    actorId: guard.ctx.userId,
    action: "customer.updated",
    entityType: "customer",
    entityId: id,
    before,
    after: parsed.data,
  });

  revalidatePath("/admin/customers");
  revalidatePath(`/admin/customers/${id}`);
  return ok();
}

/** Soft delete (keeps referential integrity for orders/bookings). */
export async function deleteCustomerAction(formData: FormData): Promise<ActionResult> {
  const id = String(formData.get("id") ?? "");
  if (!id) return fail("Cliente inválido.");

  const guard = await guardAction("customers", "delete");
  if (!guard.ok) return fail(guard.error);

  const supabase = await createClient();
  if (!supabase) return fail("Servicio no configurado.");

  const { error } = await supabase
    .from("customers")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .eq("company_id", guard.ctx.companyId)
    .is("deleted_at", null);

  if (error) return fail("No se pudo eliminar el cliente.");

  await audit({
    companyId: guard.ctx.companyId,
    actorId: guard.ctx.userId,
    action: "customer.deleted",
    entityType: "customer",
    entityId: id,
  });

  revalidatePath("/admin/customers");
  return ok();
}
