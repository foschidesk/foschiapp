"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { productSchema } from "@/lib/validations/schemas";
import { fail, ok, type ActionResult } from "@/lib/actions";
import { audit, guardAction, parseForm } from "@/lib/auth/guards";

function toRow(d: {
  name: string;
  description?: string;
  sku?: string;
  brand?: string;
  price: number;
  cost: number;
  stock_qty: number;
  low_stock_threshold: number;
  track_stock: boolean;
  is_active: boolean;
  is_featured: boolean;
  category_id?: string;
}) {
  return {
    name: d.name,
    description: d.description || null,
    sku: d.sku || null,
    brand: d.brand || null,
    price: d.price,
    cost: d.cost,
    stock_qty: d.stock_qty,
    low_stock_threshold: d.low_stock_threshold,
    track_stock: d.track_stock,
    is_active: d.is_active,
    is_featured: d.is_featured,
    category_id: d.category_id || null,
  };
}

export async function createProductAction(
  _prev: ActionResult | undefined,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  const guard = await guardAction("products", "create");
  if (!guard.ok) return fail(guard.error);

  const parsed = parseForm(productSchema, formData);
  if (!parsed.ok) return fail("Revisá los campos.", parsed.errors);

  const supabase = await createClient();
  if (!supabase) return fail("Servicio no configurado.");

  const { data, error } = await supabase
    .from("products")
    .insert({
      company_id: guard.ctx.companyId,
      currency: guard.ctx.currency,
      created_by: guard.ctx.userId,
      ...toRow(parsed.data),
    })
    .select("id")
    .single();

  if (error) {
    if (error.code === "23505")
      return fail("Ya existe un producto con ese SKU.", { sku: "SKU duplicado." });
    return fail("No se pudo crear el producto.");
  }

  await audit({
    companyId: guard.ctx.companyId,
    actorId: guard.ctx.userId,
    action: "product.created",
    entityType: "product",
    entityId: data.id,
    after: parsed.data,
  });

  revalidatePath("/admin/products");
  return ok({ id: data.id });
}

export async function updateProductAction(
  _prev: ActionResult | undefined,
  formData: FormData
): Promise<ActionResult> {
  const id = String(formData.get("id") ?? "");
  if (!id) return fail("Producto inválido.");

  const guard = await guardAction("products", "update");
  if (!guard.ok) return fail(guard.error);

  const parsed = parseForm(productSchema, formData);
  if (!parsed.ok) return fail("Revisá los campos.", parsed.errors);

  const supabase = await createClient();
  if (!supabase) return fail("Servicio no configurado.");

  const { data: before } = await supabase
    .from("products")
    .select("*")
    .eq("id", id)
    .eq("company_id", guard.ctx.companyId)
    .maybeSingle();
  if (!before) return fail("Producto no encontrado.");

  const { error } = await supabase
    .from("products")
    .update(toRow(parsed.data))
    .eq("id", id)
    .eq("company_id", guard.ctx.companyId);

  if (error) {
    if (error.code === "23505")
      return fail("Ya existe un producto con ese SKU.", { sku: "SKU duplicado." });
    return fail("No se pudo actualizar el producto.");
  }

  await audit({
    companyId: guard.ctx.companyId,
    actorId: guard.ctx.userId,
    action: "product.updated",
    entityType: "product",
    entityId: id,
    before,
    after: parsed.data,
  });

  revalidatePath("/admin/products");
  revalidatePath(`/admin/products/${id}`);
  return ok();
}

export async function deleteProductAction(formData: FormData): Promise<ActionResult> {
  const id = String(formData.get("id") ?? "");
  if (!id) return fail("Producto inválido.");

  const guard = await guardAction("products", "delete");
  if (!guard.ok) return fail(guard.error);

  const supabase = await createClient();
  if (!supabase) return fail("Servicio no configurado.");

  const { error } = await supabase
    .from("products")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .eq("company_id", guard.ctx.companyId)
    .is("deleted_at", null);

  if (error) return fail("No se pudo eliminar el producto.");

  await audit({
    companyId: guard.ctx.companyId,
    actorId: guard.ctx.userId,
    action: "product.deleted",
    entityType: "product",
    entityId: id,
  });

  revalidatePath("/admin/products");
  return ok();
}

/** Manual stock adjustment → writes a stock_movement (trigger syncs qty). */
export async function adjustStockAction(
  _prev: unknown,
  formData: FormData
): Promise<ActionResult> {
  const guard = await guardAction("inventory", "create");
  if (!guard.ok) return fail(guard.error);

  const productId = String(formData.get("product_id") ?? "");
  const quantity = Number(formData.get("quantity"));
  const kind = String(formData.get("kind") ?? "adjustment");
  const reason = String(formData.get("reason") ?? "");

  if (!productId || !Number.isFinite(quantity) || quantity === 0) {
    return fail("Cantidad inválida.");
  }
  if (!["purchase", "sale", "adjustment", "transfer_in", "transfer_out", "return"].includes(kind)) {
    return fail("Tipo de movimiento inválido.");
  }

  const supabase = await createClient();
  if (!supabase) return fail("Servicio no configurado.");

  const { error } = await supabase.from("stock_movements").insert({
    company_id: guard.ctx.companyId,
    product_id: productId,
    kind,
    quantity,
    reason: reason || null,
    created_by: guard.ctx.userId,
  });

  if (error) return fail("No se pudo registrar el movimiento.");

  await audit({
    companyId: guard.ctx.companyId,
    actorId: guard.ctx.userId,
    action: "stock.adjusted",
    entityType: "product",
    entityId: productId,
    after: { quantity, kind, reason },
  });

  revalidatePath("/admin/products");
  revalidatePath("/admin/inventory");
  return ok();
}
