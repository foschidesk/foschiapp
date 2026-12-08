"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { createOrderAction } from "@/modules/orders/actions";
import { Form } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatMoney } from "@/lib/utils";
import { Plus, Trash2 } from "lucide-react";

interface Customer {
  id: string;
  label: string;
}

interface Product {
  id: string;
  name: string;
  price: number;
}

interface Service {
  id: string;
  name: string;
  price: number;
}

interface LineItem {
  key: number;
  source: "product" | "service" | "custom";
  refId: string;
  name: string;
  quantity: number;
  unitPrice: number;
}

export function OrderCreateForm({
  customers,
  products,
  services,
}: {
  customers: Customer[];
  products: Product[];
  services: Service[];
}) {
  const router = useRouter();
  const [lines, setLines] = React.useState<LineItem[]>([]);
  const [source, setSource] = React.useState<"product" | "service" | "custom">("product");
  const [refId, setRefId] = React.useState("");
  const [customName, setCustomName] = React.useState("");
  const [qty, setQty] = React.useState(1);
  const [price, setPrice] = React.useState(0);
  const nextKey = React.useRef(1);

  const subtotal = lines.reduce((s, l) => s + l.quantity * l.unitPrice, 0);

  const onSourceChange = (v: string) => {
    setSource(v as "product" | "service" | "custom");
    setRefId("");
    setPrice(0);
  };

  const onRefChange = (id: string) => {
    setRefId(id);
    if (source === "product") {
      const p = products.find((x) => x.id === id);
      if (p) {
        setPrice(p.price);
        setCustomName(p.name);
      }
    } else if (source === "service") {
      const s = services.find((x) => x.id === id);
      if (s) {
        setPrice(s.price);
        setCustomName(s.name);
      }
    }
  };

  const addLine = () => {
    if (source !== "custom" && !refId) return;
    if (source === "custom" && !customName.trim()) return;
    if (qty <= 0 || price < 0) return;

    setLines((prev) => [
      ...prev,
      {
        key: nextKey.current++,
        source,
        refId: source === "custom" ? "" : refId,
        name: source === "custom" ? customName.trim() : customName,
        quantity: qty,
        unitPrice: price,
      },
    ]);
    setRefId("");
    setCustomName("");
    setQty(1);
    setPrice(0);
  };

  const removeLine = (key: number) => {
    setLines((prev) => prev.filter((l) => l.key !== key));
  };

  return (
    <Form
      action={createOrderAction}
      onSuccess={() => router.push("/admin/orders")}
      className="space-y-6"
    >
      <Card>
        <CardHeader>
          <CardTitle>Cliente y estado</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select
            label="Cliente *"
            name="customer_id"
            required
            placeholder="Elegí un cliente"
            options={customers.map((c) => ({ value: c.id, label: c.label }))}
          />
          <Select
            label="Estado inicial"
            name="status"
            defaultValue="pending"
            options={[
              { value: "draft", label: "Borrador" },
              { value: "pending", label: "Pendiente" },
              { value: "confirmed", label: "Confirmado" },
              { value: "completed", label: "Completado" },
            ]}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Ítems del pedido</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Add line controls */}
          <div className="rounded-lg border border-zinc-200 p-3 dark:border-zinc-700">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              <Select
                label="Origen"
                className="sm:col-span-3"
                value={source}
                onChange={(e) => onSourceChange(e.target.value)}
                options={[
                  { value: "product", label: "Producto" },
                  { value: "service", label: "Servicio" },
                  { value: "custom", label: "Ítem libre" },
                ]}
              />
              {source === "product" && (
                <Select
                  label="Producto"
                  className="sm:col-span-4"
                  value={refId}
                  onChange={(e) => onRefChange(e.target.value)}
                  placeholder="Elegí…"
                  options={products.map((p) => ({ value: p.id, label: p.name }))}
                />
              )}
              {source === "service" && (
                <Select
                  label="Servicio"
                  className="sm:col-span-4"
                  value={refId}
                  onChange={(e) => onRefChange(e.target.value)}
                  placeholder="Elegí…"
                  options={services.map((s) => ({ value: s.id, label: s.name }))}
                />
              )}
              {source === "custom" && (
                <Input
                  label="Descripción"
                  className="sm:col-span-4"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="Nombre del ítem"
                />
              )}
              <Input
                label="Cant."
                className="sm:col-span-1"
                type="number"
                min="1"
                value={qty}
                onChange={(e) => setQty(Number(e.target.value))}
              />
              <Input
                label="Precio unit."
                className="sm:col-span-2"
                type="number"
                min="0"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
              />
              <div className="flex items-end sm:col-span-2">
                <Button type="button" variant="outline" onClick={addLine} className="w-full">
                  <Plus aria-hidden className="h-4 w-4" /> Agregar
                </Button>
              </div>
            </div>
          </div>

          {/* Lines (submitted as parallel arrays) */}
          {lines.length === 0 ? (
            <p className="text-sm text-zinc-500">Agregá al menos un ítem al pedido.</p>
          ) : (
            <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {lines.map((l) => (
                <li key={l.key} className="flex items-center justify-between py-2.5 text-sm">
                  <div className="min-w-0">
                    <input
                      type="hidden"
                      name="item_source"
                      value={l.source}
                    />
                    <input
                      type="hidden"
                      name="item_product_id"
                      value={l.source === "product" ? l.refId : ""}
                    />
                    <input
                      type="hidden"
                      name="item_service_id"
                      value={l.source === "service" ? l.refId : ""}
                    />
                    <input type="hidden" name="item_name" value={l.name} />
                    <input type="hidden" name="item_quantity" value={l.quantity} />
                    <input type="hidden" name="item_unit_price" value={l.unitPrice} />
                    <p className="truncate font-medium text-zinc-800 dark:text-zinc-200">
                      {l.name}
                    </p>
                    <p className="text-xs text-zinc-500">
                      {l.quantity} × {formatMoney(l.unitPrice)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="tabular-nums font-semibold">
                      {formatMoney(l.quantity * l.unitPrice)}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeLine(l.key)}
                      aria-label={`Quitar ${l.name}`}
                      className="rounded p-1 text-zinc-400 hover:text-red-600"
                    >
                      <Trash2 aria-hidden className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="flex justify-between border-t border-zinc-200 pt-3 dark:border-zinc-700">
            <span className="text-sm font-medium text-zinc-600 dark:text-zinc-300">
              Subtotal
            </span>
            <span className="text-lg font-semibold tabular-nums">
              {formatMoney(subtotal)}
            </span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Notas</CardTitle>
        </CardHeader>
        <CardContent>
          <textarea
            name="notes"
            rows={2}
            placeholder="Indicaciones internas (opcional)"
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-[var(--brand,#4f46e5)] focus:outline-none focus:ring-2 focus:ring-[var(--brand,#4f46e5)]/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
          />
        </CardContent>
      </Card>

      <div className="flex gap-3">
        <Button type="submit" disabled={lines.length === 0}>
          Crear pedido
        </Button>
        <Button type="button" variant="ghost" onClick={() => router.back()}>
          Cancelar
        </Button>
      </div>
    </Form>
  );
}
