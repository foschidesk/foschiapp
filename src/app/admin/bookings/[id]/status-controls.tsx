"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import type { FormAction } from "@/components/ui/form";

type Action = FormAction;

const TRANSITIONS: Record<string, string[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["completed", "cancelled", "no_show"],
  completed: [],
  cancelled: [],
  no_show: [],
};

const LABELS: Record<string, string> = {
  confirmed: "Confirmar",
  completed: "Marcar completada",
  cancelled: "Cancelar reserva",
  no_show: "Marcar ausente",
};

export function BookingStatusControls({
  bookingId,
  current,
  canDelete,
  action,
  deleteAction,
}: {
  bookingId: string;
  current: string;
  canDelete: boolean;
  action: Action;
  deleteAction: (fd: FormData) => Promise<{ ok: boolean; error?: string }>;
}) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);

  const nextStatuses = TRANSITIONS[current] ?? [];

  const go = (status: string) => {
    if (
      status === "cancelled" &&
      !window.confirm("¿Cancelar esta reserva? El cliente debería ser notificado.")
    ) {
      return;
    }
    setError(null);
    startTransition(async () => {
      const fd = new FormData();
      fd.set("booking_id", bookingId);
      fd.set("status", status);
      const res = action.length >= 2
        ? await (action as (p: unknown, f: FormData) => Promise<{ ok: boolean; error?: string }>)(undefined, fd)
        : await (action as (f: FormData) => Promise<{ ok: boolean; error?: string }>)(fd);
      if (res && res.ok === false) setError(res.error ?? "Error al actualizar.");
      router.refresh();
    });
  };

  const remove = () => {
    if (!window.confirm("¿Eliminar definitivamente esta reserva?")) return;
    setError(null);
    startTransition(async () => {
      const fd = new FormData();
      fd.set("booking_id", bookingId);
      const res = deleteAction.length >= 2
        ? await (deleteAction as (p: unknown, f: FormData) => Promise<{ ok: boolean; error?: string }>)(undefined, fd)
        : await (deleteAction as (f: FormData) => Promise<{ ok: boolean; error?: string }>)(fd);
      if (res && res.ok === false) {
        setError(res.error ?? "No se pudo eliminar.");
        return;
      }
      router.push("/admin/bookings");
      router.refresh();
    });
  };

  return (
    <div className="space-y-3">
      {error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-200">
          {error}
        </p>
      )}
      {nextStatuses.length > 0 ? (
        <div className="flex flex-wrap gap-2">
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
      ) : (
        <p className="text-sm text-zinc-500">
          Reserva {current === "completed" ? "finalizada" : current}. Sin acciones
          disponibles.
        </p>
      )}
      {canDelete && current !== "completed" && (
        <div>
          <Button type="button" size="sm" variant="ghost" loading={pending} onClick={remove}>
            Eliminar reserva
          </Button>
        </div>
      )}
    </div>
  );
}
