"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { updateBookingStatusAction } from "@/modules/bookings/actions";
import { Button } from "@/components/ui/button";

/** Portal-side booking cancel (RLS allows the linked customer to update). */
export function PortalBookingCancel({ bookingId }: { bookingId: string }) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);

  const cancel = () => {
    if (!window.confirm("¿Cancelar esta reserva?")) return;
    setError(null);
    startTransition(async () => {
      const fd = new FormData();
      fd.set("booking_id", bookingId);
      fd.set("status", "cancelled");
      const res = await updateBookingStatusAction(fd);
      if (res && res.ok === false) {
        setError(res.error ?? "No se pudo cancelar.");
        return;
      }
      router.refresh();
    });
  };

  return (
    <div>
      <Button variant="danger" size="sm" loading={pending} onClick={cancel}>
        Cancelar
      </Button>
      {error && (
        <p className="mt-1 text-xs text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
