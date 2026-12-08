"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { fail, ok, type ActionResult } from "@/lib/actions";
import { getSessionUser } from "@/lib/auth/session";
import { audit } from "@/lib/auth/guards";

/** Update the caller's own profile (RLS: profiles_update policy). */
export async function updateProfileAction(
  _prev: ActionResult | undefined,
  formData: FormData
): Promise<ActionResult> {
  const user = await getSessionUser();
  if (!user) return fail("Sesión expirada.");

  const fullName = String(formData.get("full_name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();

  if (fullName.length < 2) return fail("Ingresá tu nombre.", { full_name: "Muy corto." });
  if (phone.length > 40) return fail("Teléfono demasiado largo.");

  const supabase = await createClient();
  if (!supabase) return fail("Servicio no configurado.");

  const { data: before } = await supabase
    .from("profiles")
    .select("full_name, phone")
    .eq("id", user.id)
    .maybeSingle();

  const { error } = await supabase
    .from("profiles")
    .update({ full_name: fullName, phone: phone || null })
    .eq("id", user.id);

  if (error) return fail("No se pudo actualizar el perfil.");

  await audit({
    companyId: null,
    actorId: user.id,
    action: "profile.updated",
    entityType: "profile",
    entityId: user.id,
    before,
    after: { full_name: fullName, phone },
  });

  revalidatePath("/portal/profile");
  return ok();
}
