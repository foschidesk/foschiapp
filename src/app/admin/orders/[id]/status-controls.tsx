"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import type { FormAction } from "@/components/ui/form";

type Action = FormAction;

const TRANSITIONS: Record<string, string[]> = {
  draft: ["pending", "cancelled"],
  pending: ["confirmed", "cancelled"],
  confirmed: ["preparing", "cancelled"],
  preparing: ["ready", "cancelled"],
  ready: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

const LABELS: Record<string, string> = {
  pending: "Marcar pendiente",
  confirmed: "Confirmar",
  preparing: "Preparar",
  ready: "Listo para entregar",
  completed: "Completar",
  cancelled: "Cancelar pedido",
};

export function OrderStatusControls({
  orderId,
  current,
  action,
}: {
  orderId: string;
  current: string;
  action: Action;
}) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);

  const nextStatuses = TRANSITIONS[current] ?? [];

  const go = (status: string) => {
    if (
      status === "cancelled" &&
      !window.confirm("¿Cancelar este pedido? Esta acción queda registrada en auditoría.")
    ) {
      return;
    }
    setError(null);
    startTransition(async () => {
      const fd = new FormData();
      fd.set("order_id", orderId);
      fd.set("status", status);
      const res = action.length >= 2
        ? await (action as (p: unknown, f: FormData) => Promise<{ ok: boolean; error?: string }>)(undefined, fd)
        : await (action as (f: FormData) => Promise<{ ok: boolean; error?: string }>)(fd);
      if (res && res.ok === false) setError(res.error ?? "Error al actualizar.");
      router.refresh();
    });
  };

  if (nextStatuses.length === 0) {
    return (
      <p className="text-xs text-zinc-500">
        {current === "completed"
          ? "Pedido finalizado."
          : "Pedido cancelado. Sin acciones disponibles."}
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-950 dark:text-red-200">
          {error}
        </p>
      )}
      <div className="flex flex-col gap-2">
        {nextStatuses.map((s) => (
          <Button
            key={s}
            type="button"
            size="sm"
            variant={s === "cancelled" ? "danger" : "primary"}
            loading={pending}
            onClick={() => go(s)}
          >
            {LABELS[s] ?? s}
          </Button>
        ))}
      </div>
    </div>
  );
}
