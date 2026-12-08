"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { fail, ok, type ActionResult } from "@/lib/actions";
import { getSessionUser } from "@/lib/auth/session";
import { audit } from "@/lib/auth/guards";

const ALLOWED_KEYS = new Set([
  "hero_title",
  "hero_subtitle",
  "contact_email",
  "footer_text",
]);

/** Platform-only: update public site settings. */
export async function updateSiteSettingsAction(
  _prev: ActionResult | undefined,
  formData: FormData
): Promise<ActionResult> {
  const user = await getSessionUser();
  if (!user) return fail("Sesión expirada.");

  const supabase = await createClient();
  if (!supabase) return fail("Servicio no configurado.");

  // Explicit platform-admin check (never trust client).
  const { data: profile } = await supabase
    .from("profiles")
    .select("is_platform_admin")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile?.is_platform_admin) return fail("Sin permiso.");

  const rows: Array<{ key: string; value: string }> = [];
  for (const [key, value] of formData.entries()) {
    if (ALLOWED_KEYS.has(key) && typeof value === "string") {
      rows.push({ key, value: value.slice(0, 2000) });
    }
  }
  if (!rows.length) return fail("Sin datos para guardar.");

  // Upsert one by one (site_settings may not exist in minimal installs).
  for (const row of rows) {
    const { error } = await supabase
      .from("site_settings")
      .upsert({ key: row.key, value: row.value, updated_by: user.id }, {
        onConflict: "key",
      });
    if (error) return fail(`No se pudo guardar ${row.key}.`);
  }

  await audit({
    companyId: null,
    actorId: user.id,
    action: "site.updated",
    entityType: "site_settings",
    after: rows,
  });

  revalidatePath("/", "layout");
  return ok();
}
