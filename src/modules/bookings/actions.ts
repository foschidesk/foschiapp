"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { bookingSchema } from "@/lib/validations/schemas";
import { fail, ok, type ActionResult } from "@/lib/actions";
import { audit, guardAction, parseForm } from "@/lib/auth/guards";

/**
 * Create a booking. Overlap prevention is enforced by the DB exclusion
 * constraint (bookings_no_overlap) — we surface a friendly error.
 */
export async function createBookingAction(
  _prev: ActionResult | undefined,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  const guard = await guardAction("bookings", "create");
  if (!guard.ok) return fail(guard.error);

  const parsed = parseForm(bookingSchema, formData);
  if (!parsed.ok) return fail("Revisá los campos.", parsed.errors);

  const d = parsed.data;
  const supabase = await createClient();
  if (!supabase) return fail("Servicio no configurado.");

  // Booking must reference a customer of this tenant (RLS + explicit check).
  const { data: customer } = await supabase
    .from("customers")
    .select("id")
    .eq("id", d.customer_id)
    .eq("company_id", guard.ctx.companyId)
    .is("deleted_at", null)
    .maybeSingle();
  if (!customer) return fail("Cliente no encontrado.");

  const startsAt = new Date(d.starts_at);
  const endsAt = new Date(d.ends_at);
  if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime())) {
    return fail("Fechas inválidas.");
  }

  const { data, error } = await supabase
    .from("bookings")
    .insert({
      company_id: guard.ctx.companyId,
      customer_id: d.customer_id,
      service_id: d.service_id || null,
      branch_id: d.branch_id || null,
      staff_member_id: d.staff_member_id || null,
      starts_at: startsAt.toISOString(),
      ends_at: endsAt.toISOString(),
      status: d.status,
      notes: d.notes || null,
      source: "admin",
      created_by: guard.ctx.userId,
    })
    .select("id")
    .single();

  if (error) {
    // Exclusion constraint violation (23P01) → overlap
    if (error.code === "23P01" || error.message.includes("bookings_no_overlap")) {
      return fail("Ese horario ya está ocupado para ese profesional. Elegí otro.");
    }
    return fail("No se pudo crear la reserva.");
  }

  await supabase.rpc("emit_automation_event", {
    p_company: guard.ctx.companyId,
    p_event: "booking.created",
    p_payload: { booking_id: data.id, customer_id: d.customer_id },
    p_dedupe: `booking.created:${data.id}`,
  });

  await audit({
    companyId: guard.ctx.companyId,
    actorId: guard.ctx.userId,
    action: "booking.created",
    entityType: "booking",
    entityId: data.id,
    after: { starts_at: startsAt, ends_at: endsAt, status: d.status },
  });

  revalidatePath("/admin/bookings");
  revalidatePath("/admin");
  return ok({ id: data.id });
}

export async function updateBookingStatusAction(
  formData: FormData
): Promise<ActionResult> {
  const bookingId = String(formData.get("booking_id") ?? "");
  const next = String(formData.get("status") ?? "");
  const allowed = ["pending", "confirmed", "completed", "cancelled", "no_show"];
  if (!bookingId || !allowed.includes(next)) return fail("Estado inválido.");

  const isCancel = next === "cancelled";
  const guard = await guardAction(
    "bookings",
    isCancel ? "cancel" : "update"
  );
  if (!guard.ok) return fail(guard.error);

  const supabase = await createClient();
  if (!supabase) return fail("Servicio no configurado.");

  const { data: before } = await supabase
    .from("bookings")
    .select("id, status, company_id, starts_at")
    .eq("id", bookingId)
    .eq("company_id", guard.ctx.companyId)
    .maybeSingle();
  if (!before) return fail("Reserva no encontrada.");

  const patch: Record<string, unknown> = { status: next };
  if (isCancel) patch.cancelled_at = new Date().toISOString();

  const { error } = await supabase
    .from("bookings")
    .update(patch)
    .eq("id", bookingId)
    .eq("company_id", guard.ctx.companyId);

  if (error) return fail("No se pudo actualizar la reserva.");

  if (isCancel) {
    await supabase.rpc("emit_automation_event", {
      p_company: guard.ctx.companyId,
      p_event: "booking.cancelled",
      p_payload: { booking_id: bookingId },
      p_dedupe: `booking.cancelled:${bookingId}`,
    });
  }

  await audit({
    companyId: guard.ctx.companyId,
    actorId: guard.ctx.userId,
    action: `booking.status.${next}`,
    entityType: "booking",
    entityId: bookingId,
    before: { status: before.status },
    after: { status: next },
  });

  revalidatePath("/admin/bookings");
  revalidatePath(`/admin/bookings/${bookingId}`);
  return ok();
}

export async function deleteBookingAction(formData: FormData): Promise<ActionResult> {
  const bookingId = String(formData.get("booking_id") ?? "");
  if (!bookingId) return fail("Reserva inválida.");

  const guard = await guardAction("bookings", "delete");
  if (!guard.ok) return fail(guard.error);

  const supabase = await createClient();
  if (!supabase) return fail("Servicio no configurado.");

  const { error } = await supabase
    .from("bookings")
    .delete()
    .eq("id", bookingId)
    .eq("company_id", guard.ctx.companyId);

  if (error) return fail("No se pudo eliminar la reserva.");

  await audit({
    companyId: guard.ctx.companyId,
    actorId: guard.ctx.userId,
    action: "booking.deleted",
    entityType: "booking",
    entityId: bookingId,
  });

  revalidatePath("/admin/bookings");
  return ok();
}
