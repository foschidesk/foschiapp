"use client";

import { useRouter } from "next/navigation";
import { Form, type FormAction } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";

type Action = FormAction;

interface Category {
  id: string;
  name: string;
}

export function ServiceForm({
  action,
  submitLabel,
  defaultValues = {},
  categories = [],
  id,
  redirectTo = "/admin/services",
}: {
  action: Action;
  submitLabel: string;
  defaultValues?: Record<string, string>;
  categories?: Category[];
  id?: string;
  redirectTo?: string;
}) {
  const router = useRouter();
  return (
    <Form action={action} onSuccess={() => router.push(redirectTo)} className="space-y-4">
      {id && <input type="hidden" name="id" value={id} />}

      <Input
        label="Nombre *"
        name="name"
        required
        defaultValue={defaultValues.name ?? ""}
        placeholder="Corte de pelo"
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Input
          label="Duración (min) *"
          name="duration_min"
          type="number"
          min="5"
          step="5"
          required
          defaultValue={defaultValues.duration_min ?? "30"}
        />
        <Input
          label="Precio *"
          name="price"
          type="number"
          step="0.01"
          min="0"
          required
          defaultValue={defaultValues.price ?? "0"}
        />
        <Select
          label="Categoría"
          name="category_id"
          defaultValue={defaultValues.category_id ?? ""}
          options={[
            { value: "", label: "Sin categoría" },
            ...categories.map((c) => ({ value: c.id, label: c.name })),
          ]}
        />
      </div>

      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
          Descripción
        </span>
        <textarea
          name="description"
          rows={3}
          defaultValue={defaultValues.description ?? ""}
          className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-[var(--brand,#4f46e5)] focus:outline-none focus:ring-2 focus:ring-[var(--brand,#4f46e5)]/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
        />
      </label>

      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
          Requisitos / preparación
        </span>
        <textarea
          name="requirements"
          rows={2}
          defaultValue={defaultValues.requirements ?? ""}
          placeholder="Llegar 10 minutos antes, traer documentación…"
          className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-[var(--brand,#4f46e5)] focus:outline-none focus:ring-2 focus:ring-[var(--brand,#4f46e5)]/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
        />
      </label>

      <label className="flex items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300">
        <input
          type="checkbox"
          name="is_active"
          value="true"
          defaultChecked={(defaultValues.is_active ?? "true") !== "false"}
          className="h-4 w-4 rounded border-zinc-300"
        />
        Activo
      </label>

      <div className="flex gap-3 pt-2">
        <Button type="submit">{submitLabel}</Button>
        <Button type="button" variant="ghost" onClick={() => router.back()}>
          Cancelar
        </Button>
      </div>
    </Form>
  );
}
