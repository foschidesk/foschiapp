"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { createBookingAction } from "@/modules/bookings/actions";
import { Form } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";

interface Option {
  id: string;
  label: string;
  meta?: string;
}

export function BookingCreateForm({
  customers,
  services,
  staff,
}: {
  customers: Option[];
  services: Option[];
  staff: Option[];
}) {
  const router = useRouter();
  const [serviceId, setServiceId] = React.useState("");
  const [startLocal, setStartLocal] = React.useState("");

  // When a service is chosen, default duration → compute end time.
  const onServiceChange = (id: string) => {
    setServiceId(id);
    const svc = services.find((s) => s.id === id);
    if (svc?.meta && startLocal) {
      const start = new Date(startLocal);
      if (!Number.isNaN(start.getTime())) {
        const end = new Date(start.getTime() + parseInt(svc.meta, 10) * 60000);
        const el = document.getElementById("ends_at") as HTMLInputElement | null;
        if (el) el.value = toLocalInput(end);
      }
    }
  };

  const onStartChange = (v: string) => {
    setStartLocal(v);
    const svc = services.find((s) => s.id === serviceId);
    if (svc?.meta && v) {
      const start = new Date(v);
      if (!Number.isNaN(start.getTime())) {
        const end = new Date(start.getTime() + parseInt(svc.meta, 10) * 60000);
        const el = document.getElementById("ends_at") as HTMLInputElement | null;
        if (el) el.value = toLocalInput(end);
      }
    }
  };

  return (
    <Form
      action={createBookingAction}
      onSuccess={() => router.push("/admin/bookings")}
      className="space-y-4"
    >
      <Select
        label="Cliente *"
        name="customer_id"
        required
        placeholder="Elegí un cliente"
        options={customers.map((c) => ({ value: c.id, label: c.label }))}
      />

      <Select
        label="Servicio"
        name="service_id"
        value={serviceId}
        onChange={(e) => onServiceChange(e.target.value)}
        placeholder="Sin servicio específico"
        options={services.map((s) => ({
          value: s.id,
          label: s.meta ? `${s.label} (${s.meta} min)` : s.label,
        }))}
      />

      <Select
        label="Profesional"
        name="staff_member_id"
        placeholder="Sin asignar"
        options={staff.map((s) => ({ value: s.id, label: s.label }))}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          label="Inicio *"
          name="starts_at"
          type="datetime-local"
          required
          value={startLocal}
          onChange={(e) => onStartChange(e.target.value)}
        />
        <Input
          label="Fin *"
          id="ends_at"
          name="ends_at"
          type="datetime-local"
          required
          hint="Se completa solo según la duración del servicio"
        />
      </div>

      <Select
        label="Estado"
        name="status"
        defaultValue="pending"
        options={[
          { value: "pending", label: "Pendiente" },
          { value: "confirmed", label: "Confirmada" },
          { value: "completed", label: "Completada" },
        ]}
      />

      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
          Notas
        </span>
        <textarea
          name="notes"
          rows={2}
          className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-[var(--brand,#4f46e5)] focus:outline-none focus:ring-2 focus:ring-[var(--brand,#4f46e5)]/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
        />
      </label>

      <div className="flex gap-3">
        <Button type="submit">Crear reserva</Button>
        <Button type="button" variant="ghost" onClick={() => router.back()}>
          Cancelar
        </Button>
      </div>
    </Form>
  );
}

function toLocalInput(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
