"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { fail, ok, type ActionResult } from "@/lib/actions";
import { audit, guardAction } from "@/lib/auth/guards";

/**
 * Enable/disable a module for the active tenant.
 * Core modules cannot be disabled. Dependencies must be satisfied.
 */
export async function setModuleEnabledAction(
  formData: FormData
): Promise<ActionResult> {
  const guard = await guardAction("modules", "manage");
  if (!guard.ok) return fail(guard.error);

  const moduleKey = String(formData.get("module_key") ?? "");
  const enabledRaw = String(formData.get("enabled") ?? "");
  if (!moduleKey || !["true", "false"].includes(enabledRaw)) {
    return fail("Parámetros inválidos.");
  }
  const enabled = enabledRaw === "true";

  const supabase = await createClient();
  if (!supabase) return fail("Servicio no configurado.");

  // Load module definition (registry is platform-wide; RLS allows read).
  const { data: mod } = await supabase
    .from("modules")
    .select("key, is_core, dependencies")
    .eq("key", moduleKey)
    .maybeSingle();

  if (!mod) return fail("Módulo inexistente.");
  if (mod.is_core && !enabled) return fail("El módulo núcleo no se puede desactivar.");

  if (enabled) {
    // Verify dependencies are enabled (or being enabled).
    const deps: string[] = mod.dependencies ?? [];
    if (deps.length) {
      const { data: depRows } = await supabase
        .from("company_modules")
        .select("module_key, enabled")
        .eq("company_id", guard.ctx.companyId)
        .in("module_key", deps);

      const enabledDeps = new Set(
        (depRows ?? []).filter((d) => d.enabled).map((d) => d.module_key)
      );
      const missing = deps.filter((d) => !enabledDeps.has(d));
      if (missing.length) {
        return fail(
          `Activá primero los módulos requeridos: ${missing.join(", ")}.`
        );
      }
    }
  } else {
    // Block disabling when other enabled modules depend on this one.
    const { data: enabledRows } = await supabase
      .from("company_modules")
      .select("module_key, modules:module_key ( dependencies )")
      .eq("company_id", guard.ctx.companyId)
      .eq("enabled", true);

    const blockers = (enabledRows ?? []).filter((row) => {
      const deps =
        (row.modules as unknown as { dependencies: string[] } | null)?.dependencies ?? [];
      return deps.includes(moduleKey);
    });
    if (blockers.length) {
      return fail(
        `No se puede desactivar: lo usan ${blockers.map((b) => b.module_key).join(", ")}.`
      );
    }
  }

  const { error } = await supabase
    .from("company_modules")
    .upsert(
      {
        company_id: guard.ctx.companyId,
        module_key: moduleKey,
        enabled,
      },
      { onConflict: "company_id,module_key" }
    );

  if (error) return fail("No se pudo actualizar el módulo.");

  await audit({
    companyId: guard.ctx.companyId,
    actorId: guard.ctx.userId,
    action: enabled ? "module.enabled" : "module.disabled",
    entityType: "module",
    entityId: null,
    after: { moduleKey, enabled },
  });

  revalidatePath("/admin/modules");
  revalidatePath("/admin");
  return ok();
}
