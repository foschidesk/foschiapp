"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { setModuleEnabledAction } from "@/modules/modules/actions";

interface ModuleItem {
  key: string;
  name: string;
  description: string;
  icon: string | null;
  route: string | null;
  category: string;
  dependencies: string[];
  isCore: boolean;
  enabled: boolean;
}

export function ModulesGrid({
  items,
  canManage,
  companyId,
}: {
  items: ModuleItem[];
  canManage: boolean;
  companyId: string;
}) {
  const router = useRouter();
  const [pendingKey, setPendingKey] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const toggle = async (item: ModuleItem) => {
    if (!canManage || item.isCore) return;
    setError(null);
    setPendingKey(item.key);
    try {
      const fd = new FormData();
      fd.set("module_key", item.key);
      fd.set("enabled", item.enabled ? "false" : "true");
      fd.set("company_id", companyId);
      const res = await setModuleEnabledAction(fd);
      if (res && res.ok === false) setError(res.error ?? "No se pudo actualizar.");
      router.refresh();
    } finally {
      setPendingKey(null);
    }
  };

  // Group by category
  const groups = new Map<string, ModuleItem[]>();
  for (const m of items) {
    if (!groups.has(m.category)) groups.set(m.category, []);
    groups.get(m.category)!.push(m);
  }

  return (
    <div className="space-y-6">
      {error && (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-200">
          {error}
        </p>
      )}
      {[...groups.entries()].map(([category, mods]) => (
        <div key={category}>
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            {category}
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {mods.map((m) => (
              <div
                key={m.key}
                className={`rounded-xl border p-4 transition-colors ${
                  m.enabled
                    ? "border-[var(--brand,#4f46e5)]/40 bg-indigo-50/40 dark:bg-indigo-950/30"
                    : "border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                      {m.name}
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                      {m.description}
                    </p>
                  </div>
                  <Badge tone={m.enabled ? "success" : "default"}>
                    {m.enabled ? "activo" : "inactivo"}
                  </Badge>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-[11px] text-zinc-400">
                    {m.isCore ? "núcleo" : m.route ?? m.key}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={m.enabled}
                    aria-label={`${m.enabled ? "Desactivar" : "Activar"} ${m.name}`}
                    disabled={!canManage || m.isCore || pendingKey === m.key}
                    onClick={() => toggle(m)}
                    className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors disabled:opacity-50 ${
                      m.enabled ? "bg-[var(--brand,#4f46e5)]" : "bg-zinc-300 dark:bg-zinc-700"
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                        m.enabled ? "translate-x-[18px]" : "translate-x-0.5"
                      }`}
                    />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
