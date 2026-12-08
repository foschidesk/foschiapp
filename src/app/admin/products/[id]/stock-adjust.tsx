"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Form, type FormAction } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";

type Action = FormAction;

export function StockAdjustForm({
  productId,
  action,
}: {
  productId: string;
  action: Action;
}) {
  const router = useRouter();
  return (
    <Form
      action={action}
      onSuccess={() => router.refresh()}
      className="space-y-3"
    >
      <input type="hidden" name="product_id" value={productId} />
      <Select
        label="Tipo de movimiento"
        name="kind"
        defaultValue="adjustment"
        options={[
          { value: "purchase", label: "Compra (entrada)" },
          { value: "sale", label: "Venta (salida)" },
          { value: "adjustment", label: "Ajuste manual" },
          { value: "transfer_in", label: "Transferencia entrada" },
          { value: "transfer_out", label: "Transferencia salida" },
          { value: "return", label: "Devolución" },
        ]}
      />
      <Input
        label="Cantidad (usá negativo para salida)"
        name="quantity"
        type="number"
        step="0.001"
        required
        placeholder="10"
        hint="Ej: 10 para entrada, -3 para salida"
      />
      <Input label="Motivo" name="reason" placeholder="Reposición, merma…" />
      <Button type="submit" size="sm">
        Registrar movimiento
      </Button>
    </Form>
  );
}
