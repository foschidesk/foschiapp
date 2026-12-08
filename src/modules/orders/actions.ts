"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createOrderSchema } from "@/lib/validations/schemas";
import { fail, ok, type ActionResult } from "@/lib/actions";
import { audit, guardAction } from "@/lib/auth/guards";

const ORDER_STATUSES = [
  "draft",
  "pending",
  "confirmed",
  "preparing",
  "ready",
  "completed",
  "cancelled",
] as const;

/**
 * Create an order with its items in one flow.
 * Totals are computed SERVER-SIDE from item prices — never trusted from client.
 */
export async function createOrderAction(
  _prev: ActionResult | undefined,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  const guard = await guardAction("orders", "create");
  if (!guard.ok) return fail(guard.error);

  // Items come as parallel arrays from the dynamic form.
  const rawItems: Array<{
    product_id?: string;
    service_id?: string;
    name: string;
    quantity: number;
    unit_price: number;
  }> = [];

  const productIds = formData.getAll("item_product_id").map(String);
  const serviceIds = formData.getAll("item_service_id").map(String);
  const names = formData.getAll("item_name").map(String);
  const qtys = formData.getAll("item_quantity").map(Number);
  const prices = formData.getAll("item_unit_price").map(Number);

  for (let i = 0; i < names.length; i++) {
    const name = names[i] ?? "";
    const qty = qtys[i];
    const price = prices[i];
    if (!name || qty === undefined || price === undefined) continue;
    if (!Number.isFinite(qty) || qty <= 0 || !Number.isFinite(price) || price < 0) {
      continue;
    }
    rawItems.push({
      product_id: productIds[i] || undefined,
      service_id: serviceIds[i] || undefined,
      name,
      quantity: qty,
      unit_price: price,
    });
  }

  const meta = {
    customer_id: String(formData.get("customer_id") ?? ""),
    status: String(formData.get("status") ?? "pending"),
    notes: String(formData.get("notes") ?? ""),
    branch_id: String(formData.get("branch_id") ?? ""),
    items: rawItems,
  };

  const parsed = createOrderSchema.safeParse(meta);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "_");
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return fail("Revisá los campos.", fieldErrors);
  }

  const { customer_id, status, notes, branch_id, items } = parsed.data;

  const supabase = await createClient();
  if (!supabase) return fail("Servicio no configurado.");

  // Compute totals server-side.
  const subtotal = items.reduce((sum, it) => sum + it.quantity * it.unit_price, 0);
  const total = subtotal; // tax/discount hooks reserved for settings

  const { data: order, error } = await supabase
    .from("orders")
    .insert({
      company_id: guard.ctx.companyId,
      customer_id,
      branch_id: branch_id || null,
      status: status as (typeof ORDER_STATUSES)[number],
      source: "admin",
      subtotal,
      total,
      currency: guard.ctx.currency,
      notes: notes || null,
      placed_by: guard.ctx.userId,
    })
    .select("id")
    .single();

  if (error) return fail("No se pudo crear el pedido.");

  const itemRows = items.map((it) => ({
    order_id: order.id,
    product_id: it.product_id ?? null,
    service_id: it.service_id ?? null,
    name: it.name,
    quantity: it.quantity,
    unit_price: it.unit_price,
    line_total: Math.round(it.quantity * it.unit_price * 100) / 100,
  }));

  const { error: itemsError } = await supabase.from("order_items").insert(itemRows);
  if (itemsError) {
    // Roll back the empty order to avoid inconsistencies.
    await supabase.from("orders").delete().eq("id", order.id);
    return fail("No se pudieron agregar los ítems del pedido.");
  }

  // Emit automation event (idempotent queue).
  await supabase.rpc("emit_automation_event", {
    p_company: guard.ctx.companyId,
    p_event: "order.created",
    p_payload: { order_id: order.id, total, customer_id },
    p_dedupe: `order.created:${order.id}`,
  });

  await audit({
    companyId: guard.ctx.companyId,
    actorId: guard.ctx.userId,
    action: "order.created",
    entityType: "order",
    entityId: order.id,
    after: { customer_id, status, total },
  });

  revalidatePath("/admin/orders");
  revalidatePath("/admin");
  return ok({ id: order.id });
}

/** Status transition with permission + side effects. */
export async function updateOrderStatusAction(formData: FormData): Promise<ActionResult> {
  const orderId = String(formData.get("order_id") ?? "");
  const next = String(formData.get("status") ?? "");
  if (!orderId || !ORDER_STATUSES.includes(next as (typeof ORDER_STATUSES)[number])) {
    return fail("Estado inválido.");
  }

  const isCancel = next === "cancelled";
  const guard = await guardAction("orders", isCancel ? "cancel" : "update");
  if (!guard.ok) return fail(guard.error);

  const supabase = await createClient();
  if (!supabase) return fail("Servicio no configurado.");

  const { data: before } = await supabase
    .from("orders")
    .select("id, status, company_id")
    .eq("id", orderId)
    .eq("company_id", guard.ctx.companyId)
    .maybeSingle();
  if (!before) return fail("Pedido no encontrado.");

  const patch: Record<string, unknown> = { status: next };
  const now = new Date().toISOString();
  if (next === "cancelled") patch.cancelled_at = now;
  if (next === "completed") patch.completed_at = now;

  const { error } = await supabase
    .from("orders")
    .update(patch)
    .eq("id", orderId)
    .eq("company_id", guard.ctx.companyId);

  if (error) return fail("No se pudo actualizar el pedido.");

  if (next === "completed" || (before.status === "completed" && next !== "completed")) {
    await supabase.rpc("emit_automation_event", {
      p_company: guard.ctx.companyId,
      p_event: next === "completed" ? "order.completed" : "order.reopened",
      p_payload: { order_id: orderId },
      p_dedupe: `order.${next}:${orderId}:${Date.now()}`,
    });
  }

  await audit({
    companyId: guard.ctx.companyId,
    actorId: guard.ctx.userId,
    action: `order.status.${next}`,
    entityType: "order",
    entityId: orderId,
    before: { status: before.status },
    after: { status: next },
  });

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin");
  return ok();
}

/** Record a payment against an order. */
export async function recordPaymentAction(
  _prev: ActionResult | undefined,
  formData: FormData
): Promise<ActionResult> {
  const guard = await guardAction("payments", "create");
  if (!guard.ok) return fail(guard.error);

  const orderId = String(formData.get("order_id") ?? "");
  const amount = Number(formData.get("amount"));
  const method = String(formData.get("method") ?? "cash");
  const reference = String(formData.get("reference") ?? "");

  if (!orderId || !Number.isFinite(amount) || amount <= 0) {
    return fail("Importe inválido.");
  }
  if (!["cash", "card", "transfer", "mercado_pago", "other"].includes(method)) {
    return fail("Método de pago inválido.");
  }

  const supabase = await createClient();
  if (!supabase) return fail("Servicio no configurado.");

  // Verify order belongs to this tenant (RLS would also block, but check explicitly).
  const { data: order } = await supabase
    .from("orders")
    .select("id, company_id")
    .eq("id", orderId)
    .eq("company_id", guard.ctx.companyId)
    .maybeSingle();
  if (!order) return fail("Pedido no encontrado.");

  const { error } = await supabase.from("payments").insert({
    company_id: guard.ctx.companyId,
    order_id: orderId,
    amount,
    currency: guard.ctx.currency,
    method,
    status: "completed",
    reference: reference || null,
    created_by: guard.ctx.userId,
  });

  if (error) return fail("No se pudo registrar el pago.");

  await supabase.rpc("emit_automation_event", {
    p_company: guard.ctx.companyId,
    p_event: "order.paid",
    p_payload: { order_id: orderId, amount },
    p_dedupe: `order.paid:${orderId}:${amount}:${Date.now()}`,
  });

  await audit({
    companyId: guard.ctx.companyId,
    actorId: guard.ctx.userId,
    action: "payment.created",
    entityType: "payment",
    entityId: orderId,
    after: { amount, method },
  });

  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin/payments");
  return ok();
}
