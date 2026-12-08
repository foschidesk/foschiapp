"use client";

import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export function CustomerFormFields({
  defaultValues = {},
}: {
  defaultValues?: Record<string, string>;
}) {
  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          label="Nombre *"
          name="first_name"
          required
          defaultValue={defaultValues.first_name ?? ""}
          placeholder="Ana"
        />
        <Input
          label="Apellido"
          name="last_name"
          defaultValue={defaultValues.last_name ?? ""}
          placeholder="Gómez"
        />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          label="Email"
          name="email"
          type="email"
          defaultValue={defaultValues.email ?? ""}
          placeholder="ana@ejemplo.com"
        />
        <Input
          label="Teléfono"
          name="phone"
          defaultValue={defaultValues.phone ?? ""}
          placeholder="+54 11 5555-0000"
        />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          label="CUIT / NIF"
          name="tax_id"
          defaultValue={defaultValues.tax_id ?? ""}
          placeholder="20-12345678-9"
        />
        <Select
          label="Estado"
          name="status"
          defaultValue={defaultValues.status ?? "active"}
          options={[
            { value: "lead", label: "Prospecto (lead)" },
            { value: "active", label: "Activo" },
            { value: "inactive", label: "Inactivo" },
          ]}
        />
      </div>
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
          Notas
        </span>
        <textarea
          name="notes"
          rows={3}
          defaultValue={defaultValues.notes ?? ""}
          placeholder="Información adicional…"
          className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-[var(--brand,#4f46e5)] focus:outline-none focus:ring-2 focus:ring-[var(--brand,#4f46e5)]/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
        />
      </label>
    </>
  );
}
