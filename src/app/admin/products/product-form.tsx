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

export function ProductForm({
  action,
  submitLabel,
  defaultValues = {},
  categories = [],
  id,
  redirectTo = "/admin/products",
}: {
  action: Action;
  submitLabel: string;
  defaultValues?: Record<string, string>;
  categories?: Category[];
  id?: string;
  redirectTo?: string;
}) {
  const router = useRouter();
  const bool = (v?: string) => v === "true" || v === "1" || v === "on";

  return (
    <Form
      action={action}
      onSuccess={() => router.push(redirectTo)}
      className="space-y-4"
    >
      {id && <input type="hidden" name="id" value={id} />}

      <Input
        label="Nombre *"
        name="name"
        required
        defaultValue={defaultValues.name ?? ""}
        placeholder="Producto o servicio"
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          label="SKU"
          name="sku"
          defaultValue={defaultValues.sku ?? ""}
          placeholder="SKU-001"
        />
        <Input
          label="Marca"
          name="brand"
          defaultValue={defaultValues.brand ?? ""}
          placeholder="Marca"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Input
          label="Precio *"
          name="price"
          type="number"
          step="0.01"
          min="0"
          required
          defaultValue={defaultValues.price ?? "0"}
        />
        <Input
          label="Costo"
          name="cost"
          type="number"
          step="0.01"
          min="0"
          defaultValue={defaultValues.cost ?? "0"}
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          label="Stock"
          name="stock_qty"
          type="number"
          step="0.001"
          min="0"
          defaultValue={defaultValues.stock_qty ?? "0"}
        />
        <Input
          label="Stock mínimo (alerta)"
          name="low_stock_threshold"
          type="number"
          min="0"
          defaultValue={defaultValues.low_stock_threshold ?? "0"}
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

      <div className="flex flex-wrap gap-4">
        <label className="flex items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300">
          <input
            type="checkbox"
            name="track_stock"
            value="true"
            defaultChecked={bool(defaultValues.track_stock ?? "true")}
            className="h-4 w-4 rounded border-zinc-300"
          />
          Controlar stock
        </label>
        <label className="flex items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300">
          <input
            type="checkbox"
            name="is_active"
            value="true"
            defaultChecked={bool(defaultValues.is_active ?? "true")}
            className="h-4 w-4 rounded border-zinc-300"
          />
          Activo
        </label>
        <label className="flex items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300">
          <input
            type="checkbox"
            name="is_featured"
            value="true"
            defaultChecked={bool(defaultValues.is_featured ?? "false")}
            className="h-4 w-4 rounded border-zinc-300"
          />
          Destacado
        </label>
      </div>

      <div className="flex gap-3 pt-2">
        <Button type="submit">{submitLabel}</Button>
        <Button type="button" variant="ghost" onClick={() => router.back()}>
          Cancelar
        </Button>
      </div>
    </Form>
  );
}
